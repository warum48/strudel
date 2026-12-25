// MOOG MODEL D 02 - classic 3-VCO monophonic synth, Kabel .worklet() edition.
// Controls follow the original Model D front panel: Controllers (Glide),
// Oscillator bank (wave / range / tune per VCO), Mixer (3 osc + Noise),
// Filter (Cutoff / Emphasis / Amount of Contour + contour ADSR), Loudness
// contour (ADSR). No on-board delay, reverb, drive, fanchor, LFO or pitch
// envelope — those are added separately in the FX rack when needed.
//
// Against 01 (`model-d-100.js`, pure superdough) this adds the two things a
// single PeriodicWave cannot do:
//   - THREE INDEPENDENT VCO TUNE KNOBS: three separate Kabel oscillators
//     (`saw`/`pulse`/`tri`), each with its own waveform, octave, level and
//     Tune in cents, summed into one signal. A slight spread (e.g. -6 / 0 / +7
//     cents) gives the slow analogue phase beating that a frozen additive
//     PeriodicWave cannot reproduce — just like tuning a real Model D.
//   - GLIDE / portamento from the previous note: a pure pattern helper
//     (`glideSemis`) looks up the previous note's pitch, and the worklet ramps
//     all three oscillators exponentially from that pitch to the new one over
//     `glide` seconds. Exact interval (any jump), no fixed ±N semitones.
//
// Signal flow (real Model D): OSC1 + OSC2 + OSC3 (+ noise) -> MIXER ->
// 24 dB ladder VCF (cutoff / emphasis / amount of contour) -> VCA -> out.
// Here ONE `generic-processor` Kabel worklet builds the 3 VCOs + mixer + VCA
// + noise, so all three oscillators share ONE signal into ONE superdough
// `ladder-processor` (ftype('ladder')). That keeps the authentic
// self-oscillating transistor ladder AND the CPU cost at 2 worklets per note
// (1 generic-processor + 1 ladder-processor) — the same order as 01, not three
// separate ladders.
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
//   1   glideTime    = glide duration in seconds (Model D "Glide")
//   2,3,4  tune      = osc1/2/3 Tune in cents (-50..50)
//   5   noise        = mixer Noise fader (pink noise level)
//   6..9  amp ADSR   = loudness contour attack, decay, sustain, release
//   10..12 waves     = osc1/2/3 waveform (0 saw, 1 square, 2 tri)
//   13..15 octaves   = osc1/2/3 range (0 16', 1 8', 2 4') -> 2^(n-1)
//   16..18 levels    = osc1/2/3 mixer faders
// `sFreq` -> note frequency in Hz, `sGate` -> per-note gate signal.
const MODELD_SRC = [
  'let ge = sGate.adsr(0.001, Math.max(0.001, pat[1]), 0, 0.001);',
  'let f = pow(pat[0], ge).mul(sFreq);',
  'const wosc = (fr, w) => w === 0 ? saw(fr) : (w === 1 ? pulse(fr, 0.5) : tri(fr));',
  'let o1f = f.mul(Math.pow(2, pat[13] - 1) * Math.pow(2, pat[2] / 1200));',
  'let o2f = f.mul(Math.pow(2, pat[14] - 1) * Math.pow(2, pat[3] / 1200));',
  'let o3f = f.mul(Math.pow(2, pat[15] - 1) * Math.pow(2, pat[4] / 1200));',
  'let lvl = Math.max(0.001, pat[16] + pat[17] + pat[18]);',
  'wosc(o1f, pat[10]).mul(pat[16])',
  '  .add(wosc(o2f, pat[11]).mul(pat[17]))',
  '  .add(wosc(o3f, pat[12]).mul(pat[18]))',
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
  // Original Model D front-panel sections; the 6 oscillator switches move
  // into their VCO columns as stepped rotary knobs in volumetric mode.
  sections: {
    'moog.modeld': [
      { title: 'Controllers', items: ['glide', 'vol'] },
      { title: 'Oscillator bank', columns: [
        { title: 'VCO 1', items: ['o1oct', 'o1wave', 't1'] },
        { title: 'VCO 2', items: ['o2oct', 'o2wave', 't2'] },
        { title: 'VCO 3', items: ['o3oct', 'o3wave', 't3'] },
      ] },
      { title: 'Mixer', items: ['o1lev', 'o2lev', 'o3lev', 'noise'] },
      { title: 'Filter', items: ['cut', 'res', 'env'] },
      { title: 'Filter contour', items: ['fatt', 'fdec', 'fsus', 'frel'] },
      { title: 'Loudness contour', items: ['atk', 'dec', 'sus', 'rel'] },
    ],
  },
  // Cutoff is a 0..1 audio-taper pot: 30 Hz * 2^(cut * 9) = 30 Hz .. 15.3 kHz.
  // 0.545 ~ 900 Hz, 0.68 ~ 2600 Hz, 0.61 ~ 1400 Hz, 0.48 ~ 600 Hz.
  scenes: {
    'classic bass': { 'moog.modeld.cut': 0.545, 'moog.modeld.res': 3, 'moog.modeld.env': 3, 'moog.modeld.dec': 0.35, 'moog.modeld.sus': 0.1 },
    'fat lead': { 'moog.modeld.cut': 0.68, 'moog.modeld.res': 2, 'moog.modeld.env': 1.5, 'moog.modeld.dec': 0.8, 'moog.modeld.sus': 0.6, 'moog.modeld.glide': 0.08 },
    'scream': { 'moog.modeld.cut': 0.61, 'moog.modeld.res': 14, 'moog.modeld.env': 5, 'moog.modeld.dec': 0.6, 'moog.modeld.sus': 0.3 },
    'mellow': { 'moog.modeld.cut': 0.48, 'moog.modeld.res': 1, 'moog.modeld.env': 0.8, 'moog.modeld.dec': 1.2, 'moog.modeld.sus': 0.5 },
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
      // Controllers
      glide: slider(0.06, 0, 0.5, 0.005),
      // Oscillator bank: Tune in cents (default -6 / 0 / +7 = analog beating)
      t1: slider(-6, -50, 50, 1),
      t2: slider(0, -50, 50, 1),
      t3: slider(7, -50, 50, 1),
      // Mixer faders
      o1lev: slider(0.8, 0, 1, 0.01),
      o2lev: slider(0.65, 0, 1, 0.01),
      o3lev: slider(0.4, 0, 1, 0.01),
      noise: slider(0.03, 0, 0.5, 0.01), // pink noise blended into the oscillator mix
      // Filter: Cutoff (0..1 log pot), Emphasis, Amount of Contour
      cut: slider(0.545, 0, 1, 0.005),
      res: slider(3, 0, 20, 0.5), // emphasis; >= 8 self-oscillates
      env: slider(3, 0, 8, 0.1), // amount of contour (octaves)
      fatt: slider(0.005, 0.001, 0.5, 0.001),
      fdec: slider(0.3, 0.01, 2, 0.01),
      fsus: slider(0.15, 0, 1, 0.01),
      frel: slider(0.2, 0.01, 2, 0.01),
      // Loudness contour (amp ADSR inside the worklet)
      atk: slider(0.005, 0.001, 0.5, 0.001),
      dec: slider(0.35, 0.01, 2, 0.01),
      sus: slider(0.1, 0, 1, 0.01),
      rel: slider(0.25, 0.01, 2, 0.01),
    },
  },
}
const { moog } = instruments
const v = moog.modeld

