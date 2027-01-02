// MINIMALIST MACHINE: living minimalism after Reich and Glass.
// planStep() is pure and oscillator-agnostic (time in 16th pulses);
// makeMinimalist() turns its events into superdough voices.
//
//   $: minimalist({ label: 'mini.machine', mix: slider(0.5, 0, 1, 0.01) })
import { labelParams } from './param-labels.js';

import { HARMONY_BUS, publishHarmonyState, readActiveHarmony, initialNum } from './harmony-bus.js'
import { shouldLead } from './composer-election.js'
import { getBus } from './cv-bus.js'

export const VOICES = ['steady', 'drifter', 'builder', 'additive', 'arp', 'pulse', 'bass', 'swell']
// sound ids for the *_ac / *_el sliders
export const SOUNDS = ['piano', 'marimba', 'vibraphone', 'kalimba', 'organ', 'pluck', 'epiano', 'mallet', 'blip', 'sub', 'pad']
const AC = [0, 0, 1, 2, 0, 4, 4, 10]
const EL = [5, 5, 7, 6, 6, 8, 9, 10]
const LEVEL = [0.7, 0.65, 0.5, 0.5, 0.55, 0.35, 0.6, 0.55]
const PAN = [0.22, 0.78, 0.37, 0.68, 0.5, 0.58, 0.5, 0.5]

