// BRAIDS WASM - Mutable Instruments Braids macro oscillator (WASM voice, panel only)
// 100 BPM - native arrange - one melodic lane, 21 models, all knobs as sliders
//
// Same instrument template as BRAIDS 02, but the voice is the real-DSP WASM
// engine from tracks/synthesis/strudex-wasm: s('braids'), registered by
// web/strudex-voices.js from the module manifest. One module instance per note
// (like the Kabel .worklet() templates, so overlapping tails do not click),
// with noteOn/noteOff driving pitch, gate and the triggered models. Every WASM
// knob is a `w_<param>` control; the common channel strip (vol, cut/res,
// rev/dly) is native superdough. Panel-only: stock strudel.cc has no s('braids').
//
//   MODEL    21 algorithms: csaw, morph, saw+square, sine/tri fold, buzz, sync,
//            triple saw, saw swarm, fm, feedback fm, vowel, wavetable, additive,
//            pluck, noise, kick, hat, snare, dust, bells, toy
//   TIMBRE/COLOR  the two macro knobs, meaning depends on the model
//   COARSE/FINE   pitch, semitones (+-24) and cents (+-50)
//   FM       depth of the pitch CV input (semitones per 1.0)
//   VIB_DEPTH/VIB_RATE  built-in vibrato
//   GLIDE    portamento time; DRIFT = analog pitch drift
//   VCA_MODE drone or envelope, then ATTACK/DECAY/SUSTAIN/RELEASE and
//            ENV>timbre / ENV>color / ENV>pitch
//   BITS/RATE/DRIVE  output bit depth, sample-rate reduction and output drive
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

// WASM knobs are `w_<param>` controls so they never clash with core controls
// such as `shape`, `coarse` or `attack`. Registered in the panel by
// web/strudex-voices.js; repeated here so headless tools see the same methods.
const WASM_PARAMS = [
  'model', 'timbre', 'color', 'coarse', 'fine', 'fm', 'vib_depth', 'vib_rate',
  'glide', 'level', 'vca_mode', 'attack', 'decay', 'sustain', 'release',
  'env_timbre', 'env_color', 'env_pitch', 'bits', 'rate', 'drive',
]
for (const p of WASM_PARAMS) registerControl('w_' + p)

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    model: ['csaw', 'morph', 'saw+square', 'sine/tri fold', 'buzz', 'sync', 'triple saw', 'saw swarm', 'fm', 'feedback fm', 'vowel', 'wavetable', 'additive', 'pluck', 'noise', 'kick', 'hat', 'snare', 'dust', 'bells', 'toy'],
    vca_mode: ['drone', 'envelope'],
  },
  voice: {
    target: 'braids.br',
    switches: ['model', 'vca_mode'],
  },
  scenes: {
    sawpad: { model: 7, vca_mode: 1, 'braids.br.timbre': 0.35, 'braids.br.color': 0.7, 'braids.br.attack': 0.15, 'braids.br.decay': 1, 'braids.br.sustain': 0.8, 'braids.br.release': 0.8 },
    fmbass: { model: 8, vca_mode: 1, 'braids.br.timbre': 0.4, 'braids.br.color': 0.15, 'braids.br.coarse': -12, 'braids.br.attack': 0.003, 'braids.br.decay': 0.35, 'braids.br.sustain': 0.3, 'braids.br.release': 0.2 },
    bell: { model: 19, vca_mode: 1, 'braids.br.timbre': 0.5, 'braids.br.color': 0.4, 'braids.br.attack': 0.002, 'braids.br.decay': 1.6, 'braids.br.sustain': 0, 'braids.br.release': 1.6, 'braids.br.rev': 0.4 },
    vowel: { model: 10, vca_mode: 1, 'braids.br.timbre': 0.3, 'braids.br.color': 0.25, 'braids.br.attack': 0.04, 'braids.br.decay': 0.6, 'braids.br.sustain': 0.8, 'braids.br.release': 0.4 },
    pluck: { model: 13, vca_mode: 1, 'braids.br.timbre': 0.55, 'braids.br.color': 0.4, 'braids.br.attack': 0.002, 'braids.br.decay': 0.5, 'braids.br.sustain': 0, 'braids.br.release': 0.3 },
    toy: { model: 20, vca_mode: 1, 'braids.br.timbre': 0.35, 'braids.br.color': 0.3, 'braids.br.attack': 0.002, 'braids.br.decay': 0.25, 'braids.br.sustain': 0.2, 'braids.br.release': 0.15 },
  },
}

