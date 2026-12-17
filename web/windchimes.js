// WINDCHIMES generator for the STRUDEX panel.
//
// Encapsulated overlay: any track can add one line
//
//   $: windchimes({
//     name: 'Windchimes',
//     vol: slider(0.85, 0, 1.5, 0.01),
//     dens: slider(0.55, 0, 1, 0.005),
//     low: slider(0.8, 0, 1.5, 0.01),
//   })
//
// and the bell generator plays on top of the existing lanes, detecting the key
// from the track's own notes (or a `KEY:` comment / opts.key). Options accept
// numbers or slider(...) refs; the panel scans the call as the instrument
// `windchimes.bells`. No UI, FORM, instruments or top-level constants are
// touched; all state is local.
//
// The function is registered into the Strudel eval scope by web/panel.js. The
// standalone instrument demo stays in
// instruments/strudel/windchimes/windchimes-100.js.

const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const MODE_STEPS = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
}
const KS_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const KS_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

export const WINDCHIMES_PARAMS = [
  { key: 'vol', def: 0.85, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'low', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'mid', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'high', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'feel', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'anchor', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'ghost', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'fill', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'ratchet', def: 0.15, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'micro', def: 0.12, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'low_var', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'mid_var', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'high_var', def: 0.7, min: 0, max: 1, step: 0.005 },
  { key: 'fifth', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'rich', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'bright', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'length', def: 1, min: 0.3, max: 3, step: 0.01 },
  { key: 'soft', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'cut', def: 9000, min: 50, max: 16000, step: 50 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'rev_low', def: 0.25, min: 0, max: 1, step: 0.01 },
  { key: 'rev_mid', def: 0.45, min: 0, max: 1, step: 0.01 },
  { key: 'rev_high', def: 0.55, min: 0, max: 1, step: 0.01 },
  { key: 'echo', def: 0.15, min: 0, max: 1, step: 0.01 },
  { key: 'dlytime', def: 0.375, min: 0.05, max: 1, step: 0.005 },
  { key: 'dlyfb', def: 0.35, min: 0, max: 0.9, step: 0.01 },
  { key: 'low_oct', def: 2, min: 1, max: 3, step: 1 },
  { key: 'mid_oct', def: 4, min: 3, max: 5, step: 1 },
  { key: 'high_oct', def: 5, min: 4, max: 6, step: 1 },
  { key: 'rev_size', def: 2.8, min: 0.1, max: 8, step: 0.1 },
]
const DEFAULTS = Object.fromEntries(WINDCHIMES_PARAMS.map((p) => [p.key, p.def]))

