// EWE DRUMMER generator for the STRUDEX panel (Ewe / Ghana percussion).
//
//   $: eweDrummer({
//     label: 'ewe.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     dens: slider(0.6, 0, 1, 0.005),
//     // ... brain params and per-voice vol/tune/dec
//   })
//
// One cycle is one bell phrase. The gankogui (double iron bell) is the fixed
// timeline the whole ensemble follows; axatse reinforces it, kagan marks the
// off-beats, kidi holds the eighth-note backbeat, sogo answers and the atsimevu
// (master drum) calls. 12-pulse cycles (Agbekor / Agbadza) use the standard
// 2+2+1+2+2+2+1 bell; Gahu and Kpanlogo are 16-pulse cycles. Sub-beats are
// placed exactly on the 32-step grid with fractional offsets, and strokes are
// humanized around an accent hierarchy. All voices are synthesized.
//
// Registered into the Strudel eval scope by web/panel.js; scanned as
// `ewe.drums` plus brain/bell/rattle TONE groups.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

// ── parameters ────────────────────────────────────────────────────────────
export const EWE_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'energy', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'style', def: 0, min: 0, max: 3, step: 1, options: ['Agbekor', 'Agbadza', 'Gahu', 'Kpanlogo'] },
  { key: 'cadence', def: 0.45, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'human', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'drift', def: 0.5, min: 0, max: 2, step: 0.005 },
  { key: 'lilt', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'rev_size', def: 2.5, min: 0.1, max: 8, step: 0.1 },
  { key: 'bell', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'rattle', def: 0.9, min: 0, max: 1.5, step: 0.01 },
  { key: 'drum', def: 1, min: 0, max: 1.5, step: 0.01 },
])
const VOICE_IDS = ['gankogui', 'axatse', 'kagan', 'kidi', 'sogo', 'atsimevu']
for (const id of VOICE_IDS) {
  EWE_DRUMMER_PARAMS.push(
    { key: id + '_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
    { key: id + '_tune', def: 0, min: -12, max: 12, step: 0.1 },
    { key: id + '_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  )
}
labelParams(EWE_DRUMMER_PARAMS);
const DEFAULTS = Object.fromEntries(EWE_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// ── styles ──────────────────────────────────────────────────────────────
// One string per voice, one character per pulse. 12-pulse styles use the
// standard Ewe bell (pulses 0 2 4 5 7 9 11 = 2+2+1+2+2+2+1); Gahu and
// Kpanlogo are 16-pulse cycles.
const fit = (s, n) => (s + '.'.repeat(n)).slice(0, n)
const STYLES = [
  {
    name: 'Agbekor', sub: 12,
    bell: 'L.x.xx.x.x.x',
    axatse: 'PtPtPPtPtPtP',
    kagan: '.xO.xO.xO.xO',
    kidi: '.d.k.d.k.d.k',
    sogo: '.dK.dK.dK.dK',
    atsimevu: 'U..U..U..U..',
  },
  {
    name: 'Agbadza', sub: 12,
    bell: 'L.x.xx.x.x.x',
    axatse: 'PtPtPPtPtPtP',
    kagan: '.xO.xO.xO.xO',
    kidi: 'd.k.d.k.d.k.',
    sogo: '..dK..dK..dK',
    atsimevu: 'U..U..U..U.U',
  },
  {
    name: 'Gahu', sub: 16,
    bell: 'L..x..x.x..x..x.',
    axatse: 'PttPttPtPttPttPt',
    kagan: '..o...o...o...o.',
    kidi: 'd.d.d.d.d.d.d.d.',
    sogo: 'o...o...o...o...',
    atsimevu: 'U...U...U...U...',
  },
  {
    name: 'Kpanlogo', sub: 16,
    bell: 'L..x..x...x.x...',
    axatse: 'PttPttPtttPtPttt',
    kagan: '..o...o...o...o.',
    kidi: 'd.d.d.d.d.d.d.d.',
    sogo: 'o..o..o..o..o..',
    atsimevu: 'U...U...U...U...',
  },
].map((st) => ({
  ...st,
  bell: fit(st.bell, st.sub),
  axatse: fit(st.axatse, st.sub),
  kagan: fit(st.kagan, st.sub),
  kidi: fit(st.kidi, st.sub),
  sogo: fit(st.sogo, st.sub),
  atsimevu: fit(st.atsimevu, st.sub),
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
  gankogui: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    const low = c.stroke === 'L'
    const note = low ? c.note - 12 : c.note
    return [
      mk(c, { s: 'triangle', note, len: (low ? 0.28 : 0.16) + r1 * 0.06, g: low ? 0.85 : 0.68, cutoff: 9000, ...pe(low ? 4 : 7, 0.04) }),
      mk(c, { s: 'square', note: note + 19, len: 0.06, g: 0.12, cutoff: 12000 }),
      mk(c, { s: 'triangle', note: note + 24, len: 0.04, g: 0.08, cutoff: 14000 }),
      mk(c, { s: 'white', len: 0.004, g: 0.16, bandf: 6000 + r2 * 2000, bandq: 5, note: 0 }),
    ]
  },
  axatse: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    const down = c.stroke === 'p'
    return [
      mk(c, { s: 'white', len: down ? 0.04 : 0.025, g: down ? 0.34 : 0.2, bandf: down ? 2600 + r1 * 800 : 4200 + r2 * 1200, bandq: 2.5, note: 0 }),
      mk(c, { s: 'pink', len: 0.02, g: down ? 0.12 : 0.07, cutoff: 7000, note: 0 }),
    ]
  },
  kagan: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'x') return [mk(c, { s: 'white', len: 0.012 + r1 * 0.006, g: 0.22, bandf: 2400 + r2 * 800, bandq: 5, note: 0 })]
    return [
      mk(c, { s: 'triangle', note: c.note, len: 0.06 + r1 * 0.03, g: 0.6, cutoff: 7000, ...pe(9 + r2 * 4, 0.02) }),
      mk(c, { s: 'white', len: 0.004, g: 0.16, bandf: 3200, bandq: 4, note: 0 }),
    ]
  },
  kidi: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'k') return [mk(c, { s: 'white', len: 0.016 + r1 * 0.008, g: 0.24, bandf: 1600 + r2 * 600, bandq: 4, note: 0 })]
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.09 + r1 * 0.04, g: 0.7, cutoff: 3000, ...pe(10 + r2 * 4, 0.03) }),
      mk(c, { s: 'white', len: 0.005, g: 0.18, bandf: 2200, bandq: 3, note: 0 }),
    ]
  },
  sogo: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'K') return [mk(c, { s: 'white', len: 0.02 + r1 * 0.01, g: 0.26, bandf: 1100 + r2 * 400, bandq: 4, note: 0 })]
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.14 + r1 * 0.06, g: 0.8, cutoff: 1800, ...pe(12 + r2 * 5, 0.05) }),
      mk(c, { s: 'white', len: 0.007, g: 0.18, bandf: 1500, bandq: 3, note: 0 }),
    ]
  },
  atsimevu: (c) => {
    const r1 = c.r1 ?? 0.5, r2 = c.r2 ?? 0.5
    if (c.stroke === 'k') return [mk(c, { s: 'white', len: 0.02 + r1 * 0.01, g: 0.28, bandf: 800 + r2 * 300, bandq: 3, note: 0 })]
    if (c.stroke === 'd') {
      return [
        mk(c, { s: 'sine', note: c.note + 12, len: 0.1 + r1 * 0.04, g: 0.65, cutoff: 1600, ...pe(10, 0.04) }),
        mk(c, { s: 'white', len: 0.006, g: 0.16, bandf: 1400, bandq: 3, note: 0 }),
      ]
    }
    if (c.stroke === 'S') {
      return [
        mk(c, { s: 'triangle', note: c.note + 19, len: 0.05, g: 0.5, cutoff: 5000 }),
        mk(c, { s: 'white', len: 0.01, g: 0.24, bandf: 2600, bandq: 2, note: 0 }),
      ]
    }
    return [
      mk(c, { s: 'sine', note: c.note, len: 0.26 + r1 * 0.1, g: 1.0, cutoff: 700, ...pe(15 + r2 * 6, 0.06) }),
      mk(c, { s: 'white', len: 0.01, g: 0.2, bandf: 600, bandq: 2, note: 0 }),
    ]
  },
}

