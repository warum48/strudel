// Pure Techno Riff generator: a seeded loop inspired by the Music Thing
// Modular Turing Machine (probabilistic loop mutation, not a literal shift
// register) built from a pseudo-random walk in a scale, gated by a soft
// Euclidean mask, anchored to chord tones on beats, then transformed per bar
// (rotate / transpose / invert / retrograde / fill) and re-rolled per 4-bar
// phrase (drift). Everything is deterministic from the parameters and `seed`,
// so the same settings replay the same riff.
//
// No Strudel, no DOM, no imports from the instrument shells: this module is
// the single source of truth for the Riff brain. web/brain-registry.js and
// web/techno-riff.js both import it (keeps the module graph acyclic).

import { canonicalMode, detectKey, parseKeyText, pcOf, readTrackSource, resolveTrackKey } from './key-detect.js'
import { clamp, clampInt, hash4 } from './pure.js'

export const STEPS = 16
export const PHRASE = 4

export const SCALES = [
  { id: 'aeolian', name: 'Aeolian', short: 'min', steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'phrygian', name: 'Phrygian', short: 'phryg', steps: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'dorian', name: 'Dorian', short: 'dor', steps: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'pentatonic', name: 'Minor pentatonic', short: 'min-pent', steps: [0, 3, 5, 7, 10] },
  { id: 'blues', name: 'Blues', short: 'blues', steps: [0, 3, 5, 6, 7, 10] },
  { id: 'harmonic', name: 'Harmonic minor', short: 'harm-min', steps: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'locrian', name: 'Locrian', short: 'loc', steps: [0, 1, 3, 5, 6, 8, 10] },
  { id: 'ionian', name: 'Ionian (major)', short: 'maj', steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'lydian', name: 'Lydian', short: 'lyd', steps: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'mixolydian', name: 'Mixolydian', short: 'mixo', steps: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'major-pentatonic', name: 'Major pentatonic', short: 'maj-pent', steps: [0, 2, 4, 7, 9] },
]

const PC_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']

// Defaults for the riff plan itself (the instrument manifest carries the same
// numbers; kept here so the pure generator works without any shell).
export const RIFF_DEFAULTS = {
  dens: 0.62, euclid: 0.7, len: 16, mode: 1, root: 0, oct: 0, span: 9,
  leap: 0.35, anchor: 0.6, vary: 0.35, turn: 0.6, acc: 0.28, seed: 7,
}

const modeIndexOf = (name) => {
  const id = canonicalMode(name)
  return SCALES.findIndex((s) => s.id === id)
}

const normRiffKey = (k) => {
  if (!k) return null
  if (typeof k === 'string') {
    const parsed = parseKeyText(k)
    const mode = parsed && modeIndexOf(parsed.mode)
    return parsed && mode >= 0 ? { root: parsed.root, mode } : null
  }
  if (typeof k !== 'object') return null
  const root = typeof k.root === 'string' ? pcOf(k.root) : Number(k.root)
  const mode = typeof k.mode === 'number'
    ? clampInt(k.mode, 0, SCALES.length - 1)
    : modeIndexOf(k.mode)
  if (root == null || !Number.isFinite(root) || !Number.isFinite(mode) || mode < 0) return null
  return { root: ((Math.round(root) % 12) + 12) % 12, mode }
}

export const hostKey = (opts = {}) => {
  const explicit = normRiffKey(opts.key)
  if (explicit) return explicit
  const detected = resolveTrackKey()
  if (!detected) return null
  const mode = modeIndexOf(detected.mode)
  return mode >= 0 ? { root: detected.root, mode } : null
}

const reflect = (x, lo, hi) => {
  const span = hi - lo
  if (span <= 0) return lo
  const period = 2 * span
  let t = x - lo
  t = ((t % period) + period) % period
  if (t > span) t = period - t
  return lo + Math.round(t)
}

const rotArr = (arr, amount) => {
  const n = arr.length
  const k = ((Math.round(amount) % n) + n) % n
  return arr.map((_, i) => arr[(i + k) % n])
}

export const noteName = (midi) => {
  const m = Math.round(Number(midi) || 0)
  return PC_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1)
}

export const modeName = (mode) => SCALES[clampInt(Number(mode) || 0, 0, SCALES.length - 1)].name
export const rootName = (root) => PC_NAMES[clampInt(Number(root) || 0, 0, 11)]