// -- form: 16 bars, cutoff multiplier curve --------------------------
// Applied as an octave offset on the log pot: x1.8 = +0.9 octaves = +0.1 pot.
const AUTOMATION = [
  { path: 'moog.modeld.cut', points: [[0, 1], [8, 1.8], [12, 0.8], [16, 1]] },
]

const TL_TOTAL = 16
const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  if (!pts.length) return pure(0)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    const oa = Math.log2(va) / 9
    const ob = Math.log2(vb) / 9
    if (a > pos) segs.push([a - pos, pure(0)])
    if (b > a) segs.push([b - a, oa === ob ? pure(oa) : saw.range(oa, ob).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(Math.log2(pts[pts.length - 1][1]) / 9)])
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
const cutHz = (pot) => 30 * Math.pow(2, clamp(pot, 0, 1) * 9)

// -- demo line -------------------------------------------------------
const LINE = m('c2 ~ c2 ~ eb2 ~ c2 ~ g2 ~ c2 ~ bb2 ~ c2 ~')
const ROOT = m('<0 0 5 3>')
const NOTES = LINE.add(ROOT)
const GLIDE_RATIO = glideSemis(NOTES).fmap((s) => Math.pow(2, s / 12))

// One monophonic voice: Kabel 3-VCO worklet into the shared 24 dB ladder.
// .fanchor defaults to 0 (unipolar positive) = Model D Amount of Contour;
// ladder drive defaults to 0.69 (2x). No room/delay — add FX separately.
$: note(NOTES)
  .worklet(
    MODELD_SRC,
    GLIDE_RATIO, v.glide,
    v.t1, v.t2, v.t3,
    v.noise,
    v.atk, v.dec, v.sus, v.rel,
    o1wave, o2wave, o3wave,
    o1oct, o2oct, o3oct,
    v.o1lev, v.o2lev, v.o3lev,
  )
  .cutoff(v.cut.add(autoCurve('moog.modeld.cut')).fmap(cutHz)).resonance(v.res)
  .ftype('ladder')
  .lpenv(v.env).lpattack(v.fatt).lpdecay(v.fdec)
  .lpsustain(v.fsus).lprelease(v.frel)
  .gain(v.vol)
  .label('moog.modeld')
