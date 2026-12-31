import { PH_DRAFT_KEY, S } from './state.js'
import { layersFromEvents } from '/web/phrase-parse.js'


export function phSaveWorking() {
  S.fn.curMode().saveWorking();
}

export function phSourceKey() {
  return S.fn.curMode().sourceKey();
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

export const phLockedBar = (i) => S.fn.curMode().isLocked(i);

export const phCanApply = () => S.fn.curMode().canApply();

export function phDirtyBars() {
  return S.fn.curMode().dirtyBars();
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
  return S.fn.curMode().readDraft(draft);
}

export function phSaveDraft() {
  if (!S.phSel) return true;
  const track = phTrackKey();
  const store = phReadDraftStore();
  if (!store[track]) store[track] = {};
  const dirty = phDirtyBars();
  if (!dirty.length) {
    delete store[track][S.phSel.name];
  } else {
    store[track][S.phSel.name] = S.fn.curMode().draftPayload();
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
