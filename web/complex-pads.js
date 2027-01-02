// AETHER PADS generator for the STRUDEX panel.
//
// Encapsulated complex instrument: any track can add one lane
//
//   $: aetherPads({
//     label: 'aether.pads',
//     vol: slider(0.7, 0, 1.5, 0.01),
//     mode: slider(2, 0, 4, 1),
//     preset: slider(0, 0, 6, 1),
//     // ...harmony + voice params, see AETHER_PADS_PARAMS
//   })
//
// Harmony first, timbre second. A seeded harmony engine plays 3-6 pad voices
// inside a scale pool. Every note that enters is checked against the notes that
// are already sounding: an explicit pairwise interval filter plus a cluster
// penalty with a hard tension cap (`tens`) reject tritones, minor seconds,
// major sevenths and dense clusters, so the pad stays soft (no dominants, no
// drama). Two families of motion:
//   - square (modes 0, 1, 4): one chord per `hold` bars, all voices change on
//     the bar line (mode 1 ties common tones, mode 4 walks the chord roots with
//     the Techno Riff engine);
//   - smooth (modes 2, 3): every voice drifts on its own period, so chords
//     dissolve into each other (mode 3 adds a long root pedal).
// Seven stock synth presets are built from native oscillators only (saw/sine/
// FM/partials/filtered noise): no samples, no worklets.
//
// planPad(P, bar) is the one plan shared by the sound (slotPattern) and by the
// TONE ribbon (web/pads-viz.js), so the picture is what is played. All
// randomness is a seeded hash: the same sliders replay the same harmony.

import { labelParams } from './param-labels.js';

import { planBar as riffPlanBar } from './techno-riff.js'
import { canonicalMode, detectKey, parseKeyText, readTrackSource } from './key-detect.js'
import { HARMONY_BUS, ROLE_OPTIONS, roleName, mod12, scaleIndexFor, readActiveHarmony, publishHarmonyState, initialNum } from './harmony-bus.js'
import { getBus } from './cv-bus.js'
import { publishBrainState } from './brain-bus.js'
import { shouldLead, resolveLeaderKey } from './composer-election.js'
import { rememberLeaderKey, leaderOverrideKey } from './session-key.js'

export const MODE_NAMES = ['Blocks', 'Blocks Led', 'Drift', 'Pedal Drift', 'Riff Chords']
export const PRESET_NAMES = ['Juno Warm', 'Ice FM', 'Rhodes', 'Glass Organ', 'String Machine', 'Tape Haze', 'Air']
export const SCALES = [
  { id: 'aeolian', name: 'Aeolian', steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'dorian', name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'lydian', name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'ionian', name: 'Ionian', steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'mixolydian', name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'minpent', name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  { id: 'majpent', name: 'Major pentatonic', steps: [0, 2, 4, 7, 9] },
  { id: 'phrygian', name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10] },
]

export const AETHER_PADS_PARAMS = labelParams([
  { key: 'vol', def: 0.7, min: 0, max: 1.5, step: 0.01 },
  // harmony
  { key: 'mode', def: 2, min: 0, max: 4, step: 1, options: MODE_NAMES },
  { key: 'root', def: 2, min: 0, max: 11, step: 1 },
  { key: 'scale', def: 1, min: 0, max: 7, step: 1, options: SCALES.map((s) => s.name) },
  { key: 'follow', def: 0, min: 0, max: 1, step: 1 },
  { key: 'harmonyRole', def: 0, min: 0, max: 3, step: 1, options: ROLE_OPTIONS },
  { key: 'oct', def: 0, min: -1, max: 1, step: 1 },
  { key: 'voices', def: 5, min: 3, max: 6, step: 1 },
  { key: 'hold', def: 4, min: 1, max: 16, step: 1 },
  { key: 'tens', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'color', def: 0.45, min: 0, max: 1, step: 0.005 },
  { key: 'spread', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'drift', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'leap', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'stagger', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  // voice
  { key: 'preset', def: 0, min: 0, max: 6, step: 1, options: PRESET_NAMES },
  { key: 'bright', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'motion', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'att', def: 1.2, min: 0.02, max: 8, step: 0.02 },
  { key: 'rel', def: 3, min: 0.1, max: 12, step: 0.1 },
  { key: 'cut', def: 7000, min: 50, max: 16000, step: 50 },
  { key: 'hp', def: 100, min: 50, max: 2000, step: 10 },
  { key: 'width', def: 0.6, min: 0, max: 1, step: 0.005 },
  { key: 'dyn', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'room', def: 0.35, min: 0, max: 1, step: 0.01 },
  { key: 'size', def: 4, min: 0.5, max: 10, step: 0.1 },
  // microtonal colour: 0 = 12-TET, 1 = just intervals above the chord root
  { key: 'micro', def: 0, min: 0, max: 1, step: 0.01 },
])

const DEFAULTS = Object.fromEntries(AETHER_PADS_PARAMS.map((p) => [p.key, p.def]))

export const VOICE_KEYS = new Set(['preset', 'bright', 'motion', 'att', 'rel', 'cut', 'hp', 'width', 'dyn', 'room', 'size'])

export const GRID = 8 // onset slots per bar (eighth notes)
const LOOK = 66 // bars simulated ahead of any query (ties need the next change)

// host-track key (shared key detection, same as Windchimes / Techno Riff) -> scale index
const HOST_SCALE = {
  aeolian: 0, dorian: 1, lydian: 2, ionian: 3, mixolydian: 4, phrygian: 7, locrian: 0,
  pentatonic: 5, 'minor-pentatonic': 5, 'major-pentatonic': 6, harmonic: 0, blues: 5,
}
const SCALE_KEY_MODE = { minpent: 'pentatonic', majpent: 'major-pentatonic' }

const PC_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']

const num = (v, d = 0) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : d
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const clampInt = (x, a, b) => Math.round(clamp(x, a, b))

const mix32 = (x) => {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  x ^= x >>> 16
  return x >>> 0
}
const hash4 = (a, b, c, d) => {
  let h = 0x9e3779b9
  h = mix32(h ^ Math.imul(a | 0, 0x85ebca6b))
  h = mix32(h ^ Math.imul(b | 0, 0xc2b2ae35))
  h = mix32(h ^ Math.imul(c | 0, 0x27d4eb2f))
  h = mix32(h ^ Math.imul(d | 0, 0x165667b1))
  return h / 4294967296
}

export const noteName = (midi) => {
  const n = Math.round(num(midi))
  return PC_NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1)
}
export const rootName = (root) => PC_NAMES[clampInt(num(root), 0, 11)]
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12)

