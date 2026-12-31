// Math engine for Techno Phrase: nothing is prerecorded.
// 1. seed motif: onsets drawn by metric weight, pitches by harmonic gravity
// 2. development: transpose along the scale, invert, rotate
// 3. form: bar order from the Thue-Morse sequence, turnaround on the last bar
// 4. selection: the best of CANDIDATES themes by score()
// Same settings give the same line. Steps use the riff format of techno-phrase.
import { clamp, hash4 } from './pure.js'

const METRIC = [4, 0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0]
const CANDIDATES = 48
// scale: semitones inside one octave; stable tones attract strong steps
const STYLE = [
  { name: 'acid', scale: [0, 1, 3, 5, 7, 8, 10], notes: 10, leap: 0.3, hold: 0.1 },
  { name: 'rave', scale: [0, 1, 3, 5, 6, 7, 10], notes: 7, leap: 0.3, hold: 0.45 },
  { name: 'breaks', scale: [0, 3, 5, 6, 7, 10], notes: 8, leap: 0.4, hold: 0.2 },
  { name: 'hypno', scale: [0, 3, 5, 7, 8, 10], notes: 8, leap: 0.12, hold: 0.15 },
  { name: 'dark', scale: [0, 1, 3, 6, 7, 8], notes: 9, leap: 0.22, hold: 0.25 },
]
const STABLE = [0, 7, 3, 10]

const mod = (a, n) => ((a % n) + n) % n
const semiOf = (deg, scale) => scale[mod(deg, scale.length)] + 12 * Math.floor(deg / scale.length)
// keep the line between the root and a twelfth above it, folding by octaves
const fold = (semi) => (semi < 0 ? mod(semi, 12) : semi > 19 ? 12 + mod(semi, 12) : semi)
const isStable = (semi) => STABLE.includes(mod(semi, 12))
const nearestStable = (deg, scale) => {
  for (let d = 0; d < scale.length; d++) {
    if (isStable(semiOf(deg - d, scale))) return deg - d
    if (isStable(semiOf(deg + d, scale))) return deg + d
  }
  return 0
}

// One bar of { on, deg } built from a half bar motif and its transform.
function candidate(q, k) {
  const st = STYLE[q.style]
  const rnd = (tag, i) => hash4(q.seed * 977 + k, tag + q.style * 100, i, 0)
  const half = clamp(Math.round((st.notes * (0.5 + q.dens)) / 2), 2, 7)
  // weighted sampling without replacement over 8 steps
  const keys = METRIC.slice(0, 8).map((w, i) => {
    const weight = (1 - q.sync) * (w + 0.35) + q.sync * (4.35 - w) * 0.6
    return { i, key: i === 0 ? 2 : Math.pow(rnd(1, i), 1 / weight) }
  })
  const onsets = keys.sort((a, b) => b.key - a.key).slice(0, half).map((x) => x.i)
  let deg = 0
  const motif = Array.from({ length: 8 }, (_, i) => {
    if (!onsets.includes(i)) return null
    if (i > 0) {
      const leap = rnd(2, i) < st.leap
      const size = leap ? 3 + Math.floor(rnd(3, i) * 4) : rnd(3, i) < 0.35 ? 0 : 1
      const dir = rnd(4, i) < clamp(0.5 + deg * 0.09, 0.1, 0.9) ? -1 : 1
      deg += dir * size
      if (METRIC[i] >= 2) deg = nearestStable(deg, st.scale)
    }
    return deg
  })
  const op = Math.floor(rnd(5, 0) * 4)
  const shift = rnd(6, 0) < 0.5 ? 2 : -2
  const second = motif.map((d, i) => {
    if (op === 1) return d == null ? null : d + shift                 // sequence
    if (op === 2) return d == null ? null : -d                        // inversion
    if (op === 3) return motif[mod(i - 2, 8)]                         // rotation
    return i === 7 && rnd(7, 0) < 0.7 ? Math.floor(rnd(8, 0) * 7) : d // repeat
  })
  return [...motif, ...second]
}

