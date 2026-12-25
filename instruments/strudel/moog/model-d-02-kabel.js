// MOOG MODEL D 02 - classic 3-VCO monophonic synth, Kabel .worklet() edition.
// Against 01 (`model-d-100.js`, pure superdough) this adds the two things a
// single PeriodicWave cannot do:
//   - INDEPENDENT per-oscillator detune beating: three separate Kabel
//     oscillators (`saw`/`pulse`/`tri`), each with its own waveform, octave,
//     level and fine tune in CENTS, summed into one signal. Slight detune
//     (e.g. -8 / 0 / +9 cents) gives the slow analogue phase beating that a
//     frozen additive PeriodicWave cannot reproduce.
//   - GLIDE / portamento from the previous note: a pure pattern helper
//     (`glideSemis`) looks up the previous note's pitch, and the worklet ramps
//     all three oscillators exponentially from that pitch to the new one over
//     `glide` seconds. Exact interval (any jump), no fixed ±N semitones.
//
// Signal flow (real Model D): OSC1 + OSC2 + OSC3 (+ noise) -> MIXER ->
// 24 dB ladder VCF (cutoff / emphasis / contour / drive) -> VCA -> out.
// Here ONE `generic-processor` Kabel worklet builds the 3 VCOs + mixer + VCA
// + noise + pitch envelope + vibrato, so all three oscillators share ONE
// signal into ONE superdough `ladder-processor` (ftype('ladder')). That keeps
// the authentic self-oscillating transistor ladder AND the CPU cost at
// 2 worklets per note (1 generic-processor + 1 ladder-processor) — the same
// order as 01, not three separate ladders.
//
// Per-note worklet caveat: the AudioWorklet is spawned fresh on each note, so
// glide cannot be a persistent `slide` between notes. Instead the interval is
// computed at pattern level and applied as a pitch envelope inside the worklet
// (the same trick as Switch Angel's `glide`, see docs/switchangel-recipes.md §1)
// — it reproduces the audible slide faithfully on a monophonic line.
//
// All controls are plain sliders -> full TONE knob / AUTOMATION / LIVE support.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

