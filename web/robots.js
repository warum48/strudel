// ROBOT WORKS - a whole machine hall as one complex instrument for STRUDEX.
//
//   $: robots({ label: 'robots.machine', vol: slider(0.8, 0, 1.5, 0.01), ... })
//
// planBar(P, bar, salt) returns 32 slots of native Strudel events (no worklets,
// no samples). Everything is a seeded hash: same sliders = same robots.
// Families: two droid voices (dialogue), gestures (servo + lock + exhale),
// hydraulics, walker gait, data chatter, motor hum, alarms.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const N = 32
const HEAD = 1.6

export const VOICES = ['Droid', 'Astro whistle', 'Giant vocoder', 'Insect', 'Radio op', 'Toy bot', 'Sentinel', 'Glass AI']
export const PHRASES = ['Auto', 'Statement', 'Question', 'Alarm', 'Stammer', 'Laugh', 'Sigh', 'Counting']
export const MOVES = ['Auto', 'Arm reach', 'Head turn', 'Gripper', 'Press', 'Turret', 'Transform', 'Stepper', 'Weld', 'Turbine', 'Piston pump']
export const GAITS = ['Biped', 'Quadruped', 'Spider', 'Tracked', 'Limping', 'Giant']
export const SCENES = ['Auto', 'Workshop', 'Dialogue', 'March', 'Malfunction', 'Alarm', 'Standby']
export const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

// [talk, moves, walk, data, hydro, alarm, hum]
const SCENE_MIX = [
  null,
  [0.35, 1.3, 0, 0.8, 1.2, 0, 1],
  [1.6, 0.4, 0, 0.5, 0.3, 0, 0.6],
  [0.5, 0.6, 1.4, 0.3, 0.8, 0, 1],
  [1, 1, 0.4, 1.4, 1, 0.4, 0.8],
  [1, 0.9, 1, 1, 0.6, 1.5, 1],
  [0.2, 0.3, 0, 0.4, 0.4, 0, 1.3],
]

const p = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
const unit = (key, def) => p(key, def, 0, 1, 0.01)
const level = (key, def) => p(key, def, 0, 1.6, 0.01)

export const ROBOTS_PARAMS = labelParams([
  p('vol', 0.8, 0, 1.5, 0.01),
  // brain
  p('scene', 0, 0, SCENES.length - 1, 1, SCENES), p('seed', 11, 0, 99, 1), unit('dens', 0.55),
  unit('chaos', 0.25), unit('loose', 0.15), unit('swing', 0), p('size', 0, -24, 24, 1),
  p('key', 11, 0, 11, 1, KEYS), unit('quant', 0.7),
  // voices
  p('voice_a', 0, 0, VOICES.length - 1, 1, VOICES), p('voice_b', 1, 0, VOICES.length - 1, 1, VOICES),
  p('phrase', 0, 0, PHRASES.length - 1, 1, PHRASES), unit('talk', 0.55), unit('dialog', 0.5),
  p('rate', 1, 0.5, 2, 0.05), unit('range', 0.5), p('glide', 6, 0, 24, 0.5), unit('stutter', 0.25),
  unit('vowel', 0.7), p('fm', 1, 0, 3, 0.05), p('voice_cut', 6500, 50, 12000, 50), level('voice_vol', 0.8),
  // gestures and servos
  p('move', 0, 0, MOVES.length - 1, 1, MOVES), unit('moves', 0.5), p('motor', 1, 0.25, 3, 0.05),
  p('travel', 14, 0, 36, 1), unit('whine', 0.35), p('servo_cut', 3200, 50, 9000, 50),
  p('servo_res', 9, 0, 20, 0.5), level('servo_vol', 0.7),
  // hydraulics
  unit('hydro', 0.45), unit('pressure', 0.5), p('hiss_tone', 3500, 300, 9000, 50),
  p('exhale', 1, 0.25, 3, 0.05), level('hydro_vol', 0.7),
  // walker
  p('gait', 0, 0, GAITS.length - 1, 1, GAITS), unit('walk', 0.4), unit('weight', 0.5),
  p('metal', 420, 100, 2000, 10), unit('ring', 0.35), level('walk_vol', 0.8),
  // data, hum, alarm
  unit('data', 0.4), p('data_pitch', 0, -24, 24, 1), level('data_vol', 0.6),
  unit('hum', 0.35), p('hum_cut', 380, 50, 2000, 10), level('hum_vol', 0.6),
  unit('alarm', 0.2), level('alarm_vol', 0.6),
  // space
  unit('width', 0.6), unit('room', 0.3), p('room_size', 4, 1, 9, 0.1), unit('echo', 0.2),
])
export const DEFAULTS = Object.fromEntries(ROBOTS_PARAMS.map((q) => [q.key, q.def]))

