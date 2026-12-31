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
  DRUM_SOUNDS,
  DRUM_BANKS,
  drumVariantsFor,
} from '../web/drum-model.js';
import { DRUM_STYLES, drumStyleForBpm, generateDrumsForBpm } from '../web/gen/drum-gen.js';
import { makeContext, execute } from './harness.mjs';
import { wrapLabeled } from './strudel-env.mjs';

test('default drum kit exposes 16 instruments with valid slider ranges', () => {
  const kit = defaultDrumKit();
  assert.deepEqual(Object.keys(kit), [
    'kick', 'snare', 'hat', 'openhat', 'rim', 'clap',
    'lowtom', 'midtom', 'hightom', 'ride', 'crash',
    'cowbell', 'shaker', 'tambourine', 'conga', 'agogo',
  ]);
  assert.equal(kit.kick.sound, 'bd');
  assert.equal(kit.kick.bank, 'RolandTR909');
  assert.equal(kit.ride.sound, 'rd');
  assert.equal(kit.crash.sound, 'cr');
  assert.equal(kit.conga.sound, 'perc');
  assert.equal(kit.agogo.sound, 'perc');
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

test('drum variants: every default kit row exposes a real sample/bank list', () => {
  const kit = defaultDrumKit();
  for (const id of Object.keys(kit)) {
    const list = drumVariantsFor(id);
    assert.ok(DRUM_VARIANTS[id], `${id} has a variant table`);
    assert.ok(list.length >= 6, `${id} has at least 6 variants (got ${list.length})`);
    for (const v of list) {
      assert.ok(v.label);
      assert.ok(v.sound);
      assert.ok(v.bank);
      assert.ok(DRUM_SOUNDS.includes(v.sound), `${v.sound} is a known drum sound`);
      assert.ok(DRUM_BANKS.includes(v.bank), `${v.bank} is a known bank`);
    }
    // the row's default sound/bank is offered as the first variant
    assert.equal(list[0].sound, kit[id].sound);
    assert.equal(list[0].bank, kit[id].bank);
  }
  assert.equal(drumVariantsFor('unknown').length, 6);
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
  const st = starterDrumBars(['kick', 'snare', 'hat', 'clap', 'conga'], 16);
  assert.ok(drumBarTokens(st.kick[0]).some((t) => t !== '~'));
  assert.ok(drumBarTokens(st.clap[0]).every((t) => t === '~'), 'unused starter lane stays empty');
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
  assert.match(kick, /drumKit\.kick\.vol\.mul\(maindrum\.machine\.vol\)/);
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
    'const maindrum = { machine: { name: \'Main Drummer\', vol: slider(1, 0, 1.5, 0.01) } }',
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

test('drum style map covers tempo ranges and manual styles', () => {
  assert.equal(drumStyleForBpm(60).id, 'ambient');
  assert.equal(drumStyleForBpm(90).id, 'downtempo');
  assert.equal(drumStyleForBpm(100).id, 'hiphop');
  assert.equal(drumStyleForBpm(120).id, 'house');
  assert.equal(drumStyleForBpm(128).id, 'techno');
  assert.equal(drumStyleForBpm(138).id, 'trance');
  assert.equal(drumStyleForBpm(148).id, 'dubstep');
  assert.equal(drumStyleForBpm(156).id, 'breakbeat');
  assert.equal(drumStyleForBpm(170).id, 'dnb');
  assert.equal(drumStyleForBpm(200).id, 'gabber');
  assert.equal(drumStyleForBpm(128).manual, undefined, 'BPM lookup never lands on a manual style');
  assert.ok(DRUM_STYLES.some((s) => s.id === 'jazz' && s.manual));
  assert.ok(DRUM_STYLES.some((s) => s.id === 'idm' && s.manual));
});

test('BPM groove generator fills only characteristic lanes per style', () => {
  const ids = Object.keys(defaultDrumKit());
  const activeOf = (res) => ids.filter((id) => res.bars[id].some((bar) => bar.some((t) => t !== '~')));
  for (const style of ['ambient', 'downtempo', 'hiphop', 'house', 'techno', 'trance', 'dubstep', 'breakbeat', 'dnb', 'gabber']) {
    const res = generateDrumsForBpm(120, { style, seed: 11, bars: 2, kitIds: ids });
    assert.deepEqual(Object.keys(res.bars), ids, 'every kit lane is present');
    for (const id of ids) {
      assert.equal(res.bars[id].length, 2);
      for (const bar of res.bars[id]) assert.equal(bar.length, 16);
    }
    const active = activeOf(res);
    assert.ok(active.length >= 4, style + ' keeps its core lanes (got ' + active.length + ')');
    assert.ok(active.length <= 7, style + ' stays sparse (got ' + active.length + ')');
    assert.deepEqual(res.active, active);
    assert.ok(active.length < ids.length, style + ' leaves non-characteristic lanes empty');
    const hits = active.flatMap((id) => res.bars[id].flatMap((bar) => bar.filter((t) => t !== '~')));
    assert.ok(hits.length > 0);
    for (const h of hits) assert.ok(drumTokenVelocity(h) > 0);
  }
});

test('dense manual styles (jazz, idm) use more lanes than techno/trance', () => {
  const ids = Object.keys(defaultDrumKit());
  const count = (res) => res.active.length;
  const jazz = generateDrumsForBpm(120, { style: 'jazz', seed: 5, bars: 2, kitIds: ids });
  const idm = generateDrumsForBpm(120, { style: 'idm', seed: 5, bars: 2, kitIds: ids });
  const techno = generateDrumsForBpm(128, { seed: 5, bars: 2, kitIds: ids });
  const trance = generateDrumsForBpm(138, { seed: 5, bars: 2, kitIds: ids });
  assert.equal(jazz.style.id, 'jazz');
  assert.equal(idm.style.id, 'idm');
  assert.equal(techno.style.id, 'techno');
  assert.equal(trance.style.id, 'trance');
  assert.ok(count(jazz) >= 8, 'jazz dense (got ' + count(jazz) + ')');
  assert.ok(count(idm) >= 8, 'idm dense (got ' + count(idm) + ')');
  assert.ok(count(techno) <= 7, 'techno sparse (got ' + count(techno) + ')');
  assert.ok(count(trance) <= 7, 'trance sparse (got ' + count(trance) + ')');
  assert.ok(count(jazz) > count(techno));
  assert.ok(count(idm) > count(trance));
});

test('generator is deterministic per seed and maps legacy tom/perc lanes', () => {
  const a = generateDrumsForBpm(174, { seed: 42 });
  const b = generateDrumsForBpm(174, { seed: 42 });
  assert.deepEqual(a.bars, b.bars);
  const c = generateDrumsForBpm(174, { seed: 43 });
  assert.notDeepEqual(a.bars, c.bars);
  const legacyTom = generateDrumsForBpm(128, { style: 'jazz', seed: 9, bars: 2, kitIds: ['kick', 'snare', 'hat', 'clap', 'tom', 'perc'] });
  assert.ok(legacyTom.active.includes('tom'), 'legacy tom lane receives lowtom hits');
  const legacyPerc = generateDrumsForBpm(128, { style: 'house', seed: 9, bars: 2, kitIds: ['kick', 'snare', 'hat', 'clap', 'tom', 'perc'] });
  assert.ok(legacyPerc.active.includes('perc'), 'legacy perc lane receives conga hits');
  assert.equal(legacyPerc.bars.perc[0].length, 16);
});
