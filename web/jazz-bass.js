// JAZZ BASS generator for the STRUDEX panel: walking acoustic bass only,
// separate from Jazz Pad / Jazz Solo so each lane has its own TONE row and
// its own SFX. Follows the Pad's Jazz bus (key, form, spice, swing, half)
// when `link` is on; otherwise works standalone with its own sliders.

import { labelParams } from './param-labels.js';

import { clamp, clamp01 } from './pure.js'
import { feelOf, planBass } from './jazz-core.js'
import {
  stepWeights, detectedInfo, effectiveParams, effectiveHalfFactor,
  FORM_PARAM, FOLLOW_PARAM, ROOT_PARAM, SWING_PARAM, HALF_PARAM, SEED_PARAM,
  SPICE_PARAM, LINK_PARAM, DEFAULT_BUS,
} from './jazz-shared.js'

export const JAZZ_BASS_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { ...FORM_PARAM },
  { ...SPICE_PARAM },
  { ...FOLLOW_PARAM },
  { ...ROOT_PARAM },
  { ...SWING_PARAM },
  { ...HALF_PARAM },
  { ...LINK_PARAM },
  { ...SEED_PARAM },
])

const DEFAULTS = Object.fromEntries(JAZZ_BASS_PARAMS.map((p) => [p.key, p.def]))

export function makeJazzBass({ core, mini }) {
  const { pure, stack, signal, silence, stepcat } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const barPattern = (info, P, bpm, detected, busName) => {
    const PP = effectiveParams(P, info.bar, detected, busName)
    const slowFactor = Number(PP.half) >= 0.5 ? 2 : 1
    const effBpm = bpm / slowFactor
    const feel = feelOf(PP, effBpm)
    const weights = stepWeights(feel.swingRatio)
    const vol = Math.max(0, Number(PP.vol) || 0)
    const notes = planBass(PP, info.bar, effBpm)
    const slots = Array.from({ length: 16 }, () => [])
    for (const ev of notes) {
      slots[ev.slot].push({
        s: 'gm_acoustic_bass',
        note: ev.midi,
        gain: vol * 0.46 * 0.75 * ev.vel,
        clip: Math.max(0.05, (ev.dur / 4) * slowFactor),
        room: 0.19,
      })
    }
    return stepcat(...slots.map((evs, i) => [
      weights[i],
      evs.length ? stack(...evs.map((o) => pure(o))) : silence,
    ]))
  }

  const jazzBass = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 120)
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])

    const grid = m('1').withHap((h) => {
      const b = h.whole.begin.valueOf()
      return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
    })
    const detected = detectedInfo(o)
    const busName = o.bus === undefined ? DEFAULT_BUS : (o.bus ? String(o.bus) : '')
    const factor = grid.fmap((info) => (P) => pure(effectiveHalfFactor(P, info.bar, detected, busName)))
      .appLeft(acc).squeezeJoin()
    return grid.fmap((info) => (P) => barPattern(info, P, bpm, detected, busName)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'jazzbass.bass'))
      .slow(factor)
  }
  jazzBass.defaults = DEFAULTS
  jazzBass.params = JAZZ_BASS_PARAMS
  return jazzBass
}
