// TECHNO PHRASE: a musical techno / breakbeat line generator.
//
//   $: technoPhrase({ label: 'tphrase.phrase', vol: slider(0.8, 0, 1.5, 0.01), style: slider(1, 0, 4, 1), ... })
//
// The material is hand written one-bar riffs (call + answer), not a random
// walk. The generator picks a theme, builds an 8-bar sentence
// (A B A C | A B A' T), moves it through a small bass progression, adds
// ornaments and draws a filter gesture over it. planBar() is pure.
//
// Riff notation, 16 steps: semitones from the root, '.' rest, '_' hold,
// '!' accent, '~' slide into this note.
import { labelParams } from './param-labels.js';

import { detectKey, readTrackSource } from './key-detect.js'
import { clamp, clampInt, hash4 } from './pure.js'
import { acid303w } from './voice-kits/acid303w.js'
import { mathBar, fractalFilter } from './techno-math.js'

export const STYLES = ['acid', 'rave', 'breaks', 'hypno', 'dark']

const R = (a, b) => [a, b] // call, answer
export const RIFFS = {
  acid: [
    R('0! . 0 12~ . 0 10 . 0! . 3 0~ . 12! . 10~', '0! . 0 12~ . 0 10 . 7! _ 5~ 3~ . 0 1! 0~'),
    R('0 0! 12 . 0 3~ . 0 0 15! 12~ . 0 . 10! 7~', '0 0! 12 . 0 3~ . 0 5! 6~ 7~ . 12 10~ 7 3~'),
    R('0! _ 0~ . 0 . 7 8~ 7~ . 0 . 12! . 0 3', '0! _ 0~ . 0 . 10 12~ . 15! 12~ 10~ 7 . 3 1~'),
    R('. 0 12! 0 . 0 1~ 0 . 0 12! 0 3~ . 7 .', '. 0 12! 0 . 0 1~ 0 . 13! 12~ . 10~ 7~ 3~ 1~'),
  ],
  rave: [
    R('0! _ . 0 . . 3! . 0 _ . 5! . 3~ . .', '0! _ . 0 . . 3! . 6! _ 5~ _ 3 . 1~ .'),
    R('0! . 0 . 12! . . 10 . . 0 . 1! _ 0~ .', '0! . 0 . 12! . . 15 . 13! . 12~ 10! . 7~ .'),
    R('12! _ 10~ . 7 . . 0 12! _ 10~ . 6~ 7~ . .', '12! _ 10~ . 7 . . 0 15! _ 13~ . 12~ . 10! .'),
    R('0! 0 . 6! _ . 5 . 0! 0 . 3! _ . 1 .', '0! 0 . 6! _ . 7~ . 8! _ 7~ . 3 . 1~ .'),
  ],
  breaks: [
    R('0! . . 0 . . 12! . . 0 3! . . 5 . .', '0! . . 0 . . 12! . . 10 . 7! 5~ . 3~ .'),
    R('0! _ . . 0 0 . 3~ . . 0! . 10 _ 12~ .', '0! _ . . 0 0 . 3~ . . 6! 5~ 3 . 0 1~'),
    R('. . 0! 0 . 7! . . 0 . . 8! 7~ . 5 .', '. . 0! 0 . 7! . . 12 . . 13! 12~ . 7 .'),
    R('0! 12! . 0 . . 10! _ . 0 . 1! . 0~ . .', '0! 12! . 0 . . 10! _ . 15 . 13! 12~ 10~ . 7~'),
  ],
  hypno: [
    R('0! . . 0 . . 0 . . 7~ . . 0 . . .', '0! . . 0 . . 0 . . 8~ . . 7~ . . .'),
    R('0 . 0 . 0! . 0 . 0 . 0 . 3! _ . .', '0 . 0 . 0! . 0 . 0 . 0 . 5! 3~ 1~ .'),
    R('. 0 . 0! . 12 . 0 . 0! . 0 . 10~ . .', '. 0 . 0! . 12 . 0 . 0! . 0 . 13! 12~ .'),
    R('0! _ _ . . 0 . . 1! _ _ . . 0 . .', '0! _ _ . . 0 . . 3! _ 1~ _ . 0 . .'),
  ],
  dark: [
    R('0! . 1 0 . 0 . 6! _ . 0 . 1~ 0 . .', '0! . 1 0 . 0 . 8! _ 7~ . 6~ . 1 . .'),
    R('0 0 . 0! . 1~ . . 0 0 . 12! . 6~ . .', '0 0 . 0! . 1~ . . 13! _ 12~ . 7 6~ 1~ .'),
    R('0! _ 1~ _ 0~ . . . 0 . 3 . 6! _ 5~ .', '0! _ 1~ _ 0~ . . . 10! _ 8~ _ 7~ . 1! .'),
    R('. 0! . 0 1! . 0 . . 0! . 6 . 7~ 0 .', '. 0! . 0 1! . 0 . . 13! 12~ . 8~ 7~ 6~ 1~'),
  ],
}
const TURNS = [
  '0! . 0 . 3! . 5 . 6! . 7 . 10! 12~ 13~ 15~',
  '12! 10~ 7~ . 12! 10~ 7~ . 6! 5~ 3~ . 1! . 0~ _',
  '0! 0 12! 0 0 12! 0 0 13! 0 12! 0 15! 12~ 10~ 7~',
  '0! _ _ _ _ _ _ _ 12~ _ _ _ 1! _ _ _',
]
// bass movement over 8 bars, semitones
const PROGRESSIONS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 1, 1],
  [0, 0, 0, 0, -4, -4, -2, -2],
  [0, 0, 3, 3, 0, 0, -2, -4],
  [0, 0, 0, 0, 5, 5, 3, 1],
]

