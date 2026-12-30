// Shared brain registry: pluggable note planners for complex instruments.
//
// A "brain" is a pure planner: flat instrument parameters + a bar number ->
// normalized events `{ slot, midi, dur, vel, acc? }` (`slot` is a 16th step
// 0..15, `dur` is in bars). The instrument is a shell around a brain slot and
// a voice/oscillator slot; swapping the brain never touches the voice:
//
//   const brain = brainIdOf(P.brain, 'arp');               // slider -> brain id
//   const events = brainEvents(brain, P, bar, { bpm });    // follow + listen + plan
//
// Every brain entry:
//   { id, label, params, plan(P, bar, ctx), harmonyRole,
//     follow?(P, harmonyState), harmony?(P, bar), busState?(P, bar, harmony),
//     gate?(P), listen? }
//
// Adding a brain: append it to BRAIN_ORDER / BRAIN_DEFS below. Instruments
// built with brainParamsFor() pick up the selector option and the parameter
// manifest automatically; the panel hides parameters whose `brain`/`brains`
// owner is not the active brain. Brain-bus publishing is publishBrainBus().
//
// Parameter keys are flat track keys (the FM6 lane defined them first, so the
// canonical names are `arp_*`, `riff_*`, `jazz_*`, `listen_*`). An instrument
// with legacy unprefixed names passes a rename map to brainParamsFor() and to
// every brainEvents()/brainPlan() call (canonical key -> track key).

import { planBar as riffPlanBar, SCALES as RIFF_SCALES } from './riff-core.js';
import { planKeys, planSolo, JAZZ_FORMS, chordAt, qualityOf } from './jazz-core.js';
import {
  HARMONY_BUS,
  mod12,
  readActiveHarmony,
  scaleIndexFor,
} from './harmony-bus.js';
import { BRAIN_BUS, publishBrainState, readBrainState } from './brain-bus.js';

export { BRAIN_BUS };

export const BRAIN_LABELS = {
  off: 'Off',
  arp: 'Arp',
  riff: 'Riff',
  jazzPad: 'Jazz Pad',
  jazzSolo: 'Jazz Solo',
  listen: 'Listen',
};
// Order = slider indices. Never reorder: tracks store the index in `brain`.
export const BRAIN_ORDER = ['off', 'arp', 'riff', 'jazzPad', 'jazzSolo', 'listen'];
export const BRAIN_IDS = BRAIN_ORDER.slice();
export const BRAIN_OPTIONS = BRAIN_IDS.map((id) => BRAIN_LABELS[id]);
export const DEFAULT_BRAIN = 'arp';