export const degreeToMidi = (deg, root, oct, mode) => {
  const scale = SCALES[clampInt(Number(mode) || 0, 0, SCALES.length - 1)]
  const S = scale.steps.length
  const d = Math.round(Number(deg) || 0)
  const octs = Math.floor(d / S)
  const idx = ((d % S) + S) % S
  const base = 36 + clampInt(Number(root) || 0, 0, 11) + 12 * clampInt(Number(oct) || 0, -2, 2)
  return base + 12 * octs + scale.steps[idx]
}

// Random walk in scale degrees with a beat rule: every 4th loop slot is pulled
// toward a chord tone (root / fifth / octave) with probability `anchor`.
const buildBaseMotif = (seed, len, dens, euclidMix, leap, anchor, span, scale, fifth) => {
  const pulses = Math.round(clamp(dens, 0, 1) * len)
  const mask = Array.from({ length: len }, (_, k) => ((k * pulses) % len) < pulses)
  const gateP = (k) => euclidMix * (mask[k] ? 1 : 0) + (1 - euclidMix) * dens
  const gate = new Array(len)
  for (let k = 0; k < len; k++) gate[k] = hash4(seed, 101, k, 0) < gateP(k)
  if (dens > 0.001) gate[0] = true
  else gate.fill(false)

  const chord = [0, fifth, scale.steps.length].filter((d) => d <= span - 1)
  if (!chord.includes(0)) chord.unshift(0)
  const snap = (d) => {
    let best = d
    let bestD = Infinity
    for (const c of chord) {
      const dist = Math.abs(d - c)
      if (dist < bestD) { bestD = dist; best = c }
    }
    return best
  }

  const deg = new Array(len)
  let cur = 0
  let dir = 1
  for (let k = 0; k < len; k++) {
    if (k === 0) {
      cur = 0
    } else {
      const h1 = hash4(seed, 201, k, 0)
      const h2 = hash4(seed, 202, k, 0)
      const h3 = hash4(seed, 203, k, 0)
      const h4 = hash4(seed, 204, k, 0)
      if (h3 < 0.45) dir = -dir
      if (h1 < leap) {
        const leaps = [3, -3, 4, -4, 5, -5]
        cur += leaps[Math.floor(h2 * leaps.length) % leaps.length]
      } else {
        cur += dir * (h2 < 0.22 ? 2 : 1)
      }
      if (cur < 0) { cur = -cur; dir = 1 }
      if (cur > span - 1) { cur = 2 * (span - 1) - cur; dir = -1 }
      cur = clampInt(cur, 0, span - 1)
      if (k % 4 === 0 && h4 < anchor) cur = snap(cur)
    }
    deg[k] = cur
  }
  // A flat motif is not a riff: lift one slot to the fifth.
  if (new Set(deg).size === 1 && len > 1) deg[Math.min(4, len - 1)] = clampInt(fifth, 0, span - 1)
  if (dens > 0.001) gate[0] = true
  return { gate, deg, mask, pulses, chord }
}

