// JUNGLE DRUMMER for the STRUDEX panel.
//
// Not a random generator: a groove machine. The line is a 4-bar phrase built
// from pattern libraries (kick / snare / ghost / hats / open hat / ride / perc)
// plus a BREAK engine that can play a real break (amen, think, apache, ...)
// as a full loop on any tempo, or thin it to a texture. Sliders pick the
// pattern, how much of it plays (priority thinning, no dice), the fills,
// swing, mutes and the `fat` macro. Randomness is only the small `var`
// (which bars rotate in the 2nd half of an 8-bar block) and `human` (velocity).
//
//   $: jungleDrummer({
//     name: 'Jungle Drummer',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     kick_pat: slider(1, 0, 9, 1),
//     snare_pat: slider(0, 0, 8, 1),
//     brk: slider(0, 0, 9, 1),          // 0 amen, 1 think, ...
//     break_d: slider(1, 0, 1, 0.01),   // 1 = the whole break, 0.3 = skeleton
//     // ...see JUNGLE_DRUMMER_PARAMS; JUNGLE_DRUMMER_PRESETS has full slider sets
//   })
//
// Panel instrument: `jungle.drums`. planBar(P, bar) is pure and exported so a
// visualiser can draw exactly what the helper plays.
//
// Break facts (measured from the real files, not guessed):
//   amen 4 bars (~138 BPM) | think 1 bar (~114) | movement 2 (~123) |
//   eeloil 2 (~117) | neworleans 2 (~116) | squib 2 (~112) | apache 2 (~116) |
//   breaks125:0 / :1  1 bar (~128 / ~124) | amencutup = 32 onset slices
//   (~8th notes, 4 bars at ~149 BPM).
// Loops are placed with unit:'c', speed = (1/bars) * cps, exactly like
// loopAt(), so they fit any tempo (pitch follows tempo, as in jungle).

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const GRID = 32
const HEAD = 0.78 // static headroom; final peak must still be checked with `npm run render`
const D9 = 'RolandTR909'
const LN = 'LinnDrum'

// ------------------------------------------------------------ pattern libs
// 4 bars x 16 chars. Classes: x main 1 | h .7 | o .5 | g .26 ghost
// (perc: r rim, l/m/t toms). A hit plays when the lane density `eff` is >=
// its priority (x 0, h .2, o .35, g .5, perc .3, + small later-step bias).
const CLS = {
  x: [1, 0], h: [0.7, 0.2], o: [0.5, 0.35], g: [0.26, 0.5],
  r: [0.6, 0.3], l: [0.8, 0.3], m: [0.8, 0.3], t: [0.8, 0.3],
}
const compile = (lib) => lib.map((ph) => ph.map((bar) => {
  if (bar.length !== 16) throw new Error('pattern bar must be 16 chars: ' + bar)
  return [...bar].map((c, st) => (c === '.' ? null : { c, vel: CLS[c][0], prio: CLS[c][1] + st * 0.008 }))
}))
const R4 = (a) => [a, a, a, a]
const NONE = R4('................')

export const KICK_LIB = ['two-step', 'rolling', 'busy', 'neuro A', 'neuro B', 'jungle amen-kick', 'half-time', 'four-floor', 'gabber rolls', 'sparse']
export const SNARE_LIB = ['backbeat', 'backbeat+push', 'rush', 'neuro main', 'neuro alt', 'half-time', 'jump-up fills', 'syncopated', 'gabber clap']
export const GHOST_LIB = ['off', 'liquid', 'soft A', 'soft B', 'busy', 'neuro alt', 'ragga']
export const HAT_LIB = ['8ths', 'neuro 16ths', 'neuro B', 'neuro C', 'sparse', 'rolling 16ths', 'offbeat tick']
export const OH_LIB = ['off', 'offbeat A', 'offbeat B']
export const RIDE_LIB = ['off', 'wash', '8ths']
export const PERC_LIB = ['off', 'rim 3:8', 'rim 5:16', 'toms']

