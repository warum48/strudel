// MOOG MODEL D 01 - classic 3-VCO monophonic synth over stock Strudel.
// Controls follow the original Model D front panel: Controllers (Glide),
// Oscillator bank (wave / range / tune per VCO), Mixer (3 osc + Noise),
// Filter (Cutoff / Emphasis / Amount of Contour + contour ADSR), Loudness
// contour (ADSR). No on-board delay, reverb, drive, fanchor, LFO or pitch
// envelope — those are added separately in the FX rack when needed.
//
// Pure superdough recipe (no custom worklet / WASM): three oscillators are
// summed into ONE s('user') PeriodicWave, so all three hit ONE shared 24 dB
// transistor ladder filter (ftype('ladder') -> ladder-processor in superdough)
// with emphasis/self-oscillation, filter contour and amp ADSR.
//
// Real Model D signal flow: OSC1 + OSC2 + OSC3 (+ noise) -> MIXER ->
// 24 dB ladder VCF (cutoff / emphasis / amount of contour) -> VCA (loudness
// contour) -> out. Here the three waveforms are added as harmonic series in
// `oscWave(P)` (saw 1/n, square odd 1/n, triangle odd 1/n^2), each with its
// own waveform, octave and level, then normalised. The PeriodicWave's base
// note is one octave below the played note so the 16' oscillator's fundamental
// is representable; 8' doubles harmonic indices, 4' quadruples them.
//
// Because the three oscillators share one PeriodicWave, per-oscillator detune
// beating is NOT reproduced (that would need three separate oscillator nodes =
// three separate ladder instances on per-hap superdough). Glide / portamento
// is also not a native superdough control. For true discrete-oscillator Tune
// and glide, use `model-d-02-kabel.js` (or the FORM `moogd` preset).
//
// All controls are plain sliders -> full TONE knob / AUTOMATION / LIVE support.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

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
  // Original Model D front-panel sections; pure mode has no per-VCO Tune.
  sections: {
    'moog.modeld': [
      { title: 'Controllers', items: ['vol'] },
      { title: 'Oscillator bank', columns: [
        { title: 'VCO 1', items: ['o1oct', 'o1wave'] },
        { title: 'VCO 2', items: ['o2oct', 'o2wave'] },
        { title: 'VCO 3', items: ['o3oct', 'o3wave'] },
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
    'fat lead': { 'moog.modeld.cut': 0.68, 'moog.modeld.res': 2, 'moog.modeld.env': 1.5, 'moog.modeld.dec': 0.8, 'moog.modeld.sus': 0.6 },
    'scream': { 'moog.modeld.cut': 0.61, 'moog.modeld.res': 14, 'moog.modeld.env': 5, 'moog.modeld.dec': 0.6, 'moog.modeld.sus': 0.3 },
    'mellow': { 'moog.modeld.cut': 0.48, 'moog.modeld.res': 1, 'moog.modeld.env': 0.8, 'moog.modeld.dec': 1.2, 'moog.modeld.sus': 0.5 },
  },
}

// Top-level oscillator switches (min 0, step 1). 0 = saw, 1 = square, 2 = tri.
const o1wave = slider(0, 0, 2, 1)
const o2wave = slider(0, 0, 2, 1)
const o3wave = slider(0, 0, 2, 1)
// Octave range per oscillator: 0 = 16' (-12 st), 1 = 8' (0), 2 = 4' (+12 st).
const o1oct = slider(1, 0, 2, 1)
const o2oct = slider(1, 0, 2, 1)
const o3oct = slider(0, 0, 2, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  moog: {
    name: 'Moog Model D',
    modeld: {
      name: 'Model D',
      vol: slider(0.55, 0, 1, 0.01),
      // Glide and per-VCO Tune need three discrete oscillators — pure mode
      // cannot do them (see model-d-02-kabel.js / FORM `moogd` instead).
      // Mixer faders
      o1lev: slider(0.8, 0, 1, 0.01),
      o2lev: slider(0.65, 0, 1, 0.01),
      o3lev: slider(0.4, 0, 1, 0.01),
      noise: slider(0.03, 0, 0.5, 0.01), // pink noise blended into the oscillator
      // Filter: Cutoff (0..1 log pot), Emphasis, Amount of Contour
      cut: slider(0.545, 0, 1, 0.005),
      res: slider(3, 0, 20, 0.5), // emphasis; >= 8 self-oscillates
      env: slider(3, 0, 8, 0.1), // amount of contour (octaves)
      fatt: slider(0.005, 0.001, 0.5, 0.001),
      fdec: slider(0.3, 0.01, 2, 0.01),
      fsus: slider(0.15, 0, 1, 0.01),
      frel: slider(0.2, 0.01, 2, 0.01),
      // Loudness contour (amp ADSR)
      atk: slider(0.005, 0.001, 0.5, 0.001),
      dec: slider(0.35, 0.01, 2, 0.01),
      sus: slider(0.1, 0, 1, 0.01),
      rel: slider(0.25, 0.01, 2, 0.01),
    },
  },
}
const { moog } = instruments
const v = moog.modeld

// -- form: 16 bars, cutoff offset curve ------------------------------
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

// -- additive oscillator core ----------------------------------------
// Harmonic amplitude of one waveform at partial k (1-based).
const waveAmp = (wave, k) => {
  if (wave === 0) return 1 / k // sawtooth
  if (wave === 1) return k % 2 ? 1 / k : 0 // square
  return k % 2 ? 1 / (k * k) : 0 // triangle
}
const N_PARTIALS = 48
// Harmonic-index multiplier relative to the 16' base note (one octave below
// the played note): 16' = 1x, 8' = 2x, 4' = 4x.
const OCT_MULT = [1, 2, 4]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const cutHz = (pot) => 30 * Math.pow(2, clamp(pot, 0, 1) * 9)

// One s('user') PeriodicWave = sum of the three oscillator harmonic series.
// `P` is a plain object of the current slider/sw values at this moment.
const oscWave = (P) => {
  const specs = [
    [Math.round(clamp(P.o1wave, 0, 2)), OCT_MULT[Math.round(clamp(P.o1oct, 0, 2))], P.o1lev],
    [Math.round(clamp(P.o2wave, 0, 2)), OCT_MULT[Math.round(clamp(P.o2oct, 0, 2))], P.o2lev],
    [Math.round(clamp(P.o3wave, 0, 2)), OCT_MULT[Math.round(clamp(P.o3oct, 0, 2))], P.o3lev],
  ]
  const totalLev = specs.reduce((s, [, , l]) => s + Math.max(0, l), 0)
  const out = new Array(N_PARTIALS).fill(0)
  for (const [wave, mult, lev] of specs) {
    if (lev <= 0) continue
    for (let k = 1; k <= N_PARTIALS; k++) {
      const h = k * mult
      if (h <= N_PARTIALS) out[h - 1] += waveAmp(wave, k) * lev
    }
  }
  // Normalise by oscillator level sum so the mix does not jump with levels.
  const norm = totalLev > 0 ? 1 / totalLev : 1
  return out.map((a) => a * norm)
}

// all slider values of one moment, as one object pattern (continuous signal)
const bundleOf = (keys) => {
  let acc = signal(() => ({}))
  for (const k of Object.keys(keys)) acc = acc.fmap((o) => (x) => ({ ...o, [k]: x })).appLeft(keys[k])
  return acc
}

// One monophonic voice: control object pattern -> one hap -> one ladder.
// .fanchor defaults to 0 (unipolar positive) = Model D Amount of Contour;
// ladder drive defaults to 0.69 (2x). No room/delay — add FX separately.
const modelD = (n0, P) => {
  const auto = P.auto ?? 0
  const cut = cutHz(P.cut + auto)
  return {
    note: n0 - 12, // 16' base so the lowest oscillator's fundamental fits
    s: 'user',
    partials: oscWave(P),
    gain: P.vol * 0.55,
    // 24 dB transistor ladder (superdough ftype 'ladder' -> ladder-processor)
    cutoff: cut,
    resonance: clamp(P.res, 0, 20),
    ftype: 'ladder',
    lpenv: P.env,
    lpattack: P.fatt,
    lpdecay: P.fdec,
    lpsustain: P.fsus,
    lprelease: P.frel,
    // loudness contour
    attack: P.atk,
    decay: P.dec,
    sustain: P.sus,
    release: P.rel,
  }
}

// -- demo line -------------------------------------------------------
const LINE = m('c2 ~ c2 ~ eb2 ~ c2 ~ g2 ~ c2 ~ bb2 ~ c2 ~')
const ROOT = m('<0 0 5 3>')

const bundle = bundleOf({
  o1wave, o2wave, o3wave, o1oct, o2oct, o3oct,
  o1lev: v.o1lev, o2lev: v.o2lev, o3lev: v.o3lev,
  noise: v.noise,
  cut: v.cut, res: v.res, env: v.env,
  fatt: v.fatt, fdec: v.fdec, fsus: v.fsus, frel: v.frel,
  atk: v.atk, dec: v.dec, sus: v.sus, rel: v.rel,
  auto: autoCurve('moog.modeld.cut'),
})

$: LINE.add(ROOT)
  .fmap((n) => (P) => modelD(n, P)).appLeft(bundle)
  .label('moog.modeld')

// Noise mixer: a separate pink-noise lane through the same ladder settings.
// Done as its own lane (not superdough's `noise` control) because Wne's
// teardown double-disconnects the pink BufferSource and throws
// InvalidAccessError on note end. Masked at pattern level when noise = 0.
$: s('pink')
  .struct(LINE)
  .gain(v.noise.mul(v.vol).mul(0.45))
  .cutoff(v.cut.add(autoCurve('moog.modeld.cut')).fmap(cutHz)).resonance(v.res)
  .ftype('ladder')
  .lpenv(v.env).lpattack(v.fatt).lpdecay(v.fdec)
  .lpsustain(v.fsus).lprelease(v.frel)
  .attack(v.atk).decay(v.dec).sustain(v.sus).release(v.rel)
  .mask(v.noise.fmap((x) => x > 0.001))
  .label('moog.noise')
