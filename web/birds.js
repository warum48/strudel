// BIRDS - a bird complex instrument for STRUDEX, from a quiet garden to a hostile sky.
// Also usable as an external instrument (INSTRUMENT export below).
//
//   $: birds({ label: 'birds.main', mood: slider(0.15, 0, 1, 0.01), ... })
//
// mood drives everything: with scene = Auto it picks the scenes, and in any scene
// it lowers and roughens the voices. Native Strudel synths only (no samples, no
// worklets). Seeded: same sliders = same birds.

export const INSTRUMENT = { call: 'birds', title: 'Birds', group: 'birds', inst: 'main', export: 'makeBirds' }

const N = 32
const HEAD = 2.5
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const hash = (...v) => {
  let h = 2166136261
  for (const x of v) {
    h = Math.imul(h ^ (Math.floor(x) | 0), 16777619)
    h ^= h >>> 13
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const SCENES = ['Auto', 'Garden', 'Forest', 'Night owls', 'Lake mist', 'Seashore', 'Jungle', 'Dawn chorus', 'Crows gather', 'Attack', 'Giants']
const SONGS = ['Nightingale', 'Blackbird', 'Tit', 'Sparrow', 'Warbler', 'Canary', 'Oriole', 'Parrot']
const CALLS = ['Auto', 'Cuckoo', 'Owl', 'Dove', 'Woodpecker', 'Koel', 'Loon']
const PREY = ['Auto', 'Crow', 'Raven', 'Eagle', 'Gull', 'Night shriek', 'Giant']

// [song, calls, flock, predators, wings, wind, preferred call, preferred predator]
const MIX = [
  null,
  [1.0, 0.5, 0.6, 0, 0.15, 0.4, 3, 0],
  [1.1, 1.2, 0.4, 0.1, 0.25, 0.8, 1, 1],
  [0.05, 1.7, 0, 0.15, 0.3, 0.9, 2, 5],
  [0.35, 1.3, 0.15, 0.1, 0.4, 1.0, 6, 3],
  [0.15, 0.2, 0.3, 1.0, 0.5, 1.6, 6, 4],
  [1.4, 1.2, 1.0, 0.25, 0.4, 0.3, 5, 3],
  [1.7, 0.9, 1.8, 0.05, 0.5, 0.2, 1, 0],
  [0.1, 0.5, 0.7, 1.6, 1.0, 1.0, 2, 1],
  [0, 0.2, 2.0, 2.0, 2.0, 1.2, 4, 5],
  [0, 0.5, 0.2, 1.5, 1.4, 1.5, 6, 6],
]
// scene pools for Auto, calm to terrifying
const POOLS = [[1, 1, 4, 2], [2, 1, 4, 5], [6, 7, 2, 5], [7, 6, 3, 8], [3, 8, 8, 9], [8, 9, 10, 9]]

const p = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
const unit = (key, def) => p(key, def, 0, 1, 0.01)
const level = (key, def) => p(key, def, 0, 1.6, 0.01)
const pick = (key, def, list) => p(key, def, 0, list.length - 1, 1, list)

export const BIRDS_PARAMS = [
  p('vol', 0.8, 0, 1.5, 0.01), unit('mood', 0.15), pick('scene', 0, SCENES), p('seed', 7, 0, 99, 1),
  unit('dens', 0.45), p('pitch', 0, -12, 12, 1), unit('distance', 0.4),
  // singers
  pick('bird_a', 0, SONGS), pick('bird_b', 1, SONGS), unit('sing', 0.6), unit('answer', 0.5), unit('ornament', 0.5), level('song_vol', 0.8),
  // calls
  pick('call', 0, CALLS), unit('calls', 0.45), level('call_vol', 0.8),
  // flock and wings
  unit('flock', 0.4), unit('wings', 0.3), level('flock_vol', 0.7),
  // predators
  pick('beast', 0, PREY), unit('menace', 0.5), unit('rasp', 0.5), level('beast_vol', 0.8),
  // air and space
  unit('wind', 0.35), unit('width', 0.8), unit('room', 0.4), p('room_size', 5, 1, 9, 0.1), unit('echo', 0.2),
]
// short human labels for the TONE knob column
const LABELS = {
  vol: 'Volume', mood: 'Mood', scene: 'Scene', seed: 'Seed', dens: 'Density', pitch: 'Pitch', distance: 'Distance',
  bird_a: 'Bird A', bird_b: 'Bird B', sing: 'Singing', answer: 'Answering', ornament: 'Ornaments', song_vol: 'Song level',
  call: 'Call', calls: 'Calls', call_vol: 'Call level',
  flock: 'Flock', wings: 'Wings', flock_vol: 'Flock level',
  beast: 'Predator', menace: 'Menace', rasp: 'Rasp', beast_vol: 'Beast level',
  wind: 'Wind', width: 'Width', room: 'Room', room_size: 'Room size', echo: 'Echo',
}
for (const q of BIRDS_PARAMS) q.label = LABELS[q.key]
const DEFAULTS = Object.fromEntries(BIRDS_PARAMS.map((q) => [q.key, q.def]))
const idx = (v, list) => clamp(Math.round(v), 0, list.length - 1)

function sceneAt(P, bar, salt) {
  const s = idx(P.scene, SCENES)
  if (s) return s
  const pool = POOLS[Math.round(clamp(P.mood, 0, 1) * (POOLS.length - 1))]
  return pool[Math.floor(hash(P.seed, salt, 1, Math.floor(bar / 8)) * pool.length)]
}

export function planBar(P, bar, salt = 0) {
  const slots = Array.from({ length: N }, () => [])
  const stepS = P.stepS || 3 / N
  const barS = stepS * N
  const scene = sceneAt(P, bar, salt)
  const [mSong, mCall, mFlock, mPrey, mWing, mWind, favCall, favPrey] = MIX[scene]
  const mood = clamp(P.mood, 0, 1)
  const r = (tag, i = 0) => hash(P.seed, salt, tag, bar, i)
  // chance that a layer speaks in this bar
  const on = (tag, amount, mix) => amount > 0 && mix > 0 && r(tag) < clamp(amount * mix * (0.3 + P.dens * 1.3), 0, 1)
  const wide = (x) => clamp(0.5 + (x - 0.5) * P.width, 0, 1)
  const low = P.pitch - mood * 4

  // t and dur are in seconds, so calls keep their natural speed at any tempo
  const ev = (t, dur, e, far = 0, echo = false) => {
    if (t < 0 || t >= barS) return
    const x = t / stepS
    const i = Math.floor(x)
    const late = Math.min(0.95, x - i)
    const o = { attack: 0.008, sustain: 0.8, release: 0.03, decay: dur * 0.5, ...e }
    o.gain = o.g * P.vol * HEAD * (1 - far * 0.65)
    delete o.g
    o.clip = dur / stepS
    o.pan = wide(o.pan ?? 0.5)
    o.cutoff = Math.min(o.cutoff ?? 14000, 14000 - far * 10500)
    o.room = clamp(P.room * (0.6 + far), 0, 1)
    o.roomsize = P.room_size
    if (echo && P.echo > 0.01) Object.assign(o, { delay: P.echo * 0.7, delaytime: 0.37, delayfeedback: 0.35, orbit: 'echo' })
    slots[i].push({ e: o, late })
  }
  // one swept syllable: glides from (note + from) into note
  const chirp = (t, dur, note, from, g, pan, far, extra = {}) =>
    ev(t, dur, { s: 'sine', note, penv: -from, pattack: dur * 0.85, psustain: 1, panchor: 1, g, pan, ...extra }, far, true)
  const noise = (t, dur, f, q, g, pan, far = 0, extra = {}) =>
    ev(t, dur, { s: 'white', bandf: f, bandq: q, g, pan, ...extra }, far)

  // ---------------- singers: a phrase, sometimes answered
  // each: (t, k, seedling, pan, far) -> seconds used
  const orn = P.ornament
  const SONG = [
    (t, k, h, pan, far) => { // nightingale: whistles, then a run
      if (h < 0.45) { chirp(t, 0.22, 91 + low + Math.floor(h * 14), -3, 0.3, pan, far); return 0.34 }
      const n = 3 + Math.floor(h * 8 * orn)
      for (let j = 0; j < n; j++) chirp(t + j * 0.075, 0.055, 94 + low + Math.floor(h * 6), 7, 0.24, pan, far)
      return n * 0.075 + 0.1
    },
    (t, k, h, pan, far) => { // blackbird: fluty slides
      chirp(t, 0.26, 84 + low + Math.floor(h * 10), h < 0.5 ? -5 : 4, 0.34, pan, far, { s: 'triangle', vib: 9, vibmod: 0.3 * orn })
      return 0.3
    },
    (t, k, h, pan, far) => { // tit: two-note see-saw
      chirp(t, 0.09, 101 + low, 1, 0.22, pan, far); chirp(t + 0.14, 0.11, 96 + low, 1, 0.22, pan, far); return 0.34
    },
    (t, k, h, pan, far) => { // sparrow: dry chirps
      chirp(t, 0.05, 92 + low + Math.floor(h * 5), -9, 0.24, pan, far, { fm: 0.7 + mood, fmh: 1.5 }); return 0.13 + h * 0.15
    },
    (t, k, h, pan, far) => { // warbler: fast trill
      const n = 5 + Math.floor(orn * 9)
      for (let j = 0; j < n; j++) chirp(t + j * 0.048, 0.035, 98 + low + (j % 2) * 3 + Math.floor(j / 4), -4, 0.18, pan, far)
      return n * 0.048 + 0.18
    },
    (t, k, h, pan, far) => { // canary: rolling vibrato
      chirp(t, 0.42, 95 + low + Math.floor(h * 7), 3, 0.2, pan, far, { vib: 22 + h * 8, vibmod: 0.6 + orn * 1.6 }); return 0.5
    },
    (t, k, h, pan, far) => { // oriole: liquid arc
      chirp(t, 0.16, 86 + low + Math.floor(h * 8), -7, 0.32, pan, far, { fm: 0.25, fmh: 2, penv: 7, pattack: 0.07, pdecay: 0.09, psustain: 0, panchor: 0 }); return 0.22
    },
    (t, k, h, pan, far) => { // parrot: nasal squawk
      chirp(t, 0.18, 74 + low + Math.floor(h * 9), -8, 0.2, pan, far, { s: 'sawtooth', fm: 1.5 + mood * 3, fmh: 1.41, bandf: 2600, bandq: 2 }); return 0.3
    },
  ]
  const phrase = (vi, t, notes, pan, tag, far) => {
    for (let k = 0; k < notes && t < barS - 0.1; k++) t += SONG[vi](t, k, r(tag, k), pan, far)
    return t
  }
  if (on(10, P.sing, mSong * 1.2)) {
    const far = clamp(P.distance + (r(11) - 0.5) * 0.4, 0, 1)
    const len = 3 + Math.floor(r(12) * 4 * (0.4 + P.dens))
    const end = phrase(idx(P.bird_a, SONGS), r(13) * barS * 0.35, len, 0.2 + r(14) * 0.2, 100, far)
    if (r(15) < P.answer) phrase(idx(P.bird_b, SONGS), end + 0.25 + r(16) * 0.4, Math.max(2, len - 1), 0.65 + r(17) * 0.25, 200, clamp(far + 0.25, 0, 1))
  }

  // ---------------- calls: cuckoo, owl, dove, woodpecker, koel, loon
  if (on(20, P.calls, mCall * 0.8)) {
    const kind = idx(P.call, CALLS) || (r(21) < 0.65 ? favCall : 1 + Math.floor(r(22) * 6))
    const t = r(23) * barS * 0.3
    const pan = 0.15 + r(24) * 0.7
    const far = clamp(P.distance + 0.15, 0, 1)
    const n = low * 0.5
    if (kind === 1) for (let j = 0; j < 2; j++) { chirp(t + j * 1.1, 0.2, 77 + n, 0.3, 0.45, pan, far); chirp(t + j * 1.1 + 0.3, 0.34, 73 + n, 0.5, 0.45, pan, far) }
    if (kind === 2) [[0, 0.45], [0.75, 0.16], [0.97, 0.16], [1.25, 0.7]].forEach(([at, d]) => chirp(t + at, d, 64 + n, -1.5, 0.55, pan, far, { attack: 0.07, release: 0.12, vib: 6, vibmod: 0.12 }))
    if (kind === 3) [[0, 0.3], [0.4, 0.6], [1.15, 0.3]].forEach(([at, d], j) => chirp(t + at, d, 70 + n + (j === 1 ? 2 : 0), -1, 0.4, pan, far, { attack: 0.08, vib: 13, vibmod: 0.35 }))
    if (kind === 4) for (let j = 0; j < 16; j++) noise(t + j * (0.055 - j * 0.0008), 0.014, 1250, 14, 1.3 * (1 - j / 24), pan, far, { attack: 0.001 })
    if (kind === 5) for (let j = 0; j < 4; j++) chirp(t + j * 0.55, 0.3, 80 + n + j * (1 + mood), -5, 0.36, pan, far, { s: 'triangle' })
    if (kind === 6) { chirp(t, 0.5, 76 + n, -5, 0.38, pan, far, { attack: 0.08 }); chirp(t + 0.55, 1.2, 81 + n, -3, 0.38, pan, far, { attack: 0.05, release: 0.3, vib: 5, vibmod: 0.45 }) }
  }

  // ---------------- flock: many small voices, and wings
  if (P.flock > 0 && mFlock > 0) {
    const count = Math.floor(P.flock * mFlock * (6 + P.dens * 22))
    for (let j = 0; j < count; j++) {
      const h = r(30, j)
      chirp(r(31, j) * barS, 0.025 + h * 0.05, 93 + low + Math.floor(h * 15), r(32, j) < 0.5 ? -6 : 5,
        0.07 * P.flock_vol, r(33, j), clamp(P.distance + r(34, j) * 0.5, 0, 1))
    }
  }
  if (on(40, P.wings, mWing)) {
    const t = r(41) * barS * 0.6
    const flaps = 7 + Math.floor(r(42) * 10)
    const rate = scene === 10 ? 0.34 : 0.07 + r(43) * 0.05
    const dir = r(44) < 0.5 ? 1 : -1
    for (let j = 0; j < flaps; j++) {
      const swell = Math.sin((Math.PI * (j + 0.5)) / flaps)
      noise(t + j * rate, rate * 0.6, scene === 10 ? 260 : 900 + swell * 700, 1.2, (scene === 10 ? 1.1 : 0.5) * swell * P.flock_vol,
        0.5 + dir * (j / flaps - 0.5), 0, { attack: rate * 0.2 })
    }
  }

  // ---------------- predators: crow, raven, eagle, gull, night shriek, giant
  const rough = P.rasp * (0.5 + mood)
  const throat = (t, dur, note, from, g, pan, far, f, extra = {}) => {
    chirp(t, dur, note, from, g, pan, far, { s: 'sawtooth', fm: 1 + rough * 4, fmh: 1.07, bandf: f, bandq: 2.2, ...extra })
    if (rough > 0.3) noise(t, dur * 0.8, f * 1.3, 3, g * rough * 0.9, pan, far, { attack: 0.02 })
  }
  const beast = (tag, gainK) => {
    const kind = idx(P.beast, PREY) || (r(tag) < 0.7 && favPrey ? favPrey : 1 + Math.floor(r(tag + 1) * (mood > 0.75 ? 6 : 4)))
    const t = r(tag + 2) * barS * 0.55
    const pan = r(tag + 3)
    const far = clamp(P.distance * (1.1 - mood * 0.7) + (r(tag + 4) - 0.5) * 0.4, 0, 1)
    const g = P.beast_vol * gainK
    const reps = 1 + Math.floor(r(tag + 5) * (1.5 + P.menace * 3))
    if (kind === 1) for (let j = 0; j < reps; j++) throat(t + j * 0.42, 0.24, 62 + low, 5, 0.6 * g, pan, far, 1500)
    if (kind === 2) for (let j = 0; j < reps; j++) throat(t + j * 0.62, 0.4, 50 + low, 4, 0.7 * g, pan, far, 800, { vib: 28, vibmod: 0.8 })
    if (kind === 3) throat(t, 1.1, 91 + low, 7, 0.3 * g, pan, far, 3200, { fm: 0.5 + rough, vib: 24, vibmod: 0.7, release: 0.3 })
    if (kind === 4) for (let j = 0; j < reps + 2; j++) chirp(t + j * 0.27, 0.2, 86 + low - j * 0.7, -6, 0.22 * g, pan, far, { s: 'sawtooth', fm: 0.6 + rough, fmh: 2, bandf: 2300, bandq: 1.5 })
    if (kind === 5) throat(t, 0.8, 84 + low, -14, 0.34 * g, pan, far, 2400, { fmh: 1.41, vib: 36, vibmod: 1.5 })
    if (kind === 6) {
      throat(t, 1.8, 38 + low, -12, 0.9 * g, pan, far, 620, { fmh: 0.51, attack: 0.12, release: 0.5, vib: 17, vibmod: 1.2 })
      throat(t + 0.08, 1.5, 63 + low, -17, 0.35 * g, 1 - pan, far, 1900, { fmh: 1.41, release: 0.4 })
    }
  }
  const threat = P.menace * (0.25 + mood * 1.3)
  if (on(50, threat, mPrey)) beast(51, 1)
  if (on(60, threat * mood, mPrey)) beast(61, 0.7)
  if (on(70, (threat * (mood - 0.55)) * 2, mPrey)) beast(71, 0.6)

  // ---------------- air: wind, leaves, and a low dread tone when the sky turns
  if (P.wind > 0) {
    const g = P.wind * mWind * 0.4
    noise(0, barS * 1.15, 320 + r(80) * 500 - mood * 120, 0.8, g, 0.25, 0, { s: 'pink', attack: barS * 0.4, release: barS * 0.4 })
    noise(barS * 0.45, barS, 1400 + r(81) * 2200, 1.5, g * 0.25, 0.8, 0.2, { s: 'pink', attack: barS * 0.45, release: barS * 0.4 })
    if (mood > 0.6) ev(0, barS, { s: 'sine', note: 31 + P.pitch * 0.25, fm: 0.8, fmh: 0.503, g: (mood - 0.6) * P.wind * 0.5, attack: barS * 0.4, release: barS * 0.5 })
  }
  return { scene, slots }
}

export function makeBirds({ core, mini }) {
  const { pure, stack, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (v, def) => (v == null ? pure(def) : typeof v.fmap === 'function' ? v : pure(Number(v)))

  const birds = (opts = {}) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 80)
    const stepS = 240 / bpm / N
    const salt = Number(opts.salt) || 0
    const orbit = Number(opts.orbit) || 12
    const keys = Object.keys(DEFAULTS)
    let acc = signal(() => ({}))
    for (const k of keys) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(asPat(opts[k], DEFAULTS[k]))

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
    const slot = ({ bar, i }, P) => {
      const hits = plan(P, bar).slots[i]
      if (!hits.length) return silence
      return stack(...hits.map(({ e, late }) => {
        const v = { ...e, orbit: e.orbit === 'echo' ? orbit + 1 : orbit }
        return late > 0.001 ? pure({ ...v, clip: v.clip / (1 - late) }).compress(late, 1) : pure(v)
      }))
    }
    const grid = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * N) }))
    })
    return grid.fmap((info) => (P) => slot(info, P)).appLeft(acc).squeezeJoin()
      .label(String(opts.label || 'birds.main'))
  }
  birds.defaults = DEFAULTS
  birds.params = BIRDS_PARAMS
  return birds
}
