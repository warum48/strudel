// KHMER DRUMMER generator for the STRUDEX panel.
//
//   $: khmerDrummer({
//     label: 'pinpeat.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     dens: slider(0.6, 0, 1, 0.005),
//     // ... brain params and per-voice vol/tune/dec
//   })
//
// One cycle is one eight-beat pinpeat gongan on a 32-step sixteenth grid.
// The instrument models the pinpeat ensemble (ពិណពាទ្យ) of Cambodia: the
// sampho leads with the muoy/pi/bey choan patterns, the skor thom pair answers
// (hao / chhlary), chhing keeps the cycle, the kong vong circles carry the
// melodic skeleton and the roneat xylophones elaborate it heterophonically in
// the seven near-equal Khmer tones. Strokes are humanized (level, pitch, decay,
// timbre and late-only timing drift) around an accent hierarchy, so repeats
// breathe but accents stay accents. No samples: every voice is synthesized.
//
// Registered into the Strudel eval scope by web/panel.js; scanned as
// `pinpeat.drums` plus brain/drums/chhing/gongs/roneat TONE groups. No UI,
// FORM, instruments or top-level constants are touched.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

// ── tuning ────────────────────────────────────────────────────────────────
// Seven nearly equal tones (≈171 cents each, the classic Khmer/Thai theory).
// Fractional semitones keep the non-Western intervals instead of rounding them
// into a diatonic mode.
const SAI = [0, 1.714, 3.429, 5.143, 6.857, 8.571, 10.286]
const BASE = 60
const scaleMidi = (deg, oct = 0) => {
  const d = Math.floor(deg)
  return BASE + 12 * (oct + Math.floor(d / 7)) + SAI[((d % 7) + 7) % 7]
}
// Five-tone skeleton of the Sathukar mode (c eb f g bb in the dark rounding).
const PENTA5 = [0, 2, 3, 5, 6]

