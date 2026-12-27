import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {
  parseHybrid,
  writeHybrid,
  effectivePartPattern,
  effectivePartPresent,
  setPartCell,
  setPartDefaultPattern,
  setPartSound,
  addHybridSection,
  splitHybridSection,
  removeHybridSection,
  setHybridSectionMeta,
  moveHybridSection,
  codeOnlyRows,
  addDrums,
  removeDrums,
  setDrumCell,
  setDrumsDefaultPattern,
  addDrumPattern,
  duplicateDrumPattern,
  removeDrumPattern,
  setDrumInstrumentSound,
  setDrumInstrumentBank,
} from '../web/hybrid-model.js';
import { addOscillator, addModule, setCell, addAutomation, compileRig } from '../web/rig-model.js';
import { makeContext } from './harness.mjs';
import { wrapLabels } from './strudel-env.mjs';

const V3 = fs.readFileSync('tracks/trip-hop/tobin-ironwood-87-v3.js', 'utf8');

function runTrack(src) {
  const pats = [];
  const ctx = makeContext(pats);
  vm.createContext(ctx);
  vm.runInContext(wrapLabels(src), ctx);
  return pats;
}

function countBar(pats, bar) {
  return pats.reduce((n, p) => n + p.queryArc(bar, bar + 1)
    .filter((h) => h.hasOnset() && Number(h.value.gain ?? 1) > 0.001).length, 0);
}

test('parses the Ironwood v3 hybrid reference (FORM, VOICES, SOUNDS, phrases)', () => {
  const m = parseHybrid(V3);
  assert.ok(m?.hybrid);
  assert.deepEqual(m.form.map((s) => s.name), ['DUST', 'ROOTS', 'CRAWL', 'SWARM', 'GLASS', 'BEAST', 'SHATTER', 'TAIL']);
  assert.deepEqual(m.form.map((s) => s.bars), [8, 8, 16, 8, 16, 16, 16, 8]);
  assert.deepEqual(Object.keys(m.parts), ['sub', 'reese', 'beast', 'padA', 'padB', 'shard', 'voice']);
  assert.ok(m.sounds.includes('sub_sine'));
  assert.ok(m.sounds.includes('acid303_native'));
  assert.ok(m.nativePatterns.P_SUB_A);
  assert.equal(m.nativePatterns.P_PAD_A.bars.length, 4, 'P_PAD_A is 4 source bars with .slow(2)');
  const glass = m.form.find((s) => s.name === 'GLASS');
  assert.equal(glass.cells.sub, 'P_SUB_B');
  assert.equal(glass.cells.padA, null);
  assert.equal(glass.cells.padB, 'P_PAD_B');
  assert.equal(effectivePartPattern(m, glass, 'sub'), 'P_SUB_B');
  assert.equal(effectivePartPattern(m, glass, 'padA'), null);
  assert.equal(effectivePartPresent(m, glass, 'padA'), false);
  assert.equal(effectivePartPattern(m, m.form[0], 'padA'), 'P_PAD_A');
  assert.equal(m.nativeAutomation.length, 7);
});

test('writeHybrid round-trips the reference track and preserves its events', () => {
  const m = parseHybrid(V3);
  const out = writeHybrid(V3, m);
  const m2 = parseHybrid(out);
  assert.deepEqual(m2.form, m.form);
  assert.deepEqual(m2.parts, m.parts);
  assert.deepEqual(m2.nativePatterns, m.nativePatterns);
  assert.deepEqual(m2.nativeAutomation, m.nativeAutomation);
  assert.equal(m2.form[4].cells.sub, 'P_SUB_B');
  const a = runTrack(V3);
  const b = runTrack(out);
  assert.equal(countBar(a, 0), countBar(b, 0));
  assert.equal(countBar(a, 24), countBar(b, 24));
  assert.equal(countBar(a, 40), countBar(b, 40));
  assert.equal(writeHybrid(out, m2), out, 'idempotent');
});

