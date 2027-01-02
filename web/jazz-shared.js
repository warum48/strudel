// Shared jazz plumbing for the split instruments (Jazz Pad / Jazz Bass /
// Jazz Solo / Jazz Drummer): swing step weights, host-key detection, the Jazz
// control bus (harmony + feel) and common parameter declarations.

import { clamp } from './pure.js'
import { publishBus, readBus } from './cv-bus.js'
import { canonicalMode, detectKey, parseKeyText, pcOf, readTrackSource, resolveTrackKey } from './key-detect.js'
import { JAZZ_FORMS } from './jazz-core.js'
import { readActiveHarmony } from './harmony-bus.js'

// Sixteen step weights per bar for a swing eighths ratio r in [0.5, 0.78]:
// each beat splits into [e, &, a] at r/2, r, r + (1-r)/2 of the beat.
export function stepWeights(ratio) {
  const r = clamp(Number(ratio) || 0.5, 0.5, 0.78)
  const beat = [r / 2, r / 2, (1 - r) / 2, (1 - r) / 2]
  const out = []
  for (let b = 0; b < 4; b++) out.push(...beat)
  return out
}

const MINOR_MODES = new Set(['aeolian', 'dorian', 'phrygian', 'locrian', 'harmonic', 'pentatonic', 'blues'])
export const isMinorMode = (mode) => MINOR_MODES.has(canonicalMode(mode))

// Explicit `key` option: "A minor", "D dorian" or { root: 9, mode: 'aeolian' }.
export const normKey = (k) => {
  if (!k) return null
  if (typeof k === 'string') {
    const parsed = parseKeyText(k)
    return parsed ? { root: parsed.root, minor: isMinorMode(parsed.mode), mode: canonicalMode(parsed.mode) } : null
  }
  if (typeof k !== 'object') return null
  const root = typeof k.root === 'string' ? pcOf(k.root) : Number(k.root)
  if (root == null || !Number.isFinite(root)) return null
  const mode = canonicalMode(k.mode || 'ionian')
  return { root: ((Math.round(root) % 12) + 12) % 12, minor: isMinorMode(mode), mode }
}

export const detectHostKey = () => {
  const found = resolveTrackKey()
  return found ? { root: found.root, minor: isMinorMode(found.mode) } : null
}

export const detectedInfo = (o) => ({
  explicit: normKey(o.key),
  host: detectHostKey(),
})

// Resolve the effective key/form for a bar: explicit key option -> host key
// when follow is on -> manual root slider. A minor key with a major ii-V-I or
// turnaround selected plays the minor ii-V-i instead.
export function resolveHarmony(P, detected) {
  const key = detected?.explicit || (Number(P.follow) >= 0.5 ? detected?.host : null)
  if (!key) return P
  const formIdx = clamp(Math.round(Number(P.form) || 0), 0, JAZZ_FORMS.length - 1)
  const iiVI = JAZZ_FORMS.findIndex((f) => f.id === 'ii-v-i')
  const turn = JAZZ_FORMS.findIndex((f) => f.id === 'turnaround')
  const minor = JAZZ_FORMS.findIndex((f) => f.id === 'minor-ii-v-i')
  const form = key.minor && (formIdx === iiVI || formIdx === turn) ? minor : formIdx
  return {
    ...P,
    root: key.root,
    form: form >= 0 ? form : formIdx,
    keyRoot: key.root,
    keyMode: key.mode || (key.minor ? 'aeolian' : 'ionian'),
  }
}

// Fields carried by the Jazz bus. Pad publishes them; Bass / Solo / Drummer
// subscribe when `link` is on and fall back to their own sliders otherwise.
export const BUS_FIELDS = ['mood', 'dens', 'swing', 'half', 'form', 'root', 'voicing', 'spice', 'seed']

