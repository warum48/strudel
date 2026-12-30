// FM6 swappable brains: pure note planners + their prefixed parameter
// manifests. Existing planners stay the single source of truth:
//   arp       — extracted from the FM6 prototype;
//   riff      — web/techno-riff.js planBar;
//   jazzPad   — web/jazz-core.js planKeys;
//   jazzSolo  — web/jazz-core.js planSolo;
//   listen    — re-voices another lane's Brain-bus events (handled by fm6.js);
//   off       — silent (voice only, notes come from a separate lane).
// Every planner returns events `{ slot, midi, dur, vel }`, where `slot` is a
// 16th step in the bar and `dur` is in bars.

import { planBar as riffPlanBar, RIFF_BRAIN_PARAMS, SCALES as RIFF_SCALES } from './techno-riff.js';
import { planKeys, planSolo, JAZZ_FORMS } from './jazz-core.js';

export const BRAIN_IDS = ['off', 'arp', 'riff', 'jazzPad', 'jazzSolo', 'listen'];
export const BRAIN_OPTIONS = ['Off', 'Arp', 'Riff', 'Jazz Pad', 'Jazz Solo', 'Listen'];
export const BRAIN_LABELS = Object.fromEntries(BRAIN_IDS.map((id, i) => [id, BRAIN_OPTIONS[i]]));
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