// ── planner ──────────────────────────────────────────────────────────────
export function planGongan(P = {}, gongan = 0, v = {}, salt = 0, stepS = 240 / 140 / 32) {
  const get = (k) => Number(P?.[k] ?? DEFAULTS[k] ?? 0)
  const dens = clamp(get('dens'), 0, 1)
  const energy = clamp(get('energy'), 0, 1)
  const st = STYLES[Math.max(0, Math.min(STYLES.length - 1, Math.round(get('style'))))]
  const cadence = clamp(get('cadence'), 0, 1)
  const chaos = clamp(get('chaos'), 0, 1)
  const human = clamp(get('human'), 0, 2) / 2
  const drift = clamp(get('drift'), 0, 2) / 2
  const lilt = clamp(get('lilt'), 0, 1)
  const width = clamp(get('width'), 0, 1)
  const seed = get('seed')
  const master = get('vol')
  const steps = Array.from({ length: 32 }, (_, step) => ({ step, hits: [] }))
  const nsub = st.sub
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
    const hum = human * (id === 'gankogui' ? 0.7 : 1)
    const tuneJit = (h2 - 0.5) * (id === 'atsimevu' || id === 'sogo' ? 0.24 : 0.12) * hum
    const decJit = 1 + (h3 - 0.5) * 0.26 * hum
    const gainJit = 1 + (h1 - 0.5) * 0.2 * hum
    const loose = id === 'atsimevu' ? 1 : id === 'sogo' ? 0.9 : id === 'kidi' ? 0.7
      : id === 'kagan' ? 0.5 : id === 'axatse' ? 0.35 : 0.15
    const lateBias = lilt * ((id === 'sogo' || id === 'kidi') && step % 4 === 2 ? 0.05 : 0)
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

  // Stroke weight is instrument-specific: on the sogo the open 'd' is the loud
  // stroke and the muted 'K' is soft, the reverse of the bell's case convention.
  const weight = (id, ch) => {
    if (id === 'gankogui') return ch === 'L' ? 1.2 : ch === 'x' ? 1 : 0.6
    if (id === 'axatse') return ch === 'P' ? 1 : 0.55
    if (id === 'kagan') return ch === 'O' ? 1 : 0.45
    if (id === 'kidi') return ch === 'd' ? 1 : 0.45
    if (id === 'sogo') return ch === 'd' ? 1.05 : 0.5
    if (id === 'atsimevu') return ch === 'U' ? 1.15 : ch === 'S' ? 1 : ch === 'd' ? 0.9 : 0.5
    return 0.6
  }
  const play = (id, family, str, note, pan, opt = {}) => {
    for (let k = 0; k < nsub; k++) {
      const ch = str[k]
      if (!ch || ch === '.') continue
      const [step, late] = at(k)
      const wt = weight(id, ch)
      const strong = wt >= 0.9
      const phloev = hash5(seed, salt, 10, gongan, k)
      if (!strong && phloev > dens * (opt.keep ?? 1)) continue
      if (strong && !opt.anchor && phloev > 0.6 + 0.4 * energy) continue
      const beat = nsub === 12 ? k % 3 === 0 : k % 4 === 0
      const metric = k === 0 ? 1.25 : beat ? 1.06 : 0.9
      const vel = wt * metric * (0.75 + 0.35 * energy)
      push(step, family, id, vel, note, { stroke: ch, late, pan })
    }
  }

  play('gankogui', 'bell', st.bell, 60, 0.5 - width * 0.12, { anchor: true })
  play('axatse', 'rattle', st.axatse, 0, 0.5 + width * 0.18)
  play('kagan', 'drum', st.kagan, 67, 0.5 + width * 0.1)
  play('kidi', 'drum', st.kidi, 55, 0.5 - width * 0.1)
  play('sogo', 'drum', st.sogo, 43, 0.5 + width * 0.15)
  play('atsimevu', 'drum', st.atsimevu, 33, 0.5)

  // Master-drum call: every fourth gongan the atsimevu answers the kidi with a
  // short call in the last beat; the ensemble leaves the last step for it.
  if (gongan % 4 === 3) {
    const call = ['U', 'k', 'd', 'S', 'd', 'k']
    for (let i = 0; i < call.length; i++) {
      const k = nsub - 6 + i
      const [step, late] = at(((k % nsub) + nsub) % nsub)
      push(step, 'drum', 'atsimevu', 0.75 + i * 0.05, 33, { stroke: call[i], late, pan: 0.5 })
    }
  }

  // Cadence: the ensemble accent and stop at a phrase end.
  const cadOn = gongan % 8 === 7 && cadence > 0.15
    && hash5(seed, salt, 60, Math.floor(gongan / 8), 0) < cadence
  if (cadOn) {
    const [cs, cl] = at(nsub - 1)
    for (let s = cs; s < 32; s++) steps[s].hits = []
    push(cs, 'bell', 'gankogui', 1.25, 60, { stroke: 'L', late: cl, pan: 0.5 })
    push(cs, 'drum', 'atsimevu', 1.25, 33, { stroke: 'U', late: cl, pan: 0.5 })
    push(cs, 'drum', 'sogo', 1.2, 43, { stroke: 'd', late: cl, pan: 0.5 })
  }

  return { gongan, style: st.name, sub: nsub, steps }
}

// ── helper factory ───────────────────────────────────────────────────────
export function makeEweDrummer({ core, mini }) {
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

  const eweDrummer = (opts = {}) => {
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
      .label(String(o.label || 'ewe.drums'))
  }
  eweDrummer.defaults = DEFAULTS
  eweDrummer.params = EWE_DRUMMER_PARAMS
  return eweDrummer
}
