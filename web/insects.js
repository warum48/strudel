// INSECT PLANET - from two flies over a compote to pterodactyl-sized swarms.
//
//   $: insects({ label: 'insects.swarm', vol: slider(0.8, 0, 1.5, 0.01), ... })
//
// planBar(P, bar, salt) returns 32 slots of native Strudel events (no worklets,
// no samples). Flight = short overlapping segments: pitch glides from point to
// point (Doppler), pan and loudness follow the flight path.

import { clamp, hash5 } from './pure.js'

const N = 32
const HEAD = 2

export const SCENES = ['Auto', 'Compote', 'Meadow', 'Summer night', 'Jungle', 'Hive', 'Under the bark', 'Giants', 'Insect planet']
export const FAMILIES = ['flies', 'mosquito', 'bees', 'beetles', 'dragonfly', 'butterfly', 'crickets', 'cicadas', 'crawlers', 'giants', 'planet']

// family weights per scene, same order as FAMILIES
const MIX = [
  null,
  [1.6, 0.3, 0.3, 0, 0, 0.2, 0, 0, 0, 0, 0],
  [0.5, 0, 1.2, 0.6, 0.9, 1.4, 0.6, 0.3, 0, 0, 0],
  [0, 1.3, 0, 0.5, 0, 0.5, 1.6, 0.2, 0.3, 0, 0],
  [0.6, 0.7, 0.5, 1.1, 1, 0.6, 0.8, 1.5, 0.8, 0, 0],
  [0.2, 0, 1.8, 0, 0, 0, 0, 0, 0.6, 0, 0.5],
  [0, 0, 0, 1.3, 0, 0, 0.2, 0, 1.8, 0, 0],
  [0.2, 0, 0.3, 0.5, 0.4, 0.3, 0, 0, 0.3, 1.7, 0.4],
  [0.7, 0.5, 1, 0.8, 0.8, 0.5, 0.8, 1, 1, 1.2, 1.6],
]

// `label` is the short front-panel caption (fits the 74px knob column on one line).
const p = (key, def, min, max, step, options, label, group) =>
  ({ key, def, min, max, step, label, ...(group ? { group } : {}), ...(options ? { options } : {}) })
const unit = (key, def, label, group) => p(key, def, 0, 1, 0.01, null, label, group)
const level = (key, def, label) => p(key, def, 0, 1.6, 0.01, null, label, 'Species')

export const INSECTS_PARAMS = [
  p('vol', 0.8, 0, 1.5, 0.01, null, 'Volume'),
  p('scene', 0, 0, SCENES.length - 1, 1, SCENES, 'Scene', 'Brain'),
  p('seed', 7, 0, 99, 1, null, 'Seed', 'Brain'),
  unit('dens', 0.55, 'Density', 'Brain'),
  p('size', 0, -1, 1, 0.01, null, 'Size', 'Brain'),
  unit('swarm', 0.4, 'Swarm', 'Brain'),
  unit('agitation', 0.45, 'Agitation', 'Brain'),
  unit('flight', 0.7, 'Flight', 'Brain'),
  unit('variety', 0.6, 'Variety', 'Brain'),
  ...FAMILIES.map((f) => level(f, f === 'planet' || f === 'giants' ? 0.7 : 0.8,
    f[0].toUpperCase() + f.slice(1))),
  p('cut', 9000, 50, 14000, 50, null, 'Cutoff', 'Space'),
  unit('width', 0.85, 'Width', 'Space'),
  unit('room', 0.25, 'Room', 'Space'),
  p('room_size', 4, 1, 9, 0.1, null, 'Room size', 'Space'),
  unit('echo', 0.15, 'Echo', 'Space'),
]
export const DEFAULTS = Object.fromEntries(INSECTS_PARAMS.map((q) => [q.key, q.def]))

export function sceneAt(P, bar, salt = 0) {
  const s = clamp(Math.round(P.scene), 0, SCENES.length - 1)
  if (s) return s
  const block = Math.floor(bar / 8)
  if (block === 0) return 1
  return 1 + Math.floor(hash5(P.seed, salt, 1, block, 0) * (SCENES.length - 1))
}

