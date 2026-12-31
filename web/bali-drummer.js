// BALI DRUMMER generator for the STRUDEX panel.
//
// Encapsulated overlay: any track can add one lane
//
//   $: baliDrummer({
//     label: 'bali.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     dens: slider(0.6, 0, 1, 0.005),
//     // ... brain params and per-voice vol/tune/dec
//   })
//
// One cycle is one gongan: 8 beats on a 32-step sixteenth grid, in the Balinese
// pelog selisir scale. The generator builds the colotomic gong cycle, paired
// kendang (lanang/wadon) in the Balinese stroke language, interlocking gangsa
// kotekan (nyog cag / ubit telu / ubit empat), reyong, jegogan and ceng-ceng.
// Paired metallophones are detuned on purpose (ombak). No samples: every voice
// is synthesized.
//
// The panel registers this function into the Strudel eval scope and scans the
// call as the instrument `bali.drums` (+ kendang/gongs/gangsa/brain TONE
// groups). No UI, FORM, instruments or top-level constants are touched.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

// ── tuning ────────────────────────────────────────────────────────────────
// Pelog selisir (the gong kebyar mode): five tones per octave with uneven
// steps, approximated here in semitones as ding dong deng dung dang.
const SAIH = [0, 1, 3, 7, 8]
const BASE = 62 // D, the gong tone
const scaleMidi = (deg, oct = 0) => {
  const d = Math.floor(deg)
  return BASE + 12 * (oct + Math.floor(d / 5)) + SAIH[((d % 5) + 5) % 5]
}