// -- Kabel DSP -------------------------------------------------------
// The same source is mirrored in web/voice-kits/moog-modeld.js for the
// FORM `+ OSCILLATOR` preset `moogd`. Keep both in sync.
// Inputs (pat[n], substituted as plain numbers before compilation):
//   0   glideRatio   = 2^((prevNote - curNote)/12), 1 = no glide
//   1   glideTime    = glide duration in seconds
//   2,3,4  detune    = osc1/2/3 fine tune in cents (-50..50)
//   5   noise        = pink noise level
//   6..9  amp ADSR   = attack, decay, sustain, release
//   10  vibRate      = vibrato/drift rate in Hz
//   11  vibDepth     = vibrato depth in cents
//   12..14  waves    = osc1/2/3 waveform (0 saw, 1 square, 2 tri)
//   15..17  octaves  = osc1/2/3 range (0 16', 1 8', 2 4') -> 2^(n-1)
//   18..20  levels   = osc1/2/3 mixer level
//   21  penv         = pitch-envelope snap in semitones
//   22  pdec         = pitch-envelope decay in seconds
// `sFreq` -> note frequency in Hz, `sGate` -> per-note gate signal.
const MODELD_SRC = [
  'let ge = sGate.adsr(0.001, Math.max(0.001, pat[1]), 0, 0.001);',
  'let f = pow(pat[0], ge).mul(sFreq);',
  'let pe = sGate.adsr(0.001, Math.max(0.001, pat[22]), 0, 0.001);',
  'f = f.mul(pow(2, pe.mul(pat[21] / 12)));',
  'f = f.mul(pow(2, sine(pat[10]).mul(pat[11] / 1200)));',
  'const wosc = (fr, w) => w === 0 ? saw(fr) : (w === 1 ? pulse(fr, 0.5) : tri(fr));',
  'let o1f = f.mul(Math.pow(2, pat[15] - 1) * Math.pow(2, pat[2] / 1200));',
  'let o2f = f.mul(Math.pow(2, pat[16] - 1) * Math.pow(2, pat[3] / 1200));',
  'let o3f = f.mul(Math.pow(2, pat[17] - 1) * Math.pow(2, pat[4] / 1200));',
  'let lvl = Math.max(0.001, pat[18] + pat[19] + pat[20]);',
  'wosc(o1f, pat[12]).mul(pat[18])',
  '  .add(wosc(o2f, pat[13]).mul(pat[19]))',
  '  .add(wosc(o3f, pat[14]).mul(pat[20]))',
  '  .mul(0.45 / lvl)',
  '  .add(pink().mul(pat[5]))',
  '  .mul(sGate.adsr(pat[6], pat[7], pat[8], pat[9]))',
  '  .mul(1.35)',
  '  .out()',
].join('\n')

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    o1wave: ['saw', 'square', 'tri'],
    o2wave: ['saw', 'square', 'tri'],
    o3wave: ['saw', 'square', 'tri'],
    o1oct: ['16', '8', '4'],
    o2oct: ['16', '8', '4'],
    o3oct: ['16', '8', '4'],
  },
  switchTargets: {
    o1wave: 'moog.modeld', o2wave: 'moog.modeld', o3wave: 'moog.modeld',
    o1oct: 'moog.modeld', o2oct: 'moog.modeld', o3oct: 'moog.modeld',
  },
  scenes: {
    'classic bass': { 'moog.modeld.cut': 900, 'moog.modeld.res': 3, 'moog.modeld.env': 3, 'moog.modeld.drive': 0.69, 'moog.modeld.dec': 0.35, 'moog.modeld.sus': 0.1, 'moog.modeld.detune': 8 },
    'fat lead': { 'moog.modeld.cut': 2600, 'moog.modeld.res': 2, 'moog.modeld.env': 1.5, 'moog.modeld.drive': 0.5, 'moog.modeld.dec': 0.8, 'moog.modeld.sus': 0.6, 'moog.modeld.detune': 14, 'moog.modeld.glide': 0.08 },
    'scream': { 'moog.modeld.cut': 1400, 'moog.modeld.res': 14, 'moog.modeld.env': 5, 'moog.modeld.drive': 1.1, 'moog.modeld.dec': 0.6, 'moog.modeld.sus': 0.3, 'moog.modeld.detune': 22 },
    'mellow': { 'moog.modeld.cut': 600, 'moog.modeld.res': 1, 'moog.modeld.env': 0.8, 'moog.modeld.drive': 0.3, 'moog.modeld.dec': 1.2, 'moog.modeld.sus': 0.5, 'moog.modeld.detune': 4 },
  },
}

// Top-level oscillator switches (min 0, step 1). 0 = saw, 1 = square, 2 = tri.
const o1wave = slider(0, 0, 2, 1)
const o2wave = slider(0, 0, 2, 1)
const o3wave = slider(0, 0, 2, 1)
// Octave range per oscillator: 0 = 16', 1 = 8', 2 = 4'.
const o1oct = slider(1, 0, 2, 1)
const o2oct = slider(1, 0, 2, 1)
const o3oct = slider(0, 0, 2, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  moog: {
    name: 'Moog Model D',
    modeld: {
      name: 'Model D · Kabel',
      vol: slider(0.55, 0, 1, 0.01),
      o1lev: slider(0.8, 0, 1, 0.01),
      o2lev: slider(0.65, 0, 1, 0.01),
      o3lev: slider(0.4, 0, 1, 0.01),
      detune: slider(8, 0, 50, 1), // master detune spread in cents (osc1 -d, osc2 0, osc3 +d)
      d1: slider(0, -50, 50, 1), // per-osc fine tune in cents
      d2: slider(0, -50, 50, 1),
      d3: slider(0, -50, 50, 1),
      glide: slider(0.06, 0, 0.5, 0.005), // portamento time in seconds (0 = off)
      noise: slider(0.03, 0, 0.5, 0.01), // pink noise blended into the oscillator mix
      // 24 dB ladder VCF
      cut: slider(900, 50, 9000, 10),
      res: slider(3, 0, 20, 0.1), // emphasis; >= 8 self-oscillates
      env: slider(3, 0, 8, 0.1), // filter contour depth (octaves)
      drive: slider(0.69, 0, 1.5, 0.01), // ladder overload: exp(drive), 0.69 = 2x
      fatt: slider(0.005, 0.001, 0.5, 0.001),
      fdec: slider(0.3, 0.01, 2, 0.01),
      fsus: slider(0.15, 0, 1, 0.01),
      frel: slider(0.2, 0.01, 2, 0.01),
      fanchor: slider(0.5, 0, 1, 0.01),
      // loudness contour (amp ADSR inside the worklet)
      atk: slider(0.005, 0.001, 0.5, 0.001),
      dec: slider(0.35, 0.01, 2, 0.01),
      sus: slider(0.1, 0, 1, 0.01),
      rel: slider(0.25, 0.01, 2, 0.01),
      // pitch snap + analogue drift
      penv: slider(0.8, 0, 12, 0.1), // pitch-envelope depth in semitones
      pdec: slider(0.05, 0.01, 0.5, 0.01),
      vib: slider(0, 0, 8, 0.1), // drift/vibrato rate in Hz (0 = off)
      vibmod: slider(10, 0, 50, 1), // cents
      // space
      rev: slider(0.15, 0, 1, 0.01),
      dly: slider(0, 0, 1, 0.01),
    },
  },
}
const { moog } = instruments
const v = moog.modeld

