// Pure model + compiler for the UI-first form workflow ("RIG" tracks).
// No DOM, no Strudel imports: runnable in Node tests and in the browser panel.
//
// A RIG track stores a declarative model (oscillators, patterns, form) in
// `const RIG = {...}` plus phrase constants (`const P1 = phrase([...])`).
// compileRig() writes the whole track: native Strudel patterns, `arrange`
// spans, sliders and labels. parseRig() reads it back, including TONE slider
// values and setcpm edits, so the panel can keep editing what it generated.

import { ACID_SRC } from './voice-kits/acid303.js'
import { BIA_SRC } from './voice-kits/bia.js'
import { MODELD_SRC, MODEL_D_GLIDE_SRC } from './voice-kits/moog-modeld.js'
import {
  DRUM_GROUP,
  DRUM_PARAM_DEFS,
  normalizeDrums,
  scanDrumPhrases,
  formatDrumPhrase,
  DRUM_HELPER_LINES,
  normalizeDrumPatternBars,
  compileDrumLanes,
  effectiveDrumPattern as drumEffectivePattern,
  syncKitParamsFromSource,
} from './drum-model.js';

export {
  addDrums,
  removeDrums,
  setDrumCell,
  setDrumsDefaultPattern,
  addDrumPattern,
  duplicateDrumPattern,
  removeDrumPattern,
  setDrumInstrumentSound,
  setDrumInstrumentBank,
} from './drum-model.js';

export function effectiveDrumPattern(model, sec) {
  return drumEffectivePattern(model?.drums, sec);
}

const PRESET_DEFS = {
  acid: {
    label: 'Acid 303',
    desc: 'saw + resonant low-pass with an envelope bite',
    polyphony: 'mono',
    voices: 1,
    starter: ['c3 ~ c3 ~ eb3 ~ c3 ~ g3 ~ c3 ~ bb3 ~ c3 ~'],
    params: [
      { key: 'vol', label: 'vol', def: 0.3, min: 0, max: 1, step: 0.01 },
      { key: 'cut', label: 'cut', def: 900, min: 50, max: 8000, step: 10 },
      { key: 'res', label: 'res', def: 6, min: 0, max: 20, step: 0.5 },
      { key: 'decay', label: 'decay', def: 0.18, min: 0.03, max: 1, step: 0.01 },
    ],
    chain: (inst) => [
      ".s('sawtooth')",
      `.gain(${inst}.vol)`,
      `.lpf(${inst}.cut)`,
      `.lpq(${inst}.res)`,
      '.lpenv(2)',
      '.attack(0.003)',
      `.decay(${inst}.decay)`,
      '.sustain(0.05)',
      '.release(0.04)',
    ],
  },
  saw: {
    label: 'Saw Lead',
    desc: 'warm filtered saw lead',
    polyphony: 'poly',
    voices: 4,
    starter: ['c4 ~ eb4 ~ g4 ~ bb4 ~ ~ g4 ~ f4 ~ eb4 ~'],
    params: [
      { key: 'vol', label: 'vol', def: 0.24, min: 0, max: 1, step: 0.01 },
      { key: 'cut', label: 'cut', def: 1800, min: 50, max: 9000, step: 10 },
      { key: 'res', label: 'res', def: 3, min: 0, max: 20, step: 0.5 },
      { key: 'attack', label: 'attack', def: 0.01, min: 0, max: 1, step: 0.005 },
      { key: 'decay', label: 'decay', def: 0.22, min: 0.02, max: 2, step: 0.01 },
      { key: 'release', label: 'release', def: 0.15, min: 0.02, max: 2, step: 0.01 },
    ],
    chain: (inst) => [
      ".s('sawtooth')",
      `.gain(${inst}.vol)`,
      `.lpf(${inst}.cut)`,
      `.lpq(${inst}.res)`,
      `.attack(${inst}.attack)`,
      `.decay(${inst}.decay)`,
      '.sustain(0.5)',
      `.release(${inst}.release)`,
    ],
  },
  square: {
    label: 'Pulse',
    desc: 'square wave blips',
    polyphony: 'poly',
    voices: 4,
    starter: ['c4 ~ c4 g4 ~ c4 eb4 ~ c4 ~ f4 ~ g4 ~ c4 ~'],
    params: [
      { key: 'vol', label: 'vol', def: 0.2, min: 0, max: 1, step: 0.01 },
      { key: 'cut', label: 'cut', def: 2200, min: 50, max: 9000, step: 10 },
      { key: 'res', label: 'res', def: 2, min: 0, max: 20, step: 0.5 },
      { key: 'decay', label: 'decay', def: 0.12, min: 0.02, max: 2, step: 0.01 },
    ],
    chain: (inst) => [
      ".s('square')",
      `.gain(${inst}.vol)`,
      `.lpf(${inst}.cut)`,
      `.lpq(${inst}.res)`,
      '.attack(0.002)',
      `.decay(${inst}.decay)`,
      '.sustain(0.12)',
      '.release(0.05)',
    ],
  },
  sine: {
    label: 'Sine Sub',
    desc: 'clean sine / sub voice',
    polyphony: 'poly',
    voices: 4,
    starter: ['c2 ~ ~ ~ c2 ~ ~ ~ g1 ~ ~ ~ bb1 ~ ~ ~'],
    params: [
      { key: 'vol', label: 'vol', def: 0.42, min: 0, max: 1, step: 0.01 },
      { key: 'attack', label: 'attack', def: 0.008, min: 0, max: 0.5, step: 0.002 },
      { key: 'decay', label: 'decay', def: 0.35, min: 0.03, max: 2, step: 0.01 },
      { key: 'release', label: 'release', def: 0.25, min: 0.02, max: 2, step: 0.01 },
    ],
    chain: (inst) => [
      ".s('sine')",
      `.gain(${inst}.vol)`,
      `.attack(${inst}.attack)`,
      `.decay(${inst}.decay)`,
      '.sustain(0.85)',
      `.release(${inst}.release)`,
    ],
  },
  pluck: {
    label: 'Pluck',
    desc: 'short triangle pluck',
    polyphony: 'poly',
    voices: 4,
    starter: ['c4 eb4 g4 bb4 ~ g4 eb4 c4 ~ ~ c4 ~ eb4 ~ g4 ~'],
    params: [
      { key: 'vol', label: 'vol', def: 0.26, min: 0, max: 1, step: 0.01 },
      { key: 'cut', label: 'cut', def: 2400, min: 50, max: 9000, step: 10 },
      { key: 'decay', label: 'decay', def: 0.16, min: 0.02, max: 1, step: 0.01 },
      { key: 'release', label: 'release', def: 0.1, min: 0.02, max: 1, step: 0.01 },
    ],
    chain: (inst) => [
      ".s('triangle')",
      `.gain(${inst}.vol)`,
      `.lpf(${inst}.cut)`,
      '.lpq(2)',
      '.attack(0.002)',
      `.decay(${inst}.decay)`,
      '.sustain(0)',
      `.release(${inst}.release)`,
    ],
  },
  pad: {
    label: 'Pad',
    desc: 'slow polyphonic pad (chords welcome)',
    polyphony: 'poly',
    voices: 8,
    starter: ['[c3,e3,g3] ~ ~ ~ ~ ~ ~ ~ [c3,e3,g3] ~ ~ ~ ~ ~ ~ ~'],
    params: [
      { key: 'vol', label: 'vol', def: 0.18, min: 0, max: 1, step: 0.01 },
      { key: 'cut', label: 'cut', def: 1100, min: 50, max: 8000, step: 10 },
      { key: 'attack', label: 'attack', def: 1.2, min: 0, max: 4, step: 0.05 },
      { key: 'decay', label: 'decay', def: 1, min: 0.05, max: 4, step: 0.05 },
      { key: 'release', label: 'release', def: 2, min: 0.05, max: 6, step: 0.05 },
    ],
    chain: (inst) => [
      ".s('sawtooth')",
      `.gain(${inst}.vol)`,
      `.lpf(${inst}.cut)`,
      '.lpq(1.5)',
      `.attack(${inst}.attack)`,
      `.decay(${inst}.decay)`,
      '.sustain(0.8)',
      `.release(${inst}.release)`,
    ],
  },
};

