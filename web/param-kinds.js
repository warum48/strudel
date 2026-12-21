// Semantic kinds for TONE parameters.
//
// A kind answers "what does this slider change?", not "is it a select?".
// A PARAMS entry may declare `kind: 'pitch'` explicitly; otherwise the key is
// classified here. The same key can mean different things in different
// instruments (`mode` is a scale in benjolin but a break map in breaks), so
// per-instrument overrides win over the generic key rules.

// Order is the colour gradient order: level (lime) → pattern → motion → pitch
// → envelope → timbre → space → switch → route → source (blue).
export const KINDS = [
  { id: 'level', label: 'Level', color: '#5d8632' },
  { id: 'pattern', label: 'Pattern', color: '#d1d124' },
  { id: 'motion', label: 'Motion', color: '#aa8826' },
  { id: 'pitch', label: 'Pitch', color: '#ae652c' },
  { id: 'envelope', label: 'Envelope', color: '#aa4d3a' },
  { id: 'timbre', label: 'Timbre', color: '#aa4153' },
  { id: 'space', label: 'Space', color: '#ad4378' },
  { id: 'switch', label: 'Switch', color: '#884c9b' },
  { id: 'route', label: 'Route', color: '#634fb3' },
  { id: 'source', label: 'Source', color: '#3d4ebf' },
];

export const KIND_ORDER = KINDS.map((k) => k.id);
const KIND_INDEX = new Map(KIND_ORDER.map((id, i) => [id, i]));

// Top-level per-instrument gains used by the drummer helpers (their names have
// no `_vol` suffix). Kept explicit so `gong_tune` still classifies as pitch.
const GAIN_KEYS = new Set([
  'kendang', 'gangsa', 'reyong', 'gongs', 'ceng',
  'sampho', 'skor', 'chhing', 'kong', 'roneat',
  'gong', 'janggu', 'buk', 'sogo', 'bell', 'rattle', 'drum', 'drums',
  'cymbals', 'ranat',
]);

export function kindIndex(kind) {
  return KIND_INDEX.get(kind) ?? KIND_INDEX.get('pattern');
}

// `${group}:${key}` overrides. Only where the key alone lies.
const OVERRIDES = {
  'benjolin:mode': 'pitch',
  'marbles:mode': 'pitch',
  'rings:mode': 'pitch',
  'riff:mode': 'pitch',
  'aether:mode': 'pitch',
};

export function paramKind(group, key, def = {}) {
  if (def?.kind) return def.kind;
  const override = OVERRIDES[`${group}:${key}`];
  if (override) return override;

  const k = String(key || '');
  // Routing / CV inputs.
  if (/^cv(In|Mode|Pitch|Mod|Gate)$/.test(k)) return 'route';
  // Mutes and plain on/off flags.
  if (/^mute/.test(k) || /^(seq|follow|half|link)$/.test(k)) return 'switch';
  // Gains, hit levels and mix amounts.
  if (GAIN_KEYS.has(k) || /(^|_)(vol|d|mix_b|keysv|bassv)$/.test(k) || /^(bd|sd|hh|snare_layer)$/.test(k)) return 'level';
  // Key, scale, octave, tuning, voicing.
  if (/(^|_)(root|oct|key|scale|tune|pitch|voicing|form|voices)$/.test(k) || /_oct$/.test(k)) return 'pitch';
  if (/^spice$/.test(k) || /^tens$/.test(k)) return 'pitch';
  // Time shape: attack / decay / release / gate / tail / length / ducking.
  if (/(^|_)(att|rel|dec|gate|tail|hold|len|body)$/.test(k) || /^gate/.test(k) || /^duck/.test(k) || /^length$/.test(k)) return 'envelope';
  if (/^dyn$/.test(k)) return 'envelope';
  // Reverb, delay, stereo space.
  if (/(^|_)(room|rev|verb|size|width|echo|dlytime|dlyfb)$/.test(k) || /^rev/.test(k) || /_rev$/.test(k) || /_room$/.test(k) || /^spread$/.test(k)) return 'space';
  // Clocks and LFO rates.
  if (/^(rate|rateA|rateB|break_rate)$/.test(k)) return 'motion';
  // Sound character: filter, drive, oscillator, spectral shape.
  if (/(^|_)(cut|lpf|hpf|hp|res|bright|damp|struct|pos|color|motion|depth|fm|drive|crush|vowel|dive|fat|soft|rich|fifth|click|feedback|model|bass|bass_b|shape)$/.test(k) || /_(cut|lpf|hpf|hp)$/.test(k)) return 'timbre';
  // Sample / kit / preset choice.
  if (/^(brk|preset|kick_kit|snare_kit|brk_edit)$/.test(k) || /_voice$/.test(k)) return 'source';
  // Pattern choice and everything generative stays on the pattern colour.
  return 'pattern';
}
