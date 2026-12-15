// BRAIDS 02 - Mutable Instruments Braids macro oscillator (Kabel worklet)
// 100 BPM - native arrange - one mono voice, 13 models, all knobs as sliders
//
// Braids is a single oscillator whose algorithm ('model') you pick, with two
// macro knobs (TIMBRE, COLOR) that mean something different in every model.
// v2 moves the whole voice into one embedded Kabel `.worklet()` (the same path
// as BIA / Acid / Plaits engines): the model switch and every knob live inside
// the instrument, and the model is real DSP instead of a stack of stock sounds.
//
//   MODEL    0 morph      pulse: Timbre = pulse width, Color = PWM depth+rate
//            1 triple saw 3 detuned saws: Timbre = detune, Color = spread
//            2 swarm      7 saws: Timbre = detune, Color = spread
//            3 fm         2 op FM: Timbre = index, Color = ratio (quantised)
//            4 fb fm      saw modulator + 2nd modulator: harsh, Timbre/Color = depths
//            5 bell       inharmonic FM with decaying index
//            6 additive   16 partials: Timbre = brightness, Color = odd/even balance
//            7 vowel      saw through 3 formants: Timbre = a/e/i/o/u, Color = breath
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
  voice: {
    target: 'braids.br',
    switches: ['model'],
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

// -- switch (top-level, min 0, step 1; UI.voice places it inside the voice) --
const model = slider(0, 0, 12, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  braids: {
    name: 'Braids',
    br: {
      name: 'Braids v2',
      vol: slider(1, 0, 2, 0.01),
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
      cutLive: slider(18000, 50, 18000, 50), // live cutoff (panel worklet filter)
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

// -- Braids engine (Kabel worklet) ------------------------------------
// pat[0] model, pat[1] timbre, pat[2] color, pat[3] trans, pat[4] fine,
// pat[5] fm, pat[6] atk, pat[7] dec, pat[8] sus, pat[9] rel, pat[10] cut,
// pat[11] res, pat[12] tenv, pat[13] bits, pat[14] rate.
const BRAIDS_SRC = [
  'const md = Math.round(pat[0])',
  'const T = pat[1]',
  'const C = pat[2]',
  'const f0 = sFreq * Math.pow(2, (pat[3] - 24 + (pat[4] - 50) / 100) / 12)',
  'const f = pat[5] > 0 ? pow(2, sine(5.5).mul(pat[5] / 12)).mul(f0) : sine(0).mul(0).add(f0)',
  'const gate = sGate',
  'let osc',
  'if (md === 0) {',
  '  osc = pulse(f, sine(0.5 + C * 6).mul(C * 0.2).add(0.5 - T * 0.46).clamp(0.04, 0.96)).mul(0.8)',
  '} else if (md === 1) {',
  '  const dt = Math.pow(2, (2 + T * 55) / 1200)',
  '  osc = saw(f.mul(dt)).add(saw(f)).add(saw(f.mul(1 / dt))).mul(0.4 + C * 0.2).mul(0.42)',
  '} else if (md === 2) {',
  '  const sp = (2 + T * 42) * (0.5 + C * 0.5) / 1200',
  '  let first = true',
  '  for (const o of [-3, -2, -1, 0, 1, 2, 3]) {',
  '    const s = saw(f.mul(Math.pow(2, o * sp)))',
  '    if (first) { osc = s; first = false } else osc = osc.add(s)',
  '  }',
  '  osc = osc.mul(0.22)',
  '} else if (md === 3) {',
  '  const ratio = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8][Math.min(9, Math.round(C * 9))]',
  '  const idx = pat[12] > 0 ? gate.adsr(0.001, pat[7], 1 - pat[12], pat[9]).mul(T * 8) : T * 8',
  '  osc = sine(f, 0, sine(f.mul(ratio)).mul(idx)).mul(0.78)',
  '} else if (md === 4) {',
  '  const idx1 = pat[12] > 0 ? gate.adsr(0.001, pat[7], 1 - pat[12], pat[9]).mul(T * 5) : T * 5',
  '  const m1 = saw(f).mul(idx1)',
  '  const m2 = sine(f.mul(2)).mul(C * 3.5)',
  '  osc = sine(f, 0, m1.add(m2)).mul(0.55)',
  '} else if (md === 5) {',
  '  const fme = gate.adsr(0.001, 0.3 + pat[7], 0, 0.1)',
  '  osc = sine(f, 0, sine(f.mul(1.4 + C * 4.6)).mul(1 + T * 9).mul(fme)).mul(0.78)',
  '} else if (md === 6) {',
  '  const slope = 0.2 + (1 - T) * 2.3',
  '  let acc = sine(f)',
  '  for (let k = 2; k <= 16; k++) {',
  '    const a = Math.pow(k, -slope) * (k % 2 === 0 ? 1 - C * 0.97 : 1)',
  '    acc = acc.add(sine(f.mul(k)).mul(a))',
  '  }',
  '  osc = acc.mul(0.55)',
  '} else if (md === 7) {',
  '  const vi = Math.min(4, Math.max(0, Math.floor(T * 5)))',
  '  const fmts = [[800, 1150, 2900], [400, 1600, 2700], [350, 1700, 2700], [450, 800, 2830], [325, 700, 2530]][vi]',
  '  const src = saw(f)',
  '  osc = src.qf(2, fmts[0], 6).add(src.qf(2, fmts[1], 8)).add(src.qf(2, fmts[2], 10)).mul(0.5)',
  '  if (C > 0) osc = osc.add(noise().qf(2, 1200, 1.5).mul(C * 0.3))',
  '} else if (md === 8) {',
  '  const bf = f.mul(Math.pow(2, (C - 0.5) * 4)).clamp(40, 16000)',
  '  osc = noise().qf(2, bf, 1 + T * 40).mul(0.9)',
  '} else if (md === 9) {',
  '  osc = dust(15 + T * T * 3000).qf(2, f, 2 + C * 30).mul(2.4)',
  '} else if (md === 10) {',
  '  const pe = gate.adsr(0.001, 0.02 + T * 0.1, 0, 0.05)',
  '  osc = sine(f.mul(0.5).mul(pow(2, pe.mul(24 + C * 24).div(12)))).mul(0.95)',
  '} else if (md === 11) {',
  '  const base = Math.min(pat[10], f0 * Math.pow(2, 1 + T * 4))',
  '  const fe = gate.adsr(0.001, 0.05 + C * 0.5, 0, 0.05)',
  '  const fc = pow(2, fe.mul(4 + C * 3)).mul(base).clamp(40, 18000)',
  '  osc = saw(f).qf(0, fc, Math.max(pat[11], 2)).mul(0.5)',
  '} else {',
  '  const lv = Math.pow(2, 3 + T * 9 - 1)',
  '  let lo = pulse(f, 0.5).mul(lv).round().div(lv)',
  '  if (C > 0) lo = lo.hold(impulse(48000 / (1 + C * 24)))',
  '  osc = lo.mul(0.55)',
  '}',
  'const decA = md === 10 ? 0.12 + T * 0.9 : md === 11 ? 0.2 + C * 1.2 : pat[7]',
  'const susA = (md === 10 || md === 11) ? 0 : pat[8]',
  'const relA = md === 10 ? 0.05 : pat[9]',
  'const amp = gate.adsr(pat[6], decA, susA, relA)',
  'let y = osc',
  'if (md !== 11 && (pat[10] < 15900 || pat[12] > 0)) {',
  '  let fc = pat[10]',
  '  if (pat[12] > 0) {',
  '    const fe = gate.adsr(0.002, pat[7], 0, 0.05)',
  '    fc = pow(2, fe.mul(pat[12] * 5)).mul(pat[10]).clamp(40, 18000)',
  '  }',
  '  y = y.qf(0, fc, Math.max(0.5, pat[11]))',
  '}',
  'y = y.mul(amp)',
  'if (pat[13] < 16) {',
  '  const lvO = Math.pow(2, Math.max(1, pat[13]) - 1)',
  '  y = y.mul(lvO).round().div(lvO)',
  '}',
  'if (pat[14] > 1) {',
  '  y = y.hold(impulse(48000 / pat[14]))',
  '}',
  'const TRIM = [0.32, 1.15, 0.77, 0.46, 0.61, 0.46, 0.62, 0.9, 1.6, 5.5, 0.62, 1.1, 0.46]',
  'y = y.mul(TRIM[md]).mul(cc(\'live:braids.br\').mul(0).add(1))',
  'y.out()',
].join('\n')

// demo lines (semitones from the chord root) - one mono voice
const ARPS = [
  m('0 ~ 7 ~ 12 ~ 7 ~'),
  m('0 7 12 15 12 7 3 7 0 7 12 19 15 12 7 3'),
  m('0 ~ ~ 7 ~ ~ 12 ~'),
]
const ROOT = m('<0 8 3 10>')

const braidsLane = (v, autoAt) => {
  const T = br.timbre.mul(autoAt('braids.br.timbre'))
  const C = br.color.mul(autoAt('braids.br.color'))
  return ARPS[v.arp].add(ROOT).add(48)
    .worklet(
      BRAIDS_SRC,
      model, T, C, br.trans, br.fine, br.fm,
      br.atk, br.dec, br.sus, br.rel,
      br.cut, br.res, br.tenv, br.bits, br.rate,
    )
    .gain(br.vol.mul(v.vol))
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
