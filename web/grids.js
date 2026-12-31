// GRIDS drum-pattern generator for the STRUDEX panel.
//
// Port of the Mutable Instruments Grids pattern generator: the X / Y knobs
// move through a 5 x 5 map of classic drum-machine patterns (bilinearly
// interpolated), `chaos` perturbs the levels once per 32-step loop, and the
// three density knobs decide how often each part fires. The three parts drive
// stock Strudel drum samples:
//
//   $: grids({
//     label: 'grids.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     x: slider(64, 0, 255, 1),
//     // ...see GRIDS_PARAMS
//   })
//
// The pattern is 32 steps (two bars of 16ths), exactly like the hardware. The
// pure planStep() / planLoop() are exported so web/grids-viz.js draws the same
// pattern the helper plays. The drum map data lives in grids-data.js and comes
// from the GPL-3.0 Grids firmware (see web/grids-NOTICE.txt).

import { labelParams } from './param-labels.js';

import { GRIDS_MAP, GRIDS_NODES } from './grids-data.js'
import { clamp, clampInt, hash4 } from './pure.js'

export const GRIDS_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'x', def: 64, min: 0, max: 255, step: 1 },
  { key: 'y', def: 64, min: 0, max: 255, step: 1 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'bd', def: 0.7, min: 0, max: 1, step: 0.005 },
  { key: 'sd', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'hh', def: 0.65, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
])

export const STEPS = 32
export const PARTS = ['bd', 'sd', 'hh']
export const PART_NAMES = ['BD', 'SD', 'HH']
export const SAMPLES = ['bd', 'sd', 'hh']
const PART_GAIN = [0.6, 0.38, 0.24]

const DEFAULTS = Object.fromEntries(GRIDS_PARAMS.map((p) => [p.key, p.def]))

// Same fixed-point mix as avrlib U8Mix: 0 = a, 255 = b.
const u8mix = (a, b, t) => (a * (255 - t) + b * t) >> 8

// Interpolated level (0..255) of one part at one step for a map position.
export function readDrumMap(step, instrument, x, y) {
  const i = clampInt(x, 0, 255) >> 6
  const j = clampInt(y, 0, 255) >> 6
  const offset = instrument * STEPS + (((step % STEPS) + STEPS) % STEPS)
  const a = GRIDS_NODES[GRIDS_MAP[i][j]][offset]
  const b = GRIDS_NODES[GRIDS_MAP[i + 1][j]][offset]
  const c = GRIDS_NODES[GRIDS_MAP[i][j + 1]][offset]
  const d = GRIDS_NODES[GRIDS_MAP[i + 1][j + 1]][offset]
  const fx = (clampInt(x, 0, 255) & 63) << 2
  const fy = (clampInt(y, 0, 255) & 63) << 2
  return u8mix(u8mix(a, b, fx), u8mix(c, d, fx), fy)
}

// Per-loop random lift of each part, drawn once per 32-step pattern.
//
// Deviation from the firmware: Grids draws this perturbation from the AVR RNG
// (Random::GetByte), which is not reproducible outside the hardware. Here it is
// deterministic: a hash of `seed` and the loop number. The base drum map and
// the 0..63 lift range are unchanged, so chaos = 0 matches the original
// exactly; with chaos > 0 the lift drawn for each loop differs from the module.
export function perturbation(P, loop) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const seed = Math.round(Number(p.seed) || 0)
  const randomness = Math.round(clamp(Number(p.chaos) || 0, 0, 1) * 255) >> 2
  const n = Math.floor(Number(loop) || 0)
  return [0, 1, 2].map((i) => Math.floor(hash4(seed, 11, n, i) * randomness))
}

// One step of the 32-step pattern: interpolated level, hit and accent per part.
export function planStep(P, loop, step) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const x = clampInt(Number(p.x) || 0, 0, 255)
  const y = clampInt(Number(p.y) || 0, 0, 255)
  const dens = [p.bd, p.sd, p.hh].map((v) => clamp(Number(v) || 0, 0, 1))
  const pert = perturbation(p, loop)
  const parts = [0, 1, 2].map((i) => {
    let level = readDrumMap(step, i, x, y)
    level = level < 255 - pert[i] ? level + pert[i] : 255
    const threshold = 255 - Math.round(dens[i] * 255)
    const on = level > threshold
    return { level, on, accent: on && level > 192, density: dens[i], perturb: pert[i] }
  })
  return { step: ((step % STEPS) + STEPS) % STEPS, loop: Math.floor(Number(loop) || 0), x, y, parts }
}

// The whole 32-step loop (used by the visualizer).
export function planLoop(P, loop) {
  const steps = []
  for (let s = 0; s < STEPS; s++) steps.push(planStep(P, loop, s))
  const first = steps[0]
  return {
    loop: first.loop,
    x: first.x,
    y: first.y,
    steps,
    hits: [0, 1, 2].map((i) => steps.filter((s) => s.parts[i].on).length),
    accents: steps.reduce((n, s) => n + s.parts.filter((p) => p.accent).length, 0),
    perturb: first.parts.map((p) => p.perturb),
  }
}

export function makeGrids({ core, mini }) {
  const { pure, signal, silence, stack } = core
  const m = mini.m || mini.mini
  const GRID = 16

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const slotPattern = (info, P) => {
    const absolute = info.bar * GRID + info.i
    const loop = Math.floor(absolute / STEPS)
    const step = ((absolute % STEPS) + STEPS) % STEPS
    const plan = planStep(P, loop, step)
    const events = []
    for (let i = 0; i < 3; i++) {
      const part = plan.parts[i]
      if (!part.on) continue
      const vel = 0.7 + 0.3 * (part.level / 255)
      events.push(pure({
        s: SAMPLES[i],
        gain: PART_GAIN[i] * Number(P.vol) * vel * (part.accent ? 1.3 : 1),
      }))
    }
    return events.length ? stack(...events) : silence
  }

  const grids = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return grid.fmap((info) => (P) => slotPattern(info, P)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'grids.drums'))
  }
  grids.defaults = DEFAULTS
  grids.params = GRIDS_PARAMS
  return grids
}
