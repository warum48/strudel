// ABYSS GATE - creatures behind an opened door, as one complex instrument for STRUDEX.
//
//   $: inferno({ label: 'inferno.gate', vol: slider(0.8, 0, 1.5, 0.01), ... })
//
// planBar(P, bar, salt) returns 32 slots of native Strudel events (no worklets,
// no samples, no pads). Everything is a seeded hash: same sliders = same hell.
// Families: two beasts (call and answer), flesh and bone, chains and hooks,
// the box mechanism, footsteps, air/fire/rumble, iron toll, and the OPENING.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const N = 32
const HEAD = 1.4

export const BEASTS = ['Flayer', 'Hound', 'Wheezer', 'Whisperer', 'Shrieker', 'Gurgler', 'Colossus', 'Many mouths']
export const FLESH = ['Auto', 'Tearing', 'Chewing', 'Bone crack', 'Drool', 'Crawling', 'Scratching', 'Sniffing']
export const SCENES = ['Auto', 'Cellar', 'The box', 'Arrival', 'Feeding', 'Torment', 'The hunt']

// [beasts, flesh, chains, box, steps, air]
const SCENE_MIX = [
  null,
  [0.35, 0.4, 0.5, 0.2, 0.3, 1.2],
  [0.15, 0.1, 0.3, 1.8, 0, 0.8],
  [1.1, 0.4, 1.4, 0.4, 1.4, 1],
  [0.9, 1.8, 0.3, 0, 0, 0.6],
  [1.4, 1, 1.6, 0.3, 0, 1],
  [1, 0.6, 0.5, 0, 1.8, 0.8],
]

const p = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
const unit = (key, def) => p(key, def, 0, 1, 0.01)
const level = (key, def) => p(key, def, 0, 1.6, 0.01)

export const INFERNO_PARAMS = labelParams([
  p('vol', 0.8, 0, 1.5, 0.01),
  // brain
  p('scene', 0, 0, SCENES.length - 1, 1, SCENES), p('seed', 66, 0, 99, 1), unit('dens', 0.5),
  unit('frenzy', 0.3), unit('loose', 0.4), p('size', 0, -18, 12, 1), unit('near', 0.6),
  // beasts
  p('beast_a', 0, 0, BEASTS.length - 1, 1, BEASTS), p('beast_b', 2, 0, BEASTS.length - 1, 1, BEASTS),
  unit('voice', 0.55), unit('answer', 0.55), p('length', 1, 0.4, 2.5, 0.05), unit('rasp', 0.6),
  unit('throat', 0.6), p('beast_cut', 4200, 50, 10000, 50), level('beast_vol', 0.8),
  // flesh and bone
  p('flesh', 0, 0, FLESH.length - 1, 1, FLESH), unit('gore', 0.45), p('flesh_cut', 3500, 50, 9000, 50), level('flesh_vol', 0.7),
  // chains and box
  unit('chains', 0.45), p('iron', 1800, 500, 5000, 50), level('chain_vol', 0.7),
  unit('box', 0.35), level('box_vol', 0.6),
  unit('steps', 0.35), level('steps_vol', 0.7),
  // the place
  unit('rumble', 0.5), p('rumble_cut', 220, 50, 900, 5), unit('wind', 0.4), unit('fire', 0.3),
  unit('toll', 0.3), level('place_vol', 0.7),
  // the opening
  unit('gate', 0.8), p('every', 16, 8, 32, 8), level('gate_vol', 0.8),
  // space
  unit('width', 0.75), unit('room', 0.55), p('room_size', 7, 1, 9, 0.1), unit('echo', 0.3),
])
export const DEFAULTS = Object.fromEntries(INFERNO_PARAMS.map((q) => [q.key, q.def]))

const idx = (v, list) => clamp(Math.round(v), 0, list.length - 1)

export function sceneAt(P, bar, salt = 0) {
  const s = idx(P.scene, SCENES)
  if (s) return s
  const block = Math.floor(bar / 8)
  if (((block % 8) + 8) % 8 === 0) return 1
  return 1 + Math.floor(hash5(P.seed, salt, 1, block, 0) * 6)
}