// ── microtuning ───────────────────────────────────────────────────────────
// Just-intonation reference in cents for each 12-TET interval above the chord
// root. 5-limit set, with 7/4 for the minor seventh (the one that makes a pad
// lock). micro blends from 12-TET (0) to these pure intervals (1).
const JI_CENTS = [0, 111.7, 203.9, 315.6, 386.3, 498.0, 590.2, 702.0, 813.7, 884.4, 968.8, 1088.3]
export const microOffset = (midi, refPc, micro) => {
  if (!micro) return 0
  const iv = (((Math.round(midi) - refPc) % 12) + 12) % 12
  return micro * (JI_CENTS[iv] - iv * 100) / 100
}
export const microtone = (midi, refPc, micro) => midi + microOffset(midi, refPc, micro)

// ── host key (follow mode) ───────────────────────────────────────────────
let HOST_KEY = null
export const getHostKey = () => HOST_KEY
export const setHostKey = (k) => { HOST_KEY = k && Number.isFinite(k.root) ? k : null } // tests / tools
// explicit `key: 'D dorian'` option, else the session key (COMPOSER popup >
// sticky leader key > key found in the track source)
const resolveHostKey = (key) => {
  const parsed = typeof key === 'string' ? parseKeyText(key) : null
  return parsed || resolveLeaderKey('aetherPads') || detectKey(readTrackSource()) || null
}

// ── parameters -> harmony settings ───────────────────────────────────────
export function normalizePads(P) {
  const p = { ...DEFAULTS, ...(P || {}) }
  let root = clampInt(num(p.root), 0, 11)
  let scale = clampInt(num(p.scale), 0, SCALES.length - 1)
  const hostKey = p._hostKey ?? HOST_KEY
  const following = num(p.follow) >= 0.5 && !!hostKey
  if (following) {
    root = ((Math.round(hostKey.root) % 12) + 12) % 12
    scale = HOST_SCALE[canonicalMode(hostKey.mode)] ?? scale
  }
  return {
    mode: clampInt(num(p.mode), 0, 4),
    root,
    scale,
    following,
    oct: clampInt(num(p.oct), -1, 1),
    nv: clampInt(num(p.voices), 3, 6),
    hold: clampInt(num(p.hold), 1, 16),
    tens: clamp(num(p.tens), 0, 1),
    color: clamp(num(p.color), 0, 1),
    spread: clamp(num(p.spread), 0, 1),
    drift: clamp(num(p.drift), 0, 1),
    leap: clamp(num(p.leap), 0, 1),
    stagger: clamp(num(p.stagger), 0, 1),
    seed: Math.round(num(p.seed)),
  }
}
const sigOf = (H) => [H.mode, H.root, H.scale, H.oct, H.nv, H.hold, H.tens.toFixed(3), H.color.toFixed(3),
  H.spread.toFixed(3), H.drift.toFixed(3), H.leap.toFixed(3), H.stagger.toFixed(3), H.seed].join('|')

// ── tension: pairwise interval filter + cluster penalty + hard cap ───────
// PAIR[d] = cost of two simultaneous notes d semitones apart (d = 0..24).
// Unison is rejected (wasted voice), minor 2nd always exceeds every cap,
// tritone / major 7th / minor 9th only pass when `tens` is raised.
const PAIR = [3.0, 9, 0.6, 0.1, 0, 0.15, 2.5, 0, 0.25, 0.1, 0.5, 2.2, 0, 1.6, 0.35, 0.1, 0, 0.1, 1.0, 0, 0.2, 0.1, 0.3, 0.8, 0]
export const pairCost = (d) => {
  d = Math.abs(Math.round(d))
  if (d <= 24) return PAIR[d]
  const r = d % 12
  return r === 0 ? 0 : PAIR[r] * 0.2
}
export function chordTension(notes) {
  const s = notes.slice().sort((a, b) => a - b)
  let total = 0
  let max = 0
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j < s.length; j++) {
      const c = pairCost(s[j] - s[i])
      total += c
      if (c > max) max = c
    }
  }
  let cluster = 0
  for (let i = 0; i + 2 < s.length; i++) if (s[i + 2] - s[i] <= 4) cluster += 1.2
  return { total: total + cluster, max, cluster, n: s.length }
}
export const tensionCaps = (tens, n) => ({
  pair: 0.7 + 3 * tens,
  total: (2.6 + 7.5 * tens) * Math.max(0.6, n / 5),
})
export function chordOk(notes, tens, nv = notes.length) {
  const t = chordTension(notes)
  const cap = tensionCaps(tens, nv)
  return t.max <= cap.pair + 1e-9 && t.total <= cap.total + 1e-9
}

// ── scale helpers ────────────────────────────────────────────────────────
const stepsOf = (H) => SCALES[H.scale].steps
const degMidi = (H, d) => {
  const st = stepsOf(H)
  const S = st.length
  const o = Math.floor(d / S)
  const i = ((d % S) + S) % S
  return 48 + H.root + 12 * o + st[i]
}
const inScale = (H, midi) => stepsOf(H).includes((((midi - H.root) % 12) + 12) % 12)
const pcOf = (m) => ((Math.round(m) % 12) + 12) % 12

