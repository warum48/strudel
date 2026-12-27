import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRUM_MAX_STEPS,
  defaultDrumKit,
  normalizeDrums,
  scanDrumPhrases,
  formatDrumPhrase,
  starterDrumBars,
  emptyDrumBars,
  drumBarTokens,
  drumTokensText,
  drumNextToken,
  drumTokenBase,
  drumTokenVelocity,
  drumTokenWithVelocity,
  normalizeDrumPatternBars,
  effectiveDrumPattern,
  compileDrumLanes,
  DRUM_HELPER_LINES,
  DRUM_VEL_MIN,
  DRUM_VEL_MAX,
  DRUM_VARIANTS,
  drumVariantsFor,
  DRUM_STYLES,
  drumStyleForBpm,
  generateDrumsForBpm,
} from '../web/drum-model.js';
import { makeContext, execute } from './harness.mjs';
import { wrapLabeled } from './strudel-env.mjs';

test('default drum kit exposes 6 instruments with valid slider ranges', () => {
  const kit = defaultDrumKit();
  assert.deepEqual(Object.keys(kit), ['kick', 'snare', 'hat', 'clap', 'tom', 'perc']);
  assert.equal(kit.kick.sound, 'bd');
  assert.equal(kit.kick.bank, 'RolandTR909');
  for (const inst of Object.values(kit)) {
    for (const [key, val] of Object.entries(inst.params)) {
      assert.ok(Number.isFinite(val), `${key} numeric`);
    }
    assert.equal(inst.ranges.cut[0], 50, 'cutoff lower bound must be 50');
  }
  assert.equal(normalizeDrums({}), null);
  const norm = normalizeDrums({ name: 'Kit', defaultPattern: 'DP1', instruments: { kick: { sound: 'bd', bank: 'RolandTR909' } } });
  assert.equal(norm.name, 'Kit');
  assert.ok(norm.instruments.kick);
  assert.equal(norm.instruments.kick.name, 'Kick');
});

test('drum bar tokens and click cycle', () => {
  assert.deepEqual(drumBarTokens('x ~ X o'), ['x', '~', 'X', 'o']);
  assert.equal(drumTokensText(['x', 'X', 'o', '~']), 'x X o ~');
  assert.equal(drumNextToken('~'), 'x');
  assert.equal(drumNextToken('x'), '~');
  assert.equal(drumNextToken('X', true), 'o');
  assert.equal(drumNextToken('o', true), 'x');
  assert.equal(drumNextToken('~', true), 'X');
  assert.equal(drumNextToken('x', true), 'X');
});

test('per-hit velocity tokens: base, value, builder and defaults collapse', () => {
  assert.equal(drumTokenBase('~'), '~');
  assert.equal(drumTokenBase('x0.72'), 'x');
  assert.equal(drumTokenBase('X1.25'), 'X');
  assert.equal(drumTokenBase('o0.3'), 'o');
  assert.equal(drumTokenVelocity('~'), 0);
  assert.equal(drumTokenVelocity('x'), 1);
  assert.equal(drumTokenVelocity('X'), 1.3);
  assert.equal(drumTokenVelocity('o'), 0.45);
  assert.equal(drumTokenVelocity('x0.72'), 0.72);
  assert.equal(drumTokenVelocity('X1.25'), 1.25);
  assert.equal(drumTokenVelocity('o0.3'), 0.3);
  assert.equal(drumTokenWithVelocity('x', 1), 'x');
  assert.equal(drumTokenWithVelocity('X', 1.3), 'X');
  assert.equal(drumTokenWithVelocity('o', 0.45), 'o');
  assert.equal(drumTokenWithVelocity('x', 0.72), 'x0.7');
  assert.equal(drumTokenWithVelocity('x', 0.724), 'x0.7');
  assert.equal(drumTokenWithVelocity('~', 2.4), 'x1.5');
  assert.equal(drumTokenWithVelocity('x', 0), 'x0.05');
  assert.equal(drumTokenVelocity(drumTokenWithVelocity('x', 2.4)), DRUM_VEL_MAX);
  assert.equal(drumTokenVelocity(drumTokenWithVelocity('x', 0)), DRUM_VEL_MIN);
  // click cycle keeps the base type of velocity tokens
  assert.equal(drumNextToken('x0.72'), '~');
  assert.equal(drumNextToken('x0.72', true), 'X');
  assert.equal(drumNextToken('o0.3', true), 'x');
  // bar scanning keeps the explicit volume suffix
  assert.deepEqual(drumBarTokens('x0.72 ~ X1.1 o0.3 ~'), ['x0.72', '~', 'X1.1', 'o0.3', '~']);
  assert.equal(drumTokensText(['x0.72', '~', 'o0.3']), 'x0.72 ~ o0.3');
});

