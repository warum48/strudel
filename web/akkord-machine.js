// DEFERRED (missing compared with the original Akkord idea):
//  - true stereo chorus and tremolo with separate low/high bands (wide_on is a stand-in)
//  - flanger and phaser driven by several LFOs
//  - echo with filters inside its loop, in the machine itself
//    (the dub tail imitates it; the 'dubecho' WASM effect is separate, in SFX)
//  - EQ
//  - second envelope
// Akkord Machine: $: akkordMachine({ label: 'akkord.machine', vol: slider(0.8,0,1.5,0.01) })
// 16-step chord sequencer for dub stabs. engine 0 = WASM voice 'akkord', 1 = stock Strudel.
// follow = 1 tunes the key root to the host track's detected key (root depth).
import { resolveTrackKey } from './key-detect.js'
import { HARMONY_BUS, ROLE_OPTIONS, initialNum, mod12, stepsForMode, publishHarmonyState } from './harmony-bus.js'
import { getBus } from './cv-bus.js'
import { shouldLead } from './composer-election.js'
import { rememberLeaderKey } from './session-key.js'
const P = (key, label, def, min, max, step, group) => ({ key, label, def, min, max, step, group })
// 8 patterns of 32 steps (two bars of 16ths).
// '.' rest, 1-7 minor-scale degree, a-l chromatic root (a = key, b = +1 ... l = +11)
export const AKKORD_ROWS = [
  '...1.......1..4....1......1..6..',
  '..1....1..1........4....4..3....',
  '1.....1.......4.1.....1...5.....',
  '....1.......6.......1.......7...',
  '1..1..1.....4..4....3..3....5...',
  '...a.......a..d....a.......f..d.',
  '1...............6...............',
  '..a...a...c...a...a...a...f...h.',
]
export const AKKORD_PARAMS = [
  P('vol', 'Volume', 0.8, 0, 1.5, 0.01, 'Main'),
  P('eco', 'Eco (low CPU)', 0, 0, 1, 1, 'Main'),
  P('bass_on', 'Bass on', 1, 0, 1, 1, 'Layers'),
  P('bass', 'Bass level', 0.5, 0, 1, 0.01, 'Layers'),
  P('clicks_on', 'Clicks on', 0, 0, 1, 1, 'Layers'),
  P('clicks', 'Clicks level', 0.3, 0, 1, 0.01, 'Layers'),
  P('dub_on', 'Dub tail on', 1, 0, 1, 1, 'Layers'),
  P('tails', 'Tail repeats', 2, 1, 4, 1, 'Layers'),
  P('dark', 'Tail darken', 0.6, 0.3, 1, 0.01, 'Layers'),
  P('wide_on', 'Wide on', 0, 0, 1, 1, 'Layers'),
  P('lfo_on', 'Filter LFO on', 1, 0, 1, 1, 'Sound'),
  P('lfo', 'LFO depth', 0.3, 0, 1, 0.01, 'Sound'),
  P('lfo_bars', 'LFO bars', 8, 1, 32, 1, 'Sound'),
  P('echo_on', 'Echo on', 1, 0, 1, 1, 'Space'),
  P('verb_on', 'Reverb on', 1, 0, 1, 1, 'Space'),
  P('phaser_on', 'Phaser on', 1, 0, 1, 1, 'Space'),
  P('pan_on', 'Auto pan on', 1, 0, 1, 1, 'Space'),
  P('auto', 'Generator', 1, 0, 1, 1, 'Generator'),
  P('seed', 'Seed', 7, 1, 99, 1, 'Generator'),
  P('density', 'Density', 0.45, 0, 1, 0.01, 'Generator'),
  P('sync', 'Syncopation', 0.6, 0, 1, 0.01, 'Generator'),
  P('variety', 'Chords used', 3, 1, 6, 1, 'Generator'),
  P('color', 'Color chords', 0.3, 0, 1, 0.01, 'Generator'),
  P('mutate', 'Mutate', 0.25, 0, 1, 0.01, 'Generator'),
  P('evolve', 'New idea bars', 16, 0, 64, 4, 'Generator'),
  P('breaks', 'Breaks', 0.15, 0, 1, 0.01, 'Generator'),
  P('drift', 'Sound drift', 0.4, 0, 1, 0.01, 'Generator'),
  P('phaser', 'Phaser', 0.3, 0, 1, 0.01, 'Space'),
  P('autopan', 'Auto pan', 0.35, 0, 1, 0.01, 'Space'),
  P('engine', 'Engine: WASM/Strudel', 0, 0, 1, 1, 'Main'),
  P('preset', 'Pattern', 1, 1, 8, 1, 'Sequencer'),
  P('chain', 'Auto chain', 0, 0, 1, 1, 'Sequencer'),
  P('steps', 'Length', 32, 16, 64, 16, 'Sequencer'),
  P('key', 'Key', 0, 0, 11, 1, 'Chord'),
  P('follow', 'Follow key', 1, 0, 1, 1, 'Chord'),
  P('harmonyRole', 'Harmony role', 0, 0, 3, 1, 'Chord'),
  P('type', 'Chord type', -1, -1, 8, 1, 'Chord'),
  P('voicing', 'Auto voicing', 1, 0, 1, 1, 'Chord'),
  P('inversion', 'Inversion', 0, 0, 4, 1, 'Chord'),
  P('cutoff', 'Cutoff', 500, 60, 6000, 1, 'Sound'),
  P('res', 'Resonance', 0.35, 0, 1, 0.01, 'Sound'),
  P('env', 'Env amount', 0.5, 0, 1, 0.01, 'Sound'),
  P('ladder', 'Echo ladder', 0.5, 0, 0.95, 0.01, 'Sound'),
  P('harm', 'Harmonics', 0.35, 0, 1, 0.01, 'Sound'),
  P('detune', 'Detune', 9, 0, 40, 0.1, 'Sound'),
  P('filter', 'Filter type', 0, 0, 5, 1, 'Sound'),
  P('shaper', 'Shaper', 0, 0, 4, 1, 'Sound'),
  P('drive', 'Drive', 0.25, 0, 1, 0.01, 'Sound'),
  P('release', 'Release', 0.8, 0.05, 4, 0.01, 'Sound'),
  P('echo', 'Echo', 0.45, 0, 1, 0.01, 'Space'),
  P('feedback', 'Feedback', 0.6, 0, 0.9, 0.01, 'Space'),
  P('space', 'Reverb', 0.3, 0, 1, 0.01, 'Space'),
]
// TONE layout: [parent, group, keys]. Keys listed first in a section set its position.
const LAYOUT = [
  [null, null, 'vol engine eco'],
  [null, 'Generator', 'auto seed density variety evolve'],
  [null, 'Sequencer', 'preset chain steps key follow type harmonyRole'],
  [null, 'Tone', 'cutoff res env ladder harm release'],
  [null, 'Space', 'echo feedback space'],
  [null, 'Layers', 'bass_on bass dub_on clicks_on wide_on'],
  ['Fine Tune', 'Groove', 'sync color mutate breaks drift'],
  ['Fine Tune', 'Voicing', 'voicing inversion'],
  ['Fine Tune', 'Synth', 'detune filter shaper drive'],
  ['Fine Tune', 'Motion', 'lfo_on lfo lfo_bars phaser_on phaser pan_on autopan'],
  ['Fine Tune', 'Layer detail', 'tails dark clicks echo_on verb_on'],
]
const TIPS = {'vol': 'Machine volume', 'engine': '0 = WASM voice, 1 = stock Strudel', 'eco': '1 turns off the heavy layers to save CPU', 'auto': '1 = generated sequence, 0 = your grid', 'seed': 'Picks an idea; same seed, same result', 'density': 'How many stabs', 'variety': 'How many different chord degrees the generator uses', 'evolve': 'New idea every N bars, 0 keeps one', 'preset': 'Which pattern P1-P8 plays', 'chain': '1 walks through all eight patterns', 'steps': 'Pattern length in 16th steps', 'key': 'Root note, 0 = C, semitones up', 'follow': '1 = tune the key root to the session key, 0 = local Key knob', 'harmonyRole': 'Auto = lead when no stronger machine is present, Lead = always publish the key, Follow = read the bus, Free = ignore the bus', 'type': 'Chord type for all steps, -1 = by degree. Per-step types win', 'cutoff': 'Filter brightness', 'res': 'Filter resonance', 'env': 'How far the envelope opens the filter', 'ladder': 'Repeating envelope echoes inside a note (WASM)', 'harm': 'Moving harmonics (WASM)', 'release': 'Tail after the note ends', 'echo': 'Delay send', 'feedback': 'Delay repeats', 'space': 'Reverb send', 'bass_on': 'Sine sub under each chord', 'bass': 'Sub level', 'dub_on': 'Extra repeats, each darker and thinner', 'clicks_on': 'Random crackle ticks', 'wide_on': 'Detuned double for width', 'sync': 'Push stabs to the off-beats', 'color': 'Chance of m9, sus and m11 chords', 'mutate': 'Small changes from bar to bar', 'breaks': 'Chance to cut the second half of a phrase', 'drift': 'Slow filter and ladder wandering', 'voicing': '1 keeps all chords in one register', 'inversion': 'Manual inversion when auto voicing is off', 'detune': 'Oscillator spread', 'filter': 'WASM: lp12, lp24, bp, hp, notch, phaser', 'shaper': 'Distortion curve', 'drive': 'Distortion amount', 'lfo_on': 'Slow filter sweep', 'lfo': 'Sweep depth', 'lfo_bars': 'Sweep period in bars', 'phaser_on': 'Phaser switch', 'phaser': 'Phaser depth', 'pan_on': 'Auto pan switch', 'autopan': 'Auto pan width', 'tails': 'Number of dub repeats', 'dark': 'Lower = darker repeats', 'clicks': 'Crackle level', 'echo_on': 'Delay switch', 'verb_on': 'Reverb switch'}
for (const p of AKKORD_PARAMS) p.desc = TIPS[p.key]
AKKORD_PARAMS.find((p) => p.key === 'follow').options = ['Local', 'Track']
AKKORD_PARAMS.find((p) => p.key === 'harmonyRole').options = ROLE_OPTIONS
let order = 0
for (const [parent, group, keys] of LAYOUT) {
  for (const key of keys.split(' ')) {
    const p = AKKORD_PARAMS.find((q) => q.key === key)
    Object.assign(p, { group, parent, order: order++ })
  }
}