const KICKS = compile([
  ['x.........x.....', 'x.........x.....', 'x.........x.....', 'x........x......'],
  ['x.....x...x.....', 'x.........x...x.', 'x.....x...x.....', 'x........xx.....'],
  ['x.....x...x....x', 'x..x......x...x.', 'x.....x...x..x..', 'x....x...xx...x.'],
  ['x.........x.....', 'x.....x...x.....', 'x.........x.....', 'x......x..x.....'],
  ['x.....x...x.....', 'x.........x.....', 'x......x..x.....', 'x........x....x.'],
  ['x.x.......x.....', 'x.x.......x.....', 'x.x.......x.....', 'x.x.......x.x...'],
  ['x.....x.........', 'x.........x.....', 'x.....x.........', 'x.......x.x.....'],
  ['x...x...x...x...', 'x...x...x...x...', 'x...x...x...x...', 'x...x...x..xx.xx'],
  ['x...xhxhx...xhxh', 'xhxhx...xhxhx...', 'x...xhxhx...xhxh', 'xhxhxhxhxhxhxhxh'],
  ['x...............', 'x...............', 'x.........x.....', 'x...............'],
])
const SNARES = compile([
  ['....x.......x...', '....x.......x...', '....x.......x...', '....x.......x..x'],
  ['....x.......x...', '....x.......x..x', '....x.......x...', '....x.......x.x.'],
  ['....x.......x...', '....x..x....x...', '....x.......x..x', '....x.....x.x.x.'],
  ['....x.......x...', '....x.......x...', '....x.......x...', '....x.......x..o'],
  ['....x.......x...', '....x.......x.o.', '....x.......x...', '....x.......x..o'],
  ['........x.......', '........x.......', '........x.......', '........x.....x.'],
  ['....x.......x...', '....x.......x.xx', '....x.......x...', '....x...o.o.x.xx'],
  ['....x..x....x...', '....x.......x...', '....x..x....x.x.', '....x.......x..x'],
  ['....x.......x...', '....x.......x...', '....x.......x...', '....x...x.x.xxxx'],
])
const GHOSTS = compile([
  NONE,
  ['......g.g....g.o', '..g.......g..g.o', '.g...g...g.g..go', '......g.g....g.o'],
  ['.......g.g......', '.........g....g.', '.......g.......g', '..g....g.g...g..'],
  ['...g...g.g....g.', '.....g.g...g...g', '.g.....g.g...g..', '...g...g.g.g..gg'],
  ['..g....g.g....g.', '.g...g.g...g...g', '...g...g..g..g.g', '.g.g...g.g.g..gg'],
  ['..g.......g..g.o', '.g...g...g.g..go', '......g.g....g.o', '.g...g...g.g..go'],
  ['..g..g.g..g..g.g', '.g..g..g...g..g.', '..g..g.g..g.g..g', '.g..g..g.g..g.gg'],
])
const HATS = compile([
  ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.xxx.'],
  ['xgogxgogxgogxgog', 'xgogxgogxgogxgog', 'xgogxgogxgogxgog', 'xoxoxoxoxoxoxoxo'],
  ['xgoxxgogxgoxxgog', 'xgogxgogxgogxgog', 'xgoxxgogxgoxxgog', 'xoxoxoxoxoxoxoxo'],
  ['x.ogx.ogx.og.xog', 'xgoxxgogxgoxxgog', 'x.ogx.ogx.og.xog', 'xoxoxoxoxoxoxoxo'],
  R4('x.o.x.o.x.o.x.o.'),
  ['xgogxgogxgogxgog', 'xgogxgogxgogxgog', 'xgogxgogxgogxgog', 'xgogxgogxgo.xgog'],
  R4('..x...x...x...x.'),
])
const OHS = compile([NONE, ['..x.......x.....', '..x.......x.....', '..x.......x.....', '..x...x...x...x.'], R4('..x...x...x...x.')])
const RIDES = compile([NONE, R4('x.h.x.h.x.h.x.h.'), R4('x.x.x.x.x.x.x.x.')])
const PERCS = compile([
  NONE,
  ['r.....r.....r...', '..r.....r.....r.', 'r.....r.....r...', '....r.....r.....'],
  R4('r..r..r..r..r...'),
  ['....l.....m.....', '..t...l.....m...', '....l.....m.....', '..t...l...m.t...'],
])

// ------------------------------------------------------------ breaks
// bars/bpm are measured. `cut` = amencutup (32 onset slices, played as 8ths).
export const BREAKS = [
  { id: 'amen', s: 'amen', bars: 4, bpm: 137.9 },
  { id: 'think', s: 'think', bars: 1, bpm: 114.4 },
  { id: 'movement', s: 'movement', bars: 2, bpm: 123.1 },
  { id: 'eeloil', s: 'eeloil', bars: 2, bpm: 116.8 },
  { id: 'neworleans', s: 'neworleans', bars: 2, bpm: 116.4 },
  { id: 'squib', s: 'squib', bars: 2, bpm: 111.5 },
  { id: 'apache', s: 'apache', bars: 2, bpm: 115.5 },
  { id: 'breaks125_0', s: 'breaks125', n: 0, bars: 1, bpm: 128.3 },
  { id: 'breaks125_1', s: 'breaks125', n: 1, bars: 1, bpm: 123.8 },
  { id: 'amencutup', s: 'amencutup', cut: true, bars: 4, bpm: 149 },
]
// Per-bar edits: source 16th for each step (-1 = rest). Applied on "variation
// bars" (see brk_var), never random.
const ID16 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
export const EDITS = [
  { id: 'orig', map: ID16 },
  { id: 'roll', map: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 12, 13] },
  { id: 'stutter', map: [0, 1, 2, 3, 4, 5, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'half', map: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7] },
  { id: 'skip', map: [0, -1, 2, 3, 4, -1, 6, 7, 8, -1, 10, 3, 12, 13, 14, 15] },
  { id: 'push', map: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 6, 7, 12, 13, 14, 15] },
  { id: 'reverse', map: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], rev: true },
  { id: 'snare2', map: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 4, 5, 14, 15] },
]
// thinning order: which of the 16 steps of the break survive first
const BRK_ORDER = [0, 4, 12, 8, 10, 2, 6, 14, 11, 13, 9, 5, 7, 15, 1, 3]
const BRK_RANK = (() => { const r = new Array(16); BRK_ORDER.forEach((st, k) => { r[st] = k }); return r })()

