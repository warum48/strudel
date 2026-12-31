// KOREAN DRUMMER generator for the STRUDEX panel (samulnori / pungmul).
//
//   $: koreanDrummer({
//     label: 'korean.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     dens: slider(0.6, 0, 1, 0.005),
//     // ... brain params and per-voice vol/tune/dec
//   })
//
// One cycle is one jangdan. Jangdan are taught as cycles of sub-beats
// (12/8: four beats of three; hwimori is 4/4), and the 32-step grid places
// them exactly by using fractional step positions. The four samulnori
// instruments each have their role: kkwaenggwari leads, janggu carries the
// pattern, buk grounds the big beats, jing marks the cycle. A second janggu
// adds seoljanggu-style fills and a sogo hand drum brings the pungmul colour.
// All voices are synthesized; strokes are humanized around an accent
// hierarchy.
//
// Registered into the Strudel eval scope by web/panel.js; scanned as
// `korean.drums` plus brain/gongs/janggu/buk/sogo TONE groups.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

// ── parameters ────────────────────────────────────────────────────────────
export const KOREAN_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'energy', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'jangdan', def: 1, min: 0, max: 3, step: 1, options: ['Samchae', 'Jajinmori', 'Gutgeori', 'Hwimori'] },
  { key: 'cadence', def: 0.45, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'human', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'drift', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'lilt', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'rev_size', def: 2.5, min: 0.1, max: 8, step: 0.1 },
  { key: 'gong', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'janggu', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'buk', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'sogo', def: 0.8, min: 0, max: 1.5, step: 0.01 },
])
const VOICE_IDS = ['kkw', 'jing', 'janggu', 'janggu2', 'buk', 'sogo']
for (const id of VOICE_IDS) {
  KOREAN_DRUMMER_PARAMS.push(
    { key: id + '_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
    { key: id + '_tune', def: 0, min: -12, max: 12, step: 0.1 },
    { key: id + '_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  )
}
labelParams(KOREAN_DRUMMER_PARAMS);
const DEFAULTS = Object.fromEntries(KOREAN_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// ── jangdan ──────────────────────────────────────────────────────────────
// Each entry is one cycle: `sub` sub-beats and one string per instrument.
// Strokes are the documented mnemonic shapes:
//   kkwaenggwari  K gaeng (strong open), g gae (light open), x kkaet (damped)
//   janggu        D deong (both), K kung (bass), d deok (stick), g gideok,
//                 r roll
//   buk           B big, b light
//   jing          J big, j light
//   sogo          s stroke
const fit = (s, n) => (s + '.'.repeat(n)).slice(0, n)
const JANGDAN = [
  {
    name: 'Samchae',
    sub: 12,
    kkw: 'K.gK.gK.gK.g',
    janggu: 'D..K..K..K..',
    solo: '....g..r....',
    buk: 'B..B..B..B..',
    jing: 'J...J...J...',
    sogo: '..s...s...s.',
  },
  {
    name: 'Jajinmori',
    sub: 12,
    kkw: 'K.gK.gK.gK.g',
    janggu: 'D..K..K.DK..',
    solo: '....g.r...rr',
    buk: 'B..B..B..B..',
    jing: 'J...........',
    sogo: '..s...s...s.',
  },
  {
    name: 'Gutgeori',
    sub: 12,
    kkw: 'K.gK.gK.gK.g',
    janggu: 'D.gK.rK.gK.r',
    solo: '..r...g..r..',
    buk: 'B..B..B..B..',
    jing: 'J...........',
    sogo: 's..s..s..s..',
  },
  {
    name: 'Hwimori',
    sub: 8,
    kkw: 'KgKgKgKg',
    janggu: 'D.K.D.Kd',
    solo: '..g...rr',
    buk: 'B...B...',
    jing: 'J.......',
    sogo: 's.s.s.s.',
  },
].map((j) => ({
  ...j,
  kkw: fit(j.kkw, j.sub),
  janggu: fit(j.janggu, j.sub),
  solo: fit(j.solo, j.sub),
  buk: fit(j.buk, j.sub),
  jing: fit(j.jing, j.sub),
  sogo: fit(j.sogo, j.sub),
}))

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
  kkw: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'x') {
      return [
        mk(c, { s: 'white', len: 0.012, g: 0.22, bandf: 4200 + r1 * 1500, bandq: 6, note: 0 }),
        mk(c, { s: 'triangle', note: c.note + 12, len: 0.02, g: 0.08, cutoff: 9000 }),
      ]
    }
    const strong = c.stroke === 'K' ? 1 : 0.55
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.16 + r1 * 0.08, g: 0.42 * strong, cutoff: 9000, fmi: 3.2, fmh: 2.76, fmdecay: 0.06, fmsustain: 0 }),
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.08, g: 0.1 * strong, cutoff: 12000 }),
      mk(c, { s: 'white', len: 0.004, g: 0.12 * strong, bandf: 5000 + r2 * 2000, bandq: 4, note: 0 }),
    ]
  },
  jing: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 3.4 * (0.9 + 0.2 * r1), g: 0.75, cutoff: 320, ...pe(-1.5, 2.2) }),
      mk(c, { s: 'sine', note: c.note + 12, len: 2.0, g: 0.16, cutoff: 700, ...pe(0.5, 1.2) }),
      mk(c, { s: 'white', len: 0.02, g: 0.1, bandf: 400 + r2 * 300, bandq: 1.5, note: 0 }),
    ]
  },
  janggu: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'K') {
      return [
        mk(c, { s: 'sine', note: c.note - 12, len: 0.16 + r1 * 0.06, g: 0.6, cutoff: 700, ...pe(8 + r2 * 5, 0.05) }),
        mk(c, { s: 'white', len: 0.008, g: 0.12, bandf: 600, bandq: 3, note: 0 }),
      ]
    }
    if (c.stroke === 'r') {
      return [mk(c, { s: 'white', len: 0.02 + r1 * 0.01, g: 0.16, bandf: 2600 + r2 * 900, bandq: 5, note: 0 })]
    }
    if (c.stroke === 'g') {
      return [
        mk(c, { s: 'triangle', note: c.note + 12, len: 0.03, g: 0.22, cutoff: 6000 }),
        mk(c, { s: 'white', len: 0.004, g: 0.1, bandf: 3500, bandq: 4, note: 0 }),
      ]
    }
    // deok: thin bamboo stick on the high head
    return [
      mk(c, { s: 'triangle', note: c.note + 12, len: 0.05 + r1 * 0.02, g: 0.3, cutoff: 7000, ...pe(6, 0.02) }),
      mk(c, { s: 'white', len: 0.005, g: 0.14, bandf: 3000 + r2 * 1000, bandq: 4, note: 0 }),
    ]
  },
  buk: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    const big = c.stroke === 'B' ? 1 : 0.5
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.36 + r1 * 0.16, g: 0.8 * big, cutoff: 420, ...pe(14 + r2 * 6, 0.07) }),
      mk(c, { s: 'white', len: 0.015, g: 0.14 * big, bandf: 420 + r1 * 300, bandq: 2, note: 0 }),
    ]
  },
  sogo: (c) => {
    const r1 = c.r1 ?? 0.5
    return [
      mk(c, { s: 'triangle', note: c.note, len: 0.09 + r1 * 0.04, g: 0.32, cutoff: 5000, ...pe(8, 0.03) }),
      mk(c, { s: 'white', len: 0.006, g: 0.1, bandf: 2200, bandq: 3, note: 0 }),
    ]
  },
}

