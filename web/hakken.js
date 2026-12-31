// HAKKEN MACHINE: gabber drums, bass, riffs, pads and arrangement from one plan.
//   samples('github:tidalcycles/dirt-samples')   // needed for sample kicks / shouts / breaks
//   $: hakken({ label: 'hkn.machine', vol: slider(0.5, 0, 1.5, 0.01), scene: slider(0, 0, 9, 1), ... })
// scene 0 = Manual (layer knobs only), 1..8 = sections, 9 = Auto (whole track).
// Slider changes are applied on the next bar. Seeded hash: same knobs, same music.
import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'
import { HARMONY_BUS, ROLE_OPTIONS, followRootScale, followDepth, mod12, publishKeyHarmony, initialNum } from './harmony-bus.js'

const GRID = 16
export const SCENES = ['Manual', 'Intro', 'Build', 'Groove', 'Gabber', 'Stop', 'Break', 'Relax', 'Peak', 'Auto']
// layer multipliers per scene; open: [from, to] ramp over an 8 bar phrase (x of the open knob)
const S = (kick, clap, hat, brk, lead, rbass, pad, fx, open, pat) => ({ kick, clap, hat, brk, lead, rbass, pad, fx, open, pat })
const MIX = [
  S(1, 1, 1, 1, 1, 1, 1, 1, [1, 1]),
  S(0, 0, 0.4, 0, 0.6, 0, 1.3, 0.6, [0.15, 0.55]),            // intro
  S(0.9, 0, 0.8, 0, 1, 0, 0.8, 1, [0.1, 1], 'build'),         // build: no snare rolls
  S(1, 0.8, 1, 0, 0, 0.7, 0, 0.5, [0.7, 0.7]),                // groove: drums + bass
  S(1, 1, 1, 0, 1, 1, 0, 1, [0.75, 1]),                       // gabber
  S(1, 0, 0, 0, 1, 0, 0, 1.4, [0.9, 0.9], 'stop'),
  S(0.8, 0.6, 0.4, 1.3, 0.8, 0, 0.6, 1, [0.4, 0.8], 'broken'),// break
  S(0, 0, 0.3, 0, 0.5, 0, 1.4, 0.3, [0.25, 0.4]),             // relax
  S(1, 1, 1.2, 0.8, 1.15, 1, 0.35, 1.2, [1, 1.15], 'peak'),
]
export const AUTO_FORM = [[1, 16], [2, 8], [3, 16], [4, 16], [5, 1], [4, 15], [6, 16], [7, 16], [2, 8], [5, 1], [8, 32], [3, 8], [1, 8]]
const FORM_LEN = AUTO_FORM.reduce((a, f) => a + f[1], 0)
export function sceneAt(scene, bar) {
  if (scene !== 9) return { id: scene, pos: ((bar % 8) + 8) % 8, len: 8 }
  let b = ((bar % FORM_LEN) + FORM_LEN) % FORM_LEN
  for (const [id, len] of AUTO_FORM) {
    // the open ramp and the fill run on an 8-bar phrase, even in longer sections
    if (b < len) return { id, pos: b % 8, len: Math.min(len, 8) }
    b -= len
  }
}

const SCALES = [[0, 1, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 11], [0, 1, 3, 5, 6, 8, 10]]
const semi = (sc, d) => sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)

// kick: s = dirt-sample folder (n = index), or synth
export const KICKS = ['Hardcore bass', 'Gabba', 'Gabba louder', 'Hardkick dist', 'Synth 909 drive', 'Synth zaag', 'Layered']
export const VOICES = ['Hoover', 'Screech', 'Rave stab', 'Zaag lead', 'Acid', 'Dark pluck']
// riff rhythms: [step, length]
const RHYTHMS = [
  [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]],
  [[0, 2], [2, 1], [3, 1], [4, 2], [6, 2], [8, 2], [10, 1], [11, 1], [12, 4]],
  [[2, 2], [6, 2], [10, 2], [13, 1], [14, 2]],
  [[0, 6], [6, 2], [8, 6], [14, 2]],
  [[0, 1], [1, 1], [2, 2], [4, 1], [5, 1], [6, 2], [8, 1], [9, 1], [10, 2], [12, 2], [14, 2]],
  [[0, 4], [4, 2], [7, 3], [10, 2], [12, 4]],
]
const MOTIF = [0, 0, 0, 0, 1, 2, 4, -1, 7, 7]

