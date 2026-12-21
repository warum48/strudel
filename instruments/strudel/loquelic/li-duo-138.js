// LI DUO - two instances of a Loquelic Iteritas style oscillator (drone + lead)
// Model of the module (per its manual): two oscillators A and B (dual pitch), four tone knobs,
// three algorithms, final wave folder.
//   VO = VOSIM-like: carrier A x exponential decay retriggered at B. Spectrum = carrier + sidebands
//        at A + k*B with Lorentzian weights (damp = decay constant relative to B period).
//   SS = summation synthesis: partials at A + x*B with weights alpha^x (damp = alpha).
//   PM = A and B phase-modulate each other, mixed with their product (damp blends A / B / product).
//   MORPH = waveform sine -> triangle -> saw, MOD = phase modulation depth, FOLD = folder.
// Not modelled: master sync / sync jack, the irregular multisample rate (aliasing character).
// Fold is applied per partial (Strudel has one effect chain per voice), see notes in the chat.

setcps(138 / 60 / 4)

const GAIN = 0.3
const PHR = [0, 1, 3, 5, 7, 8, 10]
const semi = (d) => 12 * Math.floor(d / 7) + PHR[((d % 7) + 7) % 7]
const deg = (pat, root) => pat.fmap(semi).add(root)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// level rise of the folder (RMS, measured offline) vs fold amount k
const COMP_K = [0, 0.25, 0.5, 1, 2, 4, 8, 16, 32]
const COMP_DB = [0, 1, 1.7, 2.6, 3.4, 4.2, 5.2, 6.1, 6.8]
const compDb = (k) => {
  if (k >= 32) return 6.8
  for (let i = 1; i < COMP_K.length; i++) {
    if (k <= COMP_K[i]) {
      const t = (k - COMP_K[i - 1]) / (COMP_K[i] - COMP_K[i - 1])
      return COMP_DB[i - 1] + t * (COMP_DB[i] - COMP_DB[i - 1])
    }
  }
  return 6.8
}

const instruments = {
  low: {
    name: 'LOW',
    li: {
      name: 'LI Drone',
      vol: slider(0.7, 0, 1, 0.01),
      pitch: slider(0, -12, 12, 0.01),
      bcoarse: slider(7, -24, 24, 1),
      bfine: slider(0.5, 0, 1, 0.005),
      iv: slider(0.6, 0, 1, 0.01),
      damp: slider(0.5, 0, 1, 0.005),
      pm: slider(0.25, 0, 1, 0.005),
      fold: slider(0.25, 0, 1, 0.005),
      morph: slider(0.2, 0, 1, 0.005),
      atk: slider(0.15, 0, 1, 0.005),
      dec: slider(0.6, 0, 1, 0.005),
      sus: slider(0.35, 0, 1, 0.01),
      rel: slider(0.4, 0, 1, 0.005),
      hold: slider(2, 0.5, 8, 0.1),
      wob: slider(1, 0, 2, 0.01),
      comp: slider(0.7, 0, 1.5, 0.01),
    },
  },
  lead: {
    name: 'LEAD',
    li: {
      name: 'LI Lead',
      vol: slider(0.6, 0, 1, 0.01),
      pitch: slider(0, -12, 12, 0.01),
      bcoarse: slider(12, -24, 24, 1),
      bfine: slider(0.5, 0, 1, 0.005),
      iv: slider(0.5, 0, 1, 0.01),
      damp: slider(0.45, 0, 1, 0.005),
      pm: slider(0.3, 0, 1, 0.005),
      fold: slider(0.2, 0, 1, 0.005),
      morph: slider(0.45, 0, 1, 0.005),
      atk: slider(0.05, 0, 1, 0.005),
      dec: slider(0.4, 0, 1, 0.005),
      sus: slider(0, 0, 1, 0.01),
      rel: slider(0.25, 0, 1, 0.005),
      hold: slider(1, 0.5, 8, 0.1),
      wob: slider(1, 0, 2, 0.01),
      comp: slider(0.7, 0, 1.5, 0.01),
    },
  },
}
const { low, lead } = instruments