// ------------------------------------------------------------ params
export const JUNGLE_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'mode', def: 0, min: 0, max: 1, step: 1 }, // 0 jungle kit, 1 gabber/breakcore kit
  { key: 'dens', def: 0.285, min: 0, max: 1, step: 0.005 }, // 0.5 = lanes at their own density
  { key: 'kick_d', def: 0.23, min: 0, max: 1, step: 0.01 },
  { key: 'snare_d', def: 0.29, min: 0, max: 1, step: 0.01 },
  { key: 'ghost_d', def: 0.16, min: 0, max: 1, step: 0.01 },
  { key: 'hat_d', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'break_d', def: 0.4, min: 0, max: 1, step: 0.01 },
  { key: 'perc_d', def: 0.5, min: 0, max: 1, step: 0.01 },
  { key: 'kick_vol', def: 0.6, min: 0, max: 1.5, step: 0.01 },
  { key: 'snare_vol', def: 0.65, min: 0, max: 1.5, step: 0.01 },
  { key: 'ghost_vol', def: 0.4, min: 0, max: 1.5, step: 0.01 },
  { key: 'hat_vol', def: 0.32, min: 0, max: 1, step: 0.01 },
  { key: 'oh_vol', def: 0, min: 0, max: 1, step: 0.01 },
  { key: 'ride_vol', def: 0.2, min: 0, max: 1, step: 0.01 },
  { key: 'break_vol', def: 0.64, min: 0, max: 1.5, step: 0.01 },
  { key: 'perc_vol', def: 0.4, min: 0, max: 1, step: 0.01 },
  { key: 'crash_vol', def: 0.3, min: 0, max: 1, step: 0.01 },
  { key: 'kick_pat', def: 0, min: 0, max: KICKS.length - 1, step: 1 },
  { key: 'snare_pat', def: 6, min: 0, max: SNARES.length - 1, step: 1 },
  { key: 'ghost_pat', def: 2, min: 0, max: GHOSTS.length - 1, step: 1 },
  { key: 'hat_pat', def: 2, min: 0, max: HATS.length - 1, step: 1 },
  { key: 'oh_pat', def: 1, min: 0, max: OHS.length - 1, step: 1 },
  { key: 'ride_pat', def: 0, min: 0, max: RIDES.length - 1, step: 1 },
  { key: 'perc_pat', def: 3, min: 0, max: PERCS.length - 1, step: 1 },
  { key: 'brk', def: 2, min: 0, max: BREAKS.length - 1, step: 1 },
  { key: 'brk_edit', def: 7, min: 0, max: EDITS.length - 1, step: 1 },
  { key: 'brk_var', def: 0.3, min: 0, max: 1, step: 0.01 },
  { key: 'break_rate', def: 1, min: 0.5, max: 2, step: 0.01 },
  { key: 'break_pitch', def: 2, min: -12, max: 12, step: 0.5 },
  { key: 'break_lpf', def: 16940, min: 50, max: 20000, step: 10 },
  { key: 'break_hpf', def: 50, min: 50, max: 6000, step: 10 },
  { key: 'mute_kick', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_snare', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_ghost', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_hat', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_break', def: 0, min: 0, max: 1, step: 1 },
  { key: 'mute_perc', def: 0, min: 0, max: 1, step: 1 },
  { key: 'muteMode', def: 0, min: 0, max: 1, step: 1 }, // 0 now, 1 from the next bar
  { key: 'fat', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'fill', def: 0.13, min: 0, max: 1, step: 0.005 },
  { key: 'hat_roll', def: 0.16, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'var', def: 0.095, min: 0, max: 1, step: 0.005 },
  { key: 'human', def: 0.15, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'kick_len', def: 0.26, min: 0.08, max: 0.8, step: 0.01 },
  { key: 'kick_cut', def: 5000, min: 50, max: 16000, step: 50 },
  { key: 'kick_click', def: 0.4, min: 0, max: 1.5, step: 0.01 },
  { key: 'kick_tune', def: 0, min: -12, max: 12, step: 0.1 },
  { key: 'snare_len', def: 0.25, min: 0.06, max: 0.8, step: 0.01 },
  { key: 'snare_body', def: 200, min: 50, max: 600, step: 5 },
  { key: 'snare_cut', def: 8250, min: 50, max: 16000, step: 100 },
  { key: 'snare_layer', def: 0.48, min: 0, max: 1.5, step: 0.01 },
  { key: 'snare_room', def: 0.42, min: 0, max: 0.6, step: 0.01 },
  { key: 'ghost_hp', def: 1000, min: 50, max: 4000, step: 50 },
  { key: 'ghost_cut', def: 12000, min: 50, max: 16000, step: 100 },
  { key: 'hat_hpf', def: 6500, min: 50, max: 16000, step: 50 },
  { key: 'hat_cut', def: 12000, min: 50, max: 16000, step: 100 },
  { key: 'drive', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'tail', def: 1, min: 0.3, max: 3, step: 0.01 },
  { key: 'room', def: 0.12, min: 0, max: 1, step: 0.01 },
  { key: 'rev_size', def: 2, min: 1, max: 8, step: 0.5 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
])
export const DEFAULTS = Object.fromEntries(JUNGLE_DRUMMER_PARAMS.map((p) => [p.key, p.def]))
const MUTE_KEYS = ['mute_kick', 'mute_snare', 'mute_ghost', 'mute_hat', 'mute_break', 'mute_perc']