export function publishJazzBus(core, grid, acc, bus, resolve) {
  const { pure } = core
  if (!bus) return
  // One object-valued bus for fast follower reads (one query per bar), plus
  // the flat per-field buses for the panel Bus tab / external subscribers.
  const statePat = grid.fmap((info) => (P) => {
    const res = resolve ? resolve(P, info.bar) : { PP: P }
    const PP = res && res.PP ? res.PP : res
    const out = {
      bar: info.bar,
      leader: res && res.leader === false ? false : true,
      source: (res && res.source) || 'jazzpad',
    }
    for (const field of BUS_FIELDS) {
      const v = Number(PP[field] ?? P[field])
      out[field] = Number.isFinite(v) ? v : 0
    }
    if (res?.key) out.key = res.key
    if (res?.scale) out.scale = res.scale
    if (res?.chord) out.chord = res.chord
    if (res?.nextChord) out.nextChord = res.nextChord
    if (res?.follows) out.follows = res.follows
    return pure(out)
  }).appLeft(acc).squeezeJoin()
  publishBus(`${bus}.state`, statePat, { kind: 'harmony', owner: 'jazzpad', role: 'jazzpad', source: 'jazzpad' })
  for (const field of BUS_FIELDS) {
    publishBus(`${bus}.${field}`, statePat.fmap((s) => (Number.isFinite(Number(s?.[field])) ? Number(s[field]) : 0)))
  }
}

export function readJazzBus(bar, busName) {
  if (!busName) return null
  const state = readBus(`${busName}.state`, bar)
  if (state && typeof state === 'object') return { ...state }
  // Fallback for a bus that only publishes flat fields.
  const out = {}
  let hit = false
  for (const field of BUS_FIELDS) {
    const v = readBus(`${busName}.${field}`, bar)
    if (v != null && Number.isFinite(Number(v))) {
      out[field] = Number(v)
      hit = true
    }
  }
  return hit ? out : null
}

// Only the half-time flag for the `.slow()` factor pattern: read the compact
// state object once instead of the whole harmony bus.
export function effectiveHalfFactor(P, bar, detected, busName) {
  let half = Number(P.half)
  if (Number(P.link) >= 0.5 && busName) {
    const state = readBus(`${busName}.state`, bar)
    if (state && typeof state === 'object' && state.half != null) half = Number(state.half)
  }
  return half >= 0.5 ? 2 : 1
}

// Effective params for a follower instrument: read the Pad's bus when linked,
// otherwise resolve its own host-key / manual harmony.
export function effectiveParams(P, bar, detected, busName) {
  if (Number(P.link) >= 0.5 && busName) {
    const ov = readJazzBus(bar, busName)
    if (ov) {
      const b = Math.floor(Number(bar) || 0)
      const next = readJazzBus(b + 1, busName)
      return {
        ...P,
        ...ov,
        chord: ov.chord ? { ...ov.chord, bar: b } : null,
        nextChord: next?.chord ? { ...next.chord, bar: b + 1 } : null,
      }
    }
    // No Jazz Pad in the track: still follow an active Harmony leader (track
    // harmony or Aether Pads) so a lone Bass/Solo plays over the track.
    const h = readActiveHarmony(bar)
    if (h && h.key && Number.isFinite(Number(h.key.root))) {
      const b = Math.floor(Number(bar) || 0)
      const next = readActiveHarmony(b + 1)
      return {
        ...P,
        root: ((Math.round(Number(h.key.root)) % 12) + 12) % 12,
        keyMode: h.key.mode,
        key: h.key,
        scale: h.scale || null,
        chord: h.chord ? { ...h.chord, bar: b } : null,
        nextChord: next?.chord ? { ...next.chord, bar: b + 1 } : null,
      }
    }
  }
  return resolveHarmony(P, detected)
}

// Shared param fragments copied into each instrument so their select menus
// stay in sync.
export const FORM_PARAM = {
  key: 'form', def: 1, min: 0, max: JAZZ_FORMS.length - 1, step: 1,
  options: JAZZ_FORMS.map((f) => f.name),
}
export const FOLLOW_PARAM = { key: 'follow', def: 1, min: 0, max: 1, step: 1, options: ['Manual', 'Track key'] }
export const ROOT_PARAM = { key: 'root', def: 3, min: 0, max: 11, step: 1 }
export const SWING_PARAM = { key: 'swing', def: 0.535, min: 0, max: 1, step: 0.005 }
export const HALF_PARAM = { key: 'half', def: 0, min: 0, max: 1, step: 1, options: ['Normal', 'Half-time'] }
export const SEED_PARAM = { key: 'seed', def: 34, min: 0, max: 64, step: 1 }
export const SPICE_PARAM = { key: 'spice', def: 0.25, min: 0, max: 1, step: 0.005 }
export const LINK_PARAM = { key: 'link', def: 1, min: 0, max: 1, step: 1, options: ['Free', 'Follow Pad'] }
export const DEFAULT_BUS = 'Jazz'
