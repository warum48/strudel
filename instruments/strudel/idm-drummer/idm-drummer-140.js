// IDM DRUMMER 01 - generative electronic drummer, 140 BPM, native arrange.
// Everything is synthesized in code (no samples): 6 kicks, 8 snares / rim knocks, 12 clicks.
//
// The pattern is not written note by note: it is generated per step from sliders.
//   Priority layers (a higher layer is more certain AND re-rolled less often):
//     KICK   L0 beat 1 (always, every bar)      L1 drum & bass spot (step 10), fixed for 4 bars
//            L2 garage spots (7, 8, 14), fixed for 2 bars          L3 scattered, new every bar
//     SNARE  L0 beats 2 and 4 (steps 4, 12)     L1 near ghosts (7, 9, 14, 15), 4 bars
//            L2 further spots, 2 bars           L3 anywhere + 32nd drags, every bar
//     CLICK  L0 off-beat 8ths (6, 14)  L1 (2, 10)  L2 odd 16ths  L3 32nd micro clicks
//   A layer is present when density passes its threshold; the random draw for a layer
//   is hashed from (seed, section salt, layer, block, step), so the groove is stable inside a
//   block and moves between blocks. CHAOS adds fresh unpredictable hits and drop-outs on
//   the lower layers only; the beat-1 kick is never dropped.
//
// Sliders: brain.pattern.* (density, per-instrument density, chaos, feel dnb<->garage, ghosts,
// fills, ratchets, swing, micro timing, seed, variety), then vol / tune / dec for every voice.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 140
setcpm(BPM / 4) // one cycle = one 4/4 bar
const GRID = 32 // grid slots per bar (16ths + 32nd micro slots)
const BAR_S = 240 / BPM
const STEP_S = BAR_S / GRID

// -- UI manifest ----------------------------------------------------
const UI = {
  scenes: {
    dnb: { 'brain.pattern.dens': 0.6, 'brain.pattern.feel': 0, 'brain.pattern.chaos': 0.15, 'brain.pattern.swing': 0, 'brain.pattern.ratchet': 0.15 },
    garage: { 'brain.pattern.dens': 0.55, 'brain.pattern.feel': 1, 'brain.pattern.chaos': 0.2, 'brain.pattern.swing': 0.6, 'brain.pattern.ratchet': 0.1 },
    broken: { 'brain.pattern.dens': 0.8, 'brain.pattern.feel': 0.5, 'brain.pattern.chaos': 0.65, 'brain.pattern.swing': 0.2, 'brain.pattern.ratchet': 0.4 },
    sparse: { 'brain.pattern.dens': 0.22, 'brain.pattern.chaos': 0.1, 'brain.pattern.ratchet': 0 },
    clickstorm: { 'brain.pattern.dens': 0.9, 'brain.pattern.kick': 0.3, 'brain.pattern.snare': 0.5, 'brain.pattern.click': 1.4, 'brain.pattern.chaos': 0.7, 'brain.pattern.ratchet': 0.7, 'brain.pattern.micro': 0.6 },
  },
}