const P = (key, def, min, max, step = 0.005) => ({ key, def, min, max, step })
export const BRAIN_PARAMS = labelParams([
  P('style', 0, 0, 4, 1), P('seed', 3, 0, 99, 1), P('follow', 1, 0, 1, 1), P('root', 5, 0, 11, 1),
  P('oct', 0, -2, 2, 1), P('dens', 0.55, 0, 1), P('variation', 0.45, 0, 1), P('harm', 0.4, 0, 1),
  P('slides', 0.3, 0, 1), P('push', 0.5, 0, 1), P('gate', 0.55, 0.1, 1), P('move', 0.6, 0, 1),
  P('fshape', 0, 0, 5, 1),
  P('engine', 0, 0, 1, 1), P('bars', 0, 0, 16, 1), P('sync', 0.4, 0, 1),
])
export const VOICE_PARAMS = acid303w.params.filter((p) => p.key !== 'slides')
export const TECHNO_PHRASE_PARAMS = labelParams([P('vol', 0.8, 0, 1.5, 0.01), ...BRAIN_PARAMS, ...VOICE_PARAMS])
const DEFAULTS = Object.fromEntries(TECHNO_PHRASE_PARAMS.map((p) => [p.key, p.def]))

export function parseRiff(text) {
  return text.trim().split(/\s+/).map((tok) => {
    if (tok === '.') return { on: false, hold: false }
    if (tok === '_') return { on: false, hold: true }
    return { on: true, hold: false, semi: parseInt(tok, 10), acc: tok.includes('!'), slide: tok.includes('~') }
  })
}

// Filter gesture, in octaves around the Cutoff knob (-1.5..+1.5 at move = 1).
const TALK = [0, -0.7, 0.3, -1, 0.9, -0.4, -0.8, 0.6, -0.2, -1, 1.2, -0.5, 0.1, -0.9, 0.7, 1]
export function filterAt(shape, bar8, step, seed) {
  const x = (bar8 * 16 + step) / 128
  if (shape === 1) return -1.2 + 2.4 * x * x                               // slow open over 8 bars
  if (shape === 2) return Math.sin(2 * Math.PI * x * 4 - Math.PI / 2) * 1.1 // 2 bar swell
  if (shape === 3) return TALK[(step + (bar8 >= 4 ? 5 : 0) + (seed % 16)) % 16] + (bar8 === 7 ? x * 0.6 : 0)
  if (bar8 === 7) return 0.2 + step / 12                                    // shape 4: closed, snaps open
  return -0.9 + 0.5 * (1 - (step % 4) / 4) + x * 0.5
}

