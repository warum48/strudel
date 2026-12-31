// THAI DRUMMER generator for the STRUDEX panel (piphat ensemble).
//
//   $: thaiDrummer({
//     label: 'thai.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     dens: slider(0.6, 0, 1, 0.005),
//     // ... brain params and per-voice vol/tune/dec
//   })
//
// One cycle is one compressed nathap on a 32-step grid: the taphon plays a
// documented nathap prop kai pattern (sam chan / song chan / chan diao), ching
// and chap keep the beat, klong thad marks the big points, khong wong yai
// carries the basic melody (nuea phleng), khong wong lek doubles it, and ranat
// ek / thum elaborate it heterophonically - ranat ek in octaves, as in a real
// piphat. The Thai seven-tone near-equal scale is played as fractional
// semitones. All voices are synthesized and strokes are humanized around an
// accent hierarchy.
//
// Registered into the Strudel eval scope by web/panel.js; scanned as
// `thai.drums` plus brain/cymbals/gongs/ranat TONE groups.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

// ── parameters ────────────────────────────────────────────────────────────
export const THAI_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'energy', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'chan', def: 1, min: 0, max: 2, step: 1, options: ['Sam chan', 'Song chan', 'Chan diao'] },
  { key: 'cadence', def: 0.45, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'human', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'drift', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'lilt', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'rev_size', def: 2.5, min: 0.1, max: 8, step: 0.1 },
  { key: 'drums', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'cymbals', def: 0.9, min: 0, max: 1.5, step: 0.01 },
  { key: 'gongs', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'ranat', def: 1, min: 0, max: 1.5, step: 0.01 },
])
const VOICE_IDS = ['taphon', 'klong', 'ching', 'chap', 'khong_yai', 'khong_lek', 'ranat_ek', 'ranat_thum']
for (const id of VOICE_IDS) {
  THAI_DRUMMER_PARAMS.push(
    { key: id + '_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
    { key: id + '_tune', def: 0, min: -12, max: 12, step: 0.1 },
    { key: id + '_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  )
}
labelParams(THAI_DRUMMER_PARAMS);
const DEFAULTS = Object.fromEntries(THAI_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// ── tuning ───────────────────────────────────────────────────────────────
// Thai classical tuning is a seven-tone, near-equal system (same family as
// Khmer). Fractional semitones keep the non-Western intervals.
const SAI = [0, 1.714, 3.429, 5.143, 6.857, 8.571, 10.286]
const BASE = 60
const scaleMidi = (deg, oct = 0) => {
  const d = Math.floor(deg)
  return BASE + 12 * (oct + Math.floor(d / 7)) + SAI[((d % 7) + 7) % 7]
}

// ── nathap prop kai taphon patterns ───────────────────────────────────────
// Thai syllables: h tha, t ting, o cho, a cha, p pa, r phroeng.
// 32 slots = 8 four-slot bars (one compressed nathap).
const fit = (s, n) => (s + '.'.repeat(n)).slice(0, n)
const TAPHON = [
  fit('-h-t-oa.-oa.-oa.-----oa.-oa.-oa.'), // sam chan
  fit('-h-t-oa.-oa.-oa.-t-h-t-t-h-t-t-h'), // song chan
  fit('-t-h-t--th-t-hth-t-h-t--th-t-hth'), // chan diao (two short cycles)
]
// Ching (c) and chap (C) alternate between beats; klong thad every two beats.
const CHING = fit('c.C.C.c.'.repeat(4))
const KLONG = fit('T.......T.......T.......T.......')

// ── pokok (basic melody) templates in seven-tone degrees ─────────────────
const POKOK = [
  [4, 3, 2, 3, 4, 5, 4, 0],
  [2, 3, 4, 3, 2, 1, 2, 0],
  [6, 4, 3, 4, 6, 5, 3, 0],
  [1, 2, 3, 5, 4, 3, 2, 0],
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
  taphon: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'h' || c.stroke === 'a') {
      return [
        mk(c, { s: 'triangle', note: c.note + 12, len: 0.04 + r1 * 0.02, g: 0.32, cutoff: 6000, ...pe(6, 0.02) }),
        mk(c, { s: 'white', len: 0.006, g: 0.12, bandf: 2600 + r2 * 800, bandq: 4, note: 0 }),
      ]
    }
    if (c.stroke === 'o' || c.stroke === 'p') {
      return [
        mk(c, { s: 'sine', note: c.note, len: 0.12 + r1 * 0.05, g: 0.55, cutoff: 2200, ...pe(11 + r2 * 4, 0.04) }),
        mk(c, { s: 'white', len: 0.008, g: 0.12, bandf: 1400 + r2 * 500, bandq: 3, note: 0 }),
      ]
    }
    // ting / phroeng: open, resonant
    return [
      mk(c, { s: 'sine', note: c.note + 5, len: 0.24 + r1 * 0.1, g: 0.6, cutoff: 1800, ...pe(9 + r2 * 4, 0.06) }),
      mk(c, { s: 'triangle', note: c.note + 17, len: 0.08, g: 0.1, cutoff: 5000 }),
    ]
  },
  klong: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.34 + r1 * 0.14, g: 0.9, cutoff: 420, ...pe(16 + r1 * 6, 0.06) }),
      mk(c, { s: 'white', len: 0.012, g: 0.16, bandf: 420, bandq: 2, note: 0 }),
    ]
  },
  ching: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    const open = c.stroke === 'C'
    return [
      mk(c, { s: 'white', len: (open ? 0.14 : 0.035) + r1 * 0.04, g: open ? 0.24 : 0.3, bandf: (open ? 5200 : 6800) + r2 * 1500, bandq: open ? 2.5 : 6, note: 0 }),
      mk(c, { s: 'square', note: c.note + 24, len: 0.02, g: 0.05, cutoff: 12000 }),
    ]
  },
  chap: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'white', len: 0.2 + r1 * 0.1, g: 0.28, bandf: 3800, bandq: 1.2, note: 0 }),
      mk(c, { s: 'square', note: c.note + 19, len: 0.06, g: 0.05, cutoff: 9000 }),
    ]
  },
  khong_yai: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.9 + r1 * 0.3, g: 0.4, cutoff: 2200, fmi: 1.3, fmh: 2.01, fmdecay: 0.3 }),
      mk(c, { s: 'sine', note: c.note + 12, len: 0.5, g: 0.08, cutoff: 4000 }),
    ]
  },
  khong_lek: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.5 + r1 * 0.2, g: 0.28, cutoff: 4000, fmi: 1.6, fmh: 2.76, fmdecay: 0.2 }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.2, g: 0.06, cutoff: 8000 }),
    ]
  },
  ranat_ek: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.22 + r1 * 0.08, g: 0.26, cutoff: 9000, fmi: 2.2 * (0.8 + 0.4 * r1), fmh: 3.41, fmdecay: 0.05, fmsustain: 0 }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.1, g: 0.08, cutoff: 12000 }),
      mk(c, { s: 'white', len: 0.004, g: 0.06, hcutoff: 9000, note: 0 }),
    ]
  },
  ranat_thum: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.36 + r1 * 0.12, g: 0.3, cutoff: 4000, fmi: 1.6, fmh: 2.14, fmdecay: 0.08, fmsustain: 0 }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.18, g: 0.06, cutoff: 6000 }),
    ]
  },
}

