// Dark Drone: $: darkDrone({ label: 'dark.machine', vol: slider(0.8, 0, 1.5, 0.01) })
// Rough basses, glassy highs, hell gates, cracking planets, distorted noise.
// No formants and no voices. Darkness comes from minor, register and grit;
// tritones and minor seconds live only behind the `dissonance` slider (0 = off).
// Same engine as the Drone Machine: follows the Harmony Bus, else plays minor.
import { labelParams } from './param-labels.js';

import { makeDroneEngine } from './drone.js'
import { ROLE_OPTIONS, mod12 } from './harmony-bus.js'

export const DARK_ORBIT = 8
const SLOTS = 8

// Boom and crackle: now and then something huge breaks.
function crack({ p, bar, slot, unit, h, hash, hz }) {
  const span = 4 * unit
  const block = Math.floor(bar / span)
  if (block < 1 || hash(p.seed, 201, block) > 0.25 + 0.6 * p.presence) return null
  const at = block * span + Math.floor(hash(p.seed, 202, block) * unit)
  const since = (bar - at) * SLOTS + slot
  if (since < 0 || since >= SLOTS) return null
  const id = bar * SLOTS + slot
  const events = []
  if (since === 0) {
    const f = hz(26 + mod12(h.root - 2))
    events.push({ s: 'sine', freq: f, gain: 0.3, penv: 24, pdecay: 0.12, distort: 1.2, distortvol: 0.45, pan: 0.5 })
    events.push({ s: 'brown', gain: 0.22, cutoff: 700, lpenv: 3, lpattack: 0.01, lpdecay: 1.5, lpsustain: 0, pan: 0.5 })
  }
  // splinters thin out as the break dies down
  if (since > 0 && hash(p.seed, 203, id) > 0.85 - since * 0.09) return events.length ? { events, clip: 2 / SLOTS, attack: 0.005, release: 3 } : null
  events.push({
    s: 'crackle', density: 0.03 + 0.2 * hash(p.seed, 204, id), gain: 0.3 * (1 - since / (SLOTS + 2)),
    hcutoff: 250, cutoff: 1500 + 6000 * hash(p.seed, 205, id), distort: 1.5, distortvol: 0.35,
    pan: 0.15 + 0.7 * hash(p.seed, 206, id),
  })
  return { events, clip: (since === 0 ? 2 : 1) / SLOTS, attack: 0.005, release: since === 0 ? 3 : 0.5 }
}

export const DARK_LAYERS = [
  { id: 'abyss', title: 'Abyss Sub', per: 7, len: 9, off: 0, lo: 26, hi: 40, n: 1, att: 5, rel: 7, role: 'root', always: 0.9 },
  { id: 'rust', title: 'Rust Bass', per: 6, len: 6, off: 0, lo: 33, hi: 50, n: 2, att: 3, rel: 6, role: 'base', always: 0.85 },
  { id: 'grind', title: 'Grind Bass', per: 11, len: 5, off: 3, lo: 33, hi: 47, n: 1, att: 3, rel: 5, role: 'root' },
  { id: 'shroud', title: 'Shroud', per: 9, len: 7, off: 1, lo: 48, hi: 64, n: 3, att: 6, rel: 7, role: 'chord' },
  { id: 'iron', title: 'Bowed Iron', per: 8, len: 5, off: 4, lo: 57, hi: 79, n: 2, att: 4, rel: 6, role: 'chord' },
  { id: 'glass', title: 'Glass', per: 5, len: 5, off: 1, lo: 81, hi: 98, n: 2, att: 3, rel: 6, role: 'color' },
  { id: 'shard', title: 'Glass Edge', per: 4, len: 2, off: 2, lo: 86, hi: 103, n: 1, att: 1.5, rel: 4, role: 'color' },
  { id: 'frost', title: 'Frost', per: 9, len: 5, off: 3, lo: 60, hi: 72, n: 1, att: 5, rel: 6, role: 'noise' },
  { id: 'void', title: 'Void Wind', per: 4, len: 4.5, off: 0, lo: 40, hi: 52, n: 1, att: 5, rel: 7, role: 'noise' },
  { id: 'gates', title: 'Hell Gates', per: 12, len: 5, off: 2, lo: 33, hi: 45, n: 1, att: 4, rel: 6, role: 'root' },
  { id: 'crack', title: 'Cracking Planets', per: 1, len: 1, off: 0, lo: 24, hi: 36, n: 1, att: 0.01, rel: 3, role: 'burst', burst: crack },
  { id: 'noise', title: 'Distortion Noise', per: 10, len: 4, off: 6, lo: 45, hi: 57, n: 1, att: 4, rel: 5, role: 'noise' },
  { id: 'dissonance', title: 'Dissonance', per: 5, len: 6, off: 0, lo: 50, hi: 68, n: 2, att: 4, rel: 5, role: 'evil', always: 1, volKey: 'dissonance' },
]

const P = (key, def, min, max, step, options) => ({ key, def, min, max, step, ...(options ? { options } : {}) })
export const DARK_PARAMS = labelParams([
  P('vol', 0.8, 0, 1.5, 0.01),
  P('harmonyRole', 0, 0, 3, 1, ROLE_OPTIONS),
  P('root', 2, 0, 11, 1),
  P('presence', 0.7, 0, 1, 0.01),
  P('length', 1, 0.5, 2, 0.01),
  P('swell', 1, 0.2, 2, 0.01),
  P('bright', 0.5, 0, 1, 0.01),
  P('grit', 0.5, 0, 1, 0.01),
  P('beat', 0.6, 0, 6, 0.05),
  P('wow', 0.3, 0, 1, 0.01),
  P('space', 0.75, 0, 1, 0.01),
  P('echo', 0.35, 0, 1, 0.01),
  P('dissonance', 0, 0, 1, 0.01),
  P('seed', 1, 1, 99, 1),
  ...DARK_LAYERS.filter((l) => !l.volKey).map((l) => P(`${l.id}_vol`, 1, 0, 2, 0.01)),
])