// -- switches (top-level, min 0, step 1; UI.voice places them inside the voice) --
const model = slider(0, 0, 20, 1)
const vca_mode = slider(1, 0, 1, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  braids: {
    name: 'Braids',
    br: {
      name: 'Braids WASM',
      vol: slider(1.6, 0, 4, 0.01),
      level: slider(0.8, 0, 1.5, 0.01), // WASM output gain
      timbre: slider(0.4, 0, 1, 0.01), // TIMBRE
      color: slider(0.5, 0, 1, 0.01), // COLOR
      coarse: slider(0, -24, 24, 1), // COARSE, semitones
      fine: slider(0, -50, 50, 1), // FINE, cents
      fm: slider(12, 0, 48, 0.1), // FM: pitch CV depth (st per 1.0)
      vib_depth: slider(0, 0, 2, 0.01), // vibrato depth, semitones
      vib_rate: slider(5, 0.1, 20, 0.1), // vibrato rate, Hz
      glide: slider(0, 0, 2, 0.001), // portamento, seconds
      attack: slider(0.005, 0.0005, 4, 0.0005),
      decay: slider(0.4, 0.001, 4, 0.001),
      sustain: slider(0.6, 0, 1, 0.01),
      release: slider(0.25, 0.001, 6, 0.001),
      env_timbre: slider(0, -1, 1, 0.01), // envelope -> timbre
      env_color: slider(0, -1, 1, 0.01), // envelope -> color
      env_pitch: slider(0, -24, 24, 0.01), // envelope -> pitch, semitones
      bits: slider(16, 1, 16, 1), // output bit depth
      rate: slider(1, 1, 64, 1), // sample-rate reduction
      drive: slider(0, 0, 1, 0.01), // output drive
      cut: slider(16000, 50, 16000, 50), // 16000 = filter bypassed
      res: slider(0, 0, 24, 0.1),
      rev: slider(0.2, 0, 1, 0.01),
      dly: slider(0, 0, 1, 0.01),
      dlytime: slider(0.375, 0.05, 1, 0.005),
      dlyfb: slider(0.35, 0, 0.9, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(3, 1, 8, 0.1),
    },
  },
}
const { braids, fx } = instruments
const br = braids.br

// -- form: 32 bars ----------------------------------------------------
const AUTOMATION = [
  { path: 'braids.br.timbre', points: [['B', 0, 0.6], ['B', 8, 0.95], ['B', 16, 0.8], ['C', 0, 0.95]] },
  { path: 'braids.br.color', points: [['B', 0, 0.85], ['B', 16, 0.5], ['C', 0, 0.75], ['C', 8, 0.95]] },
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
const ARPS = [
  m('0 ~ 7 ~ 12 ~ 7 ~'),
  m('0 7 12 15 12 7 3 7 0 7 12 19 15 12 7 3'),
  m('0 ~ ~ 7 ~ ~ 12 ~'),
]
const ROOT = m('<0 8 3 10>')

// per-model level trim: measured WASM peaks at TIMBRE .4 / COLOR .5, normalised
// to ~0.30 so switching model or scene neither jumps in loudness nor clips.
const MODEL_GAIN = [1.94, 0.53, 1.3, 0.54, 0.49, 1.89, 0.51, 0.61, 0.53, 0.55, 0.36, 1.09, 0.61, 0.33, 1.64, 0.35, 0.35, 0.32, 1.64, 0.52, 1.37]
const modelTrim = model.fmap((m) => MODEL_GAIN[Math.min(MODEL_GAIN.length - 1, Math.max(0, Math.round(Number(m) || 0)))])

const braidsLane = (v, autoAt) => {
  const T = br.timbre.mul(autoAt('braids.br.timbre'))
  const C = br.color.mul(autoAt('braids.br.color'))
  return ARPS[v.arp].add(ROOT).add(48)
    .s('braids')
    .w_model(model)
    .w_timbre(T)
    .w_color(C)
    .w_coarse(br.coarse)
    .w_fine(br.fine)
    .w_fm(br.fm)
    .w_vib_depth(br.vib_depth)
    .w_vib_rate(br.vib_rate)
    .w_glide(br.glide)
    .w_level(br.level.mul(modelTrim))
    .w_vca_mode(vca_mode)
    .w_attack(br.attack)
    .w_decay(br.decay)
    .w_sustain(br.sustain)
    .w_release(br.release)
    .w_env_timbre(br.env_timbre)
    .w_env_color(br.env_color)
    .w_env_pitch(br.env_pitch)
    .w_bits(br.bits)
    .w_rate(br.rate)
    .w_drive(br.drive)
    .gain(br.vol.mul(v.vol))
    .lpf(br.cut).lpq(br.res)
    .room(br.rev).roomsize(fx.reverb.size)
    .delay(br.dly).delaytime(br.dlytime).delayfeedback(br.dlyfb)
    .label('braids.br')
}

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- native arrange: one scene per section ----------------------------
const SCENE_DEFAULTS = { vol: 0, arp: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back.
  const autoAt = (path) => autoCurve(path).early(start)
  return braidsLane(v, autoAt).filter(audible)
}

const FORM = [
  { name: 'A', bars: 8, values: { vol: 1, arp: 0 } },
  { name: 'B', bars: 16, values: { vol: 1, arp: 1 } },
  { name: 'C', bars: 8, values: { vol: 1, arp: 2 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