// @switches song=loop,song droneAlgo=vo,ss,pm leadAlgo=vo,ss,pm quality=full,lite
// @switchTargets droneAlgo=low.li leadAlgo=lead.li
const song = slider(1, 0, 1, 1)
const droneAlgo = slider(1, 0, 2, 1)
const leadAlgo = slider(2, 0, 2, 1)
const quality = slider(0, 0, 1, 1)

// @scenes {"vosim":{"droneAlgo":0,"leadAlgo":0,"low.li.damp":0.4,"lead.li.damp":0.5},"sum":{"droneAlgo":1,"leadAlgo":1,"low.li.damp":0.7,"lead.li.damp":0.6},"phase":{"droneAlgo":2,"leadAlgo":2,"low.li.pm":0.6,"lead.li.pm":0.7}}

// algoD / algoL: algorithm per section (0 vo, 1 ss, 2 pm), used when song = song
const TIMELINE = [
  { bars: 8,  name: 'INTRO',  values: { drone: 1, lead: 0, algoD: 1, algoL: 1 } },
  { bars: 8,  name: 'BUILD',  values: { drone: 1, lead: 1, algoD: 1, algoL: 1 } },
  { bars: 16, name: 'MAIN',   values: { drone: 1, lead: 1, algoD: 0, algoL: 2 } },
  { bars: 8,  name: 'BREAK',  values: { drone: 1, lead: 0, algoD: 2, algoL: 2 } },
  { bars: 16, name: 'MAIN 2', values: { drone: 1, lead: 1, algoD: 2, algoL: 1 } },
  { bars: 8,  name: 'OUTRO',  values: { drone: 1, lead: 0, algoD: 0, algoL: 1 } },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}

// multipliers on the knobs, in bars of the timeline
const AUTOMATION = [
  { path: 'low.li.damp',    points: [[0, 0.6], [16, 1], [32, 1.5], [40, 0.5], [48, 1.2], [60, 1.6], [64, 0.8]] },
  { path: 'low.li.pm',      points: [[0, 0.4], [16, 1], [28, 2.4], [32, 1], [44, 0.6], [56, 2.8], [64, 1]] },
  { path: 'low.li.fold',    points: [[0, 0.5], [16, 1], [32, 2], [40, 0.4], [48, 1], [60, 2.4], [64, 0.7]] },
  { path: 'low.li.morph',   points: [[0, 1], [24, 2.5], [32, 1], [48, 0.5], [60, 3], [64, 1]] },
  { path: 'lead.li.damp',   points: [[0, 1], [16, 0.7], [24, 1.4], [32, 1], [48, 0.6], [56, 1.5], [64, 1]] },
  { path: 'lead.li.pm',     points: [[0, 0.5], [8, 1], [24, 2.2], [32, 0.8], [48, 1.8], [64, 0.8]] },
  { path: 'lead.li.fold',   points: [[0, 0.5], [16, 1.2], [30, 2.2], [32, 0.6], [48, 1], [62, 2.5], [64, 0.8]] },
  { path: 'lead.li.morph',  points: [[0, 0.5], [16, 1], [30, 1.8], [40, 0.6], [56, 1.7], [64, 1]] },
  { path: 'lead.li.dec',    points: [[0, 1], [16, 1.3], [32, 0.7], [48, 1.4], [64, 1]] },
]

const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key) => tlCurve(key).mul(songGate).add(loopGate)

const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points
  if (!pts || pts.length < 2) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const autoOr = (path) => autoCurve(path).mul(songGate).add(loopGate)

// algorithm per instance: knob in loop mode, timeline value in song mode
const algoOf = (sw, key) => sw.mul(loopGate).add(tlCurve(key).mul(songGate)).fmap((v) => Math.round(v))

