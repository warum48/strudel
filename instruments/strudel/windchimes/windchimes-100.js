// WINDCHIMES 01 - generative bell / windchime instrument, 100 BPM, native arrange.
// Everything is synthesized in code (no samples): 5 lower bells, 6 mid bells,
// 8 high bells. Built on the IDM drummer's priority-layer brain:
//   LOWER (anchor, tonic/fifth)   L0 beat 1 (tonic) · L1 DnB hit · L2 garage hits · L3 scattered
//   MID   (3rd/5th/6th/octave)    L0 beats 2 & 4 · L1 near ghosts · L2 further · L3 anywhere + graces
//   HIGH  (3rd/6th/9th/11th/13th) L0 offbeat 8ths · L1 (2,10,8) · L2 odd 16ths · L3 32nd micro chimes
// Higher layers are more certain and re-rolled less often: a hit is hashed from
// (seed, section salt, layer, block, step); blocks are 4/2/1 bars for L1/L2/L3.
// Density gates layers; chaos adds fresh hits/drop-outs only on lower layers;
// fills bloom at phrase ends; ratchets add grace notes; swing/micro move time.
//
// KEY: D aeolian is only the fallback. Key resolution order:
//   1. KEY_OVERRIDE (optional constant below)
//   2. actual note names in the current track source (pads/chords) scored with
//      Krumhansl-Schmuckler + modal scale fit — mathematical notes win
//   3. a `KEY: <tonic> <mode>` comment in the source
//   4. KEY_FALLBACK below
// The bells never leave the detected scale; the lower bell anchors the tonic
// and occasionally the fifth, so the key reads even over dense pads.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar
const GRID = 32 // 16ths + 32nd micro slots
const BAR_S = 240 / BPM
const STEP_S = BAR_S / GRID