// ── parameters ────────────────────────────────────────────────────────────
export const BALI_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'energy', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'style', def: 0, min: 0, max: 3, step: 1, options: ['Gilak', 'Bapang', 'Pengawak', 'Kebyar'] },
  { key: 'kotekan', def: 0, min: 0, max: 2, step: 1, options: ['Nyog cag', 'Ubit telu', 'Ubit empat'] },
  { key: 'pace', def: 1, min: 0, max: 2, step: 1, options: ['Half', 'Normal', 'Double'] },
  { key: 'angsel', def: 0.45, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'ombak', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'lilt', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'human', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'drift', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'rev_size', def: 2.5, min: 0.1, max: 8, step: 0.1 },
  { key: 'kendang', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'gangsa', def: 1.1, min: 0, max: 1.5, step: 0.01 },
  { key: 'reyong', def: 0.95, min: 0, max: 1.5, step: 0.01 },
  { key: 'gongs', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'ceng', def: 0.95, min: 0, max: 1.5, step: 0.01 },
])
const VOICE_IDS = ['gong', 'kempur', 'kemong', 'kempli', 'kajar', 'ceng', 'klanang', 'kwadon', 'gangsa', 'reyong', 'jegogan']
for (const id of VOICE_IDS) {
  BALI_DRUMMER_PARAMS.push(
    { key: id + '_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
    { key: id + '_tune', def: 0, min: -12, max: 12, step: 0.1 },
    { key: id + '_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  )
}
labelParams(BALI_DRUMMER_PARAMS);
const DEFAULTS = Object.fromEntries(BALI_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// ── colotomic cycles ──────────────────────────────────────────────────────
// One gongan = 8 beats = 32 sixteenths. Gong at the cycle turn, kempur and
// kemong at the inner phrase points, kempli/kajar keeping the beat.
const GONG_CYCLE = {
  0: { gong: [0], kempur: [20, 28], kemong: [16], kempli: 4, kajar: 2, ceng: 2 }, // gilak
  1: { gong: [0], kempur: [8, 24], kemong: [16], kempli: 4, kajar: 4, ceng: 4 }, // bapang
  2: { gong: [0], kempur: [16], kemong: [8, 24], kempli: 8, kajar: 8, ceng: 4 }, // pengawak
  3: { gong: [0], kempur: [16], kemong: [24], kempli: 4, kajar: 2, ceng: 2 }, // kebyar
}

// ── kendang stroke skeletons ──────────────────────────────────────────────
// Balinese syllables: lanang P pak / U dug / t tep / u soft dug,
// wadon K ka / A dag / k soft ka / a soft dag / x tek. One char per 16th.
const KENDANG = {
  0: {
    lanang: 'P.t.P.t.P.t.P.t.P.t.P.t.P.t.P.UU',
    wadon: 'K.k.A.k.K.k.A.k.K.k.A.k.K.k.A.AA',
  },
  1: {
    lanang: 'P...P..UP...P..UP...P..UP...P.U.',
    wadon: 'K...A..kK...A..kK...A..kK...A.A.',
  },
  2: {
    lanang: 'U.......P.......U.......P...U...',
    wadon: 'A.......K.......A.......K...A...',
  },
  3: {
    lanang: 'P..P.P..P..P.P..P..P.P..P..PUU.',
    wadon: 'K..K.A..K..K.A..K..K.A..K..KAA.',
  },
}

// ── pokok (core melody) templates, in scale degrees ──────────────────────
// Eight notes, one per beat, cadencing on the gong tone (0).
const POKOK = [
  [4, 3, 2, 3, 4, 3, 2, 0],
  [2, 3, 4, 3, 2, 1, 2, 0],
  [4, 2, 3, 2, 4, 3, 1, 0],
  [1, 2, 4, 3, 2, 4, 3, 0],
  [4, 3, 4, 2, 3, 2, 1, 0],
  [0, 2, 3, 4, 3, 2, 4, 0],
]

// ── plain-event synthesis ─────────────────────────────────────────────────
const pe = (semis, dec) => ({ penv: semis, pattack: 0.001, pdecay: dec, psustain: 0, panchor: 0 })

const mk = (c, o) => {
  const out = { ...o }
  delete out.len
  delete out.g
  const len = Math.max(0.015, (o.len ?? 0.2) * (c.dec ?? 1))
  out.attack = o.attack ?? 0.001
  out.decay = len
  out.sustain = 0
  out.release = o.release ?? Math.min(2.5, Math.max(0.03, len * 0.45))
  out.clip = Math.max(1, (out.attack + len + out.release + 0.01) / (c.dur ?? 0.05))
  out.gain = (o.g ?? 0.3) * (c.vol ?? 1) * (c.vel ?? 1) * (c.master ?? 1)
  out.pan = clamp(o.pan ?? c.pan ?? 0.5, 0, 1)
  if (o.note !== undefined) out.note = o.note + (c.tune ?? 0)
  return out
}

const VOICE = {
  gong: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 3.6 * (0.92 + 0.16 * r1), g: 0.8, cutoff: 380, ...pe(-1.5, 2.4) }),
      mk(c, { s: 'sine', note: c.note + 12, len: 2.2 * (0.9 + 0.2 * r2), g: 0.16, cutoff: 900, ...pe(0.5, 1.4) }),
      mk(c, { s: 'triangle', note: c.note + 24, len: 1.1, g: 0.08, cutoff: 2400, ...pe(1, 0.7) }),
      mk(c, { s: 'white', len: 0.02, g: 0.12, bandf: 900, bandq: 1.5, note: 0 }),
    ]
  },
  kempur: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.6, g: 0.6, cutoff: 700, ...pe(-1, 1.2) }),
    mk(c, { s: 'sine', note: c.note + 12, len: 0.9, g: 0.12, cutoff: 1400, fmi: 1.2, fmh: 2.76, fmdecay: 0.2 }),
    mk(c, { s: 'white', len: 0.008, g: 0.06, bandf: 800, bandq: 2, note: 0 }),
  ],
  kemong: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 0.7, g: 0.4, cutoff: 5000, ...pe(1, 0.4) }),
    mk(c, { s: 'sine', note: c.note + 12, len: 0.35, g: 0.1, fmi: 1.5, fmh: 2.01, fmdecay: 0.12 }),
  ],
  kempli: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 0.09, g: 0.34, cutoff: 4200 }),
    mk(c, { s: 'white', len: 0.004, g: 0.1, bandf: 3000, bandq: 3, note: 0 }),
  ],
  kajar: (c) => [
    mk(c, { s: 'triangle', note: c.note, len: 0.05, g: 0.3, cutoff: 5200 }),
    mk(c, { s: 'white', len: 0.003, g: 0.1, hcutoff: 5000, note: 0 }),
  ],
  ceng: (c) => [
    mk(c, { s: 'white', len: 0.06, g: 0.34, bandf: 5200, bandq: 2.2, note: 0 }),
    mk(c, { s: 'square', note: 96, len: 0.04, g: 0.08, cutoff: 9000 }),
    mk(c, { s: 'triangle', note: 103, len: 0.03, g: 0.05 }),
  ],
  klanang: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5, r3 = c.r3 ?? 0.5
    // Where the hand lands on the head changes the ring: vary pitch bend,
    // decay and the noisy slap around the nominal stroke.
    if (c.stroke === 'U') {
      return [
        mk(c, { s: 'sine', note: c.note - 12, len: 0.18 + r1 * 0.08, g: 0.6, cutoff: 1450 + r2 * 450, ...pe(9 + r3 * 6, 0.05 + r2 * 0.04) }),
        mk(c, { s: 'white', len: 0.007, g: 0.12, bandf: 1200 + r3 * 600, bandq: 2, note: 0 }),
      ]
    }
    if (c.stroke === 't') return [mk(c, { s: 'white', len: 0.01 + r1 * 0.006, g: 0.18, bandf: 1500 + r2 * 700, bandq: 4, note: 0 })]
    return [
      mk(c, { s: 'triangle', note: c.note, len: 0.06 + r2 * 0.03, g: 0.5, cutoff: 4600 + r3 * 1200, ...pe(12 + r1 * 6, 0.018 + r2 * 0.012) }),
      mk(c, { s: 'white', len: 0.005, g: 0.16, bandf: 2200 + r3 * 900, bandq: 3, note: 0 }),
    ]
  },
  kwadon: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5, r3 = c.r3 ?? 0.5
    if (c.stroke === 'A' || c.stroke === 'a') {
      const soft = c.stroke === 'a' ? 0.55 : 1
      return [
        mk(c, { s: 'sine', note: c.note - 12, len: 0.24 + r1 * 0.1, g: 0.7 * soft, cutoff: 780 + r2 * 300, ...pe(7 + r3 * 4, 0.06 + r2 * 0.05) }),
        mk(c, { s: 'white', len: 0.01, g: 0.1 * soft, bandf: 800 + r3 * 400, bandq: 2, note: 0 }),
      ]
    }
    if (c.stroke === 'x') return [mk(c, { s: 'white', len: 0.016 + r1 * 0.01, g: 0.14, bandf: 1000 + r2 * 500, bandq: 5, note: 0 })]
    const soft = c.stroke === 'k' ? 0.6 : 1
    return [
      mk(c, { s: 'triangle', note: c.note, len: 0.08 + r2 * 0.03, g: 0.5 * soft, cutoff: 2700 + r3 * 900, ...pe(11 + r1 * 4, 0.025 + r2 * 0.015) }),
      mk(c, { s: 'white', len: 0.006, g: 0.14 * soft, bandf: 1500 + r3 * 700, bandq: 3, note: 0 }),
    ]
  },
  gangsa: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5, r3 = c.r3 ?? 0.5
    // A bar struck nearer its edge rings with a different partial balance.
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.42 + r1 * 0.16, g: 0.3, cutoff: 7000, fmi: 2.6 * (0.8 + 0.4 * r1), fmh: 2.76, fmattack: 0.001, fmdecay: 0.06 + r2 * 0.04, fmsustain: 0 }),
      mk(c, { s: 'sine', note: c.note + 12, len: 0.26 + r2 * 0.1, g: 0.14, cutoff: 9000, fmi: 2.0 * (0.8 + 0.4 * r2), fmh: 5.4, fmattack: 0.001, fmdecay: 0.05, fmsustain: 0 }),
      mk(c, { s: 'triangle', note: c.note + 24, len: 0.14 + r3 * 0.06, g: 0.09 * (0.7 + 0.6 * r3), cutoff: 12000 }),
      mk(c, { s: 'square', note: c.note + 31, len: 0.05, g: 0.03 * (0.6 + 0.8 * r2), cutoff: 12000 }),
      mk(c, { s: 'white', len: 0.008, g: 0.1 * (0.7 + 0.6 * r1), hcutoff: 9000, note: 0 }),
    ]
  },
  reyong: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.6 + r1 * 0.22, g: 0.26, cutoff: 5000, fmi: 1.9 * (0.85 + 0.3 * r1), fmh: 1.41, fmdecay: 0.1 }),
      mk(c, { s: 'sine', note: c.note + 7, len: 0.36 + r2 * 0.1, g: 0.08, cutoff: 6000 }),
      mk(c, { s: 'triangle', note: c.note + 19, len: 0.2, g: 0.05 * (0.7 + 0.6 * r2), cutoff: 10000 }),
      mk(c, { s: 'white', len: 0.006, g: 0.07, bandf: 3800 + r2 * 900, bandq: 2.5, note: 0 }),
    ]
  },
  jegogan: (c) => [
    mk(c, { s: 'sine', note: c.note, len: 1.1, g: 0.34, cutoff: 1800, fmi: 1.2, fmh: 2.01, fmdecay: 0.3 }),
    mk(c, { s: 'triangle', note: c.note + 12, len: 0.5, g: 0.06, cutoff: 3000 }),
  ],
}