// ------------------------------------------------------------ presets
// Full slider positions. These are starting points, every slider stays live.
const OFF = { kick_vol: 0, snare_vol: 0, ghost_vol: 0, hat_vol: 0, oh_vol: 0, ride_vol: 0, break_vol: 0, perc_vol: 0, crash_vol: 0 }
export const PRESET_BASE = {
  vol: 0.8,
  mode: 0,
  dens: 0.5,
  kick_d: 1,
  snare_d: 1,
  ghost_d: 0.6,
  hat_d: 0.8,
  break_d: 0.4,
  perc_d: 0.5,
  kick_vol: 0.8,
  snare_vol: 0.65,
  ghost_vol: 0.4,
  hat_vol: 0.3,
  oh_vol: 0.25,
  ride_vol: 0.2,
  break_vol: 0.5,
  perc_vol: 0.4,
  crash_vol: 0.3,
  kick_pat: 1,
  snare_pat: 0,
  ghost_pat: 2,
  hat_pat: 1,
  oh_pat: 1,
  ride_pat: 0,
  perc_pat: 1,
  brk: 0,
  brk_edit: 7,
  brk_var: 0.3,
  break_rate: 1,
  break_pitch: 0,
  break_lpf: 20000,
  break_hpf: 220,
  mute_kick: 0,
  mute_snare: 0,
  mute_ghost: 0,
  mute_hat: 0,
  mute_break: 0,
  mute_perc: 0,
  muteMode: 0,
  fat: 0,
  fill: 0.4,
  hat_roll: 0.3,
  swing: 0,
  var: 0.3,
  human: 0.15,
  seed: 7,
  kick_len: 0.26,
  kick_cut: 5000,
  kick_click: 0.4,
  kick_tune: 0,
  snare_len: 0.25,
  snare_body: 200,
  snare_cut: 16000,
  snare_layer: 0.5,
  snare_room: 0.1,
  ghost_hp: 1000,
  ghost_cut: 12000,
  hat_hpf: 6500,
  hat_cut: 12000,
  drive: 0,
  tail: 1,
  room: 0.12,
  rev_size: 2,
  width: 0.5,
}

export const JUNGLE_DRUMMER_PRESETS = {
  // two-step liquid, soft kit, ride wash, a thin amen texture
  goodlooking_float: { ...OFF, mode: 0, dens: 0.5, ghost_pat: 2, ghost_vol: 0.2, ghost_cut: 4200, hat_pat: 0, hat_vol: 0.15, ride_pat: 1, ride_vol: 0.13, fill: 0.2, perc_d: 0 },
  goodlooking_drop: {
    ...OFF, mode: 0, dens: 0.5,
    kick_pat: 1, kick_vol: 0.5, kick_cut: 1600, kick_len: 0.22, kick_click: 0.2,
    snare_pat: 1, snare_vol: 0.48, snare_cut: 9000, snare_layer: 0, snare_room: 0.1,
    ghost_pat: 3, ghost_vol: 0.2, ghost_cut: 4200, ghost_d: 0.8,
    hat_pat: 5, hat_vol: 0.15, oh_pat: 2, oh_vol: 0.09, ride_pat: 1, ride_vol: 0.13,
    brk: 9, break_vol: 0.17, break_d: 0.6, break_hpf: 220, break_lpf: 7000, brk_edit: 0, brk_var: 0.3,
    crash_vol: 0.2, fill: 0.4, perc_d: 0,
  },
  // dark rolling neurofunk kit
  neurofunk_drop: {
    ...OFF, mode: 0, dens: 0.5,
    kick_pat: 3, kick_vol: 0.85, kick_click: 0.45, kick_cut: 5200, kick_len: 0.3,
    snare_pat: 3, snare_vol: 0.7, snare_layer: 0.55, snare_body: 200, snare_len: 0.3, snare_room: 0.1,
    ghost_pat: 1, ghost_vol: 0.5, ghost_hp: 1000, ghost_d: 0.8,
    hat_pat: 2, hat_vol: 0.35, hat_hpf: 6500, hat_cut: 12000, oh_pat: 1, oh_vol: 0.26,
    perc_pat: 1, perc_vol: 0.4, perc_d: 0.8,
    brk: 9, break_vol: 0.3, break_d: 0.35, break_hpf: 1600, brk_edit: 0, brk_var: 0.2,
    crash_vol: 0.5, fill: 0.5,
  },
  neurofunk_halftime: {
    ...OFF, mode: 0, dens: 0.5,
    kick_pat: 6, kick_vol: 0.85, kick_click: 0.45, kick_cut: 5200, kick_len: 0.3,
    snare_pat: 5, snare_vol: 0.7, snare_layer: 0.55, snare_len: 0.3,
    ghost_pat: 5, ghost_vol: 0.3, ghost_d: 0.4, hat_pat: 4, hat_vol: 0.3, perc_pat: 1, perc_vol: 0.35,
    crash_vol: 0.5, fill: 0.3,
  },
  // the amen IS the drum track: whole loop, no kit
  jungle_amen_solo: { ...OFF, mode: 0, dens: 0.5, brk: 0, break_vol: 1, break_d: 1, break_hpf: 50, brk_edit: 7, brk_var: 0.6, fill: 0.5, swing: 0, crash_vol: 0.3 },
  // classic jungle: amen full + sub-kick + ragga ghosts + shaker-ish hats
  jungle_amen_kit: {
    ...OFF, mode: 0, dens: 0.5,
    brk: 0, break_vol: 0.9, break_d: 1, break_hpf: 120, brk_edit: 7, brk_var: 0.6,
    kick_pat: 5, kick_vol: 0.5, kick_cut: 900, kick_click: 0.15,
    snare_pat: 7, snare_vol: 0.3, ghost_pat: 6, ghost_vol: 0.15, ghost_d: 0.6,
    hat_pat: 0, hat_vol: 0.18, perc_pat: 2, perc_vol: 0.25, perc_d: 0.5, swing: 0.25, fill: 0.5, crash_vol: 0.3,
  },
  // clean modern jungle, 2-step with the break as shimmer
  jungle_two_step: {
    ...OFF, mode: 0, dens: 0.5,
    kick_pat: 0, kick_vol: 0.85, snare_pat: 0, snare_vol: 0.7, snare_layer: 0.5,
    ghost_pat: 2, ghost_vol: 0.3, hat_pat: 1, hat_vol: 0.3, oh_pat: 1, oh_vol: 0.2,
    brk: 6, break_vol: 0.25, break_d: 0.35, break_hpf: 1600, perc_pat: 1, perc_vol: 0.3, crash_vol: 0.4, fill: 0.4,
  },
  // hard kit, 4/4 distorted kick, clap rolls, chopped amen
  gabber: {
    ...OFF, mode: 1, dens: 0.6, fat: 0.6, drive: 0.3,
    kick_pat: 7, kick_vol: 1, kick_len: 0.24, kick_cut: 1800, kick_click: 0.5,
    snare_pat: 8, snare_vol: 0.7, snare_layer: 0.8, hat_pat: 5, hat_vol: 0.3, hat_hpf: 7000,
    ghost_pat: 0, brk: 9, break_vol: 0.4, break_d: 0.7, break_hpf: 600, brk_edit: 2, brk_var: 1,
    perc_pat: 0, crash_vol: 0.4, fill: 0.8, tail: 0.6,
  },
}

