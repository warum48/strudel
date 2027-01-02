import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RIG_PRESETS,
  compileRig,
  parseRig,
  starterRig,
  starterLiveRig,
  addOscillator,
  removeOscillator,
  addSection,
  splitSection,
  removeSection,
  setSectionMeta,
  setDefaultPattern,
  setCell,
  effectivePattern,
  addPattern,
  duplicatePattern,
  renamePattern,
  removePattern,
  nextPatternId,
  addModule,
  removeModule,
  setModulePresence,
  setModuleParam,
  setModuleOverride,
  effectiveModuleParam,
  addAutomation,
  removeAutomation,
  setAutomationPoints,
  setAutomationFlag,
  rigParamTargets,
  rigAutomationLanes,
  setOscPolyphony,
  setOscVoices,
  oscVoiceLimit,
  limitChordLayers,
  barsForVoice,
  addLane,
  removeLane,
  setLaneDefaultPattern,
  setLaneCell,
  oscLanes,
  toneOwnerOf,
  setOscToneLink,
  addDrums,
  removeDrums,
  setDrumCell,
  setDrumsDefaultPattern,
  addDrumPattern,
  duplicateDrumPattern,
  removeDrumPattern,
  effectiveDrumPattern,
} from '../web/rig-model.js';
import { makeContext } from './harness.mjs';
import { wrapLabels } from './strudel-env.mjs';
import vm from 'node:vm';

function runTrack(src) {
  const pats = [];
  const ctx = makeContext(pats);
  vm.createContext(ctx);
  vm.runInContext(wrapLabels(src), ctx);
  return pats;
}

function onsets(pat, bar) {
  return pat.queryArc(bar, bar + 1).filter((h) => h.hasOnset());
}

test('presets define safe slider ranges and starter patterns', () => {
  const keys = Object.keys(RIG_PRESETS);
  assert.ok(keys.length >= 4, 'several oscillator presets');
  for (const key of keys) {
    const p = RIG_PRESETS[key];
    assert.ok(p.label, `${key} has label`);
    assert.ok(p.starter.length >= 1, `${key} has a starter pattern`);
    const vol = p.params.find((x) => x.key === 'vol');
    assert.ok(vol, `${key} has vol`);
    for (const def of p.params) {
      assert.ok(Number.isFinite(def.def), `${key}.${def.key} default`);
      assert.ok(def.min <= def.def && def.def <= def.max, `${key}.${def.key} default in range`);
      if (def.key === 'cut') assert.ok(def.min >= 50, 'cutoff min must stay >= 50');
      assert.ok(def.step > 0, `${key}.${def.key} step`);
    }
  }
});

