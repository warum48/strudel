// Jazz core: pure, deterministic planning shared by the Jazz Pad helper and
// the Jazz Drummer helper. No Strudel or DOM imports: Node checkers can test
// every musical decision directly.
//
// Formula sources (rule-based, non-AI):
//  - rootless A/B voicings, guide tones and smooth voice leading (Bill Evans
//    rootless voicings, voice-leading distance minimisation);
//  - walking bass planned backward (root on 1, approach on 4, chord/scale
//    passing tones on 2 and 3, occasional enclosure, contour alternating);
//  - tempo-dependent swing ratio (short note ~100 ms, ratio 0.5..0.78);
//  - swing ride + hi-hat pedal on 2 & 4 + feathered kick + stochastic snare
//    comping with phrase tendencies and ghost-note velocities;
//  - solo: seeded cells on the chord scale, targeting guide tones, with rests.

import { labelParams } from './param-labels.js';

import { clamp, clamp01, hash4 } from './pure.js'

const mod = (n, m) => ((n % m) + m) % m
const num = (v, d = 0) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : d
}

export const CLOSED = 48 // lowest rootless voice
export const OPEN = 84 // highest rootless voice
export const DRUM_STEPS = 16
export const BASS_LOW = 28 // E1
export const BASS_HIGH = 55 // G3

export const PC_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']

// Chord qualities: chord tones, chord scale, guide tones (3rd / 7th, or the
// suspended 4th), and the two rootless voicings A (3-5-7-9 family) and B
// (7-9-3-5 family) as semitone intervals above the root.
export const QUALITIES = {
  maj7: {
    tones: [0, 4, 7, 11], scale: [0, 2, 4, 5, 7, 9, 11], guide: [4, 11],
    A: [4, 7, 11, 14], B: [11, 14, 16, 19],
  },
  m7: {
    tones: [0, 3, 7, 10], scale: [0, 2, 3, 5, 7, 9, 10], guide: [3, 10],
    A: [3, 7, 10, 14], B: [10, 14, 15, 19],
  },
  '7': {
    tones: [0, 4, 7, 10], scale: [0, 2, 4, 5, 7, 9, 10], guide: [4, 10],
    A: [4, 7, 10, 14], B: [10, 14, 16, 19],
  },
  m7b5: {
    tones: [0, 3, 6, 10], scale: [0, 1, 3, 5, 6, 8, 10], guide: [3, 10],
    A: [3, 6, 10, 14], B: [10, 14, 15, 18],
  },
  dim7: {
    tones: [0, 3, 6, 9], scale: [0, 2, 3, 5, 6, 8, 9], guide: [3, 9],
    A: [3, 6, 9, 14], B: [9, 14, 15, 18],
  },
  '7b9': {
    tones: [0, 4, 7, 10, 13], scale: [0, 1, 4, 5, 7, 8, 10], guide: [4, 10],
    A: [4, 7, 10, 13], B: [10, 13, 16, 19],
  },
  '7alt': {
    tones: [0, 4, 6, 10, 13, 15], scale: [0, 1, 4, 6, 7, 8, 10], guide: [4, 10],
    A: [4, 8, 10, 13], B: [10, 13, 16, 20],
  },
  '6': {
    tones: [0, 4, 7, 9], scale: [0, 2, 4, 5, 7, 9, 11], guide: [4, 9],
    A: [4, 7, 9, 14], B: [9, 14, 16, 19],
  },
  m6: {
    tones: [0, 3, 7, 9], scale: [0, 2, 3, 5, 7, 9, 10], guide: [3, 9],
    A: [3, 7, 9, 14], B: [9, 14, 15, 19],
  },
  '7sus4': {
    tones: [0, 5, 7, 10], scale: [0, 2, 5, 7, 9, 10], guide: [5, 10],
    A: [5, 7, 10, 14], B: [10, 14, 17, 20],
  },
  m9: {
    tones: [0, 3, 7, 10, 14], scale: [0, 2, 3, 5, 7, 9, 10], guide: [3, 10],
    A: [3, 7, 10, 14], B: [10, 14, 15, 19],
  },
  m11: {
    tones: [0, 3, 7, 10, 14, 17], scale: [0, 2, 3, 5, 7, 9, 10], guide: [3, 10],
    A: [3, 7, 10, 14], B: [10, 14, 15, 19],
  },
  maj9: {
    tones: [0, 4, 7, 11, 14], scale: [0, 2, 4, 5, 7, 9, 11], guide: [4, 11],
    A: [4, 7, 11, 14], B: [11, 14, 16, 19],
  },
  'maj7#11': {
    tones: [0, 4, 7, 11, 18], scale: [0, 2, 4, 6, 7, 9, 11], guide: [4, 11],
    A: [4, 7, 11, 18], B: [11, 14, 16, 18],
  },
  '13sus4': {
    tones: [0, 5, 7, 10, 14, 21], scale: [0, 2, 5, 7, 9, 10], guide: [5, 10],
    A: [5, 7, 10, 14], B: [10, 14, 17, 21],
  },
  maj: {
    tones: [0, 4, 7], scale: [0, 2, 4, 5, 7, 9, 11], guide: [4, 11],
    A: [4, 7, 14, 17], B: [11, 14, 16, 19],
  },
  m: {
    tones: [0, 3, 7], scale: [0, 2, 3, 5, 7, 9, 10], guide: [3, 10],
    A: [3, 7, 10, 14], B: [10, 14, 15, 19],
  },
}

