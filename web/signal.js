// TEST SIGNAL - a raster-noton / Sahko style laboratory as one instrument:
// sine pulses, clicks, data words, mains hum, beating pairs, raw FM grit.
//
//   $: testsignal({ label: 'testsignal.machine', vol: slider(0.8, 0, 1.5, 0.01), ... })
//
// Every layer has its own loop length in 1/32 steps, counted from bar 0, so
// loops drift against each other. No samples, no per-event worklets.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const N = 32
const HEAD = 1.8

export const SCENES = ['Auto', 'Raster', 'Raw current', 'Data', 'Field', 'Fault', 'Manual']
export const ALGOS = ['Counter', 'Euclid', 'Binary word', 'Primes', 'Cellular 90', 'Morse', 'Fibonacci', 'Thue-Morse']
export const TABLES = ['Octaves', 'Harmonics 50Hz', 'Primes Hz', 'Golden', 'Telephone', 'Free']
export const PULSES = ['Sine thud', 'Driven', 'Square block', 'Double', 'Laser drop']

const HZ = [
  [500, 1000, 2000, 4000, 8000, 16000],
  [200, 350, 550, 1100, 2250, 5050],
  [311, 797, 1499, 3001, 6007, 11003],
  [377, 610, 987, 1597, 4181, 10946],
  [697, 770, 941, 1209, 1336, 1477],
]

// [pulse, sub, click, pip, data, grit, hum, static, beat, feedback]
const MIX = [
  null,
  [1, 1, 1.2, 1.3, 0.7, 0, 0.3, 0.2, 0.5, 0],
  [1.2, 0.8, 0.4, 0.1, 0.3, 1.5, 1.3, 1, 0.3, 0.8],
  [0.7, 0.5, 1, 0.8, 1.7, 0.2, 0.2, 0.4, 0, 0.2],
  [0.1, 0.9, 0.5, 0.4, 0.2, 0.2, 1.4, 0.8, 1.7, 0.4],
  [1, 0.8, 1.3, 0.8, 1.3, 1, 0.8, 1.2, 0.5, 1.5],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
]

const p = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
const unit = (key, def) => p(key, def, 0, 1, 0.01)
const level = (key, def) => p(key, def, 0, 1.6, 0.01)
const loop = (key, def) => p(key, def, 2, 64, 1)
const algo = (key, def) => p(key, def, 0, ALGOS.length - 1, 1, ALGOS)

export const SIGNAL_PARAMS = labelParams([
  p('vol', 0.8, 0, 1.5, 0.01),
  // lab
  p('scene', 0, 0, SCENES.length - 1, 1, SCENES), p('seed', 3, 0, 99, 1), unit('mutate', 0.15),
  unit('glitch', 0.4), unit('freeze', 0.2), unit('cut', 0.15), unit('ratchet', 0.3), unit('jitter', 0),
  p('table', 0, 0, TABLES.length - 1, 1, TABLES), p('tune', 0, -24, 24, 1),
  // pulse and sub
  p('pulse_type', 0, 0, PULSES.length - 1, 1, PULSES), algo('pulse_algo', 1), loop('pulse_loop', 32),
  unit('pulse_dens', 0.3), p('pulse_hz', 48, 30, 120, 1), unit('pulse_drive', 0.3), level('pulse_vol', 0.9),
  p('sub_hz', 41, 25, 90, 1), loop('sub_loop', 48), unit('sub_len', 0.5), level('sub_vol', 0.6),
  // clicks and pips
  algo('click_algo', 0), loop('click_loop', 14), unit('click_dens', 0.55), p('click_hz', 7000, 1000, 15000, 100), level('click_vol', 0.7),
  algo('pip_algo', 6), loop('pip_loop', 23), unit('pip_dens', 0.3), unit('pip_len', 0.15), level('pip_vol', 0.6),
  // data
  p('word', 181, 1, 255, 1), loop('data_loop', 40), p('data_speed', 2, 1, 8, 1), unit('data_dens', 0.4), level('data_vol', 0.6),
  // raw current
  algo('grit_algo', 2), loop('grit_loop', 28), unit('grit_dens', 0.3), p('grit_hz', 82, 30, 440, 1),
  p('grit_fm', 6, 0, 24, 0.1), p('grit_ratio', 1.01, 0.25, 8, 0.01), p('grit_cut', 1800, 80, 12000, 20),
  p('grit_res', 8, 0, 22, 0.5), level('grit_vol', 0.6),
  // field
  p('mains', 50, 40, 70, 1), unit('hum', 0.3), unit('static', 0.25), p('static_hz', 5200, 300, 12000, 100),
  p('beat_hz', 440, 60, 6000, 1), p('beat_diff', 3, 0.1, 40, 0.1), unit('beat', 0.25),
  unit('feedback', 0.2), p('feedback_hz', 900, 100, 6000, 10),
  // space
  unit('width', 0.85), unit('room', 0.08), unit('echo', 0.15), p('echo_steps', 3, 1, 12, 1),
])
export const DEFAULTS = Object.fromEntries(SIGNAL_PARAMS.map((q) => [q.key, q.def]))

