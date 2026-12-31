// MORPH TABLE for the STRUDEX panel: a morphing wavetable oscillator in the
// spirit of the E350, built from additive spectra (no samples, no worklets).
//
//   $: morphTable({
//     label: 'morph.table',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     x: slider(0.35, 0, 1, 0.005),
//     y: slider(0.5, 0, 1, 0.005),
//     bank: slider(0, 0, 2, 1),
//   })
//
// Three banks, each an 8x8 grid of harmonic spectra. `x` and `y` address the
// grid and the spectrum is interpolated bilinearly between the four nearest
// waves (like the chessboard layout of the E350). `tilt` tilts the result
// brighter/darker and `drift` offsets x/y per note, so a static chord still
// shimmers. The waves are generated here from harmonic families -- nothing is
// copied from the hardware ROM.
//
// The voice is `s('user').partials(...)`: Web Audio's PeriodicWave. One event
// per onset; the morph is heard across overlapping notes (long release), since
// a running voice cannot change its partials. A seeded arpeggio walks a scale
// so the demo is music, not a sweep generator.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'

const N = 16 // partials per wave
const GRID = 8 // waves per axis

export const BANK_NAMES = ['A · Clean', 'B · Formant', 'C · Metal']

const arr = (fn) => Array.from({ length: N }, (_, i) => fn(i + 1))
const norm = (a) => {
  const e = Math.sqrt(a.reduce((s, v) => s + v * v, 0)) || 1
  return a.map((v) => v / e)
}
const lerp = (a, b, t) => a + (b - a) * t

// Harmonic families: (u, v) in 0..1 -> raw partial amplitudes.
const FAMILIES = [
  // A · Clean: spectral tilt across x, odd-only -> all harmonics across y.
  (u, v) => arr((n) => {
    const tilt = 2.3 - 1.7 * u
    const even = 1 - v
    return (n % 2 === 0 ? 1 - 0.9 * even : 1) / n ** tilt
  }),
  // B · Formant: a peak that slides up across y and widens across x.
  (u, v) => arr((n) => {
    const c = 1.5 + v * 8
    const w = 0.7 + u * 3.2
    return Math.exp(-(((n - c) / w) ** 2)) + 0.3 / n ** (1.7 - u)
  }),
  // C · Metal: sparse bell-like partials, a moving comb and a slow roll-off.
  (u, v) => arr((n) => {
    const bell = [1, 2, 3, 5, 7, 9, 11, 13].includes(n) ? 1 : 0.18
    const comb = 0.6 + 0.4 * Math.cos(n * (0.6 + u * 2.2) + v * 2)
    return bell * comb * Math.exp(-n * (0.1 + 0.1 * (1 - v)))
  }),
]

const bankCache = new Map()
function bankGrid(bank) {
  const b = clamp(Math.round(bank), 0, FAMILIES.length - 1)
  let g = bankCache.get(b)
  if (!g) {
    g = Array.from({ length: GRID }, (_, xi) =>
      Array.from({ length: GRID }, (_, yi) => norm(FAMILIES[b](xi / (GRID - 1), yi / (GRID - 1)))))
    bankCache.set(b, g)
  }
  return g
}

// Bilinear morph over the bank grid, then tilt, then RMS-normalise.
export function spectrumAt(bank, x, y, tilt = 0.5) {
  const g = bankGrid(bank)
  const gx = clamp(x, 0, 1) * (GRID - 1)
  const gy = clamp(y, 0, 1) * (GRID - 1)
  const x0 = Math.min(GRID - 1, Math.floor(gx))
  const y0 = Math.min(GRID - 1, Math.floor(gy))
  const x1 = Math.min(GRID - 1, x0 + 1)
  const y1 = Math.min(GRID - 1, y0 + 1)
  const fx = gx - x0
  const fy = gy - y0
  const a = g[x0][y0]
  const b = g[x1][y0]
  const c = g[x0][y1]
  const d = g[x1][y1]
  const k = (clamp(tilt, 0, 1) - 0.5) * 1.6
  const out = a.map((_, i) => lerp(lerp(a[i], b[i], fx), lerp(c[i], d[i], fx), fy) * (i + 1) ** k)
  return norm(out)
}