const qualityCache = new Map()

// Quality for either a named jazz chord or a Harmony Bus chord carrying pcs.
export function qualityOf(chord) {
  if (chord && QUALITIES[chord.quality]) return QUALITIES[chord.quality]
  const raw = Array.isArray(chord?.pcs) && chord.pcs.length ? chord.pcs : null
  if (!raw) return QUALITIES.maj7
  const root = mod(Math.round(num(chord.root, 0)), 12)
  const tones = [...new Set(raw.map((pc) => mod(Math.round(num(pc, 0)) - root, 12)))].sort((a, b) => a - b)
  if (!tones.includes(0)) tones.unshift(0)
  const scale = Array.isArray(chord.scalePcs) && chord.scalePcs.length
    ? [...new Set(chord.scalePcs.map((pc) => mod(Math.round(num(pc, 0)) - root, 12)))].sort((a, b) => a - b)
    : tones.slice()
  if (!scale.includes(0)) scale.unshift(0)
  const key = tones.join(',') + '|' + scale.join(',')
  let q = qualityCache.get(key)
  if (!q) {
    const guide = tones.filter((iv) => iv !== 0).slice(-2)
    const A = tones.slice(0, 4)
    const B = tones.slice(1, 4).concat([12 + (tones[0] || 0)])
    q = { tones, scale, guide: guide.length ? guide : [7], A, B }
    qualityCache.set(key, q)
  }
  return q
}

// Built-in forms: bars of [semitone offset above the key root, quality].
// Acid/Corea forms come first: chromatic-mediant and modal vamps without
// dominant-seventh cadences; the functional standards remain available.
export const JAZZ_FORMS = [
  {
    id: 'corea-mediant', name: 'Corea mediant',
    bars: [
      [0, 'm9'], [0, 'm9'],
      [9, 'maj9'], [9, 'maj9'],
      [5, 'm11'], [5, 'm11'],
      [3, 'maj9'], [3, 'maj9'],
    ],
  },
  {
    id: 'modal-vamp', name: 'Modal vamp',
    bars: [
      [0, 'm9'], [0, 'm9'],
      [5, 'm11'], [5, 'm11'],
      [8, 'maj7#11'], [8, 'maj7#11'],
      [3, 'maj9'], [3, 'maj9'],
    ],
  },
  {
    id: 'ii-v-i', name: 'ii-V-I',
    bars: [[2, 'm7'], [7, '7'], [0, 'maj7'], [0, 'maj7']],
  },
  {
    id: 'blues', name: 'Jazz blues (12)',
    bars: [
      [0, '7'], [0, '7'], [0, '7'], [0, '7'],
      [5, '7'], [5, '7'], [0, '7'], [0, '7'],
      [7, '7'], [5, '7'], [0, '7'], [7, '7'],
    ],
  },
  {
    id: 'minor-ii-v-i', name: 'Minor ii-V-i',
    bars: [[2, 'm7b5'], [7, '7b9'], [0, 'm7'], [0, 'm7']],
  },
  {
    id: 'turnaround', name: 'I-vi-ii-V',
    bars: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, '7']],
  },
]

export const JAZZ_COMBO_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'mood', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'dens', def: 0.75, min: 0, max: 1, step: 0.005 },
  { key: 'form', def: 1, min: 0, max: JAZZ_FORMS.length - 1, step: 1, options: JAZZ_FORMS.map((f) => f.name) },
  { key: 'voicing', def: 4, min: 0, max: 4, step: 1, options: ['Auto', 'Rootless', 'Quartal', 'Open', 'Wide'] },
  { key: 'spice', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'follow', def: 1, min: 0, max: 1, step: 1, options: ['Manual', 'Track key'] },
  { key: 'root', def: 3, min: 0, max: 11, step: 1 },
  { key: 'swing', def: 0.535, min: 0, max: 1, step: 0.005 },
  { key: 'solo', def: 0.79, min: 0, max: 1, step: 0.005 },
  { key: 'keys_oct', def: -1, min: -2, max: 2, step: 1 },
  { key: 'solo_oct', def: 0, min: -2, max: 2, step: 1 },
  { key: 'half', def: 0, min: 0, max: 1, step: 1, options: ['Normal', 'Half-time'] },
  { key: 'keys_voice', def: 1, min: 0, max: 1, step: 1, options: ['Rhodes', 'Crate Pad'] },
  { key: 'solo_voice', def: 1, min: 0, max: 2, step: 1, options: ['Rhodes', 'Theremin', 'Moog'] },
  { key: 'keysv', def: 1.08, min: 0, max: 1.5, step: 0.01 },
  { key: 'bassv', def: 0.46, min: 0, max: 1.5, step: 0.01 },
  { key: 'cut', def: 3650, min: 50, max: 8000, step: 50 },
  { key: 'verb', def: 0.75, min: 0, max: 1, step: 0.01 },
  { key: 'seed', def: 34, min: 0, max: 64, step: 1 },
])