const RANGES = [[40, 52], [47, 59], [54, 66], [59, 71], [64, 76], [69, 81]]
const RANGE_IDX = { 3: [0, 2, 4], 4: [0, 2, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] }
const rangesFor = (H) => RANGE_IDX[H.nv].map((ri, vi) => {
  const [lo, hi] = RANGES[ri]
  return [lo + 12 * H.oct, hi + 12 * H.oct + (vi === 0 ? 0 : Math.round(H.spread * 7))]
})
// bass voice slowest, top voice quickest; mostly coprime so changes never line up
const PERIODS = [8, 7, 5, 4, 3, 6]

// ── chord templates (square modes): offsets in scale steps from the root ──
const TEMPLATES = [
  { id: 'open5', deg: [0, 4, 7], w: (c) => 1.3 - c },
  { id: 'triad', deg: [0, 2, 4], w: () => 1 },
  { id: 'sus2', deg: [0, 1, 4], w: () => 1 },
  { id: 'sus4', deg: [0, 3, 4], w: () => 0.8 },
  { id: 'add9', deg: [0, 2, 4, 8], w: (c) => 0.4 + c },
  { id: '7th', deg: [0, 2, 4, 6], w: (c) => 0.3 + c },
  { id: '6/9', deg: [0, 2, 4, 5, 8], w: (c) => 0.2 + 1.1 * c },
  { id: 'quartal', deg: [0, 3, 6, 9], w: (c) => 0.2 + c },
  { id: 'fifths', deg: [0, 4, 8, 12], w: (c) => 0.2 + c },
]

// ── simulation: forward, cached, deterministic ───────────────────────────
const simCache = new Map()
const getSim = (H) => {
  const key = sigOf(H)
  let sim = simCache.get(key)
  if (sim) return sim
  sim = createSim(H)
  simCache.set(key, sim)
  if (simCache.size > 6) simCache.delete(simCache.keys().next().value)
  return sim
}
export const resetPadsCache = () => simCache.clear()

function createSim(H) {
  const sim = {
    H,
    ranges: rangesFor(H),
    events: new Map(),
    voices: Array.from({ length: H.nv }, () => []),
    labels: [], // [{ bar, text }] square modes
    chords: [], // [{ bar, root, quality, pcs }] square modes
    done: -1,
    k: 0,
    prevRoot: 0,
    prevNotes: null,
    lastTpl: null,
    lastEv: new Array(H.nv).fill(null),
    cur: new Array(H.nv).fill(null),
    centers: [0],
    per: [],
    ph: [],
    slot: [],
    fallbacks: 0,
  }
  for (let v = 0; v < H.nv; v++) {
    const p = Math.max(1, Math.round(PERIODS[v] * H.hold / 4))
    sim.per[v] = p
    sim.ph[v] = Math.floor(hash4(H.seed, 31, v, 0) * p)
    sim.slot[v] = Math.round(H.stagger * 4 * hash4(H.seed, 77, v, 0))
  }
  if (H.mode === 3) {
    sim.per[0] = H.hold * 4
    sim.ph[0] = 0
  }
  return sim
}

const startOf = (ev) => ev.bar + ev.slot / GRID
const endOf = (ev) => startOf(ev) + ev.dur

const addEvent = (sim, ev) => {
  if (!sim.events.has(ev.bar)) sim.events.set(ev.bar, [])
  sim.events.get(ev.bar).push(ev)
  sim.voices[ev.v].push(ev)
  sim.lastEv[ev.v] = ev
  sim.cur[ev.v] = ev
}

// root motion on scale degrees: stepwise mostly, no V -> I cadence
function nextRoot(H, prev, k, salt) {
  const st = stepsOf(H)
  const S = st.length
  const dom = st.indexOf(7)
  const lp = H.leap
  const moves = [[0, 0.1], [1, 0.2], [-1, 0.2], [2, 0.14], [-2, 0.14],
    [3, 0.06 + 0.25 * lp], [-3, 0.06 + 0.25 * lp], [4, 0.02 + 0.2 * lp], [-4, 0.02 + 0.2 * lp]]
  const prevMod = ((prev % S) + S) % S
  const cand = moves.map(([mv, w]) => {
    const t = (((prevMod + mv) % S) + S) % S
    return { t, w: w * (dom >= 0 && prevMod === dom && t === 0 ? 0.08 : 1) }
  })
  let tot = 0
  for (const c of cand) tot += c.w
  let a = hash4(H.seed, 500 + salt, k, 0) * tot
  for (const c of cand) {
    a -= c.w
    if (a <= 0) return c.t
  }
  return cand[0].t
}

// roots driven by the Techno Riff engine: a seeded riff whose bar-start note
// is the target; motion is clamped to 3 scale steps and V -> I is avoided.
function riffRoot(H, prev, k) {
  const S = stepsOf(H).length
  const dom = stepsOf(H).indexOf(7)
  const plan = riffPlanBar({
    seed: H.seed, dens: 0.55, euclid: 0.65, len: 16, mode: 0, root: 0, oct: 0, span: 9,
    leap: 0.25 + 0.5 * H.leap, anchor: 0.75, vary: 0.45, turn: 0.5, acc: 0,
  }, k)
  const n = plan.notes.find((x) => x.on && x.step % 4 === 0) || plan.notes.find((x) => x.on)
  const target = n ? ((n.degree % S) + S) % S : 0
  const prevMod = ((prev % S) + S) % S
  let delta = (((target - prevMod) % S) + S) % S
  if (delta > S / 2) delta -= S
  delta = clamp(delta, -3, 3)
  let next = (((prevMod + delta) % S) + S) % S
  if (dom >= 0 && prevMod === dom && next === 0) next = (next + 2) % S
  return next
}

const centerAt = (sim, bar) => {
  const H = sim.H
  const len = Math.max(1, H.hold * 4)
  const k = Math.floor(Math.max(0, bar) / len)
  while (sim.centers.length <= k) {
    const i = sim.centers.length
    sim.centers.push(nextRoot(H, sim.centers[i - 1], i, 9))
  }
  return sim.centers[k]
}