const idx = (v, list) => clamp(Math.round(v), 0, list.length - 1)

export function sceneAt(P, bar, salt = 0) {
  const s = idx(P.scene, SCENES)
  if (s) return s
  const block = Math.floor(bar / 8)
  if (((block % 8) + 8) % 8 === 0) return 1
  return 1 + Math.floor(hash5(P.seed, salt, 1, block, 0) * 6)
}

// syllable contours: scale steps relative to the phrase base, and a glide sign
const SHAPES = {
  1: { d: [2, 2, 3, 1, 0], g: [1, -1, 1, -1, -1], gap: 0 },
  2: { d: [0, 1, 1, 3, 6], g: [1, 1, -1, 1, 1], gap: 0 },
  3: { d: [7, 3, 7, 3, 7, 3], g: [1, -1, 1, -1, 1, -1], gap: 0 },
  4: { d: [1, 1, 1, 1, 4, 2], g: [1, 1, 1, 1, -1, -1], gap: 0 },
  5: { d: [6, 5, 4, 3, 2, 1], g: [-1, -1, -1, -1, -1, -1], gap: 1 },
  6: { d: [4, 2, 0], g: [-1, -1, -1], gap: 1 },
  7: { d: [0, 1, 2, 3, 4, 5], g: [0, 0, 0, 0, 0, 0], gap: 1 },
}
const PENTA = [0, 3, 5, 7, 10]
const step2semi = (d) => PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)

// voice builders: n = midi, sg = glide sign, c = context
const VOICE = [
  (n, sg, c) => ({ s: 'square', note: n, fm: 4 * c.P.fm, fmh: 1.41, penv: sg * c.P.glide, pattack: 0.07, vow: true, g: 0.3, d: 0.09 }),
  (n, sg, c) => ({ s: 'sine', note: n + 24, fm: 0.8 * c.P.fm, fmh: 2.01, penv: (sg || 1) * c.P.glide * 1.8, pattack: c.dur * 0.8, vib: 9 + c.r * 14, vibmod: 0.6, g: 0.34, d: 0.2 }),
  (n, sg, c) => ({ s: 'sawtooth', note: n - 24, fm: 0.6 * c.P.fm, fmh: 0.5, penv: sg * c.P.glide * 0.3, pattack: 0.12, vow: true, always: true, g: 0.55, d: 0.3 }),
  (n, sg, c) => ({ s: 'sawtooth', note: n + 17, fm: 7 * c.P.fm, fmh: 3.73, penv: sg * c.P.glide * 0.5, pattack: 0.02, hcutoff: 2200, g: 0.16, d: 0.035, mul: 3 }),
  (n, sg, c) => ({ s: 'square', note: n, fm: 1.5 * c.P.fm, fmh: 2.76, penv: sg * c.P.glide * 0.5, pattack: 0.03, bandf: 1300 + 900 * c.r, bandq: 3, g: 0.42, d: 0.11 }),
  (n, sg, c) => ({ s: 'triangle', note: n + 12, fm: 2.5 * c.P.fm, fmh: 3, penv: (sg || 1) * c.P.glide, pattack: 0.04, g: 0.42, d: 0.1 }),
  (n, sg, c) => ({ s: 'sawtooth', note: n - 17, fm: 5 * c.P.fm, fmh: 1.01, penv: -Math.abs(c.P.glide), pattack: 0.22, vow: true, g: 0.45, d: 0.28 }),
  (n, sg, c) => ({ s: 'sine', note: n + 12, fm: 2 * c.P.fm, fmh: 5.19, penv: sg * c.P.glide * 0.2, pattack: 0.1, g: 0.3, d: 0.35 }),
]
const VOWELS = ['a', 'e', 'i', 'o', 'u']