// Full slider set of a preset: presets were designed over PRESET_BASE,
// so applying one this way reproduces the intended sound regardless of the
// current defaults.
export const presetValues = (name) => ({ ...PRESET_BASE, ...(JUNGLE_DRUMMER_PRESETS[name] || {}) })


// ------------------------------------------------------------ plan helpers
const fillLevel = (fill, pb, b8) => {
  const f = b8 === 7 ? fill : pb === 3 ? fill * 0.5 : 0
  return f >= 0.8 ? 4 : f >= 0.55 ? 3 : f >= 0.3 ? 2 : f >= 0.1 ? 1 : 0
}
// snare roll by fill level: grid index (32nds) -> velocity
const snareFill = (lvl) => {
  const m = new Map()
  if (lvl === 1) { m.set(28, 0.8); m.set(30, 0.95) }
  if (lvl === 2) { [24, 26, 28, 30].forEach((i, k) => m.set(i, 0.7 + k * 0.08)) }
  if (lvl === 3) {
    for (let i = 16; i <= 30; i += 2) m.set(i, 0.5 + (i - 16) * 0.03)
    m.set(29, 0.8); m.set(31, 1)
  }
  if (lvl >= 4) {
    [16, 18, 20, 22].forEach((i, k) => m.set(i, 0.55 + k * 0.05))
    for (let i = 24; i <= 31; i++) m.set(i, 0.7 + (i - 24) * 0.04)
  }
  return m
}
const KICK_DUCK_FROM = [99, 14, 12, 12, 12]
// break source for fill steps
const breakFill = (lvl, i) => {
  const st = i >> 1, h = i & 1
  if (lvl <= 0) return null
  if (lvl === 1) return (!h && st >= 14) ? { src: 12, vel: 0.9 } : null
  if (lvl === 2) return (!h && st >= 12) ? { src: 12, vel: 0.95 } : null
  if (lvl === 3) {
    if (st < 8) return null
    if (h && st < 14) return null
    return { src: st < 12 ? 4 : 12, vel: 0.9, rev: i === 31 }
  }
  if (i < 16) return null
  return { src: i < 24 ? 4 : 12, vel: 0.9, rev: i === 31 }
}

const mk = (c, o) => {
  const out = { ...o }
  delete out.g; delete out.len; delete out.clean
  const len = o.len * (o.notail ? 1 : c.dec)
  if (o.s === 'sine') {
    out.attack = 0.0008; out.decay = len; out.sustain = 0
    if (o.note !== undefined) out.note = o.note + c.tune
  } else if (c.tune && o.tuned) {
    out.speed = (o.speed ?? 1) * 2 ** (c.tune / 12)
  }
  delete out.tuned; delete out.notail
  out.release = Math.min(0.02, len * 0.3)
  out.clip = Math.max(0.05, (len + out.release) / c.dur)
  const sh = o.clean ? 0 : clamp((o.shape ?? 0) + c.drive * 0.35 + c.fat * 0.3, 0, 0.8)
  if (sh > 0.01) { out.shape = sh; out.postgain = 1 / (1 + sh * 0.8) } else delete out.shape
  out.gain = o.g * c.vol * c.vel * c.master * HEAD * (1 + 0.3 * c.fat)
  out.pan = o.pan ?? c.pan
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k]
  return out
}

