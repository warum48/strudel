// MONSOON 01 - Monsoon (Clouds variation) + CS-80 live granular engine (Kabel worklet)
// 100 BPM - native arrange - two instruments: CS-80 source -> Monsoon granular stage
//
// Monsoon is the 12hp Clouds variation with separate CV inputs + controls for
// the 4 "blend" functions (Dry/Wet, Spread, Feedback, Reverb); its firmware
// also runs Clouds Parasites, which adds OLIVERB (shimmering spectral reverb)
// and RESONESTOR (modal resonator) modes. Here:
//   - the 4 blend functions are independent sliders + CV-style automation
//     curves (monsoon.ms.drywet / spread / feedback / reverb);
//   - modes grain / stretch / loop + oliverb (dense pitched shimmer cloud
//     approximation) + resonestor (chord-table resonator bank) + beat (tempo
//     synced slice stutter);
//   - pitch, quality, freeze (loop first freezeAt window approximation);
//   - CS-80 engine as the live source, embedded before the grain stage.
// No spectral mode (too heavy in Kabel) and no beat-repeat firmware yet.
//
// Scope: in stock Strudel a worklet effect processes the voice it is chained
// on (per event), not other lanes or the whole mix. Long sustained notes
// (2 cycles = 4.8 s) give the delay history something to read.
//
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    preset: ['brass', 'pad', 'strings'],
    mode: ['grain', 'stretch', 'loop', 'oliverb', 'resonestor', 'beat'],
    quality: ['16 st', '16 mono', '8 st', '8 mono'],
    freeze: ['live', 'freeze'],
  },
  switchTargets: {
    mode: 'monsoon.ms',
    quality: 'monsoon.ms',
    freeze: 'monsoon.ms',
  },
  voice: {
    target: 'cs80.v',
    switches: ['preset'],
  },
  scenes: {
    cloud: { preset: 1, mode: 0, quality: 0, freeze: 0, 'monsoon.ms.pos': 0.3, 'monsoon.ms.size': 0.45, 'monsoon.ms.dens': 0.62, 'monsoon.ms.tex': 0.35, 'monsoon.ms.spread': 0.6, 'monsoon.ms.drywet': 0.72, 'monsoon.ms.feedback': 0.2 },
    chamber: { preset: 2, mode: 1, quality: 0, freeze: 0, 'monsoon.ms.pos': 0.55, 'monsoon.ms.size': 0.6, 'monsoon.ms.dens': 0.74, 'monsoon.ms.tex': 0.65, 'monsoon.ms.spread': 0.7, 'monsoon.ms.drywet': 0.88, 'monsoon.ms.feedback': 0.45 },
    wash: { preset: 0, mode: 2, quality: 0, freeze: 0, 'monsoon.ms.pos': 0.22, 'monsoon.ms.size': 0.78, 'monsoon.ms.dens': 0.82, 'monsoon.ms.tex': 0.85, 'monsoon.ms.spread': 0.8, 'monsoon.ms.drywet': 0.82, 'monsoon.ms.feedback': 0.35 },
    shimmer: { preset: 1, mode: 3, quality: 0, freeze: 0, 'monsoon.ms.pos': 0.35, 'monsoon.ms.size': 0.6, 'monsoon.ms.dens': 0.6, 'monsoon.ms.tex': 0.5, 'monsoon.ms.spread': 0.75, 'monsoon.ms.drywet': 0.85, 'monsoon.ms.feedback': 0.55, 'monsoon.ms.pitch': 31 },
    resonator: { preset: 2, mode: 4, quality: 0, freeze: 0, 'monsoon.ms.pos': 0.5, 'monsoon.ms.size': 0.55, 'monsoon.ms.tex': 0.6, 'monsoon.ms.drywet': 0.9, 'monsoon.ms.pitch': 24 },
    beat: { preset: 0, mode: 5, quality: 0, freeze: 0, 'monsoon.ms.pos': 0.2, 'monsoon.ms.size': 0.35, 'monsoon.ms.dens': 0.33, 'monsoon.ms.spread': 0.6, 'monsoon.ms.drywet': 0.8, 'monsoon.ms.feedback': 0.35 },
    frozen: { preset: 1, mode: 0, quality: 2, freeze: 1, 'monsoon.ms.pos': 0.4, 'monsoon.ms.size': 0.4, 'monsoon.ms.freezeAt': 0.45, 'monsoon.ms.dens': 0.7, 'monsoon.ms.tex': 0.5, 'monsoon.ms.spread': 0.6, 'monsoon.ms.drywet': 0.9, 'monsoon.ms.feedback': 0.3 },
  },
}

