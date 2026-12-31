// RINGS resonator pluck machine for the STRUDEX panel.
//
// Inspired by the Mutable Instruments Rings idea: a short exciter (noise
// click) drives a bank of resonant partials, and structure / brightness /
// damping / position shape the resulting "physical" pluck. This is a
// pattern-level port with stock Strudel voices, not the Rings DSP:
//
//   $: rings({
//     label: 'rings.pluck',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     // ...see RINGS_PARAMS
//   })
//
// Each pluck is a stack of sine partials (plus a filtered noise click) whose
// ratios follow the selected model. The pure planBar() is exported so
// web/rings-viz.js draws the same plucks, spectrum and string motion.

import { labelParams } from './param-labels.js';

import { SCALES, degreeToMidi } from './techno-riff.js'
import { clamp, clampInt, hash4 } from './pure.js'
import { readBus } from './cv-bus.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'

export const RINGS_PARAMS = labelParams([
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'harmonyRole', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS },
  { key: 'model', def: 0, min: 0, max: 3, step: 1 },
  { key: 'struct', def: 0.35, min: 0, max: 1, step: 0.005 },
  { key: 'bright', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'damp', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'pos', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'span', def: 7, min: 4, max: 12, step: 1 },
  { key: 'mode', def: 1, min: 0, max: 10, step: 1 },
  { key: 'root', def: 9, min: 0, max: 11, step: 1 },
  { key: 'oct', def: 0, min: -2, max: 2, step: 1 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'seq', def: 1, min: 0, max: 1, step: 1 },
  { key: 'cut', def: 4000, min: 50, max: 8000, step: 10 },
  { key: 'res', def: 2, min: 0, max: 20, step: 0.1 },
  { key: 'cvIn', def: 0, min: 0, max: 1, step: 1 },
  { key: 'cvPitch', def: 0.8, min: 0, max: 1, step: 0.005 },
  { key: 'cvMod', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'cvGate', def: 0.7, min: 0, max: 1, step: 0.005 },
  { key: 'cvMode', def: 0, min: 0, max: 1, step: 1 },
])

export const STEPS = 16
export const MODELS = [
  { id: 'modal', name: 'Modal', ratios: [1, 2.76, 5.4, 8.93, 13.34], decay: 0.55, noise: 0.55 },
  { id: 'sympathetic', name: 'Sympathetic', ratios: [1, 2.01, 3.02, 4.03, 5.04], decay: 1.6, noise: 0.25 },
  { id: 'string', name: 'String', ratios: [1, 2, 3, 4, 5], decay: 0.9, noise: 0.65 },
  { id: 'fm', name: 'FM', ratios: [1, 1.41, 2.13, 3.4, 5.2], decay: 0.45, noise: 0.35 },
]

const DEFAULTS = Object.fromEntries(RINGS_PARAMS.map((p) => [p.key, p.def]))
const PC_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']

const reflect = (x, lo, hi) => {
  const span = hi - lo
  if (span <= 0) return lo
  const period = 2 * span
  let t = x - lo
  t = ((t % period) + period) % period
  if (t > span) t = period - t
  return lo + Math.round(t)
}