const TOMS = { l: 'lt', m: 'mt', t: 'ht', r: 'rim' }

// kit voices: (c) => layers
const VOICE = {
  kick: (c) => {
    const P = c.P
    const L = []
    if (c.mode) {
      L.push(mk(c, { s: 'bd', bank: D9, speed: 0.92, len: P.kick_len, g: 0.85, shape: 0.55, hpf: 34, lpf: P.kick_cut, tuned: true, notail: true, pan: 0.5 }))
      L.push(mk(c, { s: 'sine', note: 34, len: P.kick_len * 0.9, g: 0.7, shape: 0.5, penv: 36, pattack: 0.0008, pdecay: 0.05, psustain: 0, panchor: 0, notail: true, pan: 0.5 }))
    } else {
      L.push(mk(c, { s: 'bd', bank: D9, len: P.kick_len, g: 1, hpf: 34, lpf: P.kick_cut, tuned: true, notail: true, pan: 0.5 }))
    }
    if (P.kick_click > 0.01) L.push(mk(c, { s: 'rim', bank: D9, speed: 1.5, hpf: 2800, len: 0.03, g: P.kick_click, clean: true, notail: true, pan: 0.5 }))
    if (c.fat > 0.02) L.push(mk(c, { s: 'sine', note: 29, len: c.mode ? 0.22 : 0.36, g: 0.45 * c.fat, lpf: 200, clean: true, notail: true, pan: 0.5 }))
    return L
  },
  snare: (c) => {
    const P = c.P
    const L = [mk(c, { s: 'sd', bank: D9, len: P.snare_len, g: 1, hpf: P.snare_body, lpf: P.snare_cut, room: P.snare_room * c.roomK, pan: 0.5 })]
    const layer = P.snare_layer * (c.mode ? 1.2 : 1)
    if (layer > 0.01) {
      L.push(mk(c, { s: 'sd', bank: LN, speed: 0.94, len: P.snare_len, g: layer, hpf: P.snare_body, pan: 0.5 }))
      L.push(mk(c, { s: 'cp', bank: D9, hpf: 900, len: 0.14, g: layer * (c.mode ? 1.1 : 0.6), shape: c.mode ? 0.4 : 0, pan: 0.5 }))
    }
    if (c.fat > 0.02) L.push(mk(c, { s: 'white', note: 0, len: 0.14, g: 0.28 * c.fat, bandf: 3600, bandq: 1.5, clean: true, pan: 0.5 }))
    return L
  },
  ghost: (c) => [mk(c, { s: 'sd', bank: D9, speed: 1.22, hpf: c.P.ghost_hp, lpf: c.P.ghost_cut, len: 0.1, g: 1, room: 0.3 * c.P.room * c.roomK })],
  hat: (c) => [mk(c, { s: 'hh', bank: D9, hpf: c.P.hat_hpf, lpf: c.P.hat_cut, len: 0.05, g: 1, clean: true, notail: true })],
  oh: (c) => [mk(c, { s: 'oh', bank: D9, hpf: 5000, len: 0.2, g: 1, clean: true, room: 0.25 * c.P.room * c.roomK })],
  ride: (c) => [mk(c, { s: 'rd', bank: D9, hpf: 3000, len: 0.25, g: 1, clean: true })],
  perc: (c) => [mk(c, { s: c.id, bank: D9, hpf: 300, len: 0.12, g: 1, clean: true, room: 0.3 * c.P.room * c.roomK })],
  crash: (c) => [mk(c, { s: 'cr', bank: D9, hpf: 500, lpf: 9000, len: 1.2, g: 1, clean: true, room: 0.4 * c.P.room * c.roomK })],
}

// one break slice (or chop) as event layers
const breakEv = (c, b) => {
  const P = c.P
  const br = BREAKS[b.brk]
  const pm = 2 ** (P.break_pitch / 12)
  const rate = P.break_rate * pm
  const base = {
    s: br.s, g: 1, hpf: P.break_hpf > 50 ? P.break_hpf : undefined,
    lpf: P.break_lpf < 19999 ? P.break_lpf : undefined,
  }
  if (br.n !== undefined) base.n = br.n
  if (br.cut) {
    base.n = b.idx
    base.speed = (b.rev ? -1 : 1) * rate * c.bpm / br.bpm
    base.len = c.stepS * 4 / rate
  } else {
    const sl = 16 * br.bars
    let begin = b.idx / sl, end = (b.idx + 1) / sl
    if (b.rev) [begin, end] = [1 - end, 1 - begin]
    base.begin = begin; base.end = end
    base.speed = (b.rev ? -1 : 1) * (1 / br.bars) * c.cps * rate
    base.unit = 'c'
    base.len = b.half ? c.stepS : c.stepS * 2
  }
  return [mk(c, { ...base, notail: true, clean: !(c.fat > 0.02 || P.drive > 0.01) })]
}