export function score(bar, q) {
  const st = STYLE[q.style]
  const semis = bar.map((d) => (d == null ? null : fold(semiOf(d, st.scale))))
  const played = semis.filter((x) => x != null)
  const target = st.notes * (0.5 + q.dens)
  const classes = new Set(played.map((x) => mod(x, 12))).size
  const jumps = played.slice(1).map((x, i) => Math.abs(x - played[i]))
  const leaps = jumps.filter((j) => j >= 7).length
  const strong = semis.filter((x, i) => x != null && METRIC[i] >= 2)
  const stable = strong.filter(isStable).length / Math.max(1, strong.length)
  let same = 0
  for (let i = 0; i < 8; i++) if ((bar[i] == null) === (bar[i + 8] == null)) same++
  const range = Math.max(...played) - Math.min(...played)
  return (
    -Math.abs(played.length - target) * 0.5
    - Math.abs(classes - 4) * 0.6
    - Math.abs(leaps - 2) * 0.35
    - Math.abs(same / 8 - 0.8) * 3
    - Math.max(0, range - 19) * 0.25
    + stable * 2
  )
}

const cache = new Map()
export function theme(q) {
  const id = [q.seed, q.style, q.dens.toFixed(2), q.sync.toFixed(2)].join(':')
  let best = cache.get(id)
  if (best) return best
  let top = -Infinity
  for (let k = 0; k < CANDIDATES; k++) {
    const c = candidate(q, k)
    const v = score(c, q)
    if (v > top) { top = v; best = c }
  }
  if (cache.size > 200) cache.clear()
  cache.set(id, best)
  return best
}

const popOdd = (n) => { let c = 0; for (let x = n; x; x >>= 1) c ^= x & 1; return c }

export function mathBar(q, at, len) {
  const st = STYLE[q.style]
  const degs = theme(q).slice()
  const answer = popOdd(at) === 1
  const last = len > 1 && at === len - 1
  if (answer) {
    // same head, the tail moves and comes home
    const by = hash4(q.seed, 40, q.style, 0) < 0.5 ? 2 : -1
    for (let i = 8; i < 16; i++) if (degs[i] != null) degs[i] += by
    for (let i = 15; i >= 8; i--) if (degs[i] != null) { degs[i] = nearestStable(0, st.scale); break }
  }
  // ruler sequence: bars 4, 8, 16 change more than bar 2
  let rank = 0
  for (let x = at + 1; x % 2 === 0; x /= 2) rank++
  if (rank >= 2) {
    for (let i = 4; i < 16; i += 2) {
      if (degs[i] != null && hash4(q.seed, 41, at, i) < q.variation * 0.3 * rank) degs[i] += st.scale.length
    }
  }
  if (last && q.variation > 0.15) {
    const dir = hash4(q.seed, 42, at, 0) < 0.5 ? -1 : 1
    for (let i = 12; i < 16; i++) degs[i] = dir * (i - 11) + (dir < 0 ? st.scale.length : 0)
  }
  const steps = degs.map((d, i) => {
    if (d == null) return { on: false, hold: false }
    return { on: true, hold: false, semi: fold(semiOf(d, st.scale)), acc: false, slide: false, ghost: false }
  })
  for (let i = 0; i < 16; i++) {
    const n = steps[i]
    if (!n.on) continue
    // accents fall on off beat jumps
    const prev = steps.slice(0, i).reverse().find((x) => x.on && x.semi != null)
    n.acc = i === 0 || (METRIC[i] < 2 && !!prev && Math.abs(n.semi - prev.semi) >= 5)
    // slide where tension resolves between neighbouring steps
    if (i > 0 && steps[i - 1].on) n.slide = !isStable(steps[i - 1].semi) && isStable(n.semi)
    if (i < 15 && !steps[i + 1].on && hash4(q.seed, 43, i, 0) < st.hold) steps[i + 1] = { on: false, hold: true }
  }
  return { steps, role: (answer ? 'B' : 'A') + (last ? ' turn' : '') }
}

// Filter gesture: sines of 1, 2, 4 and 8 bars, amplitude falling with rate.
export function fractalFilter(bar, step, seed) {
  const t = bar + step / 16
  let v = 0
  for (let o = 0; o < 4; o++) {
    const period = 1 << o
    v += Math.sin(2 * Math.PI * (t / period + hash4(seed, 50, o, 0))) * (0.2 + 0.2 * o)
  }
  return v
}