const semis = (f, n) => f * Math.pow(2, n / 12)

// `drive` returns distortion with its loudness compensation.
function paint(id, midi, v, p, r) {
  const f = 440 * Math.pow(2, (midi - 69) / 12)
  const b = p.bright
  const g = p.grit
  const beat = p.beat * (1 + v * 0.3)
  const side = v % 2 ? 1 : -1
  const wow = { vib: 0.13 + 0.2 * r, vibmod: p.wow * 0.18 }
  const drive = (k) => (g > 0.01 ? { distort: k * g, distortvol: 1 / (1 + 1.3 * k * g) } : {})
  const pair = (s, gain, extra = {}) => [
    { s, freq: f, gain, pan: 0.26 - 0.04 * v, ...extra },
    { s, freq: f + beat, gain, pan: 0.74 + 0.04 * v, ...extra },
  ]
  switch (id) {
    case 'abyss': return [
      { s: 'sine', freq: f, gain: 0.15, pan: 0.5 },
      { s: 'triangle', freq: f * 2 + beat * 0.25, gain: 0.06, cutoff: 260, pan: 0.5 },
    ]
    case 'rust': return [-0.13, 0.13].map((d, i) => ({
      s: i ? 'square' : 'sawtooth', freq: semis(f, d), gain: i ? 0.06 : 0.09, noise: 0.08 * g,
      cutoff: 420 + 1500 * b, resonance: 7, lpenv: 1.6 + g, lpattack: 4 + 3 * r, lpdecay: 5, lpsustain: 0.25,
      pan: i ? 0.68 : 0.32, ...wow, ...drive(2.4),
    }))
    case 'grind': return [{
      s: 'sine', freq: f, gain: 0.11, fmi: 1.5 + 4 * g, fmh: 0.5, fmattack: 3, fmdecay: 5, fmsustain: 0.4,
      cutoff: 700 + 2400 * b, resonance: 8, lpenv: 1.5, lpattack: 3, lpdecay: 4, lpsustain: 0.3,
      vib: 0.3, vibmod: p.wow * 0.1, pan: 0.5, ...drive(1.4),
    }]
    case 'shroud': return [{
      s: 'sawtooth', freq: semis(f, 0.07 * side), gain: 0.032, cutoff: 600 + 2200 * b, hcutoff: 110,
      pan: 0.5 + side * (0.15 + 0.1 * v), ...wow,
    }]
    case 'iron': return [{ s: 'white', bandf: f, bandq: 28, gain: 1.4, pan: 0.5 + side * 0.3, ...drive(0.8) },
      { s: 'sawtooth', freq: semis(f, 0.05), gain: 0.04, bandf: f * 3, bandq: 5, pan: 0.5 - side * 0.3, ...wow }]
    case 'glass': return pair('sine', 0.02 + 0.016 * b, { fmi: 0.35 + 0.5 * b, fmh: 2 })
    case 'shard': return pair('sine', 0.014 + 0.012 * b, { fmi: 0.6, fmh: 4, vib: 6 + 2 * r, vibmod: 0.04 })
    case 'frost': return [{ s: 'white', gain: 0.016, hcutoff: 5000 + 3000 * r, cutoff: 9000 + 7000 * b, pan: 0.15 + 0.7 * r }]
    case 'void': return [{ s: 'brown', gain: 0.16, cutoff: 200 + 500 * b + 300 * r, resonance: 5, pan: 0.25 + 0.5 * r }]
    case 'gates': return [
      { s: 'sawtooth', freq: f, gain: 0.08, cutoff: 70, resonance: 10, lpenv: 4.5, lpattack: 7, lpdecay: 6, lpsustain: 0.2, penv: -3, pattack: 8, pan: 0.35, ...drive(2.8) },
      { s: 'sawtooth', freq: f + 0.8, gain: 0.08, cutoff: 70, resonance: 10, lpenv: 4.5, lpattack: 8, lpdecay: 6, lpsustain: 0.2, penv: -3, pattack: 9, pan: 0.65, ...drive(2.8) },
      { s: 'brown', gain: 0.2, cutoff: 90, lpenv: 4, lpattack: 8, lpdecay: 5, lpsustain: 0.2, pan: 0.5 },
      // the hinge: a narrow band dragged upward
      { s: 'pink', gain: 0.5, bandf: f * 6, bandq: 30, bpenv: 1.3, bpattack: 7, bpdecay: 4, bpsustain: 0.4, pan: 0.2 + 0.6 * r },
    ]
    case 'noise': return [{
      s: 'pink', gain: 0.22, bandf: 500 + 2600 * r * (0.4 + b), bandq: 2.5, crush: 9 - 4 * g,
      distort: 1 + 2.5 * g, distortvol: 1 / (2.5 + 4 * g), phaserrate: 0.15, phaserdepth: 0.7, pan: 0.2 + 0.6 * r,
    }]
    case 'dissonance': return pair('sawtooth', 0.022, { cutoff: 500 + 2500 * b, ...wow })
    default: return []
  }
}

const DARK = {
  prefix: 'dark', orbit: DARK_ORBIT, mode: 'aeolian', quality: 'm',
  chord: [0, 3, 7], color: [0, 3, 7, 10],
  layers: DARK_LAYERS, params: DARK_PARAMS, paint, trim: 2, level: { abyss: 1.4, glass: 3, shard: 2.6, iron: 3, noise: 2.6, frost: 2.4 },
}

export const makeDarkDrone = (host) => makeDroneEngine(host, DARK)
export { DARK }
