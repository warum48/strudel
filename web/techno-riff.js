// TECHNO RIFF generator for the STRUDEX panel.
//
// Encapsulated complex instrument: any track can add one lane
//
//   $: technoRiff({
//     label: 'riff.riff',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     dens: slider(0.62, 0, 1, 0.005),
//     // ...brain / stock-synth params, see TECHNO_RIFF_PARAMS
//   })
//
// The riff is generated, not written: a seeded loop (Turing Machine /
// shift-register idea) is built from a pseudo-random walk in a scale, gated by
// a soft Euclidean mask, anchored to chord tones on beats, and then transformed
// per bar (rotate / transpose / invert / retrograde / fill) and mutated per
// 4-bar phrase (drift). Everything is deterministic from the sliders and
// `seed`, so the same settings replay the same riff. No AI, no randomness at
// play time, no samples: the stock voice is a plain saw/square synth.
//
// The pure planBar(P, bar) is exported so web/riff-viz.js draws the exact same
// plan the helper plays. Replacing the voice with the custom acid engine later
// only means swapping the event object in slotPattern (or feeding notes +
// accents to acidVoice); generation stays untouched.

export const TECHNO_RIFF_PARAMS = [
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.62, min: 0, max: 1, step: 0.005 },
  { key: 'euclid', def: 0.7, min: 0, max: 1, step: 0.005 },
  { key: 'len', def: 16, min: 4, max: 16, step: 1 },
  { key: 'follow', def: 1, min: 0, max: 1, step: 1 },
  { key: 'mode', def: 1, min: 0, max: 10, step: 1 },
  { key: 'root', def: 0, min: 0, max: 11, step: 1 },
  { key: 'oct', def: 0, min: -2, max: 2, step: 1 },
  { key: 'span', def: 9, min: 4, max: 16, step: 1 },
  { key: 'leap', def: 0.35, min: 0, max: 1, step: 0.005 },
  { key: 'anchor', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'vary', def: 0.35, min: 0, max: 1, step: 0.005 },
  { key: 'turn', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'acc', def: 0.28, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'cut', def: 1200, min: 50, max: 8000, step: 10 },
  { key: 'res', def: 8, min: 0, max: 20, step: 0.1 },
  { key: 'env', def: 1.8, min: 0, max: 4, step: 0.01 },
  { key: 'fdec', def: 0.18, min: 0.02, max: 0.8, step: 0.01 },
  { key: 'dec', def: 0.22, min: 0.03, max: 0.8, step: 0.01 },
  { key: 'wave', def: 0, min: 0, max: 1, step: 1 },
]

export const STEPS = 16
export const PHRASE = 4

const DEFAULTS = Object.fromEntries(TECHNO_RIFF_PARAMS.map((p) => [p.key, p.def]))

export const SYNTH_KEYS = new Set(['cut', 'res', 'env', 'fdec', 'dec', 'wave'])

export const SCALES = [
  { id: 'aeolian', name: 'Aeolian', short: 'min', steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'phrygian', name: 'Phrygian', short: 'phryg', steps: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'dorian', name: 'Dorian', short: 'dor', steps: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'pentatonic', name: 'Minor pentatonic', short: 'min-pent', steps: [0, 3, 5, 7, 10] },
  { id: 'blues', name: 'Blues', short: 'blues', steps: [0, 3, 5, 6, 7, 10] },
  { id: 'harmonic', name: 'Harmonic minor', short: 'harm-min', steps: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'locrian', name: 'Locrian', short: 'loc', steps: [0, 1, 3, 5, 6, 8, 10] },
  { id: 'ionian', name: 'Ionian (major)', short: 'maj', steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'lydian', name: 'Lydian', short: 'lyd', steps: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'mixolydian', name: 'Mixolydian', short: 'mixo', steps: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'major-pentatonic', name: 'Major pentatonic', short: 'maj-pent', steps: [0, 2, 4, 7, 9] },
]