test('drum variants: every default kit row exposes a 3-item test list', () => {
  for (const id of ['kick', 'snare', 'hat', 'clap', 'tom', 'perc']) {
    const list = drumVariantsFor(id);
    assert.ok(DRUM_VARIANTS[id], `${id} has a variant table`);
    assert.equal(list.length, 3);
    for (const v of list) {
      assert.ok(v.label);
      assert.ok(v.sound);
      assert.ok(v.bank);
    }
  }
  assert.equal(drumVariantsFor('unknown').length, 3);
});

test('drumPhrase scanner reads bars, captures ranges, ignores comments and strings', () => {
  const src = `
    // const FAKE = drumPhrase({ kick: ['x ~'] })
    const S = "const STR = drumPhrase({ kick: ['x ~'] })"
    const DP1 = drumPhrase({
      kick: [
        'x ~ x ~',
        '~ ~ x ~',
      ],
      snare: [
        '~ ~ ~ ~',
        '~ ~ x ~',
      ],
    })
  `;
  const list = scanDrumPhrases(src);
  assert.equal(list.length, 1);
  const p = list[0];
  assert.equal(p.name, 'DP1');
  assert.equal(p.kind, 'drums');
  assert.deepEqual(p.ids, ['kick', 'snare']);
  assert.equal(p.barCount, 2);
  assert.equal(p.steps, 4);
  assert.deepEqual(p.rows.kick.bars[0].tokens, ['x', '~', 'x', '~']);
  assert.deepEqual(p.rows.snare.bars[1].tokens, ['~', '~', 'x', '~']);
  assert.equal(src.slice(p.rows.kick.bars[0].start, p.rows.kick.bars[0].end), "'x ~ x ~'");
  assert.match(src.slice(p.start, p.end), /^const DP1 = drumPhrase\([\s\S]*\)$/);
  assert.equal(p.sourceKey.length > 0, true);
});

test('formatDrumPhrase round-trips through scanner and normalizes bar widths', () => {
  const bars = normalizeDrumPatternBars({
    kick: ['x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'],
    snare: ['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'],
    hat: ['x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'],
  }, ['kick', 'snare', 'hat', 'clap'], 1);
  assert.deepEqual(Object.keys(bars), ['kick', 'snare', 'hat', 'clap']);
  assert.equal(bars.clap[0].split(/\s+/).length, 16);
  const code = formatDrumPhrase('DP1', bars);
  const [p] = scanDrumPhrases(code);
  assert.equal(p.name, 'DP1');
  assert.equal(p.barCount, 1);
  assert.equal(p.steps, 16);
  assert.deepEqual(p.rows.kick.bars[0].tokens, bars.kick[0].split(/\s+/));
  const empt = emptyDrumBars(['kick', 'snare'], 2, 8);
  assert.equal(empt.kick.length, 2);
  assert.equal(drumBarTokens(empt.kick[0]).length, 8);
  const st = starterDrumBars(['kick', 'snare', 'hat', 'clap', 'tom', 'perc'], 16);
  assert.ok(drumBarTokens(st.kick[0]).some((t) => t !== '~'));
});