// -- mixer -----------------------------------------------------------
const vs = (name) => ({ name, vol: slider(1, 0, 1.6, 0.01), tune: slider(12, 0, 24, 0.1), dec: slider(1, 0.3, 3, 0.01) })
const instruments = {
  brain: {
    name: 'Brain',
    pattern: {
      name: 'Pattern',
      master: slider(0.8, 0, 1.5, 0.01),
      dens: slider(0.55, 0, 1, 0.005),
      kick: slider(1, 0, 1.5, 0.01),
      snare: slider(1, 0, 1.5, 0.01),
      click: slider(1, 0, 1.5, 0.01),
      chaos: slider(0.25, 0, 1, 0.005),
      feel: slider(0, 0, 1, 0.005), // 0 = drum & bass priority, 1 = garage priority
      anchor: slider(1, 0, 1, 0.01), // beat-1 kick on bars 2-4 of a phrase (bar 1 always)
      ghost: slider(0.5, 0, 1, 0.005), // how readily the quiet lower layers (L2/L3) show up
      fill: slider(0.4, 0, 1, 0.005), // phrase-end fills (bar 4 and bar 8)
      ratchet: slider(0.2, 0, 1, 0.005),
      swing: slider(0, 0, 1, 0.005),
      micro: slider(0.15, 0, 1, 0.005), // late micro-timing of hits
      seed: slider(7, 0, 64, 1),
      kick_var: slider(0.4, 0, 1, 0.005),
      snare_var: slider(0.5, 0, 1, 0.005),
      click_set: slider(0.4, 0, 1, 0.005), // 0 dry ticks / noise ... 1 tonal / FM blips
      click_var: slider(0.4, 0, 1, 0.005),
      width: slider(0.5, 0, 1, 0.005),
      rev_snare: slider(0.12, 0, 1, 0.01),
      rev_click: slider(0.08, 0, 1, 0.01),
    },
  },
  kicks: {
    name: 'Kicks',
    k1: vs('Deep'), k2: vs('Punch'), k3: vs('Sub blip'), k4: vs('FM thump'), k5: vs('Knock'), k6: vs('Hollow'),
  },
  snares: {
    name: 'Snares',
    s1: vs('Body'), s2: vs('Rim knock'), s3: vs('Thump'), s4: vs('Snap'), s5: vs('Clank'), s6: vs('Hiss'), s7: vs('Tom knock'), s8: vs('Ping'),
  },
  clicks: {
    name: 'Clicks',
    c1: vs('Impulse'), c2: vs('Hi blip'), c3: vs('Square blip'), c4: vs('Pop'), c5: vs('FM glitch'), c6: vs('Zap'),
    c7: vs('Dust'), c8: vs('Dull tick'), c9: vs('Tonal blip'), c10: vs('Metal tick'), c11: vs('Brown tick'), c12: vs('PWM blip'),
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(2, 1, 8, 0.5) },
  },
}
const { brain, kicks, snares, clicks, fx } = instruments
const pat = brain.pattern

