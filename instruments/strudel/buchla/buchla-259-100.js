// BUCHLA 259 01 - imitation of the Buchla 259 Complex Waveform Generator
// 100 BPM - native arrange - one mono voice: principal + modulation oscillator,
// timbre wavefolder, optional low pass gate (292 style), all knobs as sliders
//
// Real 259: PRINCIPAL oscillator (sine core) -> TIMBRE section (wavefolder with
// Timbre / Order / Symmetry), MODULATION oscillator (sine or square, audio or LFO
// range) that frequency-modulates (FM) and amplitude-modulates (AM) the principal.
// Here it is a recipe over stock Strudel/superdough, not the original circuit:
//   PRINCIPAL  sine; TRANS (+-2 oct, slider 24 = no shift) and FINE (+-50 cents,
//              slider 50 = centre) tune it.
//   MOD RANGE  track: modulation osc runs at MRATIO x principal (audio-rate FM / AM);
//              lfo: modulation osc runs at MRATE Hz (vibrato / tremolo).
//   MOD WAVE   sine or square modulation oscillator.
//   FM INDEX   modulation depth on the principal frequency.
//   AM         amplitude modulation depth (tremolo; at audio rate in track range).
//   MOD MIX    modulation oscillator also heard on its own (track range only).
//   TIMBRE     wavefolder amount.   SHAPER  sine fold / hard fold / chebyshev.
//   SYMMETRY   0 = pure sine into the folder, up = adds a 2nd harmonic (even
//              harmonics after folding).
//   ORDER      harmonic ceiling after the folder: low pass that follows pitch,
//              2x .. 64x the fundamental.
//   LPG        low pass gate: filter + level fall together (cutoff envelope).
// Ring modulation is not implemented in this engine version, so AM uses tremolo.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    mrange: ['track', 'lfo'],
    mwave: ['sine', 'square'],
    shaper: ['sine fold', 'hard fold', 'chebyshev'],
  },
  switchTargets: {
    mrange: 'buchla.p259',
    mwave: 'buchla.p259',
    shaper: 'buchla.p259',
  },
  scenes: {
    fmbell: { mrange: 0, mwave: 0, 'buchla.p259.mratio': 3.5, 'buchla.p259.fmidx': 3, 'buchla.p259.timbre': 0.15, 'buchla.p259.atk': 0.002, 'buchla.p259.dec': 1.4, 'buchla.p259.sus': 0, 'buchla.p259.rel': 1.2, 'buchla.p259.lpg': 0.3 },
    foldlead: { mrange: 0, mwave: 0, 'buchla.p259.mratio': 1, 'buchla.p259.fmidx': 0.4, 'buchla.p259.timbre': 0.6, 'buchla.p259.sym': 0.3, 'buchla.p259.order': 0.6, 'buchla.p259.atk': 0.01, 'buchla.p259.dec': 0.5, 'buchla.p259.sus': 0.7, 'buchla.p259.rel': 0.3 },
    wobble: { mrange: 1, mwave: 0, 'buchla.p259.mrate': 5, 'buchla.p259.fmidx': 3, 'buchla.p259.am': 0.4, 'buchla.p259.timbre': 0.35, 'buchla.p259.atk': 0.05, 'buchla.p259.dec': 0.8, 'buchla.p259.sus': 0.8, 'buchla.p259.rel': 0.5 },
    metal: { mrange: 0, mwave: 1, 'buchla.p259.mratio': 1.41, 'buchla.p259.fmidx': 6, 'buchla.p259.timbre': 0.5, 'buchla.p259.order': 0.8, 'buchla.p259.atk': 0.002, 'buchla.p259.dec': 0.6, 'buchla.p259.sus': 0.1, 'buchla.p259.rel': 0.4 },
    lpgpluck: { mrange: 0, mwave: 0, 'buchla.p259.mratio': 2, 'buchla.p259.fmidx': 1.2, 'buchla.p259.timbre': 0.4, 'buchla.p259.lpg': 0.8, 'buchla.p259.atk': 0.002, 'buchla.p259.dec': 0.3, 'buchla.p259.sus': 0, 'buchla.p259.rel': 0.25 },
    drone: { mrange: 1, mwave: 0, 'buchla.p259.mrate': 0.2, 'buchla.p259.fmidx': 2, 'buchla.p259.am': 0.2, 'buchla.p259.timbre': 0.55, 'buchla.p259.sym': 0.5, 'buchla.p259.atk': 0.8, 'buchla.p259.dec': 2, 'buchla.p259.sus': 1, 'buchla.p259.rel': 2, 'buchla.p259.rev': 0.5 },
  },
}