const mod = (a, b) => ((a % b) + b) % b
const idx = (v, list) => clamp(Math.round(v), 0, list.length - 1)
const MORSE = '101110100011101011100010101000111011101110001010111000'
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const FIB = new Set([0, 1, 2, 3, 5, 8, 13, 21, 34, 55])
const bits = (n) => { let c = 0; while (n) { c += n & 1; n >>= 1 } return c }

// does loop position x (of length len) fire? dens 0..1, k varies per generation
export function fires(alg, x, len, dens, k = 0) {
  if (dens <= 0) return false
  const gap = Math.max(1, Math.round(1 + (1 - dens) * 9))
  switch (alg) {
    case 0: return x % gap === 0
    case 1: { const hits = Math.max(1, Math.round(len * dens * 0.6)); return mod(x * hits, len) < hits }
    case 2: return (((0xb5 ^ (k * 37)) >> (x % 8)) & 1) === 1 && x % Math.max(1, gap >> 1) === 0
    case 3: return isPrime(x + 1 + (k % 5)) && hash5(k, x, 3, len, 0) < 0.3 + dens
    case 4: {
      // row of rule 90 from one seed cell: Pascal triangle mod 2
      const row = 3 + mod(k + Math.round(dens * 12), 29)
      const off = x - ((len - row) >> 1)
      if (off < 0 || off > 2 * row || (off + row) % 2) return false
      const j = (off + row) / 2 - (row >> 1)
      const c = j + (row >> 1)
      return (c & row) === c
    }
    case 5: return MORSE[mod(x + k * 5, MORSE.length)] === '1' && x % Math.max(1, gap >> 2) === 0
    case 6: return FIB.has(x) || (dens > 0.5 && FIB.has(len - x))
    default: return bits(x + k) % 2 === 1 && x % Math.max(1, gap >> 1) === 0
  }
}

export function sceneAt(P, bar, salt = 0) {
  const s = idx(P.scene, SCENES)
  if (s) return s
  const block = Math.floor(bar / 8)
  if (mod(block, 8) === 0) return 1
  return 1 + Math.floor(hash5(P.seed, salt, 7, block, 0) * 5)
}