// Tooltip text for every knob: [what it does, one practical tip]. The panel
// shows it when the parameter name is hovered; the help page tells the story.
const HINTS = {
  vol: ['Master level of the whole machine.', 'MIXER row: mute/solo here; 0.5 leaves headroom for the distorted kick.'],
  harmonyRole: ['How the machine joins the Harmony Bus: Auto follows the leader, Lead publishes key/scale, Follow listens, Free ignores it.', 'Auto keeps the riff in key when a Jazz Pad or another leader is playing.'],
  scene: ['Arrangement scene: Manual (layer knobs only), the Intro through Peak sections, or Auto for the whole form.', 'Auto is the fastest way to hear the structure; switch to Stop (5) right before a drop.'],
  energy: ['Overall density: very low gates the kick, higher values bring the clap, hats, rides and ghosts in.', 'Ride it from 0.3 to 1 inside Auto for a long build.'],
  chaos: ['Amount of randomness: extra kicks on phrase ends, break slices, stab hits and hat ghosts.', '0.3 stays musical; above 0.7 the beat falls apart on purpose.'],
  seed: ['Seed of the hash that picks patterns, kits and fills.', 'Same knobs and seed replay the same track; change one for a variation.'],
  key: ['Root note of the riff, bass and pad (semitone offset).', 'Ignored when the Harmony Bus is following a leader.'],
  scale: ['Scale for the riff, bass and pad: Phrygian, Minor, Harmonic minor or Locrian.', 'Phrygian is the classic dark gabber sound; Locrian is the most unstable.'],
  stop: ['Cuts every non-FX layer early in the bar; 0 plays the full bar, 1 keeps only the first two steps.', 'Nudge it up on the last bar before a drop.'],
  kick_kit: ['Kick sound: four dirt samples or three synth kicks.', 'Layered stacks a sample with a filtered gabba hit.'],
  kick_n: ['Sample index inside the kick kit folder (sample kicks only).', 'Audition by ear - not every kit has four useful samples.'],
  kick_vol: ['Kick level inside the machine.', 'The kick also ducks the bass and pad (see duck).'],
  kick_tune: ['Kick pitch in semitones.', 'Down for weight, up for a punchier hardcore kick.'],
  kick_len: ['Kick length as a share of the gap before the next kick.', '1.4 with Gallop turns it into a wall of kick.'],
  kick_drive: ['Kick waveshaping; the make-up is compensated, so it gets dirtier, not louder.', 'Pair a high drive with a lower kick_vol to keep the loudness.'],
  kick_cut: ['Low-pass cutoff on the kick.', 'Low for a muffled 909, high for a gabba kick.'],
  kick_pat: ['Kick pattern: Straight, Push, Gallop or Half-time.', 'Gallop is the classic hardcore roll; Half leaves room for breaks.'],
  clap_vol: ['Clap level (a snare layer joins at high energy).', 'Zero it for a raw kick-only gabber bar.'],
  hat_vol: ['Hat level: open hats, high-energy 16ths, rides and ghosts.', 'High energy + chaos gives the busiest hats.'],
  brk_vol: ['Break (amen) level; the break only plays in scenes that include it.', 'Break scene (6) pushes it forward.'],
  fx_vol: ['FX level: crash, rave stab, riser and stop hits.', 'The riser appears in Build and follows the scene ramp.'],
  lead_vol: ['Riff synth level.', 'Both oscillators and the filter sit under this fader.'],
  osc_a: ['First riff voice.', 'Hoover and Screech are the classic gabber pair.'],
  osc_b: ['Second riff voice, blended in by mix_b.', 'Pick a contrasting voice: acid under a hoover works well.'],
  mix_b: ['How much of the second voice is mixed in; 0 = only osc_a.', '0.8 gives a thick two-voice lead.'],
  riff: ['Riff rhythm: six patterns; the B and C parts swap to the next rhythm.', 'Change it while the scene runs - the phrase keeps its shape.'],
  notes: ['How much the motif moves: 0 holds the root, 1 jumps around the scale.', 'Low values are hypnotic, high values more melodic.'],
  open: ['Riff filter opening; the scene also opens or closes it with a ramp.', 'The opening ramp is what makes a build feel like a build.'],
  res: ['Riff filter resonance.', 'High resonance + low open = acid squeal.'],
  drive: ['Riff and bass waveshaping amount.', 'Compensate with lead_vol / rbass_vol, not by removing drive.'],
  detune: ['Detune and width of the riff oscillators.', 'More detune = wider supersaw, less = sharper lead.'],
  bend: ['Pitch-scoop amount at the start of each riff note.', '1 gives a hard gabber bend; 0 is flat.'],
  oct: ['Riff octave.', 'Drop to 0 for a growling low lead, raise to 2 for a screech.'],
  space: ['Reverb send on the riff.', 'A little goes far on a busy lead.'],
  rbass_vol: ['Off-beat bass level.', 'The bass sits between kicks on steps 2, 6, 10, 14.'],
  rbass_cut: ['Off-beat bass low-pass cutoff.', 'Lower it when the kick and bass fight.'],
  pad_vol: ['Dark pad level.', 'The pad plays on even bars only.'],
  pad_cut: ['Dark pad low-pass cutoff.', 'Low for a background bed, higher to expose the chord.'],
  duck: ['How hard the kick ducks the bass and pad; 0 leaves them flat.', 'Around 0.7 keeps the pump without a hole in the low end.'],
}
const P_ = (key, def, min = 0, max = 1.5, step = 0.01, options) => ({
  key, def, min, max, step,
  ...(options && { options }),
  ...(HINTS[key] && { desc: HINTS[key][0], tip: HINTS[key][1] }),
})
export const HAKKEN_PARAMS = labelParams([
  P_('vol', 0.5),
  P_('harmonyRole', 0, 0, 3, 1, ROLE_OPTIONS),
  P_('scene', 9, 0, 9, 1, SCENES), P_('energy', 0.7, 0, 1), P_('chaos', 0.3, 0, 1), P_('seed', 3, 0, 64, 1),
  P_('key', 5, 0, 11, 1), P_('scale', 0, 0, 3, 1, ['Phrygian', 'Minor', 'Harm. minor', 'Locrian']), P_('stop', 0, 0, 1),
  P_('kick_kit', 0, 0, 6, 1, KICKS), P_('kick_n', 0, 0, 3, 1), P_('kick_vol', 1), P_('kick_tune', 0, -5, 7, 1),
  P_('kick_len', 1, 0.3, 1.5), P_('kick_drive', 0.2, 0, 1), P_('kick_cut', 7000, 50, 12000, 10), P_('kick_pat', 0, 0, 3, 1, ['Straight', 'Push', 'Gallop', 'Half']),
  P_('clap_vol', 0.7), P_('hat_vol', 0.6), P_('brk_vol', 0.5), P_('fx_vol', 0.6),
  P_('lead_vol', 1.5, 0, 2), P_('osc_a', 0, 0, 5, 1, VOICES), P_('osc_b', 4, 0, 5, 1, VOICES), P_('mix_b', 1.2, 0, 2),
  P_('riff', 0, 0, 5, 1), P_('notes', 0.4, 0, 1), P_('open', 0.8, 0, 1, 0.005), P_('res', 8, 0, 20, 0.1),
  P_('drive', 0.4, 0, 1), P_('detune', 0.35, 0, 1), P_('bend', 0.5, 0, 1), P_('oct', 1, 0, 2, 1), P_('space', 0.25, 0, 1),
  P_('rbass_vol', 0.6), P_('rbass_cut', 420, 50, 2000, 10),
  P_('pad_vol', 0.6), P_('pad_cut', 900, 50, 5000, 10),
  P_('duck', 0.75, 0, 1),
])
export const DEFAULTS = Object.fromEntries(HAKKEN_PARAMS.map((p) => [p.key, p.def]))