const PROG = [
  [[57, 60, 64, 67, 69, 72], [57, 60, 65, 67, 69, 72], [57, 62, 65, 69, 72, 74], [56, 59, 64, 68, 71, 74]],
  [[62, 66, 69, 71, 73, 76], [62, 67, 69, 71, 74, 78], [64, 68, 69, 71, 73, 76], [61, 66, 68, 69, 73, 76]],
  [[57, 62, 64, 65, 69, 72], [55, 59, 62, 64, 69, 71], [57, 60, 62, 67, 69, 74], [55, 60, 64, 65, 69, 72]],
]
const KEYS = [
  { root: 9, mode: 'aeolian', steps: [0, 2, 3, 5, 7, 8, 10] },
  { root: 2, mode: 'ionian', steps: [0, 2, 4, 5, 7, 9, 11] },
  { root: 2, mode: 'dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
]

const G = (key, def, min, max, step) => ({ key, def, min, max, step })
// knob label, what it changes, one practical tip (shown on hover)
const HINTS = {
  vol: ['Volume', 'Master level of the whole machine.', 'Balance single voices with their own vol knobs first.'],
  mix: ['Ac / El', 'Crossfade between the acoustic and the electric sound sets.', '0 is acoustic only, 1 electric only; in between every note plays twice.'],
  mood: ['Mood', 'Built-in chord progression: 0 minor (Glass-like), 1 bright (Reich-like), 2 Dorian.', 'No effect while following another instrument.'],
  seed: ['Seed', 'Picks the 12-note cell and the order in which notes arrive.', 'Change it when you want new material with the same settings.'],
  trans: ['Transpose', 'Shifts the built-in progression by semitones.', 'No effect while following another instrument.'],
  chordbars: ['Chord bars', 'Bars per chord, and the length of one breath.', 'While following, the leader picks the chords; this only sets the breathing.'],
  morph: ['Morph', 'How long a new chord takes to arrive, one note at a time.', '0 switches all notes at once, 1 uses the whole chord.'],
  mutate: ['Mutate', 'One note of the cell changes every this many cells.', '1 changes most, 32 barely, 0 is off.'],
  lock: ['Phase hold', 'How long Drifter stays locked with Steady, in cells of 12 sixteenths.', 'Smaller values shift the pattern more often.'],
  drift: ['Phase slide', 'How long Drifter takes to move one sixteenth ahead, in cells.', 'Small is a quick jump, large is a long smeared overlap.'],
  human: ['Humanize', 'Uneven touch, timing and tuning, plus accents inside the cell.', '0 is machine-tight.'],
  breath: ['Breathing', 'Slow swells in level and attack, once per chord.', 'Turn it down if quiet passages disappear.'],
  auto: ['Come and go', 'Voices fade in and out on their own cycles (Steady always stays).', 'Switch it off to hear every voice while setting levels.'],
  room: ['Room', 'Reverb send for all voices.', 'Less when all voices play.'],
  delay: ['Echo', 'Echo send, timed to three sixteenths.', '0 keeps the pattern clearest.'],
  harmonyRole: ['Harmony', '0 auto, 1 lead (shares its chords), 2 follow, 3 free.', 'To follow Aether Pads, put its block above this one.'],
}
const ABOUT = {
  steady: ['Steady', 'the 12-note cell, played straight'],
  drifter: ['Drifter', 'the same cell, slowly sliding ahead of Steady'],
  builder: ['Builder', 'the cell filling up note by note, then thinning out'],
  additive: ['Additive', 'a high figure that grows and shrinks'],
  arp: ['Arp', 'a low three-against-two arpeggio'],
  pulse: ['Pulse', 'repeated chord notes that swell and fade'],
  bass: ['Bass', 'long root notes'],
  swell: ['Swell', 'long held chord tones'],
}
const IDS = SOUNDS.map((n, i) => `${i} ${n}`).join(', ')
function describe(p) {
  const [voice, part] = p.key.split('_')
  let row = HINTS[p.key]
  if (!row) {
    const [name, what] = ABOUT[voice]
    row = {
      vol: [`${name} vol`, `Level of ${name}: ${what}.`, '0 mutes this voice.'],
      cut: [`${name} cut`, `Low-pass filter of ${name}; lower is darker.`, 'Acts on both sound sets. Near the top some sounds barely change.'],
      ac: [`${name} ac`, `Acoustic sound of ${name}: ${IDS}.`, voice === 'bass' ? 'Bass uses this one while Ac / El is below 0.5.' : 'Heard on the acoustic side of Ac / El.'],
      el: [`${name} el`, `Electric sound of ${name}: ${IDS}.`, voice === 'swell' ? 'Swell always uses this one.' : voice === 'bass' ? 'Bass uses this one from Ac / El 0.5 up.' : 'Heard on the electric side of Ac / El.'],
    }[part]
  }
  const [label, desc, tip] = row
  return { ...p, label, desc, tip }
}
export const MINIMALIST_PARAMS = labelParams([
  G('vol', 0.8, 0, 1.5, 0.01), G('mix', 0.5, 0, 1, 0.01), G('mood', 0, 0, 2, 1), G('seed', 7, 0, 999, 1),
  G('trans', 0, -6, 6, 1), G('chordbars', 6, 1, 16, 1), G('morph', 0.45, 0, 1, 0.01), G('mutate', 8, 0, 32, 1),
  G('lock', 6, 1, 24, 1), G('drift', 4, 1, 16, 1), G('human', 0.55, 0, 1, 0.01), G('breath', 0.6, 0, 1, 0.01),
  G('auto', 1, 0, 1, 1), G('room', 0.3, 0, 1, 0.01), G('delay', 0.15, 0, 1, 0.01), G('harmonyRole', 0, 0, 3, 1),
  ...VOICES.flatMap((v, i) => [
    G(`${v}_vol`, LEVEL[i], 0, 1, 0.01), G(`${v}_cut`, 1, 0, 1, 0.01),
    ...(v === 'swell' ? [] : [{ ...G(`${v}_ac`, AC[i], 0, SOUNDS.length - 1, 1), options: SOUNDS.slice() }]),
    { ...G(`${v}_el`, EL[i], 0, SOUNDS.length - 1, 1), options: SOUNDS.slice() },
  ]),
].map(describe))
const DEFAULTS = Object.fromEntries(MINIMALIST_PARAMS.map((q) => [q.key, q.def]))

function rnd(a, b = 0, c = 0) {
  let h = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 7, 1597334677) ^ Math.imul(c + 13, 3812015801)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h ^= h >>> 13
  return (h >>> 0) / 4294967296
}
const mod = (a, n) => ((a % n) + n) % n
const smooth = (x) => x * x * (3 - 2 * x)
const clamp01 = (x) => Math.max(0, Math.min(1, x))

// six ascending tones from the chord root, so pool[0] is the bass note
export function voicing(root, pcs) {
  const set = [...new Set(pcs.map((x) => mod(x, 12)))]
  const out = []
  for (let m = 55 + mod(root - 55, 12); out.length < 6 && m < 108; m++) {
    if (!out.length || set.includes(m % 12)) out.push(m)
  }
  return out
}

// harmony: { at(bar) -> six midi notes, start(bar) -> first bar of that chord, length }
export function ownHarmony(P) {
  const prog = PROG[Math.round(P.mood)] || PROG[0]
  const len = Math.max(1, Math.round(P.chordbars))
  return {
    length: len,
    start: (bar) => Math.floor(bar / len) * len,
    at: (bar) => prog[mod(Math.floor(bar / len), prog.length)].map((m) => m + Math.round(P.trans)),
  }
}

