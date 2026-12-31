// DUBSTEP MACHINE for the STRUDEX panel.
//
// One complex instrument that plays drums AND bass from the same seeded plan,
// because in dubstep they are one rhythmic organism: the bass sits in the holes
// of the kick and snare, stops before the snare, and is pumped by a sidechain
// from the kick.
//
//   $: dubstep({
//     label: 'dub.machine',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     style: slider(0, 0, 5, 1),       // half-time / brostep / riddim / tearout / uk / trap
//     dens: slider(0.5, 0, 1, 0.005),  // drum layers: core -> ghosts -> hats -> extras
//     cplx: slider(0.4, 0, 1, 0.005),  // bass rhythm: long notes -> gallops -> stutters
//     bass: slider(0, 0, 8, 1),        // wobble / FM wobble / growl / yoi / reese / riddim / ...
//     duck: slider(0.7, 0, 1, 0.01),   // sidechain depth
//     // ...see DUBSTEP_PARAMS
//   })
//
// Plan: planBar(P, bar) lists, for every 16th step of the bar, the drum hits and
// the bass notes (sub + up to two mid voices). The sound pattern is built from
// that plan only, so a future TONE visualizer can draw exactly what is played.
//
// Bass voices (mid layer, always with a sine sub underneath):
//   LFO voices   - one long note, the movement is a tempo-synced filter LFO
//                  (lpsync / lpdepth / lpshape): Wobble, Reese, Riddim, Tearout.
//   Per-period   - every wobble period is its own event with its own FM / pitch /
//                  filter envelope and vowel: FM Wobble, Growl, Yoi, Screech.
//
// Ducking: kick (and optionally snare) events carry duckorbit / duckattack /
// duckdepth, the sub and the mid bass live on the ducked orbit.
//
// All randomness is a seeded hash: the same sliders replay the same track.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'

const GRID = 16
const HEAD = 0.55 // drum headroom; the final peak is checked with `npm run render`
const HEAD_BASS = 0.8
const D9 = 'RolandTR909'
const D8 = 'RolandTR808'

// ------------------------------------------------------------------ scales
export const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const SCALES = [
  { id: 'minor', name: 'Minor', iv: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'phrygian', name: 'Phrygian', iv: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'harmonic', name: 'Harm. minor', iv: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'dorian', name: 'Dorian', iv: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'pent', name: 'Minor pent.', iv: [0, 3, 5, 7, 10] },
]
const degToSemi = (sc, d) => {
  const n = sc.iv.length
  const o = Math.floor(d / n)
  return sc.iv[((d % n) + n) % n] + 12 * o
}

// ------------------------------------------------------------------ rates
// Wobble rates as LFO cycles per bar (the cycle is one 4/4 bar).
export const RATES = [
  { id: '1/2', cyc: 2 }, { id: '1/4', cyc: 4 }, { id: '1/4T', cyc: 6 }, { id: '1/8', cyc: 8 },
  { id: '1/8T', cyc: 12 }, { id: '1/16', cyc: 16 }, { id: '1/16T', cyc: 24 }, { id: '1/32', cyc: 32 },
]
const periodSteps = (code) => GRID / RATES[clamp(code, 0, RATES.length - 1)].cyc

// ------------------------------------------------------------------ styles
// kick / snare: core steps. kx / sx: [step, priority] extras, lower priority =
// appears earlier as `dens` rises. hat: hat pattern family. perc: [step, prio].
export const STYLES = [
  { id: 'halftime', name: 'Half-time', kick: [0], kx: [[10, 0.35], [7, 0.6], [14, 0.8]], snare: [8], sx: [[15, 0.7]], hat: 'eighth', perc: [[6, 0.5], [11, 0.7]], pref: ['two', 'dotted', 'rise', 'pump'] },
  { id: 'brostep', name: 'Brostep', kick: [0], kx: [[6, 0.3], [10, 0.35], [11, 0.65], [3, 0.8]], snare: [8], sx: [[14, 0.5]], hat: 'eighth', perc: [[4, 0.6], [12, 0.6]], pref: ['gap', 'syncop', 'gallop', 'octave'] },
  { id: 'riddim', name: 'Riddim', kick: [0], kx: [[3, 0.6], [10, 0.5]], snare: [8], sx: [], hat: 'sparse', perc: [[6, 0.6], [14, 0.7]], pref: ['stabs', 'gallop', 'syncop', 'triplet'] },
  { id: 'tearout', name: 'Tearout', kick: [0], kx: [[3, 0.25], [6, 0.3], [10, 0.3], [14, 0.5]], snare: [8], sx: [[4, 0.8], [12, 0.8]], hat: 'sixteenth', perc: [[2, 0.4], [6, 0.5], [10, 0.5]], pref: ['stutter', 'tear', 'gallop', 'break'] },
  { id: 'uk', name: 'UK dub', kick: [0, 10], kx: [[3, 0.7], [14, 0.8]], snare: [8], sx: [[13, 0.7]], hat: 'shuffle', perc: [[6, 0.4], [11, 0.5], [15, 0.7]], pref: ['walk', 'fifth', 'dotted', 'two'] },
  { id: 'trap', name: 'Trap-step', kick: [0], kx: [[5, 0.3], [7, 0.45], [10, 0.4], [13, 0.7]], snare: [8], sx: [[15, 0.8]], hat: 'trap', perc: [[4, 0.7], [12, 0.7]], pref: ['triplet', 'stabs', 'octave', 'syncop'] },
]