// Each beast is a list of layers. k: c = {rasp, throat, len (seconds), r, vow}
const BEAST = [
  // Flayer: wet dragging growl with a hiss on top
  (c) => [
    { s: 'sawtooth', note: 33, fm: 3 + 7 * c.rasp, fmh: 0.251, vib: 17 + c.r * 12, vibmod: 1.4, penv: -5, pattack: c.len * 0.8, vowel: c.vow, attack: 0.06, sustain: 0.85, g: 0.55 },
    { s: 'white', bandf: 2600, bandq: 3, attack: c.len * 0.5, sustain: 0.6, g: 0.3 * c.rasp },
  ],
  // Hound: short barking snarl
  (c) => [
    { s: 'square', note: 40, fm: 4 + 6 * c.rasp, fmh: 0.501, penv: 9, pattack: 0.05, pdecay: 0.12, psustain: 0, panchor: 0, vib: 31, vibmod: 1.1, vowel: c.vow, attack: 0.012, sustain: 0.7, g: 0.5, short: 0.45, rep: 2 },
  ],
  // Wheezer: broken breath in and out
  (c) => [
    { s: 'white', bandf: 700 + 500 * c.r, bandq: 5 + 6 * c.throat, attack: c.len * 0.7, sustain: 1, g: 0.75 },
    { s: 'sawtooth', note: 50, fm: 8 * c.rasp, fmh: 0.13, vib: 23, vibmod: 2, bandf: 900, bandq: 6, attack: c.len * 0.5, sustain: 0.7, g: 0.25 },
  ],
  // Whisperer: clipped consonants close to the ear
  (c) => [
    { s: 'white', vowel: c.vow, attack: 0.01, sustain: 0.5, g: 0.9, short: 0.3, rep: 4 },
    { s: 'white', hcutoff: 5000, attack: 0.02, sustain: 0.3, g: 0.12, short: 0.5 },
  ],
  // Shrieker: tearing scream that falls
  (c) => [
    { s: 'sawtooth', note: 74, fm: 2 + 8 * c.rasp, fmh: 1.414, penv: -14, pattack: c.len, panchor: 1, vib: 13 + c.r * 9, vibmod: 1.8, vowel: c.vow, attack: 0.03, sustain: 0.8, g: 0.32 },
    { s: 'square', note: 75.3, fm: 3, fmh: 2.73, penv: -17, pattack: c.len, panchor: 1, bandf: 2800, bandq: 3, attack: 0.05, sustain: 0.6, g: 0.16 },
  ],
  // Gurgler: throat full of liquid
  (c) => [
    { s: 'sine', note: 36, fm: 6 + 6 * c.rasp, fmh: 0.77, vib: 11 + c.r * 7, vibmod: 5, vowel: c.vow, attack: 0.03, sustain: 0.9, g: 0.7 },
    { s: 'pink', bandf: 420, bandq: 7, attack: 0.05, sustain: 0.7, g: 0.6 },
  ],
  // Colossus: something too big for the room
  (c) => [
    { s: 'sawtooth', note: 24, fm: 2 + 4 * c.rasp, fmh: 0.5, vib: 7, vibmod: 0.9, penv: 5, pattack: c.len * 0.5, cutoff: 900 + 1400 * c.throat, resonance: 8, attack: c.len * 0.4, sustain: 1, g: 0.6, long: 1.7 },
    { s: 'brown', attack: c.len * 0.5, sustain: 1, g: 0.45, long: 1.7 },
  ],
  // Many mouths: detuned throats at once, never a chord
  (c) => [0, 0.7, 1.35, 2.2].map((d, i) => ({ s: 'sawtooth', note: 45 + d, fm: 5 * c.rasp, fmh: 0.37 + i * 0.01, vib: 9 + i * 5 + c.r * 4, vibmod: 1.3, penv: i % 2 ? 4 : -4, pattack: c.len, vowel: VOWELS[(i + c.v) % 5], attack: 0.1 + i * 0.07, sustain: 0.8, g: 0.2, pan: 0.1 + i * 0.27 })),
]
const VOWELS = ['a', 'o', 'u', 'e', 'i']