// ── extended presets: Plaits-inspired native, Kabel worklets, panel WASM ──
const macro = (key, label, def = 0.5, min = 0, max = 1, step = 0.01) => ({ key, label, def, min, max, step });
const vol = (def = 0.3) => ({ key: 'vol', label: 'vol', def, min: 0, max: 1.5, step: 0.01 });
const cut = (def = 1600) => ({ key: 'cut', label: 'cut', def, min: 50, max: 12000, step: 10 });
const res = (def = 4) => ({ key: 'res', label: 'res', def, min: 0, max: 20, step: 0.5 });
const PLAITS_MACROS = [
  macro('harmonics', 'harmonics', 0.5),
  macro('timbre', 'timbre', 0.5),
  macro('morph', 'morph', 0.5),
];
const PLAITS_STARTER = ['c3 ~ eb3 ~ g3 ~ bb3 ~ ~ g3 ~ f3 ~ eb3 ~'];
const PLAITS_ENGINE_NAMES = [
  'VA VCF', 'Phase Distortion', 'Six-Op FM A', 'Six-Op FM B', 'Six-Op FM C', 'Wave Terrain',
  'String Machine', 'Chiptune', 'Virtual Analog', 'Waveshaping', 'FM', 'Grain', 'Additive',
  'Wavetable', 'Chord', 'Speech', 'Swarm', 'Noise', 'Particle', 'String', 'Modal',
  'Bass Drum', 'Snare Drum', 'Hi-Hat',
];
const plaitsDef = (key, label, desc, defVol, chain) => ({
  label, desc, group: 'native', badge: 'stock',
  polyphony: 'poly', voices: 4, starter: PLAITS_STARTER,
  params: [vol(defVol), ...PLAITS_MACROS],
  chain: (inst) => [chain(inst), `.gain(${inst}.vol)`],
});
const EXTRA_PRESETS = {
  supersaw: {
    label: 'Supersaw', desc: 'unison detuned saw stack',
    group: 'native', badge: 'stock', polyphony: 'poly', voices: 4,
    starter: ['c3 ~ ~ ~ eb3 ~ ~ ~ g3 ~ ~ ~ c4 ~ ~ ~'],
    params: [
      vol(0.22), cut(2400), res(2),
      { key: 'unison', label: 'unison', def: 3, min: 1, max: 7, step: 1 },
      { key: 'detune', label: 'detune', def: 0.25, min: 0, max: 0.8, step: 0.01 },
    ],
    chain: (inst) => [
      `.s('sawtooth')`,
      `.unison(${inst}.unison)`,
      `.detune(${inst}.detune)`,
      `.spread(0.7)`,
      `.gain(${inst}.vol)`,
      `.lpf(${inst}.cut)`,
      `.lpq(${inst}.res)`,
      `.attack(0.02)`,
      `.decay(0.4)`,
      `.sustain(0.6)`,
      `.release(0.3)`,
    ],
  },
  plaits_va: plaitsDef('plaits_va', 'Plaits · Virtual Analog', 'Plaits-inspired native VA macro voice', 0.32, (inst) =>
    `.s('sawtooth').unison(2).detune(${inst}.harmonics.mul(0.4)).lpf(${inst}.timbre.mul(5000).add(300)).lpq(${inst}.morph.mul(8).add(0.5)).attack(0.004).decay(0.3).sustain(0.6).release(0.2)`),
  plaits_fm: plaitsDef('plaits_fm', 'Plaits · FM', 'Plaits-inspired native FM sine voice', 0.3, (inst) =>
    `.s('sine').fmi(${inst}.harmonics.mul(14).add(0.5)).fmh(${inst}.morph.mul(5).add(1)).lpf(${inst}.timbre.mul(4000).add(500)).lpq(1).attack(0.004).decay(0.3).sustain(0.55).release(0.2)`),
  plaits_additive: plaitsDef('plaits_additive', 'Plaits · Additive', 'Plaits-inspired native additive/saw partials', 0.28, (inst) =>
    `.s('sawtooth').partials(${inst}.harmonics.mul(28).add(4)).lpf(${inst}.timbre.mul(5000).add(400)).lpq(${inst}.morph.mul(5)).attack(0.004).decay(0.25).sustain(0.5).release(0.2)`),
  plaits_noise: plaitsDef('plaits_noise', 'Plaits · Noise', 'Plaits-inspired native filtered noise', 0.22, (inst) =>
    `.s('white').hpf(${inst}.harmonics.mul(500).add(100)).bpf(${inst}.timbre.mul(4000).add(300)).bpq(${inst}.morph.mul(10).add(1)).decay(0.12).sustain(0)`),
  plaits_wave: plaitsDef('plaits_wave', 'Plaits · Waveshaping', 'Plaits-inspired waveshaping voice', 0.28, (inst) =>
    `.s('sawtooth').partials(${inst}.harmonics.mul(24).add(4)).fmi(${inst}.timbre.mul(2)).lpf(${inst}.timbre.mul(4000).add(600)).lpq(${inst}.morph.mul(4)).attack(0.004).decay(0.28).sustain(0.5).release(0.18)`),
  plaits_swarm: plaitsDef('plaits_swarm', 'Plaits · Swarm', 'Plaits-inspired wide unison swarm', 0.18, (inst) =>
    `.s('sawtooth').unison(7).detune(${inst}.harmonics.mul(0.5)).lpf(${inst}.timbre.mul(5000).add(400)).lpq(${inst}.morph.mul(4)).attack(0.02).decay(0.4).sustain(0.6).release(0.3)`),
  plaits_chord: plaitsDef('plaits_chord', 'Plaits · Chord', 'Plaits-inspired chord voice (chords in the notes)', 0.24, (inst) =>
    `.s('sawtooth').unison(2).detune(${inst}.timbre.mul(0.3)).lpf(${inst}.harmonics.mul(4000).add(400)).lpq(${inst}.morph.mul(6)).attack(0.01).decay(0.35).sustain(0.55).release(0.25)`),
  plaits_vcf: plaitsDef('plaits_vcf', 'Plaits · Virtual Analog VCF', 'Plaits-inspired resonant VCF voice', 0.28, (inst) =>
    `.s('sawtooth').unison(2).detune(${inst}.harmonics.mul(0.4)).lpf(${inst}.timbre.mul(5000).add(200)).lpq(${inst}.morph.mul(12).add(1)).attack(0.004).decay(0.3).sustain(0.5).release(0.2)`),
  plaits_phase: plaitsDef('plaits_phase', 'Plaits · Phase Distortion', 'Plaits-inspired phase distortion voice', 0.26, (inst) =>
    `.s('sine').fmi(${inst}.timbre.mul(6)).fmh(${inst}.morph.mul(4).add(0.5)).lpf(${inst}.harmonics.mul(3000).add(500)).lpq(2).attack(0.004).decay(0.3).sustain(0.55).release(0.2)`),
  plaits_six_a: plaitsDef('plaits_six_a', 'Plaits · Six-Op FM A', 'Plaits-inspired 6-op FM voice A', 0.26, (inst) =>
    `.s('sine').fmi(${inst}.harmonics.mul(24)).fmh(${inst}.morph.mul(5).add(1)).lpf(${inst}.timbre.mul(4000).add(500)).lpq(1.5).attack(0.004).decay(0.3).sustain(0.55).release(0.2)`),
  plaits_six_b: plaitsDef('plaits_six_b', 'Plaits · Six-Op FM B', 'Plaits-inspired 6-op FM voice B', 0.26, (inst) =>
    `.s('sine').fmi(${inst}.harmonics.mul(24)).fmh(${inst}.morph.mul(5).add(2)).lpf(${inst}.timbre.mul(4000).add(500)).lpq(1.5).attack(0.004).decay(0.3).sustain(0.55).release(0.2)`),
  plaits_six_c: plaitsDef('plaits_six_c', 'Plaits · Six-Op FM C', 'Plaits-inspired 6-op FM voice C', 0.26, (inst) =>
    `.s('sine').fmi(${inst}.harmonics.mul(24)).fmh(${inst}.morph.mul(5).add(3)).lpf(${inst}.timbre.mul(4000).add(500)).lpq(1.5).attack(0.004).decay(0.3).sustain(0.55).release(0.2)`),
  plaits_string_machine: plaitsDef('plaits_string_machine', 'Plaits · String Machine', 'Plaits-inspired string machine voice', 0.24, (inst) =>
    `.s('sawtooth').unison(3).detune(${inst}.harmonics.mul(0.5)).lpf(${inst}.timbre.mul(4000).add(400)).lpq(${inst}.morph.mul(5)).attack(0.01).decay(0.4).sustain(0.6).release(0.3)`),
  plaits_chip: plaitsDef('plaits_chip', 'Plaits · Chiptune', 'Plaits-inspired chiptune square voice', 0.24, (inst) =>
    `.s('square').lpf(${inst}.timbre.mul(4000).add(300)).lpq(${inst}.morph.mul(8)).decay(${inst}.harmonics.mul(0.3).add(0.03)).sustain(0.1).release(0.05)`),
  acid303: {
    label: 'Acid 303 (worklet)', desc: 'Kabel .worklet() 303 voice kit — stock-compatible source',
    group: 'worklet', badge: 'worklet', polyphony: 'mono', voices: 1,
    starter: ['c3 ~ c3 ~ eb3 ~ c3 ~ g3 ~ c3 ~ bb3 ~ c3 ~'],
    sources: { ACID303_SRC: ACID_SRC },
    params: [
      vol(0.5),
      { key: 'wave', label: 'Wave', def: 0, min: 0, max: 1, step: 1, options: ['Saw', 'Square'] },
      { key: 'cut', label: 'Cutoff', def: 560, min: 50, max: 4200, step: 10 },
      { key: 'res', label: 'Resonance', def: 11, min: 0, max: 26, step: 0.1 },
      { key: 'env', label: 'Env amount', def: 0.65, min: 0, max: 1, step: 0.01 },
      { key: 'dec', label: 'Decay', def: 0.22, min: 0.02, max: 1.2, step: 0.01 },
      { key: 'accent', label: 'Accent amount', def: 0.5, min: 0, max: 1, step: 0.01 },
      { key: 'drive', label: 'Drive', def: 0.25, min: 0, max: 1, step: 0.01 },
      { key: 'attack', label: 'Attack', def: 0.003, min: 0.001, max: 0.08, step: 0.001 },
      { key: 'rel', label: 'Release', def: 0.08, min: 0.01, max: 0.8, step: 0.01 },
      { key: 'sub', label: 'Sub', def: 0.4, min: 0, max: 1, step: 0.01 },
      { key: 'bass', label: 'Bass comp', def: 0.45, min: 0, max: 1, step: 0.01 },
      { key: 'muffler', label: 'Muffler', def: 0.3, min: 0, max: 1, step: 0.01 },
      { key: 'accDecay', label: 'Accent decay', def: 0.28, min: 0, max: 1, step: 0.01 },
      { key: 'slop', label: 'Slop (cents)', def: 3, min: 0, max: 15, step: 0.5 },
      { key: 'cutJitter', label: 'Cut jitter', def: 50, min: 0, max: 400, step: 5 },
      { key: 'beef', label: 'Beef', def: 0.3, min: 0, max: 1, step: 0.01 },
      { key: 'room', label: 'Room', def: 0.12, min: 0, max: 1, step: 0.01 },
      { key: 'delay', label: 'Delay', def: 0.18, min: 0, max: 1, step: 0.01 },
    ],
    chain: (inst) => [
      `.worklet(ACID303_SRC, ${inst}.wave, ${inst}.cut, ${inst}.res, ${inst}.env, ${inst}.dec, ${inst}.accent, ${inst}.drive, ${inst}.attack, ${inst}.rel, ${inst}.sub, ${inst}.bass, ${inst}.muffler, ${inst}.accDecay, rand.range(${inst}.slop.mul(-1), ${inst}.slop), rand.range(${inst}.cutJitter.mul(-1), ${inst}.cutJitter), ${inst}.beef, 0)`,
      `.room(${inst}.room).delay(${inst}.delay).gain(${inst}.vol)`,
    ],
  },
  bia: {
    label: 'BIA lite (worklet)', desc: 'Kabel .worklet() BIA voice kit — Skin/Liquid/Metal',
    group: 'worklet', badge: 'worklet', polyphony: 'mono', voices: 1,
    starter: ['c2 ~ ~ c2 ~ eb2 ~ ~ g2 ~ ~ ~ bb1 ~ ~ ~'],
    sources: { BIA_SRC },
    params: [
      vol(0.55),
      { key: 'attack', label: 'Attack', def: 0.003, min: 0.001, max: 0.2, step: 0.001 },
      { key: 'decay', label: 'Decay', def: 0.32, min: 0.01, max: 1.5, step: 0.01 },
      { key: 'morph', label: 'Morph', def: 0.55, min: 0, max: 1, step: 0.01 },
      { key: 'fold', label: 'Fold', def: 0.35, min: 0, max: 1, step: 0.01 },
      { key: 'harm', label: 'Harmonic', def: 0.55, min: 0, max: 1, step: 0.01 },
      { key: 'spread', label: 'Spread', def: 0.35, min: 0, max: 1, step: 0.01 },
      { key: 'noise', label: 'Noise', def: 0.08, min: 0, max: 1, step: 0.01 },
      { key: 'penv', label: 'Pitch env', def: 0.55, min: 0, max: 1, step: 0.01 },
      { key: 'mode', label: 'Mode', def: 0, min: 0, max: 2, step: 1, options: ['Skin', 'Liquid', 'Metal'] },
      { key: 'cut', label: 'Cutoff', def: 2600, min: 50, max: 9000, step: 50 },
      { key: 'res', label: 'Resonance', def: 1.5, min: 0, max: 20, step: 0.1 },
      { key: 'room', label: 'Room', def: 0.12, min: 0, max: 1, step: 0.01 },
      { key: 'delay', label: 'Delay', def: 0.08, min: 0, max: 1, step: 0.01 },
    ],
    chain: (inst) => [
      `.worklet(BIA_SRC, ${inst}.attack, ${inst}.decay, ${inst}.morph, ${inst}.fold, ${inst}.harm, ${inst}.spread, ${inst}.noise, ${inst}.mode, ${inst}.penv)`,
      `.lpf(${inst}.cut).lpq(${inst}.res).room(${inst}.room).delay(${inst}.delay).gain(${inst}.vol)`,
    ],
  },
  moogd: {
    label: 'Moog Model D (worklet)', desc: '3-VCO Kabel .worklet() Model D — three Tune knobs, Glide, 24 dB ladder',
    group: 'worklet', badge: 'worklet', polyphony: 'mono', voices: 1,
    starter: ['c2 ~ c2 ~ eb2 ~ c2 ~ g2 ~ c2 ~ bb2 ~ c2 ~'],
    sources: { MODELD_SRC },
    helpers: { rigGlideRatio: MODEL_D_GLIDE_SRC },
    // Original Model D front-panel sections; emitted into the track's `UI.sections`
    // so FORM-built Moogs get the same visible grouping as the standalone tracks.
    sections: [
      { title: 'Oscillator bank', columns: [
        { title: 'VCO 1', items: ['o1oct', 'o1wave', 't1'] },
        { title: 'VCO 2', items: ['o2oct', 'o2wave', 't2'] },
        { title: 'VCO 3', items: ['o3oct', 'o3wave', 't3'] },
      ] },
      { title: 'Mixer', items: ['o1lev', 'o2lev', 'o3lev', 'noise'] },
      { title: 'Filter', items: ['cut', 'res', 'env'] },
      { title: 'Filter contour', items: ['fatt', 'fdec', 'fsus', 'frel'] },
      { title: 'Loudness contour', items: ['atk', 'dec', 'sus', 'rel'] },
      { title: 'Controllers', items: ['glide', 'vol'] },
    ],
    // Controls follow the original Model D front panel: Controllers (Glide),
    // Oscillator bank (wave / range / tune per VCO), Mixer (3 osc + Noise),
    // Filter (Cutoff / Emphasis / Amount of Contour + contour ADSR),
    // Loudness contour (ADSR). No delay, reverb, drive, fanchor, LFO or pitch
    // envelope — those are added separately in the FX rack when needed.
    params: [
      vol(0.55),
      { key: 'glide', label: 'Glide', def: 0.06, min: 0, max: 0.5, step: 0.005 },
      { key: 'o1wave', label: 'Osc 1 wave', def: 0, min: 0, max: 2, step: 1, options: ['Saw', 'Square', 'Tri'] },
      { key: 'o1oct', label: 'Osc 1 range', def: 1, min: 0, max: 2, step: 1, options: ["16'", "8'", "4'"] },
      { key: 't1', label: 'Osc 1 tune', def: -6, min: -50, max: 50, step: 1 },
      { key: 'o2wave', label: 'Osc 2 wave', def: 0, min: 0, max: 2, step: 1, options: ['Saw', 'Square', 'Tri'] },
      { key: 'o2oct', label: 'Osc 2 range', def: 1, min: 0, max: 2, step: 1, options: ["16'", "8'", "4'"] },
      { key: 't2', label: 'Osc 2 tune', def: 0, min: -50, max: 50, step: 1 },
      { key: 'o3wave', label: 'Osc 3 wave', def: 0, min: 0, max: 2, step: 1, options: ['Saw', 'Square', 'Tri'] },
      { key: 'o3oct', label: 'Osc 3 range', def: 0, min: 0, max: 2, step: 1, options: ["16'", "8'", "4'"] },
      { key: 't3', label: 'Osc 3 tune', def: 7, min: -50, max: 50, step: 1 },
      { key: 'o1lev', label: 'Osc 1 level', def: 0.8, min: 0, max: 1, step: 0.01 },
      { key: 'o2lev', label: 'Osc 2 level', def: 0.65, min: 0, max: 1, step: 0.01 },
      { key: 'o3lev', label: 'Osc 3 level', def: 0.4, min: 0, max: 1, step: 0.01 },
      { key: 'noise', label: 'Noise', def: 0.03, min: 0, max: 0.5, step: 0.01 },
      // Cutoff is a 0..1 audio-taper pot: 30 Hz .. 15.3 kHz over 9 octaves so
      // the whole knob travel is musically even (like the original log pot).
      { key: 'cut', label: 'Cutoff (Hz)', def: 0.545, min: 0, max: 1, step: 0.005,
        format: (v) => String(Math.round(30 * Math.pow(2, Math.max(0, Math.min(1, Number(v))) * 9))) },
      { key: 'res', label: 'Emphasis', def: 3, min: 0, max: 20, step: 0.5 },
      { key: 'env', label: 'Amount of contour', def: 3, min: 0, max: 8, step: 0.1 },
      { key: 'fatt', label: 'Filter attack', def: 0.005, min: 0.001, max: 0.5, step: 0.001 },
      { key: 'fdec', label: 'Filter decay', def: 0.3, min: 0.01, max: 2, step: 0.01 },
      { key: 'fsus', label: 'Filter sustain', def: 0.15, min: 0, max: 1, step: 0.01 },
      { key: 'frel', label: 'Filter release', def: 0.2, min: 0.01, max: 2, step: 0.01 },
      { key: 'atk', label: 'Attack', def: 0.005, min: 0.001, max: 0.5, step: 0.001 },
      { key: 'dec', label: 'Decay', def: 0.35, min: 0.01, max: 2, step: 0.01 },
      { key: 'sus', label: 'Sustain', def: 0.1, min: 0, max: 1, step: 0.01 },
      { key: 'rel', label: 'Release', def: 0.25, min: 0.01, max: 2, step: 0.01 },
    ],
    chain: (inst, patternId) => {
      const glide = patternId ? `rigGlideRatio(${patternId})` : 'pure(1)';
      const cutHz = `${inst}.cut.fmap((v) => 30 * Math.pow(2, Math.max(0, Math.min(1, v)) * 9))`;
      return [
        `.worklet(MODELD_SRC, ${glide}, ${inst}.glide, ${inst}.t1, ${inst}.t2, ${inst}.t3, ${inst}.noise, ${inst}.atk, ${inst}.dec, ${inst}.sus, ${inst}.rel, ${inst}.o1wave, ${inst}.o2wave, ${inst}.o3wave, ${inst}.o1oct, ${inst}.o2oct, ${inst}.o3oct, ${inst}.o1lev, ${inst}.o2lev, ${inst}.o3lev)`,
        `.cutoff(${cutHz}).resonance(${inst}.res).ftype('ladder')`,
        // .fanchor defaults to 0 (unipolar positive) = Model D Amount of Contour;
        // ladder drive defaults to 0.69 (2x). No room/delay — add FX separately.
        `.lpenv(${inst}.env).lpattack(${inst}.fatt).lpdecay(${inst}.fdec).lpsustain(${inst}.fsus).lprelease(${inst}.frel)`,
        `.gain(${inst}.vol)`,
      ];
    },
  },
  plaits: {
    label: 'Plaits (WASM)', desc: 'Plaits 24-engine WASM voice — STRUDEX panel only, mono',
    group: 'wasm', badge: 'panel', panelOnly: true, polyphony: 'mono', voices: 1,
    starter: ['c3 ~ ~ ~ ~ ~ eb3 ~ ~ ~ g3 ~ ~ ~ ~ ~'],
    params: [
      vol(0.4),
      { key: 'engine', label: 'Engine', def: 0, min: 0, max: 23, step: 1, options: PLAITS_ENGINE_NAMES },
      macro('harmonics', 'harmonics', 0.5),
      macro('timbre', 'timbre', 0.5),
      macro('morph', 'morph', 0.5),
      macro('decay', 'decay', 0.35),
      macro('lpg', 'lpg', 0.65),
      macro('aux', 'aux', 0),
    ],
    chain: (inst) => [
      `.s('plaits')`,
      `.engine(${inst}.engine)`,
      `.harmonics(${inst}.harmonics)`,
      `.timbre(${inst}.timbre)`,
      `.morph(${inst}.morph)`,
      `.decay(${inst}.decay)`,
      `.lpg(${inst}.lpg)`,
      `.aux(${inst}.aux)`,
      `.gain(${inst}.vol)`,
    ],
  },
  braids: {
    label: 'Braids (WASM)', desc: 'Braids model voice — STRUDEX panel only, per-note module',
    group: 'wasm', badge: 'panel', panelOnly: true, polyphony: 'poly', voices: 2,
    starter: ['c3 ~ ~ ~ eb3 ~ ~ ~ g3 ~ ~ ~ c4 ~ ~ ~'],
    params: [
      vol(0.3),
      { key: 'model', label: 'Model', def: 0, min: 0, max: 20, step: 1, options: ['CSAW', 'Morph', 'Saw+Square', 'Sine/Tri fold', 'Buzz', 'Sync', 'Triple saw', 'Saw swarm', 'FM', 'Feedback FM', 'Vowel', 'Wavetable', 'Additive', 'Pluck', 'Noise', 'Kick', 'Hat', 'Snare', 'Dust', 'Bells', 'Toy'] },
      macro('timbre', 'timbre', 0.5),
      macro('color', 'color', 0.5),
      { key: 'coarse', label: 'Coarse', def: 0, min: -24, max: 24, step: 1 },
      { key: 'fine', label: 'Fine', def: 0, min: -50, max: 50, step: 1 },
      { key: 'fm', label: 'FM', def: 12, min: 0, max: 48, step: 0.5 },
      macro('attack', 'attack', 0.005, 0.0005, 4, 0.005),
      macro('decay', 'decay', 0.3, 0.001, 4, 0.01),
      macro('release', 'release', 0.25, 0.001, 8, 0.01),
      macro('level', 'level', 0.8, 0, 1.5, 0.01),
    ],
    chain: (inst) => [
      `.s('braids')`,
      `.w_model(${inst}.model)`,
      `.w_timbre(${inst}.timbre)`,
      `.w_color(${inst}.color)`,
      `.w_coarse(${inst}.coarse)`,
      `.w_fine(${inst}.fine)`,
      `.w_fm(${inst}.fm)`,
      `.w_attack(${inst}.attack)`,
      `.w_decay(${inst}.decay)`,
      `.w_release(${inst}.release)`,
      `.w_level(${inst}.level)`,
      `.gain(${inst}.vol)`,
    ],
  },
  buchla259: {
    label: 'Buchla 259 (WASM)', desc: 'Buchla 259-inspired complex oscillator WASM — STRUDEX panel only',
    group: 'wasm', badge: 'panel', panelOnly: true, polyphony: 'poly', voices: 2,
    starter: ['c3 ~ ~ ~ g3 ~ ~ ~ c4 ~ ~ ~ bb3 ~ ~ ~'],
    params: [
      vol(0.3),
      { key: 'coarse', label: 'Coarse', def: 0, min: -24, max: 24, step: 1 },
      { key: 'fine', label: 'Fine', def: 0, min: -50, max: 50, step: 1 },
      macro('drift', 'drift', 0.1),
      { key: 'mod_ratio', label: 'Mod ratio', def: 1.5, min: 0.05, max: 16, step: 0.05 },
      { key: 'mod_freq', label: 'Mod freq', def: 4, min: 0.05, max: 8000, step: 0.05 },
      { key: 'fm_index', label: 'FM index', def: 0.5, min: 0, max: 12, step: 0.01 },
      macro('timbre', 'timbre', 0.5),
      { key: 'order', label: 'Order', def: 0.5, min: 0, max: 1, step: 0.01 },
      macro('symmetry', 'symmetry', 0.5),
      macro('shape', 'shape', 0.5),
      { key: 'mod_wave', label: 'Mod wave', def: 0, min: 0, max: 3, step: 1, options: ['Sine', 'Triangle', 'Square', 'Saw'] },
      { key: 'lpg_mode', label: 'LPG', def: 3, min: 0, max: 3, step: 1, options: ['Off', 'VCA', 'Low pass', 'VCA + LP'] },
      { key: 'lpg_decay', label: 'LPG decay', def: 0.4, min: 0.001, max: 4, step: 0.01 },
      macro('lpg_bright', 'lpg bright', 0.5),
      macro('level', 'level', 0.8, 0, 1.5, 0.01),
    ],
    chain: (inst) => [
      `.s('buchla259')`,
      `.w_coarse(${inst}.coarse)`,
      `.w_fine(${inst}.fine)`,
      `.w_drift(${inst}.drift)`,
      `.w_mod_ratio(${inst}.mod_ratio)`,
      `.w_mod_freq(${inst}.mod_freq)`,
      `.w_fm_index(${inst}.fm_index)`,
      `.w_timbre(${inst}.timbre)`,
      `.w_order(${inst}.order)`,
      `.w_symmetry(${inst}.symmetry)`,
      `.w_shape(${inst}.shape)`,
      `.w_mod_wave(${inst}.mod_wave)`,
      `.w_lpg_mode(${inst}.lpg_mode)`,
      `.w_lpg_decay(${inst}.lpg_decay)`,
      `.w_lpg_bright(${inst}.lpg_bright)`,
      `.w_level(${inst}.level)`,
      `.gain(${inst}.vol)`,
    ],
  },
  akkord: {
    label: 'Akkord (WASM)', desc: 'Dub chord voice — one note plays a whole chord, STRUDEX panel only',
    group: 'wasm', badge: 'panel', panelOnly: true, polyphony: 'poly', voices: 2,
    starter: ['c3 ~ ~ ~ eb3 ~ ~ ~ g3 ~ ~ ~ c4 ~ ~ ~'],
    params: [
      vol(0.3),
      { key: 'chord', label: 'Chord', def: 1, min: 0, max: 8, step: 1, options: ['min', 'm7', 'm9', '7sus4', 'maj7', 'm11', '5th', 'maj', 'single'] },
      { key: 'inversion', label: 'Inversion', def: 0, min: 0, max: 4, step: 1 },
      { key: 'detune', label: 'Detune', def: 9, min: 0, max: 40, step: 0.1 },
      macro('pulse', 'Saw > pulse', 0.4),
      macro('sub', 'Sub', 0.25),
      macro('harm', 'Harmonics', 0.35),
      { key: 'cutoff', label: 'Cutoff', def: 500, min: 50, max: 12000, step: 10 },
      macro('resonance', 'Resonance', 0.35),
      macro('env_amt', 'Env amount', 0.5),
      { key: 'fdecay', label: 'Filter decay', def: 0.22, min: 0.02, max: 2, step: 0.01 },
      macro('ladder', 'Echo ladder', 0.5),
      { key: 'ladder_step', label: 'Ladder step', def: 0.333, min: 0.02, max: 1, step: 0.001 },
      macro('lfo', 'Filter LFO', 0.15),
      macro('attack', 'Attack', 0.004, 0.001, 2, 0.001),
      { key: 'decay', label: 'Decay', def: 0.5, min: 0.02, max: 4, step: 0.01 },
      macro('sustain', 'Sustain', 0.25),
      { key: 'release', label: 'Release', def: 0.6, min: 0.02, max: 6, step: 0.01 },
      macro('drive', 'Drive', 0.25),
      macro('level', 'Level', 0.9, 0, 1.5, 0.01),
    ],
    chain: (inst) => [
      `.s('akkord')`,
      `.w_chord(${inst}.chord)`,
      `.w_inversion(${inst}.inversion)`,
      `.w_detune(${inst}.detune)`,
      `.w_pulse(${inst}.pulse)`,
      `.w_sub(${inst}.sub)`,
      `.w_harm(${inst}.harm)`,
      `.w_cutoff(${inst}.cutoff)`,
      `.w_resonance(${inst}.resonance)`,
      `.w_env_amt(${inst}.env_amt)`,
      `.w_fdecay(${inst}.fdecay)`,
      `.w_ladder(${inst}.ladder)`,
      `.w_ladder_step(${inst}.ladder_step)`,
      `.w_lfo(${inst}.lfo)`,
      `.w_attack(${inst}.attack)`,
      `.w_decay(${inst}.decay)`,
      `.w_sustain(${inst}.sustain)`,
      `.w_release(${inst}.release)`,
      `.w_drive(${inst}.drive)`,
      `.w_level(${inst}.level)`,
      `.gain(${inst}.vol)`,
    ],
  },
  morph: {
    label: 'Morph Wave (WASM)', desc: 'Wavetable morph voice — STRUDEX panel only',
    group: 'wasm', badge: 'panel', panelOnly: true, polyphony: 'poly', voices: 2,
    starter: ['c3 ~ ~ ~ eb3 ~ ~ ~ g3 ~ ~ ~ bb3 ~ ~ ~'],
    params: [
      vol(0.3),
      macro('x', 'x', 0.3),
      macro('y', 'y', 0.5),
      { key: 'bank', label: 'Bank', def: 0, min: 0, max: 2, step: 1, options: ['A · Clean', 'B · Formant', 'C · Metal'] },
      macro('tilt', 'tilt', 0.5),
      { key: 'coarse', label: 'Coarse', def: 0, min: -24, max: 24, step: 1 },
      { key: 'fine', label: 'Fine', def: 0, min: -50, max: 50, step: 1 },
      macro('attack', 'attack', 0.01, 0.0005, 4, 0.005),
      macro('decay', 'decay', 0.4, 0.001, 4, 0.01),
      macro('sustain', 'sustain', 0.7),
      macro('release', 'release', 0.6, 0.001, 8, 0.01),
      macro('level', 'level', 0.8, 0, 1.5, 0.01),
      { key: 'cutoff', label: 'Cutoff', def: 8000, min: 50, max: 16000, step: 50 },
      { key: 'resonance', label: 'Resonance', def: 0.5, min: 0, max: 10, step: 0.1 },
    ],
    chain: (inst) => [
      `.s('morph')`,
      `.w_x(${inst}.x)`,
      `.w_y(${inst}.y)`,
      `.w_bank(${inst}.bank)`,
      `.w_tilt(${inst}.tilt)`,
      `.w_coarse(${inst}.coarse)`,
      `.w_fine(${inst}.fine)`,
      `.w_attack(${inst}.attack)`,
      `.w_decay(${inst}.decay)`,
      `.w_sustain(${inst}.sustain)`,
      `.w_release(${inst}.release)`,
      `.w_level(${inst}.level)`,
      `.w_cutoff(${inst}.cutoff)`,
      `.w_resonance(${inst}.resonance)`,
      `.gain(${inst}.vol)`,
    ],
  },
};