test('effectiveDrumPattern follows cell inherit / rest / override', () => {
  const drums = { id: 'drums', defaultPattern: 'DP1' };
  assert.equal(effectiveDrumPattern(drums, { cells: {} }), 'DP1');
  assert.equal(effectiveDrumPattern(drums, { cells: { drums: null } }), null);
  assert.equal(effectiveDrumPattern(drums, { cells: { drums: 'DP2' } }), 'DP2');
});

test('compileDrumLanes emits native sample lanes with hits, velocity, kit params and spans', () => {
  const kit = defaultDrumKit();
  const form = [
    { name: 'A', bars: 8, cells: {} },
    { name: 'B', bars: 8, cells: { drums: null } },
    { name: 'C', bars: 4, cells: { drums: 'DP2' } },
  ];
  const patterns = {
    DP1: {
      bars: {
        kick: ['x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'],
        snare: ['~ ~ ~ ~ X ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'],
      },
    },
    DP2: {
      bars: {
        kick: ['x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'],
      },
    },
  };
  const lanes = compileDrumLanes({ form, drums: { id: 'drums', defaultPattern: 'DP1', instruments: kit }, patterns });
  assert.equal(lanes.length, 2, 'kick + snare lanes, silent instruments skipped');
  const kick = lanes.find((l) => l.includes("s('bd')"));
  assert.ok(kick);
  assert.match(kick, /\.bank\('RolandTR909'\)/);
  assert.match(kick, /drumHits\(DP1\.kick\)/);
  assert.match(kick, /drumVelocity\(DP1\.kick\)/);
  assert.match(kick, /drumKit\.kick\.cut/);
  assert.match(kick, /drumKit\.kick\.vol/);
  assert.match(kick, /\.label\('drumKit\.kick'\)/);
  assert.match(kick, /arrange\(/);
  assert.match(kick, /\[8, silence\]/);
  assert.match(kick, /drumHits\(DP2\.kick\)/);
  const snare = lanes.find((l) => l.includes("s('sd')"));
  assert.ok(snare);
  assert.match(snare, /\[12, silence\]/, 'adjacent rest sections merge into one silence span');
});

test('compiled drum machine evaluates to native events with hits, velocities and rests', () => {
  const kit = { kick: defaultDrumKit().kick };
  const form = [
    { name: 'A', bars: 2, cells: {} },
    { name: 'B', bars: 2, cells: { drums: null } },
  ];
  const patterns = {
    DP1: { bars: { kick: ['x ~ ~ ~ X ~ ~ ~ x0.6 ~ ~ ~ ~ ~ ~ ~'] } },
  };
  const lanes = compileDrumLanes({ form, drums: { id: 'drums', defaultPattern: 'DP1', instruments: kit }, patterns });
  assert.equal(lanes.length, 1);
  const src = [
    ...DRUM_HELPER_LINES,
    "const DP1 = drumPhrase({ kick: ['x ~ ~ ~ X ~ ~ ~ x0.6 ~ ~ ~ ~ ~ ~ ~'] })",
    'const drumKit = { kick: { vol: slider(0.8, 0, 2, 0.01), cut: slider(9000, 50, 12000, 10), decay: slider(0.2, 0.01, 2, 0.01), pan: slider(0.5, 0, 1, 0.01) } }',
    lanes[0],
  ].join('\n');
  const pats = [];
  const ctx = makeContext(pats);
  execute(ctx, wrapLabeled(src).code, 'drum-probe');
  assert.equal(pats.length, 1);
  const hits = [];
  for (let c = 0; c < 4; c++) {
    for (const h of pats[0].queryArc(c, c + 1)) {
      if (!h.hasOnset()) continue;
      hits.push({ c, at: Number(h.whole.begin.valueOf()) - c, s: h.value.s, vel: Number(h.value.velocity ?? 1) });
    }
  }
  assert.deepEqual(hits.map((h) => [h.c, h.at]), [
    [0, 0], [0, 0.25], [0, 0.5],
    [1, 0], [1, 0.25], [1, 0.5],
  ]);
  assert.ok(Math.abs(hits[1].vel - 1.3) < 1e-6);
  assert.equal(hits.length, 6, 'section B is silent (rest)');
});
