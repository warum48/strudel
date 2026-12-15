// Voice library — author-time catalogue for switchable instruments.
//
// A voice is a timbre recipe: its own knobs plus a code template. Tracks that
// use the voice picker stay self-contained (the chosen code is inlined); this
// file is the shared catalogue the panel/authoring tools read.
//
// `params` is the knob order shown in TONE. `controls` is the schema used by
// generators: [min, max, step, default]. `common` knobs (volume, ADSR, filter,
// room, delay) are not repeated per voice.

export const COMMON_CONTROLS = {
  vol: [0, 1, 0.01, 0.5],
  root: [-24, 24, 1, 0],
  attack: [0.001, 0.5, 0.001, 0.005],
  decay: [0.01, 2, 0.01, 0.2],
  cut: [50, 9000, 50, 2400],
  res: [0, 20, 0.1, 1],
  room: [0, 1, 0.01, 0.15],
  delay: [0, 1, 0.01, 0.1],
};

// Plaits' three per-model macros (the fourth panel knob is the model switch).
export const PLAITS_MACROS = {
  harmonics: [0, 1, 0.01, 0.5],
  timbre: [0, 1, 0.01, 0.5],
  morph: [0, 1, 0.01, 0.5],
};

// The engine's model switch order — this is the `pat[3]` index used by the
// Kabel worklet in tracks/synthesis/plaits/strudel/plaits-engine.js, and it is deliberately
// NOT the hardware order of PLAITS_MODELS below. Keep the two in sync.
export const PLAITS_ENGINE_MODELS = [
  'va', 'additive', 'noise', 'fm', 'chord', 'swarm', 'chiptune', 'vcf', 'string',
  'wave', 'kick', 'snare', 'hat', 'wavetable', 'grain', 'speech', 'particle',
  'modal', 'terrain', 'phase', 'sixA', 'sixB', 'sixC', 'stringmachine',
];

// The 24 Plaits models in hardware order (voice.cc registration order).
// `tier`: inspired = native/Kabel approximation, port = faithful DSP.
// `status`: planned | inspired | ported.
export const PLAITS_MODELS = [
  { n: 0, id: 'va_vcf', name: 'Virtual Analog VCF', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 1, id: 'phase_distortion', name: 'Phase Distortion', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 2, id: 'six_op_a', name: 'Six-Op FM A', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 3, id: 'six_op_b', name: 'Six-Op FM B', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 4, id: 'six_op_c', name: 'Six-Op FM C', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 5, id: 'wave_terrain', name: 'Wave Terrain', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 6, id: 'string_machine', name: 'String Machine', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 7, id: 'chiptune', name: 'Chiptune', group: 'new', tier: 'inspired', status: 'inspired' },
  { n: 8, id: 'va', name: 'Virtual Analog', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 9, id: 'waveshaping', name: 'Waveshaping', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 10, id: 'fm', name: 'FM', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 11, id: 'grain', name: 'Grain', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 12, id: 'additive', name: 'Additive', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 13, id: 'wavetable', name: 'Wavetable', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 14, id: 'chord', name: 'Chord', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 15, id: 'speech', name: 'Speech', group: 'green', tier: 'inspired', status: 'inspired' },
  { n: 16, id: 'swarm', name: 'Swarm', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 17, id: 'noise', name: 'Noise', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 18, id: 'particle', name: 'Particle', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 19, id: 'string', name: 'String', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 20, id: 'modal', name: 'Modal', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 21, id: 'bass_drum', name: 'Bass Drum', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 22, id: 'snare', name: 'Snare Drum', group: 'red', tier: 'inspired', status: 'inspired' },
  { n: 23, id: 'hi_hat', name: 'Hi-Hat', group: 'red', tier: 'inspired', status: 'inspired' },
];