// -- form: 96 bars ---------------------------------------------------
const AUTOMATION = [
  { path: 'brain.pattern.dens', points: [['BUILD', 0, 0.7], ['BUILD', 8, 1.15], ['PEAK', 0, 1], ['PEAK', 16, 1.1], ['OUTRO', 0, 0.8]] },
  { path: 'brain.pattern.chaos', points: [['BROKEN', 0, 0.7], ['BROKEN', 16, 1.3], ['STORM', 0, 1.2], ['PEAK', 0, 1], ['PEAK', 16, 1.4], ['OUTRO', 0, 0.5]] },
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
  const pts = autoPoints(path)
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
const hz2n = (f) => 12 * Math.log2(f / 440) + 69

// -- priority tables --------------------------------------------------
// period = bars between re-rolls of that layer (0 = never), t = density threshold,
// w = step16 -> weight, feel: 'dnb' | 'gar' shifts the threshold with the FEEL slider
const KICK = [
  { period: 0, t: -1, w: { 0: 1 } },
  { period: 4, t: 0.18, feel: 'dnb', w: { 10: 1 } },
  { period: 2, t: 0.4, feel: 'gar', w: { 7: 1, 14: 0.7, 8: 0.5 } },
  { period: 1, t: 0.65, w: { 2: 0.3, 3: 0.5, 5: 0.5, 6: 0.5, 9: 0.5, 11: 0.6, 13: 0.5, 15: 0.6, 1: 0.25, 4: 0.15, 12: 0.15 } },
]
const SNARE = [
  { period: 0, t: -1, w: { 4: 1, 12: 1 }, drop: 0.12 },
  { period: 4, t: 0.15, w: { 7: 0.9, 14: 1, 9: 0.6, 15: 0.5 } },
  { period: 2, t: 0.4, w: { 2: 0.5, 6: 0.6, 11: 0.8, 13: 0.6, 3: 0.4, 5: 0.4 } },
  { period: 1, t: 0.65, w: { 1: 0.35, 8: 0.45, 10: 0.55, 0: 0.15 }, half: { 3: 0.45, 11: 0.45 } },
]
const CLICK = [
  { period: 8, t: 0.05, w: { 6: 1, 14: 1 } },
  { period: 4, t: 0.2, w: { 2: 0.9, 10: 0.9, 8: 0.5 } },
  { period: 2, t: 0.4, w: { 1: 0.7, 3: 0.7, 5: 0.7, 7: 0.7, 9: 0.7, 11: 0.7, 13: 0.7, 15: 0.7 } },
  { period: 1, t: 0.6, w: {}, half: { 0: 0.4, 1: 0.4, 2: 0.4, 3: 0.4, 4: 0.4, 5: 0.4, 6: 0.4, 7: 0.4, 8: 0.4, 9: 0.4, 10: 0.4, 11: 0.4, 12: 0.4, 13: 0.4, 14: 0.4, 15: 0.4 } },
]
const VEL = [1, 0.85, 0.7, 0.55]

// one drum hit decision. kind: 0 kick, 1 snare, 2 click. returns { layer, vel, block } or null
const decideHit = (kind, table, i, bar, P, eff, salt) => {
  const step16 = i >> 1, half = i & 1
  const seed = P.seed
  const chaos = P.chaos
  const ghost = 0.6 + 0.8 * P.ghost
  // phrase position: fills in the last bar of 4 / 8
  const barInPhrase = ((bar % 4) + 4) % 4
  const fillBoost = (barInPhrase === 3 ? 0.35 : 0) * P.fill + ((((bar % 8) + 8) % 8) === 7 ? 0.35 : 0) * P.fill
  for (let L = 0; L < table.length; L++) {
    const lay = table[L]
    const wt = half ? (lay.half ? lay.half[step16] : undefined) : lay.w[step16]
    if (wt === undefined) continue
    let t = lay.t
    if (lay.feel === 'dnb') t = 0.18 + 0.3 * P.feel
    if (lay.feel === 'gar') t = 0.4 - 0.25 * P.feel
    const late = (step16 >= 8 ? 1 : 0.5)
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
      if (hit && L <= 2) hit = hash5(seed + 5, salt + kind, L, bar, i) >= chaos * 0.3 * (L === 2 ? 1 : 0.5) // drop-outs, fresh each bar
      if (!hit && L >= 2) hit = hash5(seed + 9, salt + kind, L, bar, i) < chaos * chaos * 0.3 * wt * presence // fresh extras
    }
    if (hit) {
      const jitter = 1 + (hash5(seed, salt, 77 + kind, bar, i) - 0.5) * 0.4 * (0.3 + chaos)
      return { layer: L, vel: VEL[L] * jitter, block }
    }
  }
  return null
}

// -- voices ------------------------------------------------------------
// each builder returns an array of layer objects; mk() adds envelope, clip, gain
const mk = (c, o) => {
  const len = o.len * c.dec
  const out = { ...o }
  delete out.len; delete out.g
  out.attack = o.attack ?? 0.0008
  out.decay = len
  out.sustain = 0
  out.release = Math.min(0.02, len * 0.3)
  out.clip = Math.max(1, (len + out.release + 0.005) / c.dur)
  out.gain = o.g * c.vol * c.vel * c.master
  if (o.note !== undefined) out.note = o.note + c.tune
  out.pan = o.pan ?? c.pan
  return out
}
const pe = (semis, dec) => ({ penv: semis, pattack: 0.0008, pdecay: dec, psustain: 0, panchor: 0 })