export function planBar(P, bar, salt = 0) {
  const slots = Array.from({ length: N }, () => [])
  const stepS = P.stepS || 240 / 72 / N
  const scene = sceneAt(P, bar, salt)
  const mix = SCENE_MIX[scene]
  const r = (tag, i = 0) => hash5(P.seed * 31 + tag, salt, tag, bar, i)
  const amt = (base, m) => clamp(base * m * (0.35 + clamp(P.dens, 0, 1) * 1.2), 0, 1)
  const wide = (x) => clamp(0.5 + (x - 0.5) * P.width * 1.5, 0, 1)

  const every = Math.max(8, Math.round(P.every / 8) * 8)
  const phase = ((bar % every) + every) % every
  const cycle = Math.floor(bar / every)
  const opening = P.gate > 0 && phase >= every - 2 && hash5(P.seed, salt, 77, cycle, 0) < P.gate
  // before the roar everything else holds its breath
  const hush = opening && phase === every - 2 ? 0.45 : 1

  const ev = (at, e, len, repeats = 1, tight = false) => {
    let i = Math.round(at)
    if (!tight && r(90, i) < P.frenzy * 0.3) i += r(91, i) < 0.5 ? -1 : 1
    i = ((i % N) + N) % N
    const late = tight ? 0 : r(92, i) * P.loose * 0.7
    const o = { ...e }
    o.gain = (o.g ?? 0.3) * P.vol * HEAD * (tight ? 1 : hush)
    delete o.g
    o.attack = o.attack ?? 0.002
    o.decay = o.decay ?? Math.max(0.01, len * stepS)
    o.sustain = o.sustain ?? 0
    o.release = o.release ?? 0.03
    o.clip = len
    o.pan = wide(o.pan ?? 0.5)
    slots[i].push({ e: o, late: clamp(late, 0, 0.9), repeats })
  }
  const wet = (e, k = 1) => ({ ...e, room: P.room * k, roomsize: P.room_size, orbit: 'wet' })
  const echo = (e) => (P.echo > 0.01 ? { ...e, delay: P.echo, delaytime: stepS * 5, delayfeedback: 0.45, orbit: 'echo' } : e)
  const noise = (e) => ({ s: 'white', ...e })

  // ---------------- beasts: one calls, the other answers
  const roar = (bi, at, len, pan, gain, tag, tight = false) => {
    const L = Math.max(2, len * P.length)
    const c = { rasp: P.rasp, throat: P.throat, len: L * stepS, r: r(tag), v: Math.floor(r(tag + 1) * 5) }
    c.vow = VOWELS[c.v]
    // far beasts are darker and wetter, near ones dry and in the ear
    const air = 0.3 + 0.7 * P.near
    for (const layer of BEAST[bi](c)) {
      const { short = 1, long = 1, rep = 1, ...e } = layer
      const l = L * short * long
      const v = { ...e }
      if (v.note != null) v.note += P.size + (r(tag + 2) - 0.5) * 3
      v.pan = v.pan ?? pan
      v.g = v.g * 3.2 * gain * P.beast_vol * (0.45 + 0.55 * P.near)
      v.cutoff = Math.min(v.cutoff ?? 20000, Math.max(50, P.beast_cut * air))
      v.decay = 0.08
      v.release = 0.12
      ev(at, echo(wet(v, 1.3 - P.near * 0.7)), l, rep, tight)
    }
    return at + L
  }
  if (P.voice > 0 && r(10) < amt(P.voice, mix[0] * 1.3)) {
    const start = [0, 2, 6, 9][Math.floor(r(11) * 4)]
    const side = r(12) < 0.5 ? 0.2 : 0.8
    const end = roar(idx(P.beast_a, BEASTS), start, 9 + r(13) * 6, side, 1, 100)
    if (r(14) < P.answer) roar(idx(P.beast_b, BEASTS), Math.min(26, end + 2), 6 + r(15) * 5, 1 - side, 0.85, 200)
  }

  // ---------------- flesh and bone
  const meat = (at, len, f, g, pan, q = 6, reps = 1) => ev(at, wet(noise({ s: 'pink', bandf: Math.min(f, P.flesh_cut), bandq: q, g: g * 5 * P.flesh_vol, attack: 0.004, decay: len * stepS, pan }), 0.35), len, reps)
  const snap = (at, g, pan) => {
    ev(at, wet(noise({ hcutoff: 1500, cutoff: P.flesh_cut * 2, g: g * P.flesh_vol, decay: 0.016, pan }), 0.6), 1)
    ev(at, wet({ s: 'triangle', note: 55 + P.size * 0.5, penv: 24, pdecay: 0.012, psustain: 0, fm: 5, fmh: 2.37, g: g * 0.8 * P.flesh_vol, decay: 0.04, pan }, 0.6), 1)
  }
  const DO = {
    1: (a, pan) => { for (let j = 0; j < 7; j++) meat(a + j, 1.2, 500 + j * 340, 0.3 + j * 0.04, pan, 4, 3) },
    2: (a, pan) => { for (let j = 0; j < 6; j++) { meat(a + j * 2, 1.3, j % 2 ? 380 : 900, 0.5, pan, 8, 2); if (r(40, j) < 0.3) snap(a + j * 2 + 1, 0.35, pan) } },
    3: (a, pan) => { snap(a, 0.8, pan); snap(a + 1.4, 0.45, pan); if (r(41) < 0.6) snap(a + 6, 0.6, 1 - pan); meat(a + 2, 5, 450, 0.4, pan) },
    4: (a, pan) => { for (let j = 0; j < 5; j++) ev(a + j * 2 + r(42, j) * 2, wet({ s: 'sine', note: 60 + r(43, j) * 24, penv: 14, pattack: 0.03, panchor: 0, g: 0.28 * P.flesh_vol, decay: 0.035, pan }, 0.9), 1) },
    5: (a, pan) => { for (let j = 0; j < 14; j++) if (r(44, j) < 0.7) meat(a + j, 0.5, 1200 + r(45, j) * 2000, 0.3, clamp(pan + (j - 7) * 0.04, 0, 1), 9) },
    6: (a, pan) => { for (let k = 0; k < 2; k++) ev(a + k * 7, wet(noise({ bandf: 3400 - k * 700, bandq: 12, attack: 3 * stepS, sustain: 0.8, g: 0.55 * P.flesh_vol, pan }), 0.8), 5, 7) },
    7: (a, pan) => { for (let j = 0; j < 4; j++) meat(a + j * 2 + (j > 1 ? 2 : 0), 1.5, 1600 + j * 200, 0.3, pan, 3); meat(a + 12, 6, 700, 0.35, pan, 5) },
  }
  if (P.gore > 0) {
    for (let t = 0; t < 2; t++) {
      if (r(20, t) >= amt(P.gore, mix[1] * (t ? 0.6 : 1.1))) continue
      const kind = idx(P.flesh, FLESH) || 1 + Math.floor(r(21, t) * 7)
      DO[kind](t * 16 + [0, 3, 5][Math.floor(r(22, t) * 3)], 0.15 + r(23, t) * 0.7)
    }
  }

  // ---------------- chains: rattle, drag, hook yank
  const link = (at, g0, pan, k) => {
    const g = g0 * 2
    const f = P.iron * (0.7 + r(50, k) * 0.9)
    ev(at, wet({ s: 'square', note: 69 + 12 * Math.log2(f / 440), fm: 8, fmh: 1.417, hcutoff: 1200, g: g * 0.16 * P.chain_vol, decay: 0.035, pan }, 0.8), 1)
    ev(at, wet(noise({ bandf: f * 2.1, bandq: 9, g: g * 0.9 * P.chain_vol, decay: 0.02, pan }), 0.8), 1)
  }
  if (P.chains > 0 && r(51) < amt(P.chains, mix[2])) {
    const type = Math.floor(r(52) * 3)
    const a = [0, 4, 10][Math.floor(r(53) * 3)]
    const pan = 0.1 + r(54) * 0.8
    if (type === 0) for (let j = 0; j < 14; j++) { if (r(55, j) < 0.75) link(a + j + r(56, j) * 0.6, 0.5 + r(57, j) * 0.5, pan + (r(58, j) - 0.5) * 0.2, j) }
    else if (type === 1) for (let j = 0; j < 10; j++) link(a + j * 1.7, 0.35 + j * 0.06, clamp(pan + (pan < 0.5 ? j : -j) * 0.06, 0, 1), j + 30)
    else {
      ev(a, wet(noise({ bandf: 1400, bandq: 8, attack: 7 * stepS, sustain: 1, g: 0.55 * P.chain_vol, pan }), 0.6), 8)
      ev(a + 8, wet({ s: 'sine', note: 34, penv: 20, pdecay: 0.04, psustain: 0, g: 0.6 * P.chain_vol, decay: 0.2, pan }), 4)
      for (let j = 0; j < 5; j++) link(a + 8 + j * 0.7, 1 - j * 0.15, pan, j + 60)
    }
  }

  // ---------------- the box: ratchets, latches, a mechanism that thinks
  const tick = (at, f, g, pan) => ev(at, wet({ s: 'triangle', note: 69 + 12 * Math.log2(f / 440), fm: 3, fmh: 3.99, g: g * P.box_vol, decay: 0.018, pan }, 0.5), 0.6, 1, true)
  if (P.box > 0 && r(60) < amt(P.box, mix[3])) {
    const gear = 3 + Math.floor(r(61) * 3)
    for (let i = 0; i < N; i += gear) if (r(62, i) < 0.8) tick(i, 2100 + ((i / gear) % 4) * 330, 0.3, i % (gear * 2) ? 0.35 : 0.65)
    const latch = Math.floor(r(63) * 6) * 4 + 4
    tick(latch, 700, 0.6, 0.5); tick(latch + 1, 1050, 0.45, 0.5)
    ev(latch + 2, wet(noise({ bandf: 2000, bandq: 10, attack: 0.02, sustain: 0.8, g: 0.45 * P.box_vol }), 0.7), 5, 9)
  }

  // ---------------- footsteps coming closer over 4 bars
  const q = ((bar % 4) + 4) % 4
  if (P.steps > 0 && amt(P.steps, mix[4]) > 0.15) {
    const come = 0.3 + q * 0.23
    ;[0, 11, 16, 27].forEach((s, j) => {
      if (j % 2 && q < 2) return
      const pan = j % 2 ? 0.62 : 0.38
      ev(s, wet({ s: 'sine', note: 29 + P.size * 0.3, penv: 14, pdecay: 0.05, psustain: 0, g: 0.75 * come * P.steps_vol, decay: 0.22, pan }, 1.2 - come), 3)
      ev(s + 0.5, wet(noise({ s: 'brown', cutoff: 200 + 2200 * come, g: 0.6 * come * P.steps_vol, decay: 0.12, pan }), 1.2 - come), 2)
    })
  }

  // ---------------- the place: sub rumble (no pads), wind in pipes, fire
  if (P.rumble > 0.01) {
    ev(0, noise({ s: 'brown', cutoff: P.rumble_cut, resonance: 6, attack: 0.5, sustain: 1, release: 0.8, g: 0.55 * P.rumble * P.place_vol }), N, 1, true)
    ev(0, { s: 'sine', note: 26, vib: 0.3 + r(70) * 0.4, vibmod: 0.3, attack: 0.6, sustain: 1, release: 0.8, g: 0.22 * P.rumble * P.place_vol }, N, 1, true)
  }
  if (P.wind > 0.01 && r(71) < P.wind * mix[5]) {
    const at = r(72) < 0.5 ? 0 : 12
    ev(at, wet(noise({ bandf: 350 + r(73) * 900, bandq: 18, attack: 10 * stepS, sustain: 1, release: 8 * stepS, g: 0.7 * P.wind * P.place_vol, pan: r(74) })), 18)
  }
  if (P.fire > 0.01) for (let i = 0; i < N; i++) if (r(75, i) < P.fire * 0.35) ev(i, noise({ hcutoff: 2000 + r(76, i) * 5000, g: (0.05 + r(77, i) * 0.22) * P.place_vol, decay: 0.006, pan: r(78, i) }), 0.3)
  if (P.toll > 0 && q === 0 && r(79) < P.toll) {
    // an iron slab struck far away: inharmonic partials, no tuned bell
    ;[[31, 1.19, 0.5], [44.6, 2.27, 0.18], [52.3, 1.73, 0.1]].forEach(([note, fmh, g]) =>
      ev(0, echo(wet({ s: 'sine', note, fm: 3, fmh, attack: 0.004, decay: 2.2, sustain: 0, release: 0.5, g: g * P.place_vol }, 1.4)), N, 1, true))
  }

  // ---------------- THE OPENING: bar 1 the mechanism speeds up, bar 2 they come through
  if (opening) {
    if (phase === every - 2) {
      let at = 0
      let gap = 4
      let k = 0
      while (at < N) { tick(at, 900 + k * 130, 0.55, k % 2 ? 0.3 : 0.7); at += Math.round(gap); gap = Math.max(1, gap * 0.82); k++ }
      ev(16, wet(noise({ hcutoff: 800, attack: 15 * stepS, sustain: 1, g: 0.35 * P.gate_vol })), 15.5, 1, true)
    } else {
      ev(0, wet({ s: 'sine', note: 26, penv: 30, pdecay: 0.18, psustain: 0, g: 0.9 * P.gate_vol, decay: 1.4 }), 16, 1, true)
      roar(6, 0, 22 / P.length, 0.5, 0.75 * P.gate_vol, 300, true)
      roar(4, 3, 12 / P.length, 0.15, 0.6 * P.gate_vol, 310, true)
      roar(7, 6, 18 / P.length, 0.85, 0.7 * P.gate_vol, 320, true)
      for (let j = 0; j < 12; j++) link(j * 1.3, 1 - j * 0.05, (j % 5) / 4, j + 90)
    }
  }
  return { scene, slots, opening }
}

export function makeInferno({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const inferno = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 72)
    const stepS = 240 / bpm / N
    const salt = Number(opts.salt) || 0
    const orbit = Number(opts.orbit) || 11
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
      .label(String(opts.label || 'inferno.gate'))
  }
  inferno.defaults = DEFAULTS
  inferno.params = INFERNO_PARAMS
  return inferno
}
