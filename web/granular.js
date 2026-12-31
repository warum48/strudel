// GRANULAR TRIO generator for the STRUDEX panel.
//
// Encapsulated complex instrument: any track can add one lane
//
//   $: granular({
//     label: 'grain.trio',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     g1_src: slider(0, 0, 7, 1),      // select: sample bank
//     g1_dens: slider(3, 0, 8, 0.25),
//     // ...three voices, see GRANULAR_PARAMS
//   })
//
// Three independent grain clouds, each cut from one sample bank. Every voice
// has the same controls:
//   src   sample bank (select)
//   rev   fwd / rev / alternate every grain (select)
//   gate  rhythmic mask (select)
//   vol   voice level
//   n     sample file number inside the bank
//   pos   where the grain window sits in the sample (0..1)
//   win   window size, squared, so the small end is fine (tiny = micro-loop)
//   dens  grains per cycle as 2^dens (0 = 1 grain, 8 = 256 grains)
//   ovl   grain length vs its time slot (<1 gaps, 1 seamless, >1 overlap)
//   pitch playback speed in semitones (quarter-tone steps)
//   scan  slow drift of the window over the sample, negative = backwards
//   jit   random scatter of the window position per grain (the "cloud")
//   soft  grain fade in/out as a share of grain length (hard click ... smooth)
//   spread random stereo position per grain
//   cut/hp/room/dly  filter, reverb send, delay send
// The Trio card adds the master vol, delay time/feedback and reverb size.
//
// The old switch buttons are select params (`options` in the manifest) and the
// old scenes are presets (`granular.presets`, loaded from the Trio TONE card).
//
// Micro-loop recipe: scan 0, jit 0, ovl 1, small win, dens 2..5, soft low.
// Cloud recipe: dens 5..7, ovl 3..6, jit 0.2..0.6, soft 0.5+.

import { labelParams } from './param-labels.js';

export const BANKS = [
  ['padlong', 'space', 'wind', 'sitar', 'sax', 'sheffield', 'pad', 'world'],
  ['breaks125', 'breaks165', 'jungle', 'tabla', 'metal', 'industrial', 'glitch', 'breaks152'],
  ['speech', 'speechless', 'mouth', 'numbers', 'voodoo', 'rave', 'birds3', 'crow'],
]

export const REV_MODES = ['fwd', 'rev', 'alt']
export const GATE_MODES = ['free', 'half', 'tres', '5of8', '7of16', 'burst', 'sparse']
const GATE_TEXT = [
  '1',
  '1 ~ 1 ~',
  '1(3,8)',
  '1(5,8)',
  '1(7,16)',
  '1 1 1 1 ~ ~ ~ ~',
  '1 ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ 1 ~ ~ ~',
]

const VOICE_KNOBS = [
  { key: 'vol', def: 0.5, min: 0, max: 1.2, step: 0.01, kind: 'level', desc: 'Voice level.', tip: 'Balance the three voices here; the MIXER vol is the whole trio.' },
  { key: 'n', def: 0, min: 0, max: 15, step: 1, kind: 'source', desc: 'Sample number inside the bank.' },
  { key: 'pos', def: 0.35, min: 0, max: 1, step: 0.001, kind: 'timbre', desc: 'Where the grain window sits in the sample.' },
  { key: 'win', def: 0.55, min: 0.02, max: 1, step: 0.005, kind: 'timbre', desc: 'Window size (squared: small is very fine).', tip: 'Tiny windows buzz or micro-loop; wide ones smear the phrase.' },
  { key: 'dens', def: 3, min: 0, max: 8, step: 0.25, kind: 'motion', desc: 'Grains per cycle (2^n).', tip: 'Above ~6 the cloud thickens fast - watch the level.' },
  { key: 'ovl', def: 3, min: 0.2, max: 8, step: 0.1, kind: 'envelope', desc: 'Grain length vs its time slot.', tip: 'Below 1 leaves gaps, 1 loops seamlessly, above 1 overlaps.' },
  { key: 'pitch', def: 0, min: -24, max: 24, step: 0.25, kind: 'pitch', desc: 'Playback speed in semitones (quarter-tone steps).' },
  { key: 'scan', def: 0.1, min: -1, max: 1, step: 0.005, kind: 'motion', desc: 'Slow drift of the window over the sample.', tip: 'Negative drifts backwards; 0 freezes the position.' },
  { key: 'jit', def: 0.15, min: 0, max: 1, step: 0.005, kind: 'pattern', desc: 'Random scatter of the window per grain.' },
  { key: 'soft', def: 0.5, min: 0, max: 1, step: 0.01, kind: 'envelope', desc: 'Grain fade in/out as a share of the grain length.', tip: 'Low is clicky and sharp, high is smooth.' },
  { key: 'spread', def: 0.8, min: 0, max: 1, step: 0.01, kind: 'space', desc: 'Random stereo position per grain.' },
  { key: 'cut', def: 9000, min: 50, max: 18000, step: 50, kind: 'timbre', desc: 'Low-pass cutoff.' },
  { key: 'hp', def: 80, min: 20, max: 4000, step: 10, kind: 'timbre', desc: 'High-pass cutoff.' },
  { key: 'room', def: 0.5, min: 0, max: 1, step: 0.01, kind: 'space', desc: 'Reverb send.' },
  { key: 'dly', def: 0.15, min: 0, max: 1, step: 0.01, kind: 'space', desc: 'Delay send.' },
]