export function planBar(P, bar, salt = 0) {
  const slots = Array.from({ length: N }, () => [])
  const stepS = P.stepS || 240 / 125 / N
  const scene = sceneAt(P, bar, salt)
  const mix = MIX[scene]
  const r = (tag, i = 0) => hash5(P.seed * 17 + tag, salt, tag, bar, i)
  const gl = clamp(P.glitch, 0, 1)

  // freeze: a short cell of the bar repeats to its end, like a stuck buffer
  const frozen = r(1) < P.freeze * 0.6
  const cell = frozen ? [1, 2, 3, 4, 6, 8][Math.floor(r(2) * 6)] : 0
  const from = frozen ? 8 + Math.floor(r(3) * 4) * 4 : N
  const read = (i) => (i >= from ? from - cell + mod(i - from, cell) : i)
  // cut: dead silence in the middle of the signal
  const cutLen = r(4) < P.cut * 0.7 ? 1 + Math.floor(r(5) * 6) : 0
  const cutAt = Math.floor(r(6) * (N - cutLen))
  const silent = (i) => cutLen > 0 && i >= cutAt && i < cutAt + cutLen

  const side = (x) => clamp(0.5 + (x - 0.5) * P.width, 0, 1)
  const hz = (f) => clamp(f * Math.pow(2, P.tune / 12), 20, 17000)
  const table = (j) => {
    const t = idx(P.table, TABLES)
    return t < HZ.length ? HZ[t][mod(j, 6)] : 200 * Math.pow(60, hash5(P.seed, j, 11, 0, 0))
  }
  const put = (i, e, len = 1, reps = 1) => {
    const o = { attack: 0.001, sustain: 0, release: 0.004, ...e }
    o.gain = (o.g ?? 0.2) * P.vol * HEAD
    delete o.g
    o.decay = o.decay ?? len * stepS
    o.clip = len
    o.pan = side(o.pan ?? 0.5)
    slots[i].push({ e: o, late: clamp(r(8, i) * P.jitter * 0.5, 0, 0.6), repeats: reps })
  }
  const dry = (e) => (P.room > 0.01 ? { ...e, room: P.room, roomsize: 2, orbit: 'wet' } : e)
  const echo = (e) => (P.echo > 0.01 ? { ...e, delay: P.echo, delaytime: stepS * P.echo_steps, delayfeedback: 0.45, orbit: 'echo' } : e)
  const rat = (tag, i) => (r(tag, i) < P.ratchet * gl ? [2, 3, 4, 6, 8][Math.floor(r(tag + 1, i) * 5)] : 1)

  // one rhythmic layer: absolute position in its own loop
  const layer = (len, alg, dens, m, tag, fn) => {
    if (m <= 0 || dens <= 0) return
    const L = Math.round(len)
    for (let i = 0; i < N; i++) {
      if (silent(i)) continue
      const t = bar * N + read(i)
      let x = mod(t, L)
      const gen = Math.floor(t / L)
      // mutation: the loop slowly rotates and rewrites itself
      const k = Math.floor(hash5(P.seed, tag, Math.floor(gen / 4), 5, 0) * 16 * P.mutate)
      x = mod(x + k, L)
      let on = fires(alg, x, L, clamp(dens * (0.5 + m * 0.5), 0, 1), k)
      if (r(tag + 2, i) < gl * 0.06) on = !on
      if (on) fn(i, x, k, m)
    }
  }

  // ---- pulse
  const kind = idx(P.pulse_type, PULSES)
  layer(P.pulse_loop, idx(P.pulse_algo, ALGOS), P.pulse_dens, mix[0], 20, (i, x) => {
    const f = P.pulse_hz
    const base = { s: kind === 2 ? 'square' : 'sine', freq: f, g: 0.75 * P.pulse_vol * (kind === 2 ? 0.4 : 1), penv: [20, 14, 0, 26, 48][kind], pdecay: [0.035, 0.05, 0.001, 0.02, 0.09][kind], panchor: 0, decay: [0.16, 0.2, 0.09, 0.05, 0.12][kind] }
    if (P.pulse_drive > 0.01) Object.assign(base, { fm: P.pulse_drive * (kind === 1 ? 7 : 2.5), fmh: 1, cutoff: 900 + P.pulse_drive * 2600 })
    put(i, base, 3)
    if (kind === 3 && x % 2 === 0) put((i + 3) % N, { ...base, g: base.g * 0.6 }, 2)
  })

  // ---- sub blocks: pure sine, switched hard on and off
  if (P.sub_vol > 0 && mix[1] > 0) {
    const L = Math.round(P.sub_loop)
    for (let i = 0; i < N; i++) {
      const t = bar * N + i
      if (mod(t, L) !== 0 && i !== 0) continue
      const x = mod(t, L)
      const on = Math.round(L * P.sub_len) - x
      const len = Math.min(on, N - i, cutLen && i < cutAt ? cutAt - i : N)
      if (len <= 0 || silent(i)) continue
      put(i, { s: 'sine', freq: hz(P.sub_hz) * (mod(Math.floor(t / L), 4) === 3 ? 1.5 : 1), g: 0.3 * P.sub_vol * mix[1], sustain: 1, attack: 0.004, decay: 0.01, release: 0.006 }, len)
    }
  }

  // ---- clicks
  layer(P.click_loop, idx(P.click_algo, ALGOS), P.click_dens, mix[2], 30, (i, x, k) => {
    const pan = x % 2
    if (hash5(P.seed, x, 31, k, 0) < 0.55) put(i, { s: 'white', hcutoff: P.click_hz, g: 0.3 * P.click_vol, decay: 0.004 + r(33, i) * 0.006, pan }, 0.3, rat(34, i))
    else put(i, { s: 'sine', freq: P.click_hz * [0.5, 1, 1.5, 2][x % 4], g: 0.16 * P.click_vol, decay: 0.003, release: 0.001, pan }, 0.2, rat(36, i))
  })

  // ---- pips: clean sine beeps from a frequency table
  layer(P.pip_loop, idx(P.pip_algo, ALGOS), P.pip_dens, mix[3], 40, (i, x, k) => {
    const f = hz(table(Math.floor(hash5(P.seed, x, 41, 0, 0) * 6) + (k > 8 ? 1 : 0)))
    const len = 0.15 + P.pip_len * 7
    put(i, echo({ s: 'sine', freq: f, g: 0.11 * P.pip_vol * (f > 6000 ? 0.6 : 1), sustain: 1, decay: 0.001, attack: 0.001, release: 0.002, pan: hash5(x, 43, P.seed, 0, 0) }), len, rat(44, i))
  })

  // ---- data: the bits of a byte, sent at data_speed bits per step
  if (P.data_dens > 0 && mix[4] > 0) {
    const L = Math.round(P.data_loop)
    const speed = Math.round(P.data_speed)
    for (let i = 0; i < N; i++) {
      const t = bar * N + read(i)
      const x = mod(t, L)
      if (silent(i) || x >= Math.ceil(L * clamp(P.data_dens * mix[4], 0, 1))) continue
      const gen = Math.floor(t / L)
      const byte = (Math.round(P.word) + (r(50) < P.mutate ? gen * 29 : 0) + (x >> 3) * 73) & 255
      for (let b = 0; b < speed; b++) {
        if (!((byte >> ((x * speed + b) % 8)) & 1)) continue
        const hi = (byte >> ((b + 3) % 8)) & 1
        slotBit(i, b / speed, speed, hi, x)
      }
    }
    function slotBit(i, off, sp, hi, x) {
      put(i, { s: hi ? 'square' : 'sine', freq: hz(table(hi ? 4 : 2)), g: (hi ? 0.05 : 0.1) * P.data_vol, sustain: 1, decay: 0.001, hcutoff: 700, release: 0.001, pan: x % 16 < 8 ? 0.15 : 0.85 }, 0.8 / sp)
      slots[i][slots[i].length - 1].late = off
    }
  }

  // ---- raw current: overloaded FM oscillator through a resonant filter
  layer(P.grit_loop, idx(P.grit_algo, ALGOS), P.grit_dens, mix[5], 60, (i, x, k) => {
    const oct = [1, 1, 1, 2, 0.5][Math.floor(hash5(P.seed, x, 61, 0, 0) * 5)]
    put(i, dry({ s: k % 3 ? 'square' : 'sawtooth', freq: hz(P.grit_hz) * oct, fm: P.grit_fm * (0.6 + r(62, i) * gl), fmh: P.grit_ratio, cutoff: P.grit_cut * (0.5 + hash5(x, 63, 0, 0, 0) * 1.5), resonance: P.grit_res, g: 0.13 * P.grit_vol, sustain: 0.6, decay: 0.05, pan: 0.5 + (x % 3 - 1) * 0.3 }), 0.8 + (x % 3), rat(64, i))
  })

  // ---- field: mains hum, static, beating pair, feedback tone
  if (!silent(0)) {
    const whole = (e) => put(0, { sustain: 1, decay: 0.01, attack: 0.02, release: 0.03, ...e }, cutLen ? Math.max(1, cutAt) : N)
    const humG = P.hum * mix[6]
    if (humG > 0.01) {
      ;[[1, 0.3], [2, 0.14], [3, 0.09], [5, 0.04]].forEach(([h, a], j) =>
        whole({ s: j ? 'sine' : 'triangle', freq: P.mains * h, g: a * humG, pan: j % 2 ? 0.62 : 0.38 }))
      whole({ s: 'sawtooth', freq: P.mains * 2, hcutoff: 1800, cutoff: 5000, g: 0.035 * humG })
    }
    const bt = P.beat * mix[8]
    if (bt > 0.01) {
      const f = hz(P.beat_hz) * [1, 1, 1.5, 0.75][mod(Math.floor(bar / 4), 4)]
      whole(dry({ s: 'sine', freq: f, g: 0.07 * bt, pan: 0 }))
      whole(dry({ s: 'sine', freq: f + P.beat_diff, g: 0.07 * bt, pan: 1 }))
    }
  }
  const st = P.static * mix[7]
  if (st > 0.01) {
    for (let i = 0; i < N; i++) {
      if (silent(i) || r(70, read(i)) > st * 0.7) continue
      const geiger = r(71, i) < 0.5
      put(i, { s: geiger ? 'white' : 'pink', bandf: P.static_hz * (0.4 + r(72, read(i)) * 1.4), bandq: geiger ? 2 : 9, decay: geiger ? 0.005 : stepS, pan: r(73, i) }, geiger ? 0.3 : 1, geiger ? 1 + Math.floor(r(74, i) * 5) : 1)
      slots[i][slots[i].length - 1].e.gain = (geiger ? 0.35 : 0.4) * Math.min(1, st) * P.vol * HEAD
    }
  }
  const fb = P.feedback * mix[9]
  if (fb > 0.01 && r(80) < fb) {
    const at = Math.floor(r(81) * 4) * 8
    const len = Math.min(8 + Math.floor(r(82) * 3) * 4, N - at)
    put(at, dry(echo({ s: 'sine', freq: P.feedback_hz * (0.7 + r(83) * 0.6), fm: 3 + r(84) * 14 * gl, fmh: 1 + r(85) * 0.03, penv: (r(86) - 0.5) * 30, pattack: len * stepS, panchor: 0, attack: len * stepS * 0.7, sustain: 1, g: 0.06 * Math.min(1, fb), pan: r(87) })), len)
  }
  return { scene, slots }
}

export function makeTestSignal({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  const testsignal = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 125)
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
        // clip is relative to the hap, and every repeat is a shorter hap
        if (repeats > 1) pat = fastcat(...Array.from({ length: repeats }, () => pure({ ...v, clip: Math.min(0.7, v.clip * repeats) })))
        return late > 0.001 ? pat.compress(late, 1).fmap((x) => ({ ...x, clip: x.clip / (1 - late) })) : pat
      }))
    }
    const grid = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * N) }))
    })
    return grid.fmap((info) => (P) => slot(info, P)).appLeft(acc).squeezeJoin()
      .label(String(opts.label || 'testsignal.machine'))
  }
  testsignal.defaults = DEFAULTS
  testsignal.params = SIGNAL_PARAMS
  return testsignal
}
