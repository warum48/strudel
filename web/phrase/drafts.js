import { PH_DRAFT_KEY, S, phCloneDrumRows, phEdits, phIsDrums } from './state.js'
import { layersFromEvents } from '/web/phrase-parse.js'


export function phSaveWorking() {
  if (phIsDrums()) return;
  if (S.phKey) phEdits.set(S.phKey, S.phWorkingBars.map((b) => b.slice()));
}

export function phSourceKey() {
  if (!S.phSel) return '';
  if (phIsDrums()) return S.phSel.sourceKey || '';
  return S.phSel.bars.join('\u0000');
}

// A bar is a list of layers: the active one (phWorkingBars) is edited by the
// roll, the others (phExtraView) are shown as ghosts and can be promoted with
// the L buttons. Layers are serialized as a chord `[l0, l1, ...]`.

export function phOrigLayers(i) {
  if (!S.phSel) return null;
  if (S.phSel.tokens[i] !== null) return [S.phSel.tokens[i] || []];
  const ev = S.phSel.events?.[i];
  if (!ev) return null;
  return layersFromEvents(ev, S.phBarSteps[i] || 16);
}

// Canonical text of the original bar, or null when it cannot round-trip
// (fractional mini-notation positions, non-note tokens).

export function phOrigSignature(i) {
  const layers = phOrigLayers(i);
  return layers ? S.fn.phSignature(layers) : null;
}

export const phLockedBar = (i) => (phIsDrums() ? false : phOrigSignature(i) === null);

export const phCanApply = () => !!S.phSel && (phIsDrums()
  || (S.phWorkingBars.length === S.phSel.bars.length
    && S.phSel.bars.every((_, i) => phOrigSignature(i) !== null)));

export function phDirtyBars() {
  if (!S.phSel) return [];
  if (phIsDrums()) {
    if (!S.phDrum) return [];
    const out = [];
    const total = S.phDrum.ids.length ? (S.phDrum.rows[S.phDrum.ids[0]]?.length || 0) : 0;
    for (let b = 0; b < total; b++) {
      let dirty = false;
      for (const id of S.phDrum.ids) {
        if (JSON.stringify(S.phDrum.rows[id]?.[b] || []) !== JSON.stringify(S.phDrum.orig[id]?.[b] || [])) {
          dirty = true;
          break;
        }
      }
      if (dirty) out.push(b);
    }
    return out;
  }
  const out = [];
  for (let i = 0; i < S.phSel.bars.length; i++) {
    const orig = phOrigSignature(i);
    if (orig === null) continue; // not round-trippable: read-only
    if (orig !== S.fn.phSignature(S.fn.phLayersOf(i))) out.push(i);
  }
  return out;
}

export function phTrackKey() {
  try {
    return S.getTrack() || 'untitled';
  } catch {
    return 'untitled';
  }
}

export function phReadDraftStore() {
  try {
    return JSON.parse(localStorage.getItem(PH_DRAFT_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function phWriteDraftStore(store) {
  try {
    localStorage.setItem(PH_DRAFT_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function phReadDraft(name) {
  if (!S.phSel) return null;
  const store = phReadDraftStore();
  const draft = store[phTrackKey()]?.[name];
  if (phIsDrums()) {
    if (!draft || draft.kind !== 'drums' || draft.source !== phSourceKey()) return null;
    if (!Array.isArray(draft.steps) || !draft.steps.length) return null;
    if (!draft.rows || typeof draft.rows !== 'object') return null;
    for (const id of S.phSel.ids) {
      const bars = draft.rows[id];
      if (!Array.isArray(bars) || bars.length !== draft.steps.length) return null;
      for (let b = 0; b < bars.length; b++) {
        if (!Array.isArray(bars[b]) || bars[b].length !== draft.steps[b]) return null;
      }
    }
    return draft;
  }
  if (!draft || draft.kind === 'drums' || !Array.isArray(draft.bars) || !Array.isArray(draft.steps)) return null;
  if (draft.source !== phSourceKey()) return null;
  if (draft.bars.length !== S.phSel.bars.length || draft.steps.length !== S.phSel.bars.length) return null;
  if (draft.bars.some((b, i) => !Array.isArray(b) || b.length !== draft.steps[i])) return null;
  if (draft.extra !== undefined) {
    if (!Array.isArray(draft.extra) || draft.extra.length !== S.phSel.bars.length) return null;
    if (draft.extra.some((layers, i) => !Array.isArray(layers)
      || layers.some((l) => !Array.isArray(l) || l.length !== draft.steps[i]))) return null;
  }
  const grid = draft.grid === 'auto' ? 'auto' : Number(draft.grid);
  if (grid !== 'auto' && !(grid > 0)) return null;
  return { ...draft, grid, extra: draft.extra || [] };
}

export function phSaveDraft() {
  if (!S.phSel) return true;
  const track = phTrackKey();
  const store = phReadDraftStore();
  if (!store[track]) store[track] = {};
  const dirty = phDirtyBars();
  if (!dirty.length) {
    delete store[track][S.phSel.name];
  } else if (phIsDrums()) {
    store[track][S.phSel.name] = {
      kind: 'drums',
      rows: phCloneDrumRows(S.phDrum?.rows || {}),
      steps: S.phBarSteps.slice(),
      source: phSourceKey(),
      at: Date.now(),
    };
  } else {
    store[track][S.phSel.name] = {
      grid: S.phGrid,
      bars: S.phWorkingBars.map((b) => b.slice()),
      extra: S.phExtraView.map((layers) => layers.map((l) => l.slice())),
      steps: S.phBarSteps.slice(),
      source: phSourceKey(),
      at: Date.now(),
    };
  }
  if (!Object.keys(store[track]).length) delete store[track];
  return phWriteDraftStore(store);
}

export function phRemoveDraft(name = S.phSel?.name) {
  if (!name) return;
  const track = phTrackKey();
  const store = phReadDraftStore();
  if (!store[track]?.[name]) return;
  delete store[track][name];
  if (!Object.keys(store[track]).length) delete store[track];
  phWriteDraftStore(store);
}