export const RIG_PRESETS = Object.fromEntries(
  Object.entries({ ...PRESET_DEFS, ...EXTRA_PRESETS }).map(([key, p]) => [key, Object.freeze({
    key,
    label: p.label,
    desc: p.desc,
    group: p.group || 'native',
    badge: p.badge || 'stock',
    panelOnly: !!p.panelOnly,
    polyphony: p.polyphony,
    voices: p.voices,
    starter: p.starter.slice(),
    params: p.params.map((x) => ({ ...x })),
    ...(p.sources ? { sources: { ...p.sources } } : {}),
    ...(p.helpers ? { helpers: { ...p.helpers } } : {}),
    ...(p.sections ? { sections: p.sections } : {}),
    chain: p.chain,
  })]),
);

const clampVoices = (v) => Math.max(1, Math.min(16, Math.round(Number(v) || 1)));

export function presetParams(presetKey) {
  return RIG_PRESETS[presetKey]?.params || RIG_PRESETS.acid.params;
}

export function defaultParams(presetKey) {
  const out = {};
  for (const p of presetParams(presetKey)) out[p.key] = p.def;
  return out;
}

const cloneBars = (bars) => (Array.isArray(bars) && bars.length ? bars.map((b) => String(b)) : ['~']);

export function nextPatternId(model) {
  const pre = model.patternPrefix || 'P';
  let i = 1;
  while (model.patterns && model.patterns[`${pre}${i}`]) i++;
  return `${pre}${i}`;
}