const pcOf = (s) => {
  const m = /^([A-Ga-g])([#b]?)$/.exec(String(s).trim())
  if (!m) return null
  let pc = NOTE_PC[m[1].toLowerCase()]
  if (m[2] === '#') pc++
  if (m[2] === 'b') pc--
  return ((pc % 12) + 12) % 12
}
const modeOf = (m) => {
  const k = String(m || '').trim().toLowerCase()
  if (k === 'minor') return 'aeolian'
  if (k === 'major') return 'ionian'
  return MODE_STEPS[k] ? k : null
}
const normKey = (k) => {
  if (!k) return null
  if (typeof k === 'string') {
    const m = /([A-Ga-g][#b]?)\s+(major|minor|ionian|dorian|phrygian|lydian|mixolydian|aeolian|locrian)/i.exec(k)
    if (!m) return null
    const root = pcOf(m[1]); const mode = modeOf(m[2])
    return root != null && mode ? { root, mode } : null
  }
  const root = typeof k.root === 'string' ? pcOf(k.root) : Number(k.root)
  const mode = modeOf(k.mode)
  if (!Number.isFinite(root) || !mode) return null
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
    if (c === String.fromCharCode(39) || c === String.fromCharCode(34) || c === String.fromCharCode(96)) {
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
    if (c === String.fromCharCode(39) || c === String.fromCharCode(34) || c === String.fromCharCode(96)) {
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
  const re = /(?:KEY|TONALITY)\s*[:=]\s*([A-G][#b]?)\s+([a-z]+)/i
  const loose = /\b([A-G][#b]?)\s+(major|minor|ionian|dorian|phrygian|lydian|mixolydian|aeolian|locrian)\b/i
  const m = re.exec(comments) || loose.exec(comments)
  if (!m) return null
  const root = pcOf(m[1]); const mode = modeOf(m[2])
  return root != null && mode ? { root, mode } : null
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
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y }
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
  let mode = candidates[0], bestModeScore = -Infinity
  for (const cand of candidates) {
    const scale = new Set(MODE_STEPS[cand])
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

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const pe = (semis, dec) => ({ penv: semis, pattack: 0.001, pdecay: dec, psustain: 0, panchor: 0 })
const mk = (c, o) => {
  const len = Math.max(0.02, (o.len ?? 1) * c.dec * c.length)
  const out = { ...o }
  delete out.len; delete out.g
  const atk = (o.attack ?? 0.0015) * (0.35 + c.soft * 6)
  out.attack = atk
  out.decay = len
  out.sustain = 0
  out.release = Math.min(3.5, o.release ?? Math.max(0.08, len * 0.45))
  out.clip = Math.max(1, (atk + len + out.release + 0.02) / c.dur)
  out.gain = (o.g ?? 0.35) * c.vol * c.vel * c.master
  if (o.fmi !== undefined) out.fmi = o.fmi * (0.35 + c.bright * 1.8)
  if (o.hcutoff !== undefined) out.hcutoff = clamp(o.hcutoff * (0.5 + c.bright * 1.4), 50, 18000)
  if (o.note !== undefined) out.note = o.note + c.tune
  out.pan = o.pan ?? c.pan
  return out
}

const LOW = {
  l1: (c) => [mk(c, { s: 'sine', note: c.note, len: 2.6, g: 0.72, cutoff: 1500, fmi: 1.2, fmh: 1.5, fmdecay: 0.5 }), mk(c, { s: 'triangle', note: c.note + 12, len: 0.9, g: 0.14 })],
  l2: (c) => [mk(c, { s: 'sine', note: c.note, len: 3.0, g: 0.70, cutoff: 1800, fmi: 2.1, fmh: 2.76, fmdecay: 0.8, ...pe(2, 0.04) }), mk(c, { s: 'sine', note: c.note + 19, len: 0.7, g: 0.10 })],
  l3: (c) => [mk(c, { s: 'triangle', note: c.note, len: 2.2, g: 0.58, cutoff: 2400 }), mk(c, { s: 'sine', note: c.note + 12, len: 1.2, g: 0.24, fmi: 1.6, fmh: 1.41, fmdecay: 0.4 })],
  l4: (c) => [mk(c, { s: 'sine', note: c.note, len: 3.4, g: 0.68, cutoff: 900, fmi: 3.0, fmh: 0.5, fmdecay: 1.2 }), mk(c, { s: 'white', len: 0.02, g: 0.12, bandf: 700, bandq: 3, note: 0 })],
  l5: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.4, g: 0.66, cutoff: 1100, fmi: 0.8, fmh: 2.0, fmdecay: 0.2 }), mk(c, { s: 'white', len: 0.012, g: 0.12, bandf: 1200, bandq: 4, note: 0 })],
}
const MID = {
  m1: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.9, g: 0.55, cutoff: 9000, fmi: 1.9, fmh: 2.76, fmdecay: 0.4 }), mk(c, { s: 'triangle', note: c.note + 12, len: 0.35, g: 0.10 })],
  m2: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.4, g: 0.52, cutoff: 8000, fmi: 0.8, fmh: 4.0, fmdecay: 0.2 }), mk(c, { s: 'sine', note: c.note + 12, len: 0.6, g: 0.12 })],
  m3: (c) => [mk(c, { s: 'triangle', note: c.note, len: 1.1, g: 0.48, cutoff: 7000 }), mk(c, { s: 'sine', note: c.note + 24, len: 0.45, g: 0.12 })],
  m4: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.7, g: 0.52, cutoff: 10000, fmi: 3.3, fmh: 5.4, fmdecay: 0.18 }), mk(c, { s: 'triangle', note: c.note + 7, len: 0.5, g: 0.08 })],
  m5: (c) => [mk(c, { s: 'sine', note: c.note, len: 2.0, g: 0.52, cutoff: 7000, fmi: 2.3, fmh: 2.01, fmdecay: 0.35 }), mk(c, { s: 'white', len: 0.008, g: 0.08, hcutoff: 6000, note: 0 })],
  m6: (c) => [mk(c, { s: 'sine', note: c.note, len: 2.4, g: 0.48, cutoff: 7000, fmi: 0.7, fmh: 4.0, fmdecay: 0.15, attack: 0.003 })],
}
const HIGH = {
  h1: (c) => [mk(c, { s: 'sine', note: c.note, len: 0.75, g: 0.42, cutoff: 11000, fmi: 2.6, fmh: 3.5, fmdecay: 0.12 })],
  h2: (c) => [mk(c, { s: 'triangle', note: c.note, len: 0.95, g: 0.42, cutoff: 9000 }), mk(c, { s: 'sine', note: c.note + 19, len: 0.4, g: 0.10 })],
  h3: (c) => [mk(c, { s: 'sine', note: c.note, len: 0.4, g: 0.38, cutoff: 10000, fmi: 1.4, fmh: 2.0, fmdecay: 0.08 })],
  h4: (c) => [mk(c, { s: 'sine', note: c.note, len: 0.55, g: 0.36, cutoff: 9000 }), mk(c, { s: 'white', len: 0.008, g: 0.07, hcutoff: 9000, note: 0 })],
  h5: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.2, g: 0.42, cutoff: 12000, fmi: 3.2, fmh: 5.43, fmdecay: 0.14 })],
  h6: (c) => [mk(c, { s: 'triangle', note: c.note, len: 0.7, g: 0.36, cutoff: 10000 }), mk(c, { s: 'sine', note: c.note + 12, len: 0.35, g: 0.09 })],
  h7: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.5, g: 0.40, cutoff: 6000, fmi: 1.0, fmh: 1.5, fmdecay: 0.3 }), mk(c, { s: 'sine', note: c.note + 7, len: 0.7, g: 0.08 })],
  h8: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.0, g: 0.36, cutoff: 10000, fmi: 2.0, fmh: 2.0, fmdecay: 0.12 }), mk(c, { s: 'sine', note: c.note + 24, len: 0.4, g: 0.07 })],
}
const LOW_ORDER = ['l1', 'l2', 'l3', 'l4', 'l5']
const MID_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']
const HIGH_ORDER = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8']