const VOICE_DEFS = [
  {
    id: 'g1',
    defs: { src: 0, rev: 0, gate: 0, vol: 0.5, n: 0, pos: 0.35, win: 0.55, dens: 3, ovl: 3, pitch: 0, scan: 0.1, jit: 0.15, soft: 0.5, spread: 0.8, cut: 9000, hp: 80, room: 0.5, dly: 0.15 },
  },
  {
    id: 'g2',
    defs: { src: 1, rev: 0, gate: 2, vol: 0.5, n: 0, pos: 0.2, win: 0.25, dens: 4, ovl: 1, pitch: 0, scan: 0, jit: 0, soft: 0.1, spread: 0.2, cut: 14000, hp: 60, room: 0.2, dly: 0.2 },
  },
  {
    id: 'g3',
    defs: { src: 0, rev: 0, gate: 6, vol: 0.4, n: 2, pos: 0.5, win: 0.35, dens: 5, ovl: 0.8, pitch: 12, scan: 0.2, jit: 0.5, soft: 0.3, spread: 1, cut: 10000, hp: 200, room: 0.6, dly: 0.3 },
  },
]

export const GRANULAR_PARAMS = labelParams([
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01, kind: 'level' },
  { key: 'dlytime', def: 0.375, min: 0.05, max: 1, step: 0.005, kind: 'space' },
  { key: 'dlyfb', def: 0.45, min: 0, max: 0.9, step: 0.01, kind: 'space' },
  { key: 'rsize', def: 4, min: 0.5, max: 10, step: 0.1, kind: 'space' },
])
for (const v of VOICE_DEFS) {
  const bank = BANKS[Number(v.id[1]) - 1]
  GRANULAR_PARAMS.push(
    { key: `${v.id}_src`, def: v.defs.src, min: 0, max: bank.length - 1, step: 1, options: bank, kind: 'source' },
    { key: `${v.id}_rev`, def: v.defs.rev, min: 0, max: REV_MODES.length - 1, step: 1, options: REV_MODES, kind: 'switch' },
    { key: `${v.id}_gate`, def: v.defs.gate, min: 0, max: GATE_MODES.length - 1, step: 1, options: GATE_MODES, kind: 'switch' },
  )
  for (const k of VOICE_KNOBS) GRANULAR_PARAMS.push({ ...k, key: `${v.id}_${k.key}`, def: v.defs[k.key] })
}

labelParams(GRANULAR_PARAMS);
export const GRANULAR_DEFAULTS = Object.fromEntries(GRANULAR_PARAMS.map((p) => [p.key, p.def]))

// The old `@scenes` buttons, now a preset select in the Trio TONE card. Values
// are partial on purpose: everything not listed keeps its current slider.
export const GRANULAR_PRESETS = {
  cloud: {
    g1_rev: 0, g1_gate: 0, g1_pos: 0.35, g1_win: 0.6, g1_dens: 6, g1_ovl: 4,
    g1_jit: 0.35, g1_scan: 0.1, g1_soft: 0.6, g1_spread: 1,
  },
  microloop: {
    g2_rev: 0, g2_gate: 0, g2_win: 0.12, g2_dens: 3, g2_ovl: 1, g2_jit: 0,
    g2_scan: 0, g2_soft: 0.05, g2_pitch: 0,
  },
  buzz: {
    g2_rev: 0, g2_gate: 0, g2_win: 0.03, g2_dens: 7, g2_ovl: 1, g2_jit: 0,
    g2_scan: 0, g2_soft: 0.1, g2_pitch: 0,
  },
  'reverse wash': {
    g1_rev: 2, g3_rev: 1, g1_gate: 0, g3_gate: 1, g1_dens: 5, g1_ovl: 5,
    g1_soft: 0.8, g3_dens: 4, g3_ovl: 2, g3_pitch: -12,
  },
  scatter: {
    g1_gate: 6, g2_gate: 3, g3_gate: 4, g1_jit: 0.8, g2_jit: 0.5, g3_jit: 0.9,
    g1_dens: 6.5, g2_dens: 5.5, g3_dens: 6,
  },
}

