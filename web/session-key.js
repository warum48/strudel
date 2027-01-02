// Session key — the one tonality every harmony machine agrees on.
//
// Two layers, both stored on globalThis so they survive Strudel re-evaluation
// (the same place __rigLive lives):
//   __harmonyKey     explicit key picked in the COMPOSER popup. Authoritative:
//                    it beats every bus, slider and detected key.
//   __harmonySession sticky key of the current leader. When leadership passes
//                    to another machine mid-track, the new leader adopts it so
//                    the tonality does not jump.
//
// No imports on purpose: key-detect, harmony-bus and the machines all read it.

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const ALIAS = {
  minor: 'aeolian',
  major: 'ionian',
  'minor pentatonic': 'pentatonic',
  'major pentatonic': 'major-pentatonic',
  'harmonic minor': 'harmonic',
}

export const MOD12 = (x) => {
  const n = Number(x)
  return Number.isFinite(n) ? ((Math.round(n) % 12) + 12) % 12 : 0
}

export const canonMode = (name) => {
  const k = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return ALIAS[k] || k || 'aeolian'
}

const normalize = (key) => {
  if (!key || typeof key !== 'object') return null
  if (!Number.isFinite(Number(key.root))) return null
  return { root: MOD12(key.root), mode: canonMode(key.mode) }
}

// A sticky key is only a track-session concept: without a real track source
// (unit tests, bare evaluations) nothing is remembered.
const hasTrackSource = () => {
  try {
    const m = globalThis.strudelMirror
    if (!m) return false
    const s = typeof m.getCode === 'function' ? m.getCode() : m.code
    return !!(s && String(s).trim())
  } catch { return false }
}

export function readExplicitKey() {
  return normalize(globalThis.__harmonyKey)
}

export function setExplicitKey(key) {
  const k = normalize(key)
  if (k) globalThis.__harmonyKey = k
  else delete globalThis.__harmonyKey
  return k
}

export function clearExplicitKey() {
  delete globalThis.__harmonyKey
}

// Key that overrides a leader's own root slider: the UI key always, or the
// sticky key when it came from another machine (leadership handover) or was
// adopted once. Returns null when the leader should use its own slider.
export function leaderOverrideKey(call) {
  const ex = readExplicitKey()
  if (ex) return ex
  const st = readStickyKey()
  if (st && (st.owner !== call || st.adopted)) return { root: st.root, mode: st.mode }
  return null
}

export function readStickyKey() {
  const s = globalThis.__harmonySession
  if (!s || !Number.isFinite(Number(s.root))) return null
  return {
    root: MOD12(s.root),
    mode: canonMode(s.mode),
    owner: String(s.owner || ''),
    adopted: !!s.adopted,
  }
}

// Called by the elected leader when it publishes. The first leader owns the
// key; a machine that takes over from another one is marked `adopted`, which
// keeps it on the previous key on later evaluations instead of snapping back
// to its own root slider.
export function rememberLeaderKey(call, key) {
  const k = normalize(key)
  if (!k || !call || !hasTrackSource()) return null
  const prev = readStickyKey()
  if (prev && prev.owner === call && prev.root === k.root && prev.mode === k.mode) return prev
  const adopted = prev && prev.owner !== call ? true : !!(prev && prev.owner === call && prev.adopted)
  globalThis.__harmonySession = { root: k.root, mode: k.mode, owner: String(call), adopted }
  return readStickyKey()
}

export function clearStickyKey() {
  delete globalThis.__harmonySession
}

// Track change: a new track starts without a key of its own.
export function resetSessionKey() {
  clearExplicitKey()
  clearStickyKey()
}

export const keyLabel = (key) => {
  if (!key || !Number.isFinite(Number(key.root))) return ''
  const root = NAMES[MOD12(key.root)]
  const mode = String(key.mode || '').replace(/-/g, ' ')
  return `${root}${mode ? ' ' + mode : ''}`
}

export const KEY_ROOTS = NAMES
export const KEY_MODE_OPTIONS = [
  'aeolian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'ionian', 'locrian',
  'harmonic', 'pentatonic', 'major-pentatonic', 'blues',
]