const LOW_TABLE = [
  { period: 0, t: -1, w: { 0: 1 } },
  { period: 4, t: 0.18, feel: 'dnb', w: { 10: 1 } },
  { period: 2, t: 0.4, feel: 'gar', w: { 7: 1, 14: 0.7, 8: 0.5 } },
  { period: 1, t: 0.65, w: { 2: 0.3, 3: 0.5, 5: 0.5, 6: 0.5, 9: 0.5, 11: 0.6, 13: 0.5, 15: 0.6, 1: 0.25, 4: 0.15, 12: 0.15 } },
]
const MID_TABLE = [
  { period: 0, t: -1, w: { 4: 1, 12: 1 }, drop: 0.12 },
  { period: 4, t: 0.15, w: { 7: 0.9, 14: 1, 9: 0.6, 15: 0.5 } },
  { period: 2, t: 0.4, w: { 2: 0.5, 6: 0.6, 11: 0.8, 13: 0.6, 3: 0.4, 5: 0.4 } },
  { period: 1, t: 0.65, w: { 1: 0.35, 8: 0.45, 10: 0.55, 0: 0.15 }, half: { 3: 0.45, 11: 0.45 } },
]
const HIGH_TABLE = [
  { period: 8, t: 0.05, w: { 6: 1, 14: 1 } },
  { period: 4, t: 0.2, w: { 2: 0.9, 10: 0.9, 8: 0.5 } },
  { period: 2, t: 0.4, w: { 1: 0.7, 3: 0.7, 5: 0.7, 7: 0.7, 9: 0.7, 11: 0.7, 13: 0.7, 15: 0.7 } },
  { period: 1, t: 0.6, w: {}, half: { 0: 0.4, 1: 0.4, 2: 0.4, 3: 0.4, 4: 0.4, 5: 0.4, 6: 0.4, 7: 0.4, 8: 0.4, 9: 0.4, 10: 0.4, 11: 0.4, 12: 0.4, 13: 0.4, 14: 0.4, 15: 0.4 } },
]
const VEL = [1, 0.85, 0.7, 0.55]