test('native part cells, default pattern and sound template edits', () => {
  const m = parseHybrid(V3);
  const glassIdx = m.form.findIndex((s) => s.name === 'GLASS');
  const sub = m.parts.sub;
  assert.equal(sub.sound, 'sub_sine');
  assert.equal(setPartCell(m, glassIdx, 'sub', 'P_SUB_A'), true);
  assert.equal(m.form[glassIdx].cells.sub, 'P_SUB_A');
  assert.equal(effectivePartPattern(m, m.form[glassIdx], 'sub'), 'P_SUB_A');
  assert.equal(setPartCell(m, glassIdx, 'sub', null), true);
  assert.equal(m.form[glassIdx].cells.sub, null);
  assert.equal(effectivePartPattern(m, m.form[glassIdx], 'sub'), null);
  assert.equal(setPartCell(m, glassIdx, 'sub', undefined), true);
  assert.equal('sub' in m.form[glassIdx].cells, false);
  assert.equal(setPartCell(m, glassIdx, 'sub', 'NO_SUCH'), false);
  assert.equal(setPartDefaultPattern(m, 'sub', 'P_SUB_B'), true);
  assert.equal(m.parts.sub.pattern, 'P_SUB_B');
  assert.equal(setPartDefaultPattern(m, 'sub', 'NO_SUCH'), false);
  assert.equal(setPartSound(m, 'sub', 'acid303_native'), true);
  assert.equal(m.parts.sub.sound, 'acid303_native');
  assert.equal(setPartSound(m, 'sub', 'nope'), false);
  const out = writeHybrid(V3, m);
  assert.match(out, /sound: 'acid303_native'/);
  const m2 = parseHybrid(out);
  assert.equal(m2.parts.sub.pattern, 'P_SUB_B');
  assert.equal(m2.parts.sub.sound, 'acid303_native');
});

test('hybrid section add/split/move/rename/remove keeps FORM + anchors coherent', () => {
  const m = parseHybrid(V3);
  // add after SWARM copies SWARM values/cells
  const added = addHybridSection(m, 3);
  assert.equal(added, 4);
  assert.equal(m.form.length, 9);
  assert.equal(m.form[4].name, 'SEC 9');
  assert.deepEqual(m.form[4].values, m.form[3].values);
  assert.deepEqual(m.form[4].cells, m.form[3].cells);
  assert.equal(m.form[4].bars, 8);
  // rename DUST -> DUSTX updates anchored automation on write
  assert.equal(setHybridSectionMeta(m, 0, { name: 'DUSTX', bars: 10 }), true);
  assert.equal(m.form[0].name, 'DUSTX');
  assert.equal(m.form[0].bars, 10);
  assert.equal(m.nativeAutomationDirty, true);
  assert.ok(m.nativeAutomation[0].points.some((p) => p.length >= 3 && p[0] === 'DUSTX'));
  assert.ok(!m.nativeAutomation[0].points.some((p) => p[0] === 'DUST'));
  // move SEC 9 back before CRAWL
  assert.equal(moveHybridSection(m, 4, -1), true);
  assert.equal(m.form[3].name, 'SEC 9');
  // split CRAWL (16 bars) into 8 + 8
  const ci = m.form.findIndex((s) => s.name === 'CRAWL');
  const ni = splitHybridSection(m, ci);
  assert.equal(ni, ci + 1);
  assert.equal(m.form[ci].bars, 8);
  assert.equal(m.form[ni].bars, 8);
  assert.equal(m.form[ni].name, 'CRAWL 2');
  assert.deepEqual(m.form[ni].values, m.form[ci].values);
  assert.deepEqual(m.form[ni].cells, m.form[ci].cells);
  // remove section: points anchored to it disappear, native automation rewritten
  m.automation = [{ target: 'x.cut', points: [[0, 1], [40, 2], [80, 0.5]], step: false, off: false }];
  const ri = m.form.findIndex((s) => s.name === 'ROOTS');
  assert.equal(removeHybridSection(m, ri), true);
  assert.ok(!m.nativeAutomation.some((l) => l.points.some((p) => p[0] === 'ROOTS')));
  assert.equal(m.automation[0].points[1][0], 32, 'overlay automation points after removed span shift left');
  const out = writeHybrid(V3, m);
  const m2 = parseHybrid(out);
  assert.equal(m2.form.length, m.form.length);
  assert.ok(m2.nativeAutomation.every((l) => l.points.every((p) => p[0] !== 'ROOTS')));
  assert.ok(!out.includes("['ROOTS'"), 'removed anchor gone from AUTOMATION literal');
  assert.match(out, /name: 'CRAWL 2'/);
  runTrack(out);
});