// One bar of the resonator: a seeded scale walk, gates, and the partial stack
// of every pluck. Everything is derived from the sliders, so it is pure.
export function planBar(P, bar) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const barN = Math.floor(Number(bar) || 0)
  const seed = Math.round(Number(p.seed) || 0)
  const span = clampInt(Number(p.span), 4, 12)
  const dens = clamp(Number(p.dens), 0, 1)
  const model = MODELS[clampInt(Number(p.model), 0, MODELS.length - 1)]
  const struct = clamp(Number(p.struct), 0, 1)
  const bright = clamp(Number(p.bright), 0, 1)
  const damp = clamp(Number(p.damp), 0, 1)
  const pos = clamp(Number(p.pos), 0, 1)
  const mode = clampInt(Number(p.mode), 0, SCALES.length - 1)
  const root = clampInt(Number(p.root), 0, 11)
  const oct = clampInt(Number(p.oct), -2, 2)
  const vol = Math.max(0, Number(p.vol) || 0)
  const cut = clamp(Number(p.cut), 50, 8000)
  const res = clamp(Number(p.res), 0, 20)
  const scale = SCALES[mode]

  const chordTones = [0, 2, 4, 7].filter((d) => d <= span)
  const steps = []
  let cur = 0
  for (let s = 0; s < STEPS; s++) {
    if (s === 0) cur = 0
    else {
      const h = hash4(seed, 41, barN, s)
      const move = h < 0.3 ? 1 : h < 0.55 ? -1 : h < 0.72 ? 2 : h < 0.85 ? -2 : 0
      cur = reflect(cur + move, 0, span)
    }
    let degree = cur
    if (s % 4 === 0 && chordTones.length) {
      degree = chordTones.reduce((best, d) => (Math.abs(d - cur) < Math.abs(best - cur) ? d : best), chordTones[0])
    }
    const on = s === 0 ? dens > 0 : hash4(seed, 42, barN, s) < dens
    const accent = hash4(seed, 43, barN, s) > 0.8
    const midi = degreeToMidi(degree, root, oct, mode)

    const partials = []
    if (on) {
      const baseAmp = 1.6 * vol * (accent ? 1.3 : 1)
      for (let k = 0; k < model.ratios.length; k++) {
        const ratio = model.ratios[k] * (1 + struct * (0.02 * k - 0.02))
        const semis = 12 * Math.log2(ratio)
        const posW = 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * (k + 1) * (0.08 + pos * 0.84)))
        const amp = baseAmp * Math.pow(bright, k * 0.9) / (1 + k * 0.65) * posW
        const decay = Math.max(0.05, model.decay * (1 - damp * 0.75) / (1 + k * 0.35))
        partials.push({
          ratio,
          semis,
          amp,
          decay,
          pan: ((k % 2) * 2 - 1) * 0.25,
          note: midi + semis,
        })
      }
    }
    steps.push({
      step: s,
      on,
      accent,
      degree,
      midi,
      partials,
      noise: on ? 0.3 * vol * bright * model.noise * (accent ? 1.2 : 1) : 0,
      cut,
      res,
    })
  }

  return {
    bar: barN,
    model: MODELS.indexOf(model),
    modelName: model.name,
    modelId: model.id,
    root,
    rootName: PC_NAMES[root],
    mode,
    modeName: scale.name,
    modeShort: scale.short,
    oct,
    span,
    seed,
    dens,
    struct,
    bright,
    damp,
    pos,
    steps,
  }
}

