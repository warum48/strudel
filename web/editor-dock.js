// The phrase editor and the groove editor share one overlay slot over #root.
// Each editor registers itself here; opening one claims the slot first, so the
// other closes instead of staying open underneath (the old "I asked for
// phrases but see drums" bug).
const editors = new Map();

export function registerEditor(id, api) {
  editors.set(id, api);
}

// Returns false when the open editor refused to close (unsaved phrase bars).
export function claimEditor(id) {
  for (const [other, api] of editors) {
    if (other === id || !api.isOpen()) continue;
    if (!api.close()) return false;
  }
  return true;
}
