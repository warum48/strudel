// MARBLES random sampler for the STRUDEX panel.
//
// Inspired by the Mutable Instruments Marbles idea: three coupled random
// streams - T (gates), X (the main CV) and Y (a CV related to X) - with
// distribution bias, quantization and a "deja vu" loop that repeats fragments
// of the past. Here the streams run on the 16th-note grid and drive stock
// Strudel voices:
//
//   $: marbles({
//     label: 'marbles.machine',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     // ...see MARBLES_PARAMS
//   })
//
// The pure planBar() is exported so web/marbles-viz.js draws the same gates and
// curves the helper plays. Deja vu is deterministic: the state is rebuilt from
// `seed` + phrase number every 8 bars (same approach as Benjolin).

import { labelParams } from './param-labels.js';

import { SCALES, degreeToMidi } from './techno-riff.js'
import { clamp, clampInt, hash4 } from './pure.js'
import { publishBus } from './cv-bus.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'

export const MARBLES_PARAMS = labelParams([
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'harmonyRole', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS },
  { key: 'rate', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'bias', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'gateLen', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'xSpread', def: 7, min: 1, max: 12, step: 1 },
  { key: 'xBias', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'xSteps', def: 0.7, min: 0, max: 1, step: 0.005 },
  { key: 'yRel', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'dejaVu', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'mode', def: 1, min: 0, max: 10, step: 1 },
  { key: 'root', def: 9, min: 0, max: 11, step: 1 },
  { key: 'oct', def: 0, min: -2, max: 2, step: 1 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
])

export const STEPS = 16
export const PHRASE = 8

const DEFAULTS = Object.fromEntries(MARBLES_PARAMS.map((p) => [p.key, p.def]))

// Publish a per-step CV pattern as three numeric buses: <bus>.x / .y / .t.
function publishCvBus(pat, bus) {
  if (!bus) return
  publishBus(`${bus}.x`, pat.fmap((v) => v.x))
  publishBus(`${bus}.y`, pat.fmap((v) => v.y))
  publishBus(`${bus}.t`, pat.fmap((v) => v.gate))
}

// One bar of the three random streams. Pure: the deja vu buffer is rebuilt
// from the phrase start every call, so the same settings replay the same bar.
export function planBar(P, bar) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const barN = Math.floor(Number(bar) || 0)
  const phrase = Math.floor(barN / PHRASE)
  const phraseStart = phrase * PHRASE
  const seed = Math.round(Number(p.seed) || 0)
  const rate = clamp(Number(p.rate), 0, 1)
  const bias = clamp(Number(p.bias), 0, 1)
  const gateLen = clamp(Number(p.gateLen), 0, 1)
  const span = clampInt(Number(p.xSpread), 1, 12)
  const xBias = clamp(Number(p.xBias), 0, 1)
  const xSteps = clamp(Number(p.xSteps), 0, 1)
  const yRel = clamp(Number(p.yRel), 0, 1)
  const dejaVu = clamp(Number(p.dejaVu), 0, 1)
  const mode = clampInt(Number(p.mode), 0, SCALES.length - 1)
  const root = clampInt(Number(p.root), 0, 11)
  const oct = clampInt(Number(p.oct), -2, 2)
  const vol = Math.max(0, Number(p.vol) || 0)

  const divisor = 1 + Math.round((1 - rate) * 3)
  const gateProb = 0.1 + bias * 0.85
  const qLevels = Math.max(1, Math.round(1 + xSteps * 15))
  const history = []
  const steps = []

  for (let b = phraseStart; b <= barN; b++) {
    for (let step = 0; step < STEPS; step++) {
      const abs = b * STEPS + step

      // X: a fresh random, or a value pulled from the deja vu history.
      const raw = hash4(seed, 61, abs, 0)
      let xv
      let repeat = 0
      if (history.length && hash4(seed, 62, abs, 0) < dejaVu) {
        const back = 1 + Math.floor(hash4(seed, 63, abs, 0) * Math.min(history.length, 32))
        xv = history[history.length - back]
        repeat = back
      } else {
        xv = Math.pow(raw, 2.25 - xBias * 2) * 2 - 1
      }
      const u = clamp(xv * 0.5 + 0.5, 0, 1)
      history.push(xv)
      if (history.length > 32) history.shift()

      // Y: related to X by yRel, otherwise independent.
      const yv = xv * yRel + (hash4(seed, 64, abs, 0) * 2 - 1) * (1 - yRel)

      const active = abs % divisor === 0
      const gate = (active && hash4(seed, 65, abs, 0) < gateProb) || (step === 0 && gateProb > 0)

      const qu = Math.round(clamp((xv * 0.5 + 0.5), 0, 1) * qLevels) / qLevels
      const degree = Math.round(qu * span)
      const yDegree = Math.round(clamp(yv * 0.5 + 0.5, 0, 1) * span)
      const midi = degreeToMidi(degree, root, oct, mode)
      const yMidi = degreeToMidi(yDegree, root, oct - 1, mode)

      if (b !== barN) continue

      const decay = 0.05 + gateLen * 0.45
      const events = []
      if (gate) {
        events.push({
          kind: 't',
          s: 'hh',
          gain: 0.45 * vol * (0.6 + 0.4 * bias),
          attack: 0.001,
          decay: 0.03,
          sustain: 0,
          release: 0.02,
        })
        events.push({
          kind: 'x',
          s: 'sawtooth',
          note: midi,
          gain: 0.45 * vol,
          cutoff: 500 + u * 4500,
          resonance: 4,
          attack: 0.002,
          decay,
          sustain: 0,
          release: Math.min(0.08, decay * 0.4),
          lpenv: 1.2,
          lpattack: 0.002,
          lpdecay: decay,
          lpsustain: 0,
          lprelease: 0.02,
        })
        events.push({
          kind: 'y',
          s: 'sine',
          note: yMidi,
          gain: 0.45 * vol * (0.5 + 0.5 * (yv * 0.5 + 0.5)),
          attack: 0.004,
          decay: decay * 2,
          sustain: 0.1,
          release: Math.min(0.12, decay * 0.5),
        })
      }
      steps.push({
        step,
        abs,
        gate,
        x: xv,
        y: yv,
        u,
        degree,
        yDegree,
        midi,
        yMidi,
        repeat,
        decay,
        events,
      })
    }
  }

  return {
    bar: barN,
    phrase,
    seed,
    rate,
    bias,
    gateLen,
    span,
    xBias,
    xSteps,
    yRel,
    dejaVu,
    mode,
    modeName: SCALES[mode].name,
    modeShort: SCALES[mode].short,
    root,
    rootName: ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'][root],
    oct,
    divisor,
    gateProb,
    steps,
  }
}

