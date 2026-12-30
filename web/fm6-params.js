// FM6 parameter manifest: every one of the 154 engine params plus macros, FX
// and brain controls. The track call stays flat (`key: slider(...)`); `group`,
// `parent` and `order` drive the collapsible TONE sections in the panel.

import {
  OP_KEYS,
  FM6_DEFAULT_PATCH,
  MACRO_DEFAULTS,
  FX_DEFAULTS,
} from './fm6-patch.js';
import { BRAIN_PARAMS } from './fm6-brains.js';

const FIELD_META = {
  on: { label: 'On', min: 0, max: 1, step: 1, options: ['Off', 'On'], desc: 'Operator output switch.' },
  mode: { label: 'Mode', min: 0, max: 1, step: 1, options: ['Ratio', 'Fixed'], desc: 'Ratio tracks the note; Fixed ignores the note and uses coarse/fine as Hz.' },
  coarse: { label: 'Coarse', min: 0, max: 31, step: 1, desc: 'Frequency ratio (ratio mode) or 0..3 fixed multiplier.' },
  fine: { label: 'Fine', min: 0, max: 99, step: 1, desc: 'Fine frequency offset.' },
  det: { label: 'Detune', min: 0, max: 14, step: 1, desc: 'Detune in cents, 7 is neutral.' },
  ol: { label: 'Level', min: 0, max: 99, step: 1, desc: 'Operator output level.' },
  vel: { label: 'Velocity', min: 0, max: 7, step: 1, desc: 'How strongly note velocity lowers the level.' },
  ams: { label: 'Amp Mod', min: 0, max: 3, step: 1, desc: 'LFO amplitude modulation depth.' },
  rs: { label: 'Rate Scale', min: 0, max: 7, step: 1, desc: 'Key tracking of envelope rates.' },
  bp: { label: 'Break', min: 0, max: 99, step: 1, desc: 'Breakpoint key for keyboard level scaling.' },
  ld: { label: 'L Depth', min: 0, max: 99, step: 1, desc: 'Left keyboard level-scaling depth.' },
  rd: { label: 'R Depth', min: 0, max: 99, step: 1, desc: 'Right keyboard level-scaling depth.' },
  lc: { label: 'L Curve', min: 0, max: 3, step: 1, options: ['-lin', '-exp', '+exp', '+lin'], desc: 'Left level-scaling curve.' },
  rc: { label: 'R Curve', min: 0, max: 3, step: 1, options: ['-lin', '-exp', '+exp', '+lin'], desc: 'Right level-scaling curve.' },
  r1: { label: 'R1 Attack', min: 0, max: 99, step: 1 },
  r2: { label: 'R2 Decay', min: 0, max: 99, step: 1 },
  r3: { label: 'R3 Decay', min: 0, max: 99, step: 1 },
  r4: { label: 'R4 Release', min: 0, max: 99, step: 1 },
  l1: { label: 'L1 Peak', min: 0, max: 99, step: 1 },
  l2: { label: 'L2 Decay', min: 0, max: 99, step: 1 },
  l3: { label: 'L3 Sustain', min: 0, max: 99, step: 1 },
  l4: { label: 'L4 Release', min: 0, max: 99, step: 1 },
};