export function planBar(Pin = {}, bar = 0) {
  const P = { ...DEFAULTS, ...Pin }
  const steps = Array.from({ length: GRID }, () => [])
  const sc = sceneAt(Math.round(P.scene), bar)
  const mx = MIX[sc.id]
  const out = { scene: sc.id, steps }
  if (!(P.vol > 0.0005)) return out
  const rnd = (tag, a = 0, b = 0) => hash5(P.seed, tag, a, b, 17)
  const phrase = Math.floor(bar / 8)
  const ramp = sc.len > 1 ? sc.pos / (sc.len - 1) : 1
  const last = sc.pos === sc.len - 1
  const E = P.energy
  const open = clamp(P.open * (mx.open[0] + (mx.open[1] - mx.open[0]) * ramp), 0, 1)
  const cut = 80 * Math.pow(130, open)
  const stopAt = mx.pat === 'stop' ? 4 : GRID - Math.round(clamp(P.stop, 0, 1) * 14)
  const root = 36 + Math.round(P.key)
  const scale = SCALES[Math.round(P.scale)]
  const add = (i, ev, orbit = 2) => {
    const at = Math.floor(i)
    if (at >= stopAt && orbit !== 3) return
    const g = ev.gain * P.vol
    if (g > 0.001) steps[at].push({ ...ev, gain: g, orbit, at: i - at })
  }
  const smp = (i, s, n, gain, len, extra = {}, orbit = 1) => add(i, { s, n, gain, clip: len, release: 0.02, ...extra }, orbit)

  // ---------------- kick
  const kv = P.kick_vol * mx.kick
  let kicks = [0, 4, 8, 12]
  const pat = Math.round(P.kick_pat)
  if (pat === 1 && sc.pos % 2 === 1) kicks.push(14)
  if (pat === 2) kicks = [0, 4, 8, 11, 12, 14]
  if (pat === 3) kicks = [0, 8]
  if (mx.pat === 'broken') kicks = rnd(1, bar) < 0.5 ? [0, 6, 10] : [0, 3, 10, 12]
  if (mx.pat === 'build') kicks = ramp < 0.35 ? [0, 8] : [0, 4, 8, 12]
  if (mx.pat === 'peak' && sc.pos % 4 === 3) kicks = [0, 4, 8, 10, 12, 14]
  if (mx.pat === 'stop') kicks = [0]
  if (mx.pat !== 'stop' && last && rnd(2, phrase) < P.chaos) kicks = [0, 4, 8, 14]
  if (E < 0.2) kicks = kicks.filter((s) => s % 8 === 0)
  const kit = Math.round(P.kick_kit)
  const duckP = P.duck > 0 ? { duckorbit: 2, duckattack: 0.16, duckdepth: P.duck, duckonset: 0.004 } : {}
  if (kv > 0.001) kicks.forEach((s, k) => {
    const next = k + 1 < kicks.length ? kicks[k + 1] : GRID
    const len = Math.max(1, (next - s) * P.kick_len)
    const speed = 2 ** (P.kick_tune / 12)
    const sh = P.kick_drive * 0.7
    const tone = { cutoff: P.kick_cut, ...(sh > 0.01 && { shape: sh, shapevol: 1 / (1 + sh) }) }
    const sample = (name, g, extra = {}) => smp(s, name, Math.round(P.kick_n), g * kv, len, { speed, ...tone, ...duckP, ...extra })
    const synth = (wave, g, note, penv, pdec, dist) => add(s, {
      s: wave, note: note + P.kick_tune, gain: g * kv, clip: len * 0.95, attack: 0.001, decay: 0.3, sustain: 0.6, release: 0.02,
      penv, pattack: 0.001, pdecay: pdec, psustain: 0, panchor: 0, cutoff: P.kick_cut,
      distort: dist + P.kick_drive * 2, distorttype: 'fold', distortvol: 0.4, ...duckP,
    }, 1)
    if (kit === 0) sample('bass2', 0.9)
    else if (kit === 1) sample('gabba', 0.85)
    else if (kit === 2) sample('gabbalouder', 0.65)
    else if (kit === 3) sample('hardkick', 0.8)
    else if (kit === 4) synth('sine', 0.8, 31, 34, 0.055, 1.2)
    else if (kit === 5) { synth('sine', 0.65, 31, 30, 0.05, 1); synth('sawtooth', 0.3, 31, 24, 0.09, 1.6) }
    else { sample('bass2', 0.65); smp(s, 'gabba', Math.round(P.kick_n), 0.35 * kv, 2, { hcutoff: 300 }) }
  })

  // ---------------- clap, hats, breaks, fx
  const nine = { bank: 'RolandTR909' }
  const cv = P.clap_vol * mx.clap
  if (E > 0.3) for (const s of [4, 12]) { smp(s, 'cp', 0, 0.6 * cv, 3, { ...nine, room: 0.15 }); if (E > 0.75) smp(s, 'sd', 0, 0.3 * cv, 2, nine) }
  const hv = P.hat_vol * mx.hat
  for (let i = 0; i < GRID; i++) {
    if (i % 4 === 2 && E > 0.15) smp(i, 'oh', 0, 0.55 * hv, 2, { ...nine, hcutoff: 5000 })
    else if (E > 0.55 && rnd(3, bar, i) < E * 0.8) smp(i, 'hh', 0, (i % 2 ? 0.25 : 0.4) * hv, 1, nine)
    if (E > 0.85 && i % 2 === 0) smp(i, 'rd', 0, 0.14 * hv, 2, nine)
    if (rnd(4, bar, i) < P.chaos * 0.07) smp(i, 'hardcore', 1 + 2 * Math.floor(rnd(5, bar, i) * 3), 0.3 * hv, 2)
  }
  const bv = P.brk_vol * (mx.brk || (sc.id === 4 && last ? 0.7 : 0))
  if (bv > 0) for (let i = 0; i < GRID; i += 2) {
    const jump = rnd(6, bar, i) < P.chaos
    smp(i, 'amencutup', jump ? Math.floor(rnd(7, bar, i) * 32) : i / 2 + (bar % 4) * 8, 0.6 * bv, 2, { hcutoff: 160 })
  }
  const fv = P.fx_vol * mx.fx
  if (sc.pos === 0 && sc.id !== 7) smp(0, 'cr', 0, 0.4 * fv, 16, nine, 3)
  if (mx.pat === 'stop') smp(8, 'rave', Math.floor(rnd(8, bar) * 8), 0.7 * fv, 8, { room: 0.4 }, 3)
  else if (sc.pos === 4 && rnd(9, phrase) < P.chaos + 0.15) smp(12, 'stab', Math.floor(rnd(10, phrase) * 23), 0.45 * fv, 4, { room: 0.4 }, 3)
  if (mx.pat === 'build' && sc.pos >= sc.len / 2) add(0, {
    s: 'white', gain: 0.13 * fv, clip: 16, attack: 1.2, release: 0.05, hcutoff: 300 + 5000 * ramp * ramp,
  }, 3)

  // ---------------- riff: A A B A / A A B C, roots move inside the phrase
  const q = sc.pos % 4
  const moveRoot = q === 3 && rnd(11, phrase) < 0.4 + P.notes ? (rnd(12, phrase) < 0.6 ? 1 : -2) : 0
  const variant = q === 2 ? 1 : q === 3 && sc.pos > 4 ? 2 : 0
  const riffId = Math.round(P.riff)
  const rhythm = RHYTHMS[variant === 2 ? (riffId + 1) % 6 : riffId]
  const motifId = Math.floor(phrase / 2)
  const degree = (k) => {
    const v = variant && k >= rhythm.length / 2 ? variant : 0
    if (k === 0 || rnd(13 + v, motifId, k) > P.notes + 0.15) return 0
    return MOTIF[Math.floor(rnd(14 + v, motifId, k) * MOTIF.length)]
  }
  const voice = (type, i, len, note, g) => {
    const clip = len * 0.85
    const fold = (k) => ({ distort: P.drive * k, distorttype: 'fold', distortvol: 0.55 / (1 + P.drive * k * 0.6) })
    const room = { room: P.space, roomsize: 3 }
    const base = { note, clip, attack: 0.004, release: 0.04, ...room }
    const scoop = (semis, t) => ({ penv: semis * P.bend, pattack: t, psustain: 1, panchor: 1 })
    if (type === 0) {
      add(i, { ...base, s: 'supersaw', unison: 5, detune: 0.1 + P.detune * 0.8, spread: 0.7, gain: 0.55 * g, cutoff: cut, resonance: 4, ...scoop(12, 0.07), ...fold(1) })
      add(i, { ...base, s: 'pulse', pw: 0.3, pwrate: 5, pwsweep: 0.3, note: note - 12, gain: 0.3 * g, cutoff: cut * 0.7, ...scoop(12, 0.07) })
    } else if (type === 1) {
      add(i, { ...base, s: 'square', note: note + 12, gain: 0.3 * g, cutoff: clamp(cut, 80, 6000), resonance: P.res + 4, lpenv: 2, lpattack: 0.04, lpdecay: 0.2, lpsustain: 0.4, vib: 7, vibmod: P.bend * 0.6, ...scoop(7, 0.05), ...fold(2) })
    } else if (type === 2) {
      for (const [iv, lv] of [[0, 1], [3, 0.7], [7, 0.7]]) add(i, { ...base, s: 'supersaw', unison: 3, detune: P.detune * 0.5, note: note + iv, clip: Math.min(clip, 2), decay: 0.16, sustain: 0.1, gain: 0.3 * g * lv, cutoff: cut, ...fold(0.5) })
    } else if (type === 3) {
      add(i, { ...base, s: 'sawtooth', gain: 0.4 * g, cutoff: cut, resonance: 3, ...fold(2.5) })
      add(i, { ...base, s: 'sawtooth', note: note + 12 + P.detune * 0.3, gain: 0.25 * g, cutoff: cut, ...fold(2) })
    } else if (type === 4) {
      add(i, { ...base, s: 'sawtooth', note: note - 12, gain: 0.5 * g, cutoff: clamp(cut * 0.25, 80, 2500), resonance: P.res + 6, lpenv: 4, lpattack: 0.002, lpdecay: 0.05 + P.bend * 0.2, lpsustain: 0.1, ...fold(1.5) })
    } else {
      add(i, { ...base, s: 'square', fm: 1 + P.detune * 3, fmh: 1, clip: Math.min(clip, 1.5), decay: 0.12, sustain: 0, gain: 0.45 * g, cutoff: cut })
    }
  }
  const lv = P.lead_vol * mx.lead
  if (lv > 0.001) rhythm.forEach(([s, l], k) => {
    const long = sc.id === 7 || sc.id === 1
    if (long && k % 3 !== 0) return
    const note = root + 12 + 12 * Math.round(P.oct) + semi(scale, degree(k) + moveRoot)
    voice(Math.round(P.osc_a), s, long ? l * 2 : l, note, lv)
    if (P.mix_b > 0.01) voice(Math.round(P.osc_b), s, long ? l * 2 : l, note, lv * P.mix_b)
  })

  // ---------------- off-beat bass between the kicks
  const rv = P.rbass_vol * mx.rbass
  const low = root + semi(scale, moveRoot)
  for (const s of [2, 6, 10, 14]) add(s, {
    s: 'sawtooth', note: low, gain: 0.45 * rv, clip: 1.8, attack: 0.02, release: 0.02, cutoff: P.rbass_cut, resonance: 5,
    distort: 0.5 + P.drive, distorttype: 'fold', distortvol: 0.35,
  })

  // ---------------- dark pad: root, fifth, minor third above
  const pv = P.pad_vol * mx.pad
  if (pv > 0.001 && sc.pos % 2 === 0) for (const [iv, g] of [[0, 1], [7, 0.7], [15, 0.5]]) add(0, {
    s: 'supersaw', unison: 4, detune: 0.2, spread: 0.9, note: root + 12 + semi(scale, sc.pos % 8 === 6 ? 1 : 0) + iv,
    gain: 0.16 * pv * g, clip: 32, attack: 0.5, release: 0.8, cutoff: P.pad_cut, room: 0.6, roomsize: 3,
  })
  return out
}

