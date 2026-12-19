// JAZZ DRUMMER generator for the STRUDEX panel: swing ride, hi-hat pedal on
// 2 and 4, feathered kick and stochastic snare comping with phrase tendencies.
//
//   $: jazzDrummer({
//     label: 'jazzdr.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     // ...see JAZZ_DRUMMER_PARAMS
//   })
//
// Separate from Jazz Pad / Bass / Solo so it can sit over any track (DnB, breakbeat, a
// written chart). With `link: 1` (default) it reads the `Jazz.mood`,
// `Jazz.dens` and `Jazz.swing` control bus published by `jazzPad` (or the combo bus), so a
// relaxed combo relaxes the drummer too. Without a bus (link 0 or no combo)
// its own sliders work standalone. The pure plan lives in `jazz-core.js`; the
// swing ratio is baked into each 16th subdivision via `stepcat`.

import { readBus } from './cv-bus.js'
import { clamp, clamp01 } from './pure.js'
import { JAZZ_DRUMMER_PARAMS, planDrums, feelOf } from './jazz-core.js'
import { stepWeights } from './jazz-shared.js'

const DEFAULTS = Object.fromEntries(JAZZ_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// Crate kit (github:eddyflux/crate, the acid-jazz palette from the Bonobo
// track): `s('bd').bank('crate')` maps to crate_bd, crate_sd, crate_hh, crate_rd
// etc. The host track loads the map with samples('github:eddyflux/crate').
export const DRUM_SAMPLES = {
  ride: { s: 'rd', bank: 'crate', n: 1, gain: 0.34 },
  foothat: { s: 'hh', bank: 'crate', n: 0, gain: 0.3 },
  kick: { s: 'bd', bank: 'crate', gain: 0.55 },
  snare: { s: 'sd', bank: 'crate', n: 0, gain: 0.42 },
  ghost: { s: 'sd', bank: 'crate', n: 2, gain: 0.34 },
  tom1: { s: 'conga', bank: 'crate', n: 0, gain: 0.45 },
  tom2: { s: 'conga', bank: 'crate', n: 1, gain: 0.45 },
}

export function makeJazzDrummer({ core, mini }) {
  const { pure, stack, signal, silence, stepcat } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const busOverrides = (infoBar, P, busName) => {
    if (Number(P.link) >= 0.5 && busName) {
      const t = infoBar
      const mood = readBus(`${busName}.mood`, t)
      if (mood != null) {
        const dens = readBus(`${busName}.dens`, t)
        const swing = readBus(`${busName}.swing`, t)
        const half = readBus(`${busName}.half`, t)
        return {
          ...P,
          mood: clamp01(Number(mood)),
          dens: dens != null ? clamp01(Number(dens)) : P.dens,
          swing: swing != null ? clamp01(Number(swing)) : P.swing,
          half: half != null ? clamp01(Number(half)) : P.half,
        }
      }
    }
    return P
  }

  const barPattern = (info, P, bpm, busName) => {
    const PP = busOverrides(info.bar, P, busName)
    const slowFactor = Number(PP.half) >= 0.5 ? 2 : 1
    const plan = planDrums(PP, info.bar, bpm / slowFactor)
    const weights = stepWeights(plan.swingRatio)
    const vol = Math.max(0, Number(PP.vol) || 0)
    const slots = Array.from({ length: 16 }, () => [])
    for (const step of plan.steps) {
      for (const hit of step.hits) {
        const sample = DRUM_SAMPLES[hit.part] || DRUM_SAMPLES.snare
        slots[step.slot].push({
          s: sample.s,
          n: sample.n,
          bank: sample.bank,
          part: hit.part,
          gain: vol * sample.gain * hit.vel,
        })
      }
    }
    return stepcat(...slots.map((evs, i) => [
      weights[i],
      evs.length ? stack(...evs.map((o) => pure(o))) : silence,
    ]))
  }

  const jazzDrummer = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 120)
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const busName = o.bus === undefined ? 'Jazz' : (o.bus ? String(o.bus) : '')

    const grid = m('1').withHap((h) => {
      const b = h.whole.begin.valueOf()
      return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
    })
    const factor = grid.fmap((info) => (P) => {
      const PP = busOverrides(info.bar, P, busName)
      return pure(Number(PP.half) >= 0.5 ? 2 : 1)
    }).appLeft(acc).squeezeJoin()
    return grid.fmap((info) => (P) => barPattern(info, P, bpm, busName)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'jazzdr.drums'))
      .slow(factor)
  }
  jazzDrummer.defaults = DEFAULTS
  jazzDrummer.params = JAZZ_DRUMMER_PARAMS
  return jazzDrummer
}
