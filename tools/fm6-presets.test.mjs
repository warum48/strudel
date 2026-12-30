import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FM6_LIBRARY_KEY,
  FM6_LIBRARY_SCHEMA,
  deletePreset,
  emptyLibrary,
  loadFm6Library,
  mergeLibraries,
  normalizeLibrary,
  parseLibraryJSON,
  presetValues,
  saveFm6Library,
  savePreset,
  serializeLibrary,
  snapshotFromValues,
  stockPresetMap,
} from '../web/fm6-presets.js';
import { ENGINE_KEYS, FM6_DEFAULT_PATCH, FM6_PRESET_NAMES, MACRO_DEFAULTS, stockPresetSnapshot } from '../web/fm6-patch.js';

function memStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

test('library round-trips through localStorage with schema version', () => {
  const storage = memStorage();
  let lib = emptyLibrary();
  assert.equal(lib.schema, FM6_LIBRARY_SCHEMA);
  const values = { ...FM6_DEFAULT_PATCH, alg: 7, fb: 5, atk: 2.5, rel: 0.5 };
  const snap = snapshotFromValues(values, 'My Pad');
  assert.ok(snap);
  lib = savePreset(lib, 'My Pad', snap);
  saveFm6Library(lib, storage);
  assert.ok(storage.dump()[FM6_LIBRARY_KEY]);
  const loaded = loadFm6Library(storage);
  assert.equal(loaded.presets['My Pad'].patch.alg, 7);
  assert.equal(loaded.presets['My Pad'].patch.fb, 5);
  assert.equal(loaded.presets['My Pad'].macros.atk, 2.5);
  assert.equal(loaded.presets['My Pad'].macros.rel, 0.5);
  assert.equal(loaded.presets['My Pad'].macros.dec, 1);
});

test('save/delete and JSON export/import merge', () => {
  const a = savePreset(emptyLibrary(), 'A', snapshotFromValues(FM6_DEFAULT_PATCH, 'A'));
  const b = savePreset(a, 'B', snapshotFromValues({ ...FM6_DEFAULT_PATCH, fb: 2 }, 'B'));
  assert.deepEqual(Object.keys(b.presets).sort(), ['A', 'B']);
  const text = serializeLibrary(b);
  const parsed = parseLibraryJSON(text);
  assert.deepEqual(Object.keys(parsed.presets).sort(), ['A', 'B']);
  assert.equal(parsed.presets.B.patch.fb, 2);
  const merged = mergeLibraries(a, parsed);
  assert.deepEqual(Object.keys(merged.presets).sort(), ['A', 'B']);
  const afterDelete = deletePreset(merged, 'A');
  assert.deepEqual(Object.keys(afterDelete.presets), ['B']);
});

test('invalid/old JSON and localStorage data are ignored', () => {
  assert.throws(() => parseLibraryJSON('not json'), /not valid JSON/);
  assert.throws(() => parseLibraryJSON('{}'), /unsupported/);
  assert.throws(() => parseLibraryJSON(JSON.stringify({ schema: 2, presets: {} })), /unsupported/);
  assert.throws(() => parseLibraryJSON(JSON.stringify({ schema: 1 })), /no presets object/);
  assert.deepEqual(normalizeLibrary({ schema: 99, presets: { x: 1 } }), emptyLibrary());
  const storage = memStorage();
  storage.setItem(FM6_LIBRARY_KEY, '{broken');
  assert.deepEqual(loadFm6Library(storage), emptyLibrary());
});

test('snapshots store all 154 params and preset values reset macros to 1', () => {
  const values = { ...FM6_DEFAULT_PATCH, atk: 3, sus: 0.2, dec: 0.5 };
  const snap = snapshotFromValues(values, 'Tweaked');
  assert.equal(Object.keys(snap.patch).length, 154);
  const vals = presetValues(snap);
  for (const k of ENGINE_KEYS) assert.equal(vals[k], FM6_DEFAULT_PATCH[k]);
  assert.equal(vals.atk, 3);
  assert.equal(vals.sus, 0.2);
  const stock = stockPresetMap();
  assert.deepEqual(Object.keys(stock), FM6_PRESET_NAMES);
  for (const name of FM6_PRESET_NAMES) {
    for (const [k, def] of Object.entries(MACRO_DEFAULTS)) {
      assert.equal(stock[name][k], def, `${name} macro ${k} not neutral`);
    }
    assert.equal(stock[name].voices, 1);
  }
  const s = stockPresetSnapshot('Organ');
  assert.deepEqual(presetValues(s).alg, s.patch.alg);
});
