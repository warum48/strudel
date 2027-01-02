// Sakamoto Machine: $: sakamoto({ label: 'sakamoto.machine', vol: slider(0.8, 0, 1.5, 0.01) })
// Suspended two-hand piano chords chosen by voice leading (held common tones,
// near-still top voice, bass moving by seconds and thirds). Leads or follows
// the Harmony Bus.
import { HARMONY_BUS, ROLE_OPTIONS, mod12, readActiveHarmony, publishHarmonyState, initialNum, stepsForMode } from './harmony-bus.js'
import { shouldLead } from './composer-election.js'
import { getBus } from './cv-bus.js'

const PIANO = 'https://raw.githubusercontent.com/felixroos/dough-samples/main/piano.json'
export const SAKAMOTO_ORBITS = [9, 10, 11]

const P = (key, def, min, max, step, label, options) => ({ key, def, min, max, step, label, ...(options ? { options } : {}) })
export const SAKAMOTO_PARAMS = [
  P('vol', 0.8, 0, 1.5, 0.01, 'Volume'),
  P('harmonyRole', 0, 0, 3, 1, 'Role', ROLE_OPTIONS),
  P('root', 2, 0, 11, 1, 'Root'),
  P('keep', 0.3, 0, 1, 0.01, 'Stay in key'),
  P('tense', 0.55, 0, 1, 0.01, 'Tension'),
  P('slow', 3, 2, 6, 1, 'Chord bars'),
  P('arps', 0.25, 0, 1, 0.01, 'Arpeggios'),
  P('roll', 0.4, 0, 1, 0.01, 'Arp speed'),
  P('dens', 0.5, 0, 1, 0.01, 'Answers'),
  P('ring', 9, 3, 16, 0.5, 'Ring'),
  P('bright', 5200, 1200, 9000, 100, 'Bright'),
  P('space', 0.7, 0, 1, 0.01, 'Space'),
  P('seed', 1, 1, 99, 1, 'Seed'),
  P('haze_vol', 1, 0, 3, 0.01, 'Haze'),
  P('haze_cut', 900, 200, 6000, 50, 'Haze cut'),
  P('haze_dirt', 0.12, 0, 0.8, 0.01, 'Haze dirt'),
  P('grain_vol', 0.6, 0, 2, 0.01, 'Grains'),
  P('hiss_vol', 0.4, 0, 2, 0.01, 'Tape'),
]

// semitones above the bass, open to tense; no dominant sevenths
const SHAPES = [
  [0, 7, 14, 19, 26], [0, 5, 10, 15, 20], [0, 7, 14, 16, 23], [0, 10, 15, 17, 22], [0, 7, 16, 18, 23],
  [0, 5, 10, 12, 17], [0, 7, 14, 15, 22], [0, 14, 16, 18, 21], [0, 7, 11, 12, 14], [0, 7, 8, 14, 15],
]
const MOVES = [-5, -4, -3, -2, -1, 1, 2, 3, 4]
const KEY = [0, 2, 4, 6, 7, 9, 11]

const frac = (x) => x - Math.floor(x)
const H = (seed, k, i = 0) => frac(Math.sin(k * 12.9898 + i * 78.233 + seed * 37.719) * 43758.5453)
const build = (root, shape) => {
  const low = 38 + mod12(root - 38)
  return { root: mod12(root), shape, notes: SHAPES[shape].map((x) => low + x) }
}

// Endless deterministic progression for one set of knob values.
const chains = new Map()
function chordAt(p, k) {
  const seed = p.seed
  const id = [seed, p.tense, p.keep, p.root].join('|')
  let chain = chains.get(id)
  if (!chain) {
    if (chains.size > 16) chains.clear()
    chains.set(id, (chain = [build(p.root, 2)]))
  }
  while (chain.length <= k) {
    const n = chain.length, prev = chain[n - 1]
    let best, bestScore = -1e9
    for (let c = 0; c < 40; c++) {
      const shape = Math.floor(H(seed, n, c) ** (1.6 - p.tense) * SHAPES.length)
      const next = build(prev.root + MOVES[Math.floor(H(seed, n, c + 50) * MOVES.length)], shape)
      const common = next.notes.filter((x) => prev.notes.some((y) => mod12(y) === mod12(x))).length
      const step = Math.abs(next.notes[4] - prev.notes[4])
      const outside = next.notes.filter((x) => !KEY.includes(mod12(x - p.root))).length
      const score = (common === 2 || common === 3 ? 3 : 0) + (step <= 2 ? 3 : -step / 3)
        + (shape === prev.shape ? 0.3 : 1) + H(seed, n, c + 100) * 2 - outside * p.keep * 2
        - (chain.slice(-6).some((q) => q.root === next.root) ? 2.5 : 0)
      if (score > bestScore) { bestScore = score; best = next }
    }
    chain.push(best)
  }
  return chain[k]
}