// ---- square modes ----
function voiceChord(H, ranges, rootDeg, tpl, prev, rot) {
  const tones = tpl.deg.map((o) => degMidi(H, rootDeg + o))
  const L = tones.length
  const out = []
  for (let v = 0; v < H.nv; v++) {
    const pc = pcOf(tones[v === 0 ? 0 : (v - 1 + rot) % L])
    const [lo, hi] = ranges[v]
    const target = prev ? prev[v] : lo + (hi - lo) * 0.5
    let best = null
    let bs = Infinity
    for (let m = lo; m <= hi; m++) {
      if (pcOf(m) !== pc) continue
      const d = Math.abs(m - target)
      if (d < bs) { bs = d; best = m }
    }
    if (best == null) return null
    if (v > 0 && best <= out[v - 1] + 1) {
      best += 12
      while (best <= out[v - 1] + 1) best += 12
      if (best > hi + 5) return null
    }
    out.push(best)
  }
  return out
}

function chooseChord(sim, k, rootDeg) {
  const H = sim.H
  const prev = sim.prevNotes
  const ranked = TEMPLATES
    .map((t, i) => ({ t, s: t.w(H.color) * (0.55 + 0.9 * hash4(H.seed, 601, k, i)) }))
    .sort((a, b) => b.s - a.s)
  for (const pass of [0, 1]) {
    for (const { t } of ranked) {
      if (pass === 0 && t.id === sim.lastTpl) continue
      let bestV = null
      let bestC = Infinity
      for (let rot = 0; rot < t.deg.length; rot++) {
        const vo = voiceChord(H, sim.ranges, rootDeg, t, prev, rot)
        if (!vo || !chordOk(vo, H.tens, H.nv)) continue
        const cost = prev ? vo.reduce((a, m, i) => a + Math.abs(m - prev[i]), 0) : rot
        if (cost < bestC) { bestC = cost; bestV = vo }
      }
      if (bestV) return { notes: bestV, tpl: t.id }
    }
  }
  // nothing passed: take the least tense voicing of any template (counted, shown in the footer)
  sim.fallbacks++
  let best = null
  let bt = Infinity
  for (const t of TEMPLATES) {
    for (let rot = 0; rot < t.deg.length; rot++) {
      const vo = voiceChord(H, sim.ranges, rootDeg, t, prev, rot)
      if (!vo) continue
      const ten = chordTension(vo).total
      if (ten < bt) { bt = ten; best = { notes: vo, tpl: t.id } }
    }
  }
  return best || { notes: sim.ranges.map(([lo, hi]) => Math.round((lo + hi) / 2)), tpl: 'open5' }
}

function stepBlocks(sim, upto) {
  const H = sim.H
  const led = H.mode !== 0
  while (sim.done < upto) {
    const k = sim.k++
    const bar = k * H.hold
    let root = 0
    if (k > 0) root = H.mode === 4 ? riffRoot(H, sim.prevRoot, k) : nextRoot(H, sim.prevRoot, k, 0)
    const ch = chooseChord(sim, k, root)
    const ref = pcOf(degMidi(H, root))
    for (let v = 0; v < H.nv; v++) {
      const last = sim.lastEv[v]
      if (led && last && sim.prevNotes && sim.prevNotes[v] === ch.notes[v]) {
        last.endBar += H.hold // common tone is tied, not retriggered
        last.dur = last.endBar - startOf(last)
        continue
      }
      // Every voice of the old chord is closed on the bar line, so the gated
      // set is always a subset of one validated chord (strum entries included).
      const slot = Math.round(H.stagger * 4 * (v / Math.max(1, H.nv - 1)))
      addEvent(sim, { v, midi: ch.notes[v], bar, slot, dur: H.hold - slot / GRID, endBar: bar + H.hold, ref })
    }
    const chordRoot = pcOf(degMidi(H, root))
    const tpl = TEMPLATES.find((t) => t.id === ch.tpl)
    const pcs = tpl
      ? [...new Set(tpl.deg.map((o) => pcOf(degMidi(H, root + o))))]
      : [chordRoot]
    sim.labels.push({ bar, text: `${PC_NAMES[chordRoot]} ${ch.tpl}` })
    sim.chords.push({ bar, root: chordRoot, quality: ch.tpl, pcs, bass: chordRoot })
    sim.prevRoot = root
    sim.prevNotes = ch.notes
    sim.lastTpl = ch.tpl
    sim.done = bar + H.hold - 1
  }
}

// ---- smooth modes ----
const toneWeight = (rel, color) => {
  switch (rel) {
    case 0: return 1
    case 7: return 0.95
    case 3: case 4: return 0.8
    case 5: return 0.5 + 0.5 * color
    case 2: case 9: return 0.4 + 0.7 * color
    case 10: return 0.4 + 0.6 * color
    case 11: return 0.2 + 0.5 * color
    case 8: return 0.3
    default: return 0.1
  }
}

function pickDrift(sim, v, bar, others, curMidi) {
  const H = sim.H
  const [lo, hi] = sim.ranges[v]
  const cpc = pcOf(degMidi(H, centerAt(sim, bar)))
  let best = null
  let bestScore = -Infinity
  let soft = null // least tense candidate when nothing passes (only for the very first chord)
  let softT = Infinity
  for (let m = lo; m <= hi; m++) {
    if (!inScale(H, m) || m === curMidi) continue
    const rel = (((m - cpc) % 12) + 12) % 12
    let w = toneWeight(rel, H.color)
    if (v === 0) w = rel === 0 ? 1 : rel === 7 ? 0.8 : (rel === 5 && H.color > 0.5 ? 0.3 : 0)
    if (w <= 0) continue
    const trial = others.concat(m)
    if (!chordOk(trial, H.tens, H.nv)) {
      if (curMidi == null) {
        const t = chordTension(trial).total
        if (t < softT) { softT = t; soft = m }
      }
      continue
    }
    const motion = curMidi == null ? 0 : Math.abs(m - curMidi)
    const score = w - 0.05 * Math.min(motion, 12) + 0.45 * hash4(H.seed, 900 + v, bar, m)
    if (score > bestScore) { bestScore = score; best = m }
  }
  if (best == null && soft != null) { sim.fallbacks++; return soft }
  return best
}

