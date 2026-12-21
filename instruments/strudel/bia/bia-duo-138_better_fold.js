// BIA DUO - two instances of a Basimilus Iteritas Alter style voice (bass + drums)
// Model of the module: 6 tonal oscillators + 1 noise oscillator -> infinifolder.
//   SKIN   = plain additive set (independent partials)
//   LIQUID = same, but the decay envelope also sweeps the pitch of all partials
//   METAL  = partials cross-modulate (FM chain with spread-derived ratios)
//   BASS/ALTO/TREBLE = range switch (+0 / +24 / +48 semitones)
// Knobs: pitch, spread, morph, attack (noise), decay, fold (+ sweep, tilt, mod as extras)
// All knobs are modulated: slow LFOs (depth = mod), timeline-synced AUTOMATION, per-hit jitter.
// Drum instance = ONE knob set, hit classes only add CV-style offsets (tune/decay/fold/spread).

setcps(138 / 60 / 4)

const CPS = 138 / 60 / 4
const STEP = 1 / (CPS * 16)          // one 16th in seconds
const NOSC = 6
const OSC_W = [1, 0.85, 0.7, 0.58, 0.48, 0.4]
const GAIN = 0.3
const PHR = [0, 1, 3, 5, 7, 8, 10]
const semi = (d) => 12 * Math.floor(d / 7) + PHR[((d % 7) + 7) % 7]
const deg = (pat, root) => pat.fmap(semi).add(root)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// level rise of the folder (RMS, measured offline) vs fold amount k; used to pull the level back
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
    bia: {
      name: 'BIA Bass',
      vol: slider(0.7, 0, 1, 0.01),
      pitch: slider(0, -12, 12, 0.01),
      spread: slider(0.5, 0, 1, 0.005),
      morph: slider(0.25, 0, 1, 0.005),
      attack: slider(0.15, 0, 1, 0.005),
      decay: slider(0.55, 0, 1, 0.005),
      fold: slider(0.25, 0, 1, 0.005),
      sweep: slider(5, 0, 36, 0.1),
      tilt: slider(0.5, 0, 1, 0.01),
      mod: slider(1, 0, 2, 0.01),
      comp: slider(0.7, 0, 1.5, 0.01),
    },
  },
  perc: {
    name: 'PERC',
    bia: {
      name: 'BIA Drum',
      vol: slider(0.8, 0, 1, 0.01),
      pitch: slider(0, -12, 12, 0.01),
      spread: slider(0.4, 0, 1, 0.005),
      morph: slider(0.3, 0, 1, 0.005),
      attack: slider(0.35, 0, 1, 0.005),
      decay: slider(0.4, 0, 1, 0.005),
      fold: slider(0.3, 0, 1, 0.005),
      sweep: slider(6, 0, 36, 0.1),
      tilt: slider(0.6, 0, 1, 0.01),
      mod: slider(1, 0, 2, 0.01),
      comp: slider(0.7, 0, 1.5, 0.01),
    },
    kick: {
      name: 'Hit: kick',
      vol: slider(1, 0, 1.5, 0.01),
      tune: slider(0, -12, 12, 0.1),
      dec: slider(0.9, 0.1, 2, 0.01),
      fold: slider(0.6, 0, 2, 0.01),
      spr: slider(0.35, 0, 1, 0.01),
    },
    snare: {
      name: 'Hit: snare',
      vol: slider(0.8, 0, 1.5, 0.01),
      tune: slider(0, -12, 12, 0.1),
      dec: slider(0.45, 0.1, 2, 0.01),
      fold: slider(1.3, 0, 2, 0.01),
      spr: slider(0.7, 0, 1, 0.01),
    },
    hat: {
      name: 'Hit: hat',
      vol: slider(0.5, 0, 1.5, 0.01),
      tune: slider(0, -12, 12, 0.1),
      dec: slider(0.12, 0.05, 2, 0.01),
      fold: slider(0.9, 0, 2, 0.01),
      spr: slider(0.8, 0, 1, 0.01),
    },
    tom: {
      name: 'Hit: tom',
      vol: slider(0.6, 0, 1.5, 0.01),
      tune: slider(0, -12, 12, 0.1),
      dec: slider(0.8, 0.1, 2, 0.01),
      fold: slider(0.8, 0, 2, 0.01),
      spr: slider(0.5, 0, 1, 0.01),
    },
  },
}
const { low, perc } = instruments

// @switches song=loop,song bassMode=skin,liquid,metal bassRange=bass,alto,treble drumMode=lock,skin,liquid,metal drumRange=bass,alto,treble quality=full,lite
// @switchTargets bassMode=low.bia bassRange=low.bia drumMode=perc.bia drumRange=perc.bia
const song = slider(1, 0, 1, 1)
const bassMode = slider(1, 0, 2, 1)
const bassRange = slider(0, 0, 2, 1)
const drumMode = slider(0, 0, 3, 1)
const drumRange = slider(0, 0, 2, 1)
const quality = slider(0, 0, 1, 1)

