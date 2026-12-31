// DUB MACHINE — roots / dub techno / UK steppers, one desk. Pattern helper: dub({...})
// Tempo = track tempo x `mult` (typed option, not a slider). One inner cycle = one bar.
// Every `length` bars a new "riddim" is drawn from the seed: drums, bass, chords, kit, voices.
import { labelParams } from './param-labels.js';

import { readActiveHarmony, stepsForMode } from './harmony-bus.js'

const N = 16
export const STYLES = ['roots (70)', 'techno (122)', 'steppers (140)']
export const SCENES = ['Auto', 'Full', 'Version (no chords)', 'Drum and bass', 'Breakdown']
export const KITS = ['Auto', '808', '909', '707', 'Linn', 'CR-78', 'DMX']
const BANKS = ['RolandTR808', 'RolandTR909', 'RolandTR707', 'LinnDrum', 'RolandCompurhythm78', 'OberheimDMX']
export const BASSES = ['Auto', 'Pure sub', 'Round triangle', 'Square sub', 'Filtered saw', 'FM growl', 'Organ bass']
export const SKANKS = ['Auto', 'Saw chop', 'Square chop', 'Organ', 'FM keys', 'Thin pulse', 'Noise chiff']
export const HOOKS = ['Auto', 'Blip', 'Hollow reed', 'FM drop', 'Echo ping', 'Soft saw']
export const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const p = (key, def, min = 0, max = 1, step = 0.01, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
const sel = (key, list, def = 0) => p(key, def, 0, list.length - 1, 1, list)
const vol = (key, def) => p(key, def, 0, 1.6, 0.01)

export const DUB_PARAMS = labelParams([
  vol('vol', 0.8),
  sel('style', STYLES), sel('scene', SCENES), p('seed', 7, 0, 999, 1), p('length', 16, 4, 64, 4),
  p('mutate', 0.35), p('busy', 0.5), p('swing', 0.35), sel('key', KEYS, 9),
  p('operator', 0.6), p('throws', 0.5), p('echo', 0.45), p('feedback', 0.55, 0, 0.92), p('echo_steps', 3, 1, 8, 1),
  p('space', 0.3), p('bigknob', 50, 50, 4000, 10), p('dark', 0.3),
  sel('kit', KITS), vol('kick', 0.9), vol('snare', 0.6), vol('hats', 0.35), vol('perc', 0.3),
  sel('bass_voice', BASSES), vol('bass', 0.8), p('bass_cut', 500, 50, 3000, 10),
  sel('skank_voice', SKANKS), vol('skank', 0.45), p('skank_cut', 2400, 50, 8000, 50), vol('organ', 0.25),
  sel('hook_voice', HOOKS), vol('hook', 0.25), vol('siren', 0.2), vol('fx', 0.25), vol('tape', 0.12),
])
export const DEFAULTS = Object.fromEntries(DUB_PARAMS.map((q) => [q.key, q.def]))

// x = hit, . = rest, 16 steps per bar
const KICK = [
  ['........x.......', 'x.......x.......', '........x.....x.', '....x.......x...', '........x..x....', 'x.......x.x.....'],
  ['x...x...x...x...', 'x...x...x...x.x.', 'x...x...x..xx...', 'x.......x...x...', 'x...x.....x.x...', 'x..x....x...x...'],
  ['x...x...x...x...', 'x...x...x...x..x', 'x...x.x.x...x...', 'x..x..x.x...x...', 'x...x...x.x.x...', 'x...x..xx...x...'],
]
const SNARE = [
  ['........x.......', '....x.......x...', '........x......x', '........x..x....', '....x...x...x...', '........x.....x.', '...x....x.......', '........x.x.....'],
  ['....x.......x...', '..........x.....', '....x..........x', '.......x........', '....x.....x.....', '............x...', '......x.......x.', '................'],
  ['........x.......', '....x.......x...', '....x.......x..x', '........x.....xx', '....x.....x.x...', '........x..x....', '...x........x...', '....x..x....x...'],
]
const HATS = [
  '..x...x...x...x.', 'x.x.x.x.x.x.x.x.', 'x.xxx.x.x.xxx.x.', '..xx..xx..xx..xx', 'x..xx..xx..xx..x',
  '.x.x.x.x.x.x.x.x', 'x.xxx.xxx.xxx.xx', '..x...x...x..xx.', 'xxxxxxxxxxxxxxxx', '....x..x....x.x.',
]
const SKANK = [
  ['....x.......x...', '....x.......x.x.', '....xx......xx..', '....x......xx...'],
  ['......x.........', '...x......x.....', '..x.....x.......', '......x.....x...', '.x..............', '...x..x.........'],
  ['..x...x...x...x.', '....x.......x...', '..x...x...x...xx', '..xx..x...xx..x.'],
]
const RIFF = [
  ['0.....0.3...7...', '0..0..3.....5.3.', '....0.0.7...5...', '0...3.5.....3.0.', '0.0.....7.5.3...', '..0...0...3.5...', '0......0..s.0...'],
  ['0...............', '....0.....0.....', '..0.....0.....s.', '0..0..0.........', '.0......3.......', '..0...0...0...3.'],
  ['00.03.0.55.57.3.', '0.0.0.0.3.3.5.7.', '0..00..03..35..3', '0.700.700.530...', '000.000.333.555.', '0.0..0.7..5.3.s.'],
]
// degrees of the minor scale; no major dominant anywhere
const PROG = [[0, 0, 0, 0], [0, 0, 3, 0], [0, 6, 0, 6], [0, 3, 6, 0], [0, 0, 5, 6], [0, 5, 3, 3], [0, 6, 5, 6], [0, 2, 3, 0]]
const MINOR = [0, 2, 3, 5, 7, 8, 10]
// sounds a drum bank does not have -> nearest one it has
const SUB = {
  RolandTR909: { cb: 'rim' }, OberheimDMX: { cb: 'rim' },
  RolandCompurhythm78: { rim: 'cb', cp: 'sd', lt: 'cb', mt: 'cb', ht: 'cb' },
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const mod = (a, n) => ((a % n) + n) % n
const hash = (...v) => {
  let h = 2166136261
  for (const x of v) { h = Math.imul(h ^ (x | 0), 16777619); h ^= h >>> 13 }
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function planBar(P, bar, harmony = null, salt = 0, stepS = 240 / 70 / N) {
  const len = Math.max(4, Math.round(P.length))
  const chap = Math.floor(bar / len)
  const pos = mod(bar, len)
  const st = clamp(Math.round(P.style), 0, 2)
  const seed = Math.round(P.seed) + salt * 1009
  const R = (tag, a = 0, b = 0) => hash(seed, tag, chap, a, b)
  const pick = (list, tag, a = 0) => list[Math.floor(R(tag, a) * list.length)]
  const auto = (v, n, tag) => (Math.round(v) > 0 ? Math.round(v) - 1 : Math.floor(R(tag) * n))
  const mut = (tag, i) => hash(seed, tag, bar, i, 7)
  const phrase = Math.floor(pos / 4)
  const fill = mod(bar, 4) === 3
  const slots = Array.from({ length: N }, () => [])
  const put = (i, { lpf, hpf, lpq, ...e }) => {
    // raw event values: superdough reads cutoff / hcutoff / resonance, not the method aliases
    if (lpf != null) e.cutoff = lpf
    if (hpf != null) e.hcutoff = hpf
    if (lpq != null) e.resonance = lpq
    if (e.bank) e.s = SUB[e.bank]?.[e.s] || e.s; e.gain *= P.vol * 0.75; if (e.gain > 0.001) slots[mod(i, N)].push(e) }

  // which part of the version: intro drop-in, then the operator picks per 4 bars
  let scene = Math.round(P.scene)
  if (scene === 0) {
    const x = hash(seed, 51, chap, phrase, 0)
    scene = x < P.operator * 0.2 ? 2 : x < P.operator * 0.32 ? 3 : x < P.operator * 0.4 ? 4 : 1
  }
  const intro = P.scene === 0 && pos < 2
  const cut = (tag) => mut(tag, 0) < P.operator * 0.1 // one-bar mute
  const on = {
    kick: scene !== 4 && !(intro && pos === 0) && !cut(61),
    snare: !intro || pos === 1,
    bass: scene !== 4 && !(intro && pos === 0) && !cut(62),
    chords: scene <= 1 && !cut(63),
  }

  const echoT = stepS * Math.round(P.echo_steps)
  const wet = (e, amount, orbit) => ({ ...e, orbit, delay: clamp(amount, 0, 1), delaytime: echoT, delayfeedback: P.feedback, room: P.space, roomsize: 3 })
  const thrown = (tag, i) => (mut(tag, i) < P.throws * 0.3 ? 0.85 : P.echo * 0.25)
  const swing = (i) => (st === 0 && i % 4 === 2 ? P.swing * 0.6 : i % 2 ? P.swing * 0.3 : 0)

  // ── drums ──
  const fixed = (tag) => hash(seed, tag, 0, 0, 0) // by seed only, same in every riddim
  const bank = BANKS[Math.round(P.kit) > 0 ? Math.round(P.kit) - 1 : Math.floor(fixed(2) * BANKS.length)]
  const kickA = pick(KICK[st], 3), kickB = pick(KICK[st], 4)
  const snA = pick(SNARE[st], 5), snB = pick(SNARE[st], 6)
  const hh = pick(HATS, 7)
  const kick = fill && R(8) < 0.6 ? kickB : kickA
  const snare = fill ? snB : snA
  const snSound = ['rim', 'sd', 'rim', 'cp'][Math.floor(fixed(9) * 4)]
  const percSound = ['cb', 'lt', 'mt', 'ht', 'rim'][Math.floor(fixed(10) * 5)]
  const euK = 2 + Math.floor(R(11) * 4), rot = Math.floor(R(12) * N)
  for (let i = 0; i < N; i++) {
    const late = swing(i)
    if (on.kick && kick[i] === 'x') put(i, { s: 'bd', bank, gain: P.kick * 0.9, lpf: 3200 - P.dark * 2400, orbit: 'dry' })
    const ghost = fill && i > 11 && mut(13, i) < P.busy * P.mutate * 0.5
    if (on.snare && (snare[i] === 'x' || ghost)) {
      put(i, wet({ s: snSound, bank, gain: P.snare * (ghost ? 0.4 : 0.8), hpf: P.bigknob, late }, thrown(14, i), 'snare'))
    }
    let hat = hh[i] === 'x'
    if (mut(15, i) < P.mutate * 0.12) hat = !hat
    if (hat && scene !== 4 && mut(16, i) < 0.35 + P.busy) {
      const open = i % 4 === 2 && mut(17, i) < P.busy * 0.25
      put(i, { s: open ? 'oh' : 'hh', bank, gain: P.hats * (i % 4 === 2 ? 0.8 : 0.5) * (0.8 + mut(18, i) * 0.3), hpf: 5000, lpf: 14000 - P.dark * 8000, late, clip: open ? 0.6 : 1, orbit: 'dry' })
    }
    if (mod(i * euK + rot, N) < euK && mut(19, i) < P.busy * 0.8) {
      put(i, wet({ s: percSound, bank, gain: P.perc * 0.6, speed: 0.8 + Math.floor(mut(20, i) * 3) * 0.15, pan: 0.2 + mut(21, i) * 0.6, late }, thrown(22, i), 'snare'))
    }
  }

  // ── harmony ──
  const root = harmony ? harmony.root : mod(Math.round(P.key), 12)
  const scale = harmony?.scale?.length >= 5 ? harmony.scale : MINOR
  const prog = pick(PROG, 23)
  const deg = harmony ? 0 : prog[Math.floor(bar / 2) % 4]
  const tone = (d) => scale[mod(d, scale.length)] + 12 * Math.floor(d / scale.length)

  const at = (pc) => 57 + mod(pc - 9, 12)
  const pcs = harmony?.pcs
  const chord = pcs ? pcs.slice(0, 4).map(at) : [0, 2, 4].map((k) => at(root + tone(deg + k)))
  if (!pcs && R(29) < 0.3) chord.push(at(root + tone(deg + 6)))
  // riff symbols are scale degrees, so thirds and fifths follow major / minor
  const offs = pcs ? pcs.map((x) => mod(x - root, 12)) : []
  const step = (c) => {
    const own = c === '3' ? offs.find((x) => x === 3 || x === 4) : c === '7' ? offs.find((x) => x >= 6 && x <= 8) : undefined
    return own ?? tone(deg + { 0: 0, 3: 2, 5: 3, 7: 4, s: -1 }[c]) - tone(deg)
  }

  // ── bass: two riffs per riddim (call / answer), mutated notes ──
  const riffA = pick(RIFF[st], 24), riffB = pick(RIFF[st], 25)
  const riff = mod(bar, 4) >= 2 ? riffB : riffA
  const bv = auto(P.bass_voice, 6, 26)
  const BV = [
    { s: 'sine' }, { s: 'triangle' }, { s: 'square', lpfMul: 0.6, g: 0.6 }, { s: 'sawtooth', lpq: 6, g: 0.6 },
    { s: 'sine', fmi: 1.6, fmh: 1 }, { s: 'sine', fmi: 0.9, fmh: 2, g: 0.85 },
  ][bv]
  if (on.bass) {
    for (let i = 0; i < N; i++) {
      let c = riff[i]
      if (c !== '.' && mut(27, i) < P.mutate * 0.15) c = pick(['0', '3', '5', '7', 's', '.'], 28, i)
      if (c === '.') continue
      let dur = 1
      while (i + dur < N && riff[i + dur] === '.' && dur < (st === 2 ? 2 : 4)) dur++
      const semi = step(c)
      const base = 33 + mod(root + tone(deg) - 9, 12)
      const { lpfMul = 1, g = 1, ...voice } = BV
      put(i, { ...voice, note: base + semi, gain: P.bass * 0.75 * g, attack: 0.008, decay: 0.3, sustain: 0.8, release: 0.06, clip: dur * 0.9, lpf: P.bass_cut * lpfMul, orbit: 'dry' })
    }
  }

  // ── skank, organ bubble ──
  const sk = pick(SKANK[st], 30)
  const SV = [
    { s: 'sawtooth', lpq: 3 }, { s: 'square', g: 0.7 }, { s: 'triangle', fmi: 0.7, fmh: 2, g: 1.3 },
    { s: 'sine', fmi: 2.2, fmh: 3, g: 1.1 }, { s: 'pulse', pw: 0.18, g: 0.8 }, { s: 'sawtooth', hpfAdd: 700, noise: 0.25, g: 0.9 },
  ][auto(P.skank_voice, 6, 31)]
  const { g: sg = 1, hpfAdd = 0, ...skVoice } = SV
  for (let i = 0; i < N; i++) {
    if (on.chords && sk[i] === 'x') {
      const amt = st === 1 ? P.echo : thrown(32, i)
      for (const note of chord) {
        put(i, wet({ ...skVoice, note, gain: (P.skank * 0.3 * sg), attack: 0.004, decay: st === 1 ? 0.18 : 0.09, sustain: 0, release: 0.05, lpf: P.skank_cut * (1 - P.dark * 0.6), hpf: P.bigknob + hpfAdd }, amt, 'chord'))
      }
    }
    if (on.chords && st !== 1 && R(33) < 0.75 && (i % 4 === 1 || i % 4 === 2) && mut(34, i) < 0.4 + P.busy) {
      put(i, { s: 'square', note: chord[i % 4 === 1 ? 0 : 1] + (R(35) < 0.4 ? 12 : 0), gain: P.organ * 0.22, decay: 0.07, sustain: 0, lpf: 900 + R(36) * 900, hpf: P.bigknob, orbit: 'dry', late: swing(i) })
    }
  }

  // ── hook: a short sparse figure that comes and goes ──
  const HV = [
    { s: 'square', lpf: 1800 }, { s: 'triangle', fmi: 1.1, fmh: 3 }, { s: 'sine', fmi: 3, fmh: 1.5 },
    { s: 'sine' }, { s: 'sawtooth', lpf: 1200, attack: 0.03 },
  ][auto(P.hook_voice, 5, 37)]
  if (scene !== 3 && hash(seed, 38, chap, phrase, 1) < 0.25 + P.busy * 0.4 && mod(bar, 2) === 0) {
    const n = 1 + Math.floor(R(39, phrase) * 3)
    let i = Math.floor(R(40, phrase) * 8)
    for (let k = 0; k < n; k++) {
      put(i, wet({ attack: 0.005, ...HV, note: 12 + chord[Math.floor(R(41 + k, phrase) * chord.length)], gain: P.hook * 0.3, decay: 0.16, sustain: 0, release: 0.08, hpf: 300 }, 0.3 + P.echo * 0.5, 'chord'))
      i += 2 + Math.floor(R(45 + k, phrase) * 3)
    }
  }

  // ── desk FX: siren, falling zap, noise wash, tape ──
  const sirenHere = mod(bar, 8) === 7 && hash(seed, 46, bar, 0, 0) < P.operator * 0.6
  if (sirenHere) {
    const kind = Math.floor(mut(47, 0) * 3)
    for (let i = 0; i < 12; i++) {
      const bend = kind === 0 ? (i % 4) * 3 : kind === 1 ? 12 - i : (i % 2) * 7
      put(i, wet({ s: 'square', note: 69 + bend, gain: P.siren * 0.22, lpf: 2600, attack: 0.01, sustain: 1, release: 0.02, clip: 1 }, 0.55, 'fx'))
    }
  }
  if (mut(48, 0) < P.throws * 0.25) {
    const i = Math.floor(mut(49, 0) * N)
    put(i, wet({ s: 'sine', note: 84 - Math.floor(mut(50, 0) * 24), penv: 24, pdecay: 0.12, gain: P.fx * 0.35, decay: 0.2, sustain: 0 }, 0.8, 'fx'))
  }
  if (fill && mut(52, 0) < P.operator * 0.5) {
    put(12, wet({ s: 'white', gain: P.fx * 0.18, attack: stepS * 3, decay: 0.1, sustain: 0, hpf: 1500, lpf: 6000, clip: 4 }, 0.4, 'fx'))
  }
  put(0, { s: 'pink', gain: P.tape * 0.1, hpf: 1200, lpf: 7000 - P.dark * 3000, attack: 0.02, sustain: 1, release: 0.02, clip: 16, orbit: 'dry' })

  return { slots, chap, scene }
}

export function makeDub({ core, mini }) {
  const { pure, stack, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  const dub = (opts = {}) => {
    const mult = Number(opts.mult) > 0 ? Number(opts.mult) : 1
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = (Number(opts.bpm) || (cps > 0 ? cps * 240 : 70)) * mult
    const stepS = 240 / bpm / N
    const salt = Number(opts.salt) || 0
    const orbit = Number(opts.orbit) || 12
    const orbits = { dry: orbit, snare: orbit + 1, chord: orbit + 2, fx: orbit + 3 }
    const keys = Object.keys(DEFAULTS)
    let acc = signal(() => ({}))
    for (const k of keys) {
      const raw = asPat(opts, k, DEFAULTS[k])
      // .slow(mult) cancels the outer .fast(mult): knobs and automation stay in track time
      acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(mult === 1 ? raw : raw.slow(mult))
    }
    const cache = new Map()
    const plan = (P, bar, i) => {
      const h = readActiveHarmony((bar + i / N) / mult + 1e-9) // harmony lives in track time
      const harmony = h?.key ? (() => {
        const root = mod(h.chord ? h.chord.root : h.key.root, 12)
        const steps = h.scale?.steps || stepsForMode(h.key.mode)
        const scale = [...new Set([0, ...steps.map((x) => mod(x + h.key.root - root, 12))])].sort((x, y) => x - y)
        return { root, scale, pcs: h.chord?.pcs?.length ? h.chord.pcs.map((x) => mod(x, 12)) : null }
      })() : null
      const id = bar + ':' + (harmony ? harmony.root + '/' + harmony.scale + '/' + harmony.pcs : '-') + ':' + keys.map((k) => P[k]).join(',')
      let out = cache.get(id)
      if (!out) {
        out = planBar(P, bar, harmony, salt, stepS)
        if (cache.size > 128) cache.clear()
        cache.set(id, out)
      }
      return out
    }
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * N) }))
    })
    const slot = (info, P) => {
      const hits = plan(P, info.bar, info.i).slots[info.i]
      if (!hits.length) return silence
      return stack(...hits.map(({ late = 0, ...e }) => {
        const v = { ...e, orbit: orbits[e.orbit] || orbit }
        if (!(late > 0.001)) return pure(v)
        return pure(v).compress(late, 1)
      }))
    }
    const out = grid.fmap((info) => (P) => slot(info, P)).appLeft(acc).squeezeJoin()
    return (mult === 1 ? out : out.fast(mult)).label(String(opts.label || 'dubmachine.machine'))
  }
  dub.defaults = DEFAULTS
  dub.params = DUB_PARAMS
  return dub
}
