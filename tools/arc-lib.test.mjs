import assert from 'node:assert/strict';
import test from 'node:test';
import {
  midiOf,
  parseTimeline,
  smooth,
  detectPhases,
  sectionAverages,
  axisScore,
  energyNovelty,
  buildArcSvg,
  hashText,
  arcSourceHash,
  stripConductBlock,
  formatConductBlock,
  upsertArcCode,
  ARC_HELPERS,
  W_ACT,
  W_INST,
} from './arc-lib.mjs';
import { wrapLabeled } from './strudel-env.mjs';

test('buildArcSvg renders lines, sections, phases and escapes text', () => {
  const rows = Array.from({ length: 8 }, (_, bar) => ({
    bar,
    section: bar < 4 ? 'VERSE & A' : 'CHORUS',
    A: 0.2 + bar * 0.08,
    I: 0.1 + bar * 0.04,
    novelty: bar === 4 ? 0.9 : 0,
  }));
  const svg = buildArcSvg({
    rows,
    sections: [
      { at: 0, len: 4, name: 'VERSE & A' },
      { at: 4, len: 4, name: 'CHORUS' },
    ],
    phases: [{ bar: 4, kind: 'DROP', A: 0.5, I: 0.3 }],
    title: 'demo.js',
    subtitle: 'test',
  });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('VERSE &amp; A'));
  assert.ok(svg.includes('CHORUS'));
  assert.ok(svg.includes('DROP'));
  assert.ok((svg.match(/<polyline/g) || []).length >= 4);
  assert.ok(svg.includes('#5ec8f2') && svg.includes('#ff8a5c'));
  const compact = buildArcSvg({
    rows,
    sections: [
      { at: 0, len: 4, name: 'VERSE & A' },
      { at: 4, len: 4, name: 'CHORUS' },
    ],
    compact: true,
  });
  assert.ok(!compact.includes('VERSE &amp; A'), 'compact strip leaves section names to the timeline');
  assert.ok(!compact.includes('<text'), 'compact strip is graphics-only; text lives in the panel header');
  assert.ok(compact.includes('preserveAspectRatio="none"'));
  assert.equal(buildArcSvg({ rows: [] }).startsWith('<svg'), true);
});

test('midiOf parses note names, accidentals and numbers', () => {
  assert.equal(midiOf('d3'), 50);
  assert.equal(midiOf('c4'), 60);
  assert.equal(midiOf('f#2'), 42);
  assert.equal(midiOf('bb4'), 70);
  assert.equal(midiOf(60), 60);
  assert.equal(midiOf('nope'), null);
  assert.equal(midiOf(null), null);
});

test('parseTimeline reads { bars, name } and builds starts/total', () => {
  const src = `
    const TIMELINE = [
      { bars: 8,  name: 'INTRO' },
      { bars: 16, name: 'VERSE' },
    ];`;
  const { sections, total } = parseTimeline(src);
  assert.equal(total, 24);
  assert.deepEqual(
    sections.map((s) => [s.name, s.at, s.len]),
    [['INTRO', 0, 8], ['VERSE', 8, 16]],
  );
});

test('parseTimeline reads native-arrange FORM { name, bars, values }', () => {
  const src = `
    const FORM = [
      { name: 'INTRO', bars: 8, values: { drone: 1 } },
      { name: 'OUTRO2', bars: 8, values: { drone: 1 } },
    ];
    $: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]));`;
  const { sections, total } = parseTimeline(src);
  assert.equal(total, 16);
  assert.deepEqual(
    sections.map((s) => [s.name, s.at, s.len]),
    [['INTRO', 0, 8], ['OUTRO2', 8, 8]],
  );
});

test('parseTimeline reads the old { at, len, name } form', () => {
  const src = `
    const TIMELINE = [
      { at: 8, len: 8, name: 'BASS' },
      { at: 0, len: 8, name: 'SMOKE' },
    ];`;
  const { sections, total } = parseTimeline(src);
  assert.equal(total, 16);
  assert.deepEqual(
    sections.map((s) => [s.name, s.at, s.len]),
    [['SMOKE', 0, 8], ['BASS', 8, 8]],
  );
});

test('smooth is a centered moving average clamped at the edges', () => {
  assert.deepEqual(smooth([0, 0, 9, 0, 0], 3), [0, 3, 3, 3, 0]);
  assert.deepEqual(smooth([1, 2, 3], 1), [1, 2, 3]);
});

test('weights are proper distributions', () => {
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum(W_ACT) - 1) < 1e-9);
  assert.ok(Math.abs(sum(W_INST) - 1) < 1e-9);
  assert.equal(axisScore({ energy: 1 }, W_ACT), W_ACT.energy);
});

const rowsOf = (bars, fn) =>
  Array.from({ length: bars }, (_, bar) => ({
    bar,
    section: 'X',
    A: 0.2,
    I: 0.2,
    novelty: 0,
    ...fn(bar),
  }));

test('detectPhases marks a loud novel jump as DROP', () => {
  const rows = rowsOf(12, (bar) =>
    bar === 5 ? { A: 0.9, I: 0.3, novelty: 0.8 } : {},
  );
  const phases = detectPhases(rows, { smoothWindow: 1 });
  const drops = phases.filter((p) => p.kind === 'DROP');
  assert.equal(drops.length, 1);
  assert.equal(drops[0].bar, 5);
});