function nextOscId(model) {
  const ids = new Set((model.oscillators || []).map((o) => o.id));
  let i = 1;
  while (ids.has(`osc${i}`)) i++;
  return `osc${i}`;
}

function uniqueOscName(model, base) {
  const names = new Set((model.oscillators || []).map((o) => o.name));
  if (!names.has(base)) return base;
  let n = 2;
  while (names.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

function uniquePatternName(model, base) {
  const names = new Set(Object.values(model.patterns || {}).map((p) => p.name));
  if (!names.has(base)) return base;
  let n = 2;
  while (names.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

export function addPattern(model, name, bars) {
  const id = nextPatternId(model);
  const pname = String(name || `Pattern ${id}`).trim() || `Pattern ${id}`;
  model.patterns[id] = { name: pname, bars: cloneBars(bars) };
  return id;
}

export function duplicatePattern(model, id) {
  const src = model.patterns[id];
  if (!src) return null;
  return addPattern(model, `${src.name} copy`, src.bars.slice());
}

export function renamePattern(model, id, name) {
  if (!model.patterns[id]) return false;
  const next = String(name || '').trim();
  if (!next) return false;
  model.patterns[id].name = next;
  return true;
}

export function removePattern(model, id) {
  if (!model.patterns[id]) return false;
  if ((model.oscillators || []).some((o) => oscLanes(o).some((l) => l.defaultPattern === id))) return false;
  for (const sec of model.form || []) {
    for (const v of Object.values(sec.cells || {})) {
      if (v === id) return false;
    }
  }
  delete model.patterns[id];
  return true;
}

export function addOscillator(model, presetKey, opts = {}) {
  const preset = RIG_PRESETS[presetKey] || RIG_PRESETS.acid;
  const id = nextOscId(model);
  const name = String(opts.name || uniqueOscName(model, preset.label)).trim() || preset.label;
  const pid = addPattern(
    model,
    opts.patternName || uniquePatternName(model, `${preset.label} line`),
    opts.bars || preset.starter,
  );
  const defaultMode = preset.polyphony === 'mono' ? 'mono' : 'poly';
  const polyphony = opts.polyphony === 'mono' || opts.polyphony === 'poly' ? opts.polyphony : defaultMode;
  const voices = polyphony === 'mono'
    ? 1
    : clampVoices(opts.voices ?? preset.voices ?? 4);
  const osc = {
    id,
    name,
    preset: preset.key,
    defaultPattern: pid,
    lanes: [{ id: 'l1', defaultPattern: pid }],
    link: '',
    polyphony,
    voices,
    params: { ...defaultParams(preset.key), ...(opts.params || {}) },
  };
  model.oscillators.push(osc);
  return osc;
}

export function oscLanes(osc) {
  if (!osc) return [];
  if (!Array.isArray(osc.lanes) || !osc.lanes.length) {
    osc.lanes = [{ id: 'l1', defaultPattern: osc.defaultPattern || null }];
  }
  return osc.lanes;
}

export function laneCellKey(oscId, laneId) {
  return laneId === 'l1' || !laneId ? oscId : `${oscId}:${laneId}`;
}

function laneIdOf(osc, key) {
  if (key === osc.id) return 'l1';
  if (typeof key === 'string' && key.startsWith(`${osc.id}:`)) return key.slice(osc.id.length + 1);
  return '';
}

export function removeOscillator(model, id) {
  const i = (model.oscillators || []).findIndex((o) => o.id === id);
  if (i < 0) return false;
  const [removed] = model.oscillators.splice(i, 1);
  for (const sec of model.form || []) {
    if (!sec.cells) continue;
    for (const key of Object.keys(sec.cells)) {
      if (key === id || key.startsWith(`${id}:`)) delete sec.cells[key];
    }
  }
  // Voices that shared the removed owner's TONE become their own voice.
  for (const o of model.oscillators) {
    if (o.link !== id) continue;
    o.link = '';
    o.params = { ...(removed?.params || o.params) };
  }
  model.automation = (model.automation || []).filter((l) => !l.target.startsWith(`${id}.`));
  return true;
}

export function setDefaultPattern(model, oscId, patternId) {
  return setLaneDefaultPattern(model, oscId, 'l1', patternId);
}

export function setLaneDefaultPattern(model, oscId, laneId, patternId) {
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!osc) return false;
  if (patternId == null || !model.patterns[patternId]) return false;
  const lanes = oscLanes(osc);
  const lane = lanes.find((l) => l.id === laneId);
  if (!lane) return false;
  lane.defaultPattern = patternId;
  if (lane === lanes[0]) osc.defaultPattern = patternId;
  return true;
}

export function addLane(model, oscId, opts = {}) {
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!osc) return null;
  if (oscVoiceLimit(osc).polyphony === 'mono') return null;
  const lanes = oscLanes(osc);
  if (lanes.length >= 8) return null;
  const base = model.patterns[lanes[0]?.defaultPattern] || model.patterns[osc.defaultPattern];
  const pid = opts.patternId && model.patterns[opts.patternId]
    ? opts.patternId
    : addPattern(
      model,
      uniquePatternName(model, `${osc.name} lane ${lanes.length + 1}`),
      (base?.bars || ['~']).slice(),
    );
  let n = lanes.length + 1;
  const used = new Set(lanes.map((l) => l.id));
  while (used.has(`l${n}`)) n++;
  const lane = { id: `l${n}`, defaultPattern: pid };
  lanes.push(lane);
  return lane;
}

export function removeLane(model, oscId, laneId) {
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!osc) return false;
  const lanes = oscLanes(osc);
  if (laneId === 'l1' || lanes.length <= 1) return false;
  const i = lanes.findIndex((l) => l.id === laneId);
  if (i < 0) return false;
  lanes.splice(i, 1);
  const key = laneCellKey(oscId, laneId);
  for (const sec of model.form || []) {
    if (sec.cells) delete sec.cells[key];
  }
  return true;
}

export function toneOwnerOf(model, osc) {
  if (!osc?.link) return osc;
  const owner = (model.oscillators || []).find((o) => o.id === osc.link);
  if (!owner || owner === osc || owner.link || owner.preset !== osc.preset) return osc;
  return owner;
}

export function setOscToneLink(model, oscId, ownerId) {
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!osc) return false;
  const target = String(ownerId || '');
  if (!target) {
    if (osc.link) {
      const old = (model.oscillators || []).find((o) => o.id === osc.link);
      if (old) osc.params = { ...old.params };
    }
    osc.link = '';
    return true;
  }
  const owner = (model.oscillators || []).find((o) => o.id === target);
  if (!owner || owner === osc || owner.preset !== osc.preset || owner.link) return false;
  osc.link = owner.id;
  osc.params = { ...owner.params };
  // Voices that already followed this one move to the same tone owner.
  for (const o of model.oscillators) {
    if (o === osc || o === owner) continue;
    if (o.link === osc.id) {
      o.link = owner.id;
      o.params = { ...owner.params };
    }
  }
  return true;
}

export function setOscPolyphony(model, oscId, mode) {
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!osc || (mode !== 'mono' && mode !== 'poly')) return false;
  osc.polyphony = mode;
  if (mode === 'mono') {
    osc.voices = 1;
  } else if (!Number.isFinite(Number(osc.voices)) || Number(osc.voices) < 2) {
    const preset = RIG_PRESETS[osc.preset];
    osc.voices = clampVoices(preset?.voices > 1 ? preset.voices : 4);
  }
  return true;
}

export function setOscVoices(model, oscId, n) {
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!osc) return false;
  if ((osc.polyphony || 'poly') === 'mono') return false;
  const v = Number(n);
  if (!Number.isFinite(v)) return false;
  osc.voices = clampVoices(v);
  return true;
}

export function oscVoiceLimit(osc) {
  const preset = RIG_PRESETS[osc?.preset] || RIG_PRESETS.acid;
  const mode = osc?.polyphony === 'mono' || osc?.polyphony === 'poly' ? osc.polyphony : preset.polyphony;
  if (mode === 'mono') return { polyphony: 'mono', voices: 1 };
  return {
    polyphony: 'poly',
    voices: clampVoices(osc?.voices ?? preset.voices ?? 4),
  };
}

function isOuterBracketPair(text) {
  if (!text.startsWith('[') || !text.endsWith(']')) return false;
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') { quote = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) return i === text.length - 1;
    }
  }
  return false;
}