export const VOICES = {
  bia: {
    id: 'bia',
    name: 'BIA lite',
    kind: 'kabel',
    trim: 0.9,
    params: ['morph', 'fold', 'harm', 'spread', 'noise', 'penv'],
    controls: {
      morph: [0, 1, 0.01, 0.55],
      fold: [0, 1, 0.01, 0.35],
      harm: [0, 1, 0.01, 0.55],
      spread: [0, 1, 0.01, 0.35],
      noise: [0, 1, 0.01, 0.08],
      penv: [0, 1, 0.01, 0.55],
    },
  },

  saw: {
    id: 'saw',
    name: 'Saw partials',
    kind: 'native',
    trim: 0.8,
    params: ['partials', 'detune'],
    controls: {
      partials: [2, 128, 1, 16],
      detune: [0, 0.5, 0.01, 0.1],
    },
    // p = the param object (e.g. `v` in a track)
    code: (p = 'v') =>
      `s('sawtooth').partials(randL(${p}.partials)).detune(${p}.detune)`,
  },

  fm: {
    id: 'fm',
    name: 'FM sine',
    kind: 'native',
    trim: 0.7,
    params: ['fm', 'ratio'],
    controls: {
      fm: [0, 20, 0.1, 2],
      ratio: [0.5, 8, 0.1, 2],
    },
    code: (p = 'v') => `s('sine').fmi(${p}.fm).fmh(${p}.ratio)`,
  },

  // ── Plaits-inspired batch (native approximations; see docs/PLAITS.md) ──
  plaits_va: {
    id: 'plaits_va',
    name: 'Plaits · Virtual Analog',
    kind: 'native',
    tier: 'inspired',
    trim: 0.7,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('sawtooth').unison(2).detune(${p}.harmonics.mul(0.4))`,
  },

  plaits_fm: {
    id: 'plaits_fm',
    name: 'Plaits · FM',
    kind: 'native',
    tier: 'inspired',
    trim: 0.6,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('sine').fmi(${p}.harmonics.mul(14).add(0.5)).fmh(${p}.morph.mul(5).add(1))`,
  },

  plaits_additive: {
    id: 'plaits_additive',
    name: 'Plaits · Additive',
    kind: 'native',
    tier: 'inspired',
    trim: 0.5,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('sawtooth').partials(randL(${p}.harmonics.mul(28).add(4)))`,
  },

  plaits_noise: {
    id: 'plaits_noise',
    name: 'Plaits · Noise',
    kind: 'native',
    tier: 'inspired',
    trim: 0.5,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('white').hpf(${p}.timbre.mul(4000).add(50)).lpf(${p}.morph.mul(6000).add(400))`,
  },

  plaits_chord: {
    id: 'plaits_chord',
    name: 'Plaits · Chord',
    kind: 'native',
    tier: 'inspired',
    trim: 0.5,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    // The chord notes themselves live in the lane (e.g. `.add(m('0,4,7'))`).
    code: (p = 'v') =>
      `s('sawtooth').unison(2).detune(${p}.timbre.mul(0.3))`,
  },

  plaits_wave: {
    id: 'plaits_wave',
    name: 'Plaits · Waveshaping',
    kind: 'native',
    tier: 'inspired',
    trim: 0.6,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('sawtooth').partials(randL(${p}.harmonics.mul(24).add(4))).fmi(${p}.timbre.mul(2))`,
  },

  plaits_swarm: {
    id: 'plaits_swarm',
    name: 'Plaits · Swarm',
    kind: 'native',
    tier: 'inspired',
    trim: 0.35,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('sawtooth').unison(7).detune(${p}.harmonics.mul(0.5))`,
  },

  plaits_kick: {
    id: 'plaits_kick',
    name: 'Plaits · Bass Drum',
    kind: 'native',
    tier: 'inspired',
    trim: 0.9,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('sine').penv(${p}.harmonics.mul(36).add(6)).pdec(0.04).fmi(${p}.timbre.mul(3))`,
  },

  plaits_snare: {
    id: 'plaits_snare',
    name: 'Plaits · Snare',
    kind: 'native',
    tier: 'inspired',
    trim: 0.55,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('white').hpf(${p}.harmonics.mul(2000).add(400)).lpf(${p}.morph.mul(6000).add(1200))`,
  },

  plaits_hat: {
    id: 'plaits_hat',
    name: 'Plaits · Hi-Hat',
    kind: 'native',
    tier: 'inspired',
    trim: 0.35,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') =>
      `s('white').hpf(${p}.timbre.mul(6000).add(3000))`,
  },

  plaits_vcf: {
    id: 'plaits_vcf',
    name: 'Plaits · Virtual Analog VCF',
    kind: 'native',
    tier: 'inspired',
    trim: 0.65,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('sawtooth').unison(2).detune(${p}.harmonics.mul(0.4))`,
  },

  plaits_phase: {
    id: 'plaits_phase',
    name: 'Plaits · Phase Distortion',
    kind: 'native',
    tier: 'inspired',
    trim: 0.65,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('sine').fmi(${p}.timbre.mul(6)).fmh(1)`,
  },

  plaits_six_a: {
    id: 'plaits_six_a',
    name: 'Plaits · Six-Op FM A',
    kind: 'native',
    tier: 'inspired',
    trim: 0.6,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('sine').fmi(${p}.harmonics.mul(24)).fmh(${p}.morph.mul(5).add(1))`,
  },

  plaits_six_b: {
    id: 'plaits_six_b',
    name: 'Plaits · Six-Op FM B',
    kind: 'native',
    tier: 'inspired',
    trim: 0.6,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('sine').fmi(${p}.harmonics.mul(24)).fmh(${p}.morph.mul(5).add(2))`,
  },

  plaits_six_c: {
    id: 'plaits_six_c',
    name: 'Plaits · Six-Op FM C',
    kind: 'native',
    tier: 'inspired',
    trim: 0.6,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('sine').fmi(${p}.harmonics.mul(24)).fmh(${p}.morph.mul(5).add(3))`,
  },

  plaits_string_machine: {
    id: 'plaits_string_machine',
    name: 'Plaits · String Machine',
    kind: 'native',
    tier: 'inspired',
    trim: 0.55,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('sawtooth').unison(3).detune(${p}.harmonics.mul(0.5))`,
  },

  plaits_chip: {
    id: 'plaits_chip',
    name: 'Plaits · Chiptune',
    kind: 'native',
    tier: 'inspired',
    trim: 0.65,
    params: ['harmonics', 'timbre', 'morph'],
    controls: PLAITS_MACROS,
    code: (p = 'v') => `s('square')`,
  },

  plaits_engine: {
    id: 'plaits_engine',
    name: 'Plaits · Engine',
    kind: 'kabel',
    tier: 'inspired',
    trim: 0.7,
    params: ['harmonics', 'timbre', 'morph', 'decay', 'fold'],
    switches: { model: PLAITS_ENGINE_MODELS },
    controls: {
      harmonics: PLAITS_MACROS.harmonics,
      timbre: PLAITS_MACROS.timbre,
      morph: PLAITS_MACROS.morph,
      decay: [0.01, 1.5, 0.01, 0.3],
      fold: [0, 1, 0.01, 0.2],
    },
  },
};

export const VOICE_IDS = Object.keys(VOICES);

export const voiceLabels = () => VOICE_IDS.map((id) => VOICES[id].name);

export const voiceParamNames = (id) => VOICES[id]?.params ?? [];
