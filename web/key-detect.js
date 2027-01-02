// Track key detection shared by panel helpers / visualizers.
//
// Reads the track source from the live editor: first a key named in the
// comments ("A minor pentatonic", "KEY: F# dorian"), otherwise a
// Krumhansl-style note histogram over the note strings in the code.
// Returned modes are canonical ids: aeolian, dorian, phrygian, lydian,
// mixolydian, ionian, locrian, pentatonic, major-pentatonic, harmonic, blues.
// Consumers map the ids onto the scales they support.

import { readExplicitKey, readStickyKey } from './session-key.js'

const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const KS_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const KS_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
const STANDARD_RESULT = [
  [0, 2, 4, 5, 7, 9, 11], // ionian
  [0, 2, 3, 5, 7, 9, 10], // dorian
  [0, 1, 3, 5, 7, 8, 10], // phrygian
  [0, 2, 4, 6, 7, 9, 11], // lydian
  [0, 2, 4, 5, 7, 9, 10], // mixolydian
  [0, 2, 3, 5, 7, 8, 10], // aeolian
  [0, 1, 3, 5, 6, 8, 10], // locrian
]
const MODE_IDS = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian']
const MODE_ALIAS = {
  minor: 'aeolian',
  major: 'ionian',
  pentatonic: 'pentatonic',
  'harmonic minor': 'harmonic',
  'minor pentatonic': 'pentatonic',
  'major pentatonic': 'major-pentatonic',
}
const KEY_MODES = '(?:minor|major)\\s+pentatonic|harmonic\\s+minor|minor|major|ionian|dorian|phrygian|lydian|mixolydian|aeolian|locrian|blues|pentatonic'

const KEY_RE = new RegExp(`([A-Ga-g][#b]?)\\s+(${KEY_MODES})\\b`, 'i')

const parseKey = (text) => {
  const m = KEY_RE.exec(String(text || ''))
  if (!m) return null
  const root = pcOf(m[1])
  const mode = canonicalMode(m[2])
  return root != null && mode ? { root, mode } : null
}

export const pcOf = (s) => {
  const m = /^([A-Ga-g])([#b]?)$/.exec(String(s).trim())
  if (!m) return null
  let pc = NOTE_PC[m[1].toLowerCase()]
  if (m[2] === '#') pc++
  if (m[2] === 'b') pc--
  return ((pc % 12) + 12) % 12
}

export const canonicalMode = (name) => {
  const k = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return MODE_ALIAS[k] || k
}

// "A minor pentatonic" / "F# dorian" -> { root, mode } with canonical mode id.
export const parseKeyText = (text) => parseKey(text)

export const readTrackSource = () => {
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

export const parseKeyFromComments = (src) => {
  const comments = splitComments(src).comments
  const explicit = /(?:KEY|TONALITY)\s*[:=]\s*([^\n]+)/i.exec(comments)
  return parseKey(explicit?.[1]) || parseKey(comments)
}

export const parseNotesFromSource = (src) => {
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

// Best standard mode for a fixed tonic: same scale-fit scoring as key detection.
export const bestModeForRoot = (histIn, root) => {
  const hist = new Array(12).fill(0)
  let total = 0
  for (let i = 0; i < 12; i++) {
    const v = Number(histIn?.[i]) || 0
    hist[i] = v
    total += v
  }
  if (total <= 1e-9) return null
  let mode = MODE_IDS[0]
  let bestScore = -Infinity
  for (const cand of MODE_IDS) {
    const scale = new Set(STANDARD_RESULT[MODE_IDS.indexOf(cand)])
    let score = 0
    for (let rel = 0; rel < 12; rel++) {
      const h = hist[((root + rel) % 12 + 12) % 12] / total
      if (scale.has(rel)) score += h * (rel === 0 ? 1.6 : rel === 7 ? 1.25 : (rel === 2 || rel === 3 || rel === 4) ? 1.12 : 1)
      else score -= h * 0.8
    }
    if (score > bestScore) { bestScore = score; mode = cand }
  }
  return { root: ((Math.round(root) % 12) + 12) % 12, mode }
}

// Krumhansl-style pitch-class histogram; always returns one of the 7 standard modes.
export const analyzeHistogram = (histIn) => {
  const hist = new Array(12).fill(0)
  let total = 0
  for (let i = 0; i < 12; i++) {
    const v = Number(histIn?.[i]) || 0
    hist[i] = v
    total += v
  }
  if (total <= 1e-9) return null
  let best = { score: -2, root: 0, kind: 'major' }
  for (let r = 0; r < 12; r++) {
    const maj = Array.from({ length: 12 }, (_, i) => KS_MAJOR[((i - r) % 12 + 12) % 12])
    const min = Array.from({ length: 12 }, (_, i) => KS_MINOR[((i - r) % 12 + 12) % 12])
    const sm = corr(hist, maj), sn = corr(hist, min)
    if (sm > best.score) best = { score: sm, root: r, kind: 'major' }
    if (sn > best.score) best = { score: sn, root: r, kind: 'minor' }
  }
  const candidates = best.kind === 'major' ? ['ionian', 'lydian', 'mixolydian'] : ['aeolian', 'dorian', 'phrygian', 'locrian']
  let mode = candidates[0]
  let bestModeScore = -Infinity
  for (const cand of candidates) {
    const scale = new Set(STANDARD_RESULT[MODE_IDS.indexOf(cand)])
    let score = 0
    for (let rel = 0; rel < 12; rel++) {
      const h = hist[(best.root + rel) % 12] / (total || 1)
      if (scale.has(rel)) score += h * (rel === 0 ? 1.6 : rel === 7 ? 1.25 : (rel === 2 || rel === 3 || rel === 4) ? 1.12 : 1)
      else score -= h * 0.8
    }
    if (score > bestModeScore) { bestModeScore = score; mode = cand }
  }
  return { root: best.root, mode }
}

export const analyzeTrackSource = (src) => {
  const notes = parseNotesFromSource(src)
  if (notes.length < 6) return null
  const hist = new Array(12).fill(0)
  for (const n of notes) hist[n.pc] += n.weight
  return analyzeHistogram(hist)
}

let cacheSrc = null
let cacheVal = null

// Comments win over the histogram so an explicit "A minor pentatonic" stays
// pentatonic instead of collapsing to a 7-note mode.
export function detectKey(src) {
  if (!src) return null
  if (src === cacheSrc) return cacheVal
  const found = parseKeyFromComments(src) || analyzeTrackSource(src)
  cacheSrc = src
  cacheVal = found
  return found
}

// The key a machine should actually play in: the key picked in the COMPOSER
// popup wins over everything, then the key the current leader left in the
// session (so a leadership handover keeps the tonality), then the key detected
// from the track source.
export function resolveTrackKey() {
  const ex = readExplicitKey()
  if (ex) return { root: ex.root, mode: ex.mode, source: 'ui' }
  const st = readStickyKey()
  if (st) return { root: st.root, mode: st.mode, source: 'session' }
  const d = detectKey(readTrackSource())
  return d ? { ...d, source: 'track' } : null
}
