// DNB DRUMMER v2 for the STRUDEX panel.
//
// A groove-first DnB drummer: explicit backbone patterns per style (two-step,
// roller, amen, half-time, jungle) plus a separate gabber backbone, a small
// voice set, and a sliced break layer. Density adds musical layers - it does
// not sprinkle random micro-events over an IDM brain.
//
//   $: dnbDrummer({
//     label: 'dnb.drums',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     mode: slider(0, 0, 1, 1),        // 0 = dnb, 1 = gabber
//     style: slider(0, 0, 4, 1),       // two-step / roller / amen / half-time / jungle
//     dens: slider(0.6, 0, 1, 0.005),  // layers: core -> hats -> ghosts -> extras
//     mute_kick: slider(0, 0, 1, 1),
//     muteMode: slider(0, 0, 1, 1),    // 0 = immediately, 1 = from the next bar
//     // ...per-family densities / levels, break controls, fat
//   })
//
// The pure planBar() is exported so web/dnb-drummer-viz.js draws exactly what
// the helper plays. Breaks are sliced with begin/end + unit:'c' and a speed
// that fits one loop into `bars` bars.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const GRID = 16
const HEAD = 0.55 // static headroom; the final peak is checked with `npm run render`
const D9 = 'RolandTR909'
const D8 = 'RolandTR808'

// ---------------------------------------------------------------- backbone
// One 16th-note bar. Every array is a step list; density decides how much of
// the optional material is switched on.
export const STYLES = [
  { id: 'two-step', name: 'Two-step', kick: [0, 10], snare: [4, 12], ghost: [7, 15], perc: [3, 11], extra: [6, 14] },
  { id: 'roller', name: 'Roller', kick: [0, 6, 10], snare: [4, 12], ghost: [2, 7, 9, 15], perc: [3, 11, 14], extra: [14] },
  { id: 'amen', name: 'Amen', kick: [0, 6, 10], snare: [4, 12], ghost: [7, 9, 14, 15], perc: [2, 11], extra: [3] },
  { id: 'halftime', name: 'Half-time', kick: [0, 10], snare: [8], ghost: [4, 12, 14], perc: [6, 11], extra: [6] },
  { id: 'jungle', name: 'Jungle', kick: [0, 3, 6, 10, 13], snare: [4, 12], ghost: [2, 9, 14, 15], perc: [5, 7, 11], extra: [8] },
]
const GAB = { id: 'gabber', name: 'Gabber', kick: [0, 4, 8, 12], snare: [4, 12], ghost: [7, 15], perc: [2, 6, 10, 14], extra: [2, 6, 10, 14] }

// Density tiers (which layer of the groove is on).
const TIER_HAT_8 = 0.2
const TIER_GHOST = 0.35
const TIER_HAT_16 = 0.5
const TIER_PERC = 0.65
const TIER_EXTRA = 0.8
const TIER_BREAK = 0.4

// ---------------------------------------------------------------- breaks
const T = {
  straight: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  roll: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 12, 13],
  stutter: [0, 1, 2, 3, 4, 5, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15],
  skip: [0, -1, 2, 3, 4, -1, 6, 7, 8, -1, 10, 3, 12, 13, 14, 15],
  half: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7],
  ghostly: [0, -1, 2, -1, 4, 5, -1, 7, 8, -1, 10, -1, 12, 13, -1, 15],
}
export const BREAKS = [
  { id: 'amen', s: 'amen', bars: 1, cuts: [T.straight, T.roll, T.stutter, T.skip] },
  { id: 'think', s: 'think', bars: 1, cuts: [T.straight, T.half, T.ghostly, T.roll] },
  { id: 'apache', s: 'apache', bars: 1, cuts: [T.straight, T.roll, T.skip, T.stutter] },
  { id: 'movement', s: 'movement', bars: 1, cuts: [T.straight, T.half, T.roll, T.ghostly] },
  { id: 'eeloil', s: 'eeloil', bars: 1, cuts: [T.straight, T.stutter, T.half, T.skip] },
  { id: 'neworleans', s: 'neworleans', bars: 1, cuts: [T.straight, T.skip, T.roll, T.ghostly] },
  { id: 'squib', s: 'squib', bars: 1, cuts: [T.straight, T.roll, T.ghostly, T.half] },
  { id: 'breaks125_0', s: 'breaks125', n: 0, bars: 1, cuts: [T.straight, T.half, T.skip, T.roll] },
  { id: 'breaks125_1', s: 'breaks125', n: 1, bars: 1, cuts: [T.straight, T.roll, T.stutter, T.half] },
  { id: 'amencutup', s: 'amencutup', cut: true, bars: 1, cuts: [T.straight, T.roll, T.skip, T.half] },
]
const CUT_NATIVE_BPM = 136 // amencutup files are played by speed ratio