// bars = 0: riffs play their 8 bar sentence, math picks 2, 4 or 8 by seed.
export function loopLength(p) {
  const n = clampInt(p.bars, 0, 16)
  if (n > 0) return n
  if (p.engine < 0.5) return 0
  return [2, 4, 4, 4, 8][Math.floor(hash4(Math.round(p.seed) || 0, 30, 0, 0) * 5)]
}

function progressionShift(p, seed, block, bar8) {
  const pick = hash4(seed, 16, block, 0) < p.harm
    ? 1 + Math.floor(hash4(seed, 17, block, 0) * (PROGRESSIONS.length - 1))
    : 0
  return PROGRESSIONS[pick][bar8]
}

function rawBar(p, barN) {
  const seed = Math.round(p.seed) || 0
  const style = STYLES[clampInt(p.style, 0, STYLES.length - 1)]
  const bank = RIFFS[style]
  const bar8 = ((barN % 8) + 8) % 8
  const sentence = Math.floor(barN / 8)
  // the theme holds for 16 bars, so it can be remembered
  const theme = Math.floor(hash4(seed, 11, Math.floor(barN / 16), 0) * bank.length)
  const other = (theme + 1 + Math.floor(hash4(seed, 12, sentence, 0) * (bank.length - 1))) % bank.length
  const role = ['A', 'B', 'A', 'C', 'A', 'B', "A'", 'T'][bar8]
  let text = bank[theme][role === 'B' ? 1 : 0]
  if (role === 'C') text = bank[other][1]
  if (role === 'T') {
    text = p.variation > 0.15
      ? TURNS[Math.floor(hash4(seed, 13, sentence, 0) * TURNS.length)]
      : bank[theme][1]
  }
  const steps = parseRiff(text)

  if (role === "A'" || (sentence > 0 && role === 'C')) {
    for (let i = 1; i < 16; i++) {
      const n = steps[i]
      if (n.on && !n.slide && hash4(seed, 14, sentence, i) < p.variation * 0.5) n.semi += n.semi >= 12 ? -12 : 12
    }
  }
  // density: below 0.5 thin weak steps, above 0.5 add root ghosts around the riff
  for (let i = 1; i < 16; i++) {
    const n = steps[i]
    const h = hash4(seed, 15, i, role === 'C' ? 1 : 0)
    if (p.dens < 0.5 && n.on && !n.acc && i % 4 !== 0 && h < (0.5 - p.dens) * 1.6) {
      steps[i] = { on: false, hold: false }
      if (steps[i + 1]?.slide) steps[i + 1].slide = false
    } else if (p.dens > 0.5 && !n.on && !n.hold && h < (p.dens - 0.5) * 1.5) {
      steps[i] = { on: true, hold: false, semi: h < 0.08 ? 12 : 0, acc: false, slide: false, ghost: true }
    }
  }
  const shift = progressionShift(p, seed, Math.floor(barN / 16), bar8)
  return { steps, shift, role, style, bar8, sentence, seed }
}