export const JAZZ_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.5, min: 0, max: 1.5, step: 0.01 },
  { key: 'mood', def: 0.81, min: 0, max: 1, step: 0.005 },
  { key: 'dens', def: 0.955, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0.515, min: 0, max: 1, step: 0.005 },
  { key: 'link', def: 1, min: 0, max: 1, step: 1, options: ['Free', 'Follow Pad'] },
  { key: 'half', def: 0, min: 0, max: 1, step: 1, options: ['Normal', 'Half-time'] },
  { key: 'fill', def: 0.77, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 41, min: 0, max: 64, step: 1 },
])

// ---------------------------------------------------------------- harmony

const SUBSTITUTABLE_DOMINANT = new Set(['7', '7b9', '7alt'])
const COLOR_QUARTAL = new Set(['m9', 'm11', '13sus4', '7sus4'])
const COLOR_OPEN = new Set(['maj9', 'maj7#11'])

export function chordAt(P, bar) {
  const b = Math.floor(num(bar, 0))
  const forBar = (c) => c && (c.bar == null || Math.floor(num(c.bar, 0)) === b)
  const ov = forBar(P?.chord) ? P.chord : (forBar(P?.nextChord) ? P.nextChord : null)
  if (ov && Number.isFinite(Number(ov.root))) {
    const root = mod(Math.round(num(ov.root, 0)), 12)
    const quality = typeof ov.quality === 'string' && ov.quality ? ov.quality : 'maj7'
    const pcs = Array.isArray(ov.pcs) && ov.pcs.length ? ov.pcs.map((x) => mod(Math.round(num(x, 0)), 12)) : null
    let scalePcs = Array.isArray(ov.scalePcs) && ov.scalePcs.length ? ov.scalePcs.map((x) => mod(Math.round(num(x, 0)), 12)) : null
    if (!scalePcs && P?.scale && Array.isArray(P.scale.steps)) {
      const sr = mod(Math.round(num(P.scale.root ?? P.key?.root ?? root, 0)), 12)
      scalePcs = [...new Set(P.scale.steps.map((iv) => mod(sr + Math.round(num(iv, 0)), 12)))]
    }
    return { root, quality, symbol: PC_NAMES[root] + quality, form: ov.form || 'bus', bar: b, pcs, scalePcs }
  }
  const formIdx = clamp(Math.round(num(P.form, 0)), 0, JAZZ_FORMS.length - 1)
  const form = JAZZ_FORMS[formIdx]
  const root = mod(Math.round(num(P.root, 0)), 12)
  const L = form.bars.length
  const phase = mod(Math.floor(num(bar, 0)), L)
  const [offset, rawQuality] = form.bars[phase]
  let absRoot = mod(root + offset, 12)
  let q = QUALITIES[rawQuality] ? rawQuality : 'maj7'

  // Reharmonisation spice: deterministic substitutions on dominant chords
  // (tritone substitution and backdoor bVII7). Modal/Corea forms have no
  // dominants, so they keep their harmony clean.
  const spice = clamp01(num(P.spice, 0.25))
  if (spice > 0.001 && SUBSTITUTABLE_DOMINANT.has(q)) {
    const seed = Math.round(num(P.seed, 7))
    const roll = hash4(seed, 131, phase, formIdx)
    if (roll < spice * 0.55) {
      absRoot = mod(absRoot + 6, 12)
      if (q === '7') q = '7b9'
    } else if (roll < spice * 0.8) {
      absRoot = mod(absRoot - 2, 12)
      q = '7alt'
    }
  }
  return {
    root: absRoot,
    quality: q,
    symbol: PC_NAMES[absRoot] + q,
    form: form.id,
    bar: Math.floor(num(bar, 0)),
  }
}

export function voiceLeadDistance(a, b) {
  const sa = [...a].sort((x, y) => x - y)
  const sb = [...b].sort((x, y) => x - y)
  let total = 0
  const n = Math.min(sa.length, sb.length)
  for (let i = 0; i < n; i++) total += Math.abs(sa[i] - sb[i])
  total += Math.abs(sa.length - sb.length) * 6
  return total
}

function registerPenalty(pitches) {
  const mean = pitches.reduce((s, p) => s + p, 0) / pitches.length
  return Math.abs(mean - 64) * 0.06
}

function placeTemplate(root, intervals, lo = CLOSED, hi = OPEN, maxSpan = 22) {
  const out = []
  for (let k = 2; k <= 6; k++) {
    const pitches = intervals.map((iv) => root + 12 * k + iv)
    if (Math.min(...pitches) < lo) continue
    if (Math.max(...pitches) > hi) continue
    if (Math.max(...pitches) - Math.min(...pitches) > maxSpan) continue
    out.push(pitches)
  }
  return out
}

function rootlessCandidates(chord) {
  const q = QUALITIES[chord.quality] || QUALITIES.maj7
  const out = []
  const seen = new Set()
  for (const [label, template] of [['A', q.A], ['B', q.B]]) {
    for (const pitches of placeTemplate(chord.root, template)) {
      const key = pitches.join(',')
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ label, pitches })
    }
  }
  return out.sort((a, b) => registerPenalty(a.pitches) - registerPenalty(b.pitches)
    || a.pitches[0] - b.pitches[0])
}

