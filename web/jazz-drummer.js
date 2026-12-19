// JAZZ DRUMMER generator for the STRUDEX panel: swing ride, hi-hat pedal on
// 2 and 4, feathered kick and stochastic snare comping with phrase tendencies.
//
//   $: jazzDrummer({
//     label: 'jazzdr.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     // ...see JAZZ_DRUMMER_PARAMS
//   })
//
// Separate from Jazz Combo so it can sit over any track (DnB, breakbeat, a
// written chart). With `link: 1` (default) it reads the `Jazz.mood`,
// `Jazz.dens` and `Jazz.swing` control bus published by `jazzCombo`, so a
// relaxed combo relaxes the drummer too. Without a bus (link 0 or no combo)
// its own sliders work standalone. The pure plan lives in `jazz-core.js`; the
// swing ratio is baked into each 16th subdivision via `stepcat`.

import { readBus } from './cv-bus.js'
import { clamp, clamp01 } from './pure.js'
import { JAZZ_DRUMMER_PARAMS, planDrums, feelOf } from './jazz-core.js'
import { stepWeights } from './jazz-combo.js'

const DEFAULTS = Object.fromEntries(JAZZ_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// gretsch kit from tidalcycles/dirt-samples: indices map to its wav list.
export const DRUM_SAMPLES = {
  ride: { s: 'gretsch', n: 19, gain: 0.34 },
  foothat: { s: 'gretsch', n: 10, gain: 0.32 },
  kick: { s: 'gretsch', n: 13, gain: 0.55 },
  snare: { s: 'gretsch', n: 22, gain: 0.42 },
  ghost: { s: 'gretsch', n: 21, gain: 0.34 },
  tom1: { s: 'gretsch', n: 12, gain: 0.45 },
  tom2: { s: 'gretsch', n: 15, gain: 0.45 },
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

  const barPattern = (info, P, bpm, busName) => {
    let PP = P
    if (Number(P.link) >= 0.5 && busName) {
      const t = info.bar
      const mood = readBus(`${busName}.mood`, t)
      if (mood != null) {
        const dens = readBus(`${busName}.dens`, t)
        const swing = readBus(`${busName}.swing`, t)
        PP = {
          ...P,
          mood: clamp01(Number(mood)),
          dens: dens != null ? clamp01(Number(dens)) : P.dens,
          swing: swing != null ? clamp01(Number(swing)) : P.swing,
        }
      }
    }
    const plan = planDrums(PP, info.bar, bpm)
    const weights = stepWeights(plan.swingRatio)
    const vol = Math.max(0, Number(PP.vol) || 0)
    const slots = Array.from({ length: 16 }, () => [])
    for (const step of plan.steps) {
      for (const hit of step.hits) {
        const sample = DRUM_SAMPLES[hit.part] || DRUM_SAMPLES.snare
        slots[step.slot].push({
          s: sample.s,
          n: sample.n,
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
    return grid.fmap((info) => (P) => barPattern(info, P, bpm, busName)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'jazzdr.drums'))
  }
  jazzDrummer.defaults = DEFAULTS
  jazzDrummer.params = JAZZ_DRUMMER_PARAMS
  return jazzDrummer
}
