// Drone Machine: $: drone({ label: 'drone.machine', vol: slider(0.8, 0, 1.5, 0.01) })
// Fifteen layers of long tones that swell and vanish on unequal periods.
// Harmony comes from the Harmony Bus (track HARMONY or another leader); with no
// leader it plays a major key of its own and publishes it.
// Every note is planned per bar without state: a note starts when its "life"
// starts, and restarts on the new chord when the harmony changes under it.
import { labelParams } from './param-labels.js';

import { HARMONY_BUS, ROLE_OPTIONS, mod12, readActiveHarmony, publishHarmonyState, initialNum, stepsForMode } from './harmony-bus.js'
import { shouldLead, resolveLeaderKey } from './composer-election.js'
import { rememberLeaderKey } from './session-key.js'
import { getBus } from './cv-bus.js'

export const DRONE_ORBIT = 7
const SLOTS = 8

function bells({ p, bar, slot, unit, h, layer, hash, hz }) {
  const slotId = bar * SLOTS + slot
  if (bar < layer.off * unit || hash(p.seed, 91, slotId) > 0.02 + 0.2 * p.presence / unit) return null
  const set = []
  for (let m = layer.lo; m <= layer.hi; m++) if (h.color.includes(mod12(m))) set.push(m)
  const midi = set[Math.floor(hash(p.seed, 92, slotId) * set.length)]
  return { events: [{ s: 'sine', freq: hz(midi), gain: 0.04, pan: hash(p.seed, 93, slotId) }], clip: 1 / SLOTS, attack: p.bells_attack, release: 2.5 }
}

// a short phrase of chirps, now and then
function birds({ p, bar, slot, hash }) {
  const slotId = bar * SLOTS + slot
  const phrase = Math.floor(bar / 2)
  if (hash(p.seed, 94, phrase) > 0.35 || hash(p.seed, 95, slotId) > 0.3) return null
  const e = {
    s: 'sine', freq: 2300 + 1500 * hash(p.seed, 96, slotId), gain: 0.022,
    penv: hash(p.seed, 94, phrase) < 0.17 ? 5 : -7, pattack: 0.06, pan: hash(p.seed, 97, phrase),
  }
  return { events: [e], clip: 0.08, attack: 0.01, release: 0.06 }
}

// per: loop period, len: nominal life, off: first entry (all in ~4 s units)
// lo/hi: register (MIDI), n: voices, att/rel: seconds
export const DRONE_LAYERS = [
  { id: 'earth', title: 'Earth', per: 6, len: 8, off: 0, lo: 38, hi: 57, n: 2, att: 5, rel: 8, role: 'base', always: 0.9 },
  { id: 'low', title: 'Low', per: 11, len: 7, off: 3, lo: 26, hi: 40, n: 1, att: 6, rel: 9, role: 'root' },
  { id: 'glow', title: 'Glow', per: 5, len: 6, off: 0, lo: 55, hi: 74, n: 3, att: 4, rel: 7, role: 'chord' },
  { id: 'shimmer', title: 'Shimmer', per: 4, len: 4.5, off: 1, lo: 76, hi: 93, n: 3, att: 4, rel: 6, role: 'color' },
  { id: 'strings', title: 'Strings', per: 7, len: 6, off: 1, lo: 50, hi: 69, n: 3, att: 5, rel: 7, role: 'chord' },
  { id: 'violin', title: 'Violin', per: 9, len: 4, off: 4, lo: 67, hi: 84, n: 1, att: 3, rel: 5, role: 'color' },
  { id: 'organ', title: 'Organ', per: 13, len: 8, off: 2, lo: 48, hi: 72, n: 3, att: 5, rel: 7, role: 'chord' },
  { id: 'choir', title: 'Choir', per: 10, len: 6, off: 5, lo: 55, hi: 72, n: 2, att: 5, rel: 7, role: 'chord' },
  { id: 'theremin', title: 'Theremin', per: 14, len: 3, off: 7, lo: 72, hi: 86, n: 1, att: 3, rel: 4, role: 'color' },
  { id: 'wind', title: 'Singing Wind', per: 8, len: 6, off: 2, lo: 62, hi: 88, n: 3, att: 6, rel: 8, role: 'chord' },
  { id: 'surf', title: 'Tape Surf', per: 3, len: 3, off: 0, lo: 60, hi: 72, n: 1, att: 5, rel: 7, role: 'noise' },
  { id: 'radio', title: 'Radio', per: 12, len: 5, off: 6, lo: 74, hi: 90, n: 1, att: 5, rel: 6, role: 'noise' },
  { id: 'glass', title: 'Glass', per: 3, len: 2.5, off: 2, lo: 81, hi: 96, n: 1, att: 2.5, rel: 5, role: 'color' },
  { id: 'bells', title: 'Bells', per: 1, len: 1, off: 4, lo: 74, hi: 90, n: 1, att: 0.6, rel: 2.5, role: 'burst', burst: bells },
  { id: 'birds', title: 'Birds', per: 1, len: 1, off: 1, lo: 96, hi: 108, n: 1, att: 0.02, rel: 0.05, role: 'burst', burst: birds },
]