// -- form: 16 bars, cutoff multiplier curve --------------------------
const AUTOMATION = [
  { path: 'moog.modeld.cut', points: [[0, 1], [8, 1.8], [12, 0.8], [16, 1]] },
]

const TL_TOTAL = 16
const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// -- pure previous-note glide ----------------------------------------
// For each onset, find the immediately preceding note's pitch (looking back
// up to 2 cycles, so bar boundaries glide too) and emit `prevNote - curNote`
// in semitones. Pure function of the arc — no mutable state, so repeated
// queries (drawing, scheduling, multiple layers) always agree.
const glideSemis = (notePat) => {
  const LOOKBACK = 2
  return notePat.withHaps((haps, state) => {
    const arc = state.span
    const wide = notePat.queryArc(arc.begin.sub(LOOKBACK).valueOf(), arc.end.valueOf())
    const evs = wide
      .filter((h) => h.hasOnset() && typeof h.value === 'number')
      .map((h) => ({ t: h.whole.begin.valueOf(), n: h.value }))
      .sort((a, b) => a.t - b.t)
    return haps.map((h) => {
      if (!h.hasOnset() || typeof h.value !== 'number') return h.withValue(() => 0)
      const t = h.whole.begin.valueOf()
      let prev = null
      for (const e of evs) {
        if (e.t >= t - 1e-9) break
        prev = e.n
      }
      return h.withValue(() => (prev === null ? 0 : Math.max(-24, Math.min(24, prev - h.value))))
    })
  })
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

// -- demo line -------------------------------------------------------
const LINE = m('c2 ~ c2 ~ eb2 ~ c2 ~ g2 ~ c2 ~ bb2 ~ c2 ~')
const ROOT = m('<0 0 5 3>')
const NOTES = LINE.add(ROOT)
const GLIDE_RATIO = glideSemis(NOTES).fmap((s) => Math.pow(2, s / 12))

// One monophonic voice: Kabel 3-VCO worklet into the shared 24 dB ladder.
$: note(NOTES)
  .worklet(
    MODELD_SRC,
    GLIDE_RATIO, v.glide,
    v.detune.mul(-1).add(v.d1), v.d2, v.detune.add(v.d3),
    v.noise,
    v.atk, v.dec, v.sus, v.rel,
    v.vib, v.vibmod,
    o1wave, o2wave, o3wave,
    o1oct, o2oct, o3oct,
    v.o1lev, v.o2lev, v.o3lev,
    v.penv, v.pdec,
  )
  .cutoff(v.cut.mul(autoCurve('moog.modeld.cut'))).resonance(v.res)
  .ftype('ladder').drive(v.drive)
  .lpenv(v.env).lpattack(v.fatt).lpdecay(v.fdec)
  .lpsustain(v.fsus).lprelease(v.frel).fanchor(v.fanchor)
  .gain(v.vol)
  .room(v.rev).delay(v.dly)
  .label('moog.modeld')