function splitTopLevelComma(text) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') { quote = c; continue; }
    if (c === '[' || c === '(' || c === '{' || c === '<') depth++;
    else if (c === ']' || c === ')' || c === '}' || c === '>') depth = Math.max(0, depth - 1);
    else if (c === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

// Limit simultaneous chord layers of a phrase bar: mono keeps 1 layer, a poly
// voice keeps up to `voices`. Handles the `[layer0, layer1, ...]` form written
// by the phrase editor (including one preserved outer `[ ... ]` wrapper).
export function limitChordLayers(text, maxLayers) {
  const max = Math.max(1, Math.round(Number(maxLayers) || 1));
  const go = (raw) => {
    const t = String(raw).trim();
    if (!t) return raw;
    const wrapped = isOuterBracketPair(t);
    const inner = wrapped ? t.slice(1, -1) : t;
    const parts = splitTopLevelComma(inner);
    if (parts.length > 1) {
      if (parts.length <= max) return t;
      const kept = parts.slice(0, max).map((p) => p.trim());
      if (!wrapped) return max === 1 ? kept[0] : kept.join(', ');
      return `[${kept.join(', ')}]`;
    }
    if (wrapped) {
      const sub = go(inner);
      return sub === inner ? t : `[${sub}]`;
    }
    return t;
  };
  return go(String(text));
}

export function barsForVoice(bars, osc) {
  const { voices } = oscVoiceLimit(osc);
  return (bars || []).map((bar) => limitChordLayers(bar, voices));
}

export function effectivePattern(model, sec, osc, lane) {
  const lanes = oscLanes(osc);
  const l = lane || lanes[0];
  const key = laneCellKey(osc.id, l.id);
  const has = sec?.cells && Object.prototype.hasOwnProperty.call(sec.cells, key);
  const raw = has ? sec.cells[key] : (l.defaultPattern ?? osc.defaultPattern);
  if (raw == null) return null;
  return model.patterns[raw] ? raw : null;
}

export function setCell(model, sectionIndex, oscId, value) {
  return setLaneCell(model, sectionIndex, oscId, 'l1', value);
}

export function setLaneCell(model, sectionIndex, oscId, laneId, value) {
  const sec = model.form?.[sectionIndex];
  const osc = (model.oscillators || []).find((o) => o.id === oscId);
  if (!sec || !osc) return false;
  const key = laneCellKey(oscId, laneId);
  if (!sec.cells) sec.cells = {};
  if (value === undefined || value === '') {
    delete sec.cells[key];
    return true;
  }
  if (value === null) {
    sec.cells[key] = null;
    return true;
  }
  if (typeof value === 'string' && model.patterns[value]) {
    sec.cells[key] = value;
    return true;
  }
  return false;
}

export function addSection(model) {
  if (!Array.isArray(model.form)) model.form = [];
  const prev = model.form[model.form.length - 1] || null;
  let n = model.form.length + 1;
  const names = new Set(model.form.map((s) => s.name));
  while (names.has(`SEC ${n}`)) n++;
  model.form.push({
    name: `SEC ${n}`,
    bars: prev ? Math.max(1, Number(prev.bars) || 8) : 8,
    cells: prev ? { ...(prev.cells || {}) } : {},
    ...(prev?.mods && Object.keys(prev.mods).length ? { mods: cloneMods(prev.mods) } : {}),
  });
  return model.form.length - 1;
}

export function splitSection(model, index) {
  const sec = model.form?.[index];
  if (!sec) return -1;
  const bars = Math.max(1, Math.round(Number(sec.bars) || 1));
  if (bars < 2) return -1;
  const left = Math.floor(bars / 2);
  const right = bars - left;
  const next = {
    name: `${sec.name} 2`,
    bars: right,
    cells: { ...(sec.cells || {}) },
    ...(sec.mods && Object.keys(sec.mods).length ? { mods: cloneMods(sec.mods) } : {}),
  };
  sec.bars = left;
  model.form.splice(index + 1, 0, next);
  return index + 1;
}

export function removeSection(model, index) {
  if (!Array.isArray(model.form) || model.form.length <= 1) return false;
  if (index < 0 || index >= model.form.length) return false;
  model.form.splice(index, 1);
  return true;
}

export function setSectionMeta(model, index, meta = {}) {
  const sec = model.form?.[index];
  if (!sec) return false;
  if (meta.name !== undefined) {
    const name = String(meta.name).trim();
    if (name) sec.name = name;
  }
  if (meta.bars !== undefined) {
    const bars = Math.round(Number(meta.bars));
    if (Number.isFinite(bars) && bars >= 1) sec.bars = bars;
  }
  return true;
}

function cloneMods(mods) {
  const out = {};
  for (const [id, ov] of Object.entries(mods || {})) out[id] = { ...(ov || {}) };
  return out;
}

// ── complex modules (drummers / generators) ──────────────────────

function nextModuleId(model) {
  const used = new Set((model.modules || []).map((m) => m.id));
  let i = 1;
  while (used.has(`mod${i}`)) i++;
  return `mod${i}`;
}

export function addModule(model, spec) {
  if (!Array.isArray(model.modules)) model.modules = [];
  const mod = {
    id: nextModuleId(model),
    call: String(spec.call),
    name: String(spec.name || spec.title || spec.call),
    label: String(spec.label || ''),
    params: {},
    ranges: {},
  };
  for (const p of spec.params || []) {
    mod.params[p.key] = Number(p.def);
    mod.ranges[p.key] = [Number(p.min), Number(p.max), Number(p.step)];
  }
  model.modules.push(mod);
  for (const sec of model.form || []) {
    if (!sec.cells) sec.cells = {};
    sec.cells[mod.id] = true;
  }
  return mod;
}

export function removeModule(model, id) {
  const i = (model.modules || []).findIndex((m) => m.id === id);
  if (i < 0) return false;
  model.modules.splice(i, 1);
  for (const sec of model.form || []) {
    if (sec.cells) delete sec.cells[id];
    if (sec.mods && Object.prototype.hasOwnProperty.call(sec.mods, id)) {
      delete sec.mods[id];
      if (!Object.keys(sec.mods).length) delete sec.mods;
    }
  }
  model.automation = (model.automation || []).filter((l) => !l.target.startsWith(`${id}.`));
  return true;
}

export function setModulePresence(model, sectionIndex, modId, on) {
  const sec = model.form?.[sectionIndex];
  if (!sec || !(model.modules || []).some((m) => m.id === modId)) return false;
  if (!sec.cells) sec.cells = {};
  sec.cells[modId] = !!on;
  return true;
}

function moduleOf(model, modId) {
  return (model.modules || []).find((m) => m.id === modId) || null;
}

export function effectiveModulePresence(model, sec, modId) {
  if (!sec?.cells || !Object.prototype.hasOwnProperty.call(sec.cells, modId)) return true;
  return !!sec.cells[modId];
}

export function setModuleParam(model, modId, param, value) {
  const mod = moduleOf(model, modId);
  if (!mod || !Object.prototype.hasOwnProperty.call(mod.params, param)) return false;
  const n = Number(value);
  if (!Number.isFinite(n)) return false;
  mod.params[param] = n;
  return true;
}

export function setModuleOverride(model, sectionIndex, modId, param, value) {
  const sec = model.form?.[sectionIndex];
  const mod = moduleOf(model, modId);
  if (!sec || !mod || !Object.prototype.hasOwnProperty.call(mod.params, param)) return false;
  const clear = value === undefined || value === '';
  if (clear) {
    const ov = sec.mods?.[modId];
    if (!ov || !Object.prototype.hasOwnProperty.call(ov, param)) return true;
    delete ov[param];
    if (!Object.keys(ov).length) delete sec.mods[modId];
    if (sec.mods && !Object.keys(sec.mods).length) delete sec.mods;
    return true;
  }
  const n = value === null ? null : Number(value);
  if (n !== null && !Number.isFinite(n)) return false;
  if (!sec.mods) sec.mods = {};
  if (!sec.mods[modId]) sec.mods[modId] = {};
  sec.mods[modId][param] = n;
  return true;
}

export function effectiveModuleParam(model, sectionIndex, modId, param) {
  const mod = moduleOf(model, modId);
  if (!mod || !Object.prototype.hasOwnProperty.call(mod.params, param)) return 0;
  const base = Number(mod.params[param]);
  let state = base;
  const last = Math.max(0, Math.min(sectionIndex, (model.form || []).length - 1));
  for (let i = 0; i <= last; i++) {
    const ov = model.form?.[i]?.mods?.[modId];
    if (!ov || !Object.prototype.hasOwnProperty.call(ov, param)) continue;
    if (ov[param] === null) state = base;
    else if (Number.isFinite(Number(ov[param]))) state = Number(ov[param]);
  }
  return state;
}

export function rigParamTargets(model) {
  const out = [];
  for (const osc of model.oscillators || []) {
    if (toneOwnerOf(model, osc) !== osc) continue; // linked voices share the owner's tone
    const preset = RIG_PRESETS[osc.preset] || RIG_PRESETS.acid;
    for (const p of preset.params) {
      out.push({
        target: `${osc.id}.${p.key}`,
        id: osc.id,
        param: p.key,
        kind: 'oscillator',
        label: `${osc.name} · ${p.label || p.key}`,
      });
    }
  }
  for (const mod of model.modules || []) {
    for (const key of Object.keys(mod.params || {})) {
      out.push({
        target: `${mod.id}.${key}`,
        id: mod.id,
        param: key,
        kind: 'module',
        label: `${mod.name} · ${key}`,
      });
    }
  }
  return out;
}

// Lane view of RIG.automation for the unified yellow-lines automation editor
// (#autolist): same shape the native `const AUTOMATION` lanes use (path / points
// / step / off / anchors), plus a readable label such as `vol (osc1.vol)` and
// source: 'rig' so the editor knows to write back through the RIG model.
export function rigAutomationLanes(model) {
  const targets = new Map(rigParamTargets(model).map((t) => [t.target, t]));
  return (model?.automation || []).map((lane) => {
    const t = targets.get(lane.target);
    return {
      path: String(lane.target),
      label: t ? `${t.param} (${t.target})` : String(lane.target),
      points: cleanAutomationPoints(lane.points).map((p) => [p[0], p[1]]),
      anchors: null,
      absolute: false,
      off: !!lane.off,
      step: !!lane.step,
      source: 'rig',
    };
  });
}

function cleanAutomationPoints(points) {
  const arr = [];
  for (const p of Array.isArray(points) ? points : []) {
    if (!Array.isArray(p) || p.length < 2) continue;
    const bar = Number(p[0]);
    const value = Number(p[1]);
    if (!Number.isFinite(bar) || !Number.isFinite(value)) continue;
    arr.push([Math.max(0, bar), value]);
  }
  arr.sort((a, b) => a[0] - b[0]);
  return arr;
}

export function addAutomation(model, target, points) {
  if (!Array.isArray(model.automation)) model.automation = [];
  const valid = new Set(rigParamTargets(model).map((t) => t.target));
  if (!valid.has(target)) return null;
  if (model.automation.some((l) => l.target === target)) return null;
  const lane = {
    target,
    points: cleanAutomationPoints(points && points.length ? points : [[0, 1]]),
    step: false,
    off: false,
  };
  model.automation.push(lane);
  return lane;
}

export function removeAutomation(model, target) {
  const i = (model.automation || []).findIndex((l) => l.target === target);
  if (i < 0) return false;
  model.automation.splice(i, 1);
  return true;
}

export function setAutomationPoints(model, target, points) {
  const lane = (model.automation || []).find((l) => l.target === target);
  if (!lane) return false;
  lane.points = cleanAutomationPoints(points);
  return true;
}

export function setAutomationFlag(model, target, key, on) {
  if (key !== 'step' && key !== 'off') return false;
  const lane = (model.automation || []).find((l) => l.target === target);
  if (!lane) return false;
  lane[key] = !!on;
  return true;
}

export function starterRig() {
  const model = {
    header: '// hip-hop · NEW TRACK · FORM\n// Built with the FORM panel: oscillators → patterns → sections.',
    bpm: 100,
    oscillators: [],
    patterns: {},
    modules: [],
    automation: [],
    form: [
      { name: 'A', bars: 8, cells: {} },
      { name: 'B', bars: 8, cells: {} },
    ],
  };
  addOscillator(model, 'acid', { name: 'Acid' });
  return model;
}

// A blank live session: one bar of form, no instruments. The panel keeps the
// timeline hidden until the form grows past a single bar.
export function starterLiveRig() {
  return {
    header: '// live session · NEW LIVE SESSION\n// One-bar form, no instruments — add instruments from the TONE panel.',
    bpm: 100,
    oscillators: [],
    patterns: {},
    modules: [],
    automation: [],
    form: [
      { name: 'A', bars: 1, cells: {} },
    ],
  };
}

// ── JS literal helpers ────────────────────────────────────────────

function skipString(src, i, quote) {
  i++;
  while (i < src.length) {
    if (src[i] === '\\') { i += 2; continue; }
    if (quote === '`' && src[i] === '$' && src[i + 1] === '{') {
      i += 2;
      let depth = 1;
      while (i < src.length && depth > 0) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        i++;
      }
      continue;
    }
    if (src[i] === quote) return i + 1;
    i++;
  }
  return i;
}

function skipCommentOrString(src, i, state) {
  if (state.quote) {
    const next = skipString(src, i, state.quote);
    return { i: next, quote: null };
  }
  if (state.lineComment) {
    if (src[i] === '\n') return { i: i + 1, lineComment: false };
    return { i: i + 1, lineComment: true };
  }
  if (state.blockComment) {
    if (src[i] === '*' && src[i + 1] === '/') return { i: i + 2, blockComment: false };
    return { i: i + 1, blockComment: true };
  }
  const c = src[i];
  if (c === '/' && src[i + 1] === '/') return { i: i + 2, lineComment: true };
  if (c === '/' && src[i + 1] === '*') return { i: i + 2, blockComment: true };
  if (c === "'" || c === '"' || c === '`') return { i: i + 1, quote: c };
  return null;
}