const FALLBACK_CPS = 0.5
const SEEDS = [0, 0.31, 0.67]

const wrap01 = (v) => ((v % 1) + 1) % 1
const grainsPerCycle = (d) => d.fmap((v) => Math.max(1, Math.round(Math.pow(2, v))))

export function makeGranular({ core, mini }) {
  const { pure, stack, fastcat, s, saw, rand } = core
  const m = mini.m || mini.mini
  const GATES = GATE_TEXT.map((text) => m(text))

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const hostCps = (o) => {
    const bpm = Number(o.bpm)
    if (bpm > 0) return bpm / 240
    const cps = Number(globalThis.strudelMirror?.repl?.scheduler?.cps)
    return cps > 0 ? cps : FALLBACK_CPS
  }

  const voice = (v, index, o, cps) => {
    const P = Object.fromEntries(VOICE_KNOBS.map((k) => [k.key, asPat(o, `${v.id}_${k.key}`, v.defs[k.key])]))
    const srcSw = asPat(o, `${v.id}_src`, v.defs.src)
    const revSw = asPat(o, `${v.id}_rev`, v.defs.rev)
    const gateSw = asPat(o, `${v.id}_gate`, v.defs.gate)
    const master = asPat(o, 'vol', GRANULAR_DEFAULTS.vol)
    const dlytime = asPat(o, 'dlytime', GRANULAR_DEFAULTS.dlytime)
    const dlyfb = asPat(o, 'dlyfb', GRANULAR_DEFAULTS.dlyfb)
    const rsize = asPat(o, 'rsize', GRANULAR_DEFAULTS.rsize)
    const bank = BANKS[index]
    const seed = SEEDS[index]

    const rate = grainsPerCycle(P.dens)
    const W = P.win.fmap((x) => x * x)
    const startPos = P.pos
      .add(saw.slow(8).mul(P.scan))
      .add(rand.late(seed).sub(0.5).mul(P.jit))
      .fmap(wrap01)
      .mul(W.fmap((w) => 1 - w))
    const endPos = startPos.add(W)

    const dir = revSw.pick([pure(1), pure(-1), fastcat(1, -1).fast(rate.fmap((r) => r / 2))])
    const speed = dir.mul(P.pitch.fmap((x) => Math.pow(2, x / 12)))

    const grainSec = P.ovl.div(rate).mul(1 / cps)
    const fade = grainSec.mul(P.soft).mul(0.5)
    const comp = P.ovl.fmap((x) => 1 / Math.sqrt(Math.max(1, x)))
    const pan = rand.late(seed + 0.5).sub(0.5).mul(P.spread).add(0.5)

    return s(srcSw.pick(bank))
      .n(P.n)
      .segment(rate)
      .mask(gateSw.pick(GATES))
      .begin(startPos)
      .end(endPos)
      .speed(speed)
      .clip(P.ovl)
      .attack(fade)
      .release(fade)
      .gain(P.vol.mul(master).mul(comp))
      .pan(pan)
      .lpf(P.cut)
      .hpf(P.hp)
      .room(P.room)
      .roomsize(rsize)
      .delay(P.dly)
      .delaytime(dlytime)
      .delayfeedback(dlyfb)
      .orbit(index + 1)
  }

  const granular = (opts = {}) => {
    const o = opts || {}
    const cps = hostCps(o)
    const voices = VOICE_DEFS.map((v, i) => voice(v, i, o, cps))
    return stack(...voices).label(String(o.label || 'grain.trio'))
  }
  granular.params = GRANULAR_PARAMS
  granular.defaults = GRANULAR_DEFAULTS
  granular.presets = GRANULAR_PRESETS
  return granular
}
