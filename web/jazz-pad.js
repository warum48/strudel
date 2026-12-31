// JAZZ PAD generator for the STRUDEX panel: chord comping only, separate from
// Jazz Bass / Jazz Solo so each lane gets its own TONE row and its own SFX.
//
//   $: jazzPad({
//     label: 'jazzpad.pad',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     // ...see JAZZ_PAD_PARAMS
//   })
//
// Harmony:
//  - Corea/acid-jazz forms (chromatic mediant, modal vamp) without dominants;
//  - voicing select: Auto / Rootless / Quartal / Open / Wide;
//  - Wide = spread voicings with open intervals (D-A-F style, root+fifth low,
//    thirds/sevenths up an octave).
// The Pad is the harmony leader: it publishes the Jazz control bus (harmony +
// mood/dens/swing/half), so Bass, Solo and Drummer follow it.

import { labelParams } from './param-labels.js';

import { clamp, clamp01 } from './pure.js'
import { JAZZ_FORMS, planKeys, chordAt, qualityOf } from './jazz-core.js'
import { HARMONY_BUS, ROLE_OPTIONS, roleName, mod12, stepsForMode, readHarmonyLeader } from './harmony-bus.js'
import {
  stepWeights, detectedInfo, resolveHarmony, publishJazzBus,
  FORM_PARAM, FOLLOW_PARAM, ROOT_PARAM, SWING_PARAM, HALF_PARAM, SEED_PARAM,
  SPICE_PARAM, DEFAULT_BUS,
} from './jazz-shared.js'

export const JAZZ_PAD_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'mood', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'dens', def: 0.75, min: 0, max: 1, step: 0.005 },
  { ...FORM_PARAM },
  { key: 'voicing', def: 4, min: 0, max: 4, step: 1, options: ['Auto', 'Rootless', 'Quartal', 'Open', 'Wide'] },
  { ...SPICE_PARAM },
  { ...FOLLOW_PARAM },
  { key: 'harmonyRole', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS },
  { ...ROOT_PARAM },
  { ...SWING_PARAM },
  { key: 'keys_oct', def: -1, min: -2, max: 2, step: 1 },
  { ...HALF_PARAM },
  { key: 'keys_voice', def: 1, min: 0, max: 1, step: 1, options: ['Rhodes', 'Crate Pad'] },
  { key: 'cut', def: 3650, min: 50, max: 8000, step: 50 },
  { key: 'verb', def: 0.75, min: 0, max: 1, step: 0.01 },
  { ...SEED_PARAM },
])

const DEFAULTS = Object.fromEntries(JAZZ_PAD_PARAMS.map((p) => [p.key, p.def]))