// @scenes {"dark":{"bassMode":1,"drumMode":0,"low.bia.fold":0.25,"perc.bia.fold":0.3},"metal":{"bassMode":2,"drumMode":3,"low.bia.fold":0.5,"low.bia.spread":0.35,"perc.bia.spread":0.45},"clean":{"bassMode":0,"drumMode":1,"low.bia.fold":0.05,"perc.bia.fold":0.05}}

const TIMELINE = [
  { bars: 8,  name: 'INTRO',  values: { bass: 0, kick: 1, snare: 0, hat: 0, tom: 0 } },
  { bars: 8,  name: 'BUILD',  values: { bass: 1, kick: 1, snare: 0, hat: 1, tom: 0 } },
  { bars: 16, name: 'MAIN',   values: { bass: 1, kick: 1, snare: 1, hat: 1, tom: 1 } },
  { bars: 8,  name: 'BREAK',  values: { bass: 1, kick: 0, snare: 0, hat: 0, tom: 1 } },
  { bars: 16, name: 'MAIN 2', values: { bass: 1, kick: 1, snare: 1, hat: 1, tom: 1 } },
  { bars: 8,  name: 'OUTRO',  values: { bass: 0, kick: 1, snare: 0, hat: 1, tom: 0 } },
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
  { path: 'low.bia.fold',     points: [[0, 0.5], [8, 0.7], [16, 1], [32, 1.9], [40, 0.4], [48, 1], [60, 2.3], [64, 0.7]] },
  { path: 'low.bia.spread',   points: [[0, 1], [16, 1], [24, 1.7], [32, 0.7], [40, 1.2], [48, 1], [56, 1.8], [64, 1]] },
  { path: 'low.bia.morph',    points: [[0, 0.6], [16, 1], [28, 2.2], [32, 1], [44, 0.5], [56, 2.6], [64, 1]] },
  { path: 'low.bia.decay',    points: [[0, 1], [32, 0.7], [40, 1.5], [48, 1], [64, 0.8]] },
  { path: 'perc.bia.fold',    points: [[0, 0.5], [16, 1], [30, 2], [32, 0.6], [48, 1.2], [62, 2.4], [64, 0.8]] },
  { path: 'perc.bia.spread',  points: [[0, 1], [8, 1.3], [24, 0.8], [40, 1.6], [56, 0.9], [64, 1]] },
  { path: 'perc.bia.decay',   points: [[0, 1], [16, 1.3], [32, 0.7], [48, 1.4], [64, 1]] },
  { path: 'perc.bia.attack',  points: [[0, 0.6], [16, 1], [40, 1.8], [48, 1], [64, 0.6]] },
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

// slow bipolar modulators, each instance gets its own time scale
const lfoSet = (a) => ({
  spread: sine.range(-1, 1).slow(11 * a),
  morph: perlin.range(-1, 1).slow(5 * a),
  fold: tri.range(-1, 1).slow(9 * a),
  decay: sine.range(-1, 1).slow(13 * a),
  attack: perlin.range(-1, 1).slow(3 * a),
  pitch: sine.range(-1, 1).slow(23 * a),
})
const DEPTH = { spread: 0.3, morph: 0.35, fold: 0.3, decay: 0.2, attack: 0.25, pitch: 0.2 }
const lfoB = lfoSet(1)
const lfoD = lfoSet(1.7)

// effective knob = automation * knob + lfo * mod ; signal is kept on the left so it is sampled per hit
const effOf = (p, key, path, lfo) =>
  lfo[key].mul(p.mod).mul(DEPTH[key])
    .add(rand.range(-1, 1).mul(0.04).mul(p.mod))
    .add(autoOr(path + '.' + key).mul(p[key]))
    .fmap((v) => clamp(v))

// one BIA voice. notes: numeric midi pattern, gain: pattern, h: optional per-hit offsets
const biaVoice = ({ p, path, lfo, mode, range, notes: rawNotes, gain, live, h }) => {
  // silent hits (timeline off / muted) are dropped before any voice is created
  const notes = live ? rawNotes.mask(live.fmap((v) => v > 0.001)) : rawNotes
  const one = pure(1)
  const zero = pure(0)
  const E = (key) => effOf(p, key, path, lfo)
  const spread = E('spread').add(h ? h.spr : zero).fmap((v) => clamp(v))
  const morph = E('morph')
  const attack = E('attack')
  const decSec = E('decay').fmap((v) => 0.03 * Math.pow(150, v)).mul(h ? h.dec : one)
  const foldK = E('fold').mul(h ? h.fold : one).fmap((v) => v * v * 8)
  // fold level compensation (comp = how much of the measured rise is taken back)
  const dvol = foldK.fmap(compDb).mul(p.comp).fmap((db) => 0.8 * Math.pow(10, -db / 20))
  const pitch = lfo.pitch.mul(p.mod).mul(DEPTH.pitch).add(p.pitch).add(range).add(h ? h.tune : zero)
  const pn = notes.add(pitch)
  const liq = mode.fmap((v) => (v === 1 ? 1 : 0))
  const sweep = liq.mul(p.sweep).mul(h ? h.sw : 1)
  const clipOf = (d) => d.fmap((x) => Math.max(1, x / STEP + 0.3))

  const layers = []
  for (let k = 0; k < NOSC; k++) {
    const off = spread.fmap((sp) => 12 * Math.log2(1 + k * 2 * sp))
    const dk = decSec.mul(p.tilt.fmap((t) => 1 / (1 + t * k * 0.9)))
    layers.push(
      pn.add(off).note().s('sine')
        .fmi(morph.mul(2.2))
        .attack(0.001).decay(dk).sustain(0).release(0.03)
        .clip(clipOf(dk))
        .penv(sweep).pattack(0.001).pdecay(dk.mul(0.35)).psustain(0)
        .distort(foldK).distortvol(dvol).distorttype('fold')
        .gain(OSC_W[k]).postgain(gain)
        .mask(mode.fmap((v) => v < 2))
        .mask(quality.fmap((q) => q === 0 || k < 3))
    )
  }

  // noise oscillator = the ATTACK knob (click / burst), also goes through the folder
  const nzDec = attack.fmap((a) => 0.004 + a * 0.05).add(decSec.mul(h && h.noisy ? 0.25 : 0.06))
  const ncut = pn.fmap((n) => clamp(8.18 * Math.pow(2, n / 12) * 2, 250, 9000))
  const noise = pn.note().s('white')
    .attack(0.0005).decay(nzDec).sustain(0).release(0.01)
    .clip(clipOf(nzDec))
    .hpf(ncut)
    .distort(foldK).distortvol(dvol).distorttype('fold')
    .gain(attack.mul(0.8)).postgain(gain)

  // METAL: partials modulate each other, ratios follow spread
  const r = (k) => spread.fmap((sp) => 1 + k * 2 * sp)
  const metal = pn.note().s('sine')
    .fmi(morph.mul(2.2).add(0.4)).fmh(r(1))
    .fmi2(morph.mul(1.5)).fmh2(r(2))
    .fmi3(morph.mul(1.0)).fmh3(r(3))
    .fmi4(morph.mul(0.6)).fmh4(r(4))
    .fmattack(0.001).fmdecay(decSec.mul(0.5)).fmsustain(0.15)
    .attack(0.001).decay(decSec).sustain(0).release(0.03)
    .clip(clipOf(decSec))
    .distort(foldK).distortvol(dvol).distorttype('fold')
    .gain(1).postgain(gain.mul(1.1))
    .mask(mode.fmap((v) => v === 2))

  return stack(...layers, noise, metal)
}

// ---------------- instance 1: bass ----------------
const bRange = bassRange.fmap((v) => v * 24)
const bassNotes = deg("<0 0 3 0 5 0 1 3>*16", 28)
const bassGate = "<x(5,16) x(7,16,2) x(5,16,5) x(9,16,1)>"

$: biaVoice({
  p: low.bia, path: 'low.bia', lfo: lfoB,
  mode: bassMode.fmap((v) => v), range: bRange,
  notes: bassNotes.struct(bassGate),
  gain: low.bia.vol.mul(tlOr('bass')).mul(GAIN),
  live: low.bia.vol.mul(tlOr('bass')),
  h: null,
}).velocity("1 .6 .8 .5 .9 .6 .7 .55")

// ---------------- instance 2: drums ----------------
const dMode = (lock) => drumMode.fmap((v) => (v === 0 ? lock : v - 1))
const dRange = drumRange.fmap((v) => v * 24)

const hit = (key, def, notes, gate, vel) => {
  const q = perc[key]
  return biaVoice({
    p: perc.bia, path: 'perc.bia', lfo: lfoD,
    mode: dMode(def.mode), range: dRange,
    notes: notes.struct(gate),
    gain: perc.bia.vol.mul(q.vol).mul(tlOr(key)).mul(GAIN),
    live: perc.bia.vol.mul(q.vol).mul(tlOr(key)),
    h: { tune: q.tune, dec: q.dec, fold: q.fold, spr: q.spr.sub(0.5), sw: def.sw, noisy: def.noisy },
  }).velocity(vel)
}

// mode lock: 0 skin, 1 liquid, 2 metal
const KICK = { mode: 1, sw: 3, noisy: false }
const SNARE = { mode: 2, sw: 1, noisy: true }
const HAT = { mode: 2, sw: 0, noisy: true }
const TOM = { mode: 1, sw: 2, noisy: false }

$: stack(
  hit('kick', KICK, pure(31), "x(4,16)", "1"),
  hit('kick', KICK, pure(31), "x(2,16,<3 6 11 2>)", ".4"),
  hit('snare', SNARE, pure(50), "x(2,16,4)", "1"),
  hit('snare', SNARE, pure(50), "x(3,16,<0 5 2 7>)", ".3"),
  hit('hat', HAT, pure(83), "x(11,16,<0 3 1 5>)", "0.9 .45 .7 .4"),
  hit('tom', TOM, deg("<0 3 5 7 2 4 6>*16", 45), "x(<3 5 3 7>,16,<0 2 5>)", ".8 .6 .9 .5"),
)