// Stacked-fourths vocabulary: Corea / McCoy Tyner / acid-jazz quartal color.
// The stack walks up the chord scale, so every note stays inside the chord's
// own mode while the fourths stay close to perfect fourths.
function quartalCandidates(chord) {
  const q = QUALITIES[chord.quality] || QUALITIES.maj7
  const pcs = new Set(q.scale.map((iv) => mod(chord.root + iv, 12)))
  const bases = [
    chord.root,
    mod(chord.root + q.guide[0], 12),
    mod(chord.root + q.guide[1], 12),
    mod(chord.root + 2, 12),
    mod(chord.root + 7, 12),
  ]
  const out = []
  const seen = new Set()
  for (const basePc of bases) {
    for (let oct = 3; oct <= 4; oct++) {
      const first = basePc + 12 * oct
      if (first < CLOSED || first > 70) continue
      const pitches = [first]
      let cur = first
      let ok = true
      for (let k = 0; k < 3; k++) {
        let next = null
        let bestDiff = Infinity
        for (let m = cur + 3; m <= cur + 8; m++) {
          if (!pcs.has(mod(m, 12))) continue
          const diff = Math.abs((m - cur) - 5)
          if (diff < bestDiff || (diff === bestDiff && (next == null || m < next))) {
            bestDiff = diff
            next = m
          }
        }
        if (next == null) {
          ok = false
          break
        }
        pitches.push(next)
        cur = next
      }
      if (!ok) continue
      if (pitches[3] > OPEN || pitches[3] - pitches[0] > 22) continue
      const key = pitches.join(',')
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ label: 'Q', pitches })
    }
  }
  return out.sort((a, b) => registerPenalty(a.pitches) - registerPenalty(b.pitches)
    || a.pitches[0] - b.pitches[0]).slice(0, 8)
}

const OPEN_TEMPLATES = {
  maj7: [4, 11, 14, 21],
  maj9: [4, 11, 14, 21],
  'maj7#11': [4, 11, 14, 18],
  m7: [0, 5, 10, 15],
  m9: [0, 5, 10, 15],
  m11: [0, 5, 10, 15],
  '7': [10, 14, 16, 21],
  '7b9': [10, 13, 16, 21],
  '7alt': [10, 13, 16, 20],
  '7sus4': [5, 10, 14, 21],
  '13sus4': [5, 10, 14, 21],
  m7b5: [3, 6, 10, 15],
  dim7: [3, 6, 9, 14],
  '6': [4, 7, 9, 14],
  m6: [3, 7, 9, 14],
  maj: [4, 7, 14, 19],
  m: [3, 7, 10, 14],
}

// Open / So-What style four-voice spread: open fifths/fourths with the
// guide tones and one color tone; a different flavor from smooth rootless.
function openCandidates(chord) {
  const template = OPEN_TEMPLATES[chord.quality] || OPEN_TEMPLATES.maj7
  return placeTemplate(chord.root, template).map((pitches) => ({ label: 'O', pitches }))
}
// Wide / spread four-voice chords: root + fifth low, then thirds/sevenths
// opened up by an octave (like D-A-F for a D minor triad). A drop-2/drop-3
// family spread that puts air between the hands.
const WIDE_TEMPLATES = {
  maj7: [0, 7, 16, 23],
  maj9: [0, 7, 16, 26],
  'maj7#11': [0, 7, 18, 23],
  m7: [0, 7, 15, 22],
  m9: [0, 7, 15, 26],
  m11: [0, 7, 17, 22],
  '7': [0, 7, 16, 22],
  '7b9': [0, 7, 16, 20],
  '7alt': [0, 7, 18, 20],
  '7sus4': [0, 7, 17, 22],
  '13sus4': [0, 7, 17, 22],
  m7b5: [0, 6, 15, 22],
  dim7: [0, 6, 15, 21],
  '6': [0, 7, 16, 21],
  m6: [0, 7, 15, 21],
  maj: [0, 7, 16],
  m: [0, 7, 15],
}

function wideCandidates(chord) {
  const template = WIDE_TEMPLATES[chord.quality] || WIDE_TEMPLATES.maj7
  return placeTemplate(chord.root, template, 40, 88, 30)
    .map((pitches) => ({ label: 'W', pitches }))
    .sort((a, b) => registerPenalty(a.pitches) - registerPenalty(b.pitches)
      || a.pitches[0] - b.pitches[0])
}


export function voicingCandidates(chord, style = 0) {
  if (!QUALITIES[chord.quality] && Array.isArray(chord.pcs) && chord.pcs.length) {
    const ivs = [...new Set(chord.pcs.map((pc) => mod(Math.round(num(pc, 0)) - chord.root, 12)))].sort((a, b) => a - b)
    if (!ivs.includes(0)) ivs.unshift(0)
    const custom = placeTemplate(chord.root, ivs, 48, 84, 28).map((pitches) => ({ label: 'B', pitches }))
    if (custom.length) return custom
  }
  const q = QUALITIES[chord.quality] || QUALITIES.maj7
  let list
  if (style === 1) list = rootlessCandidates(chord)
  else if (style === 2) list = quartalCandidates(chord)
  else if (style === 3) list = openCandidates(chord)
  else if (style === 4) list = wideCandidates(chord)
  else if (COLOR_QUARTAL.has(chord.quality)) list = quartalCandidates(chord)
  else if (COLOR_OPEN.has(chord.quality)) list = openCandidates(chord)
  else list = rootlessCandidates(chord)
  if (list.length) return list
  if (style === 4) return openCandidates(chord).length ? openCandidates(chord) : rootlessCandidates(chord)
  if (style === 3) return quartalCandidates(chord).length ? quartalCandidates(chord) : rootlessCandidates(chord)
  if (style === 2) return rootlessCandidates(chord)
  return rootlessCandidates(chord)
}