export function makeWindchimes({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const GRID = 32
  const hash5 = (a, b, c, d, e) => {
    let x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177) ^ Math.imul(d | 0, 2246822519) ^ Math.imul(e | 0, 3266489917)
    x = Math.imul(x ^ (x >>> 15), 2246822519)
    x = Math.imul(x ^ (x >>> 13), 3266489917)
    x ^= x >>> 16
    return (x >>> 0) / 4294967296
  }
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  const decideHit = (kind, table, i, bar, P, eff, salt) => {
    const step16 = i >> 1, half = i & 1
    const seed = P.seed
    const chaos = P.chaos
    const ghost = 0.6 + 0.8 * P.ghost
    const barInPhrase = ((bar % 4) + 4) % 4
    const fillBoost = (barInPhrase === 3 ? 0.35 : 0) * P.fill + ((((bar % 8) + 8) % 8) === 7 ? 0.35 : 0) * P.fill
    for (let L = 0; L < table.length; L++) {
      const lay = table[L]
      const wt = half ? (lay.half ? lay.half[step16] : undefined) : lay.w[step16]
      if (wt === undefined) continue
      let t = lay.t
      if (lay.feel === 'dnb') t = 0.18 + 0.3 * P.feel
      if (lay.feel === 'gar') t = 0.4 - 0.25 * P.feel
      const late = step16 >= 8 ? 1 : 0.5
      const e = clamp(eff * (L >= 2 ? ghost : 1) + fillBoost * late * (L >= 1 ? 1 : 0), 0, 1.4)
      const presence = L === 0 ? 1 : smooth(t, t + 0.3, e)
      const block = lay.period === 0 ? 0 : Math.floor(bar / lay.period)
      let hit = false
      if (L === 0) {
        hit = true
        if (kind === 0 && barInPhrase !== 0) hit = hash5(seed, salt, 11, bar, step16) < P.anchor
        if (kind === 1 && lay.drop) hit = hash5(seed, salt, 12, bar, step16) >= lay.drop * chaos * chaos * 4
      } else {
        const r = hash5(seed + kind * 101, salt, L, block, i)
        hit = r < presence * wt
        if (hit && L <= 2) hit = hash5(seed + 5, salt + kind, L, bar, i) >= chaos * 0.3 * (L === 2 ? 1 : 0.5)
        if (!hit && L >= 2) hit = hash5(seed + 9, salt + kind, L, bar, i) < chaos * chaos * 0.3 * wt * presence
      }
      if (hit) {
        const jitter = 1 + (hash5(seed, salt, 77 + kind, bar, i) - 0.5) * 0.4 * (0.3 + chaos)
        return { layer: L, vel: VEL[L] * jitter, block, period: lay.period }
      }
    }
    return null
  }
  const pick = (ids, weights, r) => {
    let tot = 0
    for (const w of weights) tot += w
    let a = r * tot
    for (let k = 0; k < ids.length; k++) { a -= weights[k]; if (a <= 0) return ids[k] }
    return ids[ids.length - 1]
  }
  const pickDegree = (kind, P, r) => {
    const rich = P.rich
    const pool = kind === 1
      ? [[0, 0.75], [2, 1.0], [4, 1.0], [5, 0.75 + 0.45 * rich], [7, 0.25 + 0.35 * rich]]
      : [[0, 0.5], [2, 0.7], [4, 0.55], [5, 0.75], [7, 0.28], [8, 0.95], [10, 0.45 + 0.35 * rich], [12, 0.5 + 0.4 * rich], [14, 0.18], [16, 0.22 + 0.15 * rich]]
    let tot = 0
    for (const [, w] of pool) tot += w
    let a = r * tot
    for (const [deg, w] of pool) { a -= w; if (a <= 0) return deg }
    return pool[0][0]
  }
  const slotPattern = (info, P, key, bpm) => {
    const { bar, i } = info
    const step16 = i >> 1, half = i & 1
    const eff = clamp(P.dens, 0, 1)
    const parts = []
    const wide = P.width
    const SCALE = MODE_STEPS[key.mode]
    const midiAt = (degree, octave) => 12 * (octave + 1) + key.root + SCALE[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7)
    const STEP_S = 240 / bpm / GRID
    const make = (kind, hit) => {
      const L = hit.layer
      const rr = (k) => hash5(P.seed + k, 0, kind * 31 + L, bar, i)
      const ratBase = P.ratchet * (kind === 2 ? 1 : kind === 1 ? (L === 0 ? 0.25 : 0.7) : 0.15)
      const rat = half === 0 && rr(1) < ratBase * (0.3 + 0.7 * P.chaos + (((bar % 4) === 3) ? P.fill * 0.5 : 0))
      const n = rat ? 2 + Math.floor(rr(2) * 3) : 1
      const swingSlot = (half === 0 && (step16 & 1)) ? Math.round(P.swing * 3) : 0
      const microSlot = (!rat && rr(3) < P.micro) ? 1 + Math.floor(rr(4) * 3) : 0
      const slot = clamp(swingSlot + microSlot, 0, 3)
      const subs = rat ? n : (slot > 0 ? 4 : 1)
      const dur = STEP_S / subs
      let note
      if (kind === 0) {
        const fifthProb = P.fifth * (L === 0 ? 0.5 : 1)
        const useFifth = hash5(P.seed + 7, 0, 0, L === 0 ? Math.floor(bar / 4) : hit.block, i) < fifthProb
        note = midiAt(useFifth ? 4 : 0, P.low_oct)
      } else {
        const block = L === 0 ? Math.floor(bar / 4) : hit.block
        const deg = pickDegree(kind, P, hash5(P.seed + kind * 23, 0, L, block, step16 + half * 16))
        note = midiAt(deg, kind === 1 ? P.mid_oct : P.high_oct)
      }
      const pool = kind === 0 ? LOW_ORDER : kind === 1 ? MID_ORDER : HIGH_ORDER
      const varK = kind === 0 ? P.low_var : kind === 1 ? P.mid_var : P.high_var
      const weights = pool.map((_, k) => (k === 0 ? 1 : Math.max(0.05, 0.85 * varK)))
      const id = pick(pool, weights, hash5(P.seed + 3, 0, kind, hit.period || 4, L === 0 ? 0 : i))
      const table = kind === 0 ? LOW : kind === 1 ? MID : HIGH
      const room = kind === 0 ? P.rev_low : kind === 1 ? P.rev_mid : P.rev_high
      const delay = clamp(P.echo * (kind === 0 ? 0.3 : kind === 1 ? 0.65 : 1), 0, 1)
      const hits = []
      for (let s = 0; s < n; s++) {
        const velMul = rat ? (kind === 2 ? 1 - s * 0.18 : 0.75 + s * 0.12) : 1
        const c = {
          vol: 1, tune: 0, dec: 1, length: P.length, soft: P.soft, bright: P.bright,
          vel: clamp(hit.vel * velMul * (0.9 + P.rich * 0.1), 0.05, 1.3),
          master: P.vol, dur,
          pan: kind === 0 ? 0.5 : clamp(0.5 + (rr(10 + s) - 0.5) * wide * (kind === 2 ? 1.6 : 0.8), 0, 1),
          r1: rr(20 + s), r2: rr(30 + s), note,
        }
        let layers = table[id](c)
        layers = layers.map((o) => ({ ...o, room: clamp(room + (o.room ?? 0), 0, 1), delay: clamp(delay + (o.delay ?? 0), 0, 1) }))
        hits.push(stack(...layers.map((o) => pure(o))))
      }
      let inner
      if (rat) inner = fastcat(...hits)
      else if (slot > 0) inner = fastcat(...[0, 1, 2, 3].map((k) => (k === slot ? hits[0] : silence)))
      else inner = hits[0]
      parts.push(inner)
    }
    const dens = [P.low, P.mid, P.high]
    const tables = [LOW_TABLE, MID_TABLE, HIGH_TABLE]
    for (let kind = 0; kind < 3; kind++) {
      if (dens[kind] <= 0.001) continue
      const e = clamp(eff * dens[kind], 0, 1)
      const hit = decideHit(kind, tables[kind], i, bar, P, e, 0)
      if (hit) make(kind, hit)
    }
    return parts.length ? stack(...parts) : silence
  }
  const asPat = (opts, name, def) => {
    const v = opts[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  const windchimes = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const src = readTrackSource()
    const key = normKey(o.key) || analyzeTrackSource(src) || parseKeyFromComments(src) || { root: 2, mode: 'aeolian' }
    const srcBpm = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (srcBpm > 0 ? srcBpm * 240 : 100)
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((o) => (x) => ({ ...o, [k]: x })).appLeft(keys[k])
    const GRIDT = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return GRIDT.fmap((info) => (P) => slotPattern(info, P, key, bpm)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', DEFAULTS.rev_size))
      .delaytime(asPat(o, 'dlytime', DEFAULTS.dlytime))
      .delayfeedback(asPat(o, 'dlyfb', DEFAULTS.dlyfb))
      .lpf(asPat(o, 'cut', DEFAULTS.cut))
      .label(String(o.label || 'windchimes.bells'))
  }
  windchimes.defaults = DEFAULTS
  windchimes.params = WINDCHIMES_PARAMS
  return windchimes
}