const KICKS = {
  k1: (c) => [mk(c, { s: 'sine', note: 33, len: 0.42, g: 0.85, cutoff: 520, ...pe(14, 0.05) })],
  k2: (c) => [mk(c, { s: 'sine', note: 36, len: 0.22, g: 0.8, cutoff: 900, ...pe(22, 0.03) }), mk(c, { s: 'white', len: 0.006, g: 0.22, hcutoff: 3200, note: 0, pan: 0.5 })],
  k3: (c) => [mk(c, { s: 'sine', note: 31, len: 0.16, g: 0.9, cutoff: 400, ...pe(4, 0.02) })],
  k4: (c) => [mk(c, { s: 'sine', note: 34, len: 0.2, g: 0.7, cutoff: 800, fmi: 2.5, fmh: 1.5, fmattack: 0.001, fmdecay: 0.06, fmsustain: 0, ...pe(10, 0.04) })],
  k5: (c) => [mk(c, { s: 'triangle', note: 47, len: 0.09, g: 0.75, ...pe(26, 0.025) }), mk(c, { s: 'white', len: 0.01, g: 0.2, bandf: 1800, bandq: 5, note: 0, pan: 0.5 })],
  k6: (c) => [mk(c, { s: 'sine', note: 40, len: 0.3, g: 0.8, cutoff: 280, ...pe(12, 0.06) })],
}
const SNARES = {
  s1: (c) => [mk(c, { s: 'sine', note: 54, len: 0.13, g: 0.42, ...pe(7, 0.04) }), mk(c, { s: 'white', len: 0.17, g: 0.34, bandf: 2800, bandq: 1.3, note: 0 })],
  s2: (c) => [mk(c, { s: 'triangle', note: hz2n(1150), len: 0.045, g: 0.4, ...pe(5, 0.01) }), mk(c, { s: 'triangle', note: hz2n(1730), len: 0.03, g: 0.22 }), mk(c, { s: 'white', len: 0.004, g: 0.3, hcutoff: 5000, note: 0 })],
  s3: (c) => [mk(c, { s: 'sine', note: 51, len: 0.1, g: 0.6, ...pe(20, 0.03) }), mk(c, { s: 'white', len: 0.05, g: 0.15, bandf: 900, bandq: 2, note: 0 })],
  s4: (c) => [mk(c, { s: 'white', len: 0.07, g: 0.5, bandf: 3200, bandq: 5, hcutoff: 800, note: 0 })],
  s5: (c) => [mk(c, { s: 'sine', note: 58, len: 0.11, g: 0.4, fmi: 4.2, fmh: 2.76, fmattack: 0.001, fmdecay: 0.05, fmsustain: 0 }), mk(c, { s: 'white', len: 0.05, g: 0.2, hcutoff: 6000, note: 0 })],
  s6: (c) => [mk(c, { s: 'white', len: 0.14, g: 0.4, cutoff: 9000, hcutoff: 1200, note: 0 })],
  s7: (c) => [mk(c, { s: 'triangle', note: 57, len: 0.15, g: 0.5, ...pe(12, 0.06) }), mk(c, { s: 'white', len: 0.004, g: 0.18, hcutoff: 4000, note: 0 })],
  s8: (c) => [mk(c, { s: 'sine', note: hz2n(2400), len: 0.05, g: 0.3, fmi: 1.5, fmh: 2, fmattack: 0.001, fmdecay: 0.03, fmsustain: 0 }), mk(c, { s: 'white', len: 0.003, g: 0.2, hcutoff: 7000, note: 0 })],
}
const PENTA = [0, 2, 4, 7, 9]
const CLICKS = {
  c1: (c) => [mk(c, { s: 'white', len: 0.004, g: 0.35, hcutoff: 9000, note: 0 })],
  c2: (c) => [mk(c, { s: 'sine', note: hz2n(6500 + c.r1 * 3000), len: 0.006, g: 0.3 })],
  c3: (c) => [mk(c, { s: 'square', note: hz2n(900 + c.r1 * 900), len: 0.012, g: 0.18, cutoff: 4500 })],
  c4: (c) => [mk(c, { s: 'white', len: 0.012, g: 0.5, bandf: 1500 + c.r1 * 2000, bandq: 9, note: 0 })],
  c5: (c) => [mk(c, { s: 'sine', note: 84 + Math.floor(c.r1 * 12), len: 0.02, g: 0.25, fmi: 8, fmh: 3.7, fmattack: 0.001, fmdecay: 0.012, fmsustain: 0 })],
  c6: (c) => [mk(c, { s: 'sine', note: 50, len: 0.03, g: 0.25, ...pe(40, 0.015) })],
  c7: (c) => [mk(c, { s: 'crackle', density: 0.5, len: 0.012, g: 0.4, hcutoff: 3000, note: 0 })],
  c8: (c) => [mk(c, { s: 'pink', len: 0.01, g: 0.6, cutoff: 1400, note: 0 })],
  c9: (c) => [mk(c, { s: 'triangle', note: 76 + PENTA[Math.floor(c.r1 * 5)] + 12 * Math.floor(c.r2 * 2), len: 0.05, g: 0.25 })],
  c10: (c) => [mk(c, { s: 'sine', note: 88 + Math.floor(c.r1 * 6), len: 0.025, g: 0.22, fmi: 5, fmh: 5.43, fmattack: 0.001, fmdecay: 0.02, fmsustain: 0 })],
  c11: (c) => [mk(c, { s: 'brown', len: 0.02, g: 0.4, hcutoff: 250, note: 0 })],
  c12: (c) => [mk(c, { s: 'pulse', pw: 0.1, note: 80 + Math.floor(c.r1 * 7), len: 0.02, g: 0.2, cutoff: 6000 })],
}
// click families laid out on one axis: dry / noisy -> tonal / FM
const CLICK_POS = { c1: 0.0, c4: 0.1, c7: 0.15, c8: 0.2, c11: 0.3, c3: 0.4, c12: 0.5, c2: 0.6, c6: 0.7, c5: 0.8, c10: 0.9, c9: 1.0 }
const KICK_ORDER = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']
const SNARE_MAIN = ['s1', 's3', 's5', 's7']
const SNARE_GHOST = ['s2', 's4', 's8', 's6', 's3']