export function hostPool(st, fallback) {
  if (!st?.key || !Number.isFinite(Number(st.key.root))) return fallback
  const c = st.chord
  if (c?.pcs?.length && Number.isFinite(Number(c.root))) return voicing(c.root, c.pcs)
  const steps = st.scale?.steps || KEYS[0].steps
  const root = Number.isFinite(Number(c?.root)) ? c.root : st.key.root
  return voicing(root, [0, 2, 4, 6].map((i) => st.key.root + steps[i % steps.length]))
}

function followHarmony(P, bus) {
  const own = ownHarmony(P)
  const cache = new Map()
  const at = (bar) => {
    if (!cache.has(bar)) cache.set(bar, hostPool(readActiveHarmony(bar, bus), own.at(bar)))
    return cache.get(bar)
  }
  const start = (bar) => {
    const now = String(at(bar))
    let b = bar
    while (b > 0 && bar - b < 16 && String(at(b - 1)) === now) b--
    return b
  }
  return { at, start, length: own.length }
}

// note-by-note morph: every chord tone switches at its own moment
function tone(t, i, P, H) {
  const bar = Math.max(0, Math.floor(t / 16))
  const first = H.start(bar)
  const span = H.length * 16 * P.morph
  const k = span > 0 ? (t - first * 16) / span : 1
  const useNew = first === 0 || rnd(P.seed, first, i) <= k
  return H.at(useNew ? bar : first - 1)[i]
}

function cell(n, P) {
  const s = Math.round(P.seed)
  const low = [0, 1, 2, 3].sort((a, b) => rnd(s, a) - rnd(s, b)).slice(0, 3)
  const high = [3, 4, 5].sort((a, b) => rnd(s, b, 1) - rnd(s, a, 1)).slice(0, 2)
  const c = Array.from({ length: 12 }, (_, i) => (i % 2 ? high[(i >> 1) % 2] : low[(i >> 1) % 3]))
  const k = P.mutate ? Math.floor(n / (12 * P.mutate)) % 48 : 0
  for (let j = 0; j < k; j++) c[Math.floor(rnd(s, j, 2) * 12)] = Math.floor(rnd(s, j, 3) * 6)
  return c
}

function phase(t, P) {
  const L = Math.round(P.lock) * 12
  const T = Math.round(P.drift) * 12
  const k = Math.floor(t / (L + T))
  const u = t - k * (L + T)
  return u < L ? k : k + smooth((u - L) / T)
}

const ADD = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2].flatMap((g) => [0, 1].flatMap(() => Array.from({ length: g }, (_, i) => i)))
const ACC = [1, 0.66, 0.78, 0.68, 0.86, 0.66, 0.93, 0.66, 0.8, 0.7, 0.84, 0.72]
const PERIOD = [1, 701, 977, 1259, 863, 1103, 1511, 1301]

function presence(v, t, P) {
  if (!P.auto || v === 0) return 1
  return clamp01(0.65 + 1.4 * Math.sin((2 * Math.PI * t) / PERIOD[v] - 1.4 + (v < 3 ? 0 : v * 1.7)))
}

function feel(e, P, H) {
  const { human: h, breath: b } = P
  const v = e.voice
  const r = (j) => rnd(Math.round(P.seed) + j, Math.round(e.t * 96), v) * 2 - 1
  const C = H.length * 16
  const wave = Math.pow(Math.sin((Math.PI * mod(e.t - v * 5, C)) / C), 1.5) || 0
  const tide = 0.5 - 0.5 * Math.cos((2 * Math.PI * e.t) / (C * 4))
  const swell = 1 - b * (1 - (0.25 + 0.85 * wave) * (0.6 + 0.55 * tide))
  const accent = 1 - h * (1 - ACC[mod(Math.floor(e.t), 12)])
  const vel = Math.max(0.02, e.vel * swell * accent * (1 + r(1) * 0.3 * h))
  return {
    ...e, vel,
    off: h * (0.09 * Math.sin(e.t / (23 + v * 7) + v * 2) + 0.08 * r(2)),
    cents: h * r(3) * 6,
    bright: Math.min(1.6, 0.25 + 1.4 * vel),
    soft: 1 + b * 3 * (1 - wave),
  }
}