const followRoot = (st) => mod12(st.chord && Number.isFinite(Number(st.chord.root)) ? st.chord.root : st.key.root)
const signature = (st) => `${followRoot(st)}:${st.chord?.pcs?.join(',') || st.key.mode}`

// Our voicings on a leader's chord: only shapes that fit its scale and chord.
function followChord(p, st) {
  const root = followRoot(st)
  const keyRoot = mod12(st.key.root)
  const steps = st.scale?.steps || stepsForMode(st.key.mode)
  const allowed = new Set([...steps.map((i) => mod12(keyRoot + i)), ...(st.chord?.pcs || []).map(mod12)])
  const all = SHAPES.map((_, i) => build(root, i))
  const fits = all.filter((c) => c.notes.every((x) => allowed.has(mod12(x))))
  const pickFrom = (list) => list[Math.floor(H(p.seed, root, 5) ** (1.6 - p.tense) * list.length)]
  if (fits.length) return pickFrom(fits)
  const c = pickFrom(all)
  const notes = c.notes.filter((x) => allowed.has(mod12(x)))
  while (notes.length < 5) notes.push((notes[notes.length - 1] ?? c.notes[0]) + 12)
  return { ...c, notes }
}

// Chord starts in slots of `unit` bars; lengths wander by one around `slow`.
const grids = new Map()
function where(p, bar, unit) {
  const id = `${p.seed}|${p.slow}|${unit}`
  let marks = grids.get(id)
  if (!marks) {
    if (grids.size > 16) grids.clear()
    grids.set(id, (marks = [0]))
  }
  while (marks[marks.length - 1] <= bar) {
    const k = marks.length - 1
    marks.push(marks[k] + Math.max(2, p.slow + Math.floor(H(p.seed, k, 7) * 3) - 1) * unit)
  }
  let k = marks.length - 2
  while (marks[k] > bar) k--
  return { k, pos: bar - marks[k], len: marks[k + 1] - marks[k] }
}

function stateOf(chord, bar, owner) {
  const pcs = [...new Set(chord.notes.map(mod12))]
  const has = (i) => pcs.includes(mod12(chord.root + i))
  const mode = has(3) ? (has(8) ? 'aeolian' : 'dorian') : has(6) ? 'lydian' : has(10) ? 'mixolydian' : 'ionian'
  const quality = has(3) ? 'm' : has(4) ? 'maj' : 'sus2'
  return {
    bar, key: { root: chord.root, mode }, scale: { id: mode, root: chord.root, steps: stepsForMode(mode) },
    chord: { root: chord.root, quality, pcs, bass: chord.root, bar }, source: 'sakamoto', owner, leader: true,
  }
}