const GLOBAL_META = {
  alg: { label: 'Algorithm', min: 0, max: 31, step: 1, desc: 'FM routing algorithm (0..31).' },
  fb: { label: 'Feedback', min: 0, max: 7, step: 1, desc: 'Feedback amount on the algorithm feedback loop.' },
  oks: { label: 'Osc Sync', min: 0, max: 1, step: 1, options: ['Free', 'Reset'], desc: 'Reset oscillator phase on each note.' },
  transpose: { label: 'Transpose', min: -24, max: 24, step: 1, desc: 'Global transpose in semitones.' },
  volume: { label: 'Volume', min: 0, max: 4, step: 0.01, desc: 'Engine output volume.' },
  bend: { label: 'Bend Range', min: 0, max: 12, step: 1, desc: 'Pitch bend range in semitones.' },
  voices: { label: 'Voices', min: 1, max: 32, step: 1, desc: 'Polyphony inside one voice instance (the pool keeps one note per node).' },
  lfo_spd: { label: 'LFO Speed', min: 0, max: 99, step: 1 },
  lfo_dly: { label: 'LFO Delay', min: 0, max: 99, step: 1 },
  lfo_pmd: { label: 'LFO Pitch', min: 0, max: 99, step: 1 },
  lfo_amd: { label: 'LFO Amp', min: 0, max: 99, step: 1 },
  lfo_sync: { label: 'LFO Sync', min: 0, max: 1, step: 1, options: ['Free', 'Key Sync'] },
  lfo_wave: { label: 'LFO Wave', min: 0, max: 5, step: 1, options: ['Tri', 'Saw-', 'Saw+', 'Square', 'Sine', 'S&H'] },
  lfo_pms: { label: 'LFO Sens', min: 0, max: 7, step: 1 },
  pr1: { label: 'Pitch R1', min: 0, max: 99, step: 1 },
  pr2: { label: 'Pitch R2', min: 0, max: 99, step: 1 },
  pr3: { label: 'Pitch R3', min: 0, max: 99, step: 1 },
  pr4: { label: 'Pitch R4', min: 0, max: 99, step: 1 },
  pl1: { label: 'Pitch L1', min: 0, max: 99, step: 1 },
  pl2: { label: 'Pitch L2', min: 0, max: 99, step: 1 },
  pl3: { label: 'Pitch L3', min: 0, max: 99, step: 1 },
  pl4: { label: 'Pitch L4', min: 0, max: 99, step: 1 },
};

const MACRO_META = [
  { key: 'atk', label: 'Atk x', min: 0.25, max: 4, step: 0.05, desc: 'Attack time multiplier over the patch envelopes (1 = unchanged).', tip: '2 is twice slower, 0.5 is faster.' },
  { key: 'dec', label: 'Dec x', min: 0.25, max: 4, step: 0.05, desc: 'Decay time multiplier over the patch envelopes (1 = unchanged).' },
  { key: 'rel', label: 'Rel x', min: 0.25, max: 4, step: 0.05, desc: 'Release time multiplier over the patch envelopes (1 = unchanged).' },
  { key: 'sus', label: 'Sus x', min: 0, max: 2, step: 0.01, desc: 'Sustain level multiplier (1 = patch, 0 = no sustain).' },
  { key: 'car_atk', label: 'Car Atk', min: -63, max: 63, step: 1, desc: 'Carrier attack rate offset (volca macro).' },
  { key: 'car_dec', label: 'Car Dec', min: -63, max: 63, step: 1, desc: 'Carrier decay rate offset (volca macro).' },
  { key: 'mod_atk', label: 'Mod Atk', min: -63, max: 63, step: 1, desc: 'Modulator attack rate offset (volca macro).' },
  { key: 'mod_dec', label: 'Mod Dec', min: -63, max: 63, step: 1, desc: 'Modulator decay rate offset (volca macro).' },
  { key: 'bright', label: 'Bright', min: -63, max: 63, step: 1, desc: 'Brightness: raises or lowers modulator levels.' },
  { key: 'spread', label: 'Spread', min: 0, max: 30, step: 1, desc: 'Detune spread between operator pairs.' },
  { key: 'lfo_rate', label: 'LFO Rate x', min: 0, max: 2, step: 0.05, desc: 'LFO speed multiplier.' },
  { key: 'lfo_depth', label: 'LFO Depth x', min: 0, max: 4, step: 0.1, desc: 'LFO pitch/amp depth multiplier.' },
];