// ── kotekan line ─────────────────────────────────────────────────────────
// Walk in scale degrees from one pokok tone to the next.
const walkLine = (a, b, n) => {
  if (n === 2) return [a, b]
  const out = []
  if (a === b) {
    for (let j = 0; j < n; j++) out.push(j % 2 === 1 ? a + (j % 4 === 1 ? 1 : -1) : a)
    return out
  }
  const d = b - a
  for (let j = 0; j < n; j++) out.push(a + Math.round((d * j) / n))
  return out
}

// ── the pure gongan planner ───────────────────────────────────────────────
// Shared by the helper, the TONE visualizer and the unit tests. Returns one
// entry per 32nd-of-the-gongan step with the plain event objects to play.
export function planGongan(P = {}, gongan = 0, v = {}, salt = 0, stepS = 240 / 140 / 32) {
  const get = (k) => Number(P?.[k] ?? DEFAULTS[k] ?? 0)
  const dens = clamp(get('dens'), 0, 1)
  const energy = clamp(get('energy'), 0, 1)
  const style = Math.max(0, Math.min(3, Math.round(get('style'))))
  const mode = Math.max(0, Math.min(2, Math.round(get('kotekan'))))
  const rate = [0.5, 1, 2][Math.max(0, Math.min(2, Math.round(get('pace'))))]
  const angsel = clamp(get('angsel'), 0, 1)
  const chaos = clamp(get('chaos'), 0, 1)
  const ombak = clamp(get('ombak'), 0, 1)
  const lilt = clamp(get('lilt'), 0, 1)
  const human = clamp(get('human'), 0, 1)
  const drift = clamp(get('drift'), 0, 1)
  const width = clamp(get('width'), 0, 1)
  const seed = get('seed')
  const master = get('vol')
  const steps = Array.from({ length: 32 }, (_, step) => ({ step, hits: [] }))
  const add = (step, hit) => {
    if (step >= 0 && step < 32) steps[step].hits.push(hit)
  }

  // ── pokok: one phrase per four gongans, one note per beat ──────────────
  const phrase = Math.floor(gongan / 4)
  const tpl = POKOK[Math.floor(hash5(seed, salt, 1, phrase, 0) * POKOK.length) % POKOK.length]
  const pokok = tpl.slice()
  if (hash5(seed, salt, 2, gongan, 0) < chaos * 0.35) {
    const idx = 1 + Math.floor(hash5(seed, salt, 3, gongan, 1) * 6)
    pokok[idx] = clamp(pokok[idx] + (hash5(seed, salt, 4, gongan, idx) < 0.5 ? -1 : 1), 0, 4)
  }

  const push = (step, family, id, vel, note, extra = {}) => {
    // Human variation: every stroke gets its own deterministic drift in level,
    // pitch, decay and timing (a real drum head sounds different depending on
    // where it is struck). It is centred on the nominal value, so accents stay
    // accents: the variation never reorders strong and weak strokes.
    const n = steps[step].hits.length
    const h1 = hash5(seed, salt, 70, gongan * 16 + n, step)
    const h2 = hash5(seed, salt, 71, gongan * 16 + n, step)
    const h3 = hash5(seed, salt, 72, gongan * 16 + n, step)
    const h4 = hash5(seed, salt, 73, gongan * 16 + n, step)
    const hum = human * (family === 'gongs' ? 0.35 : 1)
    const tuneJit = (h2 - 0.5) * (family === 'kendang' ? 0.18 : 0.08) * hum
    const decJit = 1 + (h3 - 0.5) * 0.24 * hum
    const gainJit = 1 + (h1 - 0.5) * 0.18 * hum
    const loose = family === 'kendang' ? 1 : family === 'ceng' ? 0.5 : family === 'gangsa' ? 0.4 : 0.08
    const lateBias = lilt * (family === 'kendang' && step % 2 === 1 ? 0.06 : 0)
    // Late-only micro-timing: hand drummers drag, they rarely rush. The
    // offset is a fraction of a step, placed in sub-slots by the helper.
    const offset = Math.max(0, drift * loose * (h4 - 0.35) * 0.5 + lateBias + (extra.late ?? 0))
    const c = {
      vol: get(id + '_vol') * get(family),
      tune: get(id + '_tune') + tuneJit,
      dec: get(id + '_dec') * decJit,
      vel: clamp(vel * gainJit, 0.02, 1.5),
      pan: clamp((extra.pan ?? 0.5) + (h1 - 0.5) * 0.06 * width, 0, 1),
      dur: stepS,
      master,
      note,
      stroke: extra.stroke,
      r1: h1,
      r2: h2,
      r3: h3,
    }
    add(step, {
      family,
      id,
      stroke: extra.stroke ?? '',
      part: extra.part ?? '',
      deg: extra.deg ?? null,
      vel: c.vel,
      note: note + c.tune,
      offset,
      events: VOICE[id](c),
    })
  }

  // ── gongs, kempli, kajar, ceng-ceng ────────────────────────────────────
  const cyc = GONG_CYCLE[style]
  const gvel = 0.75 + 0.45 * energy
  for (const s of cyc.gong) push(s, 'gongs', 'gong', gvel, 38)
  for (const s of cyc.kempur) push(s, 'gongs', 'kempur', 0.8 + 0.3 * energy, 45)
  for (const s of cyc.kemong) push(s, 'gongs', 'kemong', 0.7 + 0.3 * energy, 57)
  const kempliStep = Math.max(2, Math.round(cyc.kempli / rate))
  const kajarStep = Math.max(2, Math.round(cyc.kajar / rate))
  for (let s = 0; s < 32; s += kempliStep) {
    push(s, 'gongs', 'kempli', (s % 4 === 0 ? 0.9 : 0.6) * (0.8 + 0.3 * energy), 64)
  }
  for (let s = 0; s < 32; s += kajarStep) {
    if (hash5(seed, salt, 20, gongan, s) > dens * 0.9) continue
    push(s, 'gongs', 'kajar', (s % 4 === 0 ? 0.8 : 0.5) * (0.8 + 0.3 * energy), 71)
  }
  for (let s = 0; s < 32; s += cyc.ceng) {
    const keep = s % 4 === 0 ? 1 : dens
    if (hash5(seed, salt, 21, gongan, s) > keep) continue
    push(s, 'ceng', 'ceng', (s % 4 === 0 ? 0.9 : 0.55) * (0.75 + 0.4 * energy), 0)
  }

  // ── kendang pair ──────────────────────────────────────────────────────
  const kp = KENDANG[style]
  for (let s = 0; s < 32; s++) {
    // pace: Double plays the pattern twice per gongan, the second stroke on
    // the half-step (a real double-time, not just skipped notes); Half
    // stretches it over two gongans.
    const slots = rate === 2 ? [[s * 2, 0], [s * 2 + 1, 0.5]]
      : rate === 0.5 ? (s % 2 === 0 ? [[s / 2, 0]] : [])
        : [[s, 0]]
    for (const [raw, late] of slots) {
      const pi = rate === 0.5 ? (gongan % 2) * 16 + raw : raw % 32
      const drum = (id, ch, note) => {
        if (!ch || ch === '.') return
        let keep = 1
        if (ch === 't' || ch === 'k' || ch === 'a' || ch === 'u') keep = dens * (0.65 + 0.35 * energy)
        else if (ch === 'U' || ch === 'A') keep = 0.35 + 0.65 * energy
        else if (ch === 'x') keep = dens * chaos
        if (hash5(seed, salt, 30 + (id === 'klanang' ? 0 : 1), gongan, pi) > keep) return
        // Accent hierarchy: open strokes (dug/dag) > beat strokes (pak/ka) >
        // muted fillers (tep/soft ka/tek). Metric weight and the lift towards
        // the gong shape it further; humanization only jitters around it.
        const open = ch === 'U' || ch === 'A'
        const primary = ch === 'P' || ch === 'K'
        const muted = ch === 't' || ch === 'k' || ch === 'a' || ch === 'x'
        const base = open ? 1.15 : primary ? 1 : muted ? 0.45 : 0.6
        const metric = pi === 0 ? 1.3 : pi % 16 === 0 ? 1.15 : pi % 4 === 0 ? 1.06 : 0.92
        const lift = 1 + 0.1 * (pi / 31) * (0.4 + energy)
        const vel = base * metric * lift * (0.75 + 0.35 * energy)
        push(s, 'kendang', id, vel, note, {
          stroke: ch,
          late,
          part: id === 'klanang' ? 'lanang' : 'wadon',
          pan: id === 'klanang' ? 0.5 + width * 0.12 : 0.5 - width * 0.12,
        })
      }
      drum('klanang', kp.lanang[pi], 60)
      drum('kwadon', kp.wadon[pi], 50)
    }
  }

  // ── jegogan: the pokok an octave down, every two beats ─────────────────
  for (let b = 0; b < 8; b += 2) {
    push(b * 4, 'gangsa', 'jegogan', 0.8 * (0.75 + 0.4 * energy), scaleMidi(pokok[b], -1))
  }

  // ── gangsa kotekan + reyong ────────────────────────────────────────────
  const sub = style === 2 ? 2 : 4 // pengawak moves at 8th notes
  const cents = ombak * 8
  let k = 0
  for (let b = 0; b < 8; b++) {
    const a = pokok[b]
    const next = pokok[(b + 1) % 8]
    const gap = style === 3 && hash5(seed, salt, 9, gongan, b >> 1) < chaos * 0.35
    // Density drops whole beats, never single notes: kotekan only works as a
    // continuous interlock, a hole in one part would break the pair.
    const beatOn = hash5(seed, salt, 52, gongan, b) < 0.3 + 0.7 * dens
    if (!beatOn) continue
    for (let j = 0; j < sub; j++) {
      const step = b * 4 + Math.round((j * 4) / sub)
      k++
      let note = a
      const parts = []
      if (mode === 0) {
        const line = walkLine(a, next, sub)
        note = line[j]
        if (j % 2 === 0) parts.push(['polos', note])
        else parts.push(['sangsih', note])
      } else if (mode === 1) {
        const idx = ((k % 3) + 3) % 3
        note = [a - 1, a, a + 1][idx]
        if (idx !== 2) parts.push(['polos', note])
        if (idx !== 0) parts.push(['sangsih', note])
      } else {
        const idx = ((k % 4) + 4) % 4
        note = [a - 1, a, a + 1, a + 2][idx]
        if (idx < 2) parts.push(['polos', note])
        else parts.push(['sangsih', note])
        if (idx === 0) parts.push(['sangsih', a + 2])
      }
      if (gap) continue
      for (const [part, deg] of parts) {
        const detune = part === 'polos' ? cents : -cents
        const pan = 0.5 + (part === 'polos' ? -1 : 1) * width * 0.22
        const metric = step % 4 === 0 ? 1.08 : 0.95
        const vel = (part === 'polos' ? 1 : 0.85) * metric * (0.7 + 0.45 * energy)
        push(step, 'gangsa', 'gangsa', vel, scaleMidi(deg) + detune / 100, { pan, part, deg })
        if (step % 4 === 0 || hash5(seed, salt, 51, gongan, step) < dens * 0.8) {
          push(step, 'gangsa', 'gangsa', vel * 0.7, scaleMidi(deg, 1) + detune / 100, { pan, part, deg })
        }
        if (step % 2 === 0) {
          push(step, 'gangsa', 'reyong', vel * 0.6, scaleMidi(deg, 1), {
            part,
            deg,
            pan: clamp(pan + (0.5 - pan) * 0.5, 0, 1),
          })
        }
      }
    }
  }

  // ── angsel: the phrase-ending accent and sudden stop ───────────────────
  const angselOn = gongan % 8 === 7 && angsel > 0.15
    && hash5(seed, salt, 60, Math.floor(gongan / 8), 0) < angsel
  if (angselOn) {
    steps[31].hits = []
    const accent = 1.25
    push(30, 'gongs', 'gong', accent, 38)
    push(30, 'gongs', 'kempur', accent, 45)
    push(30, 'kendang', 'klanang', accent, 60, { stroke: 'P', pan: 0.55 })
    push(30, 'kendang', 'kwadon', accent, 50, { stroke: 'A', pan: 0.45 })
    push(30, 'gangsa', 'gangsa', accent, scaleMidi(pokok[7]))
    push(30, 'gangsa', 'gangsa', accent, scaleMidi(pokok[7], 1))
  }

  return { gongan, pokok, style, mode, steps }
}