// Find the balanced literal starting at `open` ({ or [) and return end index.
function balancedEnd(src, open) {
  const startCh = src[open];
  const closeCh = startCh === '{' ? '}' : startCh === '[' ? ']' : startCh === '(' ? ')' : '';
  if (!closeCh) return -1;
  let depth = 0;
  const state = { quote: null, lineComment: false, blockComment: false };
  for (let i = open; i < src.length;) {
    const handled = skipCommentOrString(src, i, state);
    if (handled) { i = handled.i; continue; }
    const c = src[i];
    if (c === startCh) depth++;
    else if (c === closeCh) {
      depth--;
      if (depth === 0) return i + 1;
    }
    i++;
  }
  return -1;
}

function evalLiteral(text, name) {
  try {
    return Function(`"use strict"; return (${text});`)();
  } catch (err) {
    throw new Error(`${name} literal: ${err.message}`);
  }
}

function getConstLiteral(src, name, openCh = '{') {
  const re = new RegExp(`(?:^|\\n)\\s*(?:const|let|var)\\s+${name}\\s*=\\s*`);
  const m = re.exec(src);
  if (!m) return null;
  let i = m.index + m[0].length;
  while (i < src.length && /\s/.test(src[i])) i++;
  if (src[i] !== openCh) return null;
  const end = balancedEnd(src, i);
  if (end < 0) return null;
  return { start: i, end, text: src.slice(i, end), after: end };
}

function unquoteLeadingHeader(src) {
  const lines = src.split('\n');
  const out = [];
  for (const line of lines) {
    if (/^\s*(\/\/.*)?$/.test(line)) out.push(line);
    else break;
  }
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.join('\n');
}

function extractPatternBars(src) {
  const out = {};
  const re = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*phrase\s*\(/g;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] !== '[') continue;
    const end = balancedEnd(src, i);
    if (end < 0) continue;
    try {
      const arr = evalLiteral(src.slice(i, end), `phrase ${m[1]}`);
      if (Array.isArray(arr)) out[m[1]] = arr.map((x) => String(x));
    } catch {}
  }
  return out;
}

