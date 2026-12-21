// Passive Harmony Bus for composer instruments.
//
// A leader publishes a normal bar-level Strudel pattern under `<bus>.state`;
// followers read it with readActiveHarmony(time) and use key/scale/chord as
// inputs to their own planners. There is no central scheduler or orchestrator.
import { publishBus, readBus, getBusMeta } from './cv-bus.js'
import { canonicalMode } from './key-detect.js'

export const HARMONY_BUS = 'Harmony'
export const JAZZ_BUS = 'Jazz'
export const ROLE_OPTIONS = ['Auto', 'Lead', 'Follow', 'Free']
export const ROLE_INDEX = { auto: 0, lead: 1, follow: 2, free: 3 }

const ROLE_NAMES = ['auto', 'lead', 'follow', 'free']

export const MODE_STEPS = {
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  pentatonic: [0, 3, 5, 7, 10],
  'minor-pentatonic': [0, 3, 5, 7, 10],
  'major-pentatonic': [0, 2, 4, 7, 9],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  blues: [0, 3, 5, 6, 7, 10],
}

export const mod12 = (x) => {
  const n = Number(x)
  return Number.isFinite(n) ? ((Math.round(n) % 12) + 12) % 12 : 0
}

export function roleName(v, fallback = 'auto') {
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase()
    if (ROLE_INDEX[s] != null) return s
    if (s === '0' || s === '1' || s === '2' || s === '3') return ROLE_NAMES[Number(s)]
    return fallback
  }
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? (ROLE_NAMES[Math.max(0, Math.min(3, n))] || fallback) : fallback
}

export function stepsForMode(mode, fallback = MODE_STEPS.aeolian) {
  const id = canonicalMode(mode)
  return MODE_STEPS[id] || fallback
}

export function scaleIndexFor(mode, steps, scales) {
  const id = canonicalMode(mode)
  if (!Array.isArray(scales) || !scales.length) return -1
  const objectScales = typeof scales[0] === 'object' && !Array.isArray(scales[0])
  if (objectScales) {
    let i = scales.findIndex((s) => s && (canonicalMode(s.id) === id || canonicalMode(s.name) === id))
    if (i >= 0) return i
    if (Array.isArray(steps) && steps.length) {
      const sig = steps.join(',')
      i = scales.findIndex((s) => {
        const st = s?.steps || s?.iv || s?.intervals
        return Array.isArray(st) && st.join(',') === sig
      })
      if (i >= 0) return i
    }
    return -1
  }
  if (Array.isArray(steps) && steps.length) {
    const sig = steps.join(',')
    const i = scales.findIndex((s) => Array.isArray(s) && s.join(',') === sig)
    if (i >= 0) return i
  }
  return -1
}

export function publishHarmonyState(bus, statePattern, meta = {}) {
  if (!bus || !statePattern) return
  const b = String(bus)
  const tag = { kind: 'harmony', ...meta }
  publishBus(`${b}.state`, statePattern, tag)
  // Numeric/string projections for the MOD Bus tab and quick CV subscribers.
  publishBus(`${b}.root`, statePattern.fmap((s) => (s && s.key ? s.key.root : 0)), { ...tag, kind: 'harmony-field' })
  publishBus(`${b}.mode`, statePattern.fmap((s) => (s && s.key ? s.key.mode : '')), { ...tag, kind: 'harmony-field' })
  publishBus(`${b}.chordRoot`, statePattern.fmap((s) => (s && s.chord ? s.chord.root : (s && s.key ? s.key.root : 0))), { ...tag, kind: 'harmony-field' })
}

export function readHarmonyState(bus, time) {
  if (!bus) return null
  const st = readBus(`${String(bus)}.state`, time)
  return st && typeof st === 'object' ? st : null
}

export function readHarmonyLeader(bus, time) {
  const st = readHarmonyState(bus, time)
  if (!st) return null
  if (st.leader === false || st.role === 'free') return null
  if (!st.key || !Number.isFinite(Number(st.key.root))) return null
  return st
}

// Active leader for followers: generic Harmony first, then a leading Jazz Pad.
export function readActiveHarmony(time, bus = HARMONY_BUS) {
  const direct = readHarmonyLeader(bus, time)
  if (direct) return direct
  if (bus !== JAZZ_BUS) {
    const jazz = readHarmonyState(JAZZ_BUS, time)
    if (jazz && jazz.leader !== false && jazz.key && Number.isFinite(Number(jazz.key.root))) return jazz
  }
  return null
}

export function followState(time, role, bus = HARMONY_BUS) {
  const r = roleName(role)
  if (r === 'free' || r === 'lead') return null
  return readActiveHarmony(time, bus)
}

// Resolve a local root/scale pair from the active bus when the role follows.
export function followRootScale(time, role, bus, scales, fallback = {}) {
  const st = followState(time, role, bus)
  if (!st) return { root: fallback.root, scale: fallback.scale, state: null, followed: false }
  const root = mod12(st.key.root)
  let scale = scaleIndexFor(st.key.mode, st.scale && st.scale.steps, scales)
  if (scale < 0) scale = fallback.scale
  return { root, scale, state: st, followed: true }
}

export function initialNum(v, def) {
  if (v == null) return def
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase()
    if (ROLE_INDEX[s] != null) return ROLE_INDEX[s]
    const n = Number(v)
    return Number.isFinite(n) ? n : def
  }
  if (typeof v === 'object' && typeof v.queryArc === 'function') {
    try {
      const hs = v.queryArc(0, 1e-4)
      const x = Number(hs[hs.length - 1]?.value)
      if (Number.isFinite(x)) return x
    } catch {}
  }
  return def
}

// Publish a key/scale-only leader state (for non-chordal composer helpers).
export function publishKeyHarmony({ core, grid, acc, bus = HARMONY_BUS, owner, source, keyAt }) {
  if (!bus || !grid || !acc || typeof keyAt !== 'function') return null
  const { pure } = core
  const statePat = grid.fmap((info) => (P) => {
    const k = keyAt(P, info.bar)
    if (!k) return pure(null)
    return pure({
      bar: info.bar,
      key: k.key,
      scale: k.scale || null,
      chord: k.chord || null,
      source,
      owner,
      leader: true,
    })
  }).appLeft(acc).squeezeJoin()
  publishHarmonyState(bus, statePat, { owner, role: 'lead', source })
  return statePat
}

export function harmonyBusMeta(bus) {
  return getBusMeta(`${String(bus)}.state`)
}
