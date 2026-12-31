// ALIEN CONTACT - a visiting ship and its crew as one complex instrument for STRUDEX.
//
//   $: aliens({ label: 'aliens.contact', vol: slider(0.8, 0, 1.5, 0.01), ... })
//
// planBar(P, bar, salt) returns 32 slots of native Strudel events (no worklets,
// no samples). Everything is a seeded hash: same sliders = same visit.
// Families: two alien voices (dialogue), bodies (slime, tentacles, wings),
// ship (hover, beam, warp), space radio, and the rare CONTACT melody.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const N = 32
const HEAD = 3

export const VOICES = ['Grey', 'Insectoid', 'Leviathan', 'Jelly', 'Clicker', 'Hive choir', 'Reptile', 'Crystal']
export const BODIES = ['Auto', 'Slime', 'Tentacle', 'Wings', 'Breath', 'Hatching', 'Skitter', 'Sucker']
export const SCENES = ['Auto', 'Deep space', 'Arrival', 'First contact', 'Nest', 'Abduction', 'Invasion']
export const LEADS = ['Theremin', 'Glass', 'Far radio']
export const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

// [talk, bodies, ship, radio, beam]
const SCENE_MIX = [
  null,
  [0.25, 0.2, 0.7, 1.3, 0],
  [0.4, 0.3, 1.5, 0.8, 0.6],
  [1.6, 0.5, 0.6, 0.6, 0],
  [0.8, 1.6, 0.3, 0.3, 0],
  [0.4, 0.8, 1.2, 0.8, 1.8],
  [1.3, 1.2, 1.3, 1, 0.8],
]

const p = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
const unit = (key, def) => p(key, def, 0, 1, 0.01)
const level = (key, def) => p(key, def, 0, 1.6, 0.01)

export const ALIENS_PARAMS = labelParams([
  p('vol', 0.8, 0, 1.5, 0.01),
  // brain
  p('scene', 0, 0, SCENES.length - 1, 1, SCENES), p('seed', 51, 0, 99, 1), unit('dens', 0.55),
  unit('chaos', 0.25), unit('loose', 0.3), p('size', 0, -24, 24, 1), p('key', 4, 0, 11, 1, KEYS), unit('strange', 0.5),
  // voices
  p('voice_a', 0, 0, VOICES.length - 1, 1, VOICES), p('voice_b', 1, 0, VOICES.length - 1, 1, VOICES),
  unit('talk', 0.5), unit('dialog', 0.6), p('rate', 1, 0.5, 2, 0.05), p('glide', 8, 0, 24, 0.5),
  unit('stutter', 0.25), unit('vowel', 0.7), p('fm', 1, 0, 3, 0.05), p('voice_cut', 6000, 50, 12000, 50), level('voice_vol', 0.8),
  // bodies
  p('body', 0, 0, BODIES.length - 1, 1, BODIES), unit('life', 0.45), unit('wet', 0.5),
  p('body_cut', 3000, 50, 9000, 50), level('body_vol', 0.7),
  // ship
  unit('hover', 0.5), p('pulse', 6, 1, 24, 0.5), p('hover_cut', 600, 50, 3000, 10), level('hover_vol', 0.7),
  unit('beam', 0.35), unit('warp', 0.3), level('beam_vol', 0.6),
  // space radio
  unit('radio', 0.4), unit('pulsar', 0.3), p('radio_pitch', 0, -24, 24, 1), level('radio_vol', 0.6),
  // contact melody
  unit('contact', 0.8), p('every', 16, 8, 32, 8), p('lead', 0, 0, LEADS.length - 1, 1, LEADS),
  p('lead_oct', 0, -1, 1, 1), unit('vibrato', 0.5), level('contact_vol', 0.7),
  // space
  unit('width', 0.7), unit('room', 0.45), p('room_size', 6, 1, 9, 0.1), unit('echo', 0.35),
])
export const DEFAULTS = Object.fromEntries(ALIENS_PARAMS.map((q) => [q.key, q.def]))

const idx = (v, list) => clamp(Math.round(v), 0, list.length - 1)

