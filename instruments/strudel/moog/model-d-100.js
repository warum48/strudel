// MOOG MODEL D 01 - classic 3-VCO monophonic synth over stock Strudel.
// Pure superdough recipe (no custom worklet / WASM): three oscillators are
// summed into ONE s('user') PeriodicWave, so all three hit ONE shared 24 dB
// transistor ladder filter (ftype('ladder') -> ladder-processor in superdough)
// with emphasis/self-oscillation, filter contour, drive and amp ADSR.
//
// Real Model D signal flow: OSC1 + OSC2 + OSC3 (+ noise) -> MIXER ->
// 24 dB ladder VCF (cutoff / emphasis / contour / drive) -> VCA (loudness
// contour) -> out. Here the three waveforms are added as harmonic series in
// `oscWave(P)` (saw 1/n, square odd 1/n, triangle odd 1/n^2), each with its
// own waveform, octave and level, then normalised. The PeriodicWave's base
// note is one octave below the played note so the 16' oscillator's fundamental
// is representable; 8' doubles harmonic indices, 4' quadruples them.
//
// Because the three oscillators share one PeriodicWave, per-oscillator detune
// beating is NOT reproduced (that would need three separate oscillator nodes =
// three separate ladder instances on per-hap superdough). Analogue drift comes
// from vib/vibmod and the pitch envelope penv/pdec gives the classic attack
// snap; true glide/portamento is not a native superdough control (Kabel
// .slide() only).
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
  scenes: {
    'classic bass': { 'moog.modeld.cut': 900, 'moog.modeld.res': 3, 'moog.modeld.env': 3, 'moog.modeld.drive': 0.69, 'moog.modeld.dec': 0.35, 'moog.modeld.sus': 0.1 },
    'fat lead': { 'moog.modeld.cut': 2600, 'moog.modeld.res': 2, 'moog.modeld.env': 1.5, 'moog.modeld.drive': 0.5, 'moog.modeld.dec': 0.8, 'moog.modeld.sus': 0.6 },
    'scream': { 'moog.modeld.cut': 1400, 'moog.modeld.res': 14, 'moog.modeld.env': 5, 'moog.modeld.drive': 1.1, 'moog.modeld.dec': 0.6, 'moog.modeld.sus': 0.3 },
    'mellow': { 'moog.modeld.cut': 600, 'moog.modeld.res': 1, 'moog.modeld.env': 0.8, 'moog.modeld.drive': 0.3, 'moog.modeld.dec': 1.2, 'moog.modeld.sus': 0.5 },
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
      o1lev: slider(0.8, 0, 1, 0.01),
      o2lev: slider(0.65, 0, 1, 0.01),
      o3lev: slider(0.4, 0, 1, 0.01),
      noise: slider(0.03, 0, 0.5, 0.01), // pink noise blended into the oscillator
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
      // loudness contour (amp ADSR)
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
const modelD = (n0, P) => {
  const auto = P.auto ?? 1
  const cut = clamp(P.cut * auto, 50, 12000)
  return {
    note: n0 - 12, // 16' base so the lowest oscillator's fundamental fits
    s: 'user',
    partials: oscWave(P),
    gain: P.vol * 0.55,
    // 24 dB transistor ladder (superdough ftype 'ladder' -> ladder-processor)
    cutoff: cut,
    resonance: clamp(P.res, 0, 20),
    ftype: 'ladder',
    drive: clamp(P.drive, 0, 1.5),
    lpenv: P.env,
    lpattack: P.fatt,
    lpdecay: P.fdec,
    lpsustain: P.fsus,
    lprelease: P.frel,
    fanchor: P.fanchor,
    // loudness contour
    attack: P.atk,
    decay: P.dec,
    sustain: P.sus,
    release: P.rel,
    // pitch env + analogue drift
    penv: P.penv,
    pdec: P.pdec,
    vib: P.vib,
    vibmod: P.vibmod,
    room: P.rev,
    delay: P.dly,
  }
}

// -- demo line -------------------------------------------------------
const LINE = m('c2 ~ c2 ~ eb2 ~ c2 ~ g2 ~ c2 ~ bb2 ~ c2 ~')
const ROOT = m('<0 0 5 3>')

const bundle = bundleOf({
  o1wave, o2wave, o3wave, o1oct, o2oct, o3oct,
  o1lev: v.o1lev, o2lev: v.o2lev, o3lev: v.o3lev,
  noise: v.noise,
  cut: v.cut, res: v.res, env: v.env, drive: v.drive,
  fatt: v.fatt, fdec: v.fdec, fsus: v.fsus, frel: v.frel,
  fanchor: v.fanchor,
  atk: v.atk, dec: v.dec, sus: v.sus, rel: v.rel,
  penv: v.penv, pdec: v.pdec, vib: v.vib, vibmod: v.vibmod,
  rev: v.rev, dly: v.dly,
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
  .cutoff(v.cut.mul(autoCurve('moog.modeld.cut'))).resonance(v.res)
  .ftype('ladder').drive(v.drive)
  .lpenv(v.env).lpattack(v.fatt).lpdecay(v.fdec)
  .lpsustain(v.fsus).lprelease(v.frel).fanchor(v.fanchor)
  .attack(v.atk).decay(v.dec).sustain(v.sus).release(v.rel)
  .room(v.rev).delay(v.dly)
  .mask(v.noise.fmap((x) => x > 0.001))
  .label('moog.noise')