function pedalNote(sim, bar, curMidi, others) {
  const H = sim.H
  const [lo, hi] = sim.ranges[0]
  const cm = degMidi(H, centerAt(sim, bar))
  const target = curMidi ?? (lo + hi) / 2
  for (const pc of [pcOf(cm), pcOf(cm + 7)]) {
    let best = null
    let bs = Infinity
    for (let m = lo; m <= hi; m++) {
      if (pcOf(m) !== pc || !chordOk(others.concat(m), H.tens, H.nv)) continue
      const d = Math.abs(m - target)
      if (d < bs) { bs = d; best = m }
    }
    if (best != null) return best
  }
  return null
}

function stepDrift(sim, bar) {
  const H = sim.H
  const ref = pcOf(degMidi(H, centerAt(sim, bar)))
  const due = []
  for (let v = 0; v < H.nv; v++) {
    if (bar === 0 || (bar + sim.ph[v]) % sim.per[v] === 0) due.push(v)
  }
  due.sort((a, b) => sim.slot[a] - sim.slot[b] || a - b)
  for (const v of due) {
    const cur = sim.cur[v]
    const firstGap = ((sim.per[v] - sim.ph[v]) % sim.per[v]) || sim.per[v]
    const dur = bar === 0 ? firstGap : sim.per[v]
    const others = []
    for (let w = 0; w < H.nv; w++) if (w !== v && sim.cur[w]) others.push(sim.cur[w].midi)
    let midi = null
    if (H.mode === 3 && v === 0) {
      midi = pedalNote(sim, bar, cur ? cur.midi : null, others)
      if (cur && midi === cur.midi) midi = null
    } else if (bar > 0 && cur && hash4(H.seed, 40 + v, bar, 0) < (1 - H.drift) * 0.7) {
      midi = null // this voice keeps its note through the next period
    } else {
      midi = pickDrift(sim, v, bar, others, cur ? cur.midi : null)
    }
    if (midi == null && cur) {
      cur.dur += sim.per[v]
      continue
    }
    if (midi == null) midi = Math.round((sim.ranges[v][0] + sim.ranges[v][1]) / 2)
    addEvent(sim, { v, midi, bar, slot: sim.slot[v], dur, ref })
  }
}

function ensure(sim, upto) {
  if (sim.done >= upto) return
  if (sim.H.mode <= 1 || sim.H.mode === 4) {
    stepBlocks(sim, upto)
  } else {
    while (sim.done < upto) stepDrift(sim, ++sim.done)
  }
}

// ── queries (shared by the sound and by the visualizer) ──────────────────
const idxAtOrBefore = (arr, t) => {
  let lo = 0
  let hi = arr.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (startOf(arr[mid]) <= t + 1e-9) { ans = mid; lo = mid + 1 } else hi = mid - 1
  }
  return ans
}
const soundingAt = (sim, t) => {
  const out = []
  for (let v = 0; v < sim.H.nv; v++) {
    const arr = sim.voices[v]
    const i = idxAtOrBefore(arr, t)
    if (i >= 0 && endOf(arr[i]) > t + 1e-9) out.push(arr[i])
  }
  return out
}
const labelAt = (sim, bar) => {
  let text = ''
  for (const l of sim.labels) {
    if (l.bar <= bar) text = l.text
    else break
  }
  return text
}

function chordVoicingFor(H, chord, bar) {
  const raw = Array.isArray(chord?.pcs) ? chord.pcs : []
  const pcs = [...new Set(raw.map((x) => pcOf(x)).filter((x) => Number.isFinite(x)))]
  if (!pcs.length) return null
  const rootPc = Number.isFinite(Number(chord.root)) ? pcOf(chord.root) : pcs[0]
  if (!pcs.includes(rootPc)) pcs.unshift(rootPc)
  const ranges = rangesFor(H)
  const out = []
  for (let v = 0; v < H.nv; v++) {
    const [lo, hi] = ranges[v]
    const pc = v === 0 ? rootPc : pcs[(v + Math.max(0, Math.floor(num(bar)))) % pcs.length]
    const center = (lo + hi) / 2
    let best = null
    let bd = Infinity
    for (let m = lo; m <= hi; m++) {
      if (pcOf(m) !== pc) continue
      const d = Math.abs(m - center)
      if (d < bd) { bd = d; best = m }
    }
    out.push(best == null ? Math.round(center) : best)
  }
  return out
}

// One bar of the plan: the onsets that start in this bar plus the harmonic state.
export function planPad(P, bar) {
  const H = normalizePads(P)
  const b = Math.max(0, Math.floor(num(bar)))
  if (P?._chord && Array.isArray(P._chord.pcs) && P._chord.pcs.length) {
    const midis = chordVoicingFor(H, P._chord, b)
    if (midis) {
      const events = midis.map((midi, v) => ({ v, midi, bar: b, slot: 0, dur: 1, endBar: b + 1, ref: pcOf(P._chord.root ?? midi) }))
      const snd = midis.slice().sort((x, y) => x - y)
      const ten = chordTension(snd)
      const cap = tensionCaps(H.tens, H.nv)
      return {
        bar: b, mode: H.mode, modeName: MODE_NAMES[H.mode], square: true,
        root: H.root, rootName: PC_NAMES[H.root], scale: H.scale, scaleName: SCALES[H.scale].name,
        following: H.following, nv: H.nv, hold: H.hold, tens: H.tens, seed: H.seed,
        events, sounding: snd, tension: ten.total, tensionMax: ten.max, cap,
        chord: P._chord.quality || 'follow', fallbacks: 0,
      }
    }
  }
  const sim = getSim(H)
  ensure(sim, b + LOOK)
  const events = (sim.events.get(b) || []).slice().sort((x, y) => x.slot - y.slot || x.v - y.v)
  const snd = soundingAt(sim, b + (GRID - 1) / GRID).map((e) => e.midi).sort((x, y) => x - y)
  const ten = chordTension(snd)
  const cap = tensionCaps(H.tens, H.nv)
  const square = H.mode <= 1 || H.mode === 4
  return {
    bar: b,
    mode: H.mode,
    modeName: MODE_NAMES[H.mode],
    square,
    root: H.root,
    rootName: PC_NAMES[H.root],
    scale: H.scale,
    scaleName: SCALES[H.scale].name,
    following: H.following,
    nv: H.nv,
    hold: H.hold,
    tens: H.tens,
    seed: H.seed,
    events,
    sounding: snd,
    tension: ten.total,
    tensionMax: ten.max,
    cap,
    chord: square ? labelAt(sim, b) : snd.map(noteName).join(' '),
    fallbacks: sim.fallbacks,
  }
}

