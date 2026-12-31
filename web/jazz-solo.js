// JAZZ SOLO generator for the STRUDEX panel: seeded cell-based solo only,
// separate from Jazz Pad / Jazz Bass so each lane has its own TONE row and
// its own SFX. Follows the Pad's Jazz bus (key, form, spice, swing, half)
// when `link` is on; otherwise works standalone with its own sliders.

import { labelParams } from './param-labels.js';

import { clamp, clamp01 } from './pure.js'
import { feelOf, planSolo } from './jazz-core.js'
import {
  stepWeights, detectedInfo, effectiveParams, effectiveHalfFactor,
  FORM_PARAM, FOLLOW_PARAM, ROOT_PARAM, SWING_PARAM, HALF_PARAM, SEED_PARAM,
  SPICE_PARAM, LINK_PARAM, DEFAULT_BUS,
} from './jazz-shared.js'

export const JAZZ_SOLO_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'mood', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'dens', def: 0.75, min: 0, max: 1, step: 0.005 },
  { ...FORM_PARAM },
  { ...SPICE_PARAM },
  { ...FOLLOW_PARAM },
  { ...ROOT_PARAM },
  { ...SWING_PARAM },
  { key: 'solo', def: 0.79, min: 0, max: 1, step: 0.005 },
  { key: 'solo_oct', def: 0, min: -2, max: 2, step: 1 },
  { ...HALF_PARAM },
  { key: 'solo_voice', def: 1, min: 0, max: 2, step: 1, options: ['Rhodes', 'Theremin', 'Moog'] },
  { key: 'cut', def: 3650, min: 50, max: 8000, step: 50 },
  { key: 'verb', def: 0.75, min: 0, max: 1, step: 0.01 },
  { ...LINK_PARAM },
  { ...SEED_PARAM },
])

const DEFAULTS = Object.fromEntries(JAZZ_SOLO_PARAMS.map((p) => [p.key, p.def]))

export function makeJazzSolo({ core, mini }) {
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
    const soloPlan = planSolo(PP, info.bar, effBpm)
    const weights = stepWeights((soloPlan.feel || feelOf(PP, effBpm)).swingRatio)
    const vol = Math.max(0, Number(PP.vol) || 0)
    const soloGate = clamp01(Number(PP.solo) ?? 0.79)
    const soloOct = clamp(Math.round(Number(PP.solo_oct) || 0), -2, 2) * 12
    const cut = clamp(Number(PP.cut) || 3650, 50, 18000)
    const room = clamp(Number(PP.verb) || 0, 0, 1)
    const soloVoice = clamp(Math.round(Number(PP.solo_voice) || 0), 0, 2)
    const slots = Array.from({ length: 16 }, () => [])

    for (const ev of soloPlan.notes) {
      const note = ev.midi + soloOct
      const clip = Math.max(0.05, (ev.dur / 4) * slowFactor)
      const gain = vol * 1.08 * 0.32 * ev.vel * (0.45 + 0.55 * soloGate)
      if (soloVoice === 1) {
        const common = {
          note,
          clip,
          attack: 0.02,
          decay: Math.max(0.18, ev.dur * 0.3),
          sustain: 0.8,
          release: Math.min(0.9, 0.25 + ev.dur * 0.25),
          cutoff: Math.min(18000, cut),
          room: room * 0.7,
        }
        slots[ev.slot].push(
          { ...common, s: 'sine', gain: gain * 0.95, resonance: 2, lpenv: 1.2, lpdecay: 0.3, lpsustain: 0.5, vib: 5.1, vibmod: 0.28 },
          { ...common, s: 'triangle', gain: gain * 0.3, detune: 0.06, vib: 5.1, vibmod: 0.22 },
          { ...common, s: 'sawtooth', gain: gain * 0.11, detune: -0.05, cutoff: Math.min(18000, cut * 0.8) },
        )
      } else if (soloVoice === 2) {
        const common = {
          s: 'sawtooth',
          note,
          clip,
          gain: gain * 0.5,
          attack: 0.03,
          decay: Math.max(0.2, ev.dur * 0.35),
          sustain: 0.78,
          release: Math.min(0.8, 0.3 + ev.dur * 0.3),
          cutoff: Math.min(18000, cut * 1.15),
          resonance: 1.8,
          lpenv: 1.3,
          lpattack: 0.01,
          lpdecay: 0.32,
          lpsustain: 0.35,
          lprelease: 0.2,
          room: room * 0.7,
        }
        slots[ev.slot].push(
          { ...common, detune: 0.05 },
          { ...common, detune: -0.05 },
        )
      } else {
        slots[ev.slot].push({
          s: 'gm_epiano1',
          note,
          gain,
          clip,
          attack: 0.003,
          decay: Math.max(0.12, ev.dur * 0.45),
          sustain: 0.18,
          release: Math.min(0.9, 0.2 + ev.dur * 0.35),
          cutoff: Math.min(18000, cut * 1.35),
          room: room * 0.8,
        })
      }
    }
    return stepcat(...slots.map((evs, i) => [
      weights[i],
      evs.length ? stack(...evs.map((o) => pure(o))) : silence,
    ]))
  }

  const jazzSolo = (opts = {}) => {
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
      .label(String(o.label || 'jazzsolo.solo'))
      .slow(factor)
  }
  jazzSolo.defaults = DEFAULTS
  jazzSolo.params = JAZZ_SOLO_PARAMS
  return jazzSolo
}