// ── parameters ────────────────────────────────────────────────────────────
export const KHMER_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'energy', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'mode', def: 1, min: 0, max: 3, step: 1, options: ['Sathukar', 'Pinpeat', 'Boxing', 'Percussion'] },
  { key: 'choan', def: 0, min: 0, max: 2, step: 1, options: ['Muoy choan', 'Pi choan', 'Bey choan'] },
  { key: 'pace', def: 1, min: 0, max: 2, step: 1, options: ['Half', 'Normal', 'Double'] },
  { key: 'cadence', def: 0.45, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'human', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'drift', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'lilt', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'rev_size', def: 2.5, min: 0.1, max: 8, step: 0.1 },
  { key: 'sampho', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'skor', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'chhing', def: 0.9, min: 0, max: 1.5, step: 0.01 },
  { key: 'kong', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'roneat', def: 1, min: 0, max: 1.5, step: 0.01 },
])
const VOICE_IDS = ['sampho', 'skor_lo', 'skor_hi', 'chhing', 'chap', 'kong_thom', 'kong_toch', 'roneat_ek', 'roneat_thung', 'roneat_dek', 'krap']
for (const id of VOICE_IDS) {
  KHMER_DRUMMER_PARAMS.push(
    { key: id + '_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
    { key: id + '_tune', def: 0, min: -12, max: 12, step: 0.1 },
    { key: id + '_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  )
}
labelParams(KHMER_DRUMMER_PARAMS);
const DEFAULTS = Object.fromEntries(KHMER_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// ── rhythmic cycles ──────────────────────────────────────────────────────
// One gongan = 8 beats = 32 sixteenths. Longer choan patterns span two
// gongans and are indexed with (gongan % 2) * 32 + step.
const fit = (s, n = 32) => (s + '.'.repeat(n)).slice(0, n)
// Sampho strokes: T ting (open small), t tip (closed small),
// U theung (open large), u tup (closed large).
const SAMPHO = {
  0: fit('T.T.U.T.U.t.T.T.U.T.U.......'),
  1: fit('T...t...T...U...T...U...T...U...' + 'T...t...T...U...T...U...t...U...', 64),
  2: fit('T.t.T.U.T.U.t.T.t.U.T.U.t.t.U.' + 'T.t.T.U.T.U.t.T.t.U.T.U.t.U.U.', 64),
}
// Skor thom pair: o open, x closed. The two drums interlock, the loose drum
// calls (hao) and the tight one answers (chhlary).
const SKOR_LO = {
  0: fit('o...x...o...x...o...x...o...x...'),
  1: fit('o.......x.......o.......x.......' + 'o.......x.......o...x...x...x...', 64),
  2: fit('o...x...o...x...o...x...o...x...' + 'o...x...o...x...o.x.o.x.o.x.o.x.', 64),
}
const SKOR_HI = {
  0: fit('....o...x...o...x...o...x...o...'),
  1: fit('....o...x...o...x...o...x...o...' + '....o...x...o...x...o.x.o.x.o...', 64),
  2: fit('..o...x...o...x...o...x...o...x.' + '..o...x...o...x...o.x.o.x.o.x.o.', 64),
}

// ── pokok templates in seven-tone scale degrees ──────────────────────────
const POKOK = [
  [4, 3, 2, 3, 4, 5, 4, 0],
  [2, 3, 4, 3, 2, 1, 2, 0],
  [6, 4, 3, 4, 6, 5, 3, 0],
  [1, 2, 3, 5, 4, 3, 2, 0],
  [4, 5, 6, 5, 4, 3, 2, 0],
  [0, 2, 3, 4, 3, 2, 1, 0],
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
  sampho: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5, r3 = c.r3 ?? 0.5
    if (c.stroke === 'U') {
      // open large head: low and round, the body of the pattern
      return [
        mk(c, { s: 'sine', note: c.note - 5, len: 0.16 + r1 * 0.08, g: 0.65, cutoff: 1100, ...pe(9 + r2 * 5, 0.05 + r3 * 0.04) }),
        mk(c, { s: 'white', len: 0.008, g: 0.1, bandf: 700 + r3 * 400, bandq: 2, note: 0 }),
      ]
    }
    if (c.stroke === 'u') {
      return [mk(c, { s: 'white', len: 0.02 + r1 * 0.01, g: 0.2, bandf: 600 + r2 * 300, bandq: 4, note: 0 }), mk(c, { s: 'sine', note: c.note - 12, len: 0.05, g: 0.2, cutoff: 700 })]
    }
    if (c.stroke === 't') {
      return [mk(c, { s: 'white', len: 0.01 + r2 * 0.006, g: 0.16, bandf: 2200 + r3 * 900, bandq: 5, note: 0 })]
    }
    // ting: open small head, bright and ringy
    return [
      mk(c, { s: 'sine', note: c.note + 12, len: 0.09 + r1 * 0.05, g: 0.5, cutoff: 5000, ...pe(10 + r2 * 5, 0.03) }),
      mk(c, { s: 'white', len: 0.005, g: 0.14, bandf: 2800 + r3 * 900, bandq: 3, note: 0 }),
    ]
  },
  skor_lo: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.32 + r1 * 0.14, g: 0.85, cutoff: 500, ...pe(15 + r2 * 6, 0.06) }),
      mk(c, { s: 'white', len: 0.012, g: 0.16, bandf: 500 + r1 * 300, bandq: 2, note: 0 }),
    ]
  },
  skor_hi: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.18 + r1 * 0.08, g: 0.7, cutoff: 900, ...pe(11 + r2 * 5, 0.04) }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.05, g: 0.12, cutoff: 3000 }),
    ]
  },
  chhing: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'O') {
      return [
        mk(c, { s: 'white', len: 0.16 + r1 * 0.08, g: 0.22, bandf: 4800 + r2 * 1200, bandq: 3, note: 0 }),
        mk(c, { s: 'triangle', note: c.note + 24, len: 0.1, g: 0.06, cutoff: 12000 }),
      ]
    }
    return [
      mk(c, { s: 'white', len: 0.04 + r1 * 0.02, g: 0.26, bandf: 6200 + r2 * 1500, bandq: 6, note: 0 }),
      mk(c, { s: 'square', note: c.note + 31, len: 0.02, g: 0.05, cutoff: 12000 }),
    ]
  },
  chap: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'white', len: 0.22 + r1 * 0.1, g: 0.3, bandf: 3800, bandq: 1.2, note: 0 }),
      mk(c, { s: 'square', note: c.note + 24, len: 0.08, g: 0.05, cutoff: 9000 }),
    ]
  },
  kong_thom: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 2.2 * (0.9 + 0.2 * r1), g: 0.7, cutoff: 600, ...pe(-1.5, 1.4) }),
      mk(c, { s: 'sine', note: c.note + 12, len: 1.2, g: 0.14, cutoff: 1200, fmi: 1.1, fmh: 2.01, fmdecay: 0.4 }),
      mk(c, { s: 'white', len: 0.01, g: 0.08, bandf: 600 + r2 * 300, bandq: 2, note: 0 }),
    ]
  },
  kong_toch: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 1.1 * (0.9 + 0.2 * r1), g: 0.55, cutoff: 1200, ...pe(-0.5, 0.9) }),
      mk(c, { s: 'sine', note: c.note + 12, len: 0.6, g: 0.1, cutoff: 2000, fmi: 1.3, fmh: 2.76, fmdecay: 0.2 }),
    ]
  },
  roneat_ek: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5, r3 = c.r3 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.2 + r1 * 0.08, g: 0.28, cutoff: 8000, fmi: 2.4 * (0.8 + 0.4 * r1), fmh: 3.41, fmattack: 0.001, fmdecay: 0.05 + r2 * 0.03, fmsustain: 0 }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.1 + r3 * 0.05, g: 0.1, cutoff: 12000 }),
      mk(c, { s: 'white', len: 0.004, g: 0.06, hcutoff: 9000, note: 0 }),
    ]
  },
  roneat_thung: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.34 + r1 * 0.12, g: 0.3, cutoff: 4000, fmi: 1.7, fmh: 2.14, fmdecay: 0.08, fmsustain: 0 }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.18, g: 0.07, cutoff: 6000 }),
    ]
  },
  roneat_dek: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.45 + r1 * 0.15, g: 0.22, cutoff: 9000, fmi: 3.1, fmh: 5.43, fmdecay: 0.06, fmsustain: 0 }),
      mk(c, { s: 'sine', note: c.note + 19, len: 0.22, g: 0.06, cutoff: 12000 }),
    ]
  },
  krap: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'white', len: 0.008, g: 0.3, bandf: 2600 + r1 * 1200, bandq: 5, note: 0 }),
      mk(c, { s: 'square', note: c.note + 36, len: 0.012, g: 0.05, cutoff: 9000 }),
    ]
  },
}