export function planBar(P, bar, salt = 0) {
  const slots = Array.from({ length: N }, () => [])
  const stepS = P.stepS || 240 / 90 / N
  const scene = sceneAt(P, bar, salt)
  const mix = MIX[scene]
  const r = (tag, i = 0) => hash5(P.seed * 31 + tag, salt, tag, bar, i)
  const size = clamp(P.size, -1, 1)
  const shift = -size * 14
  const slow = Math.pow(2, size) // bigger = slower wings
  const agi = clamp(P.agitation, 0, 1)
  const lvl = (f) => P[f] * mix[FAMILIES.indexOf(f)]
  // does this family show up now?
  const on = (f, tag, base = 1) => lvl(f) > 0 && r(tag) < clamp(base * mix[FAMILIES.indexOf(f)] * (0.3 + P.dens * 1.2), 0, 1)
  const count = (max) => 1 + Math.floor(P.swarm * (max - 1) + 0.5)

  const ev = (at, e, len = 1, repeats = 1) => {
    const i = ((Math.floor(at) % N) + N) % N
    const late = clamp(at - Math.floor(at), 0, 0.9)
    const { g = 0.2, fam, dry, ...o } = e
    o.gain = g * P[fam] * P.vol * HEAD
    if (o.gain <= 0) return
    o.attack = o.attack ?? 0.002
    o.decay = o.decay ?? Math.max(0.008, len * stepS)
    o.sustain = o.sustain ?? 0
    o.release = o.release ?? 0.015
    o.clip = len
    o.pan = clamp(0.5 + ((o.pan ?? 0.5) - 0.5) * P.width * 1.2, 0, 1)
    o.cutoff = Math.min(o.cutoff ?? P.cut, P.cut)
    if (!dry) { o.room = P.room; o.roomsize = P.room_size; o.orbit = 'wet' }
    slots[i].push({ e: o, late, repeats })
  }

  // a flying body: path with near passes; buzz = { s, fm, fmh, vib, vibmod, ... }
  const fly = (fam, tag, midi, g, buzz, from = 0, dur = N) => {
    const seg = 4
    const phase = r(tag) * 6.28
    const speed = (0.6 + r(tag + 1) * 1.6 + agi * 2) / slow
    const at = (t) => {
      const a = phase + ((bar % 64) * N + t) / N * speed * 3.1
      const jitter = (hash5(P.seed, tag, bar, Math.round(t), salt) - 0.5) * agi * 4
      const near = 0.5 + 0.5 * Math.sin(a * 0.73 + tag)
      return {
        note: midi + shift + jitter + Math.cos(a) * 2.5 * P.flight,
        pan: 0.5 + Math.sin(a) * 0.5 * P.flight,
        amp: 1 - P.flight * 0.8 * (1 - near),
        near,
      }
    }
    let prev = at(from)
    for (let t = from; t < from + dur; t += seg) {
      const q = at(t + seg)
      ev(t, {
        ...buzz, fam, note: q.note, penv: q.note - prev.note, pattack: seg * stepS, psustain: 1, panchor: 1,
        g: g * q.amp, pan: q.pan, attack: 0.03, sustain: 0.9, decay: 0.1, release: 0.07,
        cutoff: 700 + q.near * q.near * (buzz.cutoff ?? 7000),
      }, seg)
      prev = q
    }
  }

  // soft wing strokes: down stroke (thump of air) + lighter up stroke
  const flap = (fam, tag, freq, g, gap, heavy = 0) => {
    const start = Math.floor(r(tag) * 8)
    const n = 4 + Math.floor(r(tag + 1) * 10)
    for (let k = 0; k < n; k++) {
      const t = start + k * gap
      if (t >= N) break
      const pan = 0.5 + Math.sin(r(tag + 2) * 6 + k * 0.35) * 0.5 * P.flight
      ev(t, { s: 'pink', fam, bandf: freq, bandq: 0.8, g: g * (0.7 + r(tag + 3, k) * 0.3), attack: gap * stepS * 0.3, decay: gap * stepS * 0.4, pan }, gap * 0.6)
      ev(t + gap * 0.55, { s: 'white', fam, bandf: freq * 2.3, bandq: 1.5, g: g * 0.3, attack: 0.008, decay: 0.035, pan }, gap * 0.3)
      if (heavy) ev(t, { s: 'sine', fam, note: 29 + shift * 0.3, penv: 14, pdecay: 0.09, psustain: 0, g: heavy, decay: 0.25, pan }, gap * 0.8)
    }
  }

  // ---------------- flies
  if (on('flies', 10)) for (let j = 0; j < count(5); j++)
    fly('flies', 100 + j * 7, 55 + j * 1.7 + r(11, j) * 3, 0.085, { s: 'sawtooth', fm: 1.3, fmh: 0.5, vib: 17 + r(12, j) * 14, vibmod: 0.5 })
  // ---------------- mosquitoes: thin whine, comes to the ear, then SLAP
  if (on('mosquito', 20, 0.8)) {
    for (let j = 0; j < count(4); j++) fly('mosquito', 200 + j * 7, 74 + j * 1.3, 0.05, { s: 'triangle', fm: 0.7, fmh: 2.003, vib: 6 + j, vibmod: 0.35, cutoff: 9000 }, j * 4, 20)
    if (r(21) < agi * 0.3) ev(28, { s: 'white', fam: 'mosquito', hcutoff: 700, g: 0.5, decay: 0.05 }, 1)
  }
  // ---------------- bees, bumblebees, wasps
  if (on('bees', 30)) {
    const kind = P.variety > 0 ? Math.floor(r(31) * 3) : 0
    const spec = [
      [57, { s: 'sawtooth', fm: 0.6, fmh: 1.01, vib: 9, vibmod: 0.3 }],
      [45, { s: 'square', fm: 0.9, fmh: 0.5, vib: 7, vibmod: 0.4, cutoff: 2500 }],
      [61, { s: 'sawtooth', fm: 3, fmh: 1.5, vib: 23, vibmod: 0.6 }],
    ][kind]
    for (let j = 0; j < count(5); j++) fly('bees', 300 + j * 7, spec[0] + (r(32, j) - 0.5) * 1.6, 0.075 / Math.sqrt(1 + j * 0.3), spec[1])
  }
  // ---------------- beetles: shell opens, heavy whirr, clunk
  if (on('beetles', 40, 0.8)) {
    const a = Math.floor(r(41) * 10)
    for (let k = 0; k < 3; k++) ev(a + k * 0.7, { s: 'triangle', fam: 'beetles', note: 72 + shift + k * 3, fm: 8, fmh: 3.7, g: 0.2, decay: 0.014, pan: 0.3 }, 0.5)
    fly('beetles', 410, 36 + r(42) * 5, 0.16, { s: 'sawtooth', fm: 2.5, fmh: 0.25, vib: 27 / slow, vibmod: 1.1, cutoff: 3000 }, a + 3, 14)
    ev(a + 17, { s: 'sine', fam: 'beetles', note: 33 + shift * 0.5, penv: 17, pdecay: 0.03, psustain: 0, g: 0.45, decay: 0.12 }, 2)
  }
  if (on('beetles', 43, 0.35)) for (let k = 0; k < 5; k++) // deathwatch knocks
    ev(20 + k * 1.5, { s: 'sine', fam: 'beetles', note: 55 + shift, penv: 10, pdecay: 0.01, psustain: 0, fm: 2, fmh: 1.4, g: 0.3, decay: 0.025, pan: 0.8 }, 0.8)
  // ---------------- dragonfly: dry wing rattle, darting
  if (on('dragonfly', 50, 0.8)) {
    for (let d = 0; d < 1 + count(3) - 1; d++) {
      const a = Math.floor(r(51, d) * 20), len = 6 + Math.floor(r(52, d) * 8)
      const dir = r(53, d) < 0.5 ? 1 : -1
      for (let k = 0; k < len; k++) {
        const pan = 0.5 + dir * (k / len - 0.5) * P.flight
        ev(a + k, { s: 'white', fam: 'dragonfly', bandf: 1400 / slow, bandq: 2, g: 0.28 * Math.sin((k + 1) / (len + 1) * 3.14), decay: 0.014, pan }, 1, Math.max(2, Math.round(3 / slow)))
        ev(a + k, { s: 'sawtooth', fam: 'dragonfly', note: 31 + shift, g: 0.07, cutoff: 900, sustain: 0.6, pan }, 1)
      }
    }
  }
  // ---------------- butterflies and moths
  if (on('butterfly', 60)) for (let j = 0; j < count(5); j++) flap('butterfly', 600 + j * 9, (500 + r(61, j) * 900) / slow, 0.3, (2 + r(62, j) * 1.6) * slow)
  if (on('butterfly', 63, 0.2)) for (let k = 0; k < 4; k++) // death's-head squeak
    ev(24 + k * 1.3, { s: 'square', fam: 'butterfly', note: 90 + shift - k, penv: -5, pattack: 0.04, fm: 2, fmh: 1.33, g: 0.07, decay: 0.05 }, 1)
  // ---------------- crickets and grasshoppers
  if (on('crickets', 70, 1.2)) for (let j = 0; j < count(4); j++) {
    const note = 108 + shift * 0.7 + (r(71, j) - 0.5) * 3 // ~4.5 kHz
    const period = 5 + Math.floor(hash5(P.seed, salt, 72, j, 0) * 7)
    const off = Math.floor(hash5(P.seed, salt, 73, j, 0) * period)
    const pan = hash5(P.seed, salt, 74, j, 0)
    for (let t = off; t < N; t += period) for (let k = 0; k < 2; k++)
      ev(t + k, { s: 'sine', fam: 'crickets', note, g: 0.055, decay: 0.012 * slow, sustain: 0.3, release: 0.005, cutoff: 14000, pan }, 0.9, 2)
  }
  if (on('crickets', 75, 0.5)) { // grasshopper rasp, speeding up
    const a = Math.floor(r(76) * 16), pan = r(77)
    for (let k = 0; k < 12; k++) ev(a + k, { s: 'white', fam: 'crickets', bandf: 6500 / slow, bandq: 5, g: 0.1 + k * 0.012, decay: 0.01, pan }, 1, 2 + Math.floor(k / 5))
  }
  // ---------------- cicadas: swelling shimmering wall
  if (on('cicadas', 80, 1.1)) for (let j = 0; j < count(2); j++) {
    const period = 4 * N, f = (5200 + j * 900) / slow
    for (let t = 0; t < N; t += 2) {
      const x = ((bar % 4) * N + t + j * 37) % period / period
      const swell = Math.pow(Math.sin(x * 3.14), 2)
      ev(t, { s: 'white', fam: 'cicadas', bandf: f, bandq: 9, g: 0.04 + swell * 0.16, decay: 0.03, sustain: 0.5, pan: 0.2 + j * 0.6 }, 2, 3 + Math.round(swell * 2))
    }
  }
  // ---------------- crawlers: ant feet, chitin, mandibles, roach hiss, bombardier
  if (on('crawlers', 90, 1.1)) for (let i = 0; i < N; i++) {
    if (r(91, i) > 0.15 + P.swarm * 0.55) continue
    ev(i + r(97, i) * 0.8, { s: r(92, i) < 0.5 ? 'white' : 'crackle', fam: 'crawlers', bandf: (1500 + r(93, i) * 6000) / slow, bandq: 6, g: 0.25 + r(94, i) * 0.25, decay: 0.004 + 0.008 * slow, pan: 0.5 + Math.sin(i * 0.11 + bar) * 0.45, dry: true }, 0.4)
  }
  if (on('crawlers', 95, 0.35)) ev(8, { s: 'white', fam: 'crawlers', bandf: 2800 / slow, bandq: 1.2, hcutoff: 900, g: 0.22, attack: 0.1, sustain: 0.8, release: 0.3 }, 9)
  if (on('crawlers', 96, 0.25)) for (let k = 0; k < 6; k++)
    ev(22 + k * 0.6, { s: 'pink', fam: 'crawlers', bandf: 900 / slow, bandq: 1, g: 0.5 - k * 0.05, decay: 0.02 }, 0.5)
  // ---------------- giants: pterodactyl wings, roaring buzz, creak, jaws
  if (on('giants', 110)) flap('giants', 1100, 190, 0.6, 6, 0.4)
  if (on('giants', 111, 0.7)) fly('giants', 1110, 29 + r(112) * 4, 0.17, { s: 'sawtooth', fm: 3.5, fmh: 0.503, vib: 13, vibmod: 1.2, cutoff: 2200 }, 8, 22)
  if (on('giants', 113, 0.6)) ev(4, { s: 'sawtooth', fam: 'giants', note: 26, penv: 9, pattack: 8 * stepS, fm: 7, fmh: 0.07, bandf: 500, bandq: 5, g: 0.6, attack: 0.15, sustain: 0.8, pan: r(114) }, 9)
  if (on('giants', 115, 0.6)) for (const t of [18, 19, 21.5]) {
    ev(t, { s: 'white', fam: 'giants', bandf: 1100, bandq: 2, g: 0.6, decay: 0.03 }, 1)
    ev(t, { s: 'square', fam: 'giants', note: 38, penv: 24, pdecay: 0.02, psustain: 0, fm: 5, fmh: 2.7, cutoff: 1800, g: 0.22, decay: 0.07 }, 1)
  }
  // ---------------- planet: a continent of wings, breathing
  if (lvl('planet') > 0) {
    const breath = 0.6 + 0.4 * Math.sin((bar % 16) / 16 * 6.283)
    const voices = 4 + Math.round(P.swarm * 5)
    for (let j = 0; j < voices; j++) {
      const note = 31 + [0, 7, 12, 12.3, 19, 24, 24.2, 31, 36][j] + shift * 0.3 + (r(120, j) - 0.5) * 0.3
      ev(0, { s: 'sawtooth', fam: 'planet', note, fm: 1.5, fmh: 0.502, vib: 3 + j * 2.7, vibmod: 0.45, cutoff: 500 + breath * 2500, g: 0.04 * breath, attack: 0.9, sustain: 1, release: 1.2, pan: j / (voices - 1) }, N)
    }
    ev(0, { s: 'pink', fam: 'planet', bandf: 1200 + breath * 1800, bandq: 0.7, g: 0.09 * breath, attack: 1, sustain: 1, release: 1 }, N)
  }
  // one close pass right by your ear every few bars
  if (r(130) < P.variety * 0.3 && lvl('flies') + lvl('bees') > 0) {
    const fam = lvl('bees') > lvl('flies') ? 'bees' : 'flies'
    const a = Math.floor(r(131) * 20), dir = r(132) < 0.5 ? 1 : -1
    for (let k = 0; k < 10; k++) {
      const x = k / 9, note = 56 + shift + (x < 0.5 ? 2 : -2)
      ev(a + k, { s: 'sawtooth', fam, note, penv: k === 5 ? -4 : 0, pattack: stepS, psustain: 1, panchor: 1, fm: 1.5, fmh: 0.5, vib: 25, vibmod: 0.5, g: 0.2 * Math.pow(Math.sin((k + 0.5) / 10 * 3.14), 3), pan: 0.5 + dir * (x - 0.5) * 1.8, attack: 0.02, sustain: 1, release: 0.05 }, 1)
    }
  }
  if (P.echo > 0.01) for (const s of slots) for (const h of s) if (h.e.orbit && h.e.decay < 0.06)
    Object.assign(h.e, { delay: P.echo, delaytime: stepS * 6, delayfeedback: 0.35, orbit: 'echo' })
  return { scene, slots }
}