export function voicingForChord(chord, previous = [60, 62, 64, 66], style = 0) {
  const list = voicingCandidates(chord, style)
  if (!list.length) {
    const q = qualityOf(chord)
    const pitches = q.A.map((iv) => 48 + mod(chord.root + iv, 12))
    return { pitches: pitches.sort((a, b) => a - b), label: 'A' }
  }
  let best = list[0]
  let bestCost = Infinity
  for (const cand of list) {
    const cost = voiceLeadDistance(cand.pitches, previous) + registerPenalty(cand.pitches)
    if (cost < bestCost) {
      bestCost = cost
      best = cand
    }
  }
  return { pitches: [...best.pitches], label: best.label }
}

const voicingCache = new Map()

export function voicingsForForm(P) {
  const formIdx = clamp(Math.round(num(P.form, 0)), 0, JAZZ_FORMS.length - 1)
  const root = mod(Math.round(num(P.root, 0)), 12)
  const style = clamp(Math.round(num(P.voicing, 4)), 0, 4)
  const seed = Math.round(num(P.seed, 7))
  const spice = Math.round(clamp01(num(P.spice, 0.25)) * 1000)
  const key = `${formIdx}|${root}|${style}|${seed}|${spice}`
  const cached = voicingCache.get(key)
  if (cached) return cached.map((v) => ({ ...v, pitches: [...v.pitches] }))

  const form = JAZZ_FORMS[formIdx]
  const chords = form.bars.map((_, i) => chordAt(P, i))
  const lists = chords.map((c) => voicingCandidates(c, style))
  let bestPath = null
  let bestCost = Infinity

  for (let start = 0; start < lists[0].length; start++) {
    let prev = lists[0].map((_, i) => (i === start ? registerPenalty(lists[0][i].pitches) : Infinity))
    const back = []
    for (let ci = 1; ci < chords.length; ci++) {
      const cur = []
      const bp = []
      for (let j = 0; j < lists[ci].length; j++) {
        let bc = Infinity
        let bi = 0
        for (let i = 0; i < lists[ci - 1].length; i++) {
          const cost = prev[i]
            + voiceLeadDistance(lists[ci - 1][i].pitches, lists[ci][j].pitches)
            + registerPenalty(lists[ci][j].pitches)
          if (cost < bc) {
            bc = cost
            bi = i
          }
        }
        cur.push(bc)
        bp.push(bi)
      }
      back.push(bp)
      prev = cur
    }
    let end = 0
    let total = Infinity
    for (let i = 0; i < lists[chords.length - 1].length; i++) {
      const cost = prev[i] + voiceLeadDistance(lists[chords.length - 1][i].pitches, lists[0][start].pitches)
      if (cost < total) {
        total = cost
        end = i
      }
    }
    if (total < bestCost) {
      bestCost = total
      const path = new Array(chords.length)
      path[chords.length - 1] = lists[chords.length - 1][end]
      let idx = end
      for (let ci = chords.length - 1; ci >= 1; ci--) {
        idx = back[ci - 1][idx]
        path[ci - 1] = lists[ci - 1][idx]
      }
      bestPath = path.map((c) => ({ pitches: [...c.pitches], label: c.label }))
    }
  }

  if (!bestPath) {
    bestPath = chords.map((c) => voicingForChord(c, [60, 62, 64, 66], style))
  }
  if (voicingCache.size > 64) voicingCache.clear()
  voicingCache.set(key, bestPath)
  return bestPath.map((v) => ({ ...v, pitches: [...v.pitches] }))
}

// ---------------------------------------------------------------- feel

// mood -> density / velocities; tempo -> swing ratio. Both helpers call this
// with the same parameters (or the drummer reads the combo's raw params from
// the bus), so relaxed harmony automatically means a relaxed drummer.
export function feelOf(P, bpm = null) {
  const mood = clamp01(num(P.mood, 0.55))
  const dens = clamp01(num(P.dens, 0.5))
  const speed = clamp(num(bpm == null ? P.bpm : bpm, 30, 340) || 120, 30, 340)
  const swingAmount = clamp01(num(P.swing, 1))
  const density = clamp01(0.16 + 0.56 * mood + 0.34 * dens * (0.4 + 0.6 * mood))
  const swingRoom = clamp(0.5 - speed / 600, 0, 0.28)
  const swingRatio = 0.5 + swingAmount * swingRoom
  const ghost = clamp01(0.04 + 0.2 * density)
  return {
    mood,
    dens,
    bpm: speed,
    density,
    ghost,
    swingRatio,
    rideVel: 0.7 + 0.3 * mood,
    hatVel: 0.5 + 0.25 * mood,
    kickVel: 0.35 + 0.25 * mood,
  }
}

// ---------------------------------------------------------------- bass

const nearestMidiPc = (pc, center, lo, hi) => {
  let best = lo
  let bestD = Infinity
  for (let m = lo; m <= hi; m++) {
    if (mod(m, 12) !== mod(Math.round(pc), 12)) continue
    const d = Math.abs(m - center)
    if (d < bestD || (d === bestD && m < best)) {
      bestD = d
      best = m
    }
  }
  return best
}