test('starterRig compiles and parses back to the same model', () => {
  const model = starterRig();
  assert.ok(model.bpm > 0);
  assert.ok(model.oscillators.length >= 1);
  assert.ok(model.form.length >= 1);
  for (const osc of model.oscillators) {
    assert.ok(model.patterns[osc.defaultPattern], 'default pattern exists');
  }
  const src = compileRig(model);
  assert.match(src, /const RIG = /);
  assert.match(src, /const P1 = phrase\(\[/);
  assert.match(src, /const instruments = \{/);
  assert.match(src, /note\(P1\)/);
  assert.doesNotMatch(src, /"/, 'no double-quoted strings: stock Strudel wraps them as mini-notation');
  const back = parseRig(src);
  assert.deepEqual(back, model);
});

test('starterLiveRig is a one-bar form with no instruments and compiles to silence', () => {
  const model = starterLiveRig();
  assert.equal(model.form.length, 1);
  assert.equal(model.form[0].bars, 1);
  assert.deepEqual(model.oscillators, []);
  assert.deepEqual(model.modules, []);
  assert.equal(model.drums, undefined);
  const src = compileRig(model);
  assert.match(src, /^\/\/ live session\b/);
  assert.match(src, /\$: silence/);
  assert.doesNotMatch(src, /note\(/);
  const back = parseRig(src);
  assert.deepEqual(back, model);
});

test('compiled track evaluates; section rest is silent and re-entry restarts the pattern', () => {
  const model = starterRig();
  // one oscillator, explicit 3-section form: play 4, rest 4, play 4
  model.oscillators = [model.oscillators[0]];
  const osc = model.oscillators[0];
  osc.defaultPattern = 'P1';
  model.patterns = {
    P1: { name: 'line', bars: ['c3 d3 e3 f3 g3 a3 b3 c4'] },
  };
  model.form = [
    { name: 'A', bars: 4, cells: {} },
    { name: 'B', bars: 4, cells: { [osc.id]: null } },
    { name: 'C', bars: 4, cells: {} },
  ];
  const src = compileRig(model);
  const pats = runTrack(src);
  assert.equal(pats.length, 1, 'one lane');
  const lane = pats[0];
  assert.ok(onsets(lane, 0).length > 0, 'plays in A');
  assert.equal(onsets(lane, 4).length, 0, 'rests in B');
  assert.equal(onsets(lane, 6).length, 0, 'still rests in B');
  const reentry = onsets(lane, 8);
  assert.ok(reentry.length > 0, 're-enters in C');
  const firstA = onsets(lane, 0)[0];
  const firstC = onsets(lane, 8)[0];
  assert.equal(String(firstC.value.note), String(firstA.value.note), 'pattern restarted from bar 1');
  assert.equal(Number(firstC.whole.begin) - 8, Number(firstA.whole.begin), 'same offset in bar');
  // adjacent sections with the same pattern continue phase (merge): 4 + 4 = 8
  model.form = [
    { name: 'A', bars: 4, cells: {} },
    { name: 'B', bars: 4, cells: {} },
  ];
  const lane2 = runTrack(compileRig(model))[0];
  assert.ok(onsets(lane2, 4).length > 0, 'continues into B');
  assert.equal(onsets(lane2, 4)[0].whole.begin.valueOf() % 1, onsets(lane2, 0)[0].whole.begin.valueOf() % 1);
});

test('adding an oscillator creates a new pattern and keeps the form playing', () => {
  const model = starterRig();
  const before = model.oscillators.length;
  const osc = addOscillator(model, 'pluck');
  assert.equal(model.oscillators.length, before + 1);
  assert.equal(osc.preset, 'pluck');
  assert.ok(model.patterns[osc.defaultPattern], 'starter pattern created');
  assert.ok(model.patterns[osc.defaultPattern].bars.length >= 1);
  for (const sec of model.form) {
    assert.equal(effectivePattern(model, sec, osc), osc.defaultPattern);
  }
  const src = compileRig(model);
  const back = parseRig(src);
  assert.equal(back.oscillators.length, before + 1);
  const pats = runTrack(src);
  assert.equal(pats.length, before + 1, 'a lane per oscillator');
});

test('cell overrides: default, rest and explicit pattern', () => {
  const model = starterRig();
  const osc = model.oscillators[0];
  const p2 = addPattern(model, 'second', ['g4 ~ g4 ~']);
  const sec = model.form[0];
  assert.equal(effectivePattern(model, sec, osc), osc.defaultPattern);
  setCell(model, 0, osc.id, null);
  assert.equal(effectivePattern(model, sec, osc), null, 'rest override');
  assert.ok(Object.prototype.hasOwnProperty.call(sec.cells, osc.id));
  setCell(model, 0, osc.id, p2);
  assert.equal(effectivePattern(model, sec, osc), p2);
  setCell(model, 0, osc.id, undefined);
  assert.equal(effectivePattern(model, sec, osc), osc.defaultPattern, 'clearing override inherits default');
  assert.ok(!Object.prototype.hasOwnProperty.call(sec.cells, osc.id));
  setDefaultPattern(model, osc.id, p2);
  assert.equal(osc.defaultPattern, p2);
  assert.equal(effectivePattern(model, sec, osc), p2);
});

test('sections: add copies previous overrides, split preserves bars and cells, remove keeps form', () => {
  const model = starterRig();
  const osc = model.oscillators[0];
  model.form = [
    { name: 'A', bars: 8, cells: { [osc.id]: null } },
    { name: 'B', bars: 8, cells: {} },
  ];
  const added = addSection(model);
  assert.equal(model.form.length, 3);
  assert.equal(added, 2);
  assert.deepEqual(model.form[2].cells, model.form[1].cells);
  assert.equal(model.form[2].name, 'SEC 3');

  model.form[1].bars = 8;
  model.form[1].cells = { [osc.id]: 'P9' };
  const at = splitSection(model, 1);
  assert.equal(model.form.length, 4);
  assert.equal(at, 2);
  assert.equal(model.form[1].bars + model.form[2].bars, 8);
  assert.deepEqual(model.form[2].cells, { [osc.id]: 'P9' });
  assert.equal(model.form[1].name, 'B');
  assert.match(model.form[2].name, /B/);

  const total = model.form.reduce((n, s) => n + s.bars, 0);
  removeSection(model, 2);
  assert.equal(model.form.reduce((n, s) => n + s.bars, 0), total - 4);

  setSectionMeta(model, 0, { name: 'INTRO', bars: 12 });
  assert.equal(model.form[0].name, 'INTRO');
  assert.equal(model.form[0].bars, 12);
  // removing all sections is refused; at least one stays
  while (model.form.length > 1) removeSection(model, model.form.length - 1);
  removeSection(model, 0);
  assert.equal(model.form.length, 1);
});

test('pattern management: new/duplicate/rename/remove guards', () => {
  const model = starterRig();
  const id = nextPatternId(model);
  assert.equal(id, 'P2');
  const bars = ['a3 ~ c4 ~'];
  const p = addPattern(model, 'Sketch', bars);
  assert.equal(p, id);
  assert.deepEqual(model.patterns[p].bars, bars);
  const dup = duplicatePattern(model, p);
  assert.ok(dup !== p);
  assert.equal(model.patterns[dup].name, 'Sketch copy');
  assert.deepEqual(model.patterns[dup].bars, bars);
  renamePattern(model, dup, 'Copy 2');
  assert.equal(model.patterns[dup].name, 'Copy 2');

  const osc = model.oscillators[0];
  const used = osc.defaultPattern;
  assert.equal(removePattern(model, used), false, 'cannot remove a default pattern');
  setDefaultPattern(model, osc.id, dup);
  assert.equal(removePattern(model, used), true, 'unused pattern can be removed');
  assert.ok(!model.patterns[used]);

  const cellPattern = addPattern(model, 'Cell only', ['d4 ~']);
  setCell(model, 0, osc.id, cellPattern);
  assert.equal(removePattern(model, cellPattern), false, 'cannot remove a cell override pattern');
  setCell(model, 0, osc.id, undefined);
  assert.equal(removePattern(model, cellPattern), true);
});

test('removing an oscillator removes its overrides and keeps at least zero oscillators valid', () => {
  const model = starterRig();
  const osc = model.oscillators[0];
  setCell(model, 0, osc.id, null);
  removeOscillator(model, osc.id);
  assert.equal(model.oscillators.length, 0);
  for (const sec of model.form) assert.ok(!(osc.id in sec.cells));
  const src = compileRig(model);
  assert.match(src, /silence/);
  const back = parseRig(src);
  assert.equal(back.oscillators.length, 0);
});

test('parseRig syncs TONE slider edits and setcpm edits back into the model', () => {
  const model = starterRig();
  const osc = model.oscillators[0];
  let src = compileRig(model);
  const before = model.oscillators[0].params;
  const oldCut = before.cut;
  assert.ok(Number.isFinite(oldCut));
  // simulate a TONE slider edit in the generated instruments block
  const re = new RegExp(`(${osc.id}: \\{[\\s\\S]*?cut: slider\\()([0-9.]+)`);
  assert.match(src, re);
  src = src.replace(re, `$1${oldCut + 77}`);
  src = src.replace(/setcpm\([^)]*\)/, 'setcpm(133 / 4)');
  const back = parseRig(src);
  assert.equal(back.oscillators[0].params.cut, oldCut + 77);
  assert.equal(back.bpm, 133);
  // header is preserved too
  assert.equal(back.header, model.header);
});

test('compileRig emits readable native Strudel lanes with arrange spans and labels', () => {
  const model = starterRig();
  model.oscillators = [model.oscillators[0]];
  model.form = [
    { name: 'A', bars: 4, cells: {} },
    { name: 'B', bars: 4, cells: { [model.oscillators[0].id]: null } },
    { name: 'C', bars: 4, cells: {} },
  ];
  const src = compileRig(model);
  assert.match(src, /\$: arrange\(/);
  assert.match(src, /\[4, .*\]/);
  assert.match(src, /\[4, silence\]/);
  assert.match(src, /\.label\('rig\./);
  assert.doesNotMatch(src, /m\("/);
});

const IDM_SPEC = {
  call: 'idmDrummer',
  title: 'IDM Drummer',
  name: 'IDM Drummer',
  label: 'idm.drums',
  params: [
    { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
    { key: 'dens', def: 0.55, min: 0, max: 1, step: 0.005 },
    { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  ],
};

test('complex module: add, presence mask and one helper lane compile/eval', () => {
  const model = starterRig();
  model.oscillators = [];
  const mod = addModule(model, IDM_SPEC);
  assert.equal(mod.id, 'mod1');
  assert.equal(mod.call, 'idmDrummer');
  assert.equal(model.modules.length, 1);
  assert.deepEqual(mod.params, { vol: 0.8, dens: 0.55, seed: 7 });
  for (const sec of model.form) assert.equal(sec.cells.mod1, true);

  let src = compileRig(model);
  let back = parseRig(src);
  assert.equal(back.modules.length, 1);
  assert.equal(back.modules[0].call, 'idmDrummer');
  assert.equal(back.modules[0].label, 'idm.drums');
  assert.deepEqual(back.modules[0].params, { vol: 0.8, dens: 0.55, seed: 7 });
  assert.match(src, /\$: idmDrummer\(\{/);
  assert.match(src, /label: 'idm\.drums'/);
  assert.match(src, /vol: rigLive\('mod1\.vol', slider\(0\.8, 0, 1\.5, 0\.01\)\)/);
  assert.doesNotMatch(src, /\.mask\(/);
  const pats = runTrack(src);
  assert.equal(pats.length, 1, 'module lane');
  assert.ok(onsets(pats[0], 0).length > 0, 'module sounds');

  // presence off in section A (bars 0-8), on in B: one helper instance + mask
  assert.equal(setModulePresence(model, 0, 'mod1', false), true);
  src = compileRig(model);
  assert.match(src, /\.mask\(arrange\(\[8, pure\(0\)\], \[8, pure\(1\)\]\)\)/);
  const gated = runTrack(src)[0];
  assert.equal(onsets(gated, 0).length, 0);
  assert.equal(onsets(gated, 4).length, 0);
  assert.ok(onsets(gated, 8).length > 0);
  back = parseRig(src);
  assert.equal(back.form[0].cells.mod1, false);
  assert.equal(back.form[1].cells.mod1, true);
});

test('complex module params: sparse section overrides with carry-forward and curve compile', () => {
  const model = starterRig();
  model.oscillators = [];
  addModule(model, IDM_SPEC);
  model.form = [
    { name: 'A', bars: 4, cells: { mod1: true } },
    { name: 'B', bars: 4, cells: { mod1: true } },
    { name: 'C', bars: 4, cells: { mod1: true } },
  ];
  assert.equal(effectiveModuleParam(model, 0, 'mod1', 'dens'), 0.55);
  setModuleOverride(model, 1, 'mod1', 'dens', 0.9);
  assert.equal(effectiveModuleParam(model, 0, 'mod1', 'dens'), 0.55);
  assert.equal(effectiveModuleParam(model, 1, 'mod1', 'dens'), 0.9);
  assert.equal(effectiveModuleParam(model, 2, 'mod1', 'dens'), 0.9, 'carry forward');
  setModuleOverride(model, 2, 'mod1', 'dens', 0.2);
  assert.equal(effectiveModuleParam(model, 2, 'mod1', 'dens'), 0.2);
  let src = compileRig(model);
  // base span uses the live slider ref, overrides are constants
  assert.match(
    src,
    /dens: rigLive\('mod1\.dens', \(\(v\) => arrange\(\[4, v\], \[4, pure\(0\.9\)\], \[4, pure\(0\.2\)\]\)\)\(slider\(0\.55, 0, 1, 0\.005\)\)\)/,
  );
  // TONE scanner must still see the slider inside the inline helper call
  assert.match(src, /dens: .*slider\(0\.55,/);
  const back = parseRig(src);
  assert.deepEqual(back.form[1].mods, { mod1: { dens: 0.9 } });
  assert.deepEqual(back.form[2].mods, { mod1: { dens: 0.2 } });
  assert.deepEqual(back.modules[0].params, { vol: 0.8, dens: 0.55, seed: 7 });
  runTrack(src); // evaluates in the real Strudel engine with the real helper

  // editing a TONE slider in the generated curve syncs back into RIG params
  src = src.replace('slider(0.55, 0, 1, 0.005)', 'slider(0.66, 0, 1, 0.005)');
  assert.equal(parseRig(src).modules[0].params.dens, 0.66);

  // clearing B lets C's override stand and A-B become base+carry
  setModuleOverride(model, 1, 'mod1', 'dens', undefined);
  assert.equal(effectiveModuleParam(model, 1, 'mod1', 'dens'), 0.55);
  assert.equal(effectiveModuleParam(model, 2, 'mod1', 'dens'), 0.2);
  src = compileRig(model);
  assert.match(src, /dens: rigLive\('mod1\.dens', \(\(v\) => arrange\(\[8, v\], \[4, pure\(0\.2\)\]\)\)\(slider\(0\.55,/);

  // base param edit writes the slider literal; full constant param drops slider
  setModuleParam(model, 'mod1', 'seed', 12);
  assert.equal(model.modules[0].params.seed, 12);
  assert.match(compileRig(model), /seed: rigLive\('mod1\.seed', slider\(12, 0, 64, 1\)\)/);
  setModuleOverride(model, 0, 'mod1', 'seed', 3);
  setModuleOverride(model, 1, 'mod1', 'seed', 3);
  setModuleOverride(model, 2, 'mod1', 'seed', 3);
  src = compileRig(model);
  assert.match(src, /seed: rigLive\('mod1\.seed', pure\(3\)\)/);
});

test('complex module sections: add/split copy presence and overrides, remove cleans up', () => {
  const model = starterRig();
  model.oscillators = [];
  addModule(model, IDM_SPEC);
  setModulePresence(model, 1, 'mod1', false);
  setModuleOverride(model, 1, 'mod1', 'dens', 0.9);
  const added = addSection(model);
  assert.equal(model.form[added].cells.mod1, false);
  assert.deepEqual(model.form[added].mods, { mod1: { dens: 0.9 } });
  const at = splitSection(model, 1);
  assert.equal(model.form[at].cells.mod1, false);
  assert.deepEqual(model.form[at].mods, { mod1: { dens: 0.9 } });
  const parsed = parseRig(compileRig(model));
  assert.equal(parsed.form[at].cells.mod1, false);
  assert.deepEqual(parsed.form[at].mods, { mod1: { dens: 0.9 } });
  assert.equal(removeModule(model, 'mod1'), true);
  assert.equal(model.modules.length, 0);
  for (const sec of model.form) {
    assert.ok(!('mod1' in (sec.cells || {})));
    assert.ok(!sec.mods || !('mod1' in sec.mods));
  }
  assert.equal(parseRig(compileRig(model)).modules.length, 0);
});

test('automation: lanes on osc and module params, multipliers compile over sections, live wrapper', () => {
  const model = starterRig();
  assert.ok(Array.isArray(model.automation));
  const targets = rigParamTargets(model).map((t) => t.target);
  assert.ok(targets.includes('osc1.cut'));
  assert.ok(targets.includes('osc1.vol'));
  const mod = addModule(model, IDM_SPEC);
  assert.ok(rigParamTargets(model).some((t) => t.target === `${mod.id}.dens`));

  const lane = addAutomation(model, 'osc1.cut', [[0, 1], [8, 2]]);
  assert.equal(lane.target, 'osc1.cut');
  assert.deepEqual(lane.points, [[0, 1], [8, 2]]);
  assert.equal(addAutomation(model, 'osc1.cut', [[0, 1]]), null, 'no duplicate target');
  assert.equal(addAutomation(model, 'nope.cut', [[0, 1]]), null, 'unknown target rejected');
  addAutomation(model, `${mod.id}.dens`, [[0, 1], [8, 2]]);

  let src = compileRig(model);
  assert.match(src, /const rigLive = \(target, pat\)/);
  assert.match(src, /const RIG_AUTO = \{/);
  assert.match(src, /'osc1\.cut': arrange\(\[8, saw\.range\(1, 2\)\.slow\(8\)\], \[8, pure\(2\)\]\)/);
  assert.match(src, /rigLive\('osc1\.cut', rig\.osc1\.cut\.mul\(RIG_AUTO\['osc1\.cut'\]\)\)/);
  assert.match(src, /rigLive\('osc1\.vol', rig\.osc1\.vol\)/);
  assert.match(src, /dens: rigLive\('mod1\.dens', .*mul\(RIG_AUTO\['mod1\.dens'\]\)\)/);
  const back = parseRig(src);
  assert.deepEqual(back.automation, model.automation);
  const pats = runTrack(src);
  const cutAt = (t) => pats[0].queryArc(t, t + 0.01).find((h) => h.hasOnset())?.value?.cutoff;
  assert.equal(cutAt(0), 900, '×1 at bar 0');
  assert.ok(cutAt(4) > 1200 && cutAt(4) < 1500, 'linear ramp in the first half');
  assert.equal(cutAt(8), 1800, '×2 after the point');
  assert.equal(cutAt(12), 1800, 'holds ×2 to the end of the form');

  // step holds previous value; off hides the curve from generated code but is preserved
  setAutomationFlag(model, 'osc1.cut', 'step', true);
  src = compileRig(model);
  assert.match(src, /'osc1\.cut': arrange\(\[8, pure\(1\)\], \[8, pure\(2\)\]\)/);
  setAutomationFlag(model, 'osc1.cut', 'step', false);
  setAutomationFlag(model, 'osc1.cut', 'off', true);
  src = compileRig(model);
  assert.doesNotMatch(src, /'osc1\.cut':/);
  assert.doesNotMatch(src, /RIG_AUTO\['osc1\.cut'\]/);
  assert.match(src, /rigLive\('osc1\.cut', rig\.osc1\.cut\)/);
  const parsedOff = parseRig(src);
  const offLane = parsedOff.automation.find((l) => l.target === 'osc1.cut');
  assert.equal(offLane.off, true);
  assert.deepEqual(offLane.points, [[0, 1], [8, 2]]);
  setAutomationFlag(model, 'osc1.cut', 'off', false);

  // points sanitize/sort; remove works
  setAutomationPoints(model, 'osc1.cut', [[8, 2], [0, 1], ['x', 4]]);
  assert.deepEqual(model.automation.find((l) => l.target === 'osc1.cut').points, [[0, 1], [8, 2]]);
  assert.equal(removeAutomation(model, 'osc1.cut'), true);
  assert.equal(removeAutomation(model, 'osc1.cut'), false);
  assert.equal(model.automation.some((l) => l.target === 'osc1.cut'), false);
});

test('rigAutomationLanes: unified editor lane shape with readable labels', () => {
  const model = starterRig();
  addAutomation(model, 'osc1.cut', [[8, 2], [0, 1]]);
  setAutomationFlag(model, 'osc1.cut', 'step', true);
  setAutomationFlag(model, 'osc1.cut', 'off', true);
  const lanes = rigAutomationLanes(model);
  assert.equal(lanes.length, 1);
  assert.deepEqual(lanes[0], {
    path: 'osc1.cut',
    label: 'cut (osc1.cut)',
    points: [[0, 1], [8, 2]],
    anchors: null,
    absolute: false,
    off: true,
    step: true,
    source: 'rig',
  });
  assert.deepEqual(rigAutomationLanes(starterRig()), []);
});

test('polyphony metadata: preset defaults, setters, parse/compile round-trip', () => {
  const model = starterRig();
  const acid = model.oscillators[0];
  assert.equal(acid.polyphony, 'mono');
  assert.equal(acid.voices, 1);
  assert.deepEqual(oscVoiceLimit(acid), { polyphony: 'mono', voices: 1 });

  const pad = addOscillator(model, 'pad');
  assert.equal(pad.polyphony, 'poly');
  assert.equal(pad.voices, 8);
  assert.equal(setOscVoices(model, pad.id, 3), true);
  assert.equal(pad.voices, 3);
  assert.equal(setOscVoices(model, pad.id, 999), true);
  assert.equal(pad.voices, 16);
  assert.equal(setOscPolyphony(model, pad.id, 'mono'), true);
  assert.equal(pad.polyphony, 'mono');
  assert.equal(pad.voices, 1);
  assert.equal(setOscVoices(model, pad.id, 4), false, 'mono rejects voice cap edits');
  assert.equal(setOscPolyphony(model, pad.id, 'poly'), true);
  assert.equal(pad.polyphony, 'poly');
  assert.equal(pad.voices, 8, 'switching back to poly restores a sensible cap');
  assert.equal(setOscPolyphony(model, pad.id, 'weird'), false);

  const back = parseRig(compileRig(model));
  assert.equal(back.oscillators[0].polyphony, 'mono');
  assert.equal(back.oscillators[0].voices, 1);
  assert.equal(back.oscillators[1].polyphony, 'poly');
  assert.equal(back.oscillators[1].voices, 8);
});

test('chord layer limiting: mono keeps 1 layer, poly cap keeps first N layers', () => {
  assert.equal(limitChordLayers('[c3 e3, g3 b3, d4 f4]', 1), '[c3 e3]');
  assert.equal(limitChordLayers('[c3 e3, g3 b3, d4 f4]', 2), '[c3 e3, g3 b3]');
  assert.equal(limitChordLayers('[c3 e3, g3 b3, d4 f4]', 3), '[c3 e3, g3 b3, d4 f4]');
  assert.equal(limitChordLayers('[c3@16, g3@16]', 1), '[c3@16]');
  assert.equal(limitChordLayers('[[c3, e3]]', 1), '[[c3]]');
  assert.equal(limitChordLayers('c3,e3', 1), 'c3');
  assert.equal(limitChordLayers('c3 ~ d3 ~', 1), 'c3 ~ d3 ~');
  assert.deepEqual(
    barsForVoice(['[c3, e3, g3]', 'd3 ~'], { preset: 'pad', polyphony: 'poly', voices: 2 }),
    ['[c3, e3]', 'd3 ~'],
  );
});

test('mono/poly voices compile limited phrase copies without touching the source phrases', () => {
  const model = starterRig();
  const acid = model.oscillators[0];
  model.patterns[acid.defaultPattern].bars = ['[c3 e3, g3 b3]'];
  let src = compileRig(model);
  assert.match(src, /const P1__osc1 = rigPhrase\(\[/);
  assert.match(src, /'\[c3 e3\]'/);
  assert.match(src, /\$: note\(P1__osc1\)/);
  assert.match(src, /'\[c3 e3, g3 b3\]'/, 'RIG pattern source keeps the full chord');
  assert.equal(parseRig(src).patterns.P1.bars[0], '[c3 e3, g3 b3]');
  assert.deepEqual(parseRig(src), model);

  // Poly voice with cap 2 truncates a 3-layer chord for playback.
  const pad = addOscillator(model, 'pad', { polyphony: 'poly', voices: 2 });
  pad.defaultPattern = pad.defaultPattern;
  model.patterns[pad.defaultPattern].bars = ['[c4 e4, g4 b4, d5 f5]'];
  src = compileRig(model);
  assert.match(src, /const P2__osc2 = rigPhrase\(\[/);
  assert.match(src, /'\[c4 e4, g4 b4\]'/);
  assert.match(src, /\$: note\(P2__osc2\)/);
  runTrack(src);

  model.patterns[pad.defaultPattern].bars = ['[c4 e4, g4 b4]'];
  src = compileRig(model);
  assert.doesNotMatch(src, /const P2__osc2/);
  assert.match(src, /\$: note\(P2\)/);
});

test('rigLive wrapper: panel LIVE map overrides the final value and releases cleanly', () => {
  const model = starterRig();
  const src = wrapLabels(compileRig(model));
  const pats = [];
  const ctx = makeContext(pats);
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const cut = (t) => pats[0].queryArc(t, t + 0.01).find((h) => h.hasOnset())?.value?.cutoff;
  assert.equal(cut(0), 900);
  ctx.__rigLive = { 'osc1.cut': 555 };
  assert.equal(cut(0), 555);
  assert.equal(cut(0.5), 555);
  delete ctx.__rigLive;
  assert.equal(cut(0), 900);
});

test('multi-lane voice: independent pattern slots on one sound, per-lane cells', () => {
  const model = starterRig();
  const osc = model.oscillators[0];
  assert.deepEqual(oscLanes(osc), [{ id: 'l1', defaultPattern: 'P1' }]);
  assert.equal(addLane(model, osc.id), null, 'mono voices cannot add lanes');
  assert.equal(setOscPolyphony(model, osc.id, 'poly'), true);
  const lane = addLane(model, osc.id);
  assert.equal(lane.id, 'l2');
  const l2pat = model.patterns[lane.defaultPattern];
  assert.ok(l2pat, 'new lane gets its own copied pattern');
  assert.notEqual(lane.defaultPattern, 'P1');
  assert.match(l2pat.name, /lane 2/);
  assert.deepEqual(l2pat.bars, model.patterns.P1.bars);
  assert.equal(oscLanes(osc).length, 2);

  setLaneCell(model, 0, osc.id, 'l2', null);
  assert.equal(model.form[0].cells['osc1:l2'], null);
  assert.equal(effectivePattern(model, model.form[0], osc, lane), null);
  assert.equal(effectivePattern(model, model.form[0], osc, oscLanes(osc)[0]), 'P1');
  setLaneCell(model, 0, osc.id, 'l2', undefined);
  assert.ok(!('osc1:l2' in model.form[0].cells));

  let src = compileRig(model);
  assert.equal((src.match(/\$: note\(P/g) || []).length, 2, 'one lane per slot');
  assert.match(src, /note\(P2\)/);
  assert.ok((src.match(/rigLive\('osc1\.vol', rig\.osc1\.vol\)/g) || []).length >= 2);
  const pats = runTrack(src);
  assert.equal(pats.length, 2);
  const back = parseRig(src);
  assert.deepEqual(back, model);
  assert.deepEqual(oscLanes(back.oscillators[0]), oscLanes(osc));

  assert.equal(removeLane(model, osc.id, 'l1'), false);
  assert.equal(removeLane(model, osc.id, 'l2'), true);
  assert.equal(oscLanes(osc).length, 1);
  assert.deepEqual(parseRig(compileRig(model)), model);
});

test('voice group / shared TONE link reuses the owner instrument and lane params', () => {
  const model = starterRig();
  const acid = model.oscillators[0];
  const saw1 = addOscillator(model, 'saw', { name: 'Saw 1' });
  const saw2 = addOscillator(model, 'saw', { name: 'Saw 2' });
  assert.equal(setOscToneLink(model, saw2.id, acid.id), false, 'different presets cannot share TONE');
  assert.equal(setOscToneLink(model, saw2.id, saw1.id), true);
  assert.equal(saw2.link, saw1.id);
  assert.equal(toneOwnerOf(model, saw2), saw1);
  assert.equal(saw2.params.cut, saw1.params.cut);
  assert.ok(!rigParamTargets(model).some((t) => t.target.startsWith('osc3.')), 'linked voice has no own knobs');

  let src = compileRig(model);
  const instBlock = src.slice(src.indexOf('const instruments = {'), src.indexOf('const { rig } = instruments'));
  assert.match(instBlock, /osc2: \{/);
  assert.doesNotMatch(instBlock, /osc3: \{/);
  assert.match(src, /const P3 = phrase/);
  assert.ok((src.match(/rigLive\('osc2\.cut', rig\.osc2\.cut\)/g) || []).length >= 2, 'saw lanes share the owner tone');
  assert.ok((src.match(/\.label\('rig\.osc2'\)/g) || []).length >= 2);

  const back = parseRig(src);
  assert.deepEqual(back, model);
  assert.equal(toneOwnerOf(back, back.oscillators[2]).id, 'osc2');

  setOscVoices(model, saw2.id, 6);
  setOscToneLink(model, saw2.id, '');
  assert.equal(saw2.link, '');
  assert.equal(toneOwnerOf(model, saw2), saw2);
  assert.equal(saw2.params.cut, saw1.params.cut, 'unlink keeps current owner params');
  src = compileRig(model);
  assert.match(src.slice(src.indexOf('const instruments = {')), /osc3: \{/);

  // removing the owner promotes linked voices to their own tone
  setOscToneLink(model, saw2.id, saw1.id);
  assert.equal(removeOscillator(model, saw1.id), true);
  assert.equal(saw2.link, '');
  assert.equal(toneOwnerOf(model, saw2), saw2);
  runTrack(compileRig(model));
});

test('bars with brackets/chords and weights survive parse/compile round-trip', () => {
  const model = starterRig();
  const osc = model.oscillators[0];
  model.patterns[osc.defaultPattern].bars = [
    '[c3,e3] ~ [d4 f4] ~',
    'c3@2 ~ e3 ~',
    '[c3 e3] ~',
  ];
  const src = compileRig(model);
  const back = parseRig(src);
  assert.deepEqual(back.patterns[osc.defaultPattern].bars, model.patterns[osc.defaultPattern].bars);
});


test('complex voice presets: native Plaits-inspired, Kabel worklets, panel WASM', () => {
  for (const key of ['supersaw', 'plaits_va', 'plaits_fm', 'plaits_wave', 'plaits_swarm', 'plaits_chip']) {
    assert.equal(RIG_PRESETS[key].group, 'native');
    assert.equal(RIG_PRESETS[key].panelOnly, false);
  }
  for (const [key, srcName] of [['acid303', 'ACID303'], ['bia', 'BIA'], ['moogd', 'MODELD']]) {
    const p = RIG_PRESETS[key];
    assert.equal(p.group, 'worklet');
    assert.ok(p.sources && Object.keys(p.sources).length, `${key} embeds its worklet source`);
    assert.ok(p.params.some((x) => x.options?.length), `${key} has select params`);
    const m = starterRig();
    addOscillator(m, key, { name: key });
    const src = compileRig(m);
    assert.match(src, new RegExp(`const ${srcName}_SRC = '`));
    assert.match(src, new RegExp(`\\.worklet\\(${srcName}_SRC,`));
    const back = parseRig(src);
    assert.equal(back.oscillators[1].preset, key);
    assert.ok(runTrack(src).length >= 2, `${key} evaluates in node`);
  }
  for (const key of ['plaits', 'braids', 'buchla259', 'morph']) {
    const p = RIG_PRESETS[key];
    assert.equal(p.group, 'wasm');
    assert.equal(p.panelOnly, true);
    assert.equal(p.polyphony, key === 'plaits' ? 'mono' : 'poly');
    assert.ok(p.params.some((x) => x.options?.length), `${key} has select engine/model params`);
    const m = starterRig();
    addOscillator(m, key, { name: key });
    const src = compileRig(m);
    assert.match(src, /panel-only voice preset/);
    assert.match(src, new RegExp(`\\.s\\('${key}'\\)`));
    assert.match(src, /rigLive\('osc2\./);
    assert.equal(parseRig(src).oscillators[1].preset, key);
  }
  // oscillator params from extended presets keep all ranges valid and stock-safe cut min
  for (const [key, p] of Object.entries(RIG_PRESETS)) {
    for (const def of p.params) {
      assert.ok(def.min <= def.def && def.def <= def.max, `${key}.${def.key} default range`);
      if (def.key === 'cut') assert.ok(def.min >= 50, `${key}.cut min >= 50`);
    }
  }
});


test('Moog Model D worklet preset: shared ladder, detune inputs and previous-note glide', () => {
  const p = RIG_PRESETS.moogd;
  assert.equal(p.group, 'worklet');
  assert.equal(p.polyphony, 'mono');
  assert.ok(p.sources?.MODELD_SRC?.includes('wosc(o1f, pat[12])'), '3-VCO Kabel source');
  assert.ok(p.helpers?.rigGlideRatio, 'glide helper emitted');
  for (const key of ['cut', 'res', 'drive', 'env', 'detune', 'glide', 'o1wave', 'o1oct', 'o3lev']) {
    assert.ok(p.params.some((x) => x.key === key), `has ${key} slider`);
  }
  const m = starterRig();
  const osc = addOscillator(m, 'moogd', { name: 'Model D' });
  const src = compileRig(m);
  assert.doesNotMatch(src, /"/, 'no double-quoted strings');
  assert.match(src, /const rigGlideRatio = \(notePat\) =>/);
  assert.match(src, /\.worklet\(MODELD_SRC, rigGlideRatio\(P2\),/);
  assert.match(src, /\.ftype\('ladder'\)/);
  assert.equal(parseRig(src).oscillators[1].preset, 'moogd');
  const lane = runTrack(src)[1];
  const haps = lane.queryArc(0, 1).filter((h) => h.hasOnset());
  assert.ok(haps.length >= 4, 'plays notes');
  for (const h of haps) {
    assert.equal(h.value.ftype, 'ladder');
    assert.equal(h.value.workletInputs?.length, 23, '23 Kabel inputs');
    assert.ok(h.value.workletSrc?.includes('wosc(o1f'), 'Kabel DSP attached');
  }
  // starter c2 c2 eb2 c2: glide ratio = 1 on repeated notes, 2^(-3/12) stepping up
  assert.equal(haps[0].value.workletInputs[0], 1);
  assert.ok(Math.abs(haps[2].value.workletInputs[0] - Math.pow(2, -3 / 12)) < 1e-9);
  assert.ok(Math.abs(haps[3].value.workletInputs[0] - Math.pow(2, 3 / 12)) < 1e-9);
});

test('drums on pure RIG tracks: compile/parse round-trip, cells and lanes', () => {
  const m = starterRig();
  assert.equal(addDrums(m), 'drums');
  assert.ok(m.drums);
  assert.ok(m.drumPatterns.DP1);
  const dp2 = addDrumPattern(m, { from: 'DP1' });
  assert.equal(dp2, 'DP2');
  assert.equal(setDrumsDefaultPattern(m, 'DP2'), true);
  assert.equal(setDrumCell(m, 1, 'DP1'), true);
  assert.equal(effectiveDrumPattern(m, m.form[0]), 'DP2');
  assert.equal(effectiveDrumPattern(m, m.form[1]), 'DP1');
  const src = compileRig(m);
  assert.match(src, /const drumPhrase = \(rows\) => rows/);
  assert.match(src, /const DP1 = drumPhrase\(\{/);
  assert.match(src, /const DP2 = drumPhrase\(\{/);
  assert.match(src, /drumKit: \{/);
  assert.match(src, /const \{ rig, drumKit, maindrum \} = instruments/);
  assert.match(src, /maindrum:\s*\{[\s\S]*?name: 'Main Drummer',\s*vol: slider\(1, 0, 1\.5, 0\.01\)/);
  assert.match(src, /drumKit\.kick\.vol\.mul\(maindrum\.machine\.vol\)/);
  const tuned = src.replace("name: 'Main Drummer',\n      vol: slider(1,", "name: 'Main Drummer',\n      vol: slider(0.4,");
  assert.equal(parseRig(tuned).mainDrummer, 0.4);
  assert.match(compileRig(parseRig(tuned)), /name: 'Main Drummer',\s*vol: slider\(0\.4,/);
  assert.match(src, /s\('bd'\)\.bank\('RolandTR909'\)\.struct\(drumHits\(DP2\.kick\)\)/);
  assert.match(src, /drumHits\(DP1\.kick\)/);
  const back = parseRig(src);
  assert.equal(back.drums.id, 'drums');
  assert.equal(back.drums.defaultPattern, 'DP2');
  assert.deepEqual(Object.keys(back.drumPatterns), ['DP1', 'DP2']);
  assert.equal(back.form[1].cells.drums, 'DP1');
  assert.equal(back.drums.instruments.kick.sound, 'bd');
  const pats = runTrack(src);
  assert.ok(pats.some((p) => p.queryArc(0, 1).some((h) => String(h.value.s || '').match(/^(bd|sd|hh|cp|lt|rim)$/))));
  assert.equal(duplicateDrumPattern(m, 'DP2') !== null, true);
  assert.equal(removeDrumPattern(m, 'DP2'), false);
  removeDrums(m);
  assert.equal(m.drums, null);
  assert.deepEqual(m.drumPatterns, {});
  const clean = compileRig(m);
  assert.ok(!clean.includes('drumPhrase'));
  assert.ok(!clean.includes('drumKit'));
});

test('FORM recompile keeps panel:fx region and lane .apply opt-in', () => {
  const base = compileRig(starterRig());
  const fxId = `rig.${parseRig(base).oscillators[0].id}`;
  const region = [
    '// panel:fx:start — generated, edit with the +FX buttons',
    'const panelFx = {',
    `  '${fxId}': [`,
    "    { effect: 'formant', vowel: 3 },",
    '  ],',
    '};',
    "const PANEL_FX_VOWELS = ['a', 'e', 'i', 'o', 'u', 'ae', 'aa', 'oe', 'ue', 'y', 'uh', 'un', 'en', 'an', 'on'];",
    'const panelFxVowel = (i) => PANEL_FX_VOWELS[Math.max(0, Math.min(PANEL_FX_VOWELS.length - 1, Math.round(Number(i) || 0)))];',
    'const panelFxApply = (id) => (pat) => {',
    '  let out = pat;',
    '  for (const fx of panelFx[id] || []) {',
    "    if (fx.effect === 'formant') out = out.vowel(panelFxVowel(fx.vowel));",
    '  }',
    '  return out;',
    '};',
    '// panel:fx:end',
  ].join('\n');
  const src = base
    .replace('// ── lanes:', `${region}\n\n// ── lanes:`)
    .replace(`  .label('${fxId}')`, `  .label('${fxId}')\n  .apply(panelFxApply('${fxId}'))`);
  const model = parseRig(src);
  addOscillator(model, 'acid', { name: 'Second' });
  const next = compileRig(model, { source: src });
  assert.match(next, /\/\/ panel:fx:start/);
  assert.match(next, /const panelFxApply = \(id\) => \(pat\) => \{/);
  assert.equal((next.match(new RegExp(`\\.apply\\(panelFxApply\\('${fxId}'\\)\\)`, 'g')) || []).length, 1);
  const second = model.oscillators[1].id;
  assert.ok(!next.includes(`.apply(panelFxApply('rig.${second}'))`), 'new oscillator has no FX opt-in');
  // The region must stay before the lanes so panelFxApply is defined when used.
  assert.ok(next.indexOf('// panel:fx:end') < next.indexOf(`.apply(panelFxApply('${fxId}'))`));
});

test('compileRig preserves custom complex-instrument lanes and UI.sfx from the source', () => {
  const base = compileRig(starterRig());
  const custom = "const UI = { sfx: { master: { effect: 'phase', mix: 0.4 } } };\n"
    + "$: aetherPads({ label: 'aether.pads', vol: slider(0.7, 0, 1.5, 0.01) })\n";
  const src = base + '\n' + custom;
  const model = parseRig(src);
  assert.ok(model, 'RIG still parses with custom code appended');
  addOscillator(model, 'acid', { name: 'Second' });
  const next = compileRig(model, { source: src });
  assert.match(next, /\$: aetherPads\(\{/, 'added complex lane survives FORM write-back');
  assert.match(next, /sfx:\s*\{\s*master:\s*\{\s*effect:\s*'phase'/, 'UI.sfx survives FORM write-back');
  assert.equal((next.match(/\$: aetherPads\(/g) || []).length, 1, 'no duplicate custom lane');
  assert.equal((next.match(/const UI = /g) || []).length, 1, 'single UI declaration');
});