export function makeSakamoto({ core, mini }) {
  const { pure, signal, silence, stack, note, s, perlin, rand } = core
  const m = mini.m || mini.mini
  let loaded = false

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const sakamoto = (opts = {}) => {
    if (!loaded && globalThis.samples) { loaded = true; globalThis.samples(PIANO) }
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(opts.bpm) || (cps > 0 ? cps * 240 : 100)
    const barSec = 240 / bpm
    const unit = Math.max(1, Math.round(4 / barSec))
    const bus = typeof opts.harmonyBus === 'string' && opts.harmonyBus ? opts.harmonyBus : HARMONY_BUS
    const owner = String(opts.label || 'sakamoto.machine')
    const role = initialNum(opts.harmonyRole, 0)
    const hasLeader = !!getBus(bus + '.state')
    const leads = shouldLead({ selfCall: 'sakamoto', role, hasLeader })
    const follows = role === 2 || (role === 0 && !leads)

    let acc = signal(() => ({}))
    for (const { key, def } of SAKAMOTO_PARAMS) acc = acc.fmap((x) => (y) => ({ ...x, [key]: y })).appLeft(asPat(opts, key, def))
    const barGrid = m('1').withHap((h) => {
      const b = h.whole.begin.valueOf()
      return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
    })

    if (leads) {
      const statePat = barGrid.fmap((info) => (p) => pure(stateOf(chordAt(p, where(p, info.bar, unit).k), info.bar, owner)))
        .appLeft(acc).squeezeJoin()
      publishHarmonyState(bus, statePat, { owner, role: 'lead', source: 'sakamoto' })
    }

    return barGrid.fmap((info) => (p) => {
      const bar = info.bar
      const { k, pos, len } = where(p, bar, unit)
      const st = follows ? readActiveHarmony(bar, bus) : null
      const before = st && bar > 0 ? readActiveHarmony(bar - 1, bus) : null
      const ch = st ? followChord(p, st) : chordAt(p, k)
      const strike = pos === 0 || (st && (!before || signature(before) !== signature(st)))
      const R = (i) => H(p.seed, bar, i)

      // one sound at position a of this bar, held for `bars` bars
      const at = (a, midi, vel, bars) => {
        const e = note(pure(midi)).velocity(vel).compress(a, Math.min(1, a + 0.12))
        return bars ? e.clip(bars / 0.12) : e
      }
      const piano = [], haze = [], grain = []
      if (strike) {
        const arp = H(p.seed, k, 30) < p.arps
        const gap = (arp ? 0.05 + p.roll * 0.2 * (0.5 + H(p.seed, k, 9)) : 0.005) / barSec
        const split = arp && H(p.seed, k, 10) < 0.25 ? 0.9 / barSec : 0
        const a = R(8) * 0.1
        const hold = st ? unit * 2 : len
        ch.notes.forEach((n, i) => piano.push(at(Math.min(0.9, a + i * gap + (i > 1 ? split : 0)), n,
          i === 0 ? 0.42 : i === 4 ? 0.55 : 0.26 + 0.1 * H(p.seed, k, 11 + i), hold)))
      } else if (R(20) < p.dens / unit) {
        const high = ch.notes.slice(2).map((n) => n + 12).sort((x, y) => y - x)
        const j = Math.floor(R(21) * 2), a = 0.1 + R(22) * 0.4
        piano.push(at(a, high[j], 0.36, unit * 2))
        if (R(23) < 0.45) piano.push(at(a + 0.004, high[j + 1], 0.22, unit * 2))
        if (R(24) < 0.5) piano.push(at(a + 0.19, high[j + 1], 0.27, unit * 2))
      }
      for (const n of [ch.notes[0], ch.notes[1], ch.notes[4] + 12]) haze.push(at(0, n, 1, 1))
      if (R(4) < 0.18) {
        const start = R(5) * 0.6, step = (0.03 + R(6) * 0.16) / barSec
        const count = 2 + Math.floor(R(7) * 9)
        for (let i = 0; i < count; i++) {
          const a = Math.min(0.95, start + i * step)
          grain.push(at(a, 84 + mod12(ch.notes[i % 5]), 0.15 + 0.4 * R(110 + i)))
        }
      }

      const part = (list) => (list.length ? stack(...list) : silence)
      return stack(
        part(piano).s('piano').release(p.ring).gain(p.vol).lpf(p.bright)
          .orbit(SAKAMOTO_ORBITS[0]).room(p.space).roomsize(8),
        part(haze).s('triangle').attack(barSec * 0.5).release(3).lpf(p.haze_cut)
          .distort(p.haze_dirt).postgain(1 - p.haze_dirt * 0.6)
          .gain(0.035 * p.haze_vol * p.vol).pan(perlin.slow(9))
          .orbit(SAKAMOTO_ORBITS[1]).room(p.space).roomsize(10),
        part(grain).s('sine').decay(0.05).sustain(0).pan(rand).gain(0.25 * p.grain_vol * p.vol)
          .delay(0.5).delaytime(0.31).delayfeedback(0.6)
          .orbit(SAKAMOTO_ORBITS[2]).room(p.space).roomsize(6),
        s('pink').attack(barSec * 0.25).release(1).hpf(800 + R(40) * 3000)
          .gain(0.04 * p.hiss_vol * p.vol).orbit(SAKAMOTO_ORBITS[2]),
      )
    }).appLeft(acc).squeezeJoin().label(owner)
  }
  sakamoto.params = SAKAMOTO_PARAMS
  return sakamoto
}