const pitchClassesOf = (root, intervals) => new Set(intervals.map((iv) => mod(root + iv, 12)))

const nearestPcMidi = (pcs, target, lo, hi, avoid = null) => {
  let best = lo
  let bestD = Infinity
  for (let m = lo; m <= hi; m++) {
    if (!pcs.has(mod(m, 12))) continue
    if (avoid != null && m === avoid) continue
    const d = Math.abs(m - target)
    if (d < bestD || (d === bestD && m < best)) {
      bestD = d
      best = m
    }
  }
  return best
}

export function planBass(P, bar, bpm = 120) {
  const seed = Math.round(num(P.seed, 7))
  const chord = chordAt(P, bar)
  const next = chordAt(P, bar + 1)
  const q = qualityOf(chord)
  const chordPcs = chord.pcs ? new Set(chord.pcs) : pitchClassesOf(chord.root, q.tones)
  const scalePcs = chord.scalePcs ? new Set(chord.scalePcs) : pitchClassesOf(chord.root, q.scale)

  const dir = mod(Math.floor(bar / 2) + seed, 2) === 0 ? 1 : -1
  const center = 39 + dir * 3
  const b1 = nearestMidiPc(chord.root, center, BASS_LOW, BASS_HIGH)
  const nextNear = nearestMidiPc(next.root, clamp(b1 + dir * 2, BASS_LOW + 3, BASS_HIGH - 3), BASS_LOW, BASS_HIGH)

  const approachType = hash4(seed, 31, bar, 0)
  const fromAbove = hash4(seed, 32, bar, 0) < 0.5
  const sign = fromAbove ? 1 : -1
  let approach = nextNear + sign
  if (approach < BASS_LOW || approach > BASS_HIGH) approach = nextNear - sign

  const t2 = b1 + (approach - b1) / 3
  const b2 = nearestPcMidi(chordPcs, t2, BASS_LOW, BASS_HIGH, b1)

  let b3
  const doubleChromatic = approachType < 0.10
  if (doubleChromatic) {
    b3 = approach + (approach > nextNear ? 1 : -1)
    if (b3 < BASS_LOW || b3 > BASS_HIGH) b3 = approach + (nextNear - approach)
  } else {
    const t3 = b1 + (2 * (approach - b1)) / 3
    b3 = nearestPcMidi(scalePcs, t3, BASS_LOW, BASS_HIGH, b2)
  }

  const enclosure = approachType >= 0.10 && approachType < 0.25
  const notes = [
    { slot: 0, midi: b1, dur: 0.9, vel: 1, role: 'root' },
    { slot: 4, midi: b2, dur: 0.9, vel: 0.88, role: 'chord' },
  ]
  if (enclosure) {
    let upper = nearestPcMidi(scalePcs, nextNear + 3, BASS_LOW, BASS_HIGH)
    if (upper <= nextNear) upper = Math.min(BASS_HIGH, nextNear + 2)
    const lower = nextNear - 1 >= BASS_LOW ? nextNear - 1 : nextNear + 1
    notes.push({ slot: 8, midi: b3, dur: 0.9, vel: 0.85, role: 'passing' })
    notes.push({ slot: 12, midi: upper, dur: 0.45, vel: 0.8, role: 'enclosure' })
    notes.push({ slot: 14, midi: lower, dur: 0.45, vel: 0.9, role: 'approach' })
  } else {
    notes.push({ slot: 8, midi: b3, dur: 0.9, vel: 0.85, role: doubleChromatic ? 'chromatic' : 'passing' })
    notes.push({ slot: 12, midi: approach, dur: 0.9, vel: 0.95, role: 'approach' })
  }
  return notes
}

// ---------------------------------------------------------------- keys

// Comping rhythms in beats: [beat, durationBeats].
export const SWING_RHYTHMS = [
  { id: 'charleston', hits: [[0, 1.4], [1.5, 0.5], [3, 0.8]] },
  { id: 'anticipation', hits: [[0, 1], [1.5, 1.4], [3.5, 0.4]] },
  { id: 'sparse', hits: [[0, 1.7], [2, 1.7]] },
  { id: 'syncopated', hits: [[0, 0.75], [1, 0.75], [2.5, 1.2]] },
  { id: 'push', hits: [[0, 0.5], [0.5, 0.5], [1.5, 1], [2.5, 1.2]] },
  { id: 'ballad', hits: [[0, 3.4]] },
  { id: 'two-three', hits: [[1, 1], [2, 1.5]] },
  { id: 'offbeat', hits: [[0, 0.8], [1.5, 0.8], [2.5, 1.2]] },
]