export function sceneAt(P, bar, salt = 0) {
  const s = idx(P.scene, SCENES)
  if (s) return s
  const block = Math.floor(bar / 8)
  if (((block % 8) + 8) % 8 === 0) return 1
  return 1 + Math.floor(hash5(P.seed, salt, 1, block, 0) * 6)
}

// alien speech: semitone contours. strange=0 keeps them near a whole-tone grid,
// strange=1 bends every syllable off the grid.
const TALK = [
  [0, 6, 2, 8], [10, 8, 4, 2, 0], [0, 0, 13, 1], [4, 10, 4, 10, 16],
  [7, 1, 7, 1], [0, 2, 4, 6, 8, 10], [12, 6, 0], [2, 14, 3],
]

// Contact motifs, written for this instrument: [step in a 2-bar phrase, semitone, length in steps]
export const MOTIFS = [
  [[0, 12, 10], [12, 13, 4], [18, 8, 12], [34, 6, 8], [44, 1, 18]],
  [[0, 7, 6], [8, 15, 14], [26, 14, 6], [34, 9, 6], [42, 10, 20]],
  [[4, 19, 8], [14, 13, 8], [24, 12, 16], [44, 6, 4], [50, 7, 12]],
]

// voice builders: n = midi, sg = glide sign, c = context
const VOICE = [
  (n, sg, c) => ({ s: 'sine', note: n + 12, fm: 1.6 * c.P.fm, fmh: 1.5, penv: sg * c.P.glide, pattack: c.dur * 0.7, vib: 7 + c.r * 6, vibmod: 0.5, g: 0.34, d: 0.16 }),
  (n, sg, c) => ({ s: 'sawtooth', note: n + 19, fm: 6 * c.P.fm, fmh: 4.27, penv: sg * c.P.glide * 0.4, pattack: 0.015, hcutoff: 2000, g: 0.15, d: 0.03, mul: 4 }),
  (n, sg, c) => ({ s: 'sawtooth', note: n - 24, fm: 1.4 * c.P.fm, fmh: 0.25, penv: sg * c.P.glide * 0.6, pattack: c.dur, vow: true, always: true, g: 0.5, d: 0.5, long: 2 }),
  (n, sg, c) => ({ s: 'sine', note: n, fm: 3 * c.P.fm, fmh: 0.5, penv: -c.P.glide * 1.5, pattack: 0.09, vow: true, g: 0.45, d: 0.12 }),
  (n, sg, c) => ({ s: 'triangle', note: n + 24, fm: 9 * c.P.fm, fmh: 7.13, penv: -24, pattack: 0.008, g: 0.3, d: 0.018, mul: 3 }),
  (n, sg, c) => ({ s: 'sawtooth', note: n + (c.r < 0.5 ? 0 : 6), fm: 0.4 * c.P.fm, fmh: 2.01, vib: 4 + c.r * 3, vibmod: 0.9, vow: true, always: true, g: 0.28, d: 0.35, long: 2 }),
  (n, sg, c) => ({ s: 'square', note: n - 12, fm: 4 * c.P.fm, fmh: 1.07, penv: sg * c.P.glide * 0.4, pattack: 0.2, bandf: 700 + 900 * c.r, bandq: 4, g: 0.5, d: 0.2 }),
  (n, sg, c) => ({ s: 'sine', note: n + 24, fm: 2 * c.P.fm, fmh: 3.14, penv: sg * c.P.glide * 0.15, pattack: 0.1, g: 0.22, d: 0.45 }),
]
const VOWELS = ['a', 'e', 'i', 'o', 'u']