function extractInstrumentParams(src) {
  const block = getConstLiteral(src, 'instruments', '{');
  if (!block) return {};
  const out = {};
  const body = block.text;
  const keyRe = /\b([A-Za-z_$][\w$]*)\s*:\s*\{/g;
  let m;
  while ((m = keyRe.exec(body))) {
    const open = body.indexOf('{', m.index + m[0].length - 1);
    const end = balancedEnd(body, open);
    if (end < 0) continue;
    const obj = body.slice(open, end);
    const params = {};
    const sliderRe = /\b([A-Za-z_$][\w$]*)\s*:\s*slider\s*\(\s*(-?(?:\d+\.?\d*|\.\d+))/g;
    let sm;
    while ((sm = sliderRe.exec(obj))) params[sm[1]] = Number(sm[2]);
    if (Object.keys(params).length) out[m[1]] = params;
    keyRe.lastIndex = open + 1;
  }
  return out;
}

function splitObjectEntries(text) {
  const inner = text.slice(1, -1);
  const out = [];
  let start = 0;
  let depth = 0;
  const state = { quote: null, lineComment: false, blockComment: false };
  for (let i = 0; i < inner.length;) {
    const handled = skipCommentOrString(inner, i, state);
    if (handled) { i = handled.i; continue; }
    const c = inner[i];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth = Math.max(0, depth - 1);
    else if (c === ',' && depth === 0) {
      const part = inner.slice(start, i).trim();
      if (part) out.push(part);
      start = i + 1;
    }
    i++;
  }
  const tail = inner.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

function findHelperCallBodies(src, call) {
  const bodies = [];
  const re = new RegExp(`\\b${call}\\s*\\(\\s*\\{`, 'g');
  let m;
  while ((m = re.exec(src))) {
    const open = src.indexOf('{', m.index + m[0].length - 1);
    if (open < 0) continue;
    const end = balancedEnd(src, open);
    if (end < 0) continue;
    bodies.push(src.slice(open, end));
    re.lastIndex = end;
  }
  return bodies;
}

// TONE sliders inside generated helper-call options are the base values.
// Curves keep the base slider inside an arrow IIFE, so a slider token inside
// the option expression is still the base value to sync back.
function extractModuleParams(src, modules) {
  const cache = new Map();
  const counters = new Map();
  for (const mod of modules) {
    if (!cache.has(mod.call)) cache.set(mod.call, findHelperCallBodies(src, mod.call));
    const bodies = cache.get(mod.call);
    const idx = counters.get(mod.call) || 0;
    counters.set(mod.call, idx + 1);
    const body = bodies[idx];
    if (!body) continue;
    for (const entry of splitObjectEntries(body)) {
      const m = /^\s*([A-Za-z_$][\w$]*)\s*:\s*([\s\S]+)$/.exec(entry);
      if (!m) continue;
      const key = m[1];
      if (!Object.prototype.hasOwnProperty.call(mod.params, key)) continue;
      const sm = /slider\(\s*(-?(?:\d+\.?\d*|\.\d+))/.exec(m[2]);
      if (sm && Number.isFinite(Number(sm[1]))) mod.params[key] = Number(sm[1]);
    }
  }
}

function readMainDrummer(src) {
  const m = /name:\s*'Main Drummer',\s*vol:\s*slider\(\s*([-\d.]+)/.exec(String(src || ''));
  const v = m ? Number(m[1]) : NaN;
  return Number.isFinite(v) && v >= 0 && v <= 1.5 ? v : 1;
}

export function parseRig(src) {
  if (!src || !/const\s+RIG\s*=/.test(src)) return null;
  const lit = getConstLiteral(src, 'RIG', '{');
  if (!lit) return null;
  let raw;
  try {
    raw = evalLiteral(lit.text, 'RIG');
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const model = {
    header: unquoteLeadingHeader(src) || '// RIG track',
    bpm: Number.isFinite(Number(raw.bpm)) && Number(raw.bpm) > 0 ? Number(raw.bpm) : 100,
    oscillators: [],
    patterns: {},
    modules: [],
    automation: [],
    form: [],
  };
  const barsByPattern = extractPatternBars(src);
  const rawPatterns = raw.patterns && typeof raw.patterns === 'object' ? raw.patterns : {};
  for (const [id, meta] of Object.entries(rawPatterns)) {
    if (!/^[A-Za-z_$][\w$]*$/.test(id)) continue;
    model.patterns[id] = {
      name: String(meta?.name || id),
      bars: cloneBars(barsByPattern[id] || ['~']),
    };
  }
  const instrumentParams = extractInstrumentParams(src);
  const parsedDrums = normalizeDrums(raw.drums);
  if (parsedDrums) {
    model.mainDrummer = readMainDrummer(src);
    model.drums = parsedDrums;
    model.drumPatterns = {};
    syncKitParamsFromSource(src, DRUM_GROUP, model.drums);
    const kitIds = Object.keys(model.drums.instruments || {});
    for (const entry of scanDrumPhrases(src)) {
      if (!/^[A-Za-z_$][\w$]*$/.test(entry.name)) continue;
      const rawBars = {};
      for (const inst of entry.ids) {
        rawBars[inst] = entry.rows[inst].bars.map((b) => b.value);
      }
      model.drumPatterns[entry.name] = {
        bars: normalizeDrumPatternBars(rawBars, kitIds.length ? kitIds : entry.ids, entry.barCount, entry.steps),
      };
    }
    if (!model.drums.defaultPattern || !model.drumPatterns[model.drums.defaultPattern]) {
      const first = Object.keys(model.drumPatterns)[0] || null;
      if (!model.drums.defaultPattern) model.drums.defaultPattern = first;
    }
  }
  for (const o of Array.isArray(raw.oscillators) ? raw.oscillators : []) {
    if (!o || !o.id) continue;
    const id = String(o.id);
    if (!/^[A-Za-z_$][\w$]*$/.test(id)) continue;
    const preset = RIG_PRESETS[o.preset] ? o.preset : 'acid';
    const params = { ...defaultParams(preset) };
    if (o.params && typeof o.params === 'object') {
      for (const [k, v] of Object.entries(o.params)) {
        if (Number.isFinite(Number(v))) params[k] = Number(v);
      }
    }
    for (const [k, v] of Object.entries(instrumentParams[id] || {})) {
      if (Number.isFinite(v)) params[k] = v;
    }
    for (const def of presetParams(preset)) {
      if (!Number.isFinite(Number(params[def.key]))) params[def.key] = def.def;
    }
    const pids = Object.keys(model.patterns);
    const defPat = pids.includes(o.defaultPattern) ? o.defaultPattern : (pids[0] || null);
    const rawLanes = Array.isArray(o.lanes) && o.lanes.length
      ? o.lanes
      : [{ id: 'l1', defaultPattern: defPat }];
    const lanes = [];
    const seenLane = new Set();
    for (let li = 0; li < rawLanes.length; li++) {
      const rl = rawLanes[li] || {};
      let lid = String(rl.id || `l${li + 1}`);
      if (!/^[A-Za-z0-9_$]+$/.test(lid) || seenLane.has(lid)) lid = `l${li + 1}`;
      while (seenLane.has(lid)) lid += 'x';
      seenLane.add(lid);
      const lp = pids.includes(rl.defaultPattern) ? rl.defaultPattern : defPat;
      lanes.push({ id: lid, defaultPattern: lp });
    }
    if (!lanes.length) lanes.push({ id: 'l1', defaultPattern: defPat });
    const defPoly = RIG_PRESETS[preset].polyphony === 'mono' ? 'mono' : 'poly';
    const polyphony = o.polyphony === 'mono' || o.polyphony === 'poly' ? o.polyphony : defPoly;
    const voices = polyphony === 'mono' ? 1 : clampVoices(o.voices ?? RIG_PRESETS[preset].voices ?? 4);
    model.oscillators.push({
      id,
      name: String(o.name || id),
      preset,
      defaultPattern: lanes[0].defaultPattern,
      lanes,
      link: typeof o.link === 'string' ? o.link : '',
      polyphony,
      voices,
      params,
    });
  }
  // Normalize TONE links: owner must exist, have the same preset and not be
  // linked itself; linked voices share the owner's params (no own instrument).
  const oscById = new Map(model.oscillators.map((o) => [o.id, o]));
  for (const o of model.oscillators) {
    const owner = o.link ? oscById.get(o.link) : null;
    if (!owner || owner === o || owner.link || owner.preset !== o.preset) {
      o.link = '';
    }
  }
  for (const o of model.oscillators) {
    if (!o.link) continue;
    const owner = oscById.get(o.link);
    if (owner) o.params = { ...owner.params };
  }
  for (const rm of Array.isArray(raw.modules) ? raw.modules : []) {
    if (!rm || !rm.id || !rm.call) continue;
    const id = String(rm.id);
    if (!/^[A-Za-z_$][\w$]*$/.test(id)) continue;
    const params = {};
    const ranges = {};
    const rawParams = rm.params && typeof rm.params === 'object' ? rm.params : {};
    for (const [key, val] of Object.entries(rawParams)) {
      if (!/^[A-Za-z_$][\w$]*$/.test(key)) continue;
      const num = Number(val);
      params[key] = Number.isFinite(num) ? num : 0;
      const r = Array.isArray(rm.ranges?.[key]) ? rm.ranges[key] : null;
      ranges[key] = r && r.length >= 3 && r.slice(0, 3).every((x) => Number.isFinite(Number(x)))
        ? [Number(r[0]), Number(r[1]), Number(r[2])]
        : [0, 1, 0.01];
    }
    model.modules.push({
      id,
      call: String(rm.call),
      name: String(rm.name || rm.call),
      label: String(rm.label || ''),
      params,
      ranges,
    });
  }
  extractModuleParams(src, model.modules);
  const oscIds = new Set(model.oscillators.map((o) => o.id));
  const oscLaneKeys = new Set();
  for (const o of model.oscillators) {
    for (const l of oscLanes(o)) oscLaneKeys.add(laneCellKey(o.id, l.id));
  }
  const modIds = new Set(model.modules.map((m) => m.id));
  for (const s of Array.isArray(raw.form) ? raw.form : []) {
    const cells = {};
    if (s && s.cells && typeof s.cells === 'object') {
      for (const [key, val] of Object.entries(s.cells)) {
        if (oscLaneKeys.has(key)) {
          if (val === null) cells[key] = null;
          else if (typeof val === 'string' && model.patterns[val]) cells[key] = val;
        } else if (modIds.has(key) && typeof val === 'boolean') {
          cells[key] = val;
        } else if (model.drums && key === model.drums.id) {
          if (val === null) cells[key] = null;
          else if (typeof val === 'string' && model.drumPatterns[val]) cells[key] = val;
        }
      }
    }
    const sec = {
      name: String(s?.name || `SEC ${model.form.length + 1}`),
      bars: Math.max(1, Math.round(Number(s?.bars) || 8)),
      cells,
    };
    if (s?.mods && typeof s.mods === 'object') {
      const mods = {};
      for (const [mid, ovRaw] of Object.entries(s.mods)) {
        if (!modIds.has(mid) || !ovRaw || typeof ovRaw !== 'object') continue;
        const mod = moduleOf(model, mid);
        const ov = {};
        for (const [param, val] of Object.entries(ovRaw)) {
          if (!mod || !Object.prototype.hasOwnProperty.call(mod.params, param)) continue;
          if (val === null) ov[param] = null;
          else if (Number.isFinite(Number(val))) ov[param] = Number(val);
        }
        if (Object.keys(ov).length) mods[mid] = ov;
      }
      if (Object.keys(mods).length) sec.mods = mods;
    }
    model.form.push(sec);
  }
  if (!model.form.length) model.form.push({ name: 'A', bars: 8, cells: {} });
  const validTargets = new Set(rigParamTargets(model).map((t) => t.target));
  for (const lane of Array.isArray(raw.automation) ? raw.automation : []) {
    if (!lane || typeof lane.target !== 'string' || !validTargets.has(lane.target)) continue;
    if (model.automation.some((l) => l.target === lane.target)) continue;
    model.automation.push({
      target: lane.target,
      points: cleanAutomationPoints(lane.points),
      step: !!lane.step,
      off: !!lane.off,
    });
  }
  const bpmMatch = /setcpm\(\s*([0-9.]+)\s*\/\s*4\s*\)/.exec(src);
  if (bpmMatch && Number.isFinite(Number(bpmMatch[1])) && Number(bpmMatch[1]) > 0) {
    model.bpm = Number(bpmMatch[1]);
  }
  return model;
}

// ── compiler ──────────────────────────────────────────────────────

const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
const num = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return String(Math.round(n * 1e6) / 1e6);
};
const jsKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(String(k)) ? String(k) : q(k));

// JS object literal with single-quoted strings only: the stock Strudel
// transpiler auto-wraps double-quoted strings as mini-notation, so generated
// code must never use double quotes (even inside RIG metadata).
export function jsLiteral(value, pad = '') {
  const inner = pad + '  ';
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    return '[\n' + value.map((x) => inner + jsLiteral(x, inner) + ',').join('\n') + '\n' + pad + ']';
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (!entries.length) return '{}';
    return '{\n' + entries.map(([k, v]) => `${inner}${jsKey(k)}: ${jsLiteral(v, inner)},`).join('\n') + '\n' + pad + '}';
  }
  if (typeof value === 'string') return q(value);
  if (typeof value === 'number') return num(value);
  if (typeof value === 'boolean') return String(value);
  if (value === null || value === undefined) return 'null';
  return q(String(value));
}

function rigForLiteral(model) {
  return {
    bpm: model.bpm,
    oscillators: model.oscillators.map((o) => ({
      id: o.id,
      name: o.name,
      preset: o.preset,
      defaultPattern: oscLanes(o)[0].defaultPattern,
      lanes: oscLanes(o).map((l) => ({ id: l.id, defaultPattern: l.defaultPattern })),
      link: toneOwnerOf(model, o) === o ? '' : toneOwnerOf(model, o).id,
      polyphony: oscVoiceLimit(o).polyphony,
      voices: oscVoiceLimit(o).voices,
      params: { ...o.params },
    })),
    patterns: Object.fromEntries(
      Object.entries(model.patterns).map(([id, p]) => [id, { name: p.name }]),
    ),
    modules: (model.modules || []).map((m) => ({
      id: m.id,
      call: m.call,
      name: m.name,
      label: m.label,
      params: { ...m.params },
      ranges: Object.fromEntries(
        Object.entries(m.ranges || {}).map(([k, r]) => [k, [r[0], r[1], r[2]]]),
      ),
    })),
    automation: (model.automation || []).map((l) => ({
      target: l.target,
      points: l.points.map((p) => [p[0], p[1]]),
      step: !!l.step,
      off: !!l.off,
    })),
    ...(model.drums ? {
      drums: {
        id: model.drums.id || 'drums',
        name: model.drums.name || 'Drum Machine',
        defaultPattern: model.drums.defaultPattern || null,
        instruments: Object.fromEntries(Object.entries(model.drums.instruments || {}).map(([id, inst]) => [id, {
          name: inst.name || id,
          sound: inst.sound || 'bd',
          bank: inst.bank || '',
          params: { ...(inst.params || {}) },
        }])),
      },
    } : {}),
    form: model.form.map((s) => ({
      name: s.name,
      bars: s.bars,
      cells: { ...(s.cells || {}) },
      ...(s.mods && Object.keys(s.mods).length ? { mods: cloneMods(s.mods) } : {}),
    })),
  };
}

function moduleSlider(mod, param) {
  const base = Number.isFinite(Number(mod.params?.[param])) ? Number(mod.params[param]) : 0;
  const r = mod.ranges?.[param] || [0, 1, 0.01];
  return `slider(${num(base)}, ${num(r[0])}, ${num(r[1])}, ${num(r[2])})`;
}

function totalFormBars(model) {
  return Math.max(1, (model.form || []).reduce((n, s) => n + Math.max(1, Math.round(Number(s.bars) || 0)), 0));
}

// Multiplier curve over the whole form (loops with the form via arrange).
// Before the first point the factor is 1; step holds the previous point value.
export function automationCurveExpr(lane, totalBars) {
  if (!lane || lane.off || !Array.isArray(lane.points) || !lane.points.length) return null;
  const pts = cleanAutomationPoints(lane.points)
    .map(([bar, value]) => [Math.max(0, Math.min(totalBars, bar)), value]);
  if (!pts.length) return null;
  const segs = [];
  let prevBar = 0;
  let prevVal = 1;
  let has = false;
  for (const [bar, val] of pts) {
    if (!has) {
      if (bar > 0) segs.push([bar, 'pure(1)']);
      prevBar = bar;
      prevVal = val;
      has = true;
      continue;
    }
    const dur = bar - prevBar;
    if (dur > 0) {
      if (lane.step || prevVal === val) segs.push([dur, `pure(${num(prevVal)})`]);
      else segs.push([dur, `saw.range(${num(prevVal)}, ${num(val)}).slow(${num(dur)})`]);
    }
    prevBar = bar;
    prevVal = val;
  }
  if (prevBar < totalBars) segs.push([totalBars - prevBar, `pure(${num(prevVal)})`]);
  if (!segs.length) return null;
  if (segs.length === 1) return segs[0][1];
  return `arrange(${segs.map(([d, e]) => `[${num(d)}, ${e}]`).join(', ')})`;
}

export function autoMapFor(model) {
  const total = totalFormBars(model);
  const map = new Map();
  for (const lane of model.automation || []) {
    if (lane.off) continue;
    const expr = automationCurveExpr(lane, total);
    if (expr) map.set(lane.target, expr);
  }
  return map;
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function moduleParamExpr(model, mod, param, autoExprs) {
  const base = Number.isFinite(Number(mod.params?.[param])) ? Number(mod.params[param]) : 0;
  const spans = [];
  let state = { kind: 'base' };
  for (const sec of model.form || []) {
    const ov = sec.mods?.[mod.id];
    if (ov && Object.prototype.hasOwnProperty.call(ov, param)) {
      const v = ov[param];
      state = v === null ? { kind: 'base' } : { kind: 'const', value: Number(v) };
    }
    const bars = Math.max(1, Math.round(Number(sec.bars) || 1));
    const last = spans[spans.length - 1];
    const same = last && last.kind === state.kind
      && (state.kind === 'base' || last.value === state.value);
    if (same) last.bars += bars;
    else spans.push({ bars, ...state });
  }
  let expr;
  if (!spans.length || spans.every((s) => s.kind === 'base')) {
    expr = moduleSlider(mod, param);
  } else if (spans.length === 1 && spans[0].kind === 'const') {
    expr = `pure(${num(spans[0].value)})`;
  } else {
    const hasBase = spans.some((s) => s.kind === 'base');
    const items = spans.map((s) => `[${s.bars}, ${s.kind === 'base' ? 'v' : `pure(${num(s.value)})`}]`);
    const curve = `arrange(${items.join(', ')})`;
    expr = hasBase ? `((v) => ${curve})(${moduleSlider(mod, param)})` : curve;
  }
  const target = `${mod.id}.${param}`;
  if (autoExprs.has(target)) expr = `(${expr}).mul(RIG_AUTO[${q(target)}])`;
  return `rigLive(${q(target)}, ${expr})`;
}

function modulePresenceExpr(model, mod) {
  const spans = [];
  for (const sec of model.form || []) {
    const on = effectiveModulePresence(model, sec, mod.id);
    const bars = Math.max(1, Math.round(Number(sec.bars) || 1));
    const last = spans[spans.length - 1];
    if (last && last.on === on) last.bars += bars;
    else spans.push({ bars, on });
  }
  if (!spans.length || spans.every((s) => s.on)) return null;
  if (spans.every((s) => !s.on)) return 'pure(0)';
  return `arrange(${spans.map((s) => `[${s.bars}, pure(${s.on ? 1 : 0})]`).join(', ')})`;
}

export function moduleLane(model, mod, autoExprs) {
  const lines = [`$: ${mod.call}({`];
  if (mod.label) lines.push(`  label: ${q(mod.label)},`);
  for (const key of Object.keys(mod.params || {})) {
    lines.push(`  ${key}: ${moduleParamExpr(model, mod, key, autoExprs)},`);
  }
  lines.push('})');
  const gate = modulePresenceExpr(model, mod);
  if (gate) lines.push(`  .mask(${gate})`);
  return lines.join('\n');
}

function laneChain(presetKey, ownerId, patternId) {
  const preset = RIG_PRESETS[presetKey] || RIG_PRESETS.acid;
  const inst = `rig.${ownerId}`;
  return preset.chain(inst, patternId);
}

function wrapOscParams(line, osc, autoExprs, ownerId) {
  const preset = RIG_PRESETS[osc.preset] || RIG_PRESETS.acid;
  const inst = `rig.${ownerId}`;
  let out = line;
  for (const def of preset.params) {
    const token = `${inst}.${def.key}`;
    if (!out.includes(token)) continue;
    const target = `${ownerId}.${def.key}`;
    const base = autoExprs.has(target) ? `${token}.mul(RIG_AUTO[${q(target)}])` : token;
    const re = new RegExp(`${escapeRe(token)}(?![A-Za-z0-9_$])`, 'g');
    out = out.replace(re, () => `rigLive(${q(target)}, ${base})`);
  }
  return out;
}

function laneText(patternId, osc, autoExprs, ownerId = osc.id, fxIds = null) {
  const chain = laneChain(osc.preset, ownerId, patternId).map((c) => wrapOscParams(c, osc, autoExprs, ownerId));
  const lines = [`note(${patternId})`, ...chain.map((c) => `  ${c}`), `  .label(${q(`rig.${ownerId}`)})`];
  // Keep the lane's panel:fx opt-in when the track is recompiled from RIG
  // (adding an oscillator used to drop `.apply(panelFxApply(...))` together
  // with the generated FX region).
  if (fxIds && fxIds.has(`rig.${ownerId}`)) lines.push(`  .apply(panelFxApply(${q(`rig.${ownerId}`)}))`);
  return lines.join('\n');
}

function spansFor(model, osc, lane) {
  const spans = [];
  const lanes = oscLanes(osc);
  for (const sec of model.form) {
    const pat = effectivePattern(model, sec, osc, lane || lanes[0]);
    const bars = Math.max(1, Math.round(Number(sec.bars) || 0));
    const last = spans[spans.length - 1];
    if (last && last.pat === pat) last.bars += bars;
    else spans.push({ bars, pat });
  }
  return spans;
}

function indentLines(text, pad) {
  return text.split('\n').map((line, i) => (i === 0 ? line : `${pad}${line}`)).join('\n');
}

// Generated panel regions (panel:mod / panel:fx / panel:anim) live in the
// source, not in RIG. compileRig() rewrites the whole file, so a FORM edit
// (e.g. adding an oscillator) must carry these regions over verbatim, and
// re-emit `.apply(panelFxApply('rig.osc1'))` on the lanes that had FX.
const GENERATED_REGION_RES = [
  /\/\/\s*panel:mod:start[^\n]*\n[\s\S]*?\/\/\s*panel:mod:end/,
  /\/\/\s*panel:fx:start[^\n]*\n[\s\S]*?\/\/\s*panel:fx:end/,
  /\/\/\s*panel:anim:start[^\n]*\n[\s\S]*?\/\/\s*panel:anim:end/,
];

function panelFxIds(region) {
  const ids = new Set();
  const body = /const\s+panelFx\s*=\s*\{([\s\S]*?)\n\};/.exec(region);
  if (!body) return ids;
  const re = /^\s*'((?:[^'\\]|\\.)*)'\s*:\s*\[/gm;
  let hit;
  while ((hit = re.exec(body[1]))) ids.add(hit[1].replace(/\\(['\\])/g, '$1'));
  return ids;
}

function preservedRegions(source) {
  const out = { regions: [], fxIds: new Set() };
  const src = String(source || '');
  if (!src) return out;
  const found = [];
  for (const re of GENERATED_REGION_RES) {
    const m = re.exec(src);
    if (m) found.push({ at: m.index, text: m[0] });
  }
  found.sort((a, b) => a.at - b.at);
  for (const f of found) {
    out.regions.push(f.text);
    if (/^\/\/\s*panel:fx:start/.test(f.text)) {
      for (const id of panelFxIds(f.text)) out.fxIds.add(id);
    }
  }
  return out;
}

// Top-level statements that FORM did not generate (a complex instrument lane
// added via ADD COMPLEX INSTRUMENT, a hand-written UI.sfx, etc.). FORM rewrites
// the whole file, so anything outside its own constructs must be carried over.
function topLevelBlocks(src) {
  const starts = /^(?:\$:|const\s|let\s|var\s|samples\(|if\s*\(|function\s|globalThis\.|import\s)/;
  const blocks = [];
  let cur = null;
  for (const line of String(src || '').split('\n')) {
    if (starts.test(line)) {
      if (cur) blocks.push(cur.join('\n'));
      cur = [line];
    } else if (cur) cur.push(line);
  }
  if (cur) blocks.push(cur.join('\n'));
  return blocks.map((b) => b.replace(/\s+$/, '')).filter(Boolean);
}

function blockSignature(block) {
  const head = block.split('\n')[0].trim();
  const decl = /^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/.exec(head);
  if (decl) return `const:${decl[1]}`;
  const destr = /^(?:const|let|var)\s*\{([^}]*)\}/.exec(head);
  if (destr) return `const:{${destr[1].split(',')[0].trim()}}`;
  if (head.startsWith('$:')) return `lane:${head.slice(2).trim()}`;
  return `raw:${head}`;
}

function customBlocks(source, generated) {
  const sigs = new Set(topLevelBlocks(generated).map(blockSignature));
  return topLevelBlocks(source).filter((b) => {
    if (/^\/\/\s*panel:(mod|fx|anim):/.test(b)) return false; // already preserved
    // Stale RIG lanes from before a FORM edit are never carried over.
    if (/^\$:/.test(b) && /_pianoroll\(|\.label\('(?:rig|drumKit)\.|panelFxApply\('rig\./.test(b)) return false;
    return !sigs.has(blockSignature(b));
  });
}

export function compileRig(input, opts = {}) {
  const model = input;
  const presetFallback = Object.keys(RIG_PRESETS)[0];
  const rig = rigForLiteral(model);
  const autoExprs = autoMapFor(model);
  const preserved = preservedRegions(opts.source);
  const header = String(model.header || '// RIG track').replace(/\s+$/, '');
  const out = [];
  out.push(header);
  out.push('');
  out.push(`setcpm(${num(model.bpm)} / 4)`);
  out.push('');
  out.push('// ── RIG: form model — edited by the FORM panel ───────────────────');
  out.push(`const RIG = ${jsLiteral(rig)}`);
  out.push('');
  // Emit visible TONE section grouping for presets that declare `sections`
  // (only the Moog Model D for now), keyed by the owning `rig.<oscId>` card.
  const uiSections = {};
  for (const osc of model.oscillators) {
    const p = RIG_PRESETS[osc.preset];
    if (!p?.sections) continue;
    const owner = toneOwnerOf(model, osc);
    if (owner !== osc) continue; // linked voices share the owner's TONE card
    uiSections[`rig.${owner.id}`] = p.sections;
  }
  const srcUi = getConstLiteral(opts.source, 'UI', '{');
  if (Object.keys(uiSections).length) {
    if (srcUi) {
      // Keep hand-written UI keys (e.g. sfx) and inject generated sections.
      const lit = srcUi.text.replace(/^(\{)/, `$1 sections: ${jsLiteral(uiSections)},`);
      out.push(`const UI = ${lit};`);
    } else out.push(`const UI = { sections: ${jsLiteral(uiSections)} };`);
    out.push('');
  }
  out.push('// ── patterns: shared note phrases — edited in the piano roll ────');
  out.push("const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')");
  const pids = Object.keys(model.patterns);
  if (!pids.length) out.push("const _EMPTY = phrase(['~'])");
  for (const id of pids) {
    const bars = model.patterns[id].bars || ['~'];
    out.push(`const ${id} = phrase([`);
    for (const bar of bars) out.push(`  ${q(bar)},`);
    out.push('])');
  }
  if (model.drums) {
    out.push('');
    out.push('// ── drum machine: step patterns — edited in the drum grid ──────');
    for (const line of DRUM_HELPER_LINES) out.push(line);
    const kitIds = Object.keys(model.drums.instruments || {});
    for (const [id, pat] of Object.entries(model.drumPatterns || {})) {
      const bars = normalizeDrumPatternBars(pat.bars, kitIds);
      out.push(formatDrumPhrase(id, bars));
    }
  }
  // Voice-limited copies: mono voices play only the first layer of chord
  // bars; poly voices keep at most `voices` simultaneous layers. Named with
  // `rigPhrase` so the phrase editor ignores these generated copies.
  const voicePhrases = new Map();
  const extraPhrases = [];
  for (const osc of model.oscillators) {
    const used = new Set();
    const lanes = oscVoiceLimit(osc).polyphony === 'mono' ? oscLanes(osc).slice(0, 1) : oscLanes(osc);
    for (const lane of lanes) {
      for (const sec of model.form || []) {
        const pid = effectivePattern(model, sec, osc, lane);
        if (pid) used.add(pid);
      }
    }
    for (const pid of used) {
      const bars = model.patterns[pid]?.bars || ['~'];
      const limited = barsForVoice(bars, osc);
      if (limited.some((b, i) => b !== bars[i])) {
        const varName = `${pid}__${osc.id}`;
        voicePhrases.set(`${osc.id}:${pid}`, varName);
        extraPhrases.push({ varName, bars: limited });
      }
    }
  }
  if (extraPhrases.length) {
    out.push('');
    out.push('// ── voice-limited copies (mono / voice cap) ────────────────────');
    out.push("const rigPhrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')");
    for (const extra of extraPhrases) {
      out.push(`const ${extra.varName} = rigPhrase([`);
      for (const bar of extra.bars) out.push(`  ${q(bar)},`);
      out.push('])');
    }
  }
  const usedSources = new Map();
  for (const osc of model.oscillators) {
    const p = RIG_PRESETS[osc.preset];
    if (!p?.sources) continue;
    for (const [name, src] of Object.entries(p.sources)) usedSources.set(name, src);
  }
  if (usedSources.size) {
    out.push('');
    out.push('// ── worklet voice sources ───────────────────────────────────────');
    for (const [name, src] of usedSources) out.push(`const ${name} = ${q(src)};`);
  }
  const usedHelpers = new Map();
  for (const osc of model.oscillators) {
    const p = RIG_PRESETS[osc.preset];
    if (!p?.helpers) continue;
    for (const [name, src] of Object.entries(p.helpers)) usedHelpers.set(name, src);
  }
  if (usedHelpers.size) {
    out.push('');
    out.push('// ── worklet voice helpers (pure pattern functions) ──────────────');
    for (const [name, src] of usedHelpers) out.push(`const ${name} = ${src};`);
  }
  if (model.oscillators.some((o) => RIG_PRESETS[o.preset]?.panelOnly)) {
    out.push('');
    out.push('// panel-only voice preset: sound requires the STRUDEX panel runtime');
  }
  out.push('');
  out.push('// ── sound: oscillator cards — generated from RIG ────────────────');
  out.push('const instruments = {');
  out.push('  rig: {');
  out.push("    name: 'Oscillators',");
  for (const osc of model.oscillators) {
    if (toneOwnerOf(model, osc) !== osc) continue; // linked voices share this card
    const preset = RIG_PRESETS[osc.preset] ? osc.preset : presetFallback;
    out.push(`    ${osc.id}: {`);
    out.push(`      name: ${q(osc.name)},`);
    for (const def of presetParams(preset)) {
      const val = Number.isFinite(Number(osc.params?.[def.key])) ? Number(osc.params[def.key]) : def.def;
      out.push(`      ${def.key}: slider(${num(val)}, ${num(def.min)}, ${num(def.max)}, ${num(def.step)}),`);
    }
    out.push('    },');
  }
  out.push('  },');
  if (model.drums) {
    out.push(`  ${DRUM_GROUP}: {`);
    out.push(`    name: ${q(model.drums.name || 'Drum Machine')},`);
    for (const [instId, inst] of Object.entries(model.drums.instruments || {})) {
      out.push(`    ${instId}: {`);
      out.push(`      name: ${q(inst.name || instId)},`);
      for (const def of DRUM_PARAM_DEFS) {
        const val = Number.isFinite(Number(inst.params?.[def.key])) ? Number(inst.params[def.key]) : def.def;
        out.push(`      ${def.key}: slider(${num(val)}, ${num(def.min)}, ${num(def.max)}, ${num(def.step)}),`);
      }
      out.push('    },');
    }
    out.push('  },');
  }
  if (model.drums) {
    out.push('  maindrum: {');
    out.push("    name: 'Main Drummer',");
    out.push('    machine: {');
    out.push("      name: 'Main Drummer',");
    out.push(`      vol: slider(${num(model.mainDrummer ?? 1)}, 0, 1.5, 0.01),`);
    out.push('    },');
    out.push('  },');
  }
  out.push('}');
  out.push(`const { ${model.drums ? `rig, ${DRUM_GROUP}, maindrum` : 'rig'} } = instruments`);
  out.push('');
  if (model.oscillators.length || (model.modules || []).length) {
    out.push('// ── live override hook (panel LIVE knobs win over everything) ────');
    out.push('const rigLive = (target, pat) => pat.fmap((v) => {');
    out.push('  const live = globalThis.__rigLive');
    out.push('  const o = live ? live[target] : undefined');
    out.push('  return o === undefined ? v : o');
    out.push('})');
    out.push('');
  }
  if (autoExprs.size) {
    out.push('// ── automation: multiplier curves from RIG ─────────────────────');
    out.push('const RIG_AUTO = {');
    for (const [target, expr] of autoExprs) out.push(`  ${q(target)}: ${expr},`);
    out.push('}');
    out.push('');
  }
  for (const region of preserved.regions) {
    out.push(region);
    out.push('');
  }
  out.push('// ── lanes: one per oscillator lane (multi-lane voices) ─────────');
  let laneCount = 0;
  const patternVar = (patId, oscId) => voicePhrases.get(`${oscId}:${patId}`) || patId;
  for (const osc of model.oscillators) {
    const preset = RIG_PRESETS[osc.preset] ? osc.preset : presetFallback;
    const owner = toneOwnerOf(model, osc);
    const oscCopy = { ...osc, preset };
    const lanes = oscVoiceLimit(osc).polyphony === 'mono' ? oscLanes(osc).slice(0, 1) : oscLanes(osc);
    for (const lane of lanes) {
      const spans = spansFor(model, oscCopy, lane);
      const active = spans.filter((s) => s.pat);
      if (!active.length) continue;
      laneCount++;
      if (spans.length === 1) {
        out.push(`$: ${laneText(patternVar(spans[0].pat, oscCopy.id), oscCopy, autoExprs, owner.id, preserved.fxIds)}`);
        out.push('  ._pianoroll()');
      } else {
        out.push('$: arrange(');
        for (const sp of spans) {
          if (!sp.pat) {
            out.push(`  [${sp.bars}, silence],`);
          } else {
            const laneTextNow = indentLines(
              laneText(patternVar(sp.pat, oscCopy.id), oscCopy, autoExprs, owner.id, preserved.fxIds),
              '  ',
            );
            out.push(`  [${sp.bars}, ${laneTextNow}],`);
          }
        }
        out.push(')._pianoroll()');
      }
      out.push('');
    }
  }
  if (model.drums) {
    for (const lane of compileDrumLanes({
      form: model.form,
      drums: model.drums,
      patterns: model.drumPatterns || {},
      kitVar: DRUM_GROUP,
    })) {
      laneCount++;
      out.push(lane);
      out.push('');
    }
  }
  for (const mod of model.modules || []) {
    laneCount++;
    out.push(moduleLane(model, mod, autoExprs));
    out.push('');
  }
  if (!laneCount) {
    out.push('$: silence');
    out.push('');
  }
  const kept = customBlocks(opts.source, out.join('\n'));
  if (srcUi && Object.keys(uiSections).length) {
    for (let i = 0; i < kept.length; i++) {
      if (/^(?:const|let|var)\s+UI\s*=/.test(kept[i])) { kept.splice(i, 1); break; }
    }
  }
  if (kept.length) {
    out.push('// ── extra lanes / custom code (preserved by FORM) ─────────────');
    for (const block of kept) {
      out.push(block);
      out.push('');
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '\n');
}