export function planBar(P, bar, salt = 0) {
  const slots = Array.from({ length: N }, () => [])
  const stepS = P.stepS || 240 / 136 / N
  const scene = sceneAt(P, bar, salt)
  const mix = SCENE_MIX[scene]
  const broken = scene === 4 ? Math.min(1, P.chaos + 0.4) : P.chaos
  const r = (tag, i = 0) => hash5(P.seed * 31 + tag, salt, tag, bar, i)
  const dens = clamp(P.dens, 0, 1)
  const amt = (base, m) => clamp(base * m * (0.35 + dens * 1.2), 0, 1)
  const wide = (x) => clamp(0.5 + (x - 0.5) * P.width * 1.7, 0, 1)

  // ev(step, event, lengthInSteps): timing feel is applied here for everyone
  const ev = (at, e, len, repeats = 1) => {
    let i = Math.round(at)
    if (r(90, i) < broken * 0.25) i += r(91, i) < 0.5 ? -1 : 1
    i = ((i % N) + N) % N
    const late = (i % 4 === 2 ? P.swing * 0.5 : 0) + r(92, i) * P.loose * 0.6
    const o = { ...e }
    const g = (o.g ?? 0.3) * P.vol * HEAD
    delete o.g
    o.gain = g
    o.attack = o.attack ?? 0.002
    o.decay = o.decay ?? Math.max(0.01, len * stepS)
    o.sustain = o.sustain ?? 0
    o.release = o.release ?? 0.015
    o.clip = len
    o.pan = wide(o.pan ?? 0.5)
    slots[i].push({ e: o, late: clamp(late, 0, 0.9), repeats })
  }
  const wet = (e, k = 1) => ({ ...e, room: P.room * k, roomsize: P.room_size, orbit: 'wet' })
  const echo = (e) => (P.echo > 0.01 ? { ...e, delay: P.echo, delaytime: stepS * 6, delayfeedback: 0.3, orbit: 'echo' } : e)
  const noise = (e) => ({ s: 'white', ...e })
  const click = (at, f, g, pan) => ev(at, noise({ bandf: f, bandq: 8, g: g * 2, decay: 0.012, pan }), 1)
  const clank = (at, f, g, pan) => {
    const note = 69 + 12 * Math.log2(f / 440) + P.size * 0.5
    ev(at, wet({ s: 'sine', note, fm: 6, fmh: 1.41, g: g * 0.5, decay: 0.05 + P.ring * 0.5, pan }), 2 + P.ring * 10)
    ev(at, noise({ bandf: f * 3.1, bandq: 5, g: g * 0.9, decay: 0.03, pan }), 1)
  }
  const exhale = (at, g, pan, len) => {
    const L = len * P.exhale
    ev(at, wet(noise({ g: g * P.hydro_vol * (0.35 + P.pressure * 0.45), hcutoff: P.hiss_tone * (0.6 + r(40, at) * 0.8), cutoff: 10000, attack: 0.008, decay: L * stepS, pan })), L)
  }

  // ---------------- voices: A speaks, B may answer
  const speak = (vi, start, room_, pan, tag) => {
    let kind = idx(P.phrase, PHRASES)
    if (!kind) kind = scene === 5 && r(tag + 1) < 0.6 ? 3 : 1 + Math.floor(r(tag + 2) * 7)
    const sh = SHAPES[kind]
    const stride = Math.max(1, Math.round((2 + sh.gap) / P.rate))
    const count = Math.min(sh.d.length + Math.floor(dens * 3), Math.floor(room_ / stride))
    const base = 59 + P.key - 11 + Math.floor(r(tag + 3) * 5)
    let at = start
    for (let k = 0; k < count; k++) {
      const j = k % sh.d.length
      const free = (r(tag + 4, k) - 0.5) * 14 * (1 - P.quant)
      const jump = r(tag + 5, k) < broken * 0.3 ? (r(tag + 6, k) < 0.5 ? -12 : 12) : 0
      const n = base + step2semi(Math.round(sh.d[j] * P.range * 2)) + free + jump + P.size
      const len = kind === 6 ? stride * 2 : stride
      const spec = VOICE[vi](n, sh.g[j], { P, r: r(tag + 7, k), dur: len * stepS })
      const { vow, always, g, d, mul = 1, ...e } = spec
      if (always || (vow && r(tag + 8, k) < P.vowel)) e.vowel = VOWELS[Math.floor(r(tag + 9, k) * 5)]
      const stut = r(tag + 10, k) < P.stutter * (kind === 4 ? 1 : 0.5) ? 2 + Math.floor(r(tag + 11, k) * 3) : 1
      const rep = stut * mul
      ev(at, echo(wet({ ...e, g: g * P.voice_vol, decay: Math.min(d, (len * stepS) / rep), sustain: e.vib ? 0.6 : 0.25, cutoff: P.voice_cut, hcutoff: e.hcutoff ?? 120, pan }, 0.6)), len * 0.85, rep)
      at += len
      if (at >= start + room_) break
    }
    return at
  }
  if (P.talk > 0 && r(10) < amt(P.talk, mix[0] * 1.3)) {
    const start = [0, 2, 4, 8][Math.floor(r(11) * 4)]
    const answer = r(12) < P.dialog
    const end = speak(idx(P.voice_a, VOICES), start, answer ? 14 : 22, 0.3, 100)
    if (answer) speak(idx(P.voice_b, VOICES), Math.max(18, end + 2), 12, 0.72, 200)
  }

  // ---------------- gestures: a movement = motor + mechanics + air
  const servo = (at, len, semis, note, pan, g = 1) => {
    const L = len / P.motor
    const T = L * stepS
    const base = { note: note + P.size, penv: semis, pattack: T * 0.4, pdecay: T * 0.2, psustain: 0.8, prelease: T * 0.3, panchor: 0, attack: 0.02, decay: 0.05, sustain: 1, release: T * 0.25 }
    ev(at, wet({ ...base, s: 'sawtooth', vib: 24 + P.motor * 14, vibmod: 0.35, cutoff: P.servo_cut, resonance: P.servo_res, hcutoff: 300, g: 0.24 * g * P.servo_vol, pan }, 0.4), L)
    if (P.whine > 0.01) ev(at, wet({ ...base, s: 'square', note: note + 31 + P.size, fm: 1.2, fmh: 7.01, hcutoff: 1800, cutoff: 7500, g: 0.09 * g * P.whine * P.servo_vol, pan: 1 - pan }), L)
  }
  const GESTURE = {
    1: (a, k, pan) => { servo(a, 7, P.travel, 40 + k, pan); click(a + 7 / P.motor, 2600, 0.3 * P.servo_vol, pan); exhale(a + 7 / P.motor + 1, 0.5, pan, 5) },
    2: (a, k, pan) => { servo(a, 3, P.travel * 0.5, 55 + k, pan); servo(a + 5, 2, -P.travel * 0.4, 62 + k, 1 - pan); click(a + 8, 3400, 0.25 * P.servo_vol, 0.5) },
    3: (a, k, pan) => { servo(a, 2, -P.travel * 0.6, 67 + k, pan, 0.8); clank(a + 3, P.metal * 2.3, 0.35 * P.servo_vol, pan); click(a + 4, 5200, 0.3 * P.servo_vol, pan) },
    4: (a, k) => { servo(a, 8, -P.travel, 45 + k, 0.5); ev(a + 8, { s: 'sine', note: 31 + P.size * 0.3, penv: 24, pdecay: 0.07, panchor: 0, g: 0.8 * P.hydro_vol, decay: 0.3 }, 5); clank(a + 8, P.metal * 0.6, 0.5 * P.hydro_vol, 0.5); exhale(a + 10, 0.9, 0.5, 10) },
    5: (a, k, pan) => { servo(a, 14, P.travel * 0.35, 33 + k, pan); for (let j = 0; j < 7; j++) click(a + j * 2 / P.motor, 1400 + j * 90, 0.18 * P.servo_vol, pan) },
    6: (a, k, pan) => { for (let j = 0; j < 5; j++) { const d = r(50, a + j) < 0.5 ? -1 : 1; servo(a + j * 4, 3, d * P.travel, 36 + ((k + j * 7) % 24), j % 2 ? pan : 1 - pan, 0.8); clank(a + j * 4 + 3, P.metal * (0.8 + j * 0.35), 0.25 * P.servo_vol, j % 2 ? 0.8 : 0.2) } exhale(a + 21, 0.8, 0.5, 8) },
    7: (a, k, pan) => { const cnt = 8 + Math.floor(r(51) * 8); for (let j = 0; j < cnt; j++) ev(a + j, { s: 'square', note: 50 + ((k + [0, 0, 3, 3, 7, 5][j % 6]) % 24) + P.size, fm: 2, fmh: 0.5, cutoff: P.servo_cut, resonance: P.servo_res, g: 0.2 * P.servo_vol, pan }, 0.7, r(52, j) < broken ? 3 : 1) },
    8: (a, k, pan) => { for (let j = 0; j < 10; j++) if (r(53, j) < 0.75) ev(a + j, noise({ hcutoff: 4000 + r(54, j) * 4000, g: 0.25 * P.servo_vol, decay: 0.02, pan: pan + (r(55, j) - 0.5) * 0.3 }), 1, 1 + Math.floor(r(56, j) * 4)); ev(a, { s: 'sawtooth', note: 35 + P.size, fm: 9, fmh: 2.01, cutoff: 2400, g: 0.14 * P.servo_vol, attack: 0.01, sustain: 0.8, pan }, 10) },
    9: (a, k, pan) => { servo(a, 20, P.travel * 1.6, 28 + k, pan, 0.9); ev(a, wet({ s: 'pink', attack: 12 * stepS, decay: 0.05, sustain: 1, release: 6 * stepS, hcutoff: 700, cutoff: P.servo_cut * 1.5, g: 0.4 * P.hydro_vol, pan }), 20) },
    10: (a, k, pan) => { for (let j = 0; j < 4; j++) { const s = a + j * 4 / P.motor; servo(s, 2, (j % 2 ? -1 : 1) * P.travel * 0.4, 38 + k, pan, 0.6); exhale(s + 2, 0.45, j % 2 ? 0.7 : 0.3, 1.6) } },
  }
  if (P.moves > 0) {
    const tries = dens > 0.65 ? 3 : 2
    for (let t = 0; t < tries; t++) {
      if (r(20, t) >= amt(P.moves, mix[1] * (t ? 0.7 : 1.3))) continue
      let kind = idx(P.move, MOVES)
      if (!kind) kind = 1 + Math.floor(r(21, t) * 10)
      const long = kind === 6 || kind === 9
      if (long && t) continue
      const at = long ? 0 : t * 11 + [0, 2, 4][Math.floor(r(22, t) * 3)]
      GESTURE[kind](at, Math.floor(r(23, t) * 8), 0.2 + r(24, t) * 0.6)
    }
  }

  // ---------------- loose hydraulics between gestures
  if (P.hydro > 0) {
    for (let i = 2; i < N; i += 4) {
      if (r(30, i) >= amt(P.hydro, mix[4]) * 0.3) continue
      const pan = 0.15 + r(31, i) * 0.7
      const type = Math.floor(r(32, i) * 3)
      if (type === 0) exhale(i, 0.7, pan, 6)
      else if (type === 1) { exhale(i, 0.6, pan, 1); exhale(i + 1.6, 0.45, pan, 1); click(i + 3, 1800, 0.3 * P.hydro_vol, pan) }
      else { ev(i, { s: 'sine', note: 40 + P.size * 0.4, penv: -12, pattack: 0.25, panchor: 0, fm: 1 + P.pressure * 3, fmh: 0.5, attack: 0.04, sustain: 0.7, g: 0.3 * P.hydro_vol, pan }, 5); exhale(i + 5, 0.55, pan, 3) }
    }
  }

  // ---------------- walker
  if (P.walk > 0 && mix[2] > 0 && amt(P.walk, mix[2]) > 0.12) {
    const gait = idx(P.gait, GAITS)
    const STEPS = [[0, 8, 16, 24], [0, 5, 8, 13, 16, 21, 24, 29], [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30], [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], [0, 10, 16, 26], [0, 16]][gait]
    STEPS.forEach((s, j) => {
      if (r(60, s) < broken * 0.2) return
      const pan = j % 2 ? 0.68 : 0.32
      const soft = gait === 2 || gait === 3
      const heavy = (gait === 5 ? 1.25 : soft ? 0.45 : 1) * (gait === 4 && j % 2 ? 0.55 : 1)
      if (!soft || s % 8 === 0) ev(s, { s: 'sine', note: 33 + P.size * 0.3 - (gait === 5 ? 5 : 0), penv: 18, pdecay: 0.05, panchor: 0, g: (0.3 + P.weight * 0.6) * heavy * P.walk_vol, decay: 0.12 + P.weight * 0.2, pan: 0.5 }, 3)
      clank(s, P.metal * (j % 2 ? 1.12 : 1) * (soft ? 2.4 : 1), 0.32 * heavy * P.walk_vol, pan)
      if (gait === 3) ev(s + 1, noise({ bandf: 700, bandq: 4, g: 0.25 * P.walk_vol, decay: 0.05, pan }), 1)
      else if (!soft && r(61, s) < P.pressure) exhale(s + 3, 0.25 * P.walk, pan, 2)
    })
  }

  // ---------------- data chatter: bursts, modem, relays
  if (P.data > 0) {
    for (let b = 0; b < N; b += 8) {
      if (r(70, b) >= amt(P.data, mix[3]) * 0.6) continue
      const type = Math.floor(r(71, b) * 3)
      const pan = r(72, b)
      for (let j = 0; j < 8; j++) {
        if (r(73, b + j) > 0.35 + P.data * 0.45) continue
        if (type === 0) ev(b + j, echo({ s: 'square', note: 83 + P.data_pitch + [0, 7, 3, 12, 5, 10][Math.floor(r(74, b + j) * 6)], hcutoff: 2500, g: 0.11 * P.data_vol, decay: 0.022, pan: r(75, b + j) }), 1, r(76, b + j) < broken ? 4 : 1)
        else if (type === 1) ev(b + j, { s: 'sine', note: (r(74, b + j) < 0.5 ? 86 : 93) + P.data_pitch, fm: 8, fmh: 1.5, g: 0.1 * P.data_vol, sustain: 1, release: 0.004, pan }, 0.9)
        else click(b + j, 2200 + r(74, b + j) * 5000, 0.3 * P.data_vol, pan)
      }
    }
  }

  // ---------------- motor hum (root + fifth) and alarms
  if (P.hum > 0.01) {
    const root = 23 + P.key + P.size * 0.25
    ;[[0, 0, 0.35], [7.04, 0.5, 0.65], [12.07, 1, 0.5]].forEach(([iv, side, k]) =>
      ev(0, { s: 'sawtooth', note: root + iv, fm: 0.4, fmh: 0.5, cutoff: P.hum_cut, resonance: 4, attack: 0.25, decay: 0.1, sustain: 1, release: 0.5, g: 0.16 * k * P.hum * mix[6] * P.hum_vol, pan: side }, N))
  }
  const q = ((bar % 4) + 4) % 4
  if (P.alarm > 0 && mix[5] + P.alarm > 0 && r(80) < P.alarm * (0.3 + mix[5] * 0.6) && (q === 3 || scene === 5)) {
    const type = Math.floor(r(81) * 3)
    const cnt = type === 2 ? 1 : 4
    for (let j = 0; j < cnt; j++) {
      if (type === 0) ev(16 + j * 4, wet({ s: 'square', note: 71 + P.key - 11 + (j % 2 ? 0 : 5), cutoff: 3000, g: 0.16 * P.alarm_vol, sustain: 1 }), 3)
      else if (type === 1) ev(j * 8, wet({ s: 'sawtooth', note: 62 + P.key - 11, penv: 7, pattack: 6 * stepS, panchor: 0, cutoff: 2600, resonance: 8, g: 0.14 * P.alarm_vol, sustain: 1, attack: 0.03 }), 7)
      else ev(16, wet({ s: 'sawtooth', note: 59 + P.size, penv: -30, pattack: 14 * stepS, panchor: 0, fm: 2, fmh: 0.5, cutoff: 2200, g: 0.22 * P.alarm_vol, sustain: 1 }), 15)
    }
  }
  return { scene, slots }
}

export function makeRobots({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const robots = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 136)
    const stepS = 240 / bpm / N
    const salt = Number(opts.salt) || 0
    const orbit = Number(opts.orbit) || 5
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
        // clip is relative to the hap, and every repeat is a shorter hap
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
      .label(String(opts.label || 'robots.machine'))
  }
  robots.defaults = DEFAULTS
  robots.params = ROBOTS_PARAMS
  return robots
}
