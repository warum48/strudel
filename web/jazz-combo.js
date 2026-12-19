// JAZZ COMBO generator for the STRUDEX panel: harmony + Rhodes comping +
// walking bass + a rule-based solo on top of the shared jazz plan.
//
//   $: jazzCombo({
//     label: 'jazz.combo',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     mood: slider(0.55, 0, 1, 0.005),
//     // ...see JAZZ_COMBO_PARAMS
//   })
//
// Publishes the Jazz control bus (`Jazz.mood`, `Jazz.dens`, `Jazz.swing`) so
// the separate Jazz Drummer helper follows the same relaxation/drive. The
// planner is pure (`jazz-core.js`): rootless voice-led voicings, a walking bass
// planned backward with chromatic approaches, and a seeded cell-based solo.
// Every bar is built with `stepcat` so the swing ratio is baked into the
// timing of each 16th subdivision (no global swing needed).

import { publishBus } from './cv-bus.js'
import { clamp, clamp01 } from './pure.js'
import { JAZZ_COMBO_PARAMS, planCombo, feelOf } from './jazz-core.js'

const DEFAULTS = Object.fromEntries(JAZZ_COMBO_PARAMS.map((p) => [p.key, p.def]))

// Sixteen step weights per bar for a swing eighths ratio r in [0.5, 0.78]:
// each beat splits into [e, &, a] at r/2, r, r + (1-r)/2 of the beat.
export function stepWeights(ratio) {
  const r = clamp(Number(ratio) || 0.5, 0.5, 0.78)
  const beat = [r / 2, r / 2, (1 - r) / 2, (1 - r) / 2]
  const out = []
  for (let b = 0; b < 4; b++) out.push(...beat)
  return out
}

export function makeJazzCombo({ core, mini }) {
  const { pure, stack, signal, silence, stepcat } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const barPattern = (info, P, bpm) => {
    const plan = planCombo(P, info.bar, bpm)
    const weights = stepWeights(plan.swingRatio)
    const vol = Math.max(0, Number(P.vol) || 0)
    const keysv = Math.max(0, Number(P.keysv) ?? 1)
    const bassv = Math.max(0, Number(P.bassv) ?? 1)
    const soloGate = clamp01(Number(P.solo) ?? 0)
    const cut = clamp(Number(P.cut) || 2400, 50, 18000)
    const room = clamp(Number(P.verb) || 0, 0, 1)
    const slots = Array.from({ length: 16 }, () => [])

    for (const hit of plan.keys) {
      for (const note of hit.pitches) {
        slots[hit.slot].push({
          s: 'gm_epiano1',
          note,
          gain: vol * keysv * 0.34 * hit.vel,
          clip: Math.max(0.05, hit.dur / 4),
          attack: 0.004,
          decay: Math.max(0.2, hit.dur * 0.2),
          sustain: 0.22,
          release: Math.min(1.4, 0.3 + hit.dur * 0.3),
          lpf: cut,
          room,
        })
      }
    }

    for (const ev of plan.bass) {
      slots[ev.slot].push({
        s: 'gm_acoustic_bass',
        note: ev.midi,
        gain: vol * bassv * 0.75 * ev.vel,
        clip: Math.max(0.05, ev.dur / 4),
        room: room * 0.25,
      })
    }

    for (const ev of plan.solo) {
      slots[ev.slot].push({
        s: 'gm_epiano1',
        note: ev.midi,
        gain: vol * keysv * 0.32 * ev.vel * (0.45 + 0.55 * soloGate),
        clip: Math.max(0.05, ev.dur / 4),
        attack: 0.003,
        decay: Math.max(0.12, ev.dur * 0.45),
        sustain: 0.18,
        release: Math.min(0.9, 0.2 + ev.dur * 0.35),
        lpf: Math.min(18000, cut * 1.35),
        room: room * 0.8,
      })
    }

    return stepcat(...slots.map((evs, i) => [
      weights[i],
      evs.length ? stack(...evs.map((o) => pure(o))) : silence,
    ]))
  }

  const jazzCombo = (opts = {}) => {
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

    const bus = o.bus === undefined ? 'Jazz' : (o.bus ? String(o.bus) : '')
    if (bus) {
      const pub = (field, scale = 1) => grid.fmap(() => (P) => pure(clamp01(Number(P[field]) * scale)))
        .appLeft(acc).squeezeJoin()
      publishBus(`${bus}.mood`, pub('mood'))
      publishBus(`${bus}.dens`, pub('dens'))
      publishBus(`${bus}.swing`, pub('swing'))
    }

    return grid.fmap((info) => (P) => barPattern(info, P, bpm)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'jazz.combo'))
  }
  jazzCombo.defaults = DEFAULTS
  jazzCombo.params = JAZZ_COMBO_PARAMS
  return jazzCombo
}