// Abstract harmony state for the Harmony Bus (no audio, same simulation).
export function harmonyAt(P, bar) {
  const H = normalizePads(P)
  const sim = getSim(H)
  const b = Math.max(0, Math.floor(num(bar)))
  ensure(sim, b + LOOK)
  const scaleId = SCALE_KEY_MODE[SCALES[H.scale].id] || SCALES[H.scale].id
  const key = { root: H.root, mode: scaleId }
  const scale = { id: scaleId, root: H.root, steps: SCALES[H.scale].steps.slice() }
  const square = H.mode <= 1 || H.mode === 4
  const scalePcs = [...new Set(scale.steps.map((iv) => mod12(H.root + iv)))]
  let chord = null
  if (square) {
    for (const c of sim.chords) {
      if (c.bar <= b) chord = c
      else break
    }
    if (chord) chord = { ...chord, bar: b, pcs: chord.pcs.slice(), scalePcs: scalePcs.slice(), bass: chord.root }
  }
  return { bar: b, key, scale, chord, source: 'aether' }
}

// Events overlapping [from, to) bars, same simulation as planPad (ribbon view).
export function padsTimeline(P, from, to) {
  const H = normalizePads(P)
  const sim = getSim(H)
  const f = Math.max(0, num(from))
  const t = Math.max(f + 0.01, num(to))
  ensure(sim, Math.ceil(t) + LOOK)
  const evs = []
  for (let v = 0; v < H.nv; v++) {
    const arr = sim.voices[v]
    let i = idxAtOrBefore(arr, f)
    if (i < 0) i = 0
    for (; i < arr.length && startOf(arr[i]) < t; i++) {
      if (endOf(arr[i]) > f) evs.push(arr[i])
    }
  }
  return { H, ranges: sim.ranges, events: evs, scaleSteps: stepsOf(H), labels: sim.labels.filter((l) => l.bar < t + 1) }
}

export function tensionAt(P, events, t) {
  const H = normalizePads(P)
  const notes = []
  for (const e of events) if (startOf(e) <= t + 1e-9 && endOf(e) > t + 1e-9) notes.push(e.midi)
  const ten = chordTension(notes)
  const cap = tensionCaps(H.tens, H.nv)
  return { total: ten.total, max: ten.max, cap: cap.total, capPair: cap.pair, notes }
}
export { startOf as eventStart, endOf as eventEnd }

// ── voices ───────────────────────────────────────────────────────────────
const LEVEL = [0.95, 1.0, 1.0, 0.9, 0.9, 1.0, 1.0]
const VOICE_W = [1.0, 0.95, 0.9, 0.85, 0.8, 0.75]

// Every layer goes through fin(): gain scaling, envelope, ceiling `cut`, high-pass, pan, room.
const fin = (c, o) => {
  const out = { ...o }
  out.gain = (o.g ?? 1) * c.g
  delete out.g
  out.clip = c.clip
  out.attack = o.attack ?? c.att
  out.release = c.rel
  if (out.decay === undefined) out.decay = 0.4
  if (out.sustain === undefined) out.sustain = 1
  out.cutoff = clamp(o.cutoff ?? 9000, 50, c.cut)
  if (out.lpenv) out.lpenv = Math.max(0, Math.min(out.lpenv, Math.log2(Math.max(1, c.cut / out.cutoff))))
  out.hcutoff = c.hp
  out.pan = clamp(o.pan ?? c.pan, 0.02, 0.98)
  out.room = c.room
  out.roomsize = c.size
  return out
}