// -- switches (top-level, min 0, step 1) -------------------------------
const mrange = slider(0, 0, 1, 1)
const mwave = slider(0, 0, 1, 1)
const shaper = slider(0, 0, 2, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  buchla: {
    name: 'Buchla 259',
    p259: {
      name: '259',
      level: slider(1, 0, 2, 0.01),
      trans: slider(24, 0, 48, 1), // PRINCIPAL coarse, 24 = 0 st
      fine: slider(50, 0, 100, 1), // PRINCIPAL fine, 50 = 0 cents
      mratio: slider(1.5, 0.1, 16, 0.01), // MOD freq as ratio of principal (track range)
      mrate: slider(4, 0.05, 40, 0.05), // MOD freq in Hz (lfo range)
      fmidx: slider(1, 0, 12, 0.01), // FM index
      am: slider(0, 0, 1, 0.01), // AM depth
      mmix: slider(0, 0, 1, 0.01), // modulation oscillator output level
      timbre: slider(0.3, 0, 1, 0.01), // TIMBRE: fold amount
      order: slider(0.7, 0, 1, 0.01), // ORDER: harmonic ceiling
      sym: slider(0, 0, 1, 0.01), // SYMMETRY
      lpg: slider(0, 0, 1, 0.01), // low pass gate depth
      atk: slider(0.005, 0.001, 2, 0.001),
      dec: slider(0.6, 0.01, 3, 0.01),
      sus: slider(0.5, 0, 1, 0.01),
      rel: slider(0.3, 0.01, 3, 0.01),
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
  { path: 'buchla.p259.timbre', points: [['B', 0, 0.5], ['B', 12, 1.8], ['C', 0, 1], ['C', 8, 0.6]] },
  { path: 'buchla.p259.fmidx', points: [['B', 0, 0.6], ['B', 16, 1.6], ['C', 0, 1]] },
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

// -- 259 engine --------------------------------------------------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12)
const SHAPERS = ['sinefold', 'fold', 'chebyshev']
const WAVES = ['sine', 'square']

// principal oscillator note: one plain control object
const principal = (n0, P) => {
  const T = clamp(P.timbre, 0, 1)
  const n = n0 + (P.trans - 24) + (P.fine - 50) / 100
  const f = midiHz(n)
  const lfo = P.mrange >= 0.5
  const wave = WAVES[Math.round(clamp(P.mwave, 0, 1))]
  const o = {
    note: n,
    gain: P.level * 0.55,
    attack: P.atk,
    decay: P.dec,
    sustain: P.sus,
    release: P.rel,
  }
  // principal core: sine, plus a 2nd harmonic for symmetry
  if (P.sym > 0.01) { o.s = 'user'; o.partials = [1, P.sym * 0.8] } else { o.s = 'sine' }
  // modulation oscillator -> principal
  if (lfo) {
    if (P.fmidx > 0.01) { o.vib = P.mrate; o.vibmod = P.fmidx * 0.4 }
    if (P.am > 0.01) { o.tremolo = P.mrate; o.tremolodepth = P.am; o.tremoloshape = wave }
  } else {
    if (P.fmidx > 0.01) { o.fmi = P.fmidx; o.fmh = P.mratio; o.fmwave = wave }
    if (P.am > 0.01) { o.tremolo = clamp(f * P.mratio, 0.1, 5000); o.tremolodepth = P.am; o.tremoloshape = wave }
  }
  // timbre section: wavefolder, then harmonic ceiling (order)
  if (T > 0.01) {
    const kind = SHAPERS[Math.round(clamp(P.shaper, 0, 2))]
    o.distort = kind === 'chebyshev' ? T * 6 : T * 18
    o.distorttype = kind
    o.distortvol = kind === 'chebyshev' ? 0.45 : 0.6
  }
  const ceil = clamp(f * Math.pow(2, 1 + clamp(P.order, 0, 1) * 5), 80, 16000)
  o.cutoff = ceil
  // low pass gate: cutoff falls with the level
  if (P.lpg > 0.01) {
    o.lpenv = P.lpg * 6
    o.lpattack = 0.002
    o.lpdecay = P.dec
    o.lpsustain = P.sus * 0.5
  }
  return o
}

// modulation oscillator heard by itself (track range only)
const modVoice = (n0, P) => {
  const n = n0 + (P.trans - 24) + (P.fine - 50) / 100 + 12 * Math.log2(Math.max(0.1, P.mratio))
  const wave = WAVES[Math.round(clamp(P.mwave, 0, 1))]
  const on = P.mrange < 0.5 && P.mmix > 0.01
  return {
    note: n,
    s: wave,
    gain: on ? P.level * P.mmix * (wave === 'square' ? 0.2 : 0.45) : 0,
    attack: P.atk,
    decay: P.dec,
    sustain: P.sus,
    release: P.rel,
  }
}

// all slider values of one moment, as one object pattern (continuous signal)
const bundleOf = (keys) => {
  let acc = signal(() => ({}))
  for (const k of Object.keys(keys)) acc = acc.fmap((o) => (x) => ({ ...o, [k]: x })).appLeft(keys[k])
  return acc
}

// demo lines (semitones from the chord root) - one mono voice
const LINES = [
  m('0 ~ 7 ~ 12 ~ 7 ~'),
  m('0 7 3 12 10 7 15 12'),
  m('0 ~ ~ 5 ~ 7 ~ ~'),
]
const ROOT = m('<0 5 3 7>')

const buchlaLane = (v, autoAt) => {
  const bundle = bundleOf({
    mrange: mrange,
    mwave: mwave,
    shaper: shaper,
    level: p259.level.mul(v.vol),
    trans: p259.trans,
    fine: p259.fine,
    mratio: p259.mratio,
    mrate: p259.mrate,
    fmidx: p259.fmidx.mul(autoAt('buchla.p259.fmidx')),
    am: p259.am,
    mmix: p259.mmix,
    timbre: p259.timbre.mul(autoAt('buchla.p259.timbre')),
    order: p259.order,
    sym: p259.sym,
    lpg: p259.lpg,
    atk: p259.atk,
    dec: p259.dec,
    sus: p259.sus,
    rel: p259.rel,
  })
  const notes = LINES[v.line].add(ROOT).add(45)
  return stack(
    notes.fmap((n) => (P) => principal(n, P)).appLeft(bundle),
    notes.fmap((n) => (P) => modVoice(n, P)).appLeft(bundle),
  )
    .room(p259.rev).roomsize(fx.reverb.size)
    .delay(p259.dly).delaytime(p259.dlytime).delayfeedback(p259.dlyfb)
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