// Riff: adapts the shared Techno Riff planBar to normalized events.
export function planRiffBar(P, bar) {
  const riffP = {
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
  const plan = riffPlanBar(riffP, bar);
  return plan.notes.filter((n) => n.on).map((n) => ({
    slot: n.step,
    midi: n.midi,
    dur: 0.25,
    vel: n.acc ? 1 : 0.78,
    acc: n.acc,
  }));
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

export function planBrain(brain, P, bar, ctx = {}) {
  switch (brain) {
    case 'arp': return planArpBar(P, bar);
    case 'riff': return planRiffBar(P, bar);
    case 'jazzPad': return planJazzPadBar(P, bar, ctx.bpm ?? 120);
    case 'jazzSolo': return planJazzSoloBar(P, bar, ctx.bpm ?? 120);
    case 'off':
    case 'listen':
    default:
      return [];
  }
}

// Prefixed parameter manifest. Every key is flat in the track call; `group`
// and `parent` drive the collapsible panel sections.
export const BRAIN_PARAMS = [
  { key: 'brain', label: 'Brain', def: 1, min: 0, max: 5, step: 1, options: BRAIN_OPTIONS, group: 'Brain', order: 1, tip: 'Note generator for the FM6 voice. Off = notes come from another lane.' },

  { key: 'arp_root', label: 'Root', def: 0, min: 0, max: 11, step: 1, options: ROOT_LABELS, group: 'Arp', parent: 'Brain', order: 10 },
  { key: 'arp_scale', label: 'Scale', def: 0, min: 0, max: 5, step: 1, options: ARP_SCALES.map((s) => s.name), group: 'Arp', parent: 'Brain', order: 11 },
  { key: 'arp_oct', label: 'Octave', def: 0, min: -2, max: 2, step: 1, group: 'Arp', parent: 'Brain', order: 12 },
  { key: 'arp_dens', label: 'Density', def: 0.55, min: 0, max: 1, step: 0.005, group: 'Arp', parent: 'Brain', order: 13 },
  { key: 'arp_gate', label: 'Gate', def: 0.85, min: 0.1, max: 2, step: 0.01, group: 'Arp', parent: 'Brain', order: 14 },
  { key: 'arp_seed', label: 'Seed', def: 7, min: 0, max: 64, step: 1, group: 'Arp', parent: 'Brain', order: 15 },

  { key: 'riff_root', label: 'Root', def: 0, min: 0, max: 11, step: 1, options: ROOT_LABELS, group: 'Riff', parent: 'Brain', order: 20 },
  { key: 'riff_mode', label: 'Mode', def: 1, min: 0, max: RIFF_SCALES.length - 1, step: 1, options: RIFF_SCALES.map((s) => s.name), group: 'Riff', parent: 'Brain', order: 21 },
  { key: 'riff_oct', label: 'Octave', def: 0, min: -2, max: 2, step: 1, group: 'Riff', parent: 'Brain', order: 22 },
  { key: 'riff_dens', label: 'Density', def: 0.62, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 23 },
  { key: 'riff_len', label: 'Length', def: 16, min: 4, max: 16, step: 1, group: 'Riff', parent: 'Brain', order: 24 },
  { key: 'riff_seed', label: 'Seed', def: 7, min: 0, max: 64, step: 1, group: 'Riff', parent: 'Brain', order: 25 },
  { key: 'riff_span', label: 'Span', def: 9, min: 4, max: 16, step: 1, group: 'Riff', parent: 'Brain', order: 26 },
  { key: 'riff_euclid', label: 'Euclid', def: 0.7, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 27 },
  { key: 'riff_leap', label: 'Leap', def: 0.35, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 28 },
  { key: 'riff_anchor', label: 'Anchor', def: 0.6, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 29 },
  { key: 'riff_vary', label: 'Vary', def: 0.35, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 30 },
  { key: 'riff_turn', label: 'Turn', def: 0.6, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 31 },
  { key: 'riff_acc', label: 'Accent', def: 0.28, min: 0, max: 1, step: 0.005, group: 'Riff', parent: 'Brain', order: 32 },

  { key: 'jazz_root', label: 'Root', def: 3, min: 0, max: 11, step: 1, options: ROOT_LABELS, group: 'Jazz', parent: 'Brain', order: 40 },
  { key: 'jazz_form', label: 'Form', def: 1, min: 0, max: JAZZ_FORMS.length - 1, step: 1, options: JAZZ_FORMS.map((f) => f.name), group: 'Jazz', parent: 'Brain', order: 41 },
  { key: 'jazz_mood', label: 'Mood', def: 0.55, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 42 },
  { key: 'jazz_dens', label: 'Density', def: 0.75, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 43 },
  { key: 'jazz_spice', label: 'Spice', def: 0.25, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 44 },
  { key: 'jazz_swing', label: 'Swing', def: 0.535, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 45 },
  { key: 'jazz_half', label: 'Half-time', def: 0, min: 0, max: 1, step: 1, options: ['Normal', 'Half-time'], group: 'Jazz', parent: 'Brain', order: 46 },
  { key: 'jazz_seed', label: 'Seed', def: 34, min: 0, max: 64, step: 1, group: 'Jazz', parent: 'Brain', order: 47 },
  { key: 'jazz_follow', label: 'Follow key', def: 0, min: 0, max: 1, step: 1, options: ['Manual', 'Track key'], group: 'Jazz', parent: 'Brain', order: 48 },
  { key: 'jazz_pad_voicing', label: 'Pad voicing', def: 4, min: 0, max: 4, step: 1, options: ['Auto', 'Rootless', 'Quartal', 'Open', 'Wide'], group: 'Jazz', parent: 'Brain', order: 49 },
  { key: 'jazz_pad_oct', label: 'Pad octave', def: -1, min: -2, max: 2, step: 1, group: 'Jazz', parent: 'Brain', order: 50 },
  { key: 'jazz_solo_gate', label: 'Solo gate', def: 0.79, min: 0, max: 1, step: 0.005, group: 'Jazz', parent: 'Brain', order: 51 },
  { key: 'jazz_solo_oct', label: 'Solo octave', def: 0, min: -2, max: 2, step: 1, group: 'Jazz', parent: 'Brain', order: 52 },

  { key: 'listen_bus', label: 'Bus', def: 0, min: 0, max: 0, step: 1, options: ['Brain'], group: 'Listen', parent: 'Brain', order: 60 },
  { key: 'listen_owner', label: 'Owner', def: 0, min: 0, max: LISTEN_OWNER_OPTIONS.length - 1, step: 1, options: LISTEN_OWNER_OPTIONS, group: 'Listen', parent: 'Brain', order: 61 },
  { key: 'listen_oct', label: 'Octave', def: 0, min: -2, max: 2, step: 1, group: 'Listen', parent: 'Brain', order: 62 },
];

export const BRAIN_DEFAULTS = Object.fromEntries(BRAIN_PARAMS.map((p) => [p.key, p.def]));