// Pure plan for one bar. Helper and visualizer both call it. A `key` argument
// ({ root, mode }) overrides the root/mode sliders (track key detection).
export function planBar(P, bar, key = null) {
  const p = { ...RIFF_DEFAULTS, ...(P || {}) }
  const seed = Math.round(Number(p.seed) || 0)
  const len = clampInt(Number(p.len) || STEPS, 4, STEPS)
  const keyRoot = key ? Number(key.root) : NaN
  const keyMode = key
    ? (typeof key.mode === 'number' ? clampInt(key.mode, 0, SCALES.length - 1) : modeIndexOf(key.mode))
    : -1
  const givenKey = Number.isFinite(keyRoot) && keyMode >= 0
    ? { root: clampInt(keyRoot, 0, 11), mode: keyMode }
    : null
  const mode = givenKey ? givenKey.mode : clampInt(Number(p.mode) || 0, 0, SCALES.length - 1)
  const scale = SCALES[mode]
  const span = clampInt(Number(p.span) || 9, 4, 16)
  const dens = clamp(Number(p.dens) || 0, 0, 1)
  const euclidMix = clamp(Number(p.euclid) || 0, 0, 1)
  const leap = clamp(Number(p.leap) || 0, 0, 1)
  const anchor = clamp(Number(p.anchor) || 0, 0, 1)
  const vary = clamp(Number(p.vary) || 0, 0, 1)
  const turn = clamp(Number(p.turn) || 0, 0, 1)
  const accP = clamp(Number(p.acc) || 0, 0, 1)
  const root = givenKey ? givenKey.root : clampInt(Number(p.root) || 0, 0, 11)
  const oct = clampInt(Number(p.oct) || 0, -2, 2)
  const barN = Math.floor(Number(bar) || 0)
  const epoch = Math.floor(barN / PHRASE)
  const S = scale.steps.length
  const fifth = scale.steps.indexOf(7) >= 0 ? scale.steps.indexOf(7) : Math.max(1, Math.round((S * 2) / 3))

  const base = buildBaseMotif(seed, len, dens, euclidMix, leap, anchor, span, scale, fifth)
  const gate = base.gate.slice()
  const deg = base.deg.slice()

  // Turing-style drift: each 4-bar phrase re-rolls a few loop slots relative
  // to the base motif. vary = 0 keeps the riff frozen forever.
  let drift = 0
  if (epoch !== 0 && vary > 0.001) {
    for (let k = 1; k < len; k++) {
      if (hash4(seed, 301, epoch, k) < vary * 0.22) {
        gate[k] = !gate[k]
        drift++
      }
      if (hash4(seed, 302, epoch, k) < vary * 0.5) {
        const sign = hash4(seed, 303, epoch, k) < 0.5 ? -1 : 1
        const jump = hash4(seed, 304, epoch, k) < 0.3 ? 2 : 1
        const nd = reflect(deg[k] + sign * jump, 0, span - 1)
        if (nd !== deg[k]) { deg[k] = nd; drift++ }
      }
    }
  }
  if (dens > 0.001) gate[0] = true

  // Per-bar rule: bar 1 of every 4-bar phrase is always the theme (A); later
  // bars may be rotated / transposed / inverted / reversed / filled.
  let g2 = gate.slice()
  let d2 = deg.slice()
  let rule = 'A'
  const barInPhrase = ((barN % PHRASE) + PHRASE) % PHRASE
  if (barInPhrase !== 0 && turn > 0.001 && hash4(seed, 401, barN, 0) < turn) {
    const pick = Math.floor(hash4(seed, 402, barN, 0) * 5)
    if (pick === 0) {
      const amount = 1 + Math.floor(hash4(seed, 403, barN, 0) * Math.min(3, len - 1))
      g2 = rotArr(g2, amount)
      d2 = rotArr(d2, amount)
      rule = 'rot+' + amount
    } else if (pick === 1) {
      const amount = hash4(seed, 404, barN, 0) < 0.5 ? 2 : clampInt(fifth, 1, 4)
      d2 = d2.map((x) => reflect(x + amount, 0, span - 1))
      rule = 'tr+' + amount
    } else if (pick === 2) {
      d2 = d2.map((x) => span - 1 - x)
      rule = 'inv'
    } else if (pick === 3) {
      g2 = g2.slice().reverse()
      d2 = d2.slice().reverse()
      rule = 'ret'
    } else {
      for (let k = 0; k < len; k++) {
        if (g2[k]) continue
        if (hash4(seed, 405, barN, k) < 0.35) {
          g2[k] = true
          const prev = d2[(k + len - 1) % len]
          d2[k] = clampInt(prev + (hash4(seed, 406, barN, k) < 0.5 ? 1 : 2), 0, span - 1)
        }
      }
      rule = 'fill'
    }
  }

  const notes = []
  for (let step = 0; step < STEPS; step++) {
    const slot = (((barN * STEPS + step) % len) + len) % len
    const on = g2[slot]
    const degree = d2[slot]
    const midi = degreeToMidi(degree, root, oct, mode)
    const acc = on && hash4(seed, 501, barN, step) < accP ? 1 : 0
    notes.push({ step, slot, on: !!on, degree, midi, acc })
  }

  return {
    bar: barN,
    epoch,
    rule,
    ruleLabel: rule,
    drift,
    len,
    seed,
    mode,
    modeName: scale.name,
    modeShort: scale.short,
    root,
    rootName: PC_NAMES[root],
    keyAuto: !!givenKey,
    oct,
    span,
    dens,
    euclid: euclidMix,
    pulses: base.pulses,
    mask: base.mask,
    chord: base.chord,
    notes,
  }
}