export function makeJazzPad({ core, mini }) {
  const { pure, stack, signal, silence, stepcat } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const scaleInfo = (mode, root) => ({ id: mode, root, steps: stepsForMode(mode) })
  const chordState = (chord, bar) => {
    if (!chord) return null
    const root = mod12(chord.root)
    const q = qualityOf(chord)
    const pcs = Array.isArray(chord.pcs) && chord.pcs.length ? chord.pcs.slice() : q.tones.map((iv) => mod12(root + iv))
    const scalePcs = Array.isArray(chord.scalePcs) && chord.scalePcs.length ? chord.scalePcs.slice() : q.scale.map((iv) => mod12(root + iv))
    return { root, quality: chord.quality, pcs, scalePcs, bass: root, bar, form: chord.form }
  }
  const resolvePad = (P, bar, detected, harmonyBus) => {
    const role = roleName(P.harmonyRole, 'auto')
    const incoming = role === 'auto' || role === 'follow'
      ? readHarmonyLeader(harmonyBus, bar)
      : null
    if (incoming && incoming.key && Number.isFinite(Number(incoming.key.root))) {
      const keyRoot = mod12(incoming.key.root)
      const chord = incoming.chord ? { ...incoming.chord, bar } : null
      const nextIn = readHarmonyLeader(harmonyBus, bar + 1)
      const nextChord = nextIn?.chord ? { ...nextIn.chord, bar: bar + 1 } : null
      const PP = { ...P, root: keyRoot, chord, nextChord, key: incoming.key, scale: incoming.scale || null }
      const own = chord || chordAt(PP, bar)
      const key = incoming.key
      const scale = incoming.scale || scaleInfo(key.mode, keyRoot)
      return {
        PP,
        leader: false,
        source: 'jazzpad',
        follows: incoming.owner || incoming.source || 'harmony',
        key,
        scale,
        chord: chordState(own, bar),
      }
    }
    const PP = resolveHarmony(P, detected)
    const keyRoot = mod12(PP.root ?? 0)
    const keyMode = PP.keyMode
      || (Number(P.follow) >= 0.5 ? detected?.host?.mode : null)
      || detected?.explicit?.mode
      || 'aeolian'
    const key = { root: keyRoot, mode: keyMode }
    const scale = scaleInfo(keyMode, keyRoot)
    return {
      PP,
      leader: true,
      source: 'jazzpad',
      key,
      scale,
      chord: chordState(chordAt(PP, bar), bar),
    }
  }

  const barPattern = (info, P, bpm, detected, harmonyBus) => {
    const PP = resolvePad(P, info.bar, detected, harmonyBus).PP
    const slowFactor = Number(PP.half) >= 0.5 ? 2 : 1
    const effBpm = bpm / slowFactor
    const plan = planKeys(PP, info.bar, effBpm)
    const weights = stepWeights(plan.swingRatio)
    const vol = Math.max(0, Number(PP.vol) || 0)
    const keysOct = clamp(Math.round(Number(PP.keys_oct) || 0), -2, 2) * 12
    const cut = clamp(Number(PP.cut) || 3650, 50, 18000)
    const room = clamp(Number(PP.verb) || 0, 0, 1)
    const keysVoice = clamp(Math.round(Number(PP.keys_voice) || 0), 0, 1)
    const slots = Array.from({ length: 16 }, () => [])

    for (const hit of plan.hits) {
      for (const note of hit.pitches) {
        const clip = Math.max(0.05, (hit.dur / 4) * slowFactor)
        if (keysVoice === 1) {
          // The reference crate-changes v2 pad: gm_epiano1:1, phaser(4),
          // room * 0.5, roomsize 4. Default soundfont envelope + clip hold.
          slots[hit.slot].push({
            s: 'gm_epiano1',
            n: 1,
            note: note + keysOct,
            gain: vol * 1.08 * 0.34 * hit.vel,
            clip: Math.max(clip, 0.2),
            attack: 0.006,
            decay: 1.2,
            sustain: 0.65,
            release: 2,
            cutoff: cut,
            phaser: 4,
            room: Math.min(1, room * 0.5),
            roomsize: 4,
          })
        } else {
          slots[hit.slot].push({
            s: 'gm_epiano1',
            note: note + keysOct,
            gain: vol * 1.08 * 0.34 * hit.vel,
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

    return stepcat(...slots.map((evs, i) => [
      weights[i],
      evs.length ? stack(...evs.map((o) => pure(o))) : silence,
    ]))
  }

  const jazzPad = (opts = {}) => {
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
    const bus = o.bus === undefined ? DEFAULT_BUS : (o.bus ? String(o.bus) : '')
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    publishJazzBus(core, grid, acc, bus, (P, bar) => resolvePad(P, bar, detected, harmonyBus))
    const factor = grid.fmap(() => (P) => pure(Number(P.half) >= 0.5 ? 2 : 1))
      .appLeft(acc).squeezeJoin()
    return grid.fmap((info) => (P) => barPattern(info, P, bpm, detected, harmonyBus)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'jazzpad.pad'))
      .slow(factor)
  }
  jazzPad.defaults = DEFAULTS
  jazzPad.params = JAZZ_PAD_PARAMS
  return jazzPad
}