const preset = slider(1, 0, 2, 1)
const mode = slider(0, 0, 5, 1)
const quality = slider(0, 0, 3, 1)
const freeze = slider(0, 0, 1, 1)

// -- mixer ----------------------------------------------------------
const instruments = {
  cs80: {
    name: 'CS-80',
    v: {
      name: 'CS-80 source',
      vol: slider(0.5, 0, 2, 0.01),
      root: slider(0, -24, 24, 1),
      detune: slider(8, 0, 30, 0.1),
      pw: slider(0.42, 0.15, 0.85, 0.01),
      sub: slider(0.35, 0, 1, 0.01),
      hpf: slider(70, 20, 1200, 5),
      cut: slider(1800, 50, 9000, 50),
      res: slider(4, 0, 18, 0.1),
      fenv: slider(0.45, 0, 1, 0.01),
      fAtt: slider(0.01, 0.001, 1.5, 0.001),
      fDec: slider(0.8, 0.02, 4, 0.01),
      aAtt: slider(0.05, 0.001, 3, 0.001),
      aRel: slider(0.9, 0.02, 6, 0.01),
      ring: slider(0, 0, 1, 0.01),
      pwmRate: slider(0.35, 0.02, 8, 0.01),
      pwmDepth: slider(0.12, 0, 0.35, 0.005),
      vibRate: slider(3.6, 0.1, 8, 0.01),
      vibDepth: slider(0, 0, 0.4, 0.005),
      scoop: slider(0.012, 0, 0.06, 0.001),
      scoopAtt: slider(0.12, 0.02, 0.6, 0.005),
      chorus: slider(0.25, 0, 1, 0.01),
    },
  },
  monsoon: {
    name: 'Monsoon',
    ms: {
      name: 'Monsoon',
      vol: slider(0.42, 0, 2, 0.01),
      pos: slider(0.35, 0, 1, 0.01), // POSITION
      size: slider(0.45, 0, 1, 0.01), // SIZE
      pitch: slider(24, 0, 48, 0.1), // PITCH, 24 = 0 st
      dens: slider(0.62, 0, 1, 0.01), // DENSITY
      tex: slider(0.4, 0, 1, 0.01), // TEXTURE
      drywet: slider(0.72, 0, 1, 0.01), // BLEND 1: dry/wet
      spread: slider(0.6, 0, 1, 0.01), // BLEND 2: stereo spread
      feedback: slider(0.25, 0, 1, 0.01), // BLEND 3: feedback
      reverb: slider(0.35, 0, 1, 0.01), // BLEND 4: reverb
      freezeAt: slider(0.3, 0, 1, 0.01), // frozen loop window
      fbtime: slider(0.375, 0.05, 1.5, 0.005), // feedback delay time, seconds
      cut: slider(12000, 50, 16000, 100), // tone LPF on the output
      cutLive: slider(18000, 50, 18000, 50), // live cutoff (panel worklet filter)
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(3.2, 1, 8, 0.1),
    },
  },
}
const { cs80, monsoon, fx } = instruments
const cs = cs80.v
const ms = monsoon.ms

