// BUCHLA 259 WASM - Buchla 259 Complex Waveform Generator (WASM voice, panel only)
// 100 BPM - native arrange - one melodic lane: principal + modulation oscillator,
// cascaded wavefolder (timbre section), cascaded-fold LPG, all knobs as sliders
//
// Same instrument template as BUCHLA 259 01, but the voice is the real-DSP WASM
// engine from instruments/wasm/strudex-wasm: s('buchla259'), registered by
// web/strudex-voices.js from the module manifest. One module instance per note
// (like the Kabel .worklet() templates, so overlapping tails do not click),
// with noteOn/noteOff driving pitch, gate and the LPG.
//
//   PRINCIPAL  sine core; COARSE/FINE/GLIDE tune it, DRIFT adds analog drift.
//   MODULATION oscillator: MOD_TRACK ratio tracks the principal, free (Hz) runs
//              at MOD_FREQ; MOD_WAVE sine/triangle/square/saw; FM_INDEX = linear
//              FM depth; AM = amplitude/ring modulation (1 = ring); MOD_MIX mixes
//              the modulator into the output; MOD_EXT uses the audio input
//              instead of the oscillator.
//   TIMBRE     wavefolder amount, ORDER = cascaded folds (1..4), SYMMETRY bias
//              before the folder, SHAPE = sine fold <-> triangle fold.
//   LPG        low pass gate: off (drone) / vca / low pass / vca + low pass,
//              LPG_ATTACK / LPG_DECAY / LPG_BRIGHT (bright = tracking filter).
//   PITCH_CV   depth of the pitch CV input (semitones per 1.0).
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

// WASM knobs are `w_<param>` controls so they never clash with core controls
// such as `shape`, `coarse` or `attack`. Registered in the panel by
// web/strudex-voices.js; repeated here so headless tools see the same methods.
const WASM_PARAMS = [
  'coarse', 'fine', 'glide', 'drift', 'mod_track', 'mod_ratio', 'mod_freq',
  'mod_wave', 'fm_index', 'am', 'mod_mix', 'mod_ext', 'timbre', 'order',
  'symmetry', 'shape', 'lpg_mode', 'lpg_decay', 'lpg_attack', 'lpg_bright',
  'level', 'pitch_cv',
]
for (const p of WASM_PARAMS) registerControl('w_' + p)

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    mod_track: ['free (Hz)', 'ratio'],
    mod_wave: ['sine', 'triangle', 'square', 'saw'],
    lpg_mode: ['off (drone)', 'vca', 'low pass', 'vca + low pass'],
  },
  switchTargets: {
    mod_track: 'buchla.p259',
    mod_wave: 'buchla.p259',
    lpg_mode: 'buchla.p259',
  },
  scenes: {
    fmbell: { mod_track: 1, mod_wave: 0, lpg_mode: 3, 'buchla.p259.mod_ratio': 3.5, 'buchla.p259.fm_index': 3, 'buchla.p259.timbre': 0.15, 'buchla.p259.lpg_decay': 1.4, 'buchla.p259.lpg_attack': 0.002, 'buchla.p259.release': 1.2 },
    foldlead: { mod_track: 1, mod_wave: 0, lpg_mode: 3, 'buchla.p259.mod_ratio': 1, 'buchla.p259.fm_index': 0.4, 'buchla.p259.timbre': 0.6, 'buchla.p259.symmetry': 0.3, 'buchla.p259.order': 0.6, 'buchla.p259.lpg_attack': 0.01, 'buchla.p259.lpg_decay': 0.5, 'buchla.p259.release': 0.3 },
    wobble: { mod_track: 0, mod_wave: 0, lpg_mode: 3, 'buchla.p259.mod_freq': 5, 'buchla.p259.fm_index': 3, 'buchla.p259.am': 0.4, 'buchla.p259.timbre': 0.35, 'buchla.p259.lpg_attack': 0.05, 'buchla.p259.lpg_decay': 0.8, 'buchla.p259.release': 0.5 },
    metal: { mod_track: 1, mod_wave: 2, lpg_mode: 3, 'buchla.p259.mod_ratio': 1.41, 'buchla.p259.fm_index': 6, 'buchla.p259.timbre': 0.5, 'buchla.p259.order': 0.8, 'buchla.p259.lpg_attack': 0.002, 'buchla.p259.lpg_decay': 0.6, 'buchla.p259.release': 0.4 },
    lpgpluck: { mod_track: 1, mod_wave: 0, lpg_mode: 3, 'buchla.p259.mod_ratio': 2, 'buchla.p259.fm_index': 1.2, 'buchla.p259.timbre': 0.4, 'buchla.p259.lpg_decay': 0.3, 'buchla.p259.lpg_attack': 0.002, 'buchla.p259.release': 0.25 },
    drone: { mod_track: 0, mod_wave: 0, lpg_mode: 0, 'buchla.p259.mod_freq': 0.2, 'buchla.p259.fm_index': 2, 'buchla.p259.am': 0.2, 'buchla.p259.timbre': 0.55, 'buchla.p259.symmetry': 0.5, 'buchla.p259.lpg_attack': 0.8, 'buchla.p259.lpg_decay': 2, 'buchla.p259.release': 2, 'buchla.p259.rev': 0.5 },
  },
}