// Filter and echo ladder movement at a step (also drawn by the visualizer).
export function motion(o, step) {
  const wave = Math.sin((step / 32) * 0.41 + o.seed) * o.drift
  const swing = o.lfo_on >= 1 ? o.lfo * Math.sin((2 * Math.PI * step) / (32 * o.lfo_bars)) : 0
  return {
    cutoff: o.cutoff * Math.pow(2, wave * 1.3 + swing * 1.5),
    ladder: Math.max(0, Math.min(0.95, o.ladder + 0.25 * o.drift * Math.sin(step / 97 + o.seed))),
  }
}

const DEG = [0, 2, 3, 5, 7, 8, 10] // natural minor
const AUTO = [1, 1, 4, 1, 1, 4, 3]
const TONES = [[0, 3, 7], [0, 3, 7, 10], [0, 3, 7, 10, 14], [0, 5, 7, 10], [0, 4, 7, 11], [0, 3, 7, 10, 17], [0, 7, 12], [0, 4, 7], [0]]

const hash = (a, b, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const POOL = [1, 4, 5, 6, 3, 7] // degrees in the order 'variety' adds them

// One generated step: same settings and bar always give the same result.
export function generate(o, step) {
  const L = Math.round(o.steps) || 32
  const bar = Math.floor(step / L), i = ((step % L) + L) % L
  const len = Math.round(o.evolve)
  const idea = Math.round(o.seed) + (len > 0 ? Math.floor((bar * L) / 16 / len) * 101 : 0)
  // dub weighting: off-beats first, downbeats only when syncopation is low
  const q = i % 4
  const weight = q === 2 ? 0.5 + o.sync * 0.5 : q === 3 ? o.sync * 0.7 : q === 0 ? (1 - o.sync) * 0.9 : o.sync * 0.25
  let hit = hash(idea, 1, i % 16) < weight * o.density * 1.4
  if (i === 2 && o.density > 0) hit = true // every phrase has an anchor
  if (hash(idea, 2 + bar, i) < o.mutate * 0.15) hit = !hit
  if (i >= L / 2 && hash(idea, 3, bar) < o.breaks) hit = i === L - 2
  if (!hit) return null
  const seg = Math.floor(i / 8)
  const deg = seg === 0 ? 1 : POOL[Math.floor(hash(idea, 4, seg) * Math.round(o.variety))]
  const color = hash(idea, 5, i) < o.color ? [2, 3, 5][Math.floor(hash(idea, 6, i) * 3)] : null
  return { deg: deg - 1, color }
}

// Extra layers on top of the chord stabs. Anything switched off costs nothing:
// no events are created for it.
function layers(events, o, step) {
  const eco = o.eco >= 1
  const main = events(o, step)
  const out = [...main]
  if (main.length && o.bass_on >= 1) {
    const low = Math.min(...main.map((v) => v.note))
    out.push({ s: 'sine', note: low - 12, gain: o.vol * o.bass * 0.6, attack: 0.005, decay: 0.3, sustain: 0.4, release: 0.15, orbit: 9 })
  }
  if (!eco && o.clicks_on >= 1 && hash(o.seed, 21, step) < 0.18) {
    out.push({ s: 'white', gain: o.vol * o.clicks * 0.5 * hash(o.seed, 22, step), attack: 0.001, decay: 0.012, sustain: 0,
      release: 0.01, hcutoff: 2500 + 6000 * hash(o.seed, 23, step), pan: hash(o.seed, 24, step), orbit: 9 })
  }
  // dub tail: repeats every 3/16 as new quieter stabs, darker and thinner each time
  if (!eco && o.dub_on >= 1) {
    for (let k = 1; k <= Math.round(o.tails); k++) {
      for (const v of events(o, step - 3 * k)) {
        const shade = Math.pow(o.dark, k)
        const tone = v.s === 'akkord' ? { w_cutoff: v.w_cutoff * shade, w_ladder: 0 }
          : v.cutoff ? { cutoff: v.cutoff * shade } : {}
        out.push({ ...v, ...tone, hcutoff: 150 * k, gain: v.gain * Math.pow(0.55, k), pan: k % 2 ? 0.2 : 0.8 })
      }
    }
  }
  if (!eco && o.wide_on >= 1) {
    for (const v of main) out.push({ ...v, note: v.note + 0.09, gain: v.gain * 0.6, pan: 0.85 })
  }
  return out
}

export function makeAkkordMachine({ core }) {
  const { Pattern, Hap, TimeSpan, Fraction, pure } = core
  const asPat = (v, def) => (v == null ? pure(def) : typeof v.fmap === 'function' ? v : pure(Number(v)))
  const events = (o, step) => {
    const L = Math.round(o.steps) || 32
    const bar = Math.floor(step / L), i = ((step % L) + L) % L
    const n = o.chain >= 1 ? ((bar % 8) + 8) % 8 : Math.round(o.preset) - 1
    let deg, chr = -1, color = null
    if (o.auto >= 1) {
      const g = generate(o, step)
      if (!g) return []
      ;({ deg, color } = g)
    } else {
      const ch = ((t) => t[i % t.length])(String(o.rows[n] || AKKORD_ROWS[n] || '.'))
      deg = '1234567'.indexOf(ch)
      chr = 'abcdefghijkl'.indexOf(ch)
      if (deg < 0 && chr < 0) return []
    }
    const off = deg >= 0 ? DEG[deg] : chr
    const own = '012345678'.indexOf(String(o.types?.[n] ?? '')[i] ?? '.')
    const type = own >= 0 ? own : o.type >= 0 ? Math.round(o.type) : color ?? (deg >= 0 ? AUTO[deg] : 1)
    const { cutoff, ladder } = motion(o, step)
    const base = 48 + Math.round(o.key)
    // auto voicing: high roots drop an octave and the low tones move up,
    // so every chord stays in the same register
    const drop = o.voicing >= 1 && off > 6
    const root = base + off - (drop ? 12 : 0)
    const inv = o.voicing >= 1 ? TONES[type].filter((t) => root + t < base).length : Math.round(o.inversion)
    const eco = o.eco >= 1
    const space = {
      orbit: 9,
      ...(o.echo_on >= 1 ? { delay: o.echo, delaysync: 3 / 16, delayfeedback: o.feedback } : {}),
      ...(o.verb_on >= 1 && !eco ? { room: o.space, roomsize: 5 } : {}),
      ...(o.pan_on >= 1 ? { pan: 0.5 + o.autopan * 0.45 * Math.sin(step * 0.37) } : {}),
      ...(o.phaser_on >= 1 && !eco && o.phaser > 0 ? { phaser: 0.3, phaserdepth: o.phaser, phasercenter: 900 } : {}),
    }
    if (o.engine < 1) return [{
      s: 'akkord', note: root, gain: o.vol, ...space,
      w_chord: type, w_inversion: inv, w_cutoff: cutoff, w_resonance: o.res, w_env_amt: o.env, w_ladder: ladder,
      w_harm: o.harm, w_detune: o.detune, w_filter: o.filter, w_shaper: o.shaper, w_drive: o.drive, w_release: o.release,
    }]
    const f = Math.round(o.filter)
    const freq = f === 3 ? { hcutoff: cutoff, hresonance: o.res * 20 }
      : f === 2 ? { bandf: cutoff * 2, bandq: 1 + o.res * 10 }
      : { cutoff: cutoff, resonance: o.res * 20, lpenv: o.env * 6, lpdecay: 0.22, lpsustain: 0, ftype: f === 1 ? '24db' : '12db' }
    return TONES[type].map((t, k) => ({
      s: 'supersaw', note: root + t + (k < inv ? 12 : 0), unison: eco ? 1 : 2, detune: o.detune / 75, ...freq, ...space,
      distort: o.drive * 3, distortvol: 0.5, attack: 0.004, decay: 0.5, sustain: 0.25, release: o.release,
      gain: (o.vol * 0.7) / Math.sqrt(TONES[type].length),
    }))
  }
  return (opts = {}) => {
    // live edits from the grid; reset on every evaluation so the code stays the source
    const live = ((globalThis.__akkord ||= {})[opts.label || 'akkord.machine'] = {})
    const harmonyBus = typeof opts.harmonyBus === 'string' && opts.harmonyBus ? opts.harmonyBus : HARMONY_BUS
    const owner = String(opts.label || 'akkord.machine')
    const role0 = initialNum(opts.harmonyRole, 0)
    const hasLeader = !!getBus(harmonyBus + '.state')
    const leads = shouldLead({ selfCall: 'akkordMachine', role: role0, hasLeader })
    const detectedKey = (() => {
      try { return resolveTrackKey() } catch { return null }
    })()
    const detected = detectedKey ? detectedKey.root : null
    if (leads) {
      const root = mod12(detected != null ? detected : (Number(opts.key) || 0))
      const mode = 'aeolian'
      rememberLeaderKey('akkordMachine', { root, mode })
      const state = {
        bar: 0,
        key: { root, mode },
        scale: { id: mode, root, steps: stepsForMode(mode) },
        chord: null,
        source: 'akkordMachine', owner, leader: true,
      }
      publishHarmonyState(harmonyBus, core.pure(state), { owner, role: 'lead', source: 'akkordMachine' })
    }
    let all = pure({})
    for (const p of AKKORD_PARAMS) {
      all = all.fmap((o) => (v) => ({ ...o, [p.key]: Number(v) })).appLeft(asPat(opts[p.key], p.def))
    }
    return new Pattern((state) => {
      const haps = []
      const a = state.span.begin.valueOf(), b = state.span.end.valueOf()
      for (let step = Math.floor(a * 16); step < b * 16; step++) {
        const begin = Fraction(step).div(16), end = Fraction(step + 1).div(16)
        const lo = Math.max(a, step / 16), hi = Math.min(b, (step + 1) / 16)
        if (hi <= lo) continue
        const now = all.query(state.setSpan(new TimeSpan(begin, end)))[0]
        if (!now) continue
        const whole = new TimeSpan(begin, end)
        const part = new TimeSpan(a > step / 16 ? state.span.begin : begin, b < (step + 1) / 16 ? state.span.end : end)
        const rows = AKKORD_ROWS.map((r, k) => live[`p${k + 1}`] ?? opts[`p${k + 1}`] ?? r)
        const types = AKKORD_ROWS.map((r, k) => live[`t${k + 1}`] ?? opts[`t${k + 1}`] ?? '')
        const values = { ...now.value }
        if ((values.follow ?? 1) >= 0.5 && detected != null) values.key = detected
        for (const [k, p] of Object.entries(live.preset || {})) if (values[k] === p.from) values[k] = p.to
        for (const v of layers(events, { ...values, rows, types }, step)) haps.push(new Hap(whole, part, v))
      }
      return haps
    }).label(opts.label || 'akkord.machine')
  }
}