// all events starting inside pulse [n, n+1)
export function planStep(params, n, harmony) {
  const P = { ...DEFAULTS, ...params }
  const H = harmony || ownHarmony(P)
  const ev = []
  const add = (t, dur, midi, vel, voice) => {
    const g = presence(voice, t, P)
    if (g > 0.03) ev.push({ t, dur, midi, vel: vel * g, voice })
  }
  const each = (step, fn) => {
    for (let k = Math.ceil(n / step - 1e-9); k * step < n + 1 - 1e-9; k++) fn(k, k * step)
  }
  const i = n % 12
  const c = cell(n, P)
  const note = (x, t) => tone(t, x, P, H)

  add(n, 1.6, note(c[i], n), i ? 0.6 : 0.8, 0)
  const s = Math.floor(n / 24) % 24
  const order = [...Array(12).keys()].sort((a, b) => rnd(P.seed, a, 4) - rnd(P.seed, b, 4))
  if (order.indexOf(i) < (s < 12 ? s + 1 : 23 - s)) add(n, 2, note(c[(i + 4) % 12], n), 0.5, 2)

  // drifter: its k-th note sounds where t + phase(t) = k
  for (let k = Math.max(0, Math.floor(n + phase(n, P)) - 1); k <= n + 2 + phase(n + 1, P); k++) {
    let t = k - phase(k, P)
    for (let j = 0; j < 6; j++) t = k - phase(t, P)
    if (t >= n && t < n + 1) add(t, 1.6, note(cell(k, P)[k % 12], t), 0.55, 1)
  }

  each(2, (k, t) => {
    const x = ADD[k % ADD.length]
    add(t, 2.4, note(x, t) + 12, x ? 0.4 : 0.6, 3)
  })
  each(4 / 3, (k, t) => add(t, 3, note([0, 2, 4, 2, 1, 3][k % 6], t) - 12, 0.4, 4))
  const lung = Math.sin((Math.PI * (n % 96)) / 96)
  for (const x of [1, 3, 5]) add(n, 0.9, note(x, n), 0.04 + 0.3 * lung * lung, 5)
  each(24, (k, t) => add(t, 23, note(0, t) - 24, 0.7, 6))
  const Q = H.length * 4
  each(Q, (k, t) => add(t, Q * 1.15, tone(t + Q / 2, [0, 2, 4, 1][k % 4], P, H) + (k % 4 === 3 ? 12 : 0), 0.5, 7))
  return ev.map((e) => feel(e, P, H))
}

// name -> [superdough sound, level make-up]
const SYNTH = {
  piano: ['piano', 0.9], marimba: ['marimba', 1], vibraphone: ['vibraphone', 0.8], kalimba: ['kalimba', 0.8],
  organ: ['triangle', 0.3], pluck: ['sawtooth', 0.25], epiano: ['sine', 0.4], mallet: ['sine', 0.4],
  blip: ['square', 0.18], sub: ['sine', 0.5], pad: ['sawtooth', 0.2],
}

export function voiceHap(e, P, id, gain, sec) {
  const name = SOUNDS[Math.round(id)] || 'piano'
  const [s, makeup] = SYNTH[name]
  const f = 440 * 2 ** ((e.midi - 69) / 12)
  const top = 120 * Math.pow(133, P[`${VOICES[e.voice]}_cut`])
  const lpf = (mult) => Math.min(top, f * mult)
  const dur = e.dur * sec
  const hap = {
    s, note: e.midi + e.cents / 100, gain: gain * makeup, pan: PAN[e.voice],
    attack: 0.004 * e.soft, release: 0.5, lpf: top,
    room: P.room, delay: P.delay, delaytime: 3 * sec, delayfeedback: 0.38,
  }
  if (name === 'piano') hap.release = 1.1
  if (name === 'piano' || name === 'vibraphone') hap.lpf = lpf(4 + 14 * e.bright)
  if (name === 'organ') Object.assign(hap, { attack: 0.05 * e.soft, release: 0.3 })
  if (name === 'pluck') Object.assign(hap, { lpf: lpf(1.6), lpenv: 2.4 * e.bright, lpdecay: 0.12, lpsustain: 0, lpq: 3, decay: 0.4, sustain: 0.1 })
  if (name === 'epiano' || name === 'mallet') {
    const ep = name === 'epiano'
    Object.assign(hap, { fmh: ep ? 1 : 3.5, fmi: (ep ? 1.3 : 1.6) * e.bright, fmdecay: 0.25, fmsustain: 0.1, decay: ep ? 1.1 : 0.4, sustain: 0 })
  }
  if (name === 'blip') Object.assign(hap, { lpf: lpf(2), lpenv: 1, lpdecay: 0.05, lpsustain: 0, lpq: 5, decay: 0.15, sustain: 0, release: 0.15 })
  if (name === 'sub') Object.assign(hap, { attack: 0.06, lpf: lpf(2.5) })
  if (name === 'pad') Object.assign(hap, { attack: Math.min(0.5 * e.soft, dur * 0.6), release: 1.2, lpf: lpf(1.5), lpattack: dur * 0.55, lpenv: 1.7 * e.bright, lpsustain: 0.4, lprelease: 1 })
  return hap
}

