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
import { canonicalMode, detectKey, parseKeyText, pcOf, readTrackSource } from './key-detect.js'
import { JAZZ_COMBO_PARAMS, JAZZ_FORMS, planCombo, feelOf } from './jazz-core.js'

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

const MINOR_MODES = new Set(['aeolian', 'dorian', 'phrygian', 'locrian', 'harmonic', 'pentatonic', 'blues'])
const isMinorMode = (mode) => MINOR_MODES.has(canonicalMode(mode))

// Explicit `key` option: "A minor", "D dorian" or { root: 9, mode: 'aeolian' }.
const normKey = (k) => {
  if (!k) return null
  if (typeof k === 'string') {
    const parsed = parseKeyText(k)
    return parsed ? { root: parsed.root, minor: isMinorMode(parsed.mode) } : null
  }
  if (typeof k !== 'object') return null
  const root = typeof k.root === 'string' ? pcOf(k.root) : Number(k.root)
  if (root == null || !Number.isFinite(root)) return null
  return { root: ((Math.round(root) % 12) + 12) % 12, minor: isMinorMode(k.mode || 'ionian') }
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

  const barPattern = (info, P, bpm, detected) => {
    const followOn = Number(P.follow) >= 0.5
    const key = detected.explicit || (followOn ? detected.host : null)
    let PP = P
    if (key) {
      const formIdx = clamp(Math.round(Number(P.form) || 0), 0, JAZZ_FORMS.length - 1)
      // A minor key with a major ii-V-I / turnaround selected plays the minor
      // ii-V-i instead of an unrelated major tonic. Modal/Corea forms keep
      // their own colors.
      const iiVI = JAZZ_FORMS.findIndex((f) => f.id === 'ii-v-i')
      const turn = JAZZ_FORMS.findIndex((f) => f.id === 'turnaround')
      const minor = JAZZ_FORMS.findIndex((f) => f.id === 'minor-ii-v-i')
      const form = key.minor && (formIdx === iiVI || formIdx === turn) ? minor : formIdx
      PP = { ...P, root: key.root, form: form >= 0 ? form : formIdx }
    }
    const halfOn = Number(P.half) >= 0.5
    const slowFactor = halfOn ? 2 : 1
    const effBpm = bpm / slowFactor
    const plan = planCombo(PP, info.bar, effBpm)
    const weights = stepWeights(plan.swingRatio)
    const vol = Math.max(0, Number(P.vol) || 0)
    const keysv = Math.max(0, Number(P.keysv) ?? 1)
    const bassv = Math.max(0, Number(P.bassv) ?? 1)
    const soloGate = clamp01(Number(P.solo) ?? 0)
    const keysOct = clamp(Math.round(Number(P.keys_oct) || 0), -2, 2) * 12
    const soloOct = clamp(Math.round(Number(P.solo_oct) || 0), -2, 2) * 12
    const cut = clamp(Number(P.cut) || 2400, 50, 18000)
    const room = clamp(Number(P.verb) || 0, 0, 1)
    const keysVoice = clamp(Math.round(Number(P.keys_voice) || 0), 0, 1)
    const soloVoice = clamp(Math.round(Number(P.solo_voice) || 0), 0, 2)
    const slots = Array.from({ length: 16 }, () => [])

    for (const hit of plan.keys) {
      for (const note of hit.pitches) {
        const clip = Math.max(0.05, (hit.dur / 4) * slowFactor)
        if (keysVoice === 1) {
          // Crate / Bonobo style pad: alternate GM Rhodes voice (:1) with a
          // softer attack, longer release and phaser.
          slots[hit.slot].push({
            s: 'gm_epiano1',
            n: 1,
            note: note + keysOct,
            gain: vol * keysv * 0.34 * hit.vel,
            clip: clip * 1.15,
            attack: 0.012,
            decay: Math.max(0.45, hit.dur * 0.35),
            sustain: 0.58,
            release: Math.min(2.2, 0.7 + hit.dur * 0.45),
            cutoff: cut,
            phaser: 2.5,
            room: Math.min(1, room * 1.35),
          })
        } else {
          slots[hit.slot].push({
            s: 'gm_epiano1',
            note: note + keysOct,
            gain: vol * keysv * 0.34 * hit.vel,
            clip,
            attack: 0.004,
            decay: Math.max(0.2, hit.dur * 0.2),
            sustain: 0.22,
            release: Math.min(1.4, 0.3 + hit.dur * 0.3),
            cutoff: cut,
            room,
          })
        }
      }
    }

    for (const ev of plan.bass) {
      slots[ev.slot].push({
        s: 'gm_acoustic_bass',
        note: ev.midi,
        gain: vol * bassv * 0.75 * ev.vel,
        clip: Math.max(0.05, (ev.dur / 4) * slowFactor),
        room: room * 0.25,
      })
    }

    for (const ev of plan.solo) {
      const note = ev.midi + soloOct
      const clip = Math.max(0.05, (ev.dur / 4) * slowFactor)
      const gain = vol * keysv * 0.32 * ev.vel * (0.45 + 0.55 * soloGate)
      if (soloVoice === 1) {
        // Analog theremin / lead in the spirit of the Bonobo lead: sine
        // fundamental, triangle body and a quiet detuned saw edge.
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
        // Detuned saw Moog-style lead: two saws and a low-pass envelope.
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

    const explicit = normKey(o.key)
    let host = null
    if (!explicit) {
      const found = detectKey(readTrackSource())
      if (found) host = { root: found.root, minor: isMinorMode(found.mode) }
    }
    const detected = { explicit, host }

    const bus = o.bus === undefined ? 'Jazz' : (o.bus ? String(o.bus) : '')
    if (bus) {
      const pub = (field, scale = 1) => grid.fmap(() => (P) => pure(clamp01(Number(P[field]) * scale)))
        .appLeft(acc).squeezeJoin()
      publishBus(`${bus}.mood`, pub('mood'))
      publishBus(`${bus}.dens`, pub('dens'))
      publishBus(`${bus}.swing`, pub('swing'))
      publishBus(`${bus}.half`, pub('half'))
    }

    const factor = grid.fmap(() => (P) => pure(Number(P.half) >= 0.5 ? 2 : 1))
      .appLeft(acc).squeezeJoin()
    return grid.fmap((info) => (P) => barPattern(info, P, bpm, detected)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'jazz.combo'))
      .slow(factor)
  }
  jazzCombo.defaults = DEFAULTS
  jazzCombo.params = JAZZ_COMBO_PARAMS
  return jazzCombo
}