// -- key detection ---------------------------------------------------
const KEY_OVERRIDE = null // e.g. { root: 'd', mode: 'aeolian' } or 'D minor'
const KEY_FALLBACK = { root: 2, mode: 'aeolian' } // D aeolian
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
    const doc = m.editor?.state?.doc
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
const parseKeyFromComments = (src) => {
  const comments = splitComments(src).comments
  const re = /(?:KEY|TONALITY)\s*[:=]\s*([A-G][#b]?)\s+([a-z]+)/i
  const loose = /\b([A-G][#b]?)\s+(major|minor|ionian|dorian|phrygian|lydian|mixolydian|aeolian|locrian)\b/i
  const m = re.exec(comments) || loose.exec(comments)
  if (!m) return null
  const root = pcOf(m[1]); const mode = modeOf(m[2])
  return root != null && mode ? { root, mode } : null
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
      if (before === '[') weight += 3 // first note of a chord = its root/bass
      if (first) { weight += 3; first = false } // opening harmony anchors the tonic
      if (Number(n[3]) <= 3) weight += 1 // bass register is more tonal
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
const resolveKey = () => {
  const forced = normKey(KEY_OVERRIDE)
  if (forced) return forced
  const src = readTrackSource()
  if (src) {
    const detected = analyzeTrackSource(src)
    if (detected) return detected
    const commented = parseKeyFromComments(src)
    if (commented) return commented
  }
  return KEY_FALLBACK
}
const KEY = resolveKey()
const SCALE = MODE_STEPS[KEY.mode]
const midiAt = (degree, octave) => 12 * (octave + 1) + KEY.root + SCALE[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7)

// -- UI manifest ----------------------------------------------------
const UI = {
  scenes: {
    chimes: { 'brain.pattern.dens': 0.55, 'brain.pattern.low': 0.75, 'brain.pattern.mid': 0.8, 'brain.pattern.high': 0.85, 'brain.pattern.fifth': 0.25, 'brain.pattern.rich': 0.45, 'brain.pattern.bright': 0.55, 'brain.pattern.cut': 7000, 'brain.pattern.rev_mid': 0.45, 'brain.pattern.rev_high': 0.6 },
    temple: { 'brain.pattern.dens': 0.42, 'brain.pattern.low': 1.1, 'brain.pattern.mid': 0.45, 'brain.pattern.high': 0.35, 'brain.pattern.low_oct': 1, 'brain.pattern.mid_oct': 3, 'brain.pattern.high_oct': 4, 'brain.pattern.fifth': 0.4, 'brain.pattern.rich': 0.2, 'brain.pattern.bright': 0.35, 'brain.pattern.cut': 3500, 'brain.pattern.length': 1.4 },
    glass: { 'brain.pattern.dens': 0.62, 'brain.pattern.low': 0.45, 'brain.pattern.mid': 0.95, 'brain.pattern.high': 1, 'brain.pattern.rich': 0.7, 'brain.pattern.bright': 0.8, 'brain.pattern.cut': 10500, 'brain.pattern.rev_mid': 0.6, 'brain.pattern.rev_high': 0.7 },
    storm: { 'brain.pattern.dens': 0.9, 'brain.pattern.low': 0.8, 'brain.pattern.mid': 1, 'brain.pattern.high': 1.1, 'brain.pattern.chaos': 0.7, 'brain.pattern.ratchet': 0.6, 'brain.pattern.micro': 0.45, 'brain.pattern.rich': 0.65 },
    sparse: { 'brain.pattern.dens': 0.22, 'brain.pattern.low': 0.6, 'brain.pattern.mid': 0.35, 'brain.pattern.high': 0.25, 'brain.pattern.chaos': 0.1, 'brain.pattern.rich': 0.25, 'brain.pattern.soft': 0.4, 'brain.pattern.length': 1.5 },
  },
}

// -- mixer -----------------------------------------------------------
const instruments = {
  brain: {
    name: 'Brain',
    pattern: {
      name: 'Pattern',
      master: slider(1, 0, 1.5, 0.01),
      dens: slider(0.55, 0, 1, 0.005),
      low: slider(0.8, 0, 1.5, 0.01),
      mid: slider(0.8, 0, 1.5, 0.01),
      high: slider(0.7, 0, 1.5, 0.01),
      chaos: slider(0.2, 0, 1, 0.005),
      feel: slider(0, 0, 1, 0.005), // 0 = DnB priority, 1 = garage priority
      anchor: slider(1, 0, 1, 0.01), // beat-1 lower bell on bars 2-4 of a phrase (bar 1 always)
      ghost: slider(0.5, 0, 1, 0.005), // how readily quiet lower layers show up
      fill: slider(0.3, 0, 1, 0.005), // phrase-end fills
      ratchet: slider(0.15, 0, 1, 0.005),
      swing: slider(0, 0, 1, 0.005),
      micro: slider(0.12, 0, 1, 0.005), // late micro-timing
      seed: slider(7, 0, 64, 1),
      low_var: slider(0.5, 0, 1, 0.005),
      mid_var: slider(0.6, 0, 1, 0.005),
      high_var: slider(0.7, 0, 1, 0.005),
      fifth: slider(0.3, 0, 1, 0.005), // lower bell: chance of the fifth instead of tonic
      rich: slider(0.4, 0, 1, 0.005), // higher bells: more 9 / 11 / 13 extensions
      bright: slider(0.5, 0, 1, 0.005), // FM index / partial brightness
      length: slider(1, 0.3, 3, 0.01), // decay multiplier
      soft: slider(0.2, 0, 1, 0.005), // attack softness
      cut: slider(9000, 50, 16000, 50), // master low-pass
      width: slider(0.5, 0, 1, 0.005),
      rev_low: slider(0.25, 0, 1, 0.01),
      rev_mid: slider(0.45, 0, 1, 0.01),
      rev_high: slider(0.55, 0, 1, 0.01),
      echo: slider(0.15, 0, 1, 0.01),
      dlytime: slider(0.375, 0.05, 1, 0.005),
      dlyfb: slider(0.35, 0, 0.9, 0.01),
      low_oct: slider(2, 1, 3, 1), // low register offset
      mid_oct: slider(4, 3, 5, 1),
      high_oct: slider(5, 4, 6, 1),
    },
  },
  low: {
    name: 'Low bells',
    l1: {
        name: 'Deep bowl',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, l2: {
        name: 'Temple bowl',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, l3: {
        name: 'Tubular',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, l4: {
        name: 'Gong',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, l5: {
        name: 'Wood bell',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      },
  },
  mid: {
    name: 'Mid bells',
    m1: {
        name: 'Glass bell',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, m2: {
        name: 'Celesta',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, m3: {
        name: 'Music box',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, m4: {
        name: 'Metal bar',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, m5: {
        name: 'Handbell',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, m6: {
        name: 'Vibraphone',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      },
  },
  high: {
    name: 'High bells',
    h1: {
        name: 'Sparkle',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, h2: {
        name: 'Chime',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, h3: {
        name: 'Ping',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, h4: {
        name: 'Tinkle',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      },
    h5: {
        name: 'Crystal',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, h6: {
        name: 'Glass shard',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, h7: {
        name: 'Air bell',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      }, h8: {
        name: 'Starlight',
        vol: slider(1, 0, 1.6, 0.01),
        tune: slider(12, 0, 24, 0.1),
        dec: slider(1, 0.3, 3, 0.01),
      },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(2.8, 1, 8, 0.5) },
  },
}
const { brain, low: lowBells, mid: midBells, high: highBells, fx } = instruments
const pat = brain.pattern

// -- automation (section-relative) ------------------------------------
const AUTOMATION = [
  { path: 'brain.pattern.dens', points: [['BLOOM', 0, 0.7], ['BLOOM', 8, 1.1], ['PEAK', 0, 1.05], ['OUTRO', 0, 0.55]] },
  { path: 'brain.pattern.chaos', points: [['SWELL', 0, 0.6], ['SWELL', 16, 1.2], ['PEAK', 0, 1], ['OUTRO', 0, 0.4]] },
  { path: 'brain.pattern.bright', points: [['BLOOM', 0, 0.45], ['SWELL', 0, 0.8], ['PEAK', 0, 0.75]] },
]
const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoDef = (path) => AUTOMATION.find((a) => a.path === path)
const autoPoints = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return []
  return (def.points || []).map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return pure(1)
  const pts = autoPoints(path).sort((a, b) => a[0] - b[0])
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, def.step === true || va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// -- deterministic randomness ----------------------------------------
const hash5 = (a, b, c, d, e) => {
  let x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177) ^ Math.imul(d | 0, 2246822519) ^ Math.imul(e | 0, 3266489917)
  x = Math.imul(x ^ (x >>> 15), 2246822519)
  x = Math.imul(x ^ (x >>> 13), 3266489917)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// -- priority tables (same brain as IDM drummer) ----------------------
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

// -- voices ------------------------------------------------------------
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
  l1: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 2.6, g: 0.72, cutoff: 1500, fmi: 1.2, fmh: 1.5, fmdecay: 0.5 }),
    mk(c, { s: 'triangle', note: c.note + 12, len: 0.9, g: 0.14 }),
  ],
  l2: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 3.0, g: 0.70, cutoff: 1800, fmi: 2.1, fmh: 2.76, fmdecay: 0.8, ...pe(2, 0.04) }),
    mk(c, { s: 'sine', note: c.note + 19, len: 0.7, g: 0.10 }),
  ],
  l3: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 2.2, g: 0.58, cutoff: 2400 }),
    mk(c, { s: 'sine', note: c.note + 12, len: 1.2, g: 0.24, fmi: 1.6, fmh: 1.41, fmdecay: 0.4 }),
  ],
  l4: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 3.4, g: 0.68, cutoff: 900, fmi: 3.0, fmh: 0.5, fmdecay: 1.2 }),
    mk(c, { s: 'white', len: 0.02, g: 0.12, bandf: 700, bandq: 3, note: 0 }),
  ],
  l5: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.4, g: 0.66, cutoff: 1100, fmi: 0.8, fmh: 2.0, fmdecay: 0.2 }),
    mk(c, { s: 'white', len: 0.012, g: 0.12, bandf: 1200, bandq: 4, note: 0 }),
  ],
}
const MID = {
  m1: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.9, g: 0.55, cutoff: 9000, fmi: 1.9, fmh: 2.76, fmdecay: 0.4 }),
    mk(c, { s: 'triangle', note: c.note + 12, len: 0.35, g: 0.10 }),
  ],
  m2: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.4, g: 0.52, cutoff: 8000, fmi: 0.8, fmh: 4.0, fmdecay: 0.2 }),
    mk(c, { s: 'sine', note: c.note + 12, len: 0.6, g: 0.12 }),
  ],
  m3: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 1.1, g: 0.48, cutoff: 7000 }),
    mk(c, { s: 'sine', note: c.note + 24, len: 0.45, g: 0.12 }),
  ],
  m4: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.7, g: 0.52, cutoff: 10000, fmi: 3.3, fmh: 5.4, fmdecay: 0.18 }),
    mk(c, { s: 'triangle', note: c.note + 7, len: 0.5, g: 0.08 }),
  ],
  m5: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 2.0, g: 0.52, cutoff: 7000, fmi: 2.3, fmh: 2.01, fmdecay: 0.35 }),
    mk(c, { s: 'white', len: 0.008, g: 0.08, hcutoff: 6000, note: 0 }),
  ],
  m6: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 2.4, g: 0.48, cutoff: 7000, fmi: 0.7, fmh: 4.0, fmdecay: 0.15, attack: 0.003 }),
  ],
}
const HIGH = {
  h1: (c) => [mk(c, { s: 'sine', note: c.note, len: 0.75, g: 0.42, cutoff: 11000, fmi: 2.6, fmh: 3.5, fmdecay: 0.12 })],
  h2: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 0.95, g: 0.42, cutoff: 9000 }),
    mk(c, { s: 'sine', note: c.note + 19, len: 0.4, g: 0.10 }),
  ],
  h3: (c) => [mk(c, { s: 'sine', note: c.note, len: 0.4, g: 0.38, cutoff: 10000, fmi: 1.4, fmh: 2.0, fmdecay: 0.08 })],
  h4: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 0.55, g: 0.36, cutoff: 9000 }),
    mk(c, { s: 'white', len: 0.008, g: 0.07, hcutoff: 9000, note: 0 }),
  ],
  h5: (c) => [mk(c, { s: 'sine', note: c.note, len: 1.2, g: 0.42, cutoff: 12000, fmi: 3.2, fmh: 5.43, fmdecay: 0.14 })],
  h6: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 0.7, g: 0.36, cutoff: 10000 }),
    mk(c, { s: 'sine', note: c.note + 12, len: 0.35, g: 0.09 }),
  ],
  h7: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.5, g: 0.40, cutoff: 6000, fmi: 1.0, fmh: 1.5, fmdecay: 0.3 }),
    mk(c, { s: 'sine', note: c.note + 7, len: 0.7, g: 0.08 }),
  ],
  h8: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.0, g: 0.36, cutoff: 10000, fmi: 2.0, fmh: 2.0, fmdecay: 0.12 }),
    mk(c, { s: 'sine', note: c.note + 24, len: 0.4, g: 0.07 }),
  ],
}
const LOW_ORDER = ['l1', 'l2', 'l3', 'l4', 'l5']
const MID_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']
const HIGH_ORDER = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8']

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