function chooseRhythm(P, bar, feel) {
  const seed = Math.round(num(P.seed, 7))
  const target = 1 + 3.2 * feel.density
  const weights = SWING_RHYTHMS.map((r) => Math.exp(-Math.pow(r.hits.length - target, 2) / 1.4))
  const total = weights.reduce((s, w) => s + w, 0)
  let pick = hash4(seed, 11, bar, 0) * total
  let idx = 0
  for (let i = 0; i < weights.length; i++) {
    pick -= weights[i]
    if (pick <= 0) {
      idx = i
      break
    }
  }
  // Anti-repetition: shade the previous bar's pick by moving one step in the
  // same density band when the hash selects it twice in a row.
  const prevTotal = total
  let prevPick = hash4(seed, 11, bar - 1, 0) * prevTotal
  let prevIdx = 0
  for (let i = 0; i < weights.length; i++) {
    prevPick -= weights[i]
    if (prevPick <= 0) {
      prevIdx = i
      break
    }
  }
  if (bar > 0 && idx === prevIdx) idx = (idx + 1) % SWING_RHYTHMS.length
  return SWING_RHYTHMS[idx]
}

export function planKeys(P, bar, bpm = 120) {
  const feel = feelOf(P, bpm)
  const seed = Math.round(num(P.seed, 7))
  const chord = chordAt(P, bar)
  const b = Math.floor(num(bar, 0))
  const hasOverride = P?.chord && (P.chord.bar == null || Math.floor(num(P.chord.bar, 0)) === b)
  let voicing
  if (hasOverride) {
    const style = clamp(Math.round(num(P.voicing, 4)), 0, 4)
    voicing = voicingForChord(chord, [60, 62, 64, 66], style).pitches
  } else {
    const cycle = voicingsForForm(P)
    const idx = mod(b, JAZZ_FORMS[clamp(Math.round(num(P.form, 0)), 0, JAZZ_FORMS.length - 1)].bars.length)
    voicing = cycle[idx].pitches
  }
  const rhythm = chooseRhythm(P, bar, feel)
  const jitter = 0.88 + 0.24 * hash4(seed, 12, bar, 1)
  const hits = rhythm.hits.map(([beat, durBeats], k) => {
    const slot = clamp(Math.round(beat * 4), 0, 15)
    const strong = slot % 4 === 0
    return {
      slot,
      pitches: [...voicing],
      vel: (strong ? 1 : 0.82) * jitter * (0.9 + 0.15 * (k === 0 ? 1 : 0)),
      dur: Math.max(0.25, Math.min(durBeats, (16 - slot) / 4) * 1.15),
      rhythm: rhythm.id,
    }
  }).sort((a, b) => a.slot - b.slot)
  return { chord, rhythm: rhythm.id, hits, swingRatio: feel.swingRatio, feel }
}

// ---------------------------------------------------------------- solo

const SOLO_CELLS = [
  [0, 1, 2, 1],
  [0, 2, 4, 2],
  [2, 1, 0, 1],
  [0, 1, 2, 4],
  [4, 2, 1, 0],
  [2, 4, 2, 1, 0],
]

const SOLO_RHYTHMS = {
  4: [
    [0, 2, 4, 8],
    [0, 2, 6, 8],
    [0, 4, 6, 10],
    [0, 2, 4, 6],
    [2, 4, 6, 8],
  ],
  5: [
    [0, 2, 4, 6, 10],
    [0, 2, 4, 8, 10],
    [0, 2, 6, 8, 10],
  ],
}

function scalePitches(chord, lo = 57, hi = 86) {
  const q = qualityOf(chord)
  const pcs = chord.scalePcs ? new Set(chord.scalePcs) : new Set(q.scale.map((iv) => mod(chord.root + iv, 12)))
  const out = []
  for (let m = lo; m <= hi; m++) if (pcs.has(mod(m, 12))) out.push(m)
  return out
}

export function planSolo(P, bar, bpm = 120) {
  const feel = feelOf(P, bpm)
  const soloGate = clamp01(num(P.solo, 0.5))
  if (soloGate <= 0.001) return { notes: [], chord: chordAt(P, bar), feel }
  const seed = Math.round(num(P.seed, 7))
  const chord = chordAt(P, bar)
  const q = qualityOf(chord)
  const prob = clamp01(0.14 + 0.62 * feel.mood + 0.2 * feel.dens) * soloGate
  if (hash4(seed, 71, bar, 0) > prob) return { notes: [], chord, feel }

  const cellIdx = Math.floor(hash4(seed, 72, bar, 0) * SOLO_CELLS.length) % SOLO_CELLS.length
  const cell = SOLO_CELLS[cellIdx]
  const rhythms = SOLO_RHYTHMS[cell.length] || SOLO_RHYTHMS[4]
  const rhythm = rhythms[Math.floor(hash4(seed, 73, bar, 0) * rhythms.length) % rhythms.length]
  const scale = scalePitches(chord)
  if (!scale.length) return { notes: [], chord, feel }

  const guidePcs = [
    mod(chord.root + q.guide[0], 12),
    mod(chord.root + q.guide[1], 12),
    mod(chord.root + 2, 12),
  ]
  const targetPc = guidePcs[Math.floor(hash4(seed, 74, bar, 0) * guidePcs.length) % guidePcs.length]
  const center = 68 + (hash4(seed, 75, bar, 0) - 0.5) * 12
  let startIdx = 0
  let bestD = Infinity
  for (let i = 0; i < scale.length; i++) {
    if (mod(scale[i], 12) !== targetPc) continue
    const d = Math.abs(scale[i] - center)
    if (d < bestD) {
      bestD = d
      startIdx = i
    }
  }
  const notes = cell.slice(0, rhythm.length).map((deg, k) => {
    let idx = startIdx + deg
    if (idx < 0) idx = -idx
    if (idx >= scale.length) idx = 2 * (scale.length - 1) - idx
    idx = clamp(idx, 0, scale.length - 1)
    const slot = rhythm[k]
    const nextSlot = k + 1 < rhythm.length ? rhythm[k + 1] : Math.min(15, slot + 2)
    const durSlots = Math.max(1, nextSlot - slot)
    return {
      slot,
      midi: scale[idx],
      dur: (durSlots * 0.25) * 1.05,
      vel: (slot % 4 === 0 ? 1 : 0.82) * (0.85 + 0.2 * hash4(seed, 76, bar, k)),
      cell: cellIdx,
    }
  })
  return { notes, chord, cell: cellIdx, feel }
}