// ── helper factory ───────────────────────────────────────────────────────
export function makeBaliDrummer({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const GRID = 32

  // Sub-slots per step: at an 8-beat gongan ~8 ms each. 16 keeps the drift
  // smooth even at the loose end of the range (drift 2).
  const MICRO = 16
  const place = (inner, offset) => {
    const slot = Math.min(MICRO - 1, Math.round(offset * MICRO))
    if (slot <= 0) return inner
    return fastcat(...Array.from({ length: MICRO }, (_, j) => (j === slot ? inner : silence)))
  }

  const slotPattern = (info, P, v, salt, stepS) => {
    const plan = planGongan(P, info.gongan, v, salt, stepS)
    const hits = plan.steps[info.i]?.hits || []
    const parts = []
    for (const hit of hits) {
      const inner = stack(...hit.events.map((o) => pure(o)))
      parts.push(place(inner, hit.offset))
    }
    return parts.length ? stack(...parts) : silence
  }

  const asPat = (o, name, def) => {
    const val = o[name]
    if (val == null) return pure(def)
    if (val && typeof val.fmap === 'function') return val
    return pure(Number(val))
  }

  const baliDrummer = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 120)
    const stepS = 240 / bpm / GRID
    const keys = {}
    for (const key of Object.keys(DEFAULTS)) keys[key] = asPat(o, key, DEFAULTS[key])
    let acc = signal(() => ({}))
    for (const key of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [key]: y })).appLeft(keys[key])
    const v = { salt: Number(o.salt) || 0 }
    const GRIDT = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const gongan = Math.floor(b + 1e-9)
      return h.withValue(() => ({ gongan, i: Math.round((b - gongan) * GRID) }))
    })
    return GRIDT.fmap((info) => (P) => slotPattern(info, P, v, v.salt, stepS)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', DEFAULTS.rev_size))
      .label(String(o.label || 'bali.drums'))
  }
  baliDrummer.defaults = DEFAULTS
  baliDrummer.params = BALI_DRUMMER_PARAMS
  return baliDrummer
}