export function makeMarbles({ core, mini }) {
  const { pure, signal, silence, stack } = core
  const m = mini.m || mini.mini
  const GRID = STEPS

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const slotPattern = (info, P, harmonyBus) => {
    const fr = followRootScale(info.bar, P.harmonyRole, harmonyBus, SCALES, {
      root: clampInt(Number(P.root) || 0, 0, 11),
      scale: clampInt(Number(P.mode) || 0, 0, SCALES.length - 1),
    }, { depth: followDepth('marbles') })
    const PP = fr.followed ? { ...P, root: fr.root, mode: fr.scale } : P
    const plan = planBar(PP, info.bar)
    const st = plan.steps[info.i]
    if (!st || !st.events.length) return silence
    return stack(...st.events.map((e) => pure(e)))
  }

  const marbles = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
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
        core, grid: stateGrid, acc, bus: harmonyBus, owner: String(o.label || 'marbles.machine'), source: 'marbles',
        keyAt: (P) => {
          const mode = clampInt(Number(P.mode) || 0, 0, SCALES.length - 1)
          const root = mod12(P.root)
          const sc = SCALES[mode]
          return { key: { root, mode: sc.id }, scale: { id: sc.id, root, steps: sc.steps.slice() }, chord: null }
        },
      })
    }
    const pat = grid.fmap((info) => (P) => slotPattern(info, P, harmonyBus)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'marbles.machine'))
    const bus = o.bus === undefined ? 'Marbles' : (o.bus ? String(o.bus) : null)
    if (bus) {
      const cvPat = grid.fmap((info) => (P) => {
        const fr = followRootScale(info.bar, P.harmonyRole, harmonyBus, SCALES, {
          root: clampInt(Number(P.root) || 0, 0, 11),
          scale: clampInt(Number(P.mode) || 0, 0, SCALES.length - 1),
        }, { depth: followDepth('marbles') })
        const PP = fr.followed ? { ...P, root: fr.root, mode: fr.scale } : P
        const st = planBar(PP, info.bar).steps[info.i]
        return pure({ x: st.x, y: st.y, gate: st.gate ? 1 : 0, gain: 0 })
      }).appLeft(acc).squeezeJoin()
      publishCvBus(cvPat, bus)
    }
    return pat
  }
  marbles.defaults = DEFAULTS
  marbles.params = MARBLES_PARAMS
  return marbles
}

// The CV / gate half of Marbles without voices: a silent source lane that
// other helpers (or the panel) can subscribe to. With `bus: 'A'` it publishes
// three numeric buses: A.x, A.y and A.t (gate).
//
//   const CV = marblesCv({ label: 'marbles.cv', bus: 'A', rate: ..., ... })
//   $: rings({ ..., cvBus: 'A' })
export const MARBLES_CV_PARAMS = MARBLES_PARAMS.filter(
  (p) => ['rate', 'bias', 'xSpread', 'xBias', 'xSteps', 'yRel', 'dejaVu', 'seed'].includes(p.key),
)
const CV_DEFAULTS = Object.fromEntries(MARBLES_CV_PARAMS.map((p) => [p.key, p.def]))

export function makeMarblesCv({ core, mini }) {
  const { pure, signal } = core
  const m = mini.m || mini.mini
  const GRID = STEPS

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const marblesCv = (opts = {}) => {
    const keys = {}
    for (const k of Object.keys(CV_DEFAULTS)) keys[k] = asPat(opts, k, CV_DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    const pat = grid.fmap((info) => (P) => {
      const st = planBar(P, info.bar).steps[info.i]
      // gain 0: the lane is a data source, never audible.
      return pure({ gate: st.gate ? 1 : 0, x: st.x, y: st.y, u: st.u, gain: 0 })
    }).appLeft(acc).squeezeJoin()
      .label(String(opts.label || 'marbles.cv'))

    const bus = opts.bus === undefined ? 'Marbles' : (opts.bus ? String(opts.bus) : null)
    if (bus) publishCvBus(pat, bus)
    return pat
  }
  marblesCv.defaults = CV_DEFAULTS
  marblesCv.params = MARBLES_CV_PARAMS
  return marblesCv
}