// ── planner ──────────────────────────────────────────────────────────────
// Pure per-gongan plan shared by the helper, the TONE visualizer and tests.
export function planGongan(P = {}, gongan = 0, v = {}, salt = 0, stepS = 240 / 140 / 32) {
  const get = (k) => Number(P?.[k] ?? DEFAULTS[k] ?? 0)
  const dens = clamp(get('dens'), 0, 1)
  const energy = clamp(get('energy'), 0, 1)
  const mode = Math.max(0, Math.min(3, Math.round(get('mode'))))
  const choan = Math.max(0, Math.min(2, Math.round(get('choan'))))
  const rate = [0.5, 1, 2][Math.max(0, Math.min(2, Math.round(get('pace'))))]
  const cadence = clamp(get('cadence'), 0, 1)
  const chaos = clamp(get('chaos'), 0, 1)
  const human = clamp(get('human'), 0, 2) / 2
  const drift = clamp(get('drift'), 0, 2) / 2
  const lilt = clamp(get('lilt'), 0, 1)
  const width = clamp(get('width'), 0, 1)
  const seed = get('seed')
  const master = get('vol')
  const steps = Array.from({ length: 32 }, (_, step) => ({ step, hits: [] }))
  const add = (step, hit) => {
    if (step >= 0 && step < 32) steps[step].hits.push(hit)
  }
  const idx2 = (step) => (choan === 0 ? step : ((gongan % 2) * 32 + step) % 64)

  // ── pokok: one phrase per four gongans, one note per beat ──────────────
  const phrase = Math.floor(gongan / 4)
  const tpl = POKOK[Math.floor(hash5(seed, salt, 1, phrase, 0) * POKOK.length) % POKOK.length]
  const raw = tpl.slice()
  const pokok = raw.map((deg) => {
    let d = deg
    if (mode === 0) d = PENTA5[((deg % 5) + 5) % 5]
    return d
  })
  if (hash5(seed, salt, 2, gongan, 0) < chaos * 0.35) {
    const i = 1 + Math.floor(hash5(seed, salt, 3, gongan, 1) * 6)
    pokok[i] = clamp(pokok[i] + (hash5(seed, salt, 4, gongan, i) < 0.5 ? -1 : 1), 0, 6)
  }

  const push = (step, family, id, vel, note, extra = {}) => {
    // Per-stroke human variation, centred on the nominal value so the accent
    // hierarchy is never reordered.
    const n = steps[step].hits.length
    const h1 = hash5(seed, salt, 70, gongan * 16 + n, step)
    const h2 = hash5(seed, salt, 71, gongan * 16 + n, step)
    const h3 = hash5(seed, salt, 72, gongan * 16 + n, step)
    const h4 = hash5(seed, salt, 73, gongan * 16 + n, step)
    const hum = human * (family === 'kong' ? 0.6 : 1)
    const tuneJit = (h2 - 0.5) * (id === 'sampho' || id.startsWith('skor') ? 0.2 : 0.1) * hum
    const decJit = 1 + (h3 - 0.5) * 0.26 * hum
    const gainJit = 1 + (h1 - 0.5) * 0.2 * hum
    const loose = id === 'sampho' || id === 'krap' ? 1
      : id.startsWith('skor') ? 0.8
        : id === 'chhing' || id === 'chap' ? 0.25
          : id.startsWith('kong') ? 0.2
            : 0.5
    const lateBias = lilt * (id === 'sampho' && step % 4 === 2 ? 0.05 : 0)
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

  // ── sampho: the lead drum ──────────────────────────────────────────────
  const samp = SAMPHO[choan]
  const modeDens = mode === 2 ? 1.2 : mode === 0 ? 0.7 : 1
  for (let s = 0; s < 32; s++) {
    // pace: Double plays the choan twice per gongan, the second stroke on the
    // half-step; Half stretches it over several gongans.
    const slots = rate === 2 ? [[s * 2, 0], [s * 2 + 1, 0.5]]
      : rate === 0.5 ? (s % 2 === 0 ? [[s / 2, 0]] : [])
        : [[s, 0]]
    for (const [raw, late] of slots) {
      const pi = rate === 0.5 ? (gongan * 16 + raw) % samp.length : raw % samp.length
      const ch = samp[pi]
      if (!ch || ch === '.') continue
      const open = ch === 'T' || ch === 'U'
      // phloev: the drummer's own additions and drop-outs around the basic line
      const phloev = hash5(seed, salt, 10, gongan, pi)
      if (!open && phloev > dens * modeDens) continue
      if (open && phloev > 0.55 + 0.45 * energy) continue
      const metric = pi === 0 ? 1.25 : pi % 4 === 0 ? 1.08 : 0.9
      const base = open ? 1.1 : 0.5
      const vel = base * metric * (0.75 + 0.35 * energy) * (open ? 1 : 0.9)
      push(s, 'sampho', 'sampho', vel, 45, {
        stroke: ch,
        late,
        part: open ? 'open' : 'closed',
        pan: 0.5 + width * 0.1,
      })
    }
  }

  // Boxing: the drummer breaks into a short roll on the last beat of every
  // fourth gongan (the "fills" idea, here shaped by the accent hierarchy).
  if (mode === 2 && gongan % 4 === 3) {
    for (let s = 28; s < 32; s++) {
      push(s, 'sampho', 'sampho', 0.55 + 0.35 * ((s - 28) / 4), 45, {
        stroke: s % 4 === 0 ? 'T' : 't',
        part: s % 4 === 0 ? 'open' : 'closed',
        pan: 0.55,
      })
    }
  }

  // ── skor thom pair ────────────────────────────────────────────────────
  const skorAt = (pat, s) => pat[idx2(s)]
  for (let s = 0; s < 32; s++) {
    for (const [id, pat, note, pan] of [
      ['skor_lo', SKOR_LO[choan], 33, 0.42 - width * 0.1],
      ['skor_hi', SKOR_HI[choan], 41, 0.58 + width * 0.1],
    ]) {
      const ch = skorAt(pat, s)
      if (!ch || ch === '.') continue
      const open = ch === 'o'
      if (!open && hash5(seed, salt, 11, gongan, s) > dens * modeDens) continue
      if (open && hash5(seed, salt, 12, gongan, s) > 0.5 + 0.5 * energy) continue
      const metric = s % 8 === 0 ? 1.2 : s % 4 === 0 ? 1.05 : 0.85
      push(s, 'skor', id, (open ? 1.15 : 0.55) * metric * (0.75 + 0.35 * energy), note, { stroke: ch, pan })
    }
  }

  // ── chhing: the clock ─────────────────────────────────────────────────
  const chhingStep = rate === 2 ? 1 : rate === 0.5 ? 4 : 2
  for (let s = 0; s < 32; s += chhingStep) {
    const open = (s / chhingStep) % 2 === 1
    if (hash5(seed, salt, 13, gongan, s) > (open ? 0.55 + 0.45 * dens : 0.9)) continue
    const metric = s % 4 === 0 ? 1.15 : 0.8
    push(s, 'chhing', 'chhing', metric * (0.75 + 0.3 * energy), 72, {
      stroke: open ? 'O' : 'C',
      part: open ? 'open' : 'closed',
      pan: 0.5 - width * 0.15,
    })
  }
  // chap: large cymbal at the gong turn of every fourth gongan
  if (gongan % 4 === 0 && hash5(seed, salt, 14, gongan, 0) < 0.5 + 0.5 * dens) {
    push(0, 'chhing', 'chap', 0.9, 60, { stroke: 'X', pan: 0.5 + width * 0.2 })
  }

  // ── kong vong circles and roneat xylophones ────────────────────────────
  const melOn = mode !== 2 && mode !== 3
  for (let b = 0; b < 8; b++) {
    const p = pokok[b]
    const next = pokok[(b + 1) % 8]
    if (b % 2 === 0) {
      push(b * 4, 'kong', 'kong_thom', 0.85 * (0.8 + 0.3 * energy), scaleMidi(p, -1), { deg: p, pan: 0.5 - width * 0.18 })
      if (hash5(seed, salt, 15, gongan, b) < 0.5 + 0.5 * dens) {
        push(b * 4, 'kong', 'kong_toch', 0.6 * (0.8 + 0.3 * energy), scaleMidi(p), { deg: p, pan: 0.5 + width * 0.18 })
      }
    }
    if (!melOn) continue
    // roneat ek: a walking elaboration doubled in octaves (both hands)
    for (let j = 0; j < 4; j++) {
      const step = b * 4 + j
      const deg = j === 3 ? next : p + Math.round(((next - p) * j) / 4)
      const keep = step % 4 === 0 ? 1 : dens
      if (hash5(seed, salt, 16, gongan, step) > keep) continue
      const vel = (j === 0 ? 1 : 0.8) * (0.7 + 0.4 * energy)
      push(step, 'roneat', 'roneat_ek', vel, scaleMidi(deg, 1), { deg, pan: 0.5 - width * 0.25 })
      push(step, 'roneat', 'roneat_ek', vel * 0.75, scaleMidi(deg), { deg, pan: 0.5 - width * 0.25 })
    }
    // roneat thung: the skeleton, octave down, with a lak (comic) syncopation
    push(b * 4, 'roneat', 'roneat_thung', 0.9 * (0.75 + 0.35 * energy), scaleMidi(p, -1), { deg: p, pan: 0.5 + width * 0.25 })
    if (hash5(seed, salt, 17, gongan, b) < 0.35 + 0.4 * dens) {
      push(b * 4 + 2, 'roneat', 'roneat_thung', 0.55 * (0.75 + 0.35 * energy), scaleMidi(p - 1, -1), { deg: p - 1, pan: 0.5 + width * 0.25 })
    }
    if (b % 4 === 0 && hash5(seed, salt, 18, gongan, b) < 0.5 + 0.5 * dens) {
      push(b * 4, 'roneat', 'roneat_dek', 0.7 * (0.75 + 0.35 * energy), scaleMidi(p, 2), { deg: p, pan: 0.5 + width * 0.35 })
    }
  }
  // krap clappers at phrase points, only where they belong (boxing / percussion)
  if ((mode === 2 || mode === 3) && gongan % 4 === 3 && hash5(seed, salt, 19, gongan, 0) < 0.4 + 0.5 * dens) {
    push(28, 'chhing', 'krap', 0.8, 60, { stroke: 'K', pan: 0.5 })
    push(30, 'chhing', 'krap', 0.6, 60, { stroke: 'K', pan: 0.5 })
  }

  // ── cadence: the ensemble accent and stop at a phrase end ──────────────
  const cadOn = gongan % 8 === 7 && cadence > 0.15
    && hash5(seed, salt, 60, Math.floor(gongan / 8), 0) < cadence
  if (cadOn) {
    steps[31].hits = []
    const accent = 1.25
    push(30, 'sampho', 'sampho', accent, 45, { stroke: 'U', part: 'open', pan: 0.55 })
    push(30, 'skor', 'skor_lo', accent, 33, { stroke: 'o', pan: 0.45 })
    push(30, 'chhing', 'chap', accent, 60, { stroke: 'X', pan: 0.5 })
    push(30, 'kong', 'kong_thom', accent, scaleMidi(pokok[7], -1), { deg: pokok[7], pan: 0.4 })
    push(30, 'roneat', 'roneat_ek', accent, scaleMidi(pokok[7], 1), { deg: pokok[7], pan: 0.4 })
    push(30, 'roneat', 'roneat_ek', accent, scaleMidi(pokok[7]), { deg: pokok[7], pan: 0.4 })
  }

  return { gongan, pokok, mode, choan, steps }
}

// ── helper factory ───────────────────────────────────────────────────────
export function makeKhmerDrummer({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const GRID = 32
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

  const khmerDrummer = (opts = {}) => {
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
      .label(String(o.label || 'pinpeat.drums'))
  }
  khmerDrummer.defaults = DEFAULTS
  khmerDrummer.params = KHMER_DRUMMER_PARAMS
  return khmerDrummer
}
