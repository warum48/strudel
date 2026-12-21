// BRAIDS 01 - imitation of the Mutable Instruments Braids macro oscillator
// 100 BPM - native arrange - one mono voice, 13 models, all knobs as sliders
//
// Braids is a single oscillator whose algorithm ('model') you pick, with two
// macro knobs (TIMBRE, COLOR) that mean something different in every model.
// Here each model is a recipe over stock Strudel/superdough sounds
// (pulse, supersaw, sine + FM matrix, additive partials, noises, ...), so it is
// an imitation of the idea, not of the original DSP.
//
//   MODEL    0 morph      pulse: Timbre = pulse width, Color = PWM depth+rate
//            1 triple saw 3 detuned saws: Timbre = detune, Color = stereo spread
//            2 swarm      7 saws: Timbre = detune, Color = spread
//            3 fm         2 op FM: Timbre = index, Color = ratio (quantised)
//            4 fb fm      saw modulator + 2nd modulator: harsh, Timbre/Color = depths
//            5 bell       inharmonic FM with decaying index
//            6 additive   16 partials: Timbre = brightness, Color = odd/even balance
//            7 vowel      saw through formants: Timbre = a/e/i/o/u, Color = breath noise
//            8 noise      band-passed noise at note pitch: Timbre = Q, Color = offset
//            9 dust       crackle: Timbre = density, Color = Q
//           10 kick       sine + pitch drop: Timbre = decay, Color = punch
//           11 pluck      saw + filter envelope: Timbre = brightness, Color = decay
//           12 lofi       square, bit crush + sample-rate: Timbre = bits, Color = rate
//   TRANS    coarse, +-2 octaves (slider 0..48, 24 = no shift)
//   FINE     +-50 cents (slider 0..100, 50 = centre)
//   FM       vibrato depth in semitones (Braids' FM input)
//   ATK/DEC/SUS/REL  amp envelope; ENV>FILT = filter envelope depth
//   BITS/RATE  output resolution, only touches the voice when turned down
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    model: ['morph', 'tri saw', 'swarm', 'fm', 'fb fm', 'bell', 'additive', 'vowel', 'noise', 'dust', 'kick', 'pluck', 'lofi'],
  },
  switchTargets: {
    model: 'braids.br',
  },
  scenes: {
    sawpad: { model: 1, 'braids.br.timbre': 0.35, 'braids.br.color': 0.7, 'braids.br.atk': 0.15, 'braids.br.dec': 1, 'braids.br.sus': 0.8, 'braids.br.rel': 0.8 },
    fmbass: { model: 3, 'braids.br.timbre': 0.4, 'braids.br.color': 0.15, 'braids.br.trans': 12, 'braids.br.atk': 0.003, 'braids.br.dec': 0.35, 'braids.br.sus': 0.3, 'braids.br.rel': 0.2 },
    bell: { model: 5, 'braids.br.timbre': 0.5, 'braids.br.color': 0.4, 'braids.br.atk': 0.002, 'braids.br.dec': 1.6, 'braids.br.sus': 0, 'braids.br.rel': 1.6, 'braids.br.rev': 0.4 },
    vowel: { model: 7, 'braids.br.timbre': 0.3, 'braids.br.color': 0.25, 'braids.br.atk': 0.04, 'braids.br.dec': 0.6, 'braids.br.sus': 0.8, 'braids.br.rel': 0.4 },
    pluck: { model: 11, 'braids.br.timbre': 0.55, 'braids.br.color': 0.4, 'braids.br.atk': 0.002, 'braids.br.dec': 0.5, 'braids.br.sus': 0, 'braids.br.rel': 0.3 },
    lofi: { model: 12, 'braids.br.timbre': 0.35, 'braids.br.color': 0.3, 'braids.br.atk': 0.002, 'braids.br.dec': 0.25, 'braids.br.sus': 0.2, 'braids.br.rel': 0.15 },
  },
}