const P = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
export const DRONE_PARAMS = labelParams([
  P('vol', 0.8, 0, 1.5, 0.01),
  P('harmonyRole', 0, 0, 3, 1, ROLE_OPTIONS),
  P('root', 2, 0, 11, 1),
  P('presence', 0.7, 0, 1, 0.01),
  P('length', 1, 0.5, 2, 0.01),
  P('swell', 1, 0.2, 2, 0.01),
  P('bright', 0.65, 0, 1, 0.01),
  P('beat', 0.7, 0, 6, 0.05),
  P('wow', 0.35, 0, 1, 0.01),
  P('space', 0.7, 0, 1, 0.01),
  P('echo', 0.4, 0, 1, 0.01),
  P('seed', 1, 1, 99, 1),
  ...DRONE_LAYERS.map((l) => P(`${l.id}_vol`, l.id === 'bells' ? 0.35 : 1, 0, 2, 0.01)),
  P('bells_attack', 0.6, 0.02, 2, 0.01),
])
export const hash = (a, b = 0, c = 0, d = 0) => {
  let h = 2166136261
  for (const x of [a, b, c, d]) h = Math.imul(h ^ (x | 0), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

// Pitch classes allowed at a bar. A leader's chord is law: nothing outside it.
export function droneHarmony(p, bar, st, spec = LIGHT) {
  if (st && st.key && Number.isFinite(Number(st.key.root))) {
    if (st.chord && Number.isFinite(Number(st.chord.root))) {
      const root = mod12(st.chord.root)
      const pcs = (st.chord.pcs && st.chord.pcs.length ? st.chord.pcs : [root]).map(mod12)
      return { root, pcs, color: pcs }
    }
    const root = mod12(st.key.root)
    const steps = st.scale?.steps || stepsForMode(st.key.mode)
    const at = (i) => mod12(root + steps[i % steps.length])
    const pcs = [at(0), at(2), at(4)]
    return { root, pcs, color: [...pcs, at(1), at(steps.length - 1)] }
  }
  const root = mod12(p.root)
  const rel = (list) => list.map((i) => mod12(root + i))
  return { root, pcs: rel(spec.chord), color: rel(spec.color) }
}

const signature = (h) => `${h.root}:${h.pcs.join(',')}`

// Pick n notes inside the layer register, spread from low to high.
function voices(layer, h, p, cycle, li) {
  const fifth = mod12(h.root + 7)
  const set = layer.role === 'root' ? [h.root]
    : layer.role === 'evil' ? [mod12(h.root + 1), mod12(h.root + 6)]
      : layer.role === 'base' ? (h.pcs.includes(fifth) ? [h.root, fifth] : h.pcs.slice(0, 2))
      : layer.role === 'chord' ? h.pcs : h.color
  const pool = []
  for (let m = layer.lo; m <= layer.hi; m++) if (set.includes(mod12(m))) pool.push(m)
  if (!pool.length) return []
  const out = []
  const n = Math.min(layer.n, pool.length)
  for (let v = 0; v < n; v++) {
    const from = Math.floor((v * pool.length) / n)
    const to = Math.floor(((v + 1) * pool.length) / n)
    out.push(pool[from + Math.floor(hash(p.seed, li, cycle, v) * Math.max(1, to - from))])
  }
  return out
}

// Sound of one note. Returns plain engine events without envelope or space.
function paint(id, midi, v, p, r) {
  const f = hz(midi)
  const b = p.bright
  const beat = p.beat * (1 + v * 0.3)
  const side = v % 2 ? 1 : -1
  const wow = { vib: 0.17 + 0.2 * r, vibmod: p.wow * 0.14 }
  const pair = (s, gain, extra = {}) => [
    { s, freq: f, gain, pan: 0.5 - 0.22 - 0.05 * v, ...extra },
    { s, freq: f + beat, gain, pan: 0.5 + 0.22 + 0.05 * v, ...extra },
  ]
  const saws = (gain, cutoff, extra = {}) => [-0.11, 0, 0.11].map((d, i) => ({
    s: 'sawtooth', freq: f * Math.pow(2, d / 12), gain, cutoff, hcutoff: 90,
    pan: 0.5 + (i - 1) * 0.28, ...wow, vib: 0.3 + 0.13 * i + r * 0.1, ...extra,
  }))
  switch (id) {
    case 'earth': return pair(v ? 'triangle' : 'sine', v ? 0.07 : 0.11, { cutoff: 1800 })
    case 'low': return [
      { s: 'sine', freq: f, gain: 0.16, pan: 0.5 },
      { s: 'sawtooth', freq: f * 2, gain: 0.04, cutoff: 180 + 400 * b, pan: 0.4, ...wow },
      { s: 'sawtooth', freq: f * 2 + beat * 0.5, gain: 0.04, cutoff: 180 + 400 * b, pan: 0.6, ...wow },
    ]
    case 'glow': return pair('triangle', 0.038, { cutoff: 1500 + 5000 * b, ...wow })
    case 'shimmer': return pair('sine', 0.008 + 0.012 * b)
    case 'strings': return saws(0.017, 700 + 2600 * b)
    case 'violin': return saws(0.014, 2000 + 6000 * b, { vib: 4.6, vibmod: 0.1 })
    case 'organ': return [{
      s: 'user', partials: [1, 0.5, 0.25 + 0.3 * b, 0.2 * b, 0, 0.12 * b, 0, 0.08 * b],
      freq: f, gain: 0.04, pan: 0.5 + side * 0.25, ...wow,
    }]
    case 'choir': return [{
      s: 'sawtooth', freq: f, gain: 0.075, vowel: r < 0.5 ? 'a' : 'o',
      pan: 0.5 + side * 0.3, vib: 3.8, vibmod: 0.08,
    }]
    case 'theremin': return [{
      s: 'sine', freq: f, gain: 0.045, vib: 5.2, vibmod: 0.25,
      penv: -2, pattack: 2.5, pan: 0.25 + 0.5 * r,
    }]
    case 'wind': return [{ s: 'pink', bandf: f, bandq: 35, gain: 0.9, pan: 0.5 + side * 0.35 }]
    case 'surf': return [{ s: 'pink', gain: 0.035, hcutoff: 2500 + 3500 * r, cutoff: 6000 + 9000 * b, pan: 0.2 + 0.6 * r }]
    case 'radio': return [{ s: 'pink', bandf: 700 + 1900 * r, bandq: 9, gain: 0.22, phaserrate: 0.25, phaserdepth: 0.8, pan: 0.15 + 0.7 * r }]
    case 'glass': return pair('sine', 0.022)
    default: return []
  }
}

// All notes that start at (bar, slot). `harmonyOf(bar)` may look ahead.
export function planDrone(p, bar, slot, unit, barSec, harmonyOf, spec = LIGHT) {
  const out = []
  const push = (layer, events, clipBars, attack, release) => {
    const g = p.vol * (layer.volKey ? p[layer.volKey] : p[`${layer.id}_vol`]) * (spec.level[layer.id] ?? spec.trim)
    if (g <= 0) return
    for (const e of events) {
      out.push({
        ...e,
        gain: e.gain * g,
        clip: Math.max(0.1, clipBars * SLOTS),
        attack, decay: 0.3, sustain: 1, release,
        room: p.space * (layer.role === 'root' ? 0.3 : 0.9),
        roomsize: 9,
        delay: p.echo * (layer.role === 'root' || layer.role === 'base' ? 0 : 0.5),
        delaytime: 0.75, delayfeedback: 0.62,
        orbit: spec.orbit,
        label: `${spec.prefix}.${layer.id}`,
      })
    }
  }
  const h = harmonyOf(bar)
  spec.layers.forEach((layer, li) => {
    const slotId = bar * SLOTS + slot
    if (layer.role === 'burst') {
      const b = layer.burst({ p, bar, slot, unit, h, layer, hash, hz })
      if (b) push(layer, b.events, b.clip, b.attack, b.release)
      return
    }
    if (slot !== 0) return
    const period = Math.max(1, Math.round(layer.per * unit))
    const life = Math.max(1, Math.round(layer.len * unit * p.length))
    const t = bar - Math.round(layer.off * unit)
    if (t < 0) return
    const last = Math.floor(t / period)
    for (let c = Math.max(0, last - Math.ceil(life / period)); c <= last; c++) {
      const start = c * period
      const end = start + life
      if (t >= end) continue
      const chance = layer.always ?? p.presence
      if (p.presence <= 0 || (c > 0 && hash(p.seed, li, c, 77) > chance)) continue
      const sig = signature(h)
      if (t !== start && sig === signature(harmonyOf(bar - 1))) continue
      // hold until the life ends or the chord changes
      let len = 1
      while (len < end - t && signature(harmonyOf(bar + len)) === sig) len++
      const cut = len < end - t
      const restart = t !== start
      const full = Math.min(layer.att * p.swell, len * barSec * 0.45)
      const attack = restart ? Math.min(full, 1.5) : full
      const release = cut ? Math.min(layer.rel, 1.2) : layer.rel * p.swell
      voices(layer, h, p, c, li).forEach((midi, v) => {
        push(layer, spec.paint(layer.id, midi, v, p, hash(p.seed, li, c, v + 11)), len, attack, release)
      })
    }
  })
  return out
}

const LIGHT = {
  prefix: 'drone', orbit: DRONE_ORBIT, mode: 'ionian', quality: 'maj',
  chord: [0, 4, 7], color: [0, 2, 4, 7, 9, 11],
  layers: DRONE_LAYERS, params: DRONE_PARAMS, paint,
  trim: 2.4, level: { shimmer: 5, glass: 5, surf: 4.5, bells: 3.5, birds: 3, violin: 3, low: 2 },
}

export const makeDrone = (host) => makeDroneEngine(host, LIGHT)

export function makeDroneEngine({ core, mini }, spec) {
  const { pure, signal, silence, stack } = core
  const m = mini.m || mini.mini
  const DEFAULTS = Object.fromEntries(spec.params.map((p) => [p.key, p.def]))

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const drone = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 100)
    const barSec = 240 / bpm
    const unit = Math.max(1, Math.round(4 / barSec))
    const bus = typeof opts.harmonyBus === 'string' && opts.harmonyBus ? opts.harmonyBus : HARMONY_BUS
    const owner = String(opts.label || `${spec.prefix}.machine`)
    const role = initialNum(opts.harmonyRole, 0)
    const hasLeader = !!getBus(bus + '.state')
    const selfCall = spec.prefix === 'drone' ? 'drone' : 'darkDrone'
    const leads = shouldLead({ selfCall, role, hasLeader })
    const follows = role === 2 || (role === 0 && !leads)
    const leadKey = leads ? resolveLeaderKey(selfCall) : null
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(opts, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*8').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * SLOTS) }))
    })
    if (leads) {
      const barGrid = m('1').withHap((h) => {
        const b = h.whole.begin.valueOf()
        return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
      })
      const statePat = barGrid.fmap((info) => (p) => {
        const root = mod12(leadKey ? leadKey.root : p.root)
        const pcs = spec.chord.map((i) => mod12(root + i))
        rememberLeaderKey(selfCall, { root, mode: spec.mode })
        return pure({
          bar: info.bar,
          key: { root, mode: spec.mode },
          scale: { id: spec.mode, root, steps: stepsForMode(spec.mode) },
          chord: { root, quality: spec.quality, pcs, bass: root, bar: info.bar },
          source: spec.prefix, owner, leader: true,
        })
      }).appLeft(acc).squeezeJoin()
      publishHarmonyState(bus, statePat, { owner, role: 'lead', source: spec.prefix })
    }
    return grid.fmap((info) => (p) => {
      const cache = new Map()
      const harmonyOf = (bar) => {
        if (!cache.has(bar)) {
          const pp = leadKey ? { ...p, root: leadKey.root } : p
          cache.set(bar, droneHarmony(pp, bar, follows ? readActiveHarmony(bar, bus) : null, spec))
        }
        return cache.get(bar)
      }
      const notes = planDrone(p, info.bar, info.i, unit, barSec, harmonyOf, spec)
      return notes.length ? stack(...notes.map((o) => pure(o))) : silence
    }).appLeft(acc).squeezeJoin()
  }
  drone.defaults = DEFAULTS
  drone.params = spec.params
  return drone
}