// The second janggu is the same instrument, just a different player/pan.
VOICE.janggu2 = VOICE.janggu

// ── planner ──────────────────────────────────────────────────────────────
export function planGongan(P = {}, gongan = 0, v = {}, salt = 0, stepS = 240 / 140 / 32) {
  const get = (k) => Number(P?.[k] ?? DEFAULTS[k] ?? 0)
  const dens = clamp(get('dens'), 0, 1)
  const energy = clamp(get('energy'), 0, 1)
  const jd = JANGDAN[Math.max(0, Math.min(JANGDAN.length - 1, Math.round(get('jangdan'))))]
  const cadence = clamp(get('cadence'), 0, 1)
  const chaos = clamp(get('chaos'), 0, 1)
  const human = clamp(get('human'), 0, 2) / 2
  const drift = clamp(get('drift'), 0, 2) / 2
  const lilt = clamp(get('lilt'), 0, 1)
  const width = clamp(get('width'), 0, 1)
  const seed = get('seed')
  const master = get('vol')
  const steps = Array.from({ length: 32 }, (_, step) => ({ step, hits: [] }))
  const nsub = jd.sub
  // Exact 12/8 (or 4/4) placement: sub-beat k sits at k * 32 / nsub steps.
  const at = (k) => {
    const pos = (k * 32) / nsub
    const fl = Math.floor(pos + 1e-9)
    return [fl % 32, pos - fl]
  }
  const add = (step, hit) => {
    if (step >= 0 && step < 32) steps[step].hits.push(hit)
  }

  const push = (step, family, id, vel, note, extra = {}) => {
    const n = steps[step].hits.length
    const h1 = hash5(seed, salt, 70, gongan * 16 + n, step)
    const h2 = hash5(seed, salt, 71, gongan * 16 + n, step)
    const h3 = hash5(seed, salt, 72, gongan * 16 + n, step)
    const h4 = hash5(seed, salt, 73, gongan * 16 + n, step)
    const hum = human * (id === 'jing' ? 0.5 : 1)
    const tuneJit = (h2 - 0.5) * (id === 'janggu' || id === 'janggu2' || id === 'buk' ? 0.2 : 0.1) * hum
    const decJit = 1 + (h3 - 0.5) * 0.26 * hum
    const gainJit = 1 + (h1 - 0.5) * 0.2 * hum
    const loose = id === 'janggu' || id === 'janggu2' || id === 'sogo' ? 1
      : id === 'buk' ? 0.8
        : id === 'kkw' ? 0.3
          : 0.15
    const lateBias = lilt * (id === 'janggu' && step % 4 === 2 ? 0.05 : 0)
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
      deg: null,
      vel: c.vel,
      note: note + c.tune,
      offset,
      events: VOICE[id](c),
    })
  }

  // Jangdan voice runner: metric weight from the sub-beat index, accent from
  // the stroke. Thin by density, add phloev on the drums.
  const play = (id, family, str, note, pan, opt = {}) => {
    for (let k = 0; k < nsub; k++) {
      const ch = str[k]
      if (!ch || ch === '.') continue
      const [step, late] = at(k)
      const strong = /[BJDK]/.test(ch)
      const light = /[gbrxs]/.test(ch)
      const phloev = hash5(seed, salt, 10 + (id === 'janggu' ? 0 : 1), gongan, k)
      if (light && phloev > dens * (opt.keep ?? 1)) continue
      // Anchored voices keep the skeleton: variation lives in the ornaments,
      // not in dropping the cycle.
      if (strong && !opt.anchor && phloev > 0.6 + 0.4 * energy) continue
      const beat = nsub === 12 ? k % 3 === 0 : k % 2 === 0
      const metric = k === 0 ? 1.25 : beat ? 1.06 : 0.9
      const base = strong ? 1.1 : 0.5
      const vel = base * metric * (0.75 + 0.35 * energy)
      push(step, family, id, vel, note, { stroke: ch, late, pan })
    }
  }

  play('kkw', 'gong', jd.kkw, 84, 0.5 - width * 0.15, { anchor: true })
  play('jing', 'gong', jd.jing, 45, 0.5 + width * 0.1, { anchor: true })
  play('janggu', 'janggu', jd.janggu, 60, 0.5 - width * 0.12, { anchor: true })
  play('janggu2', 'janggu', jd.solo, 60, 0.5 + width * 0.12, { keep: 0.6 })
  play('buk', 'buk', jd.buk, 36, 0.5, { keep: 0.9 })
  play('sogo', 'sogo', jd.sogo, 60, 0.5 + width * 0.2, { keep: 0.6 })

  // Seoljanggu-like flourish: at phrase ends the second janggu fills with a
  // short roll before the cadence.
  if (gongan % 4 === 3 && hash5(seed, salt, 20, gongan, 0) < 0.55 + 0.4 * dens) {
    const [s0] = at(nsub - 2)
    for (let i = 0; i < 4; i++) {
      const step = Math.min(31, s0 + i)
      push(step, 'janggu', 'janggu2', 0.45 + i * 0.06, 60, { stroke: 'r', late: 0, pan: 0.62 })
    }
  }

  // Cadence: the ensemble accent and stop at a phrase end.
  const cadOn = gongan % 8 === 7 && cadence > 0.15
    && hash5(seed, salt, 60, Math.floor(gongan / 8), 0) < cadence
  if (cadOn) {
    const [cs, cl] = at(nsub - 1)
    for (let s = cs; s < 32; s++) steps[s].hits = []
    push(cs, 'gong', 'jing', 1.25, 45, { stroke: 'J', late: cl, pan: 0.5 })
    push(cs, 'gong', 'kkw', 1.2, 84, { stroke: 'K', late: cl, pan: 0.45 })
    push(cs, 'janggu', 'janggu', 1.2, 60, { stroke: 'D', late: cl, pan: 0.45 })
    push(cs, 'buk', 'buk', 1.2, 36, { stroke: 'B', late: cl, pan: 0.5 })
  }

  return { gongan, jangdan: jd.name, sub: nsub, steps }
}

// ── helper factory ───────────────────────────────────────────────────────
export function makeKoreanDrummer({ core, mini }) {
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

  const koreanDrummer = (opts = {}) => {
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
      .label(String(o.label || 'korean.drums'))
  }
  koreanDrummer.defaults = DEFAULTS
  koreanDrummer.params = KOREAN_DRUMMER_PARAMS
  return koreanDrummer
}