// ------------------------------------------------------------ mutes
// muteMode 1: mute values come from the bar boundary, so a flip in the middle
// of a bar applies from the next bar.
export function applyMuteMode(P, bar, sample) {
  if (!(P.muteMode >= 0.5)) return P
  const out = { ...P }
  for (const k of MUTE_KEYS) {
    const v = sample(k, bar)
    out[k] = Number.isFinite(v) ? v : P[k]
  }
  return out
}

// ------------------------------------------------------------ planner
// One entry per 32nd step. hit = { kind, id, vel, slot, subs, dur, events }.
// kinds: kick snare ghost hat oh ride break perc crash.
export function planBar(Pin, bar, v = {}, salt = 0, stepS = 240 / 174 / GRID) {
  const P = { ...DEFAULTS, ...Pin }
  const mode = P.mode >= 0.5 ? 1 : 0
  const fat = clamp(P.fat, 0, 1)
  const cps = 1 / (stepS * GRID)
  const bpm = cps * 240
  const pb = ((bar % 4) + 4) % 4
  const b8 = ((bar % 8) + 8) % 8
  const half8 = Math.floor(bar / 4) & 1
  const fl = fillLevel(P.fill, pb, b8)
  const roomK = (mode ? 0.3 : 1) * (1 + 0.8 * fat)
  const dec = P.tail * (1 + 0.5 * fat) * (mode ? 0.6 : 1)
  const laneOn = (name, gk) => (P['mute_' + name] > 0.5 ? 0 : 1) * (v[gk] ?? 1)
  const on = {
    kick: laneOn('kick', 'k'), snare: laneOn('snare', 's'), ghost: laneOn('ghost', 'g'),
    hat: laneOn('hat', 'h'), break: laneOn('break', 'b'), perc: laneOn('perc', 'p'),
  }
  const eff = (d) => clamp(P.dens * 2 * d, 0, 1)
  const slotOf = (st, i) => ((i & 1) === 0 && (st & 1)) ? Math.round(P.swing * 3) : 0
  const jit = (kind, i) => 1 + (hash5(P.seed, salt, 91 + kind, bar, i) - 0.5) * 0.3 * P.human
  const phrase = (lib, idx, lane) => {
    const ph = lib[clamp(Math.round(idx), 0, lib.length - 1)]
    let q = pb
    if (half8 && q < 3 && P.var > 0 && hash5(P.seed, salt, 50 + lane, Math.floor(bar / 8), 1) < P.var * 0.8) q = [1, 2, 0][q]
    return ph[q]
  }
  const raw = Array.from({ length: GRID }, () => [])
  const put = (i, kind, id, vel, extra = {}) => raw[i].push({ kind, id, vel, ...extra })

  const laneVol = {
    kick: P.kick_vol, snare: P.snare_vol, ghost: P.ghost_vol, hat: P.hat_vol, oh: P.oh_vol,
    ride: P.ride_vol, break: P.break_vol, perc: P.perc_vol, crash: P.crash_vol,
  }
  const gateOf = { kick: 'kick', snare: 'snare', ghost: 'ghost', hat: 'hat', oh: 'hat', ride: 'hat', break: 'break', perc: 'perc', crash: 'perc' }

  const grid = (kind, lib, idx, laneIdx, d, id, opts = {}) => {
    const e = eff(d)
    if (e <= 0.001) return
    const bars = phrase(lib, idx, laneIdx)
    for (let st = 0; st < 16; st++) {
      const cell = bars[st]
      if (!cell || e < cell.prio) continue
      const i = st * 2
      if (opts.skip && opts.skip(st, i)) continue
      put(i, kind, typeof id === 'function' ? id(cell) : id, cell.vel * jit(laneIdx, i), { swing: opts.swing ? slotOf(st, i) : 0 })
    }
  }

  const silent = !(P.vol > 0.0005)
  if (!silent) {
    // kick: backbone, ducked under the roll of a fill
    grid('kick', KICKS, P.kick_pat, 0, P.kick_d, 'kick', { skip: (st) => fl > 0 && st >= KICK_DUCK_FROM[fl] })
    // snare backbone + fill roll
    grid('snare', SNARES, P.snare_pat, 1, P.snare_d, 'snare')
    if (eff(P.snare_d) > 0.001) {
      for (const [i, vel] of snareFill(fl)) {
        const ex = raw[i].find((h) => h.kind === 'snare')
        if (ex) ex.vel = Math.max(ex.vel, vel); else put(i, 'snare', 'snare', vel)
      }
    }
    grid('ghost', GHOSTS, P.ghost_pat, 2, P.ghost_d, 'ghost', { swing: true, skip: (st) => fl >= 2 && st >= 12 })
    grid('hat', HATS, P.hat_pat, 3, P.hat_d, 'hat', { swing: true })
    if (eff(P.hat_d) > 0.001 && P.hat_roll >= 0.3 && fl >= 1) {
      [25, 27, 29, 31].forEach((i, k) => put(i, 'hat', 'hat', 0.35 + k * 0.05))
      if (P.hat_roll >= 0.6 && fl >= 2) [17, 19, 21, 23].forEach((i, k) => put(i, 'hat', 'hat', 0.3 + k * 0.05))
    }
    grid('oh', OHS, P.oh_pat, 4, P.hat_d, 'oh', { swing: true })
    grid('ride', RIDES, P.ride_pat, 5, P.hat_d, 'ride', { swing: true })
    grid('perc', PERCS, P.perc_pat, 6, P.perc_d, (cell) => TOMS[cell.c] || 'rim', { swing: true })
    if (b8 === 7 && P.fill >= 0.6 && eff(P.perc_d) > 0.001) {
      ['lt', 'lt', 'mt', 'mt', 'ht', 'ht', 'ht', 'ht'].forEach((id, k) => put((8 + k) * 2, 'perc', id, 0.8))
    }
    if (b8 === 0) put(0, 'crash', 'cr', 1)

    // break layer: the real loop, sliced per 16th. d=1 plays all 16 steps in order
    const e = eff(P.break_d)
    if (e > 0.001) {
      const brk = clamp(Math.round(P.brk), 0, BREAKS.length - 1)
      const br = BREAKS[brk]
      const bv = P.brk_var
      const varBar = (pb === 3 && bv >= 0.15) || (pb === 1 && bv >= 0.5) || (pb === 2 && bv >= 0.8) || (b8 === 7 && bv >= 0.15)
      const ed = EDITS[clamp(Math.round(P.brk_edit), 0, EDITS.length - 1)]
      const edit = varBar ? ed : EDITS[0]
      const keep = Math.round(e * 16)
      const bi = ((bar % br.bars) + br.bars) % br.bars
      for (let i = 0; i < GRID; i++) {
        const st = i >> 1, h = i & 1
        const f = breakFill(fl, i)
        let src, rev = false, vel = 1, isHalf = !!h
        if (f) { src = f.src; rev = !!f.rev; vel = f.vel } else {
          if (h) continue
          if (BRK_RANK[st] >= keep) continue
          src = edit.map[st]
          if (src < 0) continue
          rev = !!edit.rev
          vel = 0.85 + 0.15 * (st % 4 === 0 ? 1 : 0)
        }
        if (br.cut) {
          if (!f && (st & 1)) continue // amencutup = 8th-note chops
          const idx = (bi * 8 + (src >> 1)) % 32
          put(i, 'break', br.id, vel * jit(7, i), { brk, idx, rev, half: isHalf, swing: f ? 0 : slotOf(st, i) })
        } else {
          put(i, 'break', br.id, vel * jit(7, i), { brk, idx: bi * 16 + src, rev, half: isHalf, swing: f ? 0 : slotOf(st, i) })
        }
      }
    }
  }

  const steps = []
  for (let i = 0; i < GRID; i++) {
    const hits = []
    for (const r of raw[i]) {
      const lv = laneVol[r.kind]
      if (!(lv > 0.001) || on[gateOf[r.kind]] <= 0.001) continue
      const slot = clamp(r.swing || 0, 0, 3)
      const subs = slot > 0 ? 4 : 1
      const dur = stepS / subs
      const st = i >> 1
      const pan = r.kind === 'kick' || r.kind === 'snare' || r.kind === 'break' || r.kind === 'crash' ? 0.5
        : clamp(0.5 + (((st * (r.kind === 'perc' ? 7 : 5) + bar) % 5) - 2) * 0.04 * P.width * 2, 0, 1)
      const c = {
        P, mode, fat, drive: P.drive, vol: lv, vel: clamp(r.vel, 0.05, 1.3), master: P.vol, dur, dec,
        tune: r.kind === 'kick' ? P.kick_tune : 0, pan, roomK, id: r.id, stepS, cps, bpm,
      }
      const layers = r.kind === 'break' ? breakEv(c, r) : VOICE[r.kind](c)
      hits.push({ kind: r.kind, id: r.id, vel: r.vel, slot, subs, dur, ratchet: 1, events: [layers] })
    }
    steps.push({ step: i, hits })
  }
  return { bar, steps }
}