const PRESET_FNS = [
  // 0 Juno Warm: two detuned saws + a square under a slow-opening low-pass, analog drift
  (c) => {
    const base = 700 + 4400 * c.bright * c.bright
    const f = { resonance: 1.2, lpenv: 1.4, lpattack: c.att * 0.9, lpdecay: 2.5, lpsustain: 0.55, lprelease: 0.5, decay: 0.6, sustain: 0.9 }
    const vb = 0.03 + 0.1 * c.motion
    return [
      fin(c, { s: 'sawtooth', note: c.m + 0.07, g: 0.38, vib: 0.27 + 0.1 * c.r(1), vibmod: vb, pan: c.pan - 0.1 * c.width, cutoff: base, ...f }),
      fin(c, { s: 'sawtooth', note: c.m - 0.07, g: 0.38, vib: 0.41 + 0.1 * c.r(2), vibmod: vb, pan: c.pan + 0.1 * c.width, cutoff: base, ...f }),
      fin(c, { s: 'square', note: c.m, g: 0.24, cutoff: base * 0.55, ...f, resonance: 0.4 }),
    ]
  },
  // 1 Ice FM: sine carrier, inharmonic modulator whose index melts away; cold octave glass on top
  (c) => {
    const ratio = [3.5, 5.19, 7.0, 4.76][c.v % 4]
    const idx = (0.7 + 2.3 * c.bright) * (0.8 + 0.4 * c.motion)
    const cut = 6000 + 9000 * c.bright
    return [
      fin(c, { s: 'sine', note: c.m, g: 0.55, cutoff: cut, fmi: idx, fmh: ratio, fmattack: c.att * 0.4, fmdecay: 2.4, fmsustain: 0.22, fmrelease: 1, vib: 0.11 + 0.07 * c.r(3), vibmod: 0.02 + 0.05 * c.motion, pan: c.pan - 0.08 * c.width }),
      fin(c, { s: 'sine', note: c.m - 0.06, g: 0.3, cutoff: cut, pan: c.pan + 0.1 * c.width }),
      fin(c, { s: 'sine', note: c.m + 12, g: 0.15, cutoff: cut, fmi: idx * 0.5, fmh: 2, fmattack: c.att * 0.4, fmdecay: 1.6, fmsustain: 0.1, fmrelease: 1 }),
    ]
  },
  // 2 Rhodes: FM tine (14:1) + soft body, chorus pair, quick attack that rings and settles
  (c) => {
    const a = Math.min(c.att, 0.02 + c.att * 0.12)
    const tine = (0.5 + 1.7 * c.bright) * (0.6 + 0.4 * c.vel)
    const cut = 2500 + 9000 * c.bright
    return [
      fin(c, { s: 'sine', note: c.m, g: 0.4, cutoff: cut, attack: a, decay: 5, sustain: 0.55, fmi: 0.6 + 0.8 * c.bright, fmh: 1, fmattack: 0.001, fmdecay: 1.6, fmsustain: 0.2, fmrelease: 0.5, pan: c.pan - 0.1 * c.width }),
      fin(c, { s: 'sine', note: c.m + 0.1, g: 0.25, cutoff: cut, attack: a, decay: 5, sustain: 0.55, fmi: 0.4 + 0.5 * c.bright, fmh: 1, fmattack: 0.001, fmdecay: 1.6, fmsustain: 0.2, fmrelease: 0.5, vib: 0.35 + 0.2 * c.r(4), vibmod: 0.02 + 0.08 * c.motion, pan: c.pan + 0.12 * c.width }),
      fin(c, { s: 'sine', note: c.m, g: 0.35, cutoff: cut, attack: a, decay: 0.9, sustain: 0.12, fmi: tine, fmh: 14, fmattack: 0.001, fmdecay: 0.16, fmsustain: 0, fmrelease: 0.2 }),
    ]
  },
  // 3 Glass Organ: one additive oscillator per layer (partials), two detuned, a fifth-ish shimmer
  (c) => {
    const b1 = 0.3 + 1.0 * c.bright
    const b2 = 0.1 + 1.4 * c.bright
    const partials = [1, 0.45 * b1, 0, 0.3 * b1, 0, 0.16 * b2, 0, 0.09 * b2, 0, 0.05 * b2]
    const vb = 0.02 + 0.04 * c.motion
    return [
      fin(c, { s: 'user', partials, note: c.m + 0.05, g: 0.42, cutoff: 3000 + 9000 * c.bright, vib: 0.17, vibmod: vb, pan: c.pan - 0.12 * c.width }),
      fin(c, { s: 'user', partials, note: c.m - 0.05, g: 0.42, cutoff: 3000 + 9000 * c.bright, vib: 0.23, vibmod: vb, pan: c.pan + 0.12 * c.width }),
      fin(c, { s: 'sine', note: c.m + 19, g: 0.08 * (0.3 + c.bright), cutoff: 12000 }),
    ]
  },
  // 4 String Machine: three saws with their own slow vibrato (ensemble), wide
  (c) => {
    const base = 1500 + 4500 * c.bright * c.bright
    const vb = 0.05 + 0.1 * c.motion
    const f = { resonance: 0.8, lpenv: 0.8, lpattack: c.att, lpdecay: 1.5, lpsustain: 0.7, lprelease: 0.5 }
    return [
      fin(c, { s: 'sawtooth', note: c.m - 0.11, g: 0.33, vib: 0.52, vibmod: vb, pan: c.pan - 0.2 * c.width, cutoff: base, ...f }),
      fin(c, { s: 'sawtooth', note: c.m, g: 0.33, vib: 0.37, vibmod: vb, pan: c.pan, cutoff: base, ...f }),
      fin(c, { s: 'sawtooth', note: c.m + 0.11, g: 0.33, vib: 0.61, vibmod: vb, pan: c.pan + 0.2 * c.width, cutoff: base, ...f }),
    ]
  },
  // 5 Tape Haze: dark triangles with heavy wow, a soft sine sub
  (c) => {
    const base = 600 + 1900 * c.bright
    const vb = 0.1 + 0.3 * c.motion
    const f = { resonance: 0.6, lpenv: 0.5, lpattack: c.att, lpdecay: 2, lpsustain: 0.8, lprelease: 0.5 }
    const out = [
      fin(c, { s: 'triangle', note: c.m + 0.09, g: 0.4, vib: 0.5 + 0.5 * c.r(5), vibmod: vb, pan: c.pan - 0.1 * c.width, cutoff: base, ...f }),
      fin(c, { s: 'triangle', note: c.m - 0.09, g: 0.4, vib: 0.5 + 0.5 * c.r(6), vibmod: vb, pan: c.pan + 0.1 * c.width, cutoff: base, ...f }),
    ]
    if (c.m - 12 >= 33) out.push(fin(c, { s: 'sine', note: c.m - 12, g: 0.2, cutoff: base }))
    return out
  },
  // 6 Air: resonant band-passed noise tuned to the note (pitched breath), plus a faint sine for pitch
  (c) => {
    const f = midiHz(c.m)
    const q = 10 + 26 * (1 - 0.5 * c.bright)
    const g = 26 * Math.sqrt(440 / f) * Math.sqrt(q / 14)
    return [
      fin(c, { s: 'white', bandf: f, bandq: q, g, cutoff: 12000, pan: c.pan - 0.1 * c.width }),
      fin(c, { s: 'white', bandf: f * 2, bandq: q * 1.2, g: g * 0.5, cutoff: 14000, pan: c.pan + 0.1 * c.width }),
      fin(c, { s: 'sine', note: c.m, g: 0.1, cutoff: 6000 }),
    ]
  },
]

