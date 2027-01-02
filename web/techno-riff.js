// TECHNO RIFF — a shell around a swappable BRAIN and a swappable VOICE KIT.
//
//   $: technoRiff({
//     voice: 'stock',            // 'stock' | 'acid303' | 'bia' | 'fm6' (voice-kits)
//     label: 'riff.riff',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     brain: slider(2, 0, 5, 1), // Off / Arp / Riff / Jazz Pad / Jazz Solo / Listen
//     // ...brain params, see TECHNO_RIFF_PARAMS
//   })
//
// The brain is a pure note planner from web/brain-registry.js (default: Riff,
// the seeded Turing-machine loop in web/riff-core.js). Swapping the brain
// swaps the notes only; the voice kit keeps playing them. Every brain in the
// registry (Arp, Jazz Pad, Jazz Solo, Listen) is available here automatically,
// and the lane publishes its planned notes on the Brain bus so other lanes can
// listen to it.
//
// Legacy slider names are preserved: the Riff brain's canonical `riff_*`
// params are mapped onto the unprefixed keys (root, mode, dens, ...) that old
// tracks use, and `brain` defaults to Riff. `planBar(P, bar, key)` is still
// exported (from riff-core) for the visualizer and old callers.

import { labelParams } from './param-labels.js';

import { clampInt, hash4 } from './pure.js'
import { VOICE_KITS, voiceKit } from './voice-kits/index.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'
import { getBus } from './cv-bus.js'
import { shouldLead } from './composer-election.js'
import { STEPS, PHRASE, SCALES, noteName, modeName, rootName, degreeToMidi, hostKey, planBar } from './riff-core.js'
import {
  BRAIN_BUS,
  brainEvents,
  brainHarmony,
  brainIdOf,
  brainParamsFor,
  brainPublishes,
  publishBrainBus,
} from './brain-registry.js'

export { STEPS, PHRASE, SCALES, noteName, modeName, rootName, degreeToMidi, hostKey, planBar }

export const RIFF_DEFAULT_BRAIN = 'riff'

// Canonical brain param key -> legacy Techno Riff slider name.
export const RIFF_BRAIN_RENAME = {
  riff_root: 'root',
  riff_mode: 'mode',
  riff_oct: 'oct',
  riff_dens: 'dens',
  riff_len: 'len',
  riff_seed: 'seed',
  riff_span: 'span',
  riff_euclid: 'euclid',
  riff_leap: 'leap',
  riff_anchor: 'anchor',
  riff_vary: 'vary',
  riff_turn: 'turn',
  riff_acc: 'acc',
}

export const TECHNO_RIFF_PARAMS = labelParams([
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  ...brainParamsFor({ rename: RIFF_BRAIN_RENAME, defaultBrain: RIFF_DEFAULT_BRAIN }),
  {
    key: 'follow', label: 'Follow track key', def: 1, min: 0, max: 1, step: 1,
    options: ['Manual', 'Track key'], group: 'Brain', order: 3,
    desc: 'Detect the key from the track code and transpose the Riff brain to it.',
    tip: 'Manual = use Root/Mode sliders; Track key = follow the key detected in the track source.',
  },
  { key: 'harmonyRole', label: 'Harmony role', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS, group: 'Brain', order: 4 },
])

const DEFAULTS = Object.fromEntries(TECHNO_RIFF_PARAMS.map((p) => [p.key, p.def]))