export const ARP_SCALES = [
  { name: 'Minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10] },
  { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  { name: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
];
export const ROOT_LABELS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const LISTEN_OWNER_OPTIONS = ['Auto', 'Aether Pads', 'FM6', 'Arp', 'Riff', 'Jazz Pad', 'Jazz Solo'];
export const LISTEN_OWNER_IDS = ['auto', 'aether', 'fm6', 'arp', 'riff', 'jazzpad', 'jazzsolo'];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clampInt = (v, lo, hi) => clamp(Math.round(Number(v) || 0), lo, hi);
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

function hash(seed, a, b, c) {
  let h = (Math.imul((Math.round(Number(seed) || 0) + 1) >>> 0, 374761393)
    ^ Math.imul((a + 1) >>> 0, 668265263)
    ^ Math.imul((b + 1) >>> 0, 2147483647)
    ^ Math.imul((c + 1) >>> 0, 1274126177)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function degreeToMidi(degree, root, oct, scale) {
  const steps = scale.steps;
  const n = steps.length;
  const d = Math.round(Number(degree) || 0);
  const octs = Math.floor(d / n);
  const idx = ((d % n) + n) % n;
  return 48 + root + 12 * oct + 12 * octs + steps[idx];
}

const CHORD_DEGREES = [0, 3, 4, 5];
const ARP = [0, 2, 4, 7, 4, 2, 4, 7];

// ── Planners ───────────────────────────────────────────────────────────────

// Arp: 16th-step deterministic arpeggio in the selected scale.
export function planArpBar(P, bar) {
  const dens = clamp(num(P.arp_dens, 0.55), 0, 1);
  if (dens <= 0.001) return [];
  const pulses = clampInt(dens * 16, 1, 16);
  const scale = ARP_SCALES[clampInt(P.arp_scale, 0, ARP_SCALES.length - 1)];
  const root = clampInt(P.arp_root, 0, 11);
  const oct = clampInt(P.arp_oct, -2, 2);
  const chord = CHORD_DEGREES[((bar % 4) + 4) % 4];
  const seed = Math.round(num(P.arp_seed, 7));
  const events = [];
  let pos = 0;
  for (let i = 0; i < 16; i++) {
    if ((i * pulses) % 16 >= pulses) continue;
    let degree = chord + ARP[(pos + bar + seed) % ARP.length];
    if (hash(seed, bar, pos, 7) > 0.86) degree += scale.steps.length;
    const midi = degreeToMidi(degree, root, oct, scale);
    const onBeat = i % 4 === 0;
    const vel = onBeat ? 1 : 0.72 + 0.2 * hash(seed, bar, pos, 3);
    events.push({ slot: i, midi, dur: 1 / 16, vel });
    pos++;
  }
  return events;
}

function riffInput(P) {
  return {
    root: clampInt(P.riff_root, 0, 11),
    mode: clampInt(P.riff_mode, 0, RIFF_SCALES.length - 1),
    oct: clampInt(P.riff_oct, -2, 2),
    dens: clamp(num(P.riff_dens, 0.62), 0, 1),
    len: clampInt(P.riff_len, 4, 16),
    seed: Math.round(num(P.riff_seed, 7)),
    span: clampInt(P.riff_span, 4, 16),
    euclid: clamp(num(P.riff_euclid, 0.7), 0, 1),
    leap: clamp(num(P.riff_leap, 0.35), 0, 1),
    anchor: clamp(num(P.riff_anchor, 0.6), 0, 1),
    vary: clamp(num(P.riff_vary, 0.35), 0, 1),
    turn: clamp(num(P.riff_turn, 0.6), 0, 1),
    acc: clamp(num(P.riff_acc, 0.28), 0, 1),
    follow: 0,
  };
}

// Riff: the shared Techno Riff planBar, normalized to events. `key` overrides
// root/mode (track key detection). Returns the rich plan too so the
// visualizer can draw the degree grid / phrase rules.
function riffPlan(P, bar, key = null) {
  const plan = riffPlanBar(riffInput(P), bar, key);
  const events = plan.notes.filter((n) => n.on).map((n) => ({
    slot: n.step,
    midi: n.midi,
    dur: 0.25,
    vel: n.acc ? 1 : 0.78,
    acc: n.acc,
  }));
  return { events, plan };
}

export function planRiffBar(P, bar, ctx = {}) {
  return riffPlan(P, bar, ctx.key || null).events;
}

function jazzP(P) {
  const form = clampInt(P.jazz_form, 0, JAZZ_FORMS.length - 1);
  return {
    root: clampInt(P.jazz_root, 0, 11),
    form,
    mood: clamp(num(P.jazz_mood, 0.55), 0, 1),
    dens: clamp(num(P.jazz_dens, 0.75), 0, 1),
    spice: clamp(num(P.jazz_spice, 0.25), 0, 1),
    swing: clamp(num(P.jazz_swing, 0.535), 0, 1),
    half: num(P.jazz_half, 0) >= 0.5 ? 1 : 0,
    seed: Math.round(num(P.jazz_seed, 34)),
    voicing: clampInt(P.jazz_pad_voicing, 0, 4),
    solo: clamp(num(P.jazz_solo_gate, 0.79), 0, 1),
    follow: num(P.jazz_follow, 0) >= 0.5 ? 1 : 0,
  };
}

// Jazz Pad: comping chords from planKeys, one event per chord tone.
export function planJazzPadBar(P, bar, bpm = 120) {
  const p = jazzP(P);
  const slow = p.half ? 2 : 1;
  const plan = planKeys(p, bar, bpm / slow);
  const oct = clampInt(P.jazz_pad_oct, -2, 2) * 12;
  const events = [];
  for (const hit of plan.hits) {
    const dur = Math.max(0.05, (hit.dur / 4) * slow);
    for (const midi of hit.pitches) {
      events.push({ slot: hit.slot, midi: midi + oct, dur, vel: hit.vel });
    }
  }
  return events;
}

// Jazz Solo: lead lines from planSolo.
export function planJazzSoloBar(P, bar, bpm = 120) {
  const p = jazzP(P);
  const slow = p.half ? 2 : 1;
  const plan = planSolo(p, bar, bpm / slow);
  const oct = clampInt(P.jazz_solo_oct, -2, 2) * 12;
  return plan.notes.map((n) => ({
    slot: n.slot,
    midi: n.midi + oct,
    dur: Math.max(0.05, (n.dur / 4) * slow),
    vel: n.vel,
  }));
}

// ── Parameter manifest ─────────────────────────────────────────────────────

// `brain` = single owning brain, `brains` = list of brains that use the param,
// absent = always visible. The panel hides rows whose owner is not active.
const ARP_PARAMS = [
  { key: 'arp_root', label: 'Root', def: 0, min: 0, max: 11, step: 1, options: ROOT_LABELS, group: 'Arp', parent: 'Brain', order: 10, brain: 'arp' },
  { key: 'arp_scale', label: 'Scale', def: 0, min: 0, max: 5, step: 1, options: ARP_SCALES.map((s) => s.name), group: 'Arp', parent: 'Brain', order: 11, brain: 'arp' },
  { key: 'arp_oct', label: 'Octave', def: 0, min: -2, max: 2, step: 1, group: 'Arp', parent: 'Brain', order: 12, brain: 'arp' },
  { key: 'arp_dens', label: 'Density', def: 0.55, min: 0, max: 1, step: 0.005, group: 'Arp', parent: 'Brain', order: 13, brain: 'arp' },
  { key: 'arp_gate', label: 'Gate', def: 0.85, min: 0.1, max: 2, step: 0.01, group: 'Arp', parent: 'Brain', order: 14, brain: 'arp' },
  { key: 'arp_seed', label: 'Seed', def: 7, min: 0, max: 64, step: 1, group: 'Arp', parent: 'Brain', order: 15, brain: 'arp' },
];

const RIFF_PARAMS = [
  { key: 'riff_root', label: 'Root', def: 0, min: 0, max: 11, step: 1, options: ROOT_LABELS, group: 'Riff', parent: 'Brain', order: 20, brain: 'riff' },
  { key: 'riff_mode', label: 'Mode', def: 1, min: 0, max: RIFF_SCALES.length - 1, step: 1, options: RIFF_SCALES.map((s) => s.name), group: 'Riff', parent: 'Brain', order: 21, brain: 'riff' },
  { key: 'riff_oct', label: 'Octave', def: 0, min: -2, max: 2, step: 1, group: 'Riff', parent: 'Brain', order: 22, brain: 'riff' },
  { key: 'riff_dens', label: 'Density', def: 0.62, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 23, brain: 'riff' },
  { key: 'riff_len', label: 'Length', def: 16, min: 4, max: 16, step: 1, group: 'Riff', parent: 'Brain', order: 24, brain: 'riff' },
  { key: 'riff_seed', label: 'Seed', def: 7, min: 0, max: 64, step: 1, group: 'Riff', parent: 'Brain', order: 25, brain: 'riff' },
  { key: 'riff_span', label: 'Span', def: 9, min: 4, max: 16, step: 1, group: 'Riff', parent: 'Brain', order: 26, brain: 'riff' },
  { key: 'riff_euclid', label: 'Euclid', def: 0.7, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 27, brain: 'riff' },
  { key: 'riff_leap', label: 'Leap', def: 0.35, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 28, brain: 'riff' },
  { key: 'riff_anchor', label: 'Anchor', def: 0.6, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 29, brain: 'riff' },
  { key: 'riff_vary', label: 'Vary', def: 0.35, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 30, brain: 'riff' },
  { key: 'riff_turn', label: 'Turn', def: 0.6, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 31, brain: 'riff' },
  { key: 'riff_acc', label: 'Accent', def: 0.28, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 32, brain: 'riff' },
];

const JAZZ_SHARED = [
  { key: 'jazz_root', label: 'Root', def: 3, min: 0, max: 11, step: 1, options: ROOT_LABELS, group: 'Jazz', parent: 'Brain', order: 40, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_form', label: 'Form', def: 1, min: 0, max: JAZZ_FORMS.length - 1, step: 1, options: JAZZ_FORMS.map((f) => f.name), group: 'Jazz', parent: 'Brain', order: 41, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_mood', label: 'Mood', def: 0.55, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 42, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_dens', label: 'Density', def: 0.75, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 43, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_spice', label: 'Spice', def: 0.25, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 44, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_swing', label: 'Swing', def: 0.535, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 45, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_half', label: 'Half-time', def: 0, min: 0, max: 1, step: 1, options: ['Normal', 'Half-time'], group: 'Jazz', parent: 'Brain', order: 46, brains: ['jazzPad', 'jazzSolo'] },
  { key: 'jazz_seed', label: 'Seed', def: 34, min: 0, max: 64, step: 1, group: 'Jazz', parent: 'Brain', order: 47, brains: ['jazzPad', 'jazzSolo'] },
];

const JAZZ_PAD_PARAMS = [
  { key: 'jazz_pad_voicing', label: 'Pad voicing', def: 4, min: 0, max: 4, step: 1, options: ['Auto', 'Rootless', 'Quartal', 'Open', 'Wide'], group: 'Jazz', parent: 'Brain', order: 49, brain: 'jazzPad' },
  { key: 'jazz_pad_oct', label: 'Pad octave', def: -1, min: -2, max: 2, step: 1, group: 'Jazz', parent: 'Brain', order: 50, brain: 'jazzPad' },
];

const JAZZ_SOLO_PARAMS = [
  { key: 'jazz_solo_gate', label: 'Solo gate', def: 0.79, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 51, brain: 'jazzSolo' },
  { key: 'jazz_solo_oct', label: 'Solo octave', def: 0, min: -2, max: 2, step: 1, group: 'Jazz', parent: 'Brain', order: 52, brain: 'jazzSolo' },
];

const LISTEN_PARAMS = [
  { key: 'listen_bus', label: 'Bus', def: 0, min: 0, max: 0, step: 1, options: ['Brain'], group: 'Listen', parent: 'Brain', order: 60, brain: 'listen' },
  { key: 'listen_owner', label: 'Owner', def: 0, min: 0, max: LISTEN_OWNER_OPTIONS.length - 1, step: 1, options: LISTEN_OWNER_OPTIONS, group: 'Listen', parent: 'Brain', order: 61, brain: 'listen' },
  { key: 'listen_oct', label: 'Octave', def: 0, min: -2, max: 2, step: 1, group: 'Listen', parent: 'Brain', order: 62, brain: 'listen' },
];

// Shared harmony-follow switch: any generative brain takes root/scale from
// the lane that currently leads the Harmony bus.
export const BRAIN_FOLLOW_PARAM = {
  key: 'jazz_follow', label: 'Follow harmony', def: 0, min: 0, max: 1, step: 1,
  options: ['Manual', 'Harmony'], group: 'Brain', order: 2,
  brains: ['arp', 'riff', 'jazzPad', 'jazzSolo'],
  desc: 'Take root and scale from the Harmony leader instead of the Root/Scale sliders.',
  tip: 'Manual = use this lane\'s own Root/Scale; Harmony = follow the lane that leads the Harmony bus.',
};

export function brainSelectorParam(def = DEFAULT_BRAIN) {
  const index = typeof def === 'number' ? def : Math.max(0, BRAIN_IDS.indexOf(def));
  return {
    key: 'brain', label: 'Brain', def: clampInt(index, 0, BRAIN_IDS.length - 1),
    min: 0, max: BRAIN_IDS.length - 1, step: 1, options: BRAIN_OPTIONS.slice(),
    group: 'Brain', order: 1,
    desc: 'Note generator: Off / Arp / Riff / Jazz Pad / Jazz Solo / Listen. Only the active brain\'s controls are shown.',
    tip: 'Off = silent (voice only, notes come from another lane); Listen = re-voice another lane\'s Brain bus events.',
  };
}

// Canonical manifest (FM6 naming): selector, follow switch, every brain.
export const BRAIN_PARAMS = [
  brainSelectorParam(DEFAULT_BRAIN),
  BRAIN_FOLLOW_PARAM,
  ...ARP_PARAMS,
  ...RIFF_PARAMS,
  ...JAZZ_SHARED,
  ...JAZZ_PAD_PARAMS,
  ...JAZZ_SOLO_PARAMS,
  ...LISTEN_PARAMS,
];

export const BRAIN_DEFAULTS = Object.fromEntries(BRAIN_PARAMS.map((p) => [p.key, p.def]));

// Build the brain part of an instrument manifest.
//   opts.rename      { canonicalKey: trackKey }  legacy unprefixed slider names
//   opts.defaultBrain brain id or index for the selector default
//   opts.only        restrict to some brain ids
export function brainParamsFor(opts = {}) {
  const rename = opts.rename && typeof opts.rename === 'object' ? opts.rename : {};
  const only = Array.isArray(opts.only) ? new Set(opts.only.map(String)) : null;
  const out = [];
  for (const p of BRAIN_PARAMS) {
    if (p.key === 'brain') continue;
    const owners = paramBrains(p);
    if (only && owners && !owners.some((id) => only.has(id))) continue;
    const key = rename[p.key] || p.key;
    out.push({
      ...p,
      key,
      ...(key !== p.key ? { canonical: p.key } : {}),
      ...(p.options ? { options: p.options.slice() } : {}),
    });
  }
  return [brainSelectorParam(opts.defaultBrain ?? DEFAULT_BRAIN), ...out];
}

export function paramBrains(p) {
  if (!p) return null;
  if (p.brain) return [String(p.brain)];
  if (Array.isArray(p.brains) && p.brains.length) return p.brains.map(String);
  return null;
}

export function paramVisibleForBrain(p, brainId) {
  const owners = paramBrains(p);
  return !owners || owners.includes(String(brainId));
}

// ── Brain descriptors ──────────────────────────────────────────────────────

const JAZZ_BRAIN = {
  harmonyRole: 'lead',
  follow: (P, st) => ({ ...P, jazz_root: mod12(st.key.root) }),
  harmony: (P, bar) => {
    const jp = jazzP(P);
    const root = jp.root;
    const chord = chordAt(jp, bar);
    const q = chord ? qualityOf(chord) : null;
    const scaleSteps = q && q.scale ? q.scale : [0, 2, 3, 5, 7, 8, 10];
    const chordPcs = chord
      ? (Array.isArray(chord.pcs) && chord.pcs.length
        ? chord.pcs.map(mod12)
        : (q && Array.isArray(q.tones) ? q.tones : [0]).map((t) => mod12(chord.root + t)))
      : null;
    return {
      key: { root, mode: 'aeolian' },
      scale: { id: 'aeolian', root, steps: scaleSteps.slice() },
      chord: chord ? { root: mod12(chord.root), quality: chord.quality, pcs: chordPcs, bar } : null,
    };
  },
  busState: (P, bar, harmony) => {
    const jp = jazzP(P);
    return {
      bar,
      leader: true,
      mood: jp.mood,
      dens: jp.dens,
      swing: jp.swing,
      half: jp.half,
      form: jp.form,
      root: jp.root,
      voicing: jp.voicing,
      spice: jp.spice,
      seed: jp.seed,
      key: harmony?.key || null,
      scale: harmony?.scale || null,
      chord: harmony?.chord || null,
    };
  },
};

const BRAIN_DEFS = {
  off: {
    id: 'off',
    label: BRAIN_LABELS.off,
    harmonyRole: 'none',
    params: [],
    plan: () => [],
  },
  arp: {
    id: 'arp',
    label: BRAIN_LABELS.arp,
    harmonyRole: 'lead',
    params: ARP_PARAMS,
    plan: (P, bar) => planArpBar(P, bar),
    gate: (P) => clamp(num(P.arp_gate, 0.85), 0.1, 2),
    follow: (P, st) => {
      const root = mod12(st.key.root);
      const mode = String(st.key.mode || '').toLowerCase();
      const steps = st.scale && Array.isArray(st.scale.steps) ? st.scale.steps : null;
      const idx = scaleIndexFor(mode, steps, ARP_SCALES);
      return { ...P, arp_root: root, ...(idx >= 0 ? { arp_scale: idx } : {}) };
    },
    harmony: (P) => {
      const root = clampInt(P.arp_root, 0, 11);
      const sc = ARP_SCALES[clampInt(P.arp_scale, 0, ARP_SCALES.length - 1)] || ARP_SCALES[0];
      const mode = sc.name.toLowerCase().replace(/\s+/g, '-');
      return { key: { root, mode }, scale: { id: mode, root, steps: sc.steps.slice() }, chord: null };
    },
  },
  riff: {
    id: 'riff',
    label: BRAIN_LABELS.riff,
    harmonyRole: 'lead',
    params: RIFF_PARAMS,
    plan: (P, bar, ctx) => planRiffBar(P, bar, ctx),
    planInfo: (P, bar, ctx) => {
      const { events, plan } = riffPlan(P, bar, ctx.key || null);
      return { events, info: plan };
    },
    follow: (P, st) => {
      const root = mod12(st.key.root);
      const mode = String(st.key.mode || '').toLowerCase();
      const steps = st.scale && Array.isArray(st.scale.steps) ? st.scale.steps : null;
      const idx = scaleIndexFor(mode, steps, RIFF_SCALES);
      return { ...P, riff_root: root, ...(idx >= 0 ? { riff_mode: idx } : {}) };
    },
    harmony: (P) => {
      const root = clampInt(P.riff_root, 0, 11);
      const sc = RIFF_SCALES[clampInt(P.riff_mode, 0, RIFF_SCALES.length - 1)] || RIFF_SCALES[0];
      return { key: { root, mode: sc.id }, scale: { id: sc.id, root, steps: sc.steps.slice() }, chord: null };
    },
  },
  jazzPad: {
    id: 'jazzPad',
    label: BRAIN_LABELS.jazzPad,
    params: [...JAZZ_SHARED, ...JAZZ_PAD_PARAMS],
    plan: (P, bar, ctx) => planJazzPadBar(P, bar, ctx.bpm ?? 120),
    ...JAZZ_BRAIN,
  },
  jazzSolo: {
    id: 'jazzSolo',
    label: BRAIN_LABELS.jazzSolo,
    params: [...JAZZ_SHARED, ...JAZZ_SOLO_PARAMS],
    plan: (P, bar, ctx) => planJazzSoloBar(P, bar, ctx.bpm ?? 120),
    ...JAZZ_BRAIN,
  },
  listen: {
    id: 'listen',
    label: BRAIN_LABELS.listen,
    harmonyRole: 'none',
    params: LISTEN_PARAMS,
    listen: true,
    plan: () => [],
  },
};

export const BRAINS = BRAIN_ORDER.map((id) => BRAIN_DEFS[id]).filter(Boolean);
const BRAIN_MAP = new Map(BRAINS.map((b) => [b.id, b]));

// ── Dispatch ───────────────────────────────────────────────────────────────

export function brainById(id) {
  return BRAIN_MAP.get(String(id)) || null;
}

export function brainIndex(id) {
  return Math.max(0, BRAIN_IDS.indexOf(String(id)));
}

// Slider value -> brain id. Unknown/blank values fall back to `fallback`.
export function brainIdOf(v, fallback = DEFAULT_BRAIN) {
  if (v == null || v === '' || !Number.isFinite(Number(v))) return fallback;
  return BRAIN_IDS[clampInt(v, 0, BRAIN_IDS.length - 1)] || fallback;
}

// Instruments with legacy slider names pass `rename` ({ canonical: trackKey });
// a canonical value produced by follow() wins over the renamed track slider.
export function canonicalizeBrainParams(P, rename) {
  if (!rename) return P;
  let out = null;
  for (const [canon, track] of Object.entries(rename)) {
    if (P[canon] === undefined && P[track] !== undefined) {
      if (!out) out = { ...P };
      out[canon] = P[track];
    }
  }
  return out || P;
}

function applyBrainFollow(brain, P, bar, ctx) {
  if (!brain.follow) return P;
  const followKey = ctx.followParam || BRAIN_FOLLOW_PARAM.key;
  if (num(P[followKey], 0) < 0.5) return P;
  const st = readActiveHarmony(bar, ctx.harmonyBus || HARMONY_BUS);
  if (!st || !st.key || !Number.isFinite(Number(st.key.root))) return P;
  const next = brain.follow(canonicalizeBrainParams(P, ctx.rename), st);
  return next ? { ...next, [followKey]: 0 } : P;
}

// Listen: re-voice another lane's published Brain-bus events, transposed.
export function listenEvents(P, bar, selfOwner, bus = BRAIN_BUS) {
  const ownerIdx = clampInt(P.listen_owner, 0, LISTEN_OWNER_IDS.length - 1);
  const owner = LISTEN_OWNER_IDS[ownerIdx];
  const st = readBrainState(bus, bar, owner, { excludeOwner: selfOwner || null });
  const oct = clampInt(P.listen_oct, -2, 2) * 12;
  return (st?.events || []).map((e) => ({ ...e, midi: e.midi + oct }));
}

// Full dispatch: follow (unless ctx.follow === false) -> listen -> plan.
// Returns `{ brain, events, info }`; `info` is brain-specific metadata (the
// Riff brain returns its degree/phrase plan for the visualizer).
export function brainPlan(brainId, P, bar, ctx = {}) {
  const brain = brainById(brainId);
  if (!brain) return { brain: String(brainId || 'off'), events: [], info: null };
  if (brain.listen) {
    return { brain: brain.id, events: listenEvents(P, bar, ctx.selfOwner, ctx.bus), info: null };
  }
  if (!brain.plan) return { brain: brain.id, events: [], info: null };
  const PP = ctx.follow === false ? P : applyBrainFollow(brain, P, bar, ctx);
  const canon = canonicalizeBrainParams(PP, ctx.rename);
  if (brain.planInfo) {
    const res = brain.planInfo(canon, bar, ctx);
    return { brain: brain.id, events: res?.events || [], info: res?.info ?? null };
  }
  return { brain: brain.id, events: brain.plan(canon, bar, ctx) || [], info: null };
}

export function brainEvents(brainId, P, bar, ctx = {}) {
  return brainPlan(brainId, P, bar, ctx).events;
}

// Raw planner without harmony follow / listen handling (legacy helper API).
export function planBrain(brain, P, bar, ctx = {}) {
  const b = brainById(brain);
  if (!b || b.listen || !b.plan) return [];
  const canon = canonicalizeBrainParams(P, ctx.rename);
  return b.plan(canon, bar, ctx) || [];
}

export function brainHarmony(brainId, P, bar, ctx = {}) {
  const brain = brainById(brainId);
  if (!brain || !brain.harmony) return null;
  return brain.harmony(canonicalizeBrainParams(P, ctx.rename), bar, ctx) || null;
}

export function brainBusState(brainId, P, bar, harmony, ctx = {}) {
  const brain = brainById(brainId);
  if (!brain || !brain.busState) return null;
  return brain.busState(canonicalizeBrainParams(P, ctx.rename), bar, harmony, ctx) || null;
}

export function brainGate(brainId, P) {
  const brain = brainById(brainId);
  return brain && brain.gate ? brain.gate(P) : 1;
}

// True for brains that generate notes and therefore may lead the Brain bus.
export function brainPublishes(brainId) {
  const brain = brainById(brainId);
  return !!(brain && brain.plan && !brain.listen && brain.id !== 'off');
}

// Publish a lane's planned bar events on the Brain bus (Brain.<owner>) so any
// other lane can re-voice them with the Listen brain.
//   brainOf(P) -> brain id at this bar
//   eventsAt(P, bar, brain) -> events for the bar
export function publishBrainBus({
  core, grid, acc, owner, source, label, bus = BRAIN_BUS, brainOf, eventsAt,
}) {
  const pure = core?.pure;
  if (!grid || !acc || typeof pure !== 'function' || !owner) return null;
  const state = grid.fmap((info) => (P) => {
    const brain = brainOf(P);
    const events = [];
    if (brainPublishes(brain)) {
      for (const e of eventsAt(P, info.bar, brain) || []) {
        events.push({ bar: info.bar, slot: e.slot, midi: e.midi, dur: e.dur, vel: e.vel });
      }
    }
    return pure({ bar: info.bar, owner, source, brain, label, leader: true, events });
  }).appLeft(acc).squeezeJoin();
  publishBrainState(bus, owner, state, { owner, source, leader: true });
  return state;
}