export function makeInsects({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const insects = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 90)
    const stepS = 240 / bpm / N
    const salt = Number(opts.salt) || 0
    const orbit = Number(opts.orbit) || 8
    const orbits = { wet: orbit + 1, echo: orbit + 2 }
    const keys = Object.keys(DEFAULTS)
    let acc = signal(() => ({}))
    for (const k of keys) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(asPat(opts, k, DEFAULTS[k]))

    const cache = new Map()
    const plan = (P, bar) => {
      const id = bar + ':' + keys.map((k) => P[k]).join(',')
      let out = cache.get(id)
      if (!out) {
        out = planBar({ ...P, stepS }, bar, salt)
        if (cache.size > 64) cache.clear()
        cache.set(id, out)
      }
      return out
    }
    const slot = (info, P) => {
      const hits = plan(P, info.bar).slots[info.i]
      if (!hits.length) return silence
      return stack(...hits.map(({ e, late, repeats }) => {
        const v = { ...e, orbit: orbits[e.orbit] || orbit }
        const pat = repeats > 1
          ? fastcat(...Array.from({ length: repeats }, () => pure({ ...v, clip: 0.7 })))
          : pure(v)
        return late > 0.001 ? pat.compress(late, 1).fmap((x) => ({ ...x, clip: x.clip / (1 - late) })) : pat
      }))
    }
    const grid = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * N) }))
    })
    return grid.fmap((info) => (P) => slot(info, P)).appLeft(acc).squeezeJoin()
      .label(String(opts.label || 'insects.swarm'))
  }
  insects.defaults = DEFAULTS
  insects.params = INSECTS_PARAMS
  return insects
}