export function makeTechnoRiff({ core, mini, live = null }) {
  const { pure, stack, signal, silence } = core
  const m = mini.m || mini.mini
  const GRID = STEPS

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const activeKit = (o) => {
    const id = (live && typeof live.voice === 'function' ? live.voice() : null)
      || o.voice
      || VOICE_KITS[0]?.id
    return voiceKit(id) || VOICE_KITS[0]
  }

  const voiceParams = (kit, o, P) => {
    const fromOpts = o && o.voiceParams && typeof o.voiceParams === 'object' ? o.voiceParams : {}
    const out = {}
    for (const p of kit.params || []) {
      let v = fromOpts[p.key]
      if (live && typeof live.param === 'function') v = live.param(kit.id, p.key, v ?? p.def)
      else if (v == null) v = p.def
      out[p.key] = Number.isFinite(Number(v)) ? Number(v) : p.def
    }
    out.vol = Number(P.vol) || 0
    return out
  }

  const technoRiff = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 130)
    const stepS = 240 / bpm / GRID
    const detected = hostKey(o)
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const label = String(o.label || 'riff.riff')
    const owner = String(o.owner || label)
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    const stateGrid = m('1').withHap((h) => {
      const b = h.whole.begin.valueOf()
      return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
    })

    const brainAt = (P) => brainIdOf(P.brain, RIFF_DEFAULT_BRAIN)

    // Per-bar dispatch context. The Riff brain keeps its legacy follow
    // (harmonyRole + track-key detection) through `key`; every brain also
    // understands the shared harmony follow (jazz_follow).
    const brainCtx = (P, bar) => {
      const brain = brainAt(P)
      const follow = P.follow == null ? DEFAULTS.follow : Number(P.follow)
      const fr = followRootScale(bar, P.harmonyRole, harmonyBus, SCALES, {
        root: clampInt(Number(P.root) || 0, 0, 11),
        scale: clampInt(Number(P.mode) || 0, 0, SCALES.length - 1),
      }, { depth: followDepth('technoRiff') })
      const busKey = fr.followed ? { root: fr.root, mode: fr.scale } : null
      const detectedKey = busKey || (follow >= 0.5 ? detected : null)
      const jazzFollow = Number(P.jazz_follow || 0) >= 0.5
      return {
        bpm,
        rename: RIFF_BRAIN_RENAME,
        selfOwner: owner,
        key: brain === 'riff' && !jazzFollow ? detectedKey : null,
      }
    }

    const slotPattern = (info, P) => {
      const brain = brainAt(P)
      if (brain === 'off') return silence
      const events = brainEvents(brain, P, info.bar, brainCtx(P, info.bar))
      const here = events.filter((e) => (e.slot ?? 0) === info.i)
      if (!here.length) return silence
      const kit = activeKit(o)
      if (!kit) return silence
      const v = voiceParams(kit, o, P)
      const baseCtx = {
        pure, stack, silence, m, stepS,
        bar: info.bar,
        step: info.i,
        bpm,
        poly: here.length,
        rnd: (k) => hash4(Math.round(Number(P.seed) || 0), k, info.bar, info.i),
      }
      const layers = []
      for (const e of here) {
        const note = {
          step: info.i,
          slot: e.slot ?? info.i,
          on: true,
          midi: e.midi,
          dur: e.dur,
          vel: e.vel,
          acc: e.acc != null ? e.acc : (e.vel >= 0.95 ? 1 : 0),
        }
        const res = kit.play(note, v, baseCtx)
        if (!res) continue
        layers.push(typeof res.fmap === 'function' ? res : pure(res))
      }
      if (!layers.length) return silence
      return layers.length === 1 ? layers[0] : stack(...layers)
    }

    // Brain bus: exact planned notes (slot in 16th steps, dur in bars) so
    // another lane's Listen brain can re-voice them without re-running this
    // generator. Off/Listen lanes do not publish (they would claim the bus).
    const initialBrain = brainAt({ brain: initialNum(o.brain, DEFAULTS.brain) })
    if (brainPublishes(initialBrain)) {
      const brainBus = typeof o.brainBus === 'string' && o.brainBus ? o.brainBus : BRAIN_BUS
      publishBrainBus({
        core, grid: stateGrid, acc, owner, source: 'technoRiff', label, bus: brainBus,
        brainOf: brainAt,
        eventsAt: (P, bar, brain) => brainEvents(brain, P, bar, brainCtx(P, bar)),
      })
    }

    if (shouldLead({
      selfCall: 'technoRiff',
      role: initialNum(o.harmonyRole, DEFAULTS.harmonyRole),
      hasLeader: !!getBus(harmonyBus + '.state'),
    })) {
      publishKeyHarmony({
        core, grid: stateGrid, acc, bus: harmonyBus, owner, source: 'technoRiff',
        keyAt: (P, bar) => {
          const brain = brainAt(P)
          if (brain !== 'riff') {
            const h = brainHarmony(brain, P, bar, { rename: RIFF_BRAIN_RENAME })
            return h ? { key: h.key, scale: h.scale, chord: h.chord || null } : null
          }
          const follow = P.follow == null ? DEFAULTS.follow : Number(P.follow)
          const useHost = follow >= 0.5 && detected
          const mode = useHost ? detected.mode : clampInt(Number(P.mode) || 0, 0, SCALES.length - 1)
          const root = useHost ? detected.root : mod12(P.root)
          const sc = SCALES[mode]
          return { key: { root, mode: sc.id }, scale: { id: sc.id, root, steps: sc.steps.slice() }, chord: null }
        },
      })
    }

    return grid.fmap((info) => (P) => slotPattern(info, P)).appLeft(acc).squeezeJoin()
      .label(label)
  }
  technoRiff.defaults = DEFAULTS
  technoRiff.params = TECHNO_RIFF_PARAMS
  technoRiff.voiceSelector = {
    group: 'riff',
    param: 'voice',
    inst: 'voice',
    defaultVoice: VOICE_KITS[0]?.id,
    kits: () => VOICE_KITS,
  }
  return technoRiff
}