// -- switch (top-level, min 0, step 1) --------------------------------
const model = slider(0, 0, 12, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  braids: {
    name: 'Braids',
    br: {
      name: 'Braids',
      level: slider(1, 0, 2, 0.01),
      timbre: slider(0.4, 0, 1, 0.01), // TIMBRE
      color: slider(0.5, 0, 1, 0.01), // COLOR
      trans: slider(24, 0, 48, 1), // COARSE, 24 = 0 st
      fine: slider(50, 0, 100, 1), // FINE, 50 = 0 cents
      fm: slider(0, 0, 2, 0.01), // FM: vibrato depth, semitones
      atk: slider(0.005, 0.001, 2, 0.001),
      dec: slider(0.45, 0.01, 3, 0.01),
      sus: slider(0.55, 0, 1, 0.01),
      rel: slider(0.25, 0.01, 3, 0.01),
      cut: slider(16000, 50, 16000, 50), // 16000 = filter bypassed
      res: slider(0, 0, 24, 0.1),
      tenv: slider(0, 0, 1, 0.01), // ENV > FILTER (and FM index in models 3/4)
      bits: slider(16, 2, 16, 1), // output bit depth, 16 = off
      rate: slider(1, 1, 40, 1), // sample-rate reduction, 1 = off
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
  { path: 'braids.br.timbre', points: [['B', 0, 0.6], ['B', 8, 1.4], ['B', 16, 0.8], ['C', 0, 1]] },
  { path: 'braids.br.color', points: [['B', 0, 1.2], ['B', 16, 0.5], ['C', 0, 0.9], ['C', 8, 1.3]] },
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

// -- Braids engine ----------------------------------------------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12)
const MODELS = 13
const RATIOS = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8]
// per-model level trim (the recipes differ a lot in loudness)
const TRIM = [0.45, 0.35, 0.3, 0.5, 0.4, 0.5, 0.55, 0.5, 1.3, 1.1, 0.9, 0.45, 0.35]

// 16 partial amplitudes: Timbre = spectral slope, Color = odd/even balance
const harmonics = (T, C) => {
  const slope = 0.2 + (1 - T) * 2.3
  const out = []
  for (let k = 1; k <= 16; k++) {
    let a = Math.pow(k, -slope)
    if (k % 2 === 0) a *= 1 - C * 0.97
    out.push(a)
  }
  return out
}

// one note of one model: plain control object (note + the knobs, all numbers)
const voice = (n0, P) => {
  const md = clamp(Math.round(P.model), 0, MODELS - 1)
  const T = clamp(P.timbre, 0, 1)
  const C = clamp(P.color, 0, 1)
  const n = n0 + (P.trans - 24) + (P.fine - 50) / 100
  const f = midiHz(n)
  const fmEnv = P.tenv > 0
  const o = {
    note: n,
    gain: P.level * TRIM[md],
    attack: P.atk,
    decay: P.dec,
    sustain: P.sus,
    release: P.rel,
  }
  if (md === 0) {
    o.s = 'pulse'
    o.pw = 0.5 - T * 0.46
    o.pwrate = 0.5 + C * 6
    o.pwsweep = Math.min(C * 0.4, o.pw - 0.02)
  } else if (md === 1) {
    o.s = 'supersaw'
    o.unison = 3
    o.detune = 0.02 + T * 0.8
    o.spread = C
  } else if (md === 2) {
    o.s = 'supersaw'
    o.unison = 7
    o.detune = 0.05 + T * 1.4
    o.spread = 0.2 + C * 0.8
  } else if (md === 3) {
    o.s = 'sine'
    o.fmi = T * 10
    o.fmh = RATIOS[Math.round(C * (RATIOS.length - 1))]
    if (fmEnv) { o.fmattack = 0.001; o.fmdecay = P.dec; o.fmsustain = 1 - P.tenv }
  } else if (md === 4) {
    o.s = 'sine'
    o.fmi = T * 6
    o.fmh = 1
    o.fmwave = 'sawtooth'
    o.fmi2 = C * 5
    o.fmh2 = 2
    if (fmEnv) { o.fmattack = 0.001; o.fmdecay = P.dec; o.fmsustain = 1 - P.tenv }
  } else if (md === 5) {
    o.s = 'sine'
    o.fmi = 1 + T * 9
    o.fmh = 1.4 + C * 4.6 // inharmonic ratios
    o.fmattack = 0.001
    o.fmdecay = 0.3 + P.dec
    o.fmsustain = 0
  } else if (md === 6) {
    o.s = 'user'
    o.partials = harmonics(T, C)
  } else if (md === 7) {
    o.s = 'sawtooth'
    o.vowel = ['a', 'e', 'i', 'o', 'u'][Math.min(4, Math.floor(T * 5))]
    o.noise = C * 0.4
  } else if (md === 8) {
    o.s = 'white'
    o.bandf = clamp(f * Math.pow(2, (C - 0.5) * 4), 40, 16000)
    o.bandq = 1 + T * 40
  } else if (md === 9) {
    o.s = 'crackle'
    o.density = 0.002 + T * T * 0.6
    o.bandf = clamp(f, 40, 16000)
    o.bandq = 2 + C * 30
  } else if (md === 10) {
    o.s = 'sine'
    o.note = n - 12
    o.penv = 24 + C * 24
    o.pattack = 0.001
    o.pdecay = 0.02 + T * 0.1
    o.decay = 0.12 + T * 0.9
    o.sustain = 0
    o.release = 0.05
  } else if (md === 11) {
    o.s = 'sawtooth'
    o.cutoff = clamp(f * Math.pow(2, 1 + T * 4), 80, 16000)
    o.lpenv = 4 + C * 3
    o.lpattack = 0.001
    o.lpdecay = 0.05 + C * 0.5
    o.lpsustain = 0
    o.resonance = Math.max(P.res, 2)
    o.decay = 0.2 + C * 1.2
    o.sustain = 0
  } else {
    o.s = 'square'
    o.crush = 3 + T * 9
    o.coarse = 1 + C * 24
  }
  // global filter (skipped when wide open and no envelope, saves a node per note)
  if (md !== 11 && (P.cut < 15900 || fmEnv)) {
    o.cutoff = P.cut
    if (P.res > 0) o.resonance = P.res
    if (fmEnv) { o.lpenv = P.tenv * 6; o.lpattack = 0.002; o.lpdecay = P.dec; o.lpsustain = 0 }
  }
  if (P.fm > 0) { o.vib = 5.5; o.vibmod = P.fm }
  if (P.bits < 16) o.crush = Math.min(o.crush ?? 16, P.bits)
  if (P.rate > 1) o.coarse = Math.max(o.coarse ?? 1, P.rate)
  return o
}

// all slider values of one moment, as one object pattern (continuous signal)
const bundleOf = (keys) => {
  let acc = signal(() => ({}))
  for (const k of Object.keys(keys)) acc = acc.fmap((o) => (x) => ({ ...o, [k]: x })).appLeft(keys[k])
  return acc
}

// demo lines (semitones from the chord root) - one mono voice
const ARPS = [
  m('0 ~ 7 ~ 12 ~ 7 ~'),
  m('0 7 12 15 12 7 3 7 0 7 12 19 15 12 7 3'),
  m('0 ~ ~ 7 ~ ~ 12 ~'),
]
const ROOT = m('<0 8 3 10>')

const braidsLane = (v, autoAt) => {
  const bundle = bundleOf({
    model: model,
    timbre: br.timbre.mul(autoAt('braids.br.timbre')),
    color: br.color.mul(autoAt('braids.br.color')),
    trans: br.trans,
    fine: br.fine,
    fm: br.fm,
    level: br.level.mul(v.vol),
    atk: br.atk,
    dec: br.dec,
    sus: br.sus,
    rel: br.rel,
    cut: br.cut,
    res: br.res,
    tenv: br.tenv,
    bits: br.bits,
    rate: br.rate,
  })
  return ARPS[v.arp].add(ROOT).add(48)
    .fmap((n) => (P) => voice(n, P)).appLeft(bundle)
    .room(br.rev).roomsize(fx.reverb.size)
    .delay(br.dly).delaytime(br.dlytime).delayfeedback(br.dlyfb)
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