const pick = (ids, weights, r) => {
  let tot = 0
  for (const w of weights) tot += w
  let a = r * tot
  for (let k = 0; k < ids.length; k++) { a -= weights[k]; if (a <= 0) return ids[k] }
  return ids[ids.length - 1]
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
    // ratchet: only when the 16th slot is a plain step; clicks and ghosts ratchet more readily
    const ratBase = P.ratchet * (kind === 2 ? 1 : kind === 1 ? (L === 0 ? 0.25 : 0.7) : 0.15) * v.rat
    const rat = half === 0 && rr(1) < ratBase * (0.3 + 0.7 * P.chaos + (((bar % 4) === 3) ? P.fill * 0.5 : 0))
    const n = rat ? 2 + Math.floor(rr(2) * 3) : 1
    // timing: swing on odd 16ths, random late micro slot (4 sub-slots per grid slot)
    const swingSlot = (half === 0 && (step16 & 1)) ? Math.round(P.swing * 3) : 0
    const microSlot = (!rat && rr(3) < P.micro) ? 1 + Math.floor(rr(4) * 3) : 0
    const slot = clamp(swingSlot + microSlot, 0, 3)
    const subs = rat ? n : (slot > 0 ? 4 : 1)
    const dur = STEP_S / subs
    const blockKey = (period) => (period === 0 ? 0 : Math.floor(bar / period))
    // choose the voice
    let id
    if (kind === 0) {
      const w = [1, 0.7 * P.kick_var, 0.5 * P.kick_var, 0.6 * P.kick_var, 0.5 * P.kick_var, 0.4 * P.kick_var]
      id = pick(KICK_ORDER, w, hash5(P.seed + 3, salt, L, blockKey(L === 0 ? 4 : L === 1 ? 2 : 1), L === 0 ? 0 : i))
    } else if (kind === 1) {
      const pool = L === 0 ? SNARE_MAIN : SNARE_GHOST
      const w = pool.map((_, k) => (k === 0 ? 1 : 0.8 * P.snare_var))
      id = pick(pool, w, hash5(P.seed + 4, salt, L, blockKey(L === 0 ? 4 : L === 1 ? 2 : 1), L === 0 ? step16 : i))
    } else {
      const ids = Object.keys(CLICK_POS)
      const width = 0.12 + P.click_var * 0.6
      const w = ids.map((k) => Math.exp(-Math.pow((CLICK_POS[k] - P.click_set) / width, 2)))
      id = pick(ids, w, hash5(P.seed + 5, salt, L, bar, i))
    }
    const catIdx = kind
    const room = kind === 1 ? P.rev_snare : kind === 2 ? P.rev_click : 0
    const hits = []
    for (let s = 0; s < n; s++) {
      const velMul = rat ? (kind === 2 ? 1 - s * 0.18 : 0.75 + s * 0.12) : 1
      const c = {
        vol: P[id + '_vol'] * (kind === 0 ? P.kick : kind === 1 ? P.snare : P.click) * 0 + P[id + '_vol'],
        tune: P[id + '_tune'] - 12,
        dec: P[id + '_dec'],
        vel: clamp(hit.vel * velMul, 0.05, 1.3),
        master: P.master,
        dur,
        pan: kind === 0 ? 0.5 : clamp(0.5 + (rr(10 + s) - 0.5) * wide * (kind === 2 ? 1.6 : 0.5), 0, 1),
        r1: rr(20 + s), r2: rr(30 + s),
      }
      const table = kind === 0 ? KICKS : kind === 1 ? SNARES : CLICKS
      let layers = table[id](c)
      if (room > 0.001) layers = layers.map((o) => ({ ...o, room }))
      hits.push(stack(...layers.map((o) => pure(o))))
    }
    let inner
    if (rat) inner = fastcat(...hits)
    else if (slot > 0) inner = fastcat(...[0, 1, 2, 3].map((k) => (k === slot ? hits[0] : silence)))
    else inner = hits[0]
    parts.push(inner)
  }
  const gates = [v.k, v.s, v.c]
  const dens = [P.kick, P.snare, P.click]
  const tables = [KICK, SNARE, CLICK]
  for (let kind = 0; kind < 3; kind++) {
    if (gates[kind] <= 0.001 || dens[kind] <= 0.001) continue
    const e = clamp(eff * dens[kind] * gates[kind], 0, 1)
    const hit = decideHit(kind, tables[kind], i, bar, P, e, salt)
    // snare / kick / click lower layers fade with their own density slider; L0 only needs the slider above zero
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

const drummerLane = (v, autoAt) => {
  const keys = {
    master: pat.master,
    dens: pat.dens.mul(autoAt('brain.pattern.dens')).mul(v.d),
    kick: pat.kick, snare: pat.snare, click: pat.click,
    chaos: pat.chaos.mul(autoAt('brain.pattern.chaos')).mul(v.chaos),
    feel: pat.feel.add(v.feel_add).fmap((x) => clamp(x, 0, 1)),
    anchor: pat.anchor, ghost: pat.ghost, fill: pat.fill, ratchet: pat.ratchet, swing: pat.swing, micro: pat.micro,
    seed: pat.seed, kick_var: pat.kick_var, snare_var: pat.snare_var, click_set: pat.click_set, click_var: pat.click_var,
    width: pat.width, rev_snare: pat.rev_snare, rev_click: pat.rev_click,
  }
  const voiceGroups = [[kicks, KICK_ORDER], [snares, Object.keys(SNARES)], [clicks, Object.keys(CLICKS)]]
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
}

// -- native arrange: one scene per section ----------------------------
const SCENE_DEFAULTS = { d: 1, k: 1, s: 1, c: 1, chaos: 1, feel_add: 0, rat: 1, salt: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back.
  const autoAt = (path) => autoCurve(path).early(start)
  return drummerLane(v, autoAt)
}

const FORM = [
  { name: 'INTRO', bars: 8, values: { d: 0.45, k: 1, s: 0.4, c: 1, chaos: 0.5, salt: 1 } },
  { name: 'BUILD', bars: 16, values: { d: 0.8, k: 1, s: 1, c: 1, chaos: 0.8, salt: 2 } },
  { name: 'DNB', bars: 16, values: { d: 1, k: 1, s: 1, c: 1, feel_add: -1, salt: 3 } },
  { name: 'GARAGE', bars: 16, values: { d: 0.95, k: 1, s: 1, c: 1, feel_add: 1, salt: 4 } },
  { name: 'BROKEN', bars: 16, values: { d: 1.1, k: 1, s: 1, c: 1, chaos: 1.3, rat: 1.4, salt: 5 } },
  { name: 'STORM', bars: 8, values: { d: 1.2, k: 0.4, s: 0.6, c: 1.5, chaos: 1.4, rat: 2, salt: 6 } },
  { name: 'PEAK', bars: 16, values: { d: 1.2, k: 1, s: 1.1, c: 1.2, chaos: 1.1, rat: 1.3, salt: 7 } },
  { name: 'OUTRO', bars: 8, values: { d: 0.5, k: 1, s: 0.5, c: 0.7, chaos: 0.4, salt: 8 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