const lfoSet = (a) => ({
  damp: sine.range(-1, 1).slow(11 * a),
  pm: perlin.range(-1, 1).slow(5 * a),
  fold: tri.range(-1, 1).slow(9 * a),
  morph: perlin.range(-1, 1).slow(7 * a),
  dec: sine.range(-1, 1).slow(13 * a),
  bint: sine.range(-1, 1).slow(17 * a),
  pitch: sine.range(-1, 1).slow(23 * a),
})
const DEPTH = { damp: 0.25, pm: 0.25, fold: 0.3, morph: 0.35, dec: 0.2, bint: 0.4, pitch: 0.15 }
const lfoL = lfoSet(1)
const lfoH = lfoSet(1.6)

// effective knob = lfo*wob (+ tiny per-hit jitter) + automation*knob, signals kept on the left (sampled per hit)
const effOf = (p, key, path, lfo) =>
  lfo[key].mul(p.wob).mul(DEPTH[key])
    .add(rand.range(-1, 1).mul(0.04).mul(p.wob))
    .add(autoOr(path + '.' + key).mul(p[key]))
    .fmap((v) => clamp(v))

const WAVES = ['sine', 'triangle', 'sawtooth']
const wGain = (w, m) => (w === 0 ? Math.max(0, 1 - 2 * m) : w === 1 ? 1 - Math.abs(2 * m - 1) : 0.6 * Math.max(0, 2 * m - 1))

// one LI voice. notes = pitch A (midi), bseq = per-bar interval sequence for B (semitones)
const liVoice = ({ p, path, lfo, algo, notes: rawNotes, bseq, gain, live }) => {
  const notes = live ? rawNotes.mask(live.fmap((v) => v > 0.001)) : rawNotes
  const E = (key) => effOf(p, key, path, lfo)
  const damp = E('damp')
  const pmAmt = E('pm')
  const morph = E('morph')
  const foldK = E('fold').fmap((v) => v * v * 8)
  const dvol = foldK.fmap(compDb).mul(p.comp).fmap((db) => 0.8 * Math.pow(10, -db / 20))
  const decS = E('dec').fmap((v) => 0.03 * Math.pow(150, v))
  const atkS = p.atk.fmap((v) => 0.001 * Math.pow(300, v))
  const relS = p.rel.fmap((v) => 0.01 * Math.pow(300, v))

  const pitch = lfo.pitch.mul(p.wob).mul(DEPTH.pitch).add(p.pitch)
  const pn = notes.add(pitch)
  // pitch B relative to A in semitones: coarse + fine + sequenced interval + slow drift
  const bSemis = lfo.bint.mul(p.wob).mul(DEPTH.bint)
    .add(p.bcoarse).add(p.bfine.fmap((v) => (v - 0.5) * 2)).add(bseq.mul(p.iv))
  const r = bSemis.fmap((s) => Math.pow(2, s / 12))                     // fB / fA
  const offK = (k) => r.fmap((x) => 12 * Math.log2(Math.max(0.05, Math.abs(1 + k * x))))
  const fmRatioK = (k) => r.fmap((x) => x / Math.max(0.05, Math.abs(1 + k * x)))
  const fmIdx = pmAmt.mul(4)

  // waveform morph: crossfade sine / triangle / saw. lite keeps only the nearest waveform.
  const waveMask = (w) => morph.add(quality.mul(4)).fmap((v) => {
    const lite = v >= 2
    const m = lite ? v - 4 : v
    return lite ? Math.round(2 * m) === w : wGain(w, m) > 0.02
  })
  const amp = (fn) => damp.fmap(fn)

  // one sideband / oscillator voice: np = pitch pattern, a = amplitude pattern, ratio = fm ratio of the B modulator
  const osc = (np, a, ratio, algoId, extra) =>
    stack(...WAVES.map((s, w) => {
      let v = np.note().s(s)
        .fmi(fmIdx).fmh(ratio)
        .attack(atkS).decay(decS).sustain(p.sus).release(relS)
        .clip(p.hold)
        .distort(foldK).distortvol(dvol).distorttype('fold')
        .gain(a.mul(morph.fmap((m) => wGain(w, m) || 1e-4)))
        .postgain(gain)
        .mask(algo.fmap((x) => x === algoId))
        .mask(waveMask(w))
      if (extra) v = extra(v)
      return v
    }))

  const layers = []

  // VO: carrier + Lorentzian sidebands at A + k*B ; damp = decay constant (in periods of B)
  const VK = [-2, -1, 0, 1, 2]
  const voAmp = (k) => (d) => {
    const a = 1 / (0.05 * Math.pow(100, d))
    const w = (j) => a / Math.sqrt(a * a + Math.pow(2 * Math.PI * j, 2))
    const norm = Math.sqrt(VK.reduce((s, j) => s + w(j) * w(j), 0))
    return w(k) / norm
  }
  for (const k of VK) {
    const lim = Math.abs(k) <= 1
    layers.push(osc(pn.add(offK(k)), amp(voAmp(k)), fmRatioK(k), 0)
      .mask(quality.fmap((q) => q === 0 || lim)))
  }

  // SS: partials at A + x*B with weights alpha^x
  const SN = 5
  const ssAmp = (x) => (d) => {
    const al = 0.1 + 0.88 * d
    let n = 0
    for (let j = 0; j < SN; j++) n += Math.pow(al, 2 * j)
    return Math.pow(al, x) / Math.sqrt(n)
  }
  for (let x = 0; x < SN; x++) {
    layers.push(osc(pn.add(offK(x)), amp(ssAmp(x)), fmRatioK(x), 1)
      .mask(quality.fmap((q) => q === 0 || x < 3)))
  }

  // PM: A and B modulate each other (fm), mixed with their product (ring mod)
  const am1 = amp((d) => clamp(2 * (1 - d)) * 0.8 + 0.05)
  const am2 = amp((d) => clamp(2 * d) * 0.8 + 0.05)
  const fB = pn.fmap((n) => 440 * Math.pow(2, (n - 69) / 12)).mul(r)
  layers.push(osc(pn, am1, r, 2))
  layers.push(osc(pn.add(bSemis), am2, r.fmap((x) => 1 / x), 2))
  layers.push(osc(pn, am1.mul(am2), pure(1), 2, (v) => v.ring(1).ringf(fB))
    .mask(quality.fmap((q) => q === 0)))

  return stack(...layers)
}