const FX_META = [
  { key: 'vol', label: 'Vol', min: 0, max: 1.5, step: 0.01, desc: 'Output level (the MIXER row).' },
  { key: 'cut', label: 'Cutoff', min: 50, max: 16000, step: 50, desc: 'Low-pass filter cutoff.', tip: 'Lower it to tame a bright patch instead of lowering volume.' },
  { key: 'room', label: 'Room', min: 0, max: 1, step: 0.01, desc: 'Reverb send.' },
  { key: 'dly', label: 'Delay', min: 0, max: 1, step: 0.01, desc: 'Delay send.' },
  { key: 'dlytime', label: 'Delay Time', min: 0.05, max: 1, step: 0.005, desc: 'Delay time in cycles.' },
  { key: 'dlyfb', label: 'Delay FB', min: 0, max: 0.9, step: 0.01, desc: 'Delay feedback.' },
];

const numOr = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

function engineParam(key, meta, def, group, parent, order) {
  const out = {
    key,
    label: meta.label,
    def: numOr(def, meta.min ?? 0),
    min: meta.min,
    max: meta.max,
    step: meta.step,
    group,
    order,
  };
  if (parent) out.parent = parent;
  if (meta.options) out.options = meta.options.slice();
  if (meta.desc) out.desc = meta.desc;
  if (meta.tip) out.tip = meta.tip;
  return out;
}

const GLOBAL_TOP_KEYS = ['alg', 'fb', 'oks', 'transpose', 'volume', 'bend', 'voices'];
const FINE_GLOBAL_KEYS = [
  'lfo_spd', 'lfo_dly', 'lfo_pmd', 'lfo_amd', 'lfo_sync', 'lfo_wave', 'lfo_pms',
  'pr1', 'pr2', 'pr3', 'pr4', 'pl1', 'pl2', 'pl3', 'pl4',
];

const engine = [];
let order = 100;
for (const key of GLOBAL_TOP_KEYS) {
  engine.push(engineParam(key, GLOBAL_META[key], FM6_DEFAULT_PATCH[key], 'Global', null, order++));
}
order = 400;
for (const key of FINE_GLOBAL_KEYS) {
  engine.push(engineParam(key, GLOBAL_META[key], FM6_DEFAULT_PATCH[key], 'Global', 'Fine Tune', order++));
}
for (let i = 0; i < 6; i++) {
  const pre = `op${i + 1}_`;
  let opOrder = 500 + i * 30;
  for (const k of OP_KEYS) {
    engine.push(engineParam(`${pre}${k}`, FIELD_META[k], FM6_DEFAULT_PATCH[`${pre}${k}`], `Operator ${i + 1}`, 'Fine Tune', opOrder++));
  }
}

const macros = MACRO_META.map((m, i) => ({
  key: m.key,
  label: m.label,
  def: numOr(MACRO_DEFAULTS[m.key], 1),
  min: m.min,
  max: m.max,
  step: m.step,
  group: 'Macros',
  order: 200 + i,
  ...(m.desc ? { desc: m.desc } : {}),
  ...(m.tip ? { tip: m.tip } : {}),
}));

const fx = FX_META.map((m, i) => ({
  key: m.key,
  label: m.label,
  def: numOr(FX_DEFAULTS[m.key], 0),
  min: m.min,
  max: m.max,
  step: m.step,
  group: 'FX',
  order: 900 + i,
  ...(m.desc ? { desc: m.desc } : {}),
  ...(m.tip ? { tip: m.tip } : {}),
}));

export const FM6_ENGINE_PARAMS = engine;
export const FM6_MACRO_PARAMS = macros;
export const FM6_FX_PARAMS = fx;
export const FM6_BRAIN_PARAMS = BRAIN_PARAMS;
export const FM6_PARAMS = [...engine, ...macros, ...fx, ...BRAIN_PARAMS];

export const FM6_DEFAULTS = Object.fromEntries(FM6_PARAMS.map((p) => [p.key, p.def]));

export const FM6_ENGINE_KEYS = engine.map((p) => p.key);