// equal-power crossfade; silent layers are skipped; bass and swell never double
export function layers(e, P, sec) {
  const v = VOICES[e.voice]
  const base = e.vel * P[`${v}_vol`] * P.vol
  if (!(base > 0.001)) return []
  if (v === 'swell') return [voiceHap(e, P, P.swell_el, base, sec)]
  if (v === 'bass') return [voiceHap(e, P, P.mix >= 0.5 ? P.bass_el : P.bass_ac, base, sec)]
  const out = []
  if (P.mix < 0.97) out.push(voiceHap(e, P, P[`${v}_ac`], base * Math.cos((P.mix * Math.PI) / 2), sec))
  if (P.mix > 0.03) out.push(voiceHap(e, P, P[`${v}_el`], base * Math.sin((P.mix * Math.PI) / 2), sec))
  return out
}

const publicState = (P, bar, owner) => {
  const k = KEYS[Math.round(P.mood)] || KEYS[0]
  const tr = Math.round(P.trans)
  const root = mod(k.root + tr, 12)
  const pool = ownHarmony(P).at(bar)
  const scalePcs = k.steps.map((x) => mod(root + x, 12))
  return {
    bar, key: { root, mode: k.mode }, scale: { id: k.mode, root, steps: k.steps.slice() },
    chord: { bar, root: pool[0] % 12, bass: pool[0] % 12, pcs: [...new Set(pool.map((m) => m % 12))], scalePcs },
    source: 'minimalist', owner, leader: true,
  }
}

export function makeMinimalist({ core, mini }) {
  const { pure, signal, silence, stack } = core
  const m = mini.m || mini.mini
  const asPat = (v, def) => (v == null ? pure(def) : typeof v.fmap === 'function' ? v : pure(Number(v)))

  const minimalist = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const owner = String(o.label || 'mini.machine')
    const bus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const role = initialNum(o.harmonyRole, 0) // 0 auto, 1 lead, 2 follow, 3 free
    const hasLeader = !!getBus(bus + '.state')
    const lead = shouldLead({ selfCall: 'minimalist', role, hasLeader })
    const follow = role === 2 || (role === 0 && !lead)
    let all = signal(() => ({}))
    for (const k of Object.keys(DEFAULTS)) {
      all = all.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(asPat(o[k], DEFAULTS[k]))
    }
    if (lead) {
      const bars = m('1').withHap((h) => h.withValue(() => Math.floor(h.whole.begin.valueOf() + 1e-9)))
      const state = bars.fmap((bar) => (P) => pure(publicState(P, bar, owner))).appLeft(all).squeezeJoin()
      publishHarmonyState(bus, state, { owner, role: 'lead', source: 'minimalist' })
    }
    const grid = m('1*16').withHap((h) => h.withValue(() => Math.round(h.whole.begin.valueOf() * 16)))
    const event = (n) => (P) => {
      const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
      const sec = 1 / ((cps > 0 ? cps : 104 / 240) * 16)
      const H = follow ? followHarmony(P, bus) : ownHarmony(P)
      const pats = []
      for (const e of planStep(P, n, H)) {
        // humanized onset inside the step; clip restores the planned length
        const at = Math.max(0, Math.min(0.95, e.t - n + e.off))
        for (const hap of layers(e, P, sec)) pats.push(pure({ ...hap, clip: e.dur / (1 - at) }).compress(at, 1))
      }
      return pats.length ? stack(...pats) : silence
    }
    return grid.fmap(event).appLeft(all).squeezeJoin().label(owner)
  }
  minimalist.defaults = DEFAULTS
  minimalist.params = MINIMALIST_PARAMS
  return minimalist
}