// ---------------- instance 1: drone ----------------
const droneNotes = deg("<0 0 0 3 0 0 5 1>*8", 26)
const droneGate = "<x(5,8) x(3,8,2) x(5,8,1) x(7,8)>"
const droneB = "<0 7 5 12 0 3 -5 10>"

$: liVoice({
  p: low.li, path: 'low.li', lfo: lfoL,
  algo: algoOf(droneAlgo, 'algoD'),
  notes: droneNotes.struct(droneGate),
  bseq: droneB,
  gain: low.li.vol.mul(tlOr('drone')).mul(GAIN),
  live: low.li.vol.mul(tlOr('drone')),
}).velocity("1 .7 .85 .6")

// ---------------- instance 2: lead ----------------
const leadNotes = deg("<0 2 4 7 5 4 2 9>*16", 62)
const leadGate = "x(<7 9 5 11>,16,<0 3 5>)"
const leadB = "<0 5 7 12 3 7 0 10>*2"

$: liVoice({
  p: lead.li, path: 'lead.li', lfo: lfoH,
  algo: algoOf(leadAlgo, 'algoL'),
  notes: leadNotes.struct(leadGate),
  bseq: leadB,
  gain: lead.li.vol.mul(tlOr('lead')).mul(GAIN),
  live: lead.li.vol.mul(tlOr('lead')),
}).velocity(".9 .5 .7 .45 .85 .5 .65 .55")