// ------------------------------------------------------------------ bass rhythm cells
// n: [startStep, lenSteps, scaleDegree, rateCode]. The bass rhythm is the
// musical content; `cplx` unlocks higher tiers.
export const CELLS = [
  { id: 'whole', tier: 0, n: [[0, 16, 0, 1]] },
  { id: 'two', tier: 0, n: [[0, 8, 0, 3], [8, 8, 0, 1]] },
  { id: 'fifth', tier: 0, n: [[0, 8, 0, 3], [8, 8, 4, 3]] },
  { id: 'pump', tier: 0, n: [[0, 4, 0, 3], [4, 4, 0, 3], [8, 8, 0, 1]] },
  { id: 'dotted', tier: 1, n: [[0, 6, 0, 3], [6, 6, 0, 3], [12, 4, 2, 1]] },
  { id: 'gap', tier: 1, n: [[0, 4, 0, 3], [6, 2, 0, 5], [10, 6, 0, 3]] },
  { id: 'rise', tier: 1, n: [[0, 8, 0, 3], [8, 4, 0, 5], [12, 4, 0, 7]] },
  { id: 'walk', tier: 1, n: [[0, 4, 0, 3], [4, 4, 1, 3], [8, 4, 0, 3], [12, 4, 3, 3]] },
  { id: 'gallop', tier: 2, n: [[0, 2, 0, 5], [2, 2, 0, 5], [4, 4, 0, 3], [8, 2, 0, 5], [10, 2, 0, 5], [12, 4, 5, 3]] },
  { id: 'triplet', tier: 2, n: [[0, 6, 0, 4], [6, 6, 0, 4], [12, 4, 0, 6]] },
  { id: 'stabs', tier: 2, n: [[0, 2, 0, 5], [3, 1, 0, 5], [5, 2, 0, 5], [8, 2, 0, 5], [11, 1, 0, 5], [13, 3, 0, 3]] },
  { id: 'syncop', tier: 2, n: [[0, 3, 0, 3], [3, 3, 0, 3], [6, 2, 0, 5], [10, 2, 0, 5], [13, 3, 2, 3]] },
  { id: 'stutter', tier: 3, n: [[0, 1, 0, 5], [1, 1, 0, 5], [2, 2, 0, 5], [4, 1, 0, 5], [5, 1, 0, 5], [6, 2, 0, 5], [8, 4, 0, 3], [12, 1, 0, 5], [13, 1, 0, 5], [14, 2, 0, 5]] },
  { id: 'octave', tier: 3, n: [[0, 3, 0, 3], [3, 3, 7, 3], [6, 2, 0, 5], [8, 4, 0, 3], [12, 2, 7, 5], [14, 2, 5, 5]] },
  { id: 'tear', tier: 3, n: [[0, 2, 0, 5], [2, 2, 1, 5], [4, 2, 0, 5], [6, 2, 3, 5], [8, 8, 0, 7]] },
  { id: 'break', tier: 3, n: [[0, 5, 0, 3], [5, 3, 0, 5], [8, 3, 5, 3], [11, 2, 4, 5], [13, 3, 0, 7]] },
]
const CELL_BY_ID = Object.fromEntries(CELLS.map((c) => [c.id, c]))

// ------------------------------------------------------------------ bass voices
// kind 'lfo': one event per note. kind 'per': one event per wobble period.
export const BASS_TYPES = [
  { id: 'wobble', name: 'Wobble', kind: 'lfo' },
  { id: 'fmwob', name: 'FM Wobble', kind: 'per' },
  { id: 'growl', name: 'Growl', kind: 'per' },
  { id: 'yoi', name: 'Yoi / Talk', kind: 'per' },
  { id: 'reese', name: 'Reese', kind: 'lfo' },
  { id: 'riddim', name: 'Riddim', kind: 'lfo' },
  { id: 'screech', name: 'Screech', kind: 'per' },
  { id: 'tear', name: 'Tearout', kind: 'lfo' },
  { id: 'sub', name: 'Sub only', kind: 'none' },
]
const VOWELS = ['a', 'o', 'e', 'u', 'a', 'i', 'o', 'e']