// -- switches (top-level, min 0, step 1) -------------------------------
const mod_track = slider(1, 0, 1, 1)
const mod_wave = slider(0, 0, 3, 1)
const lpg_mode = slider(3, 0, 3, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  buchla: {
    name: 'Buchla 259',
    p259: {
      name: '259 WASM',
      vol: slider(0.45, 0, 2, 0.01),
      level: slider(1, 0, 1.5, 0.01), // WASM output gain
      coarse: slider(0, -24, 24, 1), // PRINCIPAL coarse, semitones
      fine: slider(0, -50, 50, 0.1), // PRINCIPAL fine, cents
      glide: slider(0, 0, 2, 0.001), // portamento, seconds
      drift: slider(0, 0, 1, 0.001), // analog pitch drift
      mod_ratio: slider(1.5, 0.05, 16, 0.01), // MOD freq as ratio of principal
      mod_freq: slider(4, 0.05, 8000, 0.05), // MOD freq in Hz (free range)
      fm_index: slider(1, 0, 12, 0.001), // linear FM depth
      am: slider(0, 0, 1, 0.001), // AM / ring depth
      mod_mix: slider(0, 0, 1, 0.001), // modulator output level
      mod_ext: slider(0, 0, 1, 0.001), // external/audio-input mod
      timbre: slider(0.3, 0, 1, 0.001), // TIMBRE: fold amount
      order: slider(0, 0, 1, 0.001), // ORDER: cascaded folds
      symmetry: slider(0, -1, 1, 0.001), // SYMMETRY
      shape: slider(0, 0, 1, 0.001), // fold shape: sine <-> triangle
      lpg_decay: slider(0.4, 0.005, 4, 0.001), // LPG vactrol decay
      lpg_attack: slider(0.003, 0.0005, 0.2, 0.0005), // LPG attack
      lpg_bright: slider(0.8, 0, 1, 0.001), // LPG brightness
      pitch_cv: slider(12, 0, 48, 0.1), // pitch CV depth (st per 1.0)
      release: slider(1.8, 0.05, 8, 0.01), // tail time for note-off (4 x LPG decay)
      rev: slider(0.25, 0, 1, 0.01),
      dly: slider(0, 0, 1, 0.01),
      dlytime: slider(0.375, 0.05, 1, 0.005),
      dlyfb: slider(0.35, 0, 0.9, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(3.5, 1, 8, 0.1),
    },
  },
}
const { buchla, fx } = instruments
const p259 = buchla.p259

// -- form: 32 bars ----------------------------------------------------
const AUTOMATION = [
  { path: 'buchla.p259.timbre', points: [['B', 0, 1.2], ['B', 12, 2.5], ['C', 0, 1.6], ['C', 8, 1]] },
  { path: 'buchla.p259.fm_index', points: [['B', 0, 1.2], ['B', 16, 3], ['C', 0, 1.5]] },
]

const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoDef = (path) => AUTOMATION.find((a) => a.path === path)
const autoPoints = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return []
  return (def.points || []).map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return pure(1)
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, def.step === true || va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// demo lines (semitones from the chord root) - one mono voice
const LINES = [
  m('0 ~ 7 ~ 12 ~ 7 ~'),
  m('0 7 3 12 10 7 15 12'),
  m('0 ~ ~ 5 ~ 7 ~ ~'),
]
const ROOT = m('<0 5 3 7>')

const buchlaLane = (v, autoAt) => {
  const notes = LINES[v.line].add(ROOT).add(45)
  return notes
    .s('buchla259')
    .w_coarse(p259.coarse)
    .w_fine(p259.fine)
    .w_glide(p259.glide)
    .w_drift(p259.drift)
    .w_mod_track(mod_track)
    .w_mod_ratio(p259.mod_ratio)
    .w_mod_freq(p259.mod_freq)
    .w_mod_wave(mod_wave)
    .w_fm_index(p259.fm_index.mul(autoAt('buchla.p259.fm_index')))
    .w_am(p259.am)
    .w_mod_mix(p259.mod_mix)
    .w_mod_ext(p259.mod_ext)
    .w_timbre(p259.timbre.mul(autoAt('buchla.p259.timbre')))
    .w_order(p259.order)
    .w_symmetry(p259.symmetry)
    .w_shape(p259.shape)
    .w_lpg_mode(lpg_mode)
    .w_lpg_decay(p259.lpg_decay)
    .w_lpg_attack(p259.lpg_attack)
    .w_lpg_bright(p259.lpg_bright)
    .w_level(p259.level)
    .w_pitch_cv(p259.pitch_cv)
    .release(p259.release)
    .gain(p259.vol.mul(v.vol))
    .room(p259.rev).roomsize(fx.reverb.size)
    .delay(p259.dly).delaytime(p259.dlytime).delayfeedback(p259.dlyfb)
    .label('buchla.p259')
}

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- native arrange: one scene per section ----------------------------
const SCENE_DEFAULTS = { vol: 0, line: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back.
  const autoAt = (path) => autoCurve(path).early(start)
  return buchlaLane(v, autoAt).filter(audible)
}

const FORM = [
  { name: 'A', bars: 8, values: { vol: 1, line: 0 } },
  { name: 'B', bars: 16, values: { vol: 1, line: 1 } },
  { name: 'C', bars: 8, values: { vol: 1, line: 2 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