// ------------------------------------------------------------ helper
export function makeJungleDrummer({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  // slider value at the very start of cycle `t` (a cycle = a bar)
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
      parts.push(hit.slot > 0 ? fastcat(...[0, 1, 2, 3].map((k) => (k === hit.slot ? hs[0] : silence))) : hs[0])
    }
    return parts.length ? stack(...parts) : silence
  }

  const jungleDrummer = (opts = {}) => {
    const o = { ...opts }
    if (o.vol === undefined && o.master !== undefined) o.vol = o.master
    if (typeof o.mode === 'string') o.mode = /gabber|core|hard/i.test(o.mode) ? 1 : 0
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 174)
    const stepS = 240 / bpm / GRID
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const v = { k: 1, s: 1, g: 1, h: 1, b: 1, p: 1 }
    const salt = Number(o.salt) || 0
    const sample = (k, bar) => sampleAt(keys[k], bar, DEFAULTS[k])
    const GRIDT = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return GRIDT.fmap((info) => (P) => slotPattern(info, applyMuteMode(P, info.bar, sample), v, salt, stepS)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', DEFAULTS.rev_size))
      .label(String(o.label || 'jungle.drums'))
  }
  jungleDrummer.defaults = DEFAULTS
  jungleDrummer.params = JUNGLE_DRUMMER_PARAMS
  jungleDrummer.presets = JUNGLE_DRUMMER_PRESETS
  return jungleDrummer
}