export const DNB_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'mode', def: 0, min: 0, max: 1, step: 1 },
  { key: 'style', def: 0, min: 0, max: STYLES.length - 1, step: 1 },
  { key: 'dens', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'kick_d', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'snare_d', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'hat_d', def: 0.9, min: 0, max: 1.5, step: 0.01 },
  { key: 'break_d', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'perc_d', def: 0.5, min: 0, max: 1.5, step: 0.01 },
  { key: 'ghost', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'fill', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'vary', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'hat_open', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'hat_roll', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'brk', def: 0, min: 0, max: BREAKS.length - 1, step: 1 },
  { key: 'rev', def: 0.08, min: 0, max: 1, step: 0.005 },
  { key: 'pitch', def: 0, min: -12, max: 12, step: 0.5 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'mute_kick', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_snare', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_hat', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_break', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_perc', def: 0, min: 0, max: 1, step: 1 },
  { key: 'muteMode', def: 0, min: 0, max: 1, step: 1 },
  { key: 'fat', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'kick_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
  { key: 'snare_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
  { key: 'hat_vol', def: 0.75, min: 0, max: 1.6, step: 0.01 },
  { key: 'break_vol', def: 0.8, min: 0, max: 1.6, step: 0.01 },
  { key: 'perc_vol', def: 0.7, min: 0, max: 1.6, step: 0.01 },
  { key: 'kick_tune', def: 0, min: -12, max: 12, step: 0.1 },
  { key: 'kick_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  { key: 'drive', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'tail', def: 1, min: 0.3, max: 3, step: 0.01 },
  { key: 'room', def: 0.1, min: 0, max: 1, step: 0.01 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'kick_lpf', def: 1500, min: 50, max: 8000, step: 10 },
  { key: 'break_lpf', def: 20000, min: 50, max: 20000, step: 10 },
])
export const DEFAULTS = Object.fromEntries(DNB_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

const NAMES = ['kick', 'snare', 'hat', 'break', 'perc']
const MUTE_KEYS = NAMES.map((n) => 'mute_' + n)

// ---------------------------------------------------------------- break planner
const planBreak = (P, bar, i, salt, e) => {
  const step = i
  const pair = Math.floor(bar / 2)
  const bi = clamp(Math.round(P.brk), 0, BREAKS.length - 1)
  const br = BREAKS[bi]
  const alt = hash5(P.seed + 43, salt, 3, pair, 0) < P.vary ? 2 : 0
  const cut = br.cuts[alt + (bar & 1)]
  const s = cut[step]
  if (s < 0) return null
  const w = [1, 0.35, 0.7, 0.35, 0.95, 0.35, 0.7, 0.4, 0.9, 0.35, 0.7, 0.35, 0.95, 0.4, 0.7, 0.45][step]
  if (hash5(P.seed + 7, salt, 3, pair, i) * 0.35 + (1 - w) * 0.65 >= clamp(e, 0, 1.2)) return null
  const rev = hash5(P.seed + 10, salt, 6, bar, i) < P.rev * (w < 0.9 ? 1 : 0.3)
  const jit = 1 + (hash5(P.seed, salt, 79, bar, i) - 0.5) * 0.16
  const vel = (0.6 + 0.4 * w) * (step % 4 === 0 ? 1.15 : 1) * jit
  return { id: br.id, brk: bi, slice: s, rev, vel }
}

// ---------------------------------------------------------------- voices
const pick = (ids, weights, r) => {
  let tot = 0
  for (const w of weights) tot += w
  let a = r * tot
  for (let k = 0; k < ids.length; k++) { a -= weights[k]; if (a <= 0) return ids[k] }
  return ids[ids.length - 1]
}

const mk = (c, o) => {
  const len = Math.min(o.len * c.dec, c.maxLen)
  const out = { ...o }
  delete out.len; delete out.g; delete out.smp; delete out.clean
  const smp = !!o.smp
  if (!smp) {
    out.attack = o.attack ?? 0.0008
    out.decay = len
    out.sustain = 0
  }
  out.release = Math.min(0.02, len * 0.3)
  out.clip = Math.max(1, (len + out.release + 0.005) / c.dur)
  const sh = o.clean ? 0 : clamp((o.shape ?? 0) + c.drive * 0.35 + c.fat * 0.3, 0, 0.8)
  if (sh > 0.01) { out.shape = sh; out.postgain = 1 / (1 + sh * 0.8) } else delete out.shape
  out.gain = o.g * c.vol * c.vel * c.master * HEAD * (1 + 0.3 * c.fat)
  if (!smp && o.note !== undefined) out.note = o.note + c.tune
  if (smp && c.tune) out.speed = (o.speed ?? 1) * 2 ** (c.tune / 12)
  out.pan = o.pan ?? c.pan
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k]
  return out
}
const pe = (semis, dec) => ({ penv: semis, pattack: 0.0008, pdecay: dec, psustain: 0, panchor: 0 })

// small, characterful set: 2 kicks, 2 snares, 1 ghost, 2 hats + open/ride/crash,
// 3 perc. Gabber swaps the kick and snare.
const V = {
  dk1: (c) => [mk(c, { s: 'bd', bank: D9, smp: true, len: 0.28, g: 0.9, cutoff: c.lpf })],
  dk2: (c) => [mk(c, { s: 'sine', note: 35, len: 0.3, g: 0.9, cutoff: c.lpf, ...pe(18, 0.045) })],
  gk1: (c) => [mk(c, { s: 'sine', note: 33, len: 0.24, g: 0.55, shape: 0.45, cutoff: c.lpf, ...pe(40, 0.05) }), mk(c, { s: 'white', len: 0.008, g: 0.18, hcutoff: 3000, note: 0, pan: 0.5, clean: true })],
  gk2: (c) => [mk(c, { s: 'bd', bank: D9, smp: true, len: 0.22, g: 0.5, shape: 0.45, speed: 1.1, cutoff: c.lpf })],
  ds1: (c) => [mk(c, { s: 'sd', bank: D9, smp: true, len: 0.2, g: 0.85 })],
  ds2: (c) => [mk(c, { s: 'sine', note: 52, len: 0.12, g: 0.4, ...pe(12, 0.04) }), mk(c, { s: 'white', len: 0.15, g: 0.4, bandf: 2600, bandq: 1.2, note: 0 })],
  gs1: (c) => [mk(c, { s: 'cp', bank: D9, smp: true, len: 0.16, g: 0.55, shape: 0.4 }), mk(c, { s: 'sd', bank: D9, smp: true, len: 0.08, g: 0.25, shape: 0.4 })],
  gh: (c) => [mk(c, { s: 'rim', bank: D8, smp: true, len: 0.05, g: 0.35 })],
  hh1: (c) => [mk(c, { s: 'hh', bank: D9, smp: true, len: 0.05, g: 0.5, clean: true })],
  hh2: (c) => [mk(c, { s: 'hh', bank: D8, smp: true, len: 0.045, g: 0.5, clean: true })],
  ho: (c) => [mk(c, { s: 'oh', bank: D9, smp: true, len: 0.18, g: 0.45, clean: true })],
  rd: (c) => [mk(c, { s: 'rd', bank: D9, smp: true, len: 0.12, g: 0.3, clean: true })],
  cr: (c) => [mk(c, { s: 'cr', bank: D9, smp: true, len: 0.4, g: 0.35, clean: true })],
  p1: (c) => [mk(c, { s: 'rim', bank: D8, smp: true, len: 0.06, g: 0.5, clean: true })],
  p2: (c) => [mk(c, { s: 'lt', bank: D8, smp: true, len: 0.12, g: 0.5, speed: 1.2, clean: true })],
  p3: (c) => [mk(c, { s: 'cb', bank: D8, smp: true, len: 0.08, g: 0.35, speed: 1.1, clean: true })],
}
const KICK_IDS = [['dk1', 'dk2'], ['gk1', 'gk2']]
const SNARE_IDS = [['ds1', 'ds2'], ['gs1', 'gs1']]
const HAT_IDS = [['hh1', 'hh2'], ['hh1', 'hh2']]
const PERC_IDS = [['p1', 'p2', 'p3'], ['p1', 'p3', 'p2']]

const breakEv = (c, b) => {
  const br = BREAKS[b.brk]
  const rate = 2 ** (c.tune / 12) * c.stretch
  const o = {
    s: br.s, smp: true, g: 0.85,
    len: Math.min((c.stepS * 1) / rate, c.stepS * 2.2),
    cutoff: c.lpf < 19999 ? c.lpf : undefined,
  }
  if (br.n !== undefined) o.n = br.n
  if (br.cut) {
    o.n = Math.min(31, b.slice * 2)
    o.speed = (b.rev ? -1 : 1) * rate * (c.cps * 240) / CUT_NATIVE_BPM
  } else {
    const sl = 16 * br.bars
    let begin = b.slice / sl, end = (b.slice + 1) / sl
    if (b.rev) [begin, end] = [1 - end, 1 - begin]
    o.begin = begin
    o.end = end
    o.speed = (b.rev ? -1 : 1) * (1 / br.bars) * c.cps * rate
    o.unit = 'c'
  }
  return [mk(c, o)]
}

// ------------------------------------------------ mute mode (bar-quantized)
// muteMode 1: every mute value is the slider value at the bar boundary, so a
// flip in the middle of a bar only takes effect from the next bar.
export function applyMuteMode(P, bar, sample) {
  if (!(P.muteMode >= 0.5)) return P
  const out = { ...P }
  for (const k of MUTE_KEYS) {
    const v = sample(k, bar)
    out[k] = Number.isFinite(v) ? v : P[k]
  }
  return out
}

// ---------------------------------------------------------------- planner
export function planBar(Pin, bar, v = {}, salt = 0, stepS = 240 / 172 / GRID) {
  const P = { ...DEFAULTS, ...Pin }
  const mode = P.mode >= 0.5 ? 1 : 0
  const base = mode ? GAB : STYLES[clamp(Math.round(P.style), 0, STYLES.length - 1)]
  const dens = clamp(P.dens, 0, 1)
  const fat = clamp(P.fat, 0, 1)
  const silent = !(P.vol > 0.0005)
  const gates = NAMES.map((n, k) => (P['mute_' + n] > 0.5 ? 0 : 1) * ((v[['k', 's', 'h', 'b', 'p'][k]]) ?? 1))
  const densK = NAMES.map((n) => P[n + '_d'])
  const vols = NAMES.map((n) => P[n + '_vol'])
  const bip = ((bar % 4) + 4) % 4
  const phraseEnd = ((bar % 8) + 8) % 8 === 7
  const cps = 1 / (stepS * GRID)
  const steps = []

  for (let i = 0; i < GRID; i++) {
    const hits = []
    if (!silent) {
      const acc = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.9 : 0.78
      const jit = (k) => 1 + (hash5(P.seed, salt, k, bar, i) - 0.5) * 0.2

      // ---- kick
      const kickCore = base.kick.includes(i)
      const kickExtra = dens >= TIER_EXTRA && base.extra.includes(i)
      if ((kickCore || kickExtra) && gates[0] > 0.001 && densK[0] > 0.001 && vols[0] > 0.001) {
        const id = pick(KICK_IDS[mode], [1, 0.7], hash5(P.seed + 3, salt, 0, bar, i))
        const layer = kickCore ? 0 : 3
        hits.push(makeHit(0, id, layer, acc * jit(10), P, vols[0], mode, stepS, cps, fat, salt, bar, i, null))
      }

      // ---- snare
      if (base.snare.includes(i) && gates[1] > 0.001 && densK[1] > 0.001 && vols[1] > 0.001) {
        const id = pick(SNARE_IDS[mode], [1, 0.6], hash5(P.seed + 4, salt, 1, bar, i))
        hits.push(makeHit(1, id, 0, acc * 1.05 * jit(11), P, vols[1], mode, stepS, cps, fat, salt, bar, i, null))
      }

      // ---- ghost snares / percussion
      if (dens >= TIER_GHOST && base.ghost.includes(i) && gates[1] > 0.001 && densK[1] > 0.001 && P.ghost > 0.001 && vols[1] > 0.001) {
        if (hash5(P.seed + 5, salt, 2, bar, i) < P.ghost) {
          hits.push(makeHit(1, 'gh', 2, 0.45 * jit(12), P, vols[1], mode, stepS, cps, fat, salt, bar, i, null))
        }
      }

      // ---- hats: 8ths from tier 1, 16ths from tier 3
      if (dens >= TIER_HAT_8 && gates[2] > 0.001 && densK[2] > 0.001 && vols[2] > 0.001) {
        const is16 = i % 2 === 0 || dens >= TIER_HAT_16
        if (is16) {
          const open = i % 8 === 6 && hash5(P.seed + 6, salt, 3, bar, i) < P.hat_open
          const roll = dens >= TIER_HAT_16 && hash5(P.seed + 7, salt, 4, bar, i) < P.hat_roll * (phraseEnd ? 0.5 : 0.15)
          if (open) hits.push(makeHit(2, 'ho', 1, 0.8 * jit(13), P, vols[2], mode, stepS, cps, fat, salt, bar, i, null))
          else {
            const id = pick(HAT_IDS[mode], [1, 0.5], hash5(P.seed + 8, salt, 5, bar, i))
            hits.push(makeHit(2, id, 1, (i % 2 ? 0.7 : 0.95) * jit(13), P, vols[2], mode, stepS, cps, fat, salt, bar, i, roll ? 2 : null))
          }
        }
      }
      // ride / crash from tier 4
      if (dens >= TIER_PERC && i % 4 === 0 && gates[2] > 0.001 && densK[2] > 0.001 && vols[2] > 0.001 && hash5(P.seed + 9, salt, 6, bar, i) < 0.35) {
        hits.push(makeHit(2, i === 0 && bip === 0 ? 'cr' : 'rd', 3, 0.55 * jit(14), P, vols[2], mode, stepS, cps, fat, salt, bar, i, null))
      }

      // ---- perc
      if (dens >= TIER_PERC && base.perc.includes(i) && gates[4] > 0.001 && densK[4] > 0.001 && vols[4] > 0.001) {
        const id = pick(PERC_IDS[mode], [1, 0.6, 0.4], hash5(P.seed + 10, salt, 7, bar, i))
        hits.push(makeHit(4, id, 3, 0.6 * jit(15), P, vols[4], mode, stepS, cps, fat, salt, bar, i, null))
      }

      // ---- break layer
      if (dens >= TIER_BREAK && gates[3] > 0.001 && densK[3] > 0.001 && vols[3] > 0.001) {
        const brk = planBreak(P, bar, i, salt, clamp(dens * densK[3], 0, 1.2))
        if (brk) hits.push(makeHit(3, brk.id, 0, brk.vel, P, vols[3], mode, stepS, cps, fat, salt, bar, i, brk))
      }

      // ---- fill: last quarter of every 8th bar
      if (phraseEnd && i >= 12 && P.fill > 0.001 && gates[1] > 0.001 && densK[1] > 0.001 && vols[1] > 0.001) {
        if (hash5(P.seed + 12, salt, 8, bar, i) < P.fill) {
          const id = pick(SNARE_IDS[mode], [1, 0.5], hash5(P.seed + 13, salt, 9, bar, i))
          hits.push(makeHit(1, id, 3, (0.5 + 0.1 * (i - 12)) * jit(16), P, vols[1], mode, stepS, cps, fat, salt, bar, i, null))
        }
      }
    }
    steps.push({ step: i, hits })
  }
  return { bar, mode, style: base.id, styleName: base.name, dens, steps }
}

function makeHit(kind, id, layer, vel, P, vol, mode, stepS, cps, fat, salt, bar, i, brk) {
  const rr = (k) => hash5(P.seed + k, salt, kind * 31 + layer, bar, i)
  const ratBase = kind === 2 ? P.hat_roll * 0.6 : 0
  const rat = ratBase > 0 && rr(1) < ratBase * 0.5
  const n = rat ? 2 + Math.floor(rr(2) * 3) : 1
  const slot = i % 2 === 1 ? Math.round(P.swing * 2) : 0
  const dur = stepS / (rat ? n : slot > 0 ? 4 : 1)
  const c = {
    vol,
    tune: kind === 0 ? P.kick_tune : kind === 3 ? P.pitch : 0,
    dec: P.tail * (1 + 0.5 * fat) * (mode ? 0.6 : 1) * (kind === 0 ? P.kick_dec : 1),
    vel: clamp(vel, 0.05, 1.3),
    master: P.vol,
    dur,
    maxLen: rat ? dur * 1.2 : Infinity,
    pan: clamp(0.5 + (rr(10) - 0.5) * P.width * (kind === 2 ? 0.5 : kind === 0 ? 0 : 1.4), 0, 1),
    r1: rr(20), r2: rr(30),
    fat, drive: P.drive, mode,
    lpf: kind === 0 ? P.kick_lpf : kind === 3 ? P.break_lpf : 20000,
    stepS, cps, stretch: 1,
  }
  const events = []
  for (let s = 0; s < n; s++) {
    let layers
    if (kind === 3) layers = breakEv(c, brk)
    else layers = V[id](c)
    if (fat > 0.02) {
      if (kind === 0) layers = layers.concat([mk(c, { s: 'sine', note: 29, len: mode ? 0.22 : 0.36, g: 0.4 * fat, cutoff: 200, pan: 0.5, clean: true })])
      if (kind === 1) layers = layers.concat([mk(c, { s: 'white', len: 0.14, g: 0.22 * fat, bandf: 3600, bandq: 1.5, note: 0, clean: true })])
    }
    const room = clamp(P.room * (kind === 1 ? 0.9 : kind === 3 ? 0.2 : kind === 0 ? 0 : 0.5), 0, 0.8)
    if (room > 0.001) layers = layers.map((o) => ({ ...o, room }))
    events.push(layers)
  }
  return { kind, layer, id, vel, ratchet: rat ? n : 1, slot, events, slice: brk ? brk.slice : undefined, rev: brk ? brk.rev : undefined, brkId: brk ? brk.id : undefined }
}

// ---------------------------------------------------------------- helper
export function makeDnbDrummer({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  // value of a slider pattern at the very start of `t` (a cycle = a bar)
  const sampleAt = (pat, t, def) => {
    try {
      // 1e-6 hits a ~1 ms slow path in the cycle splitter; 1e-4 is ~80x faster.
      const hs = pat.queryArc(t, t + 1e-4)
      const x = Number(hs?.[0]?.value)
      return Number.isFinite(x) ? x : def
    } catch (e) { return def }
  }

  const slotPattern = (info, P, v, salt, stepS) => {
    const { hits } = planBar(P, info.bar, v, salt, stepS).steps[info.i]
    const parts = []
    for (const hit of hits) {
      const hs = hit.events.map((evs) => stack(...evs.map((o) => pure(o))))
      let inner
      if (hit.ratchet > 1) inner = fastcat(...hs)
      else if (hit.slot > 0) inner = fastcat(...[0, 1, 2, 3].map((k) => (k === hit.slot ? hs[0] : silence)))
      else inner = hs[0]
      parts.push(inner)
    }
    return parts.length ? stack(...parts) : silence
  }

  const dnbDrummer = (opts = {}) => {
    const o = { ...opts }
    if (o.vol === undefined && o.master !== undefined) o.vol = o.master
    if (typeof o.mode === 'string') o.mode = /gabber|core|hard/i.test(o.mode) ? 1 : 0
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 172)
    const stepS = 240 / bpm / GRID
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const v = { k: 1, s: 1, h: 1, b: 1, p: 1 }
    const salt = Number(o.salt) || 0
    const sample = (k, bar) => sampleAt(keys[k], bar, DEFAULTS[k])
    const GRIDT = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return GRIDT.fmap((info) => (P) => slotPattern(info, applyMuteMode(P, info.bar, sample), v, salt, stepS)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', 2))
      .label(String(o.label || 'dnb.drums'))
  }
  dnbDrummer.defaults = DEFAULTS
  dnbDrummer.params = DNB_DRUMMER_PARAMS
  return dnbDrummer
}