export const MORPH_PARAMS = labelParams([
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'harmonyRole', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS },
  // morph
  { key: 'x', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'y', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'bank', def: 0, min: 0, max: 2, step: 1, options: BANK_NAMES },
  { key: 'tilt', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'drift', def: 0.25, min: 0, max: 1, step: 0.005 },
  // sequence
  { key: 'rate', def: 4, min: 1, max: 8, step: 1 },
  { key: 'hold', def: 8, min: 1, max: 16, step: 1 },
  { key: 'root', def: 2, min: 0, max: 11, step: 1 },
  { key: 'scale', def: 0, min: 0, max: 3, step: 1, options: ['Minor pent.', 'Minor', 'Dorian', 'Phrygian'] },
  { key: 'oct', def: 1, min: 0, max: 2, step: 1, options: ['Low', 'Normal', 'High'] },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  // voice
  { key: 'att', def: 0.4, min: 0.01, max: 4, step: 0.01 },
  { key: 'rel', def: 2.5, min: 0.1, max: 8, step: 0.1 },
  { key: 'cut', def: 6000, min: 50, max: 12000, step: 50 },
  { key: 'room', def: 0.4, min: 0, max: 1, step: 0.01 },
])
const DEFAULTS = Object.fromEntries(MORPH_PARAMS.map((p) => [p.key, p.def]))

const SCALES = [
  [0, 3, 5, 7, 10],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 1, 3, 5, 7, 8, 10],
]
const ROOTS = [0, 5, 3, 4] // phrase roots, four bars each
const ARP = [0, 2, 4, 6, 4, 2, 7, 4, 0, 4, 2, 7, 6, 4, 2, 9]

const scaleMidi = (root, iv, deg) => {
  const L = iv.length
  return 48 + root + iv[((deg % L) + L) % L] + 12 * Math.floor(deg / L)
}

export function makeMorphTable({ core, mini }) {
  const { pure, silence, signal } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const slotPattern = (info, P, harmonyBus) => {
    const { bar, i } = info
    const rate = clamp(Math.round(P.rate), 1, 8)
    if (i % rate !== 0) return silence
    const fr = followRootScale(bar, P.harmonyRole, harmonyBus, SCALES, {
      root: clamp(Math.round(P.root), 0, 11),
      scale: clamp(Math.round(P.scale), 0, SCALES.length - 1),
    }, { depth: followDepth('morphTable') })
    const iv = SCALES[fr.followed ? fr.scale : clamp(Math.round(P.scale), 0, SCALES.length - 1)]
    const root = fr.followed ? fr.root : clamp(Math.round(P.root), 0, 11)
    const oct = (clamp(Math.round(P.oct), 0, 2) - 1) * 12
    const deg = ROOTS[Math.floor(bar / 4) % ROOTS.length] + ARP[i % ARP.length]
      + (hash5(P.seed, 1, bar, i, 0) < 0.12 ? 7 : 0)
    const h = hash5(P.seed, 2, bar, i, 0)
    const drift = (h - 0.5) * clamp(P.drift, 0, 1) * 0.16
    const partials = spectrumAt(P.bank, P.x + drift, P.y - drift, P.tilt)
    const accent = i === 0 ? 1 : i % 4 === 0 ? 0.85 : 0.7
    // the gain is calibrated so the default demo mix peaks around -7.5 dBFS
    return pure({
      s: 'user',
      partials,
      note: scaleMidi(root, iv, deg) + oct,
      gain: 4.0 * P.vol * accent,
      attack: P.att,
      decay: 1.2,
      sustain: 0.6,
      release: P.rel,
      clip: Math.max(0.25, clamp(P.hold, 1, 16) / 16),
      cutoff: P.cut,
      resonance: 1,
      room: P.room,
      roomsize: 4,
      pan: 0.5 + (h - 0.5) * 0.24,
    })
  }

  const morphTable = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * 16) }))
    })
    if (initialNum(o.harmonyRole, DEFAULTS.harmonyRole) === 1) {
      const stateGrid = m('1').withHap((h) => {
        const b = h.whole.begin.valueOf()
        return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
      })
      const ids = ['pentatonic', 'aeolian', 'dorian', 'phrygian']
      publishKeyHarmony({
        core, grid: stateGrid, acc, bus: harmonyBus, owner: String(o.label || 'morph.table'), source: 'morphTable',
        keyAt: (P) => {
          const mode = clamp(Math.round(Number(P.scale) || 0), 0, SCALES.length - 1)
          const root = mod12(P.root)
          return { key: { root, mode: ids[mode] || 'aeolian' }, scale: { id: ids[mode] || 'aeolian', root, steps: SCALES[mode].slice() }, chord: null }
        },
      })
    }
    return grid.fmap((info) => (P) => slotPattern(info, P, harmonyBus)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'morph.table'))
  }
  morphTable.defaults = DEFAULTS
  morphTable.params = MORPH_PARAMS
  return morphTable
}