export const DUBSTEP_PARAMS = labelParams([
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  // brain
  { key: 'style', def: 0, min: 0, max: STYLES.length - 1, step: 1, options: STYLES.map((s) => s.name) },
  { key: 'dens', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'cplx', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'fill', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'gap', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'key', def: 6, min: 0, max: 11, step: 1, options: KEYS },
  { key: 'scale', def: 1, min: 0, max: SCALES.length - 1, step: 1, options: SCALES.map((s) => s.name) },
  { key: 'oct', def: 1, min: 0, max: 2, step: 1, options: ['Low', 'Normal', 'High'] },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  // bass
  { key: 'bass', def: 0, min: 0, max: BASS_TYPES.length - 1, step: 1, options: BASS_TYPES.map((b) => b.name) },
  { key: 'bass_b', def: 2, min: 0, max: BASS_TYPES.length - 1, step: 1, options: BASS_TYPES.map((b) => b.name) },
  { key: 'alt', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'mix_b', def: 0, min: 0, max: 1.5, step: 0.01 },
  { key: 'rate', def: 0, min: 0, max: RATES.length, step: 1, options: ['Auto', ...RATES.map((r) => r.id)] },
  { key: 'shape', def: 1, min: 0, max: 4, step: 1, options: ['Tri', 'Sine', 'Ramp', 'Saw', 'Square'] },
  { key: 'bass_vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  { key: 'sub_vol', def: 0.9, min: 0, max: 1.5, step: 0.01 },
  { key: 'sub_cut', def: 140, min: 50, max: 400, step: 5 },
  { key: 'cut', def: 520, min: 50, max: 6000, step: 5 },
  { key: 'res', def: 6, min: 0, max: 18, step: 0.1 },
  { key: 'depth', def: 1.6, min: 0, max: 4, step: 0.01 },
  { key: 'fm', def: 3, min: 0, max: 12, step: 0.1 },
  { key: 'drive', def: 0.35, min: 0, max: 1.5, step: 0.005 },
  { key: 'width', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'vowel', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'dive', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'bass_hpf', def: 70, min: 50, max: 400, step: 5 },
  // ducking
  { key: 'duck', def: 0.7, min: 0, max: 1, step: 0.01 },
  { key: 'duck_rel', def: 0.2, min: 0.04, max: 0.6, step: 0.005 },
  { key: 'duck_on', def: 0.004, min: 0, max: 0.03, step: 0.001 },
  { key: 'duck_snare', def: 0.3, min: 0, max: 1, step: 0.01 },
  // drums
  { key: 'kick_d', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'snare_d', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'hat_d', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'perc_d', def: 0.5, min: 0, max: 1.5, step: 0.01 },
  { key: 'kick_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
  { key: 'snare_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
  { key: 'hat_vol', def: 0.7, min: 0, max: 1.6, step: 0.01 },
  { key: 'perc_vol', def: 0.7, min: 0, max: 1.6, step: 0.01 },
  { key: 'kick_kit', def: 0, min: 0, max: 2, step: 1, options: ['Deep', 'Layered 909', 'Punch'] },
  { key: 'snare_kit', def: 0, min: 0, max: 2, step: 1, options: ['Dub snare', 'Clap + snare', 'Crack'] },
  { key: 'kick_tune', def: 0, min: 0, max: 12, step: 0.1 },
  { key: 'kick_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  { key: 'snare_tune', def: 0, min: 0, max: 12, step: 0.1 },
  { key: 'snare_rev', def: 0.2, min: 0, max: 1, step: 0.01 },
  { key: 'kick_lpf', def: 2500, min: 50, max: 8000, step: 10 },
  { key: 'drum_drive', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'tail', def: 1, min: 0.3, max: 3, step: 0.01 },
  // mutes
  { key: 'mute_kick', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_snare', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_hat', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_perc', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_bass', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_sub', def: 0, min: 0, max: 1, step: 1 },
  { key: 'muteMode', def: 0, min: 0, max: 1, step: 1, options: ['Now', 'Next bar'] },
])
export const DEFAULTS = Object.fromEntries(DUBSTEP_PARAMS.map((p) => [p.key, p.def]))

const MUTE_KEYS = ['mute_kick', 'mute_snare', 'mute_hat', 'mute_perc', 'mute_bass', 'mute_sub']

// muteMode 1: mutes are read at the bar boundary, so a flip in the middle of a
// bar takes effect from the next bar.
export function applyMuteMode(P, bar, sample) {
  if (!(P.muteMode >= 0.5)) return P
  const out = { ...P }
  for (const k of MUTE_KEYS) {
    const v = sample(k, bar)
    out[k] = Number.isFinite(v) ? v : P[k]
  }
  return out
}

// ------------------------------------------------------------------ helpers
const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))]
const pickW = (items, weights, r) => {
  let tot = 0
  for (const w of weights) tot += w
  let a = r * tot
  for (let k = 0; k < items.length; k++) { a -= weights[k]; if (a <= 0) return items[k] }
  return items[items.length - 1]
}
const rnd = (P, salt, tag, bar, i) => hash5(P.seed + tag * 13, salt, tag, bar, i)

// ------------------------------------------------------------------ bass rhythm plan
function chooseCell(P, st, bar, salt) {
  const maxTier = clamp(Math.round(P.cplx * 3), 0, 3)
  const pool = CELLS.filter((c) => c.tier <= maxTier)
  const weights = pool.map((c) => (st.pref.includes(c.id) ? 2.2 : 1) * (c.tier === maxTier ? 1.3 : 1))
  const ph = Math.floor(bar / 8)
  const q = ((bar % 8) + 8) % 8
  const A = pickW(pool, weights, rnd(P, salt, 1, ph, 0))
  const B = pickW(pool, weights, rnd(P, salt, 2, ph, 1))
  const C = pickW(pool, weights, rnd(P, salt, 3, ph, 2))
  // A A B A | A A C F
  const plan = [A, A, B, A, A, A, C, null]
  let cell = plan[q]
  if (q === 7) {
    const fills = CELLS.filter((c) => c.tier >= Math.min(2, maxTier + 1) && ['rise', 'break', 'stutter', 'tear', 'gallop'].includes(c.id))
    cell = pick(fills.length ? fills : pool, rnd(P, salt, 4, ph, 3))
    if (P.fill < 0.05) cell = A
  } else if (rnd(P, salt, 5, bar, 0) < P.chaos * 0.6) {
    cell = pickW(pool, weights, rnd(P, salt, 6, bar, 1))
  }
  return cell
}

// Harmony: the bass can move to another root degree every two bars.
function rootDegree(P, bar, salt) {
  const half = Math.floor(bar / 2)
  if (rnd(P, salt, 7, half, 0) >= P.chaos * 0.55) return 0
  return pick([5, 3, 6, 4], rnd(P, salt, 8, half, 1))
}

function bassTypeFor(P, bar, salt) {
  const a = clamp(Math.round(P.bass), 0, BASS_TYPES.length - 1)
  const b = clamp(Math.round(P.bass_b), 0, BASS_TYPES.length - 1)
  const pair = Math.floor(bar / 2)
  return P.alt > 0.001 && rnd(P, salt, 9, pair, 0) < P.alt ? b : a
}

// ------------------------------------------------------------------ drum plan
function drumSteps(P, st, bar, salt) {
  const dens = clamp(P.dens, 0, 1)
  const q = ((bar % 8) + 8) % 8
  const lastBar = q === 7
  const double = q >= 4 && rnd(P, salt, 10, Math.floor(bar / 8), 0) < P.chaos * 0.5 // 2-step switch-up
  const kick = new Map() // step -> vel
  const snare = new Map()
  for (const s of st.kick) kick.set(s, 1)
  for (const [s, pr] of st.kx) {
    const thr = (pr - 0.2) / 0.8 // 0..1
    if (dens >= thr * 0.9 + 0.1 && rnd(P, salt, 11, bar, s) < 0.35 + dens * 0.65) kick.set(s, 0.8)
  }
  for (const s of st.snare) snare.set(s, 1)
  if (double) { snare.delete(8); snare.set(4, 1); snare.set(12, 1) }
  const ghost = new Map()
  for (const [s, pr] of st.sx) {
    if (dens >= pr * 0.8 && rnd(P, salt, 12, bar, s) < 0.6) ghost.set(s, 0.4)
  }
  // fill on the last bar of a phrase: one of four types, none of them a snare roll
  let fill = null
  if (lastBar && P.fill > 0.001 && rnd(P, salt, 13, Math.floor(bar / 8), 0) < clamp(P.fill * 1.4, 0, 1)) {
    fill = pick(['tom', 'burst', 'stop', 'double'], rnd(P, salt, 14, Math.floor(bar / 8), 1))
  }
  if (fill === 'stop') { for (const s of [12, 13, 14, 15]) { kick.delete(s); snare.delete(s); ghost.delete(s) } }
  if (fill === 'burst') { for (const s of [12, 14, 15]) kick.set(s, 0.75) }
  if (fill === 'double') { snare.set(12, 0.8); snare.set(14, 0.7) }
  return { kick, snare, ghost, fill, double }
}

function hatSteps(P, st, bar, salt) {
  const dens = clamp(P.dens, 0, 1)
  const out = [] // [step, vel, roll]
  if (dens < 0.12) return out
  const kind = st.hat
  for (let i = 0; i < GRID; i++) {
    let vel = 0
    if (kind === 'eighth') { if (i % 2 === 0) vel = i % 4 === 0 ? 0.55 : 0.75 }
    else if (kind === 'sparse') { if (i % 4 === 2) vel = 0.7; else if (i % 8 === 0 && dens > 0.5) vel = 0.4 }
    else if (kind === 'sixteenth') { vel = i % 4 === 2 ? 0.8 : i % 2 === 0 ? 0.55 : 0.4 }
    else if (kind === 'shuffle') { if (i % 4 === 0) vel = 0.5; else if (i % 4 === 3 || i % 4 === 2) vel = 0.35 + (i % 4 === 2 ? 0.3 : 0) }
    else if (kind === 'trap') { vel = i % 2 === 0 ? 0.7 : dens > 0.55 ? 0.35 : 0 }
    if (vel <= 0) continue
    if (i % 2 === 1 && dens < 0.45) continue // 16th hats only from the upper tiers
    if (rnd(P, salt, 15, bar, i) > 0.55 + dens * 0.5) continue
    const roll = kind === 'trap' && dens > 0.4 && i >= 12 && rnd(P, salt, 16, bar, i) < 0.5 + P.chaos * 0.4 ? 3 : 0
    out.push([i, vel, roll])
  }
  return out
}

// ------------------------------------------------------------------ event builders
// c: { vol, vel, master, dur (slot seconds), pan, P }
const mkDrum = (c, o) => {
  const len = Math.min(o.len * c.dec, 2)
  const out = { ...o }
  delete out.len; delete out.g; delete out.smp; delete out.clean
  if (!o.smp) { out.attack = o.attack ?? 0.0008; out.decay = len; out.sustain = 0 }
  out.release = Math.min(0.03, len * 0.3)
  out.clip = Math.max(1, (len + out.release + 0.005) / c.dur)
  const sh = o.clean ? 0 : clamp((o.shape ?? 0) + c.drive * 0.4, 0, 0.8)
  if (sh > 0.01) { out.shape = sh; out.postgain = 1 / (1 + sh * 0.8) } else delete out.shape
  out.gain = o.g * c.vol * c.vel * c.master * HEAD
  if (!o.smp && o.note !== undefined) out.note = o.note + c.tune
  if (o.smp && c.tune) out.speed = (o.speed ?? 1) * 2 ** (c.tune / 12)
  out.pan = o.pan ?? c.pan
  out.orbit = c.orbit
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k]
  return out
}
const pe = (semis, dec) => ({ penv: semis, pattack: 0.0008, pdecay: dec, psustain: 0, panchor: 0 })

const KICKS = [
  // 0 Deep: sine thump with a fast pitch drop + a tiny click
  (c) => [
    mkDrum(c, { s: 'sine', note: 31, len: 0.42, g: 1.0, cutoff: c.lpf, clean: true, ...pe(30, 0.05) }),
    mkDrum(c, { s: 'white', len: 0.006, g: 0.12, hcutoff: 2500, note: 0, pan: 0.5, clean: true }),
  ],
  // 1 Layered 909: sample on top of a sine body
  (c) => [
    mkDrum(c, { s: 'bd', bank: D9, smp: true, len: 0.3, g: 0.8, cutoff: c.lpf }),
    mkDrum(c, { s: 'sine', note: 33, len: 0.36, g: 0.7, cutoff: 200, clean: true, ...pe(14, 0.04) }),
  ],
  // 2 Punch: driven sine + 808 bd for body
  (c) => [
    mkDrum(c, { s: 'sine', note: 38, len: 0.3, g: 0.8, shape: 0.35, cutoff: c.lpf, ...pe(26, 0.03) }),
    mkDrum(c, { s: 'bd', bank: D8, smp: true, len: 0.35, g: 0.5, cutoff: 600 }),
  ],
]
const SNARES = [
  // 0 Dub snare: 909 + body + noise tail
  (c) => [
    mkDrum(c, { s: 'sd', bank: D9, smp: true, len: 0.26, g: 0.8 }),
    mkDrum(c, { s: 'sine', note: 52, len: 0.12, g: 0.4, ...pe(12, 0.04) }),
    mkDrum(c, { s: 'white', len: 0.2, g: 0.32, bandf: 2400, bandq: 1.2, note: 0, clean: true }),
  ],
  // 1 Clap + snare
  (c) => [
    mkDrum(c, { s: 'cp', bank: D9, smp: true, len: 0.22, g: 0.75, shape: 0.2 }),
    mkDrum(c, { s: 'sd', bank: D8, smp: true, len: 0.2, g: 0.6, speed: 0.9 }),
  ],
  // 2 Crack: rim + short noise + sd
  (c) => [
    mkDrum(c, { s: 'rim', bank: D9, smp: true, len: 0.1, g: 0.7 }),
    mkDrum(c, { s: 'sd', bank: D9, smp: true, len: 0.18, g: 0.6, speed: 1.1, shape: 0.25 }),
    mkDrum(c, { s: 'white', len: 0.08, g: 0.3, hcutoff: 3800, note: 0, clean: true }),
  ],
]
const SMALL = {
  gs: (c) => [mkDrum(c, { s: 'rim', bank: D8, smp: true, len: 0.06, g: 0.55, clean: true })],
  hh1: (c) => [mkDrum(c, { s: 'hh', bank: D9, smp: true, len: 0.05, g: 0.5, clean: true })],
  hh2: (c) => [mkDrum(c, { s: 'hh', bank: D8, smp: true, len: 0.045, g: 0.5, clean: true })],
  oh: (c) => [mkDrum(c, { s: 'oh', bank: D9, smp: true, len: 0.2, g: 0.42, clean: true })],
  p1: (c) => [mkDrum(c, { s: 'rim', bank: D8, smp: true, len: 0.06, g: 0.5, clean: true })],
  p2: (c) => [mkDrum(c, { s: 'lt', bank: D8, smp: true, len: 0.14, g: 0.55, speed: 1.15, clean: true })],
  p3: (c) => [mkDrum(c, { s: 'mt', bank: D8, smp: true, len: 0.12, g: 0.5, speed: 1.2, clean: true })],
  tom: (c) => [mkDrum(c, { s: 'lt', bank: D8, smp: true, len: 0.2, g: 0.6, speed: 0.9, clean: true })],
}

// ---- bass event builders
// c: { n (midi of this note), len (steps), stepS, vel, P, cyc (lfo cycles/bar), seg, dur (s) }
const BASSOUT = (c, o, gain) => {
  const P = c.P
  const out = { ...o }
  out.orbit = c.orbit
  out.hcutoff = out.hcutoff ?? P.bass_hpf
  out.attack = out.attack ?? 0.004
  out.decay = out.decay ?? 0.06
  out.sustain = out.sustain ?? 1
  out.release = out.release ?? 0.04
  out.clip = c.clip
  out.gain = gain
  return out
}
const foldDrive = (P, k = 1) => {
  const d = clamp(P.drive * 1.6 * k, 0, 3.2)
  return d > 0.02 ? { distort: d, distorttype: 'fold', distortvol: clamp(0.62 / (1 + d * 0.9), 0.12, 0.7) } : {}
}
const lfoBase = (c, cycMul = 1) => ({
  lpsync: Math.max(0.25, c.cyc * cycMul),
  lpdepth: c.P.depth,
  lpshape: Math.round(c.P.shape),
})

const VOICES = {
  // classic wobble: unison saw into a resonant lowpass with a synced LFO
  wobble: (c) => [BASSOUT(c, {
    s: 'supersaw', unison: 3, detune: 0.08 + c.P.width * 0.5, spread: 0.4, note: c.n + 12,
    cutoff: c.P.cut, resonance: c.P.res, ...lfoBase(c), ...foldDrive(c.P),
  }, 0.95 * c.g)],
  // FM wobble: sine carrier, every period re-fires its own FM sweep
  fmwob: (c) => {
    const a = Math.max(0.004, c.dur * 0.3), d = Math.max(0.01, c.dur * 0.6)
    return [BASSOUT(c, {
      s: 'sine', note: c.n + 12, fm: c.P.fm, fmh: 1, fmattack: a, fmdecay: d, fmsustain: 0.05,
      cutoff: c.P.cut * 3, resonance: Math.min(c.P.res, 8), ...foldDrive(c.P, 0.8),
    }, 1.0 * c.g)]
  },
  // growl: saw + FM + a vowel filter that steps through a, o, e, u ... per period
  growl: (c) => {
    const a = Math.max(0.004, c.dur * 0.3), d = Math.max(0.01, c.dur * 0.6)
    const useVowel = c.r < c.P.vowel
    return [BASSOUT(c, {
      s: 'sawtooth', note: c.n + 12, fm: c.P.fm * 0.7, fmh: 2, fmattack: a, fmdecay: d, fmsustain: 0.1,
      ...(useVowel ? { vowel: VOWELS[c.seg % VOWELS.length] } : { cutoff: c.P.cut * 2.5, resonance: Math.min(c.P.res, 10) }),
      ...foldDrive(c.P, 1.1),
    }, (useVowel ? 0.8 : 1.0) * c.g)]
  },
  // yoi: saw with a pitch dive and a closing filter on every period
  yoi: (c) => {
    const dive = 4 + c.P.dive * 14
    return [BASSOUT(c, {
      s: 'sawtooth', note: c.n + 12, penv: dive, pattack: 0.001, pdecay: Math.max(0.03, c.dur * 0.55), psustain: 0, panchor: 0,
      cutoff: Math.max(120, c.P.cut * 0.7), resonance: Math.min(c.P.res + 2, 12),
      lpenv: 3.5, lpattack: 0.002, lpdecay: Math.max(0.03, c.dur * 0.7), lpsustain: 0,
      ...(c.r < c.P.vowel * 0.7 ? { vowel: VOWELS[(c.seg + 1) % VOWELS.length] } : {}),
      fm: c.P.fm * 0.4, fmh: 1.5, ...foldDrive(c.P, 0.9),
    }, 0.85 * c.g)]
  },
  // reese: wide detuned supersaw, slow filter movement
  reese: (c) => [BASSOUT(c, {
    s: 'supersaw', unison: 5, detune: 0.12 + c.P.width * 0.9, spread: 0.8, note: c.n + 12,
    cutoff: c.P.cut, resonance: Math.min(c.P.res, 8), ...lfoBase(c, 0.125), lpdepth: c.P.depth * 0.5, ...foldDrive(c.P, 0.7),
  }, 0.8 * c.g)],
  // riddim: pulse with PWM, hard square-wave gating of the filter
  riddim: (c) => [BASSOUT(c, {
    s: 'pulse', pw: 0.5, pwrate: 2, pwsweep: 0.25 + c.P.width * 0.3, note: c.n + 12,
    cutoff: c.P.cut * 0.8, resonance: c.P.res, ...lfoBase(c), lpshape: 4, ...foldDrive(c.P, 1.2),
  }, 0.9 * c.g)],
  // screech: bright FM saw, an octave and more up
  screech: (c) => {
    const a = Math.max(0.004, c.dur * 0.2), d = Math.max(0.01, c.dur * 0.7)
    return [BASSOUT(c, {
      s: 'sawtooth', note: c.n + 24, fm: c.P.fm * 1.2, fmh: 1.5, fmattack: a, fmdecay: d, fmsustain: 0.2,
      penv: 2 + c.P.dive * 5, pattack: 0.001, pdecay: 0.06, psustain: 0, panchor: 0,
      cutoff: clamp(c.P.cut * 5, 800, 9000), resonance: 3, hcutoff: Math.max(c.P.bass_hpf, 260), ...foldDrive(c.P, 1.0),
    }, 0.6 * c.g)]
  },
  // tearout: saw + square, fast filter LFO, folded hard
  tear: (c) => [
    BASSOUT(c, { s: 'sawtooth', note: c.n + 12, cutoff: c.P.cut * 1.2, resonance: c.P.res, ...lfoBase(c, 1.0), ...foldDrive(c.P, 1.5) }, 0.7 * c.g),
    BASSOUT(c, { s: 'square', note: c.n + 24, cutoff: c.P.cut * 1.6, resonance: Math.min(c.P.res, 8), ...lfoBase(c, 1.0), lpshape: 4, ...foldDrive(c.P, 1.2) }, 0.35 * c.g),
  ],
  sub: () => [],
}

const subEvent = (c) => {
  const out = {
    s: 'sine', note: c.n, orbit: c.orbit, cutoff: c.P.sub_cut, clip: c.clip,
    attack: 0.006, decay: 0.05, sustain: 1, release: 0.05,
    gain: 1.0 * c.g,
  }
  return out
}

// ------------------------------------------------------------------ planner
export function planBar(Pin, bar, v = {}, salt = 0, stepS = 240 / 140 / GRID, orbits = { drums: 1, bass: 2 }) {
  const P = { ...DEFAULTS, ...Pin }
  const st = STYLES[clamp(Math.round(P.style), 0, STYLES.length - 1)]
  const silent = !(P.vol > 0.0005)
  const gate = (name, k) => (P['mute_' + name] > 0.5 ? 0 : 1) * (v[k] ?? 1)
  const gK = gate('kick', 'k'), gS = gate('snare', 's'), gH = gate('hat', 'h'), gP = gate('perc', 'p')
  const gB = gate('bass', 'b'), gSub = gate('sub', 'u')
  const cps = 1 / (stepS * GRID)
  const steps = Array.from({ length: GRID }, (_, i) => ({ step: i, hits: [] }))
  const q = ((bar % 8) + 8) % 8
  const swing = P.swing * 0.33
  const offFor = (i) => (i % 2 === 1 ? swing : 0)

  const drum = drumSteps(P, st, bar, salt)
  const cell = chooseCell(P, st, bar, salt)
  const type = BASS_TYPES[bassTypeFor(P, bar, salt)]
  const typeB = BASS_TYPES[clamp(Math.round(P.bass_b), 0, BASS_TYPES.length - 1)]
  const sc = SCALES[clamp(Math.round(P.scale), 0, SCALES.length - 1)]
  const rootMidi = 24 + clamp(Math.round(P.key), 0, 11) + (clamp(Math.round(P.oct), 0, 2) - 1) * 12
  const rdeg = rootDegree(P, bar, salt)
  const fixedRate = Math.round(P.rate) > 0 ? Math.round(P.rate) - 1 : -1

  const base = (kind, vel, gate, tune = 0) => ({
    vol: 1, vel: clamp(vel, 0.05, 1.3), master: P.vol, dur: stepS, dec: P.tail, tune, drive: P.drum_drive,
    lpf: kind === 0 ? P.kick_lpf : 20000, pan: 0.5, orbit: orbits.drums,
  })
  const duckProps = (amount) => (P.duck > 0.001 && amount > 0.001
    ? { duckorbit: orbits.bass, duckattack: P.duck_rel, duckdepth: clamp(P.duck * amount, 0, 1), duckonset: P.duck_on }
    : {})
  const addDrum = (i, kind, id, vel, builder, extra = {}) => {
    const rr = (k) => rnd(P, salt, 20 + k, bar, i)
    const c = { ...base(kind, vel), vol: [P.kick_vol, P.snare_vol, P.hat_vol, P.perc_vol][kind], pan: clamp(0.5 + (rr(1) - 0.5) * (kind === 2 ? 0.4 : kind === 3 ? 0.7 : 0), 0, 1) }
    if (kind === 0) c.tune = P.kick_tune
    if (kind === 1) c.tune = P.snare_tune
    if (kind === 0) c.dec = P.tail * P.kick_dec
    const n = extra.ratchet || 1
    const events = []
    const dur = stepS / n
    for (let s = 0; s < n; s++) {
      let layers = builder({ ...c, dur: n > 1 ? dur : stepS })
      if (kind === 1 && P.snare_rev > 0.01) layers = layers.map((o) => ({ ...o, room: clamp(P.snare_rev * 0.8, 0, 0.8) }))
      if (kind === 0) layers = layers.map((o, k) => (k === 0 ? { ...o, ...duckProps(1) } : o))
      if (kind === 1) layers = layers.map((o, k) => (k === 0 ? { ...o, ...duckProps(P.duck_snare) } : o))
      if (n > 1) layers = layers.map((o) => ({ ...o, clip: 1 }))
      events.push(layers)
    }
    steps[i].hits.push({ kind, id, vel: c.vel, events, ratchet: n, off: offFor(i), lenSteps: 1 })
  }

  if (!silent) {
    const kv = P.kick_d * gK, sv = P.snare_d * gS, hv = P.hat_d * gH, pv = P.perc_d * gP
    // ---- kick / snare
    if (kv > 0.001 && P.kick_vol > 0.001) for (const [s, vel] of drum.kick) addDrum(s, 0, 'kick', vel * (s === 0 ? 1 : 0.85) * Math.min(1, kv), KICKS[clamp(Math.round(P.kick_kit), 0, 2)])
    if (sv > 0.001 && P.snare_vol > 0.001) {
      for (const [s, vel] of drum.snare) addDrum(s, 1, 'snare', vel * Math.min(1, sv), SNARES[clamp(Math.round(P.snare_kit), 0, 2)])
      for (const [s, vel] of drum.ghost) addDrum(s, 1, 'ghost', vel * Math.min(1, sv), SMALL.gs)
    }
    // ---- hats
    if (hv > 0.001 && P.hat_vol > 0.001) {
      for (const [i, vel, roll] of hatSteps(P, st, bar, salt)) {
        const open = i === 14 && P.dens > 0.5 && rnd(P, salt, 30, bar, i) < 0.5
        const b = open ? SMALL.oh : rnd(P, salt, 31, bar, i) < 0.65 ? SMALL.hh1 : SMALL.hh2
        addDrum(i, 2, open ? 'oh' : 'hh', vel * Math.min(1, hv), b, { ratchet: roll || 1 })
      }
    }
    // ---- perc + fill toms
    if (pv > 0.001 && P.perc_vol > 0.001) {
      for (const [s, pr] of st.perc) {
        if (P.dens >= pr * 0.8 && rnd(P, salt, 32, bar, s) < 0.55) {
          const b = pickW([SMALL.p1, SMALL.p2, SMALL.p3], [1, 0.6, 0.5], rnd(P, salt, 33, bar, s))
          addDrum(s, 3, 'perc', 0.6 * Math.min(1, pv), b)
        }
      }
      if (drum.fill === 'tom') [12, 13, 14, 15].forEach((s, k) => addDrum(s, 3, 'tom', 0.5 + 0.1 * k, SMALL.tom))
    }

    // ---- bass: notes of the chosen cell
    const kickAt = (s) => drum.kick.has(((s % GRID) + GRID) % GRID)
    const snareAt = (s) => drum.snare.has(((s % GRID) + GRID) % GRID)
    const stopFrom = drum.fill === 'stop' ? 12 : GRID
    const bassCtx = (extra) => ({ P, orbit: orbits.bass, cyc: 8, seg: 0, r: 0, dur: stepS, ...extra })
    cell.n.forEach(([s, l, deg, rateCode], ni) => {
      if (s >= stopFrom) return
      let len = Math.min(l, stopFrom - s)
      // the bass leaves a gap before the next kick / snare
      const end = s + len
      if (end < GRID && (kickAt(end) || snareAt(end)) && P.gap > 0.001) len = Math.max(0.6, len - P.gap * Math.min(1.6, len * 0.4))
      const rc = fixedRate >= 0 ? fixedRate : (q === 7 && ni >= cell.n.length - 2 ? Math.min(7, rateCode + 1) : rateCode)
      const cyc = RATES[clamp(rc, 0, RATES.length - 1)].cyc
      const n = rootMidi + degToSemi(sc, deg + rdeg)
      const vel = (s === 0 ? 1 : 0.9) * (len < 1.5 ? 0.85 : 1)
      const legato = 0.94
      const mkClip = (stepsLen, off) => Math.max(0.2, (stepsLen * legato) / (1 - off))
      const mg = P.vol * HEAD_BASS * vel
      // sub: one event per note
      if (gSub > 0.001 && P.sub_vol > 0.001) {
        const slot = Math.min(GRID - 1, Math.floor(s))
        const off = s - slot
        const c = bassCtx({ n, g: mg * P.sub_vol, clip: mkClip(len, off), cyc })
        steps[slot].hits.push({ kind: 4, id: 'sub', vel, events: [[subEvent(c)]], ratchet: 1, off, lenSteps: len, note: n })
      }
      // mid layers A and B
      const layers = [[type, 1, 'A']]
      if (P.mix_b > 0.01) layers.push([typeB, P.mix_b, 'B'])
      for (const [t, lv, tag] of layers) {
        if (gB < 0.001 || P.bass_vol < 0.001 || t.kind === 'none') continue
        const fn = VOICES[t.id]
        if (t.kind === 'lfo') {
          const slot = Math.min(GRID - 1, Math.floor(s))
          const off = s - slot
          const c = bassCtx({ n, g: mg * P.bass_vol * lv, clip: mkClip(len, off), cyc, r: rnd(P, salt, 40, bar, slot) })
          steps[slot].hits.push({ kind: tag === 'A' ? 5 : 6, id: t.id, vel, events: [fn(c)], ratchet: 1, off, lenSteps: len, note: n })
        } else {
          const per = periodSteps(rc)
          for (let k = 0, at = s; at < s + len - 1e-6; k++, at = s + k * per) {
            const segLen = Math.min(per, s + len - at)
            const slot = Math.min(GRID - 1, Math.floor(at + 1e-9))
            const off = Math.max(0, at - slot)
            const segGate = per < 1 ? 0.8 : 0.9
            const c = bassCtx({
              n, g: mg * P.bass_vol * lv * (k === 0 ? 1 : 0.92), clip: Math.max(0.2, (segLen * segGate) / (1 - off)),
              cyc, seg: k + ni, r: rnd(P, salt, 41, bar, slot * 8 + k), dur: Math.max(0.03, segLen * stepS * segGate),
            })
            steps[slot].hits.push({ kind: tag === 'A' ? 5 : 6, id: t.id, vel, events: [fn(c)], ratchet: 1, off, lenSteps: segLen, note: n })
          }
        }
      }
    })
  }
  return { bar, style: st.id, styleName: st.name, cell: cell.id, bassType: type.id, fill: drum.fill, double: drum.double, cps, steps }
}

// ------------------------------------------------------------------ helper
export function makeDubstep({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  const sampleAt = (pat, t, def) => {
    try {
      // 1e-6 hits a ~1 ms slow path in the cycle splitter; 1e-4 is ~80x faster.
      const hs = pat.queryArc(t, t + 1e-4)
      const x = Number(hs?.[0]?.value)
      return Number.isFinite(x) ? x : def
    } catch (e) { return def }
  }

  const slotPattern = (info, P, v, salt, stepS, orbits, harmonyBus) => {
    const fr = followRootScale(info.bar, P.harmonyRole, harmonyBus, SCALES, {
      root: clamp(Math.round(P.key), 0, 11),
      scale: clamp(Math.round(P.scale), 0, SCALES.length - 1),
    }, { depth: followDepth('dubstep') })
    const PP = fr.followed ? { ...P, key: fr.root, scale: fr.scale } : P
    const { hits } = planBar(PP, info.bar, v, salt, stepS, orbits).steps[info.i]
    const parts = []
    for (const hit of hits) {
      const hs = hit.events.map((evs) => stack(...evs.map((o) => pure(o))))
      let inner = hit.ratchet > 1 ? fastcat(...hs) : hs[0]
      if (hit.off > 0.001) inner = inner.compress(clamp(hit.off, 0, 0.95), 1)
      parts.push(inner)
    }
    return parts.length ? stack(...parts) : silence
  }

  const dubstep = (opts = {}) => {
    const o = { ...opts }
    if (o.vol === undefined && o.master !== undefined) o.vol = o.master
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 140)
    const stepS = 240 / bpm / GRID
    const orbits = { drums: Number(o.orbit_drums) || 1, bass: Number(o.orbit) || 2 }
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const v = { k: 1, s: 1, h: 1, p: 1, b: 1, u: 1 }
    const salt = Number(o.salt) || 0
    const sample = (k, bar) => sampleAt(keys[k], bar, DEFAULTS[k])
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const GRIDT = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    if (initialNum(o.harmonyRole, DEFAULTS.harmonyRole) === 1) {
      const stateGrid = m('1').withHap((h) => {
        const b = h.whole.begin.valueOf()
        return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
      })
      publishKeyHarmony({
        core, grid: stateGrid, acc, bus: harmonyBus, owner: String(o.label || 'dub.machine'), source: 'dubstep',
        keyAt: (P) => {
          const mode = clamp(Math.round(Number(P.scale) || 0), 0, SCALES.length - 1)
          const root = mod12(P.key)
          const sc = SCALES[mode]
          const steps = (sc.steps || sc.iv || []).slice()
          return { key: { root, mode: sc.id || sc.name }, scale: { id: sc.id || sc.name, root, steps }, chord: null }
        },
      })
    }
    return GRIDT.fmap((info) => (P) => slotPattern(info, applyMuteMode(P, info.bar, sample), v, salt, stepS, orbits, harmonyBus)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', 2))
      .label(String(o.label || 'dub.machine'))
  }
  dubstep.defaults = DEFAULTS
  dubstep.params = DUBSTEP_PARAMS
  return dubstep
}
