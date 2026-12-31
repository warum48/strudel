// BENJOLIN rungler machine for the STRUDEX panel.
//
// A pattern-rate port of the Rob Hordijk Benjolin idea: two oscillators feed a
// rungler (XOR of their squares shifted into an 8-bit register, clocked by
// oscillator A), the register value is converted to a DAC voltage and fed back
// into both oscillator rates. The register bits then drive the voices:
//
//   $: benjolin({
//     label: 'benjolin.machine',
//     vol: slider(0.75, 0, 1.5, 0.01),
//     // ...see BENJOLIN_PARAMS
//   })
//
// This is the chaotic *brain* level, not an analog circuit emulation: the
// oscillators run on the 16th-note grid with 8 sub-samples per step, and each
// voice is a stock Strudel synth. The pure planBar() is exported so
// web/benjolin-viz.js draws the same rungler the helper plays.
//
// Deviation from the hardware: the register and phases restart from a hash of
// `seed` and the phrase number at every 8-bar phrase, so the machine is
// deterministic and cheap to evaluate (no hidden state). Same settings always
// replay the same chaos.

import { labelParams } from './param-labels.js';

import { SCALES, degreeToMidi } from './techno-riff.js'
import { clamp, clampInt, hash4 } from './pure.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'

export const BENJOLIN_PARAMS = labelParams([
  { key: 'vol', def: 0.75, min: 0, max: 1.5, step: 0.01 },
  { key: 'harmonyRole', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS },
  { key: 'rateA', def: 0.55, min: 0.05, max: 4, step: 0.01 },
  { key: 'rateB', def: 0.37, min: 0.05, max: 4, step: 0.01 },
  { key: 'feedback', def: 0.65, min: 0, max: 1, step: 0.005 },
  { key: 'cut', def: 1600, min: 50, max: 8000, step: 10 },
  { key: 'res', def: 6, min: 0, max: 20, step: 0.1 },
  { key: 'dec', def: 0.18, min: 0.03, max: 0.8, step: 0.01 },
  { key: 'mode', def: 1, min: 0, max: 10, step: 1 },
  { key: 'root', def: 9, min: 0, max: 11, step: 1 },
  { key: 'oct', def: 0, min: -2, max: 2, step: 1 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
])

export const STEPS = 16
export const PHRASE = 8
export const SUB = 8
export const BITS = 8

const DEFAULTS = Object.fromEntries(BENJOLIN_PARAMS.map((p) => [p.key, p.def]))
const PC_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']

const square = (phase) => (((phase % 1) + 1) % 1) < 0.5 ? 1 : 0

export const regBits = (reg) => Array.from({ length: BITS }, (_, i) => (reg >> (BITS - 1 - i)) & 1)

// Simulate the rungler up to `bar` inside its 8-bar phrase and return the
// 16 steps of that bar. Pure: the state is always rebuilt from `seed`.
export function planBar(P, bar) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const seed = Math.round(Number(p.seed) || 0)
  const barN = Math.floor(Number(bar) || 0)
  const phrase = Math.floor(barN / PHRASE)
  const phraseStart = phrase * PHRASE
  const rateA = clamp(Number(p.rateA), 0.05, 4)
  const rateB = clamp(Number(p.rateB), 0.05, 4)
  const feedback = clamp(Number(p.feedback), 0, 1)
  const cut = clamp(Number(p.cut), 50, 8000)
  const res = clamp(Number(p.res), 0, 20)
  const dec = clamp(Number(p.dec), 0.03, 0.8)
  const mode = clampInt(Number(p.mode), 0, SCALES.length - 1)
  const root = clampInt(Number(p.root), 0, 11)
  const oct = clampInt(Number(p.oct), -2, 2)
  const vol = Math.max(0, Number(p.vol) || 0)

  let reg = Math.floor(hash4(seed, 21, phrase, 0) * 256) & 255
  let phA = hash4(seed, 22, phrase, 0)
  let phB = hash4(seed, 23, phrase, 0)
  let lastA = square(phA)
  let lastB = square(phB)

  const out = []
  for (let b = phraseStart; b <= barN; b++) {
    for (let step = 0; step < STEPS; step++) {
      let clocksA = 0
      let clocksB = 0
      for (let k = 0; k < SUB; k++) {
        const dac = reg / 255
        const fA = Math.max(0.01, rateA * (1 + feedback * (dac - 0.5) * 2))
        const fB = Math.max(0.01, rateB * (1 + feedback * (0.5 - dac) * 2))
        phA += fA / SUB
        phB += fB / SUB
        const sA = square(phA)
        const sB = square(phB)
        if (lastA === 0 && sA === 1) {
          reg = ((reg << 1) | (sA ^ sB)) & 255
          clocksA++
        }
        if (lastB === 0 && sB === 1) clocksB++
        lastA = sA
        lastB = sB
      }
      if (b !== barN) continue

      const dac = reg / 255
      const deg = (reg & 7) + (reg >> 6)
      const events = []
      if (clocksA > 0) {
        const accent = dac > 0.72 || clocksA > 1
        events.push({
          kind: 'lead',
          s: 'sawtooth',
          note: degreeToMidi(deg, root, oct, mode),
          gain: 0.64 * vol * (accent ? 1.35 : 1) * (0.75 + 0.25 * dac),
          cutoff: cut,
          resonance: res,
          attack: 0.003,
          decay: dec * (accent ? 1.25 : 1),
          sustain: 0,
          release: Math.min(0.06, dec * 0.3),
          lpenv: 1.8 * (accent ? 1.4 : 1),
          lpattack: 0.002,
          lpdecay: Math.max(0.02, dec),
          lpsustain: 0,
          lprelease: 0.02,
        })
      }
      if (clocksB > 0) {
        events.push({
          kind: 'pulse',
          s: 'square',
          note: degreeToMidi(deg + 4, root, oct + 1, mode),
          gain: 0.2 * vol * (0.6 + 0.4 * dac),
          cutoff: Math.min(8000, cut * 1.6),
          resonance: res * 0.5,
          attack: 0.001,
          decay: 0.05,
          sustain: 0,
          release: 0.02,
        })
      }
      if (step % 4 === 0) {
        events.push({
          kind: 'sub',
          s: 'sine',
          note: degreeToMidi(reg & 3, root, oct - 1, mode),
          gain: 0.52 * vol * (0.45 + 0.55 * dac),
          attack: 0.004,
          decay: 0.3,
          sustain: 0.15,
          release: 0.08,
        })
      }
      if (clocksA > 0 && (reg & 0x0f) === 0x0f) {
        events.push({
          kind: 'noise',
          s: 'white',
          gain: 0.18 * vol * (0.5 + dac),
          cutoff: clamp(cut * (0.3 + dac * 1.4), 50, 8000),
          resonance: res * 0.7,
          attack: 0.001,
          decay: 0.04 + 0.12 * dac,
          sustain: 0,
          release: 0.02,
        })
      }
      out.push({ step, reg, dac, sqA: lastA, sqB: lastB, clocksA, clocksB, events })
    }
  }

  const last = out[out.length - 1]
  return {
    bar: barN,
    phrase,
    reg: last.reg,
    dac: last.dac,
    rateA,
    rateB,
    feedback,
    mode,
    modeName: SCALES[mode].name,
    root,
    rootName: PC_NAMES[root],
    oct,
    seed,
    steps: out,
  }
}

export function makeBenjolin({ core, mini }) {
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
    }, { depth: followDepth('benjolin') })
    const PP = fr.followed ? { ...P, root: fr.root, mode: fr.scale } : P
    const plan = planBar(PP, info.bar)
    const state = plan.steps[info.i]
    if (!state || !state.events.length) return silence
    return stack(...state.events.map((e) => pure(e)))
  }

  const benjolin = (opts = {}) => {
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
        core, grid: stateGrid, acc, bus: harmonyBus, owner: String(o.label || 'benjolin.machine'), source: 'benjolin',
        keyAt: (P) => {
          const mode = clampInt(Number(P.mode) || 0, 0, SCALES.length - 1)
          const root = mod12(P.root)
          const sc = SCALES[mode]
          return { key: { root, mode: sc.id }, scale: { id: sc.id, root, steps: sc.steps.slice() }, chord: null }
        },
      })
    }
    return grid.fmap((info) => (P) => slotPattern(info, P, harmonyBus)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'benjolin.machine'))
  }
  benjolin.defaults = DEFAULTS
  benjolin.params = BENJOLIN_PARAMS
  return benjolin
}