test('overlay oscillator/module/automation edits compile into the native track', () => {
  const m = parseHybrid(V3);
  assert.equal(m.patternPrefix, 'RP');
  const base = runTrack(V3);
  const osc = addOscillator(m, 'saw', { name: 'Overlay Saw', patternName: 'Overlay line' });
  assert.equal(osc.id, 'osc1');
  assert.equal(osc.defaultPattern, 'RP1');
  assert.ok(m.patterns.RP1);
  setCell(m, 0, osc.id, null); // rest in DUST
  const mod = addModule(m, {
    call: 'idmDrummer',
    title: 'IDM Drummer',
    name: 'IDM overlay',
    params: [{ key: 'dens', def: 0.5, min: 0, max: 1, step: 0.01 }],
  });
  assert.equal(mod.id, 'mod1');
  assert.equal(addAutomation(m, 'osc1.cut', [[0, 1], [16, 0.4]]).target, 'osc1.cut');
  const out = writeHybrid(V3, m);
  assert.match(out, /const RIG_OVERLAY = \{/);
  assert.match(out, /patternPrefix: 'RP'/);
  assert.match(out, /const RP1 = rigOverlayPhrase\(\[/);
  assert.match(out, /const rigOverlayInstruments = \{/);
  assert.match(out, /\.label\('rig\.osc1'\)/);
  assert.match(out, /\$: idmDrummer\(\{/);
  assert.match(out, /const RIG_AUTO = \{/);
  assert.match(out, /'osc1\.cut'/);
  const m2 = parseHybrid(out);
  assert.equal(m2.oscillators.length, 1);
  assert.equal(m2.oscillators[0].name, 'Overlay Saw');
  assert.deepEqual(m2.patterns.RP1.bars, m.patterns.RP1.bars);
  assert.equal(m2.modules.length, 1);
  assert.equal(m2.automation.length, 1);
  const pats = runTrack(out);
  assert.ok(pats.length > base.length, 'overlay lanes were added');
  assert.equal(pats.length, base.length + 2, 'one overlay oscillator lane + one module lane');
  const overlayHaps = pats.flatMap((p) => p.queryArc(0, 1))
    .filter((h) => h.hasOnset() && h.value.label === 'rig.osc1');
  assert.equal(overlayHaps.length, 0, 'osc1 rests in DUST');
  const overlayHapsBar = runTrack(out).flatMap((p) => p.queryArc(8, 9))
    .filter((h) => h.hasOnset() && h.value.label === 'rig.osc1');
  assert.ok(overlayHapsBar.length > 0, 'osc1 plays in ROOTS via default pattern');
  assert.equal(m2.form[0].cells.osc1, null);
  assert.equal(m2.form[4].cells.osc1, undefined, 'GLASS inherits default pattern');
  // removing all overlay content strips the managed region
  m.oscillators.length = 0;
  m.modules.length = 0;
  m.patterns = {};
  m.automation = [];
  for (const sec of m.form) {
    delete sec.cells.osc1;
    delete sec.cells.mod1;
  }
  const cleaned = writeHybrid(V3, m);
  assert.ok(!cleaned.includes('RIG overlay (panel-managed)'));
  assert.equal(cleaned, V3);
});

test('overlay worklet and WASM presets compile their specific runtime code', () => {
  const acid = parseHybrid(V3);
  addOscillator(acid, 'acid303', { name: 'Acid overlay' });
  const acidSrc = writeHybrid(V3, acid);
  assert.match(acidSrc, /const ACID303_SRC = '/);
  assert.match(acidSrc, /\.worklet\(ACID303_SRC,/);
  assert.match(acidSrc, /const RIG_OVERLAY = \{/);
  runTrack(acidSrc);

  const wasm = parseHybrid(V3);
  addOscillator(wasm, 'plaits', { name: 'Plaits overlay' });
  const wasmSrc = writeHybrid(V3, wasm);
  assert.match(wasmSrc, /\.s\('plaits'\)/);
  assert.match(wasmSrc, /\.engine\(/);
  assert.match(wasmSrc, /\.harmonics\(/);
  assert.match(wasmSrc, /panel-only/);
  const m2 = parseHybrid(wasmSrc);
  assert.equal(m2.oscillators[0].preset, 'plaits');
  assert.equal(m2.oscillators[0].params.engine, 0);
});


test('sound swap rewrites the instrument leaf from SOUNDS.params (knobs follow the sound)', () => {
  const m = parseHybrid(V3);
  assert.deepEqual(Object.keys(m.partInstruments.reese.params), ['vol', 'cut', 'drive']);
  assert.equal(setPartSound(m, 'reese', 'supersaw_pad'), true);
  const out = writeHybrid(V3, m);
  const leaf = /reese: \{([^\n]*)\},/.exec(out);
  assert.ok(leaf);
  assert.match(leaf[1], /vol: slider\(0\.34, 0, 0\.8, 0\.01\)/);
  assert.match(leaf[1], /cut: slider\(1800, 50, 8000, 10\)/);
  assert.match(leaf[1], /detune: slider\(0\.18, 0, 0\.6, 0\.01\)/);
  assert.doesNotMatch(leaf[1], /drive:/, 'old drive knob is removed');
  const m2 = parseHybrid(out);
  assert.deepEqual(Object.keys(m2.partInstruments.reese.params), ['vol', 'cut', 'detune']);
  assert.equal(m2.partInstruments.reese.params.detune.value, 0.18);
  assert.ok(runTrack(out).length);
  // next swap removes detune and adds morph, keeps mix vol
  setPartSound(m2, 'reese', 'beast_fm');
  const out2 = writeHybrid(out, m2);
  const leaf2 = /reese: \{([^\n]*)\},/.exec(out2);
  assert.match(leaf2[1], /morph: slider\(2\.5, 0, 8, 0\.1\)/);
  assert.doesNotMatch(leaf2[1], /detune:/);
  assert.match(leaf2[1], /vol: slider\(0\.34, 0, 1\.6, 0\.01\)/);
  assert.equal(parseHybrid(out2).parts.reese.sound, 'beast_fm');
});

test('code-only rows are derived from FORM values automatically (no editable:false flags)', () => {
  const m = parseHybrid(V3);
  const rows = codeOnlyRows(m).map((r) => r.key);
  assert.deepEqual(rows, ['kick', 'snare', 'ghost', 'hat', 'brk', 'shred', 'metal', 'tabla', 'bed']);
  for (const part of Object.keys(m.parts)) assert.ok(!rows.includes(part));
  // adding an editable part removes its key from the locked list only if it was listed
  const m2 = parseHybrid(V3);
  m2.form[0].values.lead = 1;
  m2.parts.lead = { name: 'Lead', inst: 'keys.shard', sound: 'voice_far', pattern: 'P_VOICE_A' };
  assert.ok(!codeOnlyRows(m2).map((r) => r.key).includes('lead'));
});

test('overlay-only mode on TIMELINE tracks appends only RIG_OVERLAY, cells/mods round-trip', () => {
  const old = `// old timeline track
setcpm(120 / 4)
const instruments = { drums: { name: 'Drums', kick: { name: 'Kick', vol: slider(0.5, 0, 1, 0.01) } } }
const TIMELINE = [
  { bars: 4, name: 'A', values: { kick: 1 } },
  { bars: 4, name: 'B', values: { kick: 0 } },
]
$: s('bd').gain(instruments.drums.kick.vol)
`;
  const m = parseHybrid(old);
  assert.ok(m?.overlayOnly);
  assert.deepEqual(m.form.map((s) => `${s.name}:${s.bars}`), ['A:4', 'B:4']);
  assert.deepEqual(codeOnlyRows(m).map((r) => r.key), ['kick']);
  const osc = addOscillator(m, 'saw', { name: 'Saw top' });
  const mod = addModule(m, {
    call: 'idmDrummer', title: 'IDM Drummer', name: 'IDM overlay',
    params: [{ key: 'dens', def: 0.5, min: 0, max: 1, step: 0.01 }],
  });
  setCell(m, 1, osc.id, null);
  const out = writeHybrid(old, m);
  assert.ok(out.startsWith(old.trimEnd()), 'native TIMELINE code untouched before the region');
  assert.ok(out.includes('// ── RIG overlay (panel-managed)'));
  assert.match(out, /cells:/);
  const m2 = parseHybrid(out);
  assert.ok(m2.overlayOnly);
  assert.equal(m2.oscillators.length, 1);
  assert.equal(m2.modules.length, 1);
  assert.equal(m2.form[0].cells.osc1, undefined);
  assert.equal(m2.form[1].cells.osc1, null);
  assert.equal(m2.form[0].cells.mod1, true);
  assert.deepEqual(m2.patterns.RP1.bars, m.patterns.RP1.bars);
  const pats = runTrack(out);
  assert.equal(pats.length, 3, 'native lane + overlay osc lane + module lane');
  assert.ok(pats.slice(1).every((p) => p.queryArc(0, 1).length >= 0));
  // removing overlay content restores the original file exactly
  m2.oscillators.length = 0;
  m2.modules.length = 0;
  m2.patterns = {};
  m2.automation = [];
  for (const sec of m2.form) { sec.cells = {}; delete sec.mods; }
  assert.equal(writeHybrid(out, m2), old);
});

test('overlay-only mode works for plain arrange tracks via parseArrangeTrack', () => {
  const old = `// plain arrange
let bd = s("bd")
let sd = s("sd")
arrange([4, bd], [8, stack(bd, sd)])
`;
  const m = parseHybrid(old);
  assert.ok(m?.overlayOnly, 'sections came from arrange');
  assert.equal(m.form.length, 2);
  assert.equal(m.form.reduce((n, s) => n + s.bars, 0), 12);
  addOscillator(m, 'acid', { name: 'Top Acid' });
  const out = writeHybrid(old, m);
  assert.match(out, /const RIG_OVERLAY = \{/);
  assert.match(out, /const RP1 = rigOverlayPhrase\(\[/);
  assert.ok(!out.includes('const FORM ='), 'no FORM object was added to the old track');
  assert.equal(parseHybrid(out).oscillators.length, 1);
});


test('drums: addDrums on a hybrid track writes overlay kit, patterns and native sample lanes', () => {
  const m = parseHybrid(V3);
  assert.equal(m.drums, null);
  const id = addDrums(m);
  assert.equal(id, 'drums');
  assert.ok(m.drums);
  assert.deepEqual(Object.keys(m.drums.instruments), [
    'kick', 'snare', 'hat', 'openhat', 'rim', 'clap',
    'lowtom', 'midtom', 'hightom', 'ride', 'crash',
    'cowbell', 'shaker', 'tambourine', 'conga', 'agogo',
  ]);
  assert.equal(m.drums.defaultPattern, 'DP1');
  assert.ok(m.drumPatterns.DP1);
  assert.equal(m.drumPatterns.DP1.bars.kick.length, 1);
  const out = writeHybrid(V3, m);
  assert.match(out, /\/\/ ── RIG overlay \(panel-managed\)/);
  assert.match(out, /const RIG_OVERLAY = \{/);
  assert.match(out, /name: 'Drum Machine'/);
  assert.match(out, /const drumPhrase = \(rows\) => rows/);
  assert.match(out, /const DP1 = drumPhrase\(\{/);
  assert.match(out, /const drumHits =/);
  assert.match(out, /drumKit: \{/);
  assert.match(out, /drumKit\.kick\.vol: slider|vol: slider\(/);
  assert.match(out, /s\('bd'\)\.bank\('RolandTR909'\)\.struct\(drumHits\(DP1\.kick\)\)/);
  assert.match(out, /arrange\(/);
  const m2 = parseHybrid(out);
  assert.equal(m2.drums.id, 'drums');
  assert.equal(m2.drums.defaultPattern, 'DP1');
  assert.deepEqual(Object.keys(m2.drumPatterns), ['DP1']);
  assert.equal(m2.drumPatterns.DP1.bars.kick[0], m.drumPatterns.DP1.bars.kick[0]);
  assert.equal(m2.drums.instruments.kick.sound, 'bd');
  assert.equal(m2.drums.instruments.kick.bank, 'RolandTR909');
  // writing again is idempotent
  assert.equal(writeHybrid(out, m2), out);
  // compiled track evaluates and keeps native events plus new drum hits
  const pats = runTrack(out);
  assert.ok(pats.length > runTrack(V3).length, 'drum lanes appended');
  const hits = pats.slice(-6).reduce((n, p) => n + p.queryArc(0, 1)
    .filter((h) => h.hasOnset() && String(h.value.s || '').match(/^(bd|sd|hh|cp|lt|rim)$/)).length, 0);
  assert.ok(hits >= 2, 'drum machine sounds in the first bar');
});

test('drums: section cells, pattern CRUD, sound/bank and slider sync survive write/parse', () => {
  const m = parseHybrid(V3);
  addDrums(m);
  const glass = m.form.findIndex((s) => s.name === 'GLASS');
  assert.equal(setDrumCell(m, 0, null), true);
  assert.equal(m.form[0].cells.drums, null);
  assert.equal(setDrumCell(m, glass, 'DP2'), false, 'unknown pattern is rejected');
  const dp2 = addDrumPattern(m, { from: 'DP1' });
  assert.equal(dp2, 'DP2');
  assert.equal(m.drumPatterns.DP2.bars.kick[0], m.drumPatterns.DP1.bars.kick[0]);
  assert.equal(setDrumCell(m, glass, 'DP2'), true);
  assert.equal(setDrumsDefaultPattern(m, 'DP2'), true);
  assert.equal(setDrumsDefaultPattern(m, 'NOPE'), false);
  assert.equal(removeDrumPattern(m, 'DP1'), true, 'DP1 is unused after default swap');
  assert.equal(m.drumPatterns.DP1, undefined);
  assert.equal(removeDrumPattern(m, 'DP2'), false, 'default pattern stays');
  const dup = duplicateDrumPattern(m, 'DP2');
  assert.ok(dup);
  assert.ok(m.drumPatterns[dup]);
  assert.equal(removeDrumPattern(m, dup), true);
  assert.equal(setDrumInstrumentSound(m, 'kick', 'sd'), true);
  assert.equal(setDrumInstrumentSound(m, 'kick', ''), false);
  assert.equal(setDrumInstrumentBank(m, 'kick', 'RolandTR808'), true);
  const out = writeHybrid(V3, m);
  assert.match(out, /sound: 'sd'/);
  assert.match(out, /bank: 'RolandTR808'/);
  assert.match(out, /s\('sd'\)\.bank\('RolandTR808'\)\.struct\(drumHits\(DP2\.kick\)\)/);
  const m2 = parseHybrid(out);
  assert.equal(m2.drums.instruments.kick.sound, 'sd');
  assert.equal(m2.drums.instruments.kick.bank, 'RolandTR808');
  assert.equal(m2.drums.defaultPattern, 'DP2');
  assert.equal(m2.form[0].cells.drums, null);
  assert.equal(m2.form[glass].cells.drums, 'DP2');
  // Simulate a TONE slider edit in the generated kit block: parse keeps it.
  const blockStart = out.indexOf('drumKit: {');
  assert.ok(blockStart > 0);
  const kickAt = out.indexOf('kick: {', blockStart);
  const volAt = out.indexOf('vol: slider(', kickAt);
  const edited = out.slice(0, volAt) + out.slice(volAt).replace(/vol: slider\([^)]*\)/, 'vol: slider(0.77, 0, 2, 0.01)');
  const m3 = parseHybrid(edited);
  assert.equal(m3.drums.instruments.kick.params.vol, 0.77);
  // Re-writing from that model keeps the edited slider value.
  const out3 = writeHybrid(edited, m3);
  assert.match(out3, /kick: \{[\s\S]*?vol: slider\(0\.77, 0, 2, 0\.01\)/);
  // removing the drum machine deletes its patterns, cells and lanes
  removeDrums(m);
  assert.equal(m.drums, null);
  assert.deepEqual(m.drumPatterns, {});
  assert.ok(!('drums' in (m.form[0].cells || {})));
  assert.ok(!('drums' in (m.form[glass].cells || {})));
  const clean = writeHybrid(out, m);
  assert.ok(!clean.includes('DP1'));
  assert.ok(!clean.includes('drumPhrase'));
});

test('drums: overlay-only legacy track gets a managed drum machine and restores exactly on removal', () => {
  const old = `// old timeline track
setcpm(120 / 4)
const instruments = { drums: { name: 'Drums', kick: { name: 'Kick', vol: slider(0.5, 0, 1, 0.01) } } }
const TIMELINE = [
  { bars: 4, name: 'A', values: { kick: 1 } },
  { bars: 4, name: 'B', values: { kick: 0 } },
]
$: s('bd').struct(m('x ~ x ~')).gain(instruments.drums.kick.vol)
`;
  const m = parseHybrid(old);
  assert.ok(m?.overlayOnly);
  const id = addDrums(m);
  assert.equal(id, 'drums');
  assert.equal(setDrumCell(m, 1, null), true);
  const out = writeHybrid(old, m);
  assert.ok(out.startsWith(old.trimEnd()), 'native TIMELINE code stays untouched');
  assert.ok(!out.includes('const FORM ='), 'no FORM added to a legacy track');
  const m2 = parseHybrid(out);
  assert.ok(m2.overlayOnly);
  assert.equal(m2.drums.id, 'drums');
  assert.equal(m2.form[0].cells.drums, undefined);
  assert.equal(m2.form[1].cells.drums, null);
  assert.ok(m2.drumPatterns.DP1);
  const pats = runTrack(out);
  assert.ok(pats.length >= 2, 'native lane + drum machine lanes');
  // removing the machine strips the managed region and restores the original
  removeDrums(m2);
  m2.form.forEach((s) => delete s.cells?.drums);
  assert.equal(writeHybrid(out, m2), old);
});
