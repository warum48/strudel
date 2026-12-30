import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ENGINE_KEYS,
  ENGINE_PARAM_COUNT,
  FM6_PRESET_NAMES,
  FM6_PRESETS,
  MACRO_DEFAULTS,
  algCarriers,
  algLinks,
  buildEnginePatch,
  patchReleaseSeconds,
  stockPresetSnapshot,
} from '../web/fm6-patch.js';
import {
  FM6_BRAIN_PARAMS,
  FM6_DEFAULTS,
  FM6_ENGINE_PARAMS,
  FM6_FX_PARAMS,
  FM6_MACRO_PARAMS,
  FM6_PARAMS,
} from '../web/fm6-params.js';

test('all 154 engine params are exposed and flattened', () => {
  assert.equal(ENGINE_PARAM_COUNT, 154);
  assert.equal(ENGINE_KEYS.length, 154);
  assert.equal(FM6_ENGINE_PARAMS.length, 154);
  assert.deepEqual([...FM6_ENGINE_PARAMS.map((p) => p.key)].sort(), [...ENGINE_KEYS].sort());
  const flat = buildEnginePatch({});
  assert.equal(flat.length, 154);
  assert.ok(flat.every((v) => Number.isFinite(v)));
});

test('the parameter manifest covers every engine key once plus macros, FX and brains', () => {
  const keys = FM6_PARAMS.map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of ENGINE_KEYS) assert.ok(keys.includes(k), `missing ${k}`);
  for (const k of Object.keys(MACRO_DEFAULTS)) assert.ok(keys.includes(k), `missing macro ${k}`);
  assert.equal(FM6_MACRO_PARAMS.length, Object.keys(MACRO_DEFAULTS).length);
  assert.equal(FM6_FX_PARAMS.length, 6);
  assert.ok(FM6_BRAIN_PARAMS.length >= 30);
  for (const p of FM6_PARAMS) {
    assert.ok(p.key in FM6_DEFAULTS);
    assert.ok(p.min <= p.def && p.def <= p.max, `${p.key} default out of range`);
    assert.ok(p.group, `${p.key} has no group`);
  }
  const cut = FM6_FX_PARAMS.find((p) => p.key === 'cut');
  assert.equal(cut.min, 50, 'cutoff slider lower bound must be 50');
});

test('ten stock presets exist and each produces an audible patch', () => {
  assert.equal(FM6_PRESET_NAMES.length, 10);
  assert.deepEqual(FM6_PRESET_NAMES, [
    'E.Piano', 'Solid Bass', 'Brass', 'Strings', 'Tubular Bell',
    'Marimba', 'Organ', 'Clav', 'Glass Pad', 'Metal Hit',
  ]);
  for (const name of FM6_PRESET_NAMES) {
    const patch = FM6_PRESETS[name];
    assert.ok(patch, name);
    assert.equal(Object.keys(patch).length, 154, name);
    const carriers = algCarriers(patch.alg);
    assert.ok(carriers.length > 0, `${name} has no carriers`);
    assert.ok(carriers.some((i) => patch[`op${i + 1}_ol`] > 0), `${name} carriers are silent`);
    const flat = buildEnginePatch(patch);
    assert.equal(flat[132], patch.alg);
    assert.equal(flat[152], patch.bend);
    assert.equal(flat[153], 1, 'one pooled node plays one note');
    assert.ok(patchReleaseSeconds(patch) > 0.1);
  }
});

test('macro defaults are a strict no-op', () => {
  for (const name of FM6_PRESET_NAMES) {
    const patch = FM6_PRESETS[name];
    assert.deepEqual(
      buildEnginePatch(patch),
      buildEnginePatch(patch, MACRO_DEFAULTS),
      `${name} changed with neutral macros`,
    );
  }
  for (const [key, val] of Object.entries(MACRO_DEFAULTS)) {
    assert.ok(val === 1 || val === 0, `${key} default must be neutral`);
  }
});

test('macros scale envelope times and sustain before rate conversion', () => {
  const patch = FM6_PRESETS['Strings'];
  const base = buildEnginePatch(patch);
  const slow = buildEnginePatch(patch, { atk: 2, rel: 2, sus: 0 });
  assert.ok(slow[0 * 22 + 14] < base[0 * 22 + 14], 'slower attack must lower R1 rate');
  assert.ok(slow[0 * 22 + 17] < base[0 * 22 + 17], 'longer release must lower R4 rate');
  assert.ok(slow[0 * 22 + 20] < base[0 * 22 + 20], 'sus 0 must zero L3');
  const faster = buildEnginePatch(patch, { atk: 0.5, rel: 0.5 });
  assert.ok(faster[0 * 22 + 14] > base[0 * 22 + 14], 'faster attack must raise R1 rate');
  const louder = buildEnginePatch(patch, { sus: 2 });
  assert.ok(louder[0 * 22 + 20] >= base[0 * 22 + 20]);
});

test('preset snapshots are full absolute patches with neutral macros', () => {
  for (const name of FM6_PRESET_NAMES) {
    const snap = stockPresetSnapshot(name);
    assert.equal(snap.name, name);
    assert.equal(snap.schema, 1);
    assert.equal(Object.keys(snap.patch).length, 154);
    for (const [k, v] of Object.entries(MACRO_DEFAULTS)) assert.equal(snap.macros[k], v);
  }
  assert.equal(stockPresetSnapshot('Nope').name, FM6_PRESET_NAMES[0]);
});

test('algorithm table maps carriers and links', () => {
  assert.deepEqual(algCarriers(4), [0, 2, 4]);
  assert.deepEqual(algLinks(4), [[2, 1], [4, 3], [6, 5]]);
  assert.deepEqual(algCarriers(31), [0, 1, 2, 3, 4, 5]);
});