test('detectPhases marks a rising instability as BUILD', () => {
  const rows = rowsOf(14, (bar) => ({
    A: 0.4,
    I: [0.1, 0.14, 0.2, 0.28, 0.38, 0.46, 0.52, 0.56, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6][bar],
  }));
  const phases = detectPhases(rows, { smoothWindow: 3 });
  assert.ok(phases.some((p) => p.kind === 'BUILD'));
});

test('detectPhases marks a sustained fall as RELAX', () => {
  const rows = rowsOf(12, (bar) => ({
    A: Math.max(0.05, 0.9 - bar * 0.12),
    I: 0.1,
  }));
  const phases = detectPhases(rows, { smoothWindow: 3 });
  assert.ok(phases.some((p) => p.kind === 'RELAX'));
});

test('energyNovelty is an L1 distance over lane energy', () => {
  const prev = new Map([[0, 1], [1, 0.5]]);
  const cur = new Map([[0, 0.5], [2, 1]]);
  assert.equal(energyNovelty(prev, cur, 2), (0.5 + 0.5 + 1) / 2);
  assert.equal(energyNovelty(new Map(), new Map(), 1), 0);
});

test('sectionAverages groups contiguous bars and averages A/I', () => {
  const rows = [
    { bar: 0, section: 'A', A: 1, I: 0 },
    { bar: 1, section: 'A', A: 0, I: 1 },
    { bar: 2, section: 'B', A: 0.5, I: 0.5 },
  ];
  const secs = sectionAverages(rows);
  assert.equal(secs.length, 2);
  assert.deepEqual(
    secs.map((s) => [s.name, s.start, s.end, s.A, s.I]),
    [['A', 0, 2, 0.5, 0.5], ['B', 2, 3, 0.5, 0.5]],
  );
});

test('hashText is stable and source-sensitive', () => {
  assert.equal(hashText('abc'), hashText('abc'));
  assert.notEqual(hashText('abc'), hashText('abd'));
  assert.match(hashText('abc'), /^[0-9a-f]{8}$/);
});

test('stripConductBlock removes data but keeps helpers and code', () => {
  const block = '// @conduct begin (generated v1, src=abc)\nconst CONDUCT = {}\n// @conduct end';
  const src = `const x = 1\n${ARC_HELPERS}\n${block}\n$: s('bd')\n`;
  const out = stripConductBlock(src);
  assert.ok(!out.includes('@conduct begin'));
  assert.ok(out.includes('@arc helpers begin'));
  assert.ok(out.includes("$: s('bd')"));
});

test('upsertArcCode inserts helpers+CONDUCT before lanes and is idempotent', () => {
  const rows = Array.from({ length: 4 }, (_, i) => ({ A: i / 3, I: 1 - i / 3 }));
  const block = formatConductBlock(rows, 'deadbeef');
  const once = upsertArcCode("const x = 1\n$: s('bd')\n", block);
  assert.ok(once.indexOf('@arc helpers begin') < once.indexOf("$: s('bd')"));
  assert.ok(once.indexOf('@conduct begin') < once.indexOf("$: s('bd')"));
  const twice = upsertArcCode(once, block);
  assert.equal(twice, once);
  assert.equal((once.match(/@arc helpers begin/g) || []).length, 1);
  assert.equal((once.match(/@conduct begin/g) || []).length, 1);
});

test('arcSourceHash ignores generated blocks', () => {
  const src = "const x = 1\n$: s('bd')\n";
  const block = formatConductBlock([{ A: 0.2, I: 0.7 }], 'deadbeef');
  const baked = upsertArcCode(src, block);
  assert.equal(arcSourceHash(baked), arcSourceHash(src));
  const dataOnlyGone = stripConductBlock(baked);
  assert.equal(arcSourceHash(dataOnlyGone), arcSourceHash(src));
});

test('upsertArcCode replaces values in place', () => {
  const rows1 = [{ A: 0, I: 0 }];
  const rows2 = [{ A: 1, I: 1 }];
  const once = upsertArcCode("$: s('bd')\n", formatConductBlock(rows1, 'aaaaaaaa'));
  const twice = upsertArcCode(once, formatConductBlock(rows2, 'bbbbbbbb'));
  assert.ok(!twice.includes('src=aaaaaaaa'));
  assert.ok(twice.includes('src=bbbbbbbb'));
  assert.equal((twice.match(/@conduct begin/g) || []).length, 1);
  assert.ok(twice.includes('[1, 1]'));
});

test('wrapLabeled keeps a column-0 closing paren inside a $: lane', () => {
  const src = "$: stack(\n  s('bd'),\n  s('sd'),\n)\n  .gain(0.5)\n";
  const { code, labels } = wrapLabeled(src);
  assert.equal(labels.length, 1);
  assert.ok(code.startsWith('P(stack('));
  assert.ok(code.includes(')\n  .gain(0.5)\n);'));
  assert.equal((code.match(/^P\(/gm) || []).length, 1);
});