export function planBar(params, barN, hostRoot = null) {
  const p = { ...DEFAULTS, ...params }
  const n8 = Math.floor(barN)
  const len = loopLength(p)
  // notes repeat with the loop; the filter keeps its own longer cycle
  const at = len ? ((n8 % len) + len) % len : n8
  let bar
  if (p.engine >= 0.5) {
    const seed = Math.round(p.seed) || 0
    const styleId = clampInt(p.style, 0, STYLES.length - 1)
    const m = mathBar({ seed, style: styleId, dens: p.dens, sync: p.sync, variation: p.variation }, at, len)
    // short loops move the bass in proportion to their own length
    const slot = Math.floor((at * 8) / len)
    bar = {
      ...m, seed, style: STYLES[styleId], bar8: ((n8 % 8) + 8) % 8, sentence: Math.floor(n8 / 8),
      shift: len >= 4 ? progressionShift(p, seed, 0, slot) : 0,
    }
  } else {
    bar = rawBar(p, at)
    if (len) bar = { ...bar, bar8: ((n8 % 8) + 8) % 8, sentence: Math.floor(n8 / 8) }
  }
  const root = p.follow >= 0.5 && hostRoot != null ? hostRoot : clampInt(p.root, 0, 11)
  // bass register: roots from E1 to D#2
  const base = 24 + ((root + 8) % 12) + 4 + 12 * clampInt(p.oct, -2, 2)
  const shape = clampInt(p.fshape, 0, 5) || (p.engine >= 0.5 ? 5 : 1 + Math.floor(hash4(bar.seed, 18, bar.sentence, 0) * 4))

  const notes = bar.steps.map((n, step) => {
    if (!n.on) return { step, on: false }
    let hold = 1
    while (step + hold < 16 && bar.steps[step + hold].hold) hold++
    const next = bar.steps[step + hold]
    const prevOn = step > 0 && (bar.steps[step - 1].on || bar.steps[step - 1].hold)
    let slide = n.slide && step > 0
    if (!slide && prevOn && hash4(bar.seed, 19, bar.bar8, step) < p.slides * 0.35) slide = true
    if (n.slide && hash4(bar.seed, 20, bar.bar8, step) > p.slides * 3) slide = false
    const acc = n.acc ? p.push > 0.05 : !n.ghost && hash4(bar.seed, 21, bar.bar8, step) < (p.push - 0.5) * 0.6
    return {
      step, on: true, hold, acc, slide, next,
      midi: base + n.semi + bar.shift,
      gate: hold > 1 ? 0.92 : p.gate,
      ghost: !!n.ghost,
      filter: (shape === 5 ? fractalFilter(n8, step, bar.seed) : filterAt(shape, bar.bar8, step, bar.seed)) * p.move,
    }
  })
  // a note is tied when the one that follows slides out of it
  for (const n of notes) {
    if (!n.on) continue
    const after = notes[n.step + n.hold]
    n.tie = !!(after?.on && after.slide)
    delete n.next
  }
  return { bar: n8, loop: len, role: bar.role, style: bar.style, shift: bar.shift, shape, root, notes }
}

const hostRootPc = () => {
  const k = detectKey(readTrackSource())
  return k ? k.root : null
}

export function makeTechnoPhrase({ core, mini }) {
  const { pure, signal, silence } = core
  const m = mini.m || mini.mini
  const asPat = (o, name) => {
    const v = o[name]
    if (v == null) return pure(DEFAULTS[name])
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const technoPhrase = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 135)
    const detected = hostRootPc()
    let all = signal(() => ({}))
    for (const k of Object.keys(DEFAULTS)) {
      all = all.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(asPat(o, k))
    }
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * 16) }))
    })
    const event = (info) => (P) => {
      const plan = planBar(P, info.bar, detected)
      const n = plan.notes[info.i]
      if (!n.on || !(P.vol > 0)) return silence
      const hap = {
        s: 'acid303w',
        note: n.midi,
        gain: P.vol * 0.8 * (n.ghost ? 0.6 : 1),
        room: P.room,
        delay: P.delay,
        delaytime: 45 / bpm, // dotted eighth
        delayfeedback: 0.35,
        w_hit: n.acc ? 1 : 0,
        w_glide: n.slide ? 1 : 0,
        w_tie: n.tie ? 1 : 0,
        // holds stretch the gate past the 16th step
        w_gate: n.hold - 1 + n.gate,
      }
      for (const q of VOICE_PARAMS) if (q.key !== 'room' && q.key !== 'delay') hap['w_' + q.key] = P[q.key]
      hap.w_cut = clamp(P.cut * Math.pow(2, n.filter * 1.5), 50, 12000)
      return pure(hap)
    }
    return grid.fmap(event).appLeft(all).squeezeJoin().label(String(o.label || 'tphrase.phrase'))
  }
  technoPhrase.defaults = DEFAULTS
  technoPhrase.params = TECHNO_PHRASE_PARAMS
  return technoPhrase
}