const PC_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const clampInt = (x, a, b) => Math.round(clamp(x, a, b))

// -- host key detection ---------------------------------------------
// The riff can follow the track's key (follow = 1): first the key named in
// the track comments (KEY: / "A minor pentatonic" / "F# dorian"), otherwise a
// Krumhansl-style note histogram of the track's note strings. Falls back to
// the root/mode sliders when nothing is found or follow = 0.
const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const KS_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const KS_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
const MODE_ALIAS = {
  minor: 'aeolian',
  major: 'ionian',
  pentatonic: 'pentatonic',
  'harmonic minor': 'harmonic',
  'minor pentatonic': 'pentatonic',
  'major pentatonic': 'major-pentatonic',
}
const KEY_RE = /([A-Ga-g][#b]?)\s+((?:minor|major)\s+pentatonic|harmonic\s+minor|minor|major|ionian|dorian|phrygian|lydian|mixolydian|aeolian|locrian|blues|pentatonic)\b/i

const pcOf = (s) => {
  const m = /^([A-Ga-g])([#b]?)$/.exec(String(s).trim())
  if (!m) return null
  let pc = NOTE_PC[m[1].toLowerCase()]
  if (m[2] === '#') pc++
  if (m[2] === 'b') pc--
  return ((pc % 12) + 12) % 12
}

const modeIndexOf = (name) => {
  const k = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')
  const id = MODE_ALIAS[k] || k
  return SCALES.findIndex((s) => s.id === id)
}

const normKey = (k) => {
  if (!k) return null
  if (typeof k === 'string') {
    const m = KEY_RE.exec(k)
    if (!m) return null
    const root = pcOf(m[1])
    const mode = modeIndexOf(m[2])
    return root != null && mode >= 0 ? { root, mode } : null
  }
  if (typeof k !== 'object') return null
  const root = typeof k.root === 'string' ? pcOf(k.root) : Number(k.root)
  const mode = typeof k.mode === 'number'
    ? clampInt(k.mode, 0, SCALES.length - 1)
    : modeIndexOf(k.mode)
  if (root == null || mode < 0) return null
  return { root: ((Math.round(root) % 12) + 12) % 12, mode }
}

const readTrackSource = () => {
  try {
    const m = globalThis.strudelMirror
    if (!m) return ''
    if (typeof m.getCode === 'function') return m.getCode() || ''
    const doc = m.editor && m.editor.state && m.editor.state.doc
    if (doc && typeof doc.toString === 'function') return doc.toString()
    if (typeof m.code === 'string') return m.code
  } catch {}
  return ''
}

const splitComments = (src) => {
  let code = ''
  let comments = ''
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (c === '/' && src[i + 1] === '/') {
      let j = i + 2
      while (j < src.length && src[j] !== '\n') j++
      comments += src.slice(i + 2, j) + '\n'
      code += src.slice(i, j).replace(/[^\n]/g, ' ')
      i = j
      continue
    }
    if (c === '/' && src[i + 1] === '*') {
      let j = i + 2
      while (j < src.length && !(src[j] === '*' && src[j + 1] === '/')) j++
      const end = Math.min(src.length, j + 2)
      comments += src.slice(i + 2, j) + '\n'
      code += src.slice(i, end).replace(/[^\n]/g, ' ')
      i = end
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      const q = c
      let j = i + 1
      while (j < src.length) {
        if (src[j] === '\\') { j += 2; continue }
        if (src[j] === q) { j++; break }
        j++
      }
      code += src.slice(i, j)
      i = j
      continue
    }
    code += c
    i++
  }
  return { code, comments }
}

const extractStrings = (code) => {
  const out = []
  let i = 0
  while (i < code.length) {
    const c = code[i]
    if (c === "'" || c === '"' || c === '`') {
      const q = c
      let text = ''
      i++
      while (i < code.length) {
        if (code[i] === '\\') { text += code[i + 1] ?? ''; i += 2; continue }
        if (code[i] === q) { i++; break }
        text += code[i++]
      }
      out.push(text)
    } else i++
  }
  return out
}

const parseKeyFromComments = (src) => {
  const comments = splitComments(src).comments
  const explicit = /(?:KEY|TONALITY)\s*[:=]\s*([^\n]+)/i.exec(comments)
  const m = explicit ? KEY_RE.exec(explicit[0]) : KEY_RE.exec(comments)
  if (!m) return null
  const root = pcOf(m[1])
  const mode = modeIndexOf(m[2])
  return root != null && mode >= 0 ? { root, mode } : null
}

const parseNotesFromSource = (src) => {
  const code = splitComments(src).code
  const notes = []
  const noteRe = /(?:^|[^A-Za-z])([A-Ga-g])([#b]?)(-?\d)(?![A-Za-z])/g
  let first = true
  for (const text of extractStrings(code)) {
    for (const n of text.matchAll(noteRe)) {
      let pc = NOTE_PC[n[1].toLowerCase()]
      if (n[2] === '#') pc++
      if (n[2] === 'b') pc--
      let j = (n.index ?? 0) - 1
      while (j >= 0 && /\s/.test(text[j])) j--
      const before = j >= 0 ? text[j] : ''
      let weight = 1
      if (before === '[') weight += 3
      if (first) { weight += 3; first = false }
      if (Number(n[3]) <= 3) weight += 1
      notes.push({ pc: ((pc % 12) + 12) % 12, weight })
    }
  }
  return notes
}

const corr = (a, b) => {
  const n = a.length
  const ma = a.reduce((x, y) => x + y, 0) / n
  const mb = b.reduce((x, y) => x + y, 0) / n
  let num = 0, da = 0, db = 0
  for (let i = 0; i < n; i++) {
    const x = a[i] - ma, y = b[i] - mb
    num += x * y; da += x * x; db += y * y
  }
  return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0
}

const analyzeTrackSource = (src) => {
  const notes = parseNotesFromSource(src)
  if (notes.length < 6) return null
  const hist = new Array(12).fill(0)
  let total = 0
  for (const n of notes) { hist[n.pc] += n.weight; total += n.weight }
  let best = { score: -2, root: 0, kind: 'major' }
  for (let r = 0; r < 12; r++) {
    const maj = Array.from({ length: 12 }, (_, i) => KS_MAJOR[((i - r) % 12 + 12) % 12])
    const min = Array.from({ length: 12 }, (_, i) => KS_MINOR[((i - r) % 12 + 12) % 12])
    const sm = corr(hist, maj), sn = corr(hist, min)
    if (sm > best.score) best = { score: sm, root: r, kind: 'major' }
    if (sn > best.score) best = { score: sn, root: r, kind: 'minor' }
  }
  const candidates = best.kind === 'major' ? ['ionian', 'lydian', 'mixolydian'] : ['aeolian', 'dorian', 'phrygian', 'locrian']
  let mode = SCALES.findIndex((s) => s.id === candidates[0])
  let bestModeScore = -Infinity
  for (const id of candidates) {
    const idx = SCALES.findIndex((s) => s.id === id)
    const scale = new Set(SCALES[idx].steps)
    let score = 0
    for (let rel = 0; rel < 12; rel++) {
      const h = hist[(best.root + rel) % 12] / (total || 1)
      if (scale.has(rel)) score += h * (rel === 0 ? 1.6 : rel === 7 ? 1.25 : (rel === 2 || rel === 3 || rel === 4) ? 1.12 : 1)
      else score -= h * 0.8
    }
    if (score > bestModeScore) { bestModeScore = score; mode = idx }
  }
  return { root: best.root, mode }
}

let keyCacheSrc = null
let keyCacheVal = null

export function detectKey(src) {
  if (!src) return null
  if (src === keyCacheSrc) return keyCacheVal
  const found = parseKeyFromComments(src) || analyzeTrackSource(src)
  keyCacheSrc = src
  keyCacheVal = found
  return found
}

export const hostKey = (opts = {}) => normKey(opts.key) || detectKey(readTrackSource())

export { readTrackSource, normKey }

const mix32 = (x) => {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  x ^= x >>> 16
  return x >>> 0
}

const hash4 = (a, b, c, d) => {
  let h = 0x9e3779b9
  h = mix32(h ^ Math.imul(a | 0, 0x85ebca6b))
  h = mix32(h ^ Math.imul(b | 0, 0xc2b2ae35))
  h = mix32(h ^ Math.imul(c | 0, 0x27d4eb2f))
  h = mix32(h ^ Math.imul(d | 0, 0x165667b1))
  return h / 4294967296
}

const reflect = (x, lo, hi) => {
  const span = hi - lo
  if (span <= 0) return lo
  const period = 2 * span
  let t = x - lo
  t = ((t % period) + period) % period
  if (t > span) t = period - t
  return lo + Math.round(t)
}

const rotArr = (arr, amount) => {
  const n = arr.length
  const k = ((Math.round(amount) % n) + n) % n
  return arr.map((_, i) => arr[(i + k) % n])
}

export const noteName = (midi) => {
  const m = Math.round(Number(midi) || 0)
  return PC_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1)
}

export const modeName = (mode) => SCALES[clampInt(Number(mode) || 0, 0, SCALES.length - 1)].name
export const rootName = (root) => PC_NAMES[clampInt(Number(root) || 0, 0, 11)]

export const degreeToMidi = (deg, root, oct, mode) => {
  const scale = SCALES[clampInt(Number(mode) || 0, 0, SCALES.length - 1)]
  const S = scale.steps.length
  const d = Math.round(Number(deg) || 0)
  const octs = Math.floor(d / S)
  const idx = ((d % S) + S) % S
  const base = 36 + clampInt(Number(root) || 0, 0, 11) + 12 * clampInt(Number(oct) || 0, -2, 2)
  return base + 12 * octs + scale.steps[idx]
}

// Random walk in scale degrees with a beat rule: every 4th loop slot is pulled
// toward a chord tone (root / fifth / octave) with probability `anchor`.
const buildBaseMotif = (seed, len, dens, euclidMix, leap, anchor, span, scale, fifth) => {
  const pulses = Math.round(clamp(dens, 0, 1) * len)
  const mask = Array.from({ length: len }, (_, k) => ((k * pulses) % len) < pulses)
  const gateP = (k) => euclidMix * (mask[k] ? 1 : 0) + (1 - euclidMix) * dens
  const gate = new Array(len)
  for (let k = 0; k < len; k++) gate[k] = hash4(seed, 101, k, 0) < gateP(k)
  if (dens > 0.001) gate[0] = true
  else gate.fill(false)

  const chord = [0, fifth, scale.steps.length].filter((d) => d <= span - 1)
  if (!chord.includes(0)) chord.unshift(0)
  const snap = (d) => {
    let best = d
    let bestD = Infinity
    for (const c of chord) {
      const dist = Math.abs(d - c)
      if (dist < bestD) { bestD = dist; best = c }
    }
    return best
  }

  const deg = new Array(len)
  let cur = 0
  let dir = 1
  for (let k = 0; k < len; k++) {
    if (k === 0) {
      cur = 0
    } else {
      const h1 = hash4(seed, 201, k, 0)
      const h2 = hash4(seed, 202, k, 0)
      const h3 = hash4(seed, 203, k, 0)
      const h4 = hash4(seed, 204, k, 0)
      if (h3 < 0.45) dir = -dir
      if (h1 < leap) {
        const leaps = [3, -3, 4, -4, 5, -5]
        cur += leaps[Math.floor(h2 * leaps.length) % leaps.length]
      } else {
        cur += dir * (h2 < 0.22 ? 2 : 1)
      }
      if (cur < 0) { cur = -cur; dir = 1 }
      if (cur > span - 1) { cur = 2 * (span - 1) - cur; dir = -1 }
      cur = clampInt(cur, 0, span - 1)
      if (k % 4 === 0 && h4 < anchor) cur = snap(cur)
    }
    deg[k] = cur
  }
  // A flat motif is not a riff: lift one slot to the fifth.
  if (new Set(deg).size === 1 && len > 1) deg[Math.min(4, len - 1)] = clampInt(fifth, 0, span - 1)
  if (dens > 0.001) gate[0] = true
  return { gate, deg, mask, pulses, chord }
}

// Pure plan for one bar. Helper and visualizer both call it. A `key` argument
// ({ root, mode }) overrides the root/mode sliders (track key detection).
export function planBar(P, bar, key = null) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const seed = Math.round(Number(p.seed) || 0)
  const len = clampInt(Number(p.len) || STEPS, 4, STEPS)
  const givenKey = key && Number.isFinite(Number(key.root)) && Number.isFinite(Number(key.mode))
    ? { root: clampInt(Number(key.root), 0, 11), mode: clampInt(Number(key.mode), 0, SCALES.length - 1) }
    : null
  const mode = givenKey ? givenKey.mode : clampInt(Number(p.mode) || 0, 0, SCALES.length - 1)
  const scale = SCALES[mode]
  const span = clampInt(Number(p.span) || 9, 4, 16)
  const dens = clamp(Number(p.dens) || 0, 0, 1)
  const euclidMix = clamp(Number(p.euclid) || 0, 0, 1)
  const leap = clamp(Number(p.leap) || 0, 0, 1)
  const anchor = clamp(Number(p.anchor) || 0, 0, 1)
  const vary = clamp(Number(p.vary) || 0, 0, 1)
  const turn = clamp(Number(p.turn) || 0, 0, 1)
  const accP = clamp(Number(p.acc) || 0, 0, 1)
  const root = givenKey ? givenKey.root : clampInt(Number(p.root) || 0, 0, 11)
  const oct = clampInt(Number(p.oct) || 0, -2, 2)
  const barN = Math.floor(Number(bar) || 0)
  const epoch = Math.floor(barN / PHRASE)
  const S = scale.steps.length
  const fifth = scale.steps.indexOf(7) >= 0 ? scale.steps.indexOf(7) : Math.max(1, Math.round((S * 2) / 3))

  const base = buildBaseMotif(seed, len, dens, euclidMix, leap, anchor, span, scale, fifth)
  const gate = base.gate.slice()
  const deg = base.deg.slice()

  // Turing-style drift: each 4-bar phrase re-rolls a few loop slots relative
  // to the base motif. vary = 0 keeps the riff frozen forever.
  let drift = 0
  if (epoch !== 0 && vary > 0.001) {
    for (let k = 1; k < len; k++) {
      if (hash4(seed, 301, epoch, k) < vary * 0.22) {
        gate[k] = !gate[k]
        drift++
      }
      if (hash4(seed, 302, epoch, k) < vary * 0.5) {
        const sign = hash4(seed, 303, epoch, k) < 0.5 ? -1 : 1
        const jump = hash4(seed, 304, epoch, k) < 0.3 ? 2 : 1
        const nd = reflect(deg[k] + sign * jump, 0, span - 1)
        if (nd !== deg[k]) { deg[k] = nd; drift++ }
      }
    }
  }
  if (dens > 0.001) gate[0] = true

  // Per-bar rule: bar 1 of every 4-bar phrase is always the theme (A); later
  // bars may be rotated / transposed / inverted / reversed / filled.
  let g2 = gate.slice()
  let d2 = deg.slice()
  let rule = 'A'
  const barInPhrase = ((barN % PHRASE) + PHRASE) % PHRASE
  if (barInPhrase !== 0 && turn > 0.001 && hash4(seed, 401, barN, 0) < turn) {
    const pick = Math.floor(hash4(seed, 402, barN, 0) * 5)
    if (pick === 0) {
      const amount = 1 + Math.floor(hash4(seed, 403, barN, 0) * Math.min(3, len - 1))
      g2 = rotArr(g2, amount)
      d2 = rotArr(d2, amount)
      rule = 'rot+' + amount
    } else if (pick === 1) {
      const amount = hash4(seed, 404, barN, 0) < 0.5 ? 2 : clampInt(fifth, 1, 4)
      d2 = d2.map((x) => reflect(x + amount, 0, span - 1))
      rule = 'tr+' + amount
    } else if (pick === 2) {
      d2 = d2.map((x) => span - 1 - x)
      rule = 'inv'
    } else if (pick === 3) {
      g2 = g2.slice().reverse()
      d2 = d2.slice().reverse()
      rule = 'ret'
    } else {
      for (let k = 0; k < len; k++) {
        if (g2[k]) continue
        if (hash4(seed, 405, barN, k) < 0.35) {
          g2[k] = true
          const prev = d2[(k + len - 1) % len]
          d2[k] = clampInt(prev + (hash4(seed, 406, barN, k) < 0.5 ? 1 : 2), 0, span - 1)
        }
      }
      rule = 'fill'
    }
  }

  const notes = []
  for (let step = 0; step < STEPS; step++) {
    const slot = (((barN * STEPS + step) % len) + len) % len
    const on = g2[slot]
    const degree = d2[slot]
    const midi = degreeToMidi(degree, root, oct, mode)
    const acc = on && hash4(seed, 501, barN, step) < accP ? 1 : 0
    notes.push({ step, slot, on: !!on, degree, midi, acc })
  }

  return {
    bar: barN,
    epoch,
    rule,
    ruleLabel: rule,
    drift,
    len,
    seed,
    mode,
    modeName: scale.name,
    modeShort: scale.short,
    root,
    rootName: PC_NAMES[root],
    keyAuto: !!givenKey,
    oct,
    span,
    dens,
    euclid: euclidMix,
    pulses: base.pulses,
    mask: base.mask,
    chord: base.chord,
    notes,
  }
}

export function makeTechnoRiff({ core, mini }) {
  const { pure, signal, silence } = core
  const m = mini.m || mini.mini
  const GRID = STEPS

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const slotPattern = (info, P, stepS, detected) => {
    const follow = P.follow == null ? DEFAULTS.follow : Number(P.follow)
    const key = follow >= 0.5 ? detected : null
    const plan = planBar(P, info.bar, key)
    const note = plan.notes[info.i]
    if (!note || !note.on) return silence
    const acc = note.acc
    const wave = P.wave >= 0.5 ? 'square' : 'sawtooth'
    const base = 0.62 * P.vol
    const gain = base
      * (acc ? 1.35 : 1)
      * (0.88 + 0.16 * hash4(Math.round(P.seed), 701, info.bar, info.i))
    const dec = Math.max(0.03, P.dec * (acc ? 1.2 : 1))
    const rel = Math.min(0.06, dec * 0.25)
    return pure({
      s: wave,
      note: note.midi,
      gain,
      clip: Math.max(1, (dec + rel + 0.005) / stepS),
      cutoff: P.cut,
      resonance: P.res,
      lpenv: P.env * (acc ? 1.7 : 1),
      lpattack: 0.002,
      lpdecay: Math.max(0.02, P.fdec * (acc ? 1.25 : 1)),
      lpsustain: 0,
      lprelease: 0.02,
      attack: 0.002,
      decay: dec,
      sustain: 0,
      release: rel,
    })
  }

  const technoRiff = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 130)
    const stepS = 240 / bpm / GRID
    const detected = hostKey(o)
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return grid.fmap((info) => (P) => slotPattern(info, P, stepS, detected)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'riff.riff'))
  }
  technoRiff.defaults = DEFAULTS
  technoRiff.params = TECHNO_RIFF_PARAMS
  return technoRiff
}
