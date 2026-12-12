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
};

export const VOICE_IDS = Object.keys(VOICES);

export const voiceLabels = () => VOICE_IDS.map((id) => VOICES[id].name);

export const voiceParamNames = (id) => VOICES[id]?.params ?? [];