// -- form: 16 bars ---------------------------------------------------
const AUTOMATION = [
  { path: 'monsoon.ms.pos', points: [['B', 0, 0.5], ['B', 6, 0.8], ['C', 0, 0.35]] },
  { path: 'monsoon.ms.size', points: [['B', 0, 0.6], ['B', 6, 0.45], ['C', 0, 0.7]] },
  { path: 'monsoon.ms.drywet', points: [['B', 0, 0.6], ['B', 8, 0.9], ['C', 0, 0.75]] },
  { path: 'monsoon.ms.spread', points: [['B', 0, 0.35], ['B', 8, 0.85], ['C', 0, 0.6]] },
  { path: 'monsoon.ms.feedback', points: [['B', 0, 0.15], ['B', 8, 0.5], ['C', 0, 0.3]] },
  { path: 'monsoon.ms.reverb', points: [['B', 0, 0.25], ['B', 8, 0.55], ['C', 0, 0.35]] },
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

// -- CS-80 source + Clouds grain stage (one Kabel worklet) -------------
// pat[0..19] are the CS-80 voice: 0 detune, 1 pw, 2 sub, 3 preset, 4 hpf,
// 5 cut, 6 res, 7 fenv, 8 fAtt, 9 fDec, 10 aAtt, 11 aRel, 12 ring,
// 13 pwmRate, 14 pwmDepth, 15 vibRate, 16 vibDepth, 17 scoop, 18 scoopAtt,
// 19 chorus. pat[20..26] are Clouds: 20 pos, 21 size, 22 dens, 23 tex,
// 24 blend, 25 fb, 26 fbtime.
const CLOUDS_SRC = [
  // CS-80 voice (same DSP as instruments/strudel/cs80/cs80-engine.js)
  'const inp = ((sine(pat[15]).mul(pat[16])).add(sGate.adsr(pat[18], 0.01, 1, 0.01).sub(1).mul(pat[17])).add(1)).mul(sFreq).apply(fq => (',
  '  saw(fq.mul(Math.pow(2, pat[0]/1200))).mul(0.45)',
  '    .add(saw(fq.mul(Math.pow(2, -pat[0]/1200))).mul(0.45))',
  '    .add(saw(fq).mul(0.35))',
  '    .add(pulse(fq.mul(2), sine(pat[13]).mul(pat[14]).add(pat[1])).mul(pat[3] === 2 ? 0.32 : 0.5))',
  '    .add(saw(fq.mul(0.5)).mul(pat[2] * (pat[3] === 1 ? 0.7 : 0.45)))',
  '    .add(saw(fq.mul(Math.pow(2, pat[0]/1200))).mul(saw(fq.mul(Math.pow(2, -pat[0]/1200)))).mul(pat[12] * 0.2))',
  '    .qf(1, pat[4], 0.7)',
  '    .qf(0, sGate.adsr(pat[8], pat[9], 0, pat[9]).mul(pat[7] * (pat[3] === 0 ? 1.15 : pat[3] === 1 ? 0.9 : 0.7)).mul(6500).add(pat[5]), pat[6])',
  '    .mul(sGate.adsr(pat[10] * (pat[3] === 1 ? 2.5 : pat[3] === 2 ? 2 : 1), 0.3, 0.85, pat[11]))',
  '    .apply(x => x.add(x.delay(sine(0.33).mul(0.0015).add(0.007)).mul(pat[19] * 0.5)))',
  '))',
  // Monsoon grain stage on the CS-80 voice
  // pat[20] pos, 21 size, 22 dens, 23 tex, 24 drywet, 25 spread,
  // 26 feedback, 27 fbtime, 28 pitch, 29 mode, 30 quality, 31 freeze, 32 freezeAt, 33 beatHz.
  'const pos = pat[20]',
  'const size = 0.015 + pat[21] * pat[21] * 0.8',
  'const dens = 0.7 + pat[22] * pat[22] * 26',
  'const tex = pat[23]',
  'const drywet = pat[24]',
  'const spread = pat[25]',
  'const fb = pat[26]',
  'const fbt = pat[27]',
  'const prate = Math.pow(2, (pat[28] - 24) / 12)',
  'const mode = pat[29]',
  'const quality = pat[30]',
  'const fz = pat[31]',
  'const fzWin = 0.25 + pat[32] * 1.75',
  'const beatHz = pat[33]',
  'const tNow = time()',
  'const base = 0.03 + pos * 2.2',
  'const jitAmt = 0.01 + tex * 1.1',
  'let wet',
  'if (mode === 4) {',
  '  const chordIdx = Math.min(2, Math.floor(pat[21] * 3))',
  '  const chords = [[0, 7, 12, 19], [0, 12, 19, 24], [0, 12, 24, 36]]',
  '  const chord = chords[chordIdx]',
  '  const tune = sFreq * Math.pow(2, (pat[28] - 24) / 12)',
  '  const qBase = 4 + pat[22] * 30 + pat[23] * 12 + fb * 10',
  '  let res = sine(0).mul(0)',
  '  for (let i = 0; i < chord.length; i++) {',
  '    const fq = Math.min(18000, tune * Math.pow(2, chord[i] / 12))',
  '    res = res.add(inp.qf(2, fq, Math.max(0.5, qBase * (1 - i * 0.08))))',
  '  }',
  '  wet = res.mul(0.014)',
  '} else if (mode === 2) {',
  '  const trig = impulse(1 / Math.max(0.05, size))',
  '  const env = trig.adsr(0.001, 0.001, 0, size)',
  '  const held = tNow.hold(trig)',
  '  const el = tNow.sub(held)',
  '  const bdt = fz === 1 ? tNow.div(fzWin).floor().mul(fzWin) : sine(0).mul(0).add(base)',
  '  const dt = bdt.add(el.mul(1 - prate)).clamp(0.01, 8)',
  '  let g = inp.delay(dt).mul(env)',
  '  if (spread > 0) g = g.pan(noise().mul(spread).hold(trig))',
  '  wet = g',
  '} else if (mode === 5) {',
  '  const div = 1 + Math.round(pat[22] * 3)',
  '  const hz = beatHz * div',
  '  const per = 1 / hz',
  '  const trig = impulse(hz)',
  '  const env = trig.adsr(0.001, 0.001, 0, per)',
  '  const held = tNow.hold(trig)',
  '  const el = tNow.sub(held)',
  '  const bdt = fz === 1 ? tNow.div(fzWin).floor().mul(fzWin) : sine(0).mul(0).add(per)',
  '  const dt = bdt.add(el.mul(1 - prate)).clamp(0.01, 8)',
  '  let g = inp.delay(dt).mul(env)',
  '  if (spread > 0) g = g.pan(noise().mul(spread).hold(trig))',
  '  wet = g',
  '} else {',
  '  const nG = 4',
  '  const regular = mode === 1 || mode === 3',
  '  const gRate = regular ? ((mode === 3 ? 1 : 0.5) + pat[22] * 0.5) / Math.max(0.06, size) : 0',
  '  for (let i = 0; i < nG; i++) {',
  '    const trig = regular ? impulse(gRate, i / nG) : dust(dens / nG)',
  '    const env = trig.adsr(0.001, 0.001, 0, size)',
  '    const held = tNow.hold(trig)',
  '    const el = tNow.sub(held)',
  '    const jAmt = regular ? jitAmt * 0.15 : jitAmt',
  '    const jit = noise().mul(jAmt).hold(trig)',
  '    const bdt = fz === 1 ? tNow.div(fzWin).floor().mul(fzWin).add(jit.mul(0.5)) : jit.add(base)',
  '    const gr = (mode === 3 && i % 2 === 1) ? prate * 2 : prate',
  '    const dt = bdt.add(el.mul(1 - gr)).clamp(0.01, 8)',
  '    let g = inp.delay(dt).mul(env)',
  '    if (spread > 0) g = g.pan(noise().mul(spread).hold(trig))',
  '    if (i === 0) wet = g; else wet = wet.add(g)',
  '  }',
  '}',
  'if (fb > 0) wet = wet.add(x => x.delay(fbt).mul(fb * 0.8))',
  'const dry = inp.mul(1 - drywet)',
  'let y = wet.mul(drywet).mul(1.4).add(dry)',
  'if (quality >= 2) y = y.mul(128).round().div(128)',
  'if (quality === 1 || quality === 3) y = y.mix(1)',
  'y = y.mul(cc(\'live:monsoon.ms\').mul(0).add(1))',
  'y.out()',
].join('\n')

// Long notes (2 cycles each = 4.8 s) so the delay history fills up.
const INPUT = m('d2 a2 f2 c3')

const monsoonLane = (v, autoAt) => {
  const POS = ms.pos.mul(autoAt('monsoon.ms.pos')).fmap((x) => Math.min(1, Math.max(0, x)))
  const SIZE = ms.size.mul(autoAt('monsoon.ms.size')).fmap((x) => Math.min(1, Math.max(0, x)))
  const DRYWET = ms.drywet.mul(autoAt('monsoon.ms.drywet')).fmap((x) => Math.min(1, Math.max(0, x)))
  const SPREAD = ms.spread.mul(autoAt('monsoon.ms.spread')).fmap((x) => Math.min(1, Math.max(0, x)))
  const FEED = ms.feedback.mul(autoAt('monsoon.ms.feedback')).fmap((x) => Math.min(1, Math.max(0, x)))
  const REV = ms.reverb.mul(autoAt('monsoon.ms.reverb')).fmap((x) => Math.min(1, Math.max(0, x)))
  return note(INPUT.add(cs.root)).slow(8)
    .worklet(
      CLOUDS_SRC,
      cs.detune, cs.pw, cs.sub, preset,
      cs.hpf, cs.cut, cs.res,
      cs.fenv, cs.fAtt, cs.fDec,
      cs.aAtt, cs.aRel, cs.ring,
      cs.pwmRate, cs.pwmDepth, cs.vibRate, cs.vibDepth,
      cs.scoop, cs.scoopAtt, cs.chorus,
      POS, SIZE, ms.dens, ms.tex, DRYWET, SPREAD, FEED, ms.fbtime,
      ms.pitch, mode, quality, freeze, ms.freezeAt, pure(BPM / 60),
    )
    .release(cs.aRel)
    .gain(cs.vol.mul(ms.vol).mul(v.vol))
    .lpf(ms.cut)
    .room(REV).roomsize(fx.reverb.size)
    .label('monsoon.ms')
}

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- native arrange: one scene per section ----------------------------
const SCENE_DEFAULTS = { vol: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  return monsoonLane(v, autoAt).filter(audible)
}

const FORM = [
  { name: 'A', bars: 4, values: { vol: 1 } },
  { name: 'B', bars: 8, values: { vol: 1 } },
  { name: 'C', bars: 4, values: { vol: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
