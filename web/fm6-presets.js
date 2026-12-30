// FM6 preset library: named patch snapshots in localStorage plus JSON
// export/import. Pure normalization/serialization is DOM-free so Node tests
// can cover storage, schema versions and merging directly.

import {
  ENGINE_KEYS,
  FM6_DEFAULT_PATCH,
  FM6_PRESET_NAMES,
  MACRO_DEFAULTS,
  stockPresetSnapshot,
} from './fm6-patch.js';

export const FM6_LIBRARY_SCHEMA = 1;
export const FM6_LIBRARY_KEY = 'strudex.fm6.presets.v1';

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clampName = (name) => String(name == null ? '' : name).trim().slice(0, 64);

export function emptyLibrary() {
  return { schema: FM6_LIBRARY_SCHEMA, presets: {} };
}

export function normalizePresetSnapshot(raw, fallbackName = '') {
  if (!raw || typeof raw !== 'object') return null;
  const schema = Number(raw.schema);
  if (schema !== FM6_LIBRARY_SCHEMA) return null;
  const name = clampName(raw.name || fallbackName);
  if (!name) return null;
  const patch = {};
  const srcPatch = raw.patch && typeof raw.patch === 'object' ? raw.patch : {};
  for (const key of ENGINE_KEYS) {
    patch[key] = num(srcPatch[key], num(FM6_DEFAULT_PATCH[key], 0));
  }
  const macros = {};
  const srcMacros = raw.macros && typeof raw.macros === 'object' ? raw.macros : {};
  for (const [key, def] of Object.entries(MACRO_DEFAULTS)) {
    macros[key] = num(srcMacros[key], def);
  }
  return { schema: FM6_LIBRARY_SCHEMA, name, patch, macros };
}

export function normalizeLibrary(raw) {
  if (!raw || typeof raw !== 'object') return emptyLibrary();
  if (Number(raw.schema) !== FM6_LIBRARY_SCHEMA) return emptyLibrary();
  const src = raw.presets && typeof raw.presets === 'object' ? raw.presets : {};
  const presets = {};
  for (const [key, value] of Object.entries(src)) {
    const snap = normalizePresetSnapshot({ ...(value || {}), name: value?.name || key }, key);
    if (snap) presets[snap.name] = snap;
  }
  return { schema: FM6_LIBRARY_SCHEMA, presets };
}

export function parseLibraryJSON(text) {
  let raw;
  try {
    raw = JSON.parse(String(text));
  } catch (err) {
    throw new Error(`FM6 preset JSON is not valid JSON: ${err.message}`);
  }
  if (!raw || typeof raw !== 'object') throw new Error('FM6 preset JSON must be an object');
  if (Number(raw.schema) !== FM6_LIBRARY_SCHEMA) {
    throw new Error(`unsupported FM6 preset schema: ${raw.schema}`);
  }
  if (!raw.presets || typeof raw.presets !== 'object' || Array.isArray(raw.presets)) {
    throw new Error('FM6 preset JSON has no presets object');
  }
  return normalizeLibrary(raw);
}

export function serializeLibrary(library) {
  return JSON.stringify(normalizeLibrary(library), null, 2);
}

export function loadFm6Library(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return emptyLibrary();
  try {
    const text = storage.getItem(FM6_LIBRARY_KEY);
    if (!text) return emptyLibrary();
    return normalizeLibrary(JSON.parse(text));
  } catch {
    return emptyLibrary();
  }
}

export function saveFm6Library(library, storage = globalThis.localStorage) {
  const clean = normalizeLibrary(library);
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(FM6_LIBRARY_KEY, JSON.stringify(clean));
    } catch {}
  }
  return clean;
}

export function savePreset(library, name, snapshot) {
  const base = normalizeLibrary(library);
  const cleanName = clampName(name);
  if (!cleanName) return base;
  const snap = normalizePresetSnapshot({ ...(snapshot || {}), name: cleanName }, cleanName);
  if (!snap) return base;
  return { schema: FM6_LIBRARY_SCHEMA, presets: { ...base.presets, [snap.name]: snap } };
}

export function deletePreset(library, name) {
  const base = normalizeLibrary(library);
  const key = clampName(name);
  if (!key || !base.presets[key]) return base;
  const presets = { ...base.presets };
  delete presets[key];
  return { schema: FM6_LIBRARY_SCHEMA, presets };
}

export function mergeLibraries(base, incoming) {
  const a = normalizeLibrary(base);
  const b = normalizeLibrary(incoming);
  return { schema: FM6_LIBRARY_SCHEMA, presets: { ...a.presets, ...b.presets } };
}

// Full snapshot from current knob values: all 154 engine params + macro values.
export function snapshotFromValues(values, name) {
  const cleanName = clampName(name);
  if (!cleanName) return null;
  const src = values && typeof values === 'object' ? values : {};
  const patch = {};
  for (const key of ENGINE_KEYS) {
    patch[key] = num(src[key], num(FM6_DEFAULT_PATCH[key], 0));
  }
  const macros = {};
  for (const [key, def] of Object.entries(MACRO_DEFAULTS)) {
    macros[key] = num(src[key], def);
  }
  return normalizePresetSnapshot({ schema: FM6_LIBRARY_SCHEMA, name: cleanName, patch, macros });
}

// Flat key -> value map written into the track's flat sliders. Stock presets
// carry neutral macros (1), so switching to a stock preset resets ADSR macros.
export function presetValues(snapshot) {
  const snap = normalizePresetSnapshot(snapshot);
  if (!snap) return {};
  return { ...snap.patch, ...snap.macros };
}

export function stockPresetMap() {
  const out = {};
  for (const name of FM6_PRESET_NAMES) {
    out[name] = presetValues(stockPresetSnapshot(name));
  }
  return out;
}

export function libraryPresetMap(library) {
  const lib = normalizeLibrary(library);
  const out = {};
  for (const [name, snap] of Object.entries(lib.presets)) {
    out[name] = presetValues(snap);
  }
  return out;
}