export function makeRings({ core, mini }) {
  const { pure, signal, silence, stack } = core
  const m = mini.m || mini.mini
  const GRID = STEPS

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  // Sample a CV source (an explicit pattern or a named bus) at a step time.
  // `cvIn` is the UI switch for the default 'marbles' bus; an explicit cvBus
  // subscribes without it, and an explicit cv pattern always works.
  const cvAt = (cvCtx, t, cvIn) => {
    const busName = cvCtx.bus || (cvIn >= 0.5 ? 'Marbles' : null)
    if (busName) {
      const gate = readBus(busName + '.t', t)
      if (gate == null) return null
      return {
        gate,
        x: readBus(busName + '.x', t) ?? 0,
        y: readBus(busName + '.y', t) ?? 0,
      }
    }
    if (cvCtx.cv) {
      // 1e-6 hits a ~1 ms slow path in the cycle splitter; 1e-4 is ~80x faster.
      const haps = cvCtx.cv.queryArc(t, t + 1e-4)
      return haps.length ? haps[haps.length - 1].value : null
    }
    return null
  }

  const slotPattern = (info, P, cvCtx, harmonyBus) => {
    const t = info.bar + info.i / GRID
    const cvPitch = Number(P.cvPitch) || 0
    const cvMod = Number(P.cvMod) || 0
    const cvGate = Number(P.cvGate) || 0
    const cvMode = Number(P.cvMode) || 0
    const cv = cvAt(cvCtx, t, Number(P.cvIn) || 0)
    const fr = followRootScale(info.bar, P.harmonyRole, harmonyBus, SCALES, {
      root: clamp(Number(P.root) || 0, 0, 11),
      scale: clamp(Number(P.mode) || 0, 0, SCALES.length - 1),
    }, { depth: followDepth('rings') })
    let PP = fr.followed ? { ...P, root: fr.root, mode: fr.scale } : P
    if (cv) {
      const yy = Number(cv.y) || 0
      PP = {
        ...P,
        struct: clamp(Number(P.struct) + yy * cvMod * 0.4, 0, 1),
        bright: clamp(Number(P.bright) + yy * cvMod * 0.3, 0, 1),
      }
    }
    let plan = planBar({ ...PP, dens: Number(P.seq) >= 0.5 ? PP.dens : 0 }, info.bar)
    let st = plan.steps[info.i]
    let cvOnly = false
    if (cvMode >= 0.5) {
      // replace: the CV gate is the only gate - no CV source means silence
      if (!cv || !cv.gate) return silence
      plan = planBar({ ...PP, dens: 1 }, info.bar)
      st = plan.steps[info.i]
      cvOnly = true
    } else if (cv && cv.gate && cvGate > 0 && !st.on) {
      plan = planBar({ ...PP, dens: 1 }, info.bar)
      st = plan.steps[info.i]
      cvOnly = true
    }
    if (!st || !st.on) return silence

    let delta = 0
    if (cv && cvPitch > 0) {
      const x = Number(cv.x) || 0
      const cvDeg = Math.round((x * 0.5 + 0.5) * plan.span)
      const blended = Math.round(st.degree * (1 - cvPitch) + cvDeg * cvPitch)
      delta = degreeToMidi(blended, plan.root, plan.oct, plan.mode) - st.midi
    }
    const vel = cvOnly ? Math.max(0.05, cvGate) : 1

    const events = st.partials.map((pt) => pure({
      s: 'sine',
      note: pt.note + delta,
      gain: pt.amp * vel,
      pan: pt.pan,
      attack: 0.002,
      decay: pt.decay,
      sustain: 0,
      release: Math.min(0.25, pt.decay * 0.4),
    }))
    if (st.noise > 0) {
      events.push(pure({
        s: 'white',
        gain: st.noise * vel,
        cutoff: st.cut,
        resonance: st.res,
        attack: 0.001,
        decay: 0.025,
        sustain: 0,
        release: 0.01,
      }))
    }
    return events.length ? stack(...events) : silence
  }

  const rings = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const cvCtx = {
      cv: o.cv && typeof o.cv.queryArc === 'function' ? o.cv : null,
      bus: typeof o.cvBus === 'string' && o.cvBus ? o.cvBus : null,
    }
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    if (initialNum(o.harmonyRole, DEFAULTS.harmonyRole) === 1) {
      const stateGrid = m('1').withHap((h) => {
        const b = h.whole.begin.valueOf()
        return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
      })
      publishKeyHarmony({
        core, grid: stateGrid, acc, bus: harmonyBus, owner: String(o.label || 'rings.pluck'), source: 'rings',
        keyAt: (P) => {
          const mode = clamp(Math.round(Number(P.mode) || 0), 0, SCALES.length - 1)
          const root = mod12(P.root)
          const sc = SCALES[mode]
          return { key: { root, mode: sc.id }, scale: { id: sc.id, root, steps: sc.steps.slice() }, chord: null }
        },
      })
    }
    return grid.fmap((info) => (P) => slotPattern(info, P, cvCtx, harmonyBus)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'rings.pluck'))
  }
  rings.defaults = DEFAULTS
  rings.params = RINGS_PARAMS
  return rings
}