// One planned note -> a few native synth layers (plain event objects).
export function padLayers(P, ev) {
  const p = { ...DEFAULTS, ...(P || {}) }
  const H = normalizePads(p)
  const preset = clampInt(num(p.preset), 0, PRESET_FNS.length - 1)
  const seed = H.seed
  const micro = clamp(num(p.micro), 0, 1)
  const vel = 1 - clamp(num(p.dyn), 0, 1) * 0.4 * hash4(seed, 700 + ev.v, ev.bar, ev.midi)
  const c = {
    m: microtone(ev.midi, ev.ref ?? H.root, micro),
    v: ev.v,
    nv: H.nv,
    vel,
    g: 0.2 * num(p.vol) * LEVEL[preset] * vel * VOICE_W[ev.v] / Math.sqrt(H.nv / 5),
    att: clamp(num(p.att, 1.2), 0.02, 8),
    rel: clamp(num(p.rel, 3), 0.1, 12),
    cut: clamp(num(p.cut, 7000), 50, 16000),
    hp: clamp(num(p.hp, 100), 50, 2000),
    bright: clamp(num(p.bright), 0, 1),
    motion: clamp(num(p.motion), 0, 1),
    width: clamp(num(p.width), 0, 1),
    room: clamp(num(p.room), 0, 1),
    size: clamp(num(p.size, 4), 0.5, 10),
    clip: Math.max(1, ev.dur * GRID),
    pan: 0.5 + (ev.v % 2 ? 1 : -1) * (0.06 + 0.3 * (ev.v / Math.max(1, H.nv - 1))) * clamp(num(p.width), 0, 1),
    r: (k) => hash4(seed, 800 + k, ev.bar * 7 + ev.v, ev.midi),
  }
  return PRESET_FNS[preset](c)
}

export function makeAetherPads({ core, mini }) {
  const { pure, signal, silence, stack } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const followP = (P, bar, harmonyBus, followsBus) => {
    let PP = P
    if (followsBus) {
      const st = readActiveHarmony(bar, harmonyBus)
      if (st && st.key && Number.isFinite(Number(st.key.root))) {
        const chordRoot = st.chord && Number.isFinite(Number(st.chord.root)) ? mod12(st.chord.root) : null
        const scale = scaleIndexFor(st.key.mode, st.scale && st.scale.steps, SCALES)
        PP = { ...P, root: chordRoot != null ? chordRoot : mod12(st.key.root), scale: scale >= 0 ? scale : P.scale }
        if (st.chord && Array.isArray(st.chord.pcs) && st.chord.pcs.length) PP = { ...PP, _chord: st.chord }
      }
    }
    return PP
  }

  const slotPattern = (info, P, hostKey, harmonyBus, followsBus, adopt) => {
    const PP = followP(P, info.bar, harmonyBus, followsBus)
    const P2 = { ...PP, _hostKey: hostKey, ...(adopt ? { follow: 1 } : {}) }
    const plan = planPad(P2, info.bar)
    const hits = plan.events.filter((e) => e.slot === info.i)
    if (!hits.length) return silence
    const layers = []
    for (const ev of hits) layers.push(...padLayers(P2, ev))
    return stack(...layers.map((o) => pure(o)))
  }

  const aetherPads = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const hostKey = resolveHostKey(o.key)
    HOST_KEY = hostKey
    const harmonyBus = typeof o.harmonyBus === 'string' && o.harmonyBus ? o.harmonyBus : HARMONY_BUS
    const owner = String(o.label || 'aether.pads')
    const role0 = initialNum(o.harmonyRole, DEFAULTS.harmonyRole)
    const hasLeader = !!getBus(harmonyBus + '.state')
    const publishOwn = shouldLead({ selfCall: 'aetherPads', role: role0, hasLeader })
    const followsBus = role0 === 2 || (role0 === 0 && !publishOwn)
    // A leader adopts the session key (COMPOSER key or the key left by the
    // previous leader) instead of its own Root/Scale sliders.
    const adopt = publishOwn ? !!leaderOverrideKey('aetherPads') : false
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*8').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    // Publish bar-level harmony state; Free/Follow roles emit null so they do
    // not claim leadership on the bus.
    const stateGrid = m('1').withHap((h) => {
      const b = h.whole.begin.valueOf()
      return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
    })
    if (publishOwn) {
      const statePat = stateGrid.fmap((info) => (P) => {
        const h = harmonyAt({ ...P, _hostKey: hostKey, ...(adopt ? { follow: 1 } : {}) }, info.bar)
        rememberLeaderKey('aetherPads', h.key)
        return pure({ ...h, owner, leader: true })
      }).appLeft(acc).squeezeJoin()
      publishHarmonyState(harmonyBus, statePat, { owner, role: 'lead', source: 'aether' })
    }
    // Brain bus: exact planned notes (slot in 16th steps, dur in bars) so
    // another instrument can re-voice Aether's notes without re-planning.
    const brainBus = typeof o.brainBus === 'string' && o.brainBus ? o.brainBus : 'Brain'
    const brainState = stateGrid.fmap((info) => (P) => {
      const PP = followP(P, info.bar, harmonyBus, followsBus)
      const P2 = { ...PP, _hostKey: hostKey, ...(adopt ? { follow: 1 } : {}) }
      const plan = planPad(P2, info.bar)
      const events = plan.events.map((e) => ({
        bar: info.bar,
        slot: Math.max(0, Math.min(15, Math.round(e.slot * (16 / GRID)))),
        midi: e.midi,
        dur: e.dur,
        vel: 0.8,
      }))
      return pure({ bar: info.bar, owner, source: 'aether', brain: 'aether', leader: true, events })
    }).appLeft(acc).squeezeJoin()
    publishBrainState(brainBus, owner, brainState, { owner, source: 'aether', brain: 'aether', leader: true })
    return grid.fmap((info) => (P) => slotPattern(info, P, hostKey, harmonyBus, followsBus, adopt)).appLeft(acc).squeezeJoin()
      .label(owner)
  }
  aetherPads.defaults = DEFAULTS
  aetherPads.params = AETHER_PADS_PARAMS
  return aetherPads
}