export function planCombo(P, bar, bpm = 120) {
  const keysPlan = planKeys(P, bar, bpm)
  const bass = planBass(P, bar, bpm)
  const soloPlan = planSolo(P, bar, bpm)
  const feel = keysPlan.feel
  return {
    bar: Math.floor(num(bar, 0)),
    chord: keysPlan.chord,
    rhythm: keysPlan.rhythm,
    keys: keysPlan.hits,
    bass,
    solo: soloPlan.notes,
    swingRatio: feel.swingRatio,
    feel,
  }
}

// ---------------------------------------------------------------- drums

export function planDrums(P, bar, bpm = 120) {
  const feel = feelOf(P, bpm)
  const seed = Math.round(num(P.seed, 7))
  const b = Math.floor(num(bar, 0))
  const steps = Array.from({ length: DRUM_STEPS }, (_, slot) => ({ slot, hits: [] }))
  const add = (slot, part, vel) => {
    const s = clamp(Math.round(slot), 0, DRUM_STEPS - 1)
    steps[s].hits.push({ part, vel: clamp(vel, 0.05, 1.5) })
  }

  // Ride cymbal: quarter notes + skip note on the "and" of 2 and 4.
  for (const slot of [0, 4, 8, 12]) {
    const accent = slot === 4 || slot === 12 ? 1.08 : 0.94
    const jit = 0.94 + 0.12 * hash4(seed, 41, b, slot)
    add(slot, 'ride', accent * feel.rideVel * jit)
  }
  for (const slot of [6, 14]) {
    const jit = 0.88 + 0.24 * hash4(seed, 42, b, slot)
    add(slot, 'ride', 0.58 * feel.rideVel * jit)
  }

  // Hi-hat pedal closes on 2 and 4.
  for (const slot of [4, 12]) add(slot, 'foothat', feel.hatVel * (0.9 + 0.2 * hash4(seed, 43, b, slot)))

  // Feathered bass drum on all four beats, with an occasional soft accent.
  for (const slot of [0, 4, 8, 12]) add(slot, 'kick', feel.kickVel * 0.85 * (0.9 + 0.2 * hash4(seed, 44, b, slot)))
  if (hash4(seed, 45, b, 0) < 0.2 + 0.25 * feel.density) add(0, 'kick', 0.55 + 0.2 * feel.mood)

  // Phrase tendency: 2-3 favoured comping slots for a 4-bar block.
  const block = Math.floor(b / 4)
  const compSlots = [2, 3, 6, 7, 10, 11, 14, 15]
  const favored = new Set()
  for (let k = 0; k < 2; k++) {
    const slot = compSlots[Math.floor(hash4(seed, 60 + k, block, 5) * compSlots.length) % compSlots.length]
    favored.add(slot)
  }

  const table = [
    [2, 0.04], [3, 0.02], [6, 0.10], [7, 0.03],
    [10, 0.07], [11, 0.03], [14, 0.11], [15, 0.04],
  ]
  const scale = 0.35 + 0.9 * feel.density
  for (const [slot, base] of table) {
    let p = base * scale * (favored.has(slot) ? 2 : 1)
    if (hash4(seed, 80 + slot, b, 0) >= p) continue
    add(slot, 'ghost', 0.2 + 0.15 * feel.density + 0.04 * hash4(seed, 91 + slot, b, 0))
    if (hash4(seed, 90 + slot, b, 0) < 0.08 + 0.22 * feel.density) {
      add(slot, 'snare', 0.5 + 0.25 * feel.mood + 0.1 * hash4(seed, 92 + slot, b, 0))
    }
  }

  // Loose accent on beat 3, more likely when driving.
  if (hash4(seed, 46, b, 0) < 0.08 * scale) {
    add(8, 'snare', 0.48 + 0.2 * feel.mood)
  }

  // Fill at the end of an 8-bar phrase, when `fill` is raised.
  const fillAmt = clamp01(num(P.fill, 0.25))
  if (b % 8 === 7 && hash4(seed, 47, b, 0) < fillAmt * (0.35 + 0.65 * feel.density)) {
    const fillSlots = hash4(seed, 48, b, 0) < 0.5 ? [12, 13, 14, 15] : [10, 12, 14, 15]
    const fillParts = ['snare', 'tom2', 'snare', 'tom1']
    fillSlots.forEach((slot, k) => {
      add(slot, fillParts[k], 0.5 + 0.12 * k + 0.18 * feel.mood)
    })
  }

  return {
    bar: b,
    steps,
    swingRatio: feel.swingRatio,
    feel,
  }
}