// -- one grid slot -> pattern of voices ----------------------------------
const slotPattern = (info, P, v, salt) => {
  const { bar, i } = info
  const step16 = i >> 1, half = i & 1
  const eff = clamp(P.dens, 0, 1)
  const parts = []
  const wide = P.width
  const make = (kind, hit) => {
    const L = hit.layer
    const rr = (k) => hash5(P.seed + k, salt, kind * 31 + L, bar, i)
    const ratBase = P.ratchet * (kind === 2 ? 1 : kind === 1 ? (L === 0 ? 0.25 : 0.7) : 0.15) * v.rat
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
      const useFifth = hash5(P.seed + 7, salt, 0, L === 0 ? Math.floor(bar / 4) : hit.block, i) < fifthProb
      note = midiAt(useFifth ? 4 : 0, P.low_oct)
    } else {
      const block = L === 0 ? Math.floor(bar / 4) : hit.block
      const deg = pickDegree(kind, P, hash5(P.seed + kind * 23, salt, L, block, step16 + half * 16))
      note = midiAt(deg, kind === 1 ? P.mid_oct : P.high_oct)
    }
    const pool = kind === 0 ? LOW_ORDER : kind === 1 ? MID_ORDER : HIGH_ORDER
    const varK = kind === 0 ? P.low_var : kind === 1 ? P.mid_var : P.high_var
    const weights = pool.map((_, k) => (k === 0 ? 1 : Math.max(0.05, 0.85 * varK)))
    const id = pick(pool, weights, hash5(P.seed + 3, salt, kind, hit.period || 4, L === 0 ? 0 : i))
    const table = kind === 0 ? LOW : kind === 1 ? MID : HIGH
    const room = kind === 0 ? P.rev_low : kind === 1 ? P.rev_mid : P.rev_high
    const delay = clamp(P.echo * (kind === 0 ? 0.3 : kind === 1 ? 0.65 : 1), 0, 1)
    const hits = []
    for (let s = 0; s < n; s++) {
      const velMul = rat ? (kind === 2 ? 1 - s * 0.18 : 0.75 + s * 0.12) : 1
      const c = {
        vol: P[id + '_vol'],
        tune: P[id + '_tune'] - 12,
        dec: P[id + '_dec'],
        length: P.length,
        soft: P.soft,
        bright: P.bright,
        vel: clamp(hit.vel * velMul * (0.9 + P.rich * 0.1), 0.05, 1.3),
        master: P.master,
        dur,
        pan: kind === 0 ? 0.5 : clamp(0.5 + (rr(10 + s) - 0.5) * wide * (kind === 2 ? 1.6 : 0.8), 0, 1),
        r1: rr(20 + s), r2: rr(30 + s),
        note,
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
  const gates = [v.l, v.m, v.h]
  const dens = [P.low, P.mid, P.high]
  const tables = [LOW_TABLE, MID_TABLE, HIGH_TABLE]
  for (let kind = 0; kind < 3; kind++) {
    if (gates[kind] <= 0.001 || dens[kind] <= 0.001) continue
    const e = clamp(eff * dens[kind] * gates[kind], 0, 1)
    const hit = decideHit(kind, tables[kind], i, bar, P, e, salt)
    if (hit) make(kind, hit)
  }
  return parts.length ? stack(...parts) : silence
}

// -- slider bundle -> pattern -------------------------------------------
const bundleOf = (keys) => {
  let acc = signal(() => ({}))
  for (const k of Object.keys(keys)) acc = acc.fmap((o) => (x) => ({ ...o, [k]: x })).appLeft(keys[k])
  return acc
}
const GRIDT = m('1*32').withHap((h) => {
  const b = h.whole.begin.valueOf()
  const bar = Math.floor(b + 1e-9)
  return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
})

const bellLane = (v, autoAt) => {
  const keys = {
    master: pat.master,
    dens: pat.dens.mul(autoAt('brain.pattern.dens')).mul(v.d),
    low: pat.low.mul(v.l), mid: pat.mid.mul(v.m), high: pat.high.mul(v.h),
    chaos: pat.chaos.mul(autoAt('brain.pattern.chaos')).mul(v.chaos),
    feel: pat.feel.add(v.feel_add).fmap((x) => clamp(x, 0, 1)),
    anchor: pat.anchor, ghost: pat.ghost, fill: pat.fill, ratchet: pat.ratchet, swing: pat.swing, micro: pat.micro,
    seed: pat.seed, low_var: pat.low_var, mid_var: pat.mid_var, high_var: pat.high_var,
    fifth: pat.fifth, rich: pat.rich,
    bright: pat.bright.mul(autoAt('brain.pattern.bright')),
    length: pat.length, soft: pat.soft,
    width: pat.width, rev_low: pat.rev_low, rev_mid: pat.rev_mid, rev_high: pat.rev_high,
    echo: pat.echo,
    low_oct: pat.low_oct, mid_oct: pat.mid_oct, high_oct: pat.high_oct,
  }
  const voiceGroups = [[lowBells, LOW_ORDER], [midBells, MID_ORDER], [highBells, HIGH_ORDER]]
  for (const [grp, ids] of voiceGroups) {
    for (const id of ids) {
      keys[id + '_vol'] = grp[id].vol
      keys[id + '_tune'] = grp[id].tune
      keys[id + '_dec'] = grp[id].dec
    }
  }
  const bundle = bundleOf(keys)
  return GRIDT.fmap((info) => (P) => slotPattern(info, P, v, v.salt)).appLeft(bundle).squeezeJoin()
    .roomsize(fx.reverb.size)
    .delaytime(pat.dlytime)
    .delayfeedback(pat.dlyfb)
    .lpf(pat.cut)
}

// -- native arrange: one scene per section ----------------------------
const SCENE_DEFAULTS = { d: 1, l: 1, m: 1, h: 1, chaos: 1, feel_add: 0, rat: 1, salt: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  return bellLane(v, autoAt)
}

const FORM = [
  { name: 'INTRO', bars: 8, values: { d: 0.45, l: 1, m: 0.35, h: 0.25, chaos: 0.4, salt: 1 } },
  { name: 'BLOOM', bars: 16, values: { d: 0.7, l: 0.9, m: 0.7, h: 0.55, chaos: 0.6, salt: 2 } },
  { name: 'DRIFT', bars: 16, values: { d: 0.85, l: 0.85, m: 0.85, h: 0.8, feel_add: -1, salt: 3 } },
  { name: 'GLASS', bars: 16, values: { d: 0.9, l: 0.7, m: 1, h: 1, feel_add: 1, salt: 4 } },
  { name: 'SWELL', bars: 16, values: { d: 1.05, l: 0.7, m: 0.9, h: 1.05, chaos: 1.2, rat: 1.2, salt: 5 } },
  { name: 'SPARSE', bars: 8, values: { d: 0.55, l: 0.8, m: 0.3, h: 0.25, chaos: 0.4, salt: 6 } },
  { name: 'PEAK', bars: 16, values: { d: 1.1, l: 0.9, m: 1.1, h: 1.2, chaos: 1.2, rat: 1.3, salt: 7 } },
  { name: 'OUTRO', bars: 8, values: { d: 0.45, l: 0.9, m: 0.4, h: 0.3, chaos: 0.35, salt: 8 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