// ── planner ──────────────────────────────────────────────────────────────
export function planGongan(P = {}, gongan = 0, v = {}, salt = 0, stepS = 240 / 140 / 32) {
  const get = (k) => Number(P?.[k] ?? DEFAULTS[k] ?? 0)
  const dens = clamp(get('dens'), 0, 1)
  const energy = clamp(get('energy'), 0, 1)
  const chan = Math.max(0, Math.min(2, Math.round(get('chan'))))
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

  // ── pokok: one phrase per four gongans, one note per bar ───────────────
  const phrase = Math.floor(gongan / 4)
  const tpl = POKOK[Math.floor(hash5(seed, salt, 1, phrase, 0) * POKOK.length) % POKOK.length]
  const pokok = tpl.slice()
  if (hash5(seed, salt, 2, gongan, 0) < chaos * 0.35) {
    const i = 1 + Math.floor(hash5(seed, salt, 3, gongan, 1) * 6)
    pokok[i] = clamp(pokok[i] + (hash5(seed, salt, 4, gongan, i) < 0.5 ? -1 : 1), 0, 6)
  }

  const push = (step, family, id, vel, note, extra = {}) => {
    const n = steps[step].hits.length
    const h1 = hash5(seed, salt, 70, gongan * 16 + n, step)
    const h2 = hash5(seed, salt, 71, gongan * 16 + n, step)
    const h3 = hash5(seed, salt, 72, gongan * 16 + n, step)
    const h4 = hash5(seed, salt, 73, gongan * 16 + n, step)
    const hum = human * (id === 'khong_yai' ? 0.6 : 1)
    const tuneJit = (h2 - 0.5) * (id === 'taphon' || id === 'klong' ? 0.24 : 0.1) * hum
    const decJit = 1 + (h3 - 0.5) * 0.26 * hum
    const gainJit = 1 + (h1 - 0.5) * 0.2 * hum
    const loose = id === 'taphon' ? 1 : id === 'klong' ? 0.7 : id === 'ranat_ek' ? 0.5
      : id === 'ching' || id === 'chap' ? 0.25 : 0.15
    const lateBias = lilt * (id === 'taphon' && step % 4 === 2 ? 0.05 : 0)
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

  // ── taphon nathap ────────────────────────────────────────────────────
  const tap = TAPHON[chan]
  for (let s = 0; s < 32; s++) {
    const ch = tap[s]
    if (!ch || ch === '-' || ch === '.') continue
    const strong = ch === 't' || ch === 'h' || ch === 'r'
    if (!strong && hash5(seed, salt, 10, gongan, s) > dens) continue
    const metric = s % 4 === 0 ? 1.2 : s % 2 === 0 ? 1 : 0.85
    const base = ch === 't' ? 1.15 : ch === 'h' ? 1 : ch === 'o' ? 0.9 : ch === 'a' ? 0.8 : 0.6
    push(s, 'drums', 'taphon', base * metric * (0.75 + 0.35 * energy), 48, { stroke: ch, part: strong ? 'open' : 'closed', pan: 0.5 + width * 0.08 })
  }
  // Klong thad: the big drum pair on the structural points.
  for (let s = 0; s < 32; s++) {
    const ch = KLONG[s]
    if (ch === '.') continue
    push(s, 'drums', 'klong', (s % 4 === 0 ? 1.15 : 0.7) * (0.75 + 0.4 * energy), 36, { stroke: ch, pan: 0.5 - width * 0.1 })
  }

  // ── ching / chap ──────────────────────────────────────────────────────
  for (let s = 0; s < 32; s++) {
    const ch = CHING[s]
    if (!ch || ch === '.') continue
    const open = ch === 'C'
    if (hash5(seed, salt, 11, gongan, s) > (open ? 0.6 + 0.4 * dens : 0.9)) continue
    push(s, 'cymbals', 'ching', (open ? 0.7 : 0.9) * (0.8 + 0.3 * energy), 72, { stroke: ch, part: open ? 'open' : 'closed', pan: 0.5 - width * 0.15 })
    if (open && gongan % 4 === 0 && s === 0) push(s, 'cymbals', 'chap', 0.9, 60, { stroke: 'X', pan: 0.5 + width * 0.15 })
  }

  // ── melodic strata: khong circles, ranat ek / thum ─────────────────────
  const melDens = chan === 0 ? 0.6 : chan === 1 ? 0.85 : 1
  for (let b = 0; b < 8; b++) {
    const p = pokok[b]
    const next = pokok[(b + 1) % 8]
    push(b * 4, 'gongs', 'khong_yai', 0.85 * (0.8 + 0.3 * energy), scaleMidi(p, -1), { deg: p, pan: 0.5 - width * 0.2 })
    if (hash5(seed, salt, 12, gongan, b) < 0.55 + 0.45 * dens) {
      push(b * 4 + 2, 'gongs', 'khong_lek', 0.6 * (0.8 + 0.3 * energy), scaleMidi(p, 1), { deg: p, pan: 0.5 + width * 0.2 })
    }
    // ranat ek: octave-doubled walk (keb), the lead xylophone style
    for (let j = 0; j < 4; j++) {
      if (hash5(seed, salt, 13, gongan, b * 4 + j) > melDens * dens) continue
      const deg = j === 3 ? next : p + Math.round(((next - p) * j) / 4)
      const vel = (j === 0 ? 1 : 0.8) * (0.7 + 0.4 * energy)
      push(b * 4 + j, 'ranat', 'ranat_ek', vel, scaleMidi(deg, 1), { deg, pan: 0.5 - width * 0.28 })
      push(b * 4 + j, 'ranat', 'ranat_ek', vel * 0.7, scaleMidi(deg), { deg, pan: 0.5 - width * 0.28 })
    }
    push(b * 4, 'ranat', 'ranat_thum', 0.85 * (0.75 + 0.35 * energy), scaleMidi(p, -2), { deg: p, pan: 0.5 + width * 0.28 })
    if (hash5(seed, salt, 14, gongan, b) < 0.4 + 0.4 * dens) {
      push(b * 4 + 2, 'ranat', 'ranat_thum', 0.5 * (0.75 + 0.35 * energy), scaleMidi(p - 1, -2), { deg: p - 1, pan: 0.5 + width * 0.28 })
    }
  }

  // ── cadence: ensemble accent and stop at a phrase end ─────────────────
  const cadOn = gongan % 8 === 7 && cadence > 0.15
    && hash5(seed, salt, 60, Math.floor(gongan / 8), 0) < cadence
  if (cadOn) {
    steps[31].hits = []
    const accent = 1.25
    push(30, 'drums', 'klong', accent, 36, { stroke: 'T', pan: 0.45 })
    push(30, 'cymbals', 'chap', accent, 60, { stroke: 'X', pan: 0.5 })
    push(30, 'drums', 'taphon', accent, 48, { stroke: 't', part: 'open', pan: 0.55 })
    push(30, 'gongs', 'khong_yai', accent, scaleMidi(pokok[7], -1), { deg: pokok[7], pan: 0.4 })
    push(30, 'ranat', 'ranat_ek', accent, scaleMidi(pokok[7], 1), { deg: pokok[7], pan: 0.4 })
  }

  return { gongan, pokok, chan, steps }
}

// ── helper factory ───────────────────────────────────────────────────────
export function makeThaiDrummer({ core, mini }) {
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

  const thaiDrummer = (opts = {}) => {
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
      .label(String(o.label || 'thai.drums'))
  }
  thaiDrummer.defaults = DEFAULTS
  thaiDrummer.params = THAI_DRUMMER_PARAMS
  return thaiDrummer
}