export function makeHakken({ core, mini }) {
  const { pure, stack, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, k) => {
    const v = o[k]
    if (v == null) return pure(DEFAULTS[k])
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  const hakken = (opts = {}) => {
    const keys = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, asPat(opts, k)]))
    const harmonyBus = typeof opts.harmonyBus === 'string' && opts.harmonyBus ? opts.harmonyBus : HARMONY_BUS
    // A 1e-6 span hits a pathological slow path in Strudel's cycle splitter
    // (~1 ms per query); 1e-4 is still far below a 16th step and ~80x faster.
    const at = (k, t) => {
      const x = Number(keys[k].queryArc(t, t + 1e-4)[0]?.value)
      return Number.isFinite(x) ? x : DEFAULTS[k]
    }
    const barOf = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    if (initialNum(opts.harmonyRole, DEFAULTS.harmonyRole) === 1) {
      const stateGrid = m('1').withHap((h) => {
        const b = h.whole.begin.valueOf()
        return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
      })
      const ids = ['phrygian', 'aeolian', 'harmonic', 'locrian']
      publishKeyHarmony({
        core, grid: stateGrid, acc, bus: harmonyBus, owner: String(opts.label || 'hkn.machine'), source: 'hakken',
        keyAt: (P) => {
          const mode = clamp(Math.round(Number(P.scale) || 0), 0, SCALES.length - 1)
          const root = mod12(P.key)
          return { key: { root, mode: ids[mode] || 'phrygian' }, scale: { id: ids[mode] || 'phrygian', root, steps: SCALES[mode].slice() }, chord: null }
        },
      })
    }
    // Params and the bar plan are bar-quantized: compute them once per bar,
    // not once per 16th slot (the outer grid calls slot 16 times per bar).
    let cacheBar = NaN
    let cachePlan = null
    const planAtBar = (bar) => {
      if (bar === cacheBar && cachePlan) return cachePlan
      const P = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, at(k, bar)]))
      const fr = followRootScale(bar, P.harmonyRole, harmonyBus, SCALES, {
        root: clamp(Math.round(P.key), 0, 11),
        scale: clamp(Math.round(P.scale), 0, SCALES.length - 1),
      }, { depth: followDepth('hakken') })
      const PP = fr.followed ? { ...P, key: fr.root, scale: fr.scale } : P
      cacheBar = bar
      cachePlan = planBar(PP, bar)
      return cachePlan
    }
    const slot = ({ bar, i }) => {
      const evs = planAtBar(bar).steps[i].map(({ at: off, ...ev }) => {
        const p = pure(ev)
        return off > 0.001 ? p.compress(off, 1) : p
      })
      return evs.length ? stack(...evs) : silence
    }
    return barOf.fmap(slot).squeezeJoin().label(String(opts.label || 'hkn.machine'))
  }
  hakken.defaults = DEFAULTS
  hakken.params = HAKKEN_PARAMS
  return hakken
}