export function planBar(P, bar, salt = 0) {
  const slots = Array.from({ length: N }, () => [])
  const stepS = P.stepS || 240 / 100 / N
  const scene = sceneAt(P, bar, salt)
  const mix = SCENE_MIX[scene]
  const r = (tag, i = 0) => hash5(P.seed * 31 + tag, salt, tag, bar, i)
  const dens = clamp(P.dens, 0, 1)
  const amt = (base, m) => clamp(base * m * (0.35 + dens * 1.2), 0, 1)
  const wide = (x) => clamp(0.5 + (x - 0.5) * P.width * 1.7, 0, 1)

  const every = Math.max(8, Math.round(P.every / 8) * 8)
  const phase = ((bar % every) + every) % every
  const inContact = P.contact > 0 && phase >= every - 2
  // decided once per cycle so both bars of the phrase agree
  const cycle = Math.floor(bar / every)
  const contactOn = inContact && hash5(P.seed, salt, 77, cycle, 0) < P.contact

  const ev = (at, e, len, repeats = 1, tight = false) => {
    let i = Math.round(at)
    if (!tight && r(90, i) < P.chaos * 0.25) i += r(91, i) < 0.5 ? -1 : 1
    i = ((i % N) + N) % N
    const late = tight ? 0 : r(92, i) * P.loose * 0.6
    const o = { ...e }
    o.gain = (o.g ?? 0.3) * P.vol * HEAD * (contactOn && !tight ? 0.65 : 1)
    delete o.g
    o.attack = o.attack ?? 0.003
    o.decay = o.decay ?? Math.max(0.01, len * stepS)
    o.sustain = o.sustain ?? 0
    o.release = o.release ?? 0.02
    o.clip = len
    o.pan = wide(o.pan ?? 0.5)
    slots[i].push({ e: o, late: clamp(late, 0, 0.9), repeats })
  }
  const wet = (e, k = 1) => ({ ...e, room: P.room * k, roomsize: P.room_size, orbit: 'wet' })
  const echo = (e) => (P.echo > 0.01 ? { ...e, delay: P.echo, delaytime: stepS * 6, delayfeedback: 0.42, orbit: 'echo' } : e)
  const noise = (e) => ({ s: 'white', ...e })

  // ---------------- voices: A speaks, B may answer
  const speak = (vi, start, room_, pan, tag) => {
    const shape = TALK[Math.floor(r(tag) * TALK.length)]
    const stride = Math.max(1, Math.round(2.5 / P.rate))
    const count = Math.min(shape.length + Math.floor(dens * 2), Math.floor(room_ / stride))
    const base = 58 + P.key + Math.floor(r(tag + 1) * 4) * 2 - 6
    let at = start
    for (let k = 0; k < count; k++) {
      const off = (r(tag + 2, k) - 0.5) * 3 * P.strange
      const jump = r(tag + 3, k) < P.chaos * 0.3 ? (r(tag + 4, k) < 0.5 ? -12 : 12) : 0
      const n = base + shape[k % shape.length] + off + jump + P.size
      const sg = r(tag + 5, k) < 0.5 ? -1 : 1
      const spec = VOICE[vi](n, sg, { P, r: r(tag + 6, k), dur: stride * stepS })
      const { vow, always, g, d, mul = 1, long = 1, ...e } = spec
      if (always || (vow && r(tag + 7, k) < P.vowel)) e.vowel = VOWELS[Math.floor(r(tag + 8, k) * 5)]
      const stut = r(tag + 9, k) < P.stutter * 0.6 ? 2 + Math.floor(r(tag + 10, k) * 3) : 1
      const len = stride * long
      const rep = stut * mul
      ev(at, echo(wet({ ...e, g: g * P.voice_vol, decay: Math.min(d, (len * stepS) / rep), sustain: e.vib ? 0.6 : 0.25, cutoff: P.voice_cut, hcutoff: e.hcutoff ?? 110, pan }, 0.7)), len * 0.85, rep)
      at += len
      if (at >= start + room_) break
    }
    return at
  }
  if (P.talk > 0 && r(10) < amt(P.talk, mix[0] * 1.3)) {
    const start = [0, 3, 6, 10][Math.floor(r(11) * 4)]
    const answer = r(12) < P.dialog
    const end = speak(idx(P.voice_a, VOICES), start, answer ? 13 : 20, 0.25, 100)
    if (answer) speak(idx(P.voice_b, VOICES), Math.max(17, end + 2), 12, 0.76, 200)
  }

  // ---------------- bodies: something alive is in the room
  const bubble = (at, note, g, pan) => ev(at, wet({ s: 'sine', note: note + P.size * 0.5, penv: -14, pattack: 0.06, resonance: 6, cutoff: P.body_cut, g: g * P.body_vol, decay: 0.04 + P.wet * 0.08, pan }, 0.5), 1.5)
  const puff = (at, len, f, g, pan, attack = 0.01) => ev(at, wet(noise({ bandf: Math.min(f, P.body_cut), bandq: 1 + P.wet * 6, g: g * 1.6 * P.body_vol, attack, decay: len * stepS, pan }), 0.5), len)
  const BODY = {
    1: (a, pan) => { for (let j = 0; j < 9; j++) if (r(40, j) < 0.7) bubble(a + j, 48 + Math.floor(r(41, j) * 30), 0.35, pan + (r(42, j) - 0.5) * 0.4) },
    2: (a, pan) => { ev(a, wet({ s: 'sawtooth', note: 31 + P.size * 0.5, penv: 19, pattack: 8 * stepS, fm: 3, fmh: 0.5, vib: 5, vibmod: 2, vowel: 'o', g: 0.4 * P.body_vol, attack: 0.1, sustain: 0.8, pan }, 0.6), 11); for (let j = 0; j < 5; j++) puff(a + 2 + j * 2, 1, 600 + j * 260, 0.3, pan) },
    3: (a, pan) => { for (let j = 0; j < 8; j++) ev(a + j, noise({ bandf: 1800 + 900 * r(43, j), bandq: 3, g: 0.3 * P.body_vol, decay: 0.012, pan: j / 7 }), 1, 3) },
    4: (a, pan) => { puff(a, 12, 500, 0.3, pan, 8 * stepS); puff(a + 14, 10, 1300, 0.22, 1 - pan, 2 * stepS) },
    5: (a, pan) => { for (let j = 0; j < 6; j++) puff(a + j * 2 + (j > 3 ? -j + 3 : 0), 0.4, 2600 + j * 500, 0.35, pan); puff(a + 11, 7, 900, 0.5, pan); bubble(a + 12, 40, 0.6, pan) },
    6: (a, pan) => { for (let j = 0; j < 14; j++) if (r(44, j) < 0.65) ev(a + j, { s: 'triangle', note: 86 + Math.floor(r(45, j) * 16), fm: 7, fmh: 5.7, g: 0.2 * P.body_vol, decay: 0.01, pan: j % 2 ? pan : 1 - pan }, 0.5, 2) },
    7: (a, pan) => { puff(a, 6, 700, 0.45, pan, 5 * stepS); bubble(a + 6, 38, 0.7, pan); bubble(a + 7.5, 62, 0.35, pan) },
  }
  if (P.life > 0) {
    for (let t = 0; t < 2; t++) {
      if (r(20, t) >= amt(P.life, mix[1] * (t ? 0.6 : 1.1))) continue
      const kind = idx(P.body, BODIES) || 1 + Math.floor(r(21, t) * 7)
      BODY[kind](t * 16 + [0, 2, 4][Math.floor(r(22, t) * 3)], 0.2 + r(23, t) * 0.6)
    }
  }

  // ---------------- ship: beating hover drone, beam, warp
  const root = 28 + P.key
  if (P.hover > 0.01) {
    ;[[0, 0.15, 1], [6.98, 0.85, 0.45], [12.12, 0.5, 0.35]].forEach(([iv, pan, k]) =>
      ev(0, { s: 'sawtooth', note: root + iv + P.size * 0.25, fm: 0.6, fmh: 0.5, cutoff: P.hover_cut, resonance: 7, vib: P.pulse, vibmod: 0.18, attack: 0.3, decay: 0.1, sustain: 1, release: 0.6, g: 0.17 * k * P.hover * Math.min(1.3, mix[2]) * P.hover_vol, pan }, N, 1, true))
  }
  if (P.beam > 0 && mix[4] > 0 && r(30) < amt(P.beam, mix[4])) {
    for (let j = 0; j < 16; j++) ev(8 + j, wet({ s: 'sine', note: 60 + P.key + j * 1.5 + (j % 2 ? 7 : 0), fm: 1.2, fmh: 2, g: (0.05 + j * 0.008) * P.beam_vol, decay: 0.09, pan: 0.5 + Math.sin(j * 0.9) * 0.45 }), 1.4)
    ev(8, wet(noise({ hcutoff: 3000, attack: 14 * stepS, decay: 0.05, sustain: 1, release: 0.1, g: 0.12 * P.beam_vol })), 16)
  }
  if (P.warp > 0 && ((bar % 8) + 8) % 8 === 7 && r(31) < P.warp) {
    ev(16, wet({ s: 'sawtooth', note: 40 + P.key, penv: 36, pattack: 15 * stepS, fm: 2, fmh: 1.01, cutoff: 3500, resonance: 9, attack: 10 * stepS, sustain: 1, g: 0.18 * P.beam_vol }), 15.5)
    ev(0, { s: 'sine', note: 33 + P.size * 0.2, penv: 30, pdecay: 0.25, psustain: 0, g: 0.7 * P.beam_vol, decay: 0.6 }, 8)
  }

  // ---------------- space radio: static, telemetry, pulsar
  if (P.radio > 0) {
    for (let b = 0; b < N; b += 8) {
      if (r(70, b) >= amt(P.radio, mix[3]) * 0.55) continue
      const type = Math.floor(r(71, b) * 3)
      const pan = r(72, b)
      if (type === 0) ev(b, wet(noise({ bandf: 900 + r(73, b) * 3000, bandq: 9, attack: 2 * stepS, sustain: 0.7, g: 0.35 * P.radio_vol, pan })), 6)
      else for (let j = 0; j < 8; j++) if (r(74, b + j) < 0.3 + P.radio * 0.45) ev(b + j, echo({ s: 'sine', note: (type === 1 ? 91 : 79 + Math.floor(r(75, b + j) * 6) * 2) + P.radio_pitch, fm: type === 1 ? 0 : 4, fmh: 2.4, g: 0.08 * P.radio_vol, sustain: 1, release: 0.005, pan }), type === 1 && r(76, b + j) < 0.4 ? 1.8 : 0.6)
    }
  }
  if (P.pulsar > 0) {
    const gap = Math.max(3, Math.round(12 - P.pulsar * 8))
    for (let i = ((-bar * N) % gap + gap) % gap; i < N; i += gap)
      ev(i, echo({ s: 'sine', note: 36 + P.key, penv: 20, pdecay: 0.02, psustain: 0, g: 0.3 * P.pulsar * P.radio_vol, decay: 0.07, pan: 0.5 }), 1, 1, true)
  }

  // ---------------- CONTACT: a rare two-bar call with theremin-like slides
  if (contactOn) {
    const motif = MOTIFS[Math.floor(hash5(P.seed, salt, 78, cycle, 0) * MOTIFS.length)]
    const half = phase === every - 2 ? 0 : N
    const lead = idx(P.lead, LEADS)
    motif.forEach(([at, semi, len], k) => {
      if (at < half || at >= half + N) return
      const note = 64 + P.key - 4 + semi + 12 * Math.round(P.lead_oct)
      const prev = k ? motif[k - 1][1] : semi - 5
      const slide = semi - prev
      const common = { note, penv: slide, pattack: 0.16, psustain: 1, panchor: 1, vib: 5.4, vibmod: 0.55 * P.vibrato, attack: 0.09, decay: 0.2, sustain: 0.8, release: 0.45, pan: 0.5 }
      const tone = [
        { s: 'sine', fm: 0.35, fmh: 1, g: 0.42 },
        { s: 'triangle', fm: 1.1, fmh: 3.01, g: 0.34, attack: 0.02 },
        { s: 'square', bandf: 1500, bandq: 2.5, g: 0.5 },
      ][lead]
      const e = { ...common, ...tone }
      ev(at - half, echo(wet({ ...e, g: e.g * P.contact_vol }, 1)), len, 1, true)
    })
  }
  return { scene, slots, contact: contactOn }
}

export function makeAliens({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const aliens = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 100)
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
        let pat = pure(v)
        if (repeats > 1) pat = fastcat(...Array.from({ length: repeats }, () => pure({ ...v, clip: Math.max(0.8, v.clip) })))
        return late > 0.001 ? pat.compress(late, 1).fmap((x) => ({ ...x, clip: x.clip / (1 - late) })) : pat
      }))
    }
    const grid = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * N) }))
    })
    return grid.fmap((info) => (P) => slot(info, P)).appLeft(acc).squeezeJoin()
      .label(String(opts.label || 'aliens.contact'))
  }
  aliens.defaults = DEFAULTS
  aliens.params = ALIENS_PARAMS
  return aliens
}
