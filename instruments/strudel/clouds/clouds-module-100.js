// CLOUDS 01 - imitation of the Mutable Instruments Clouds granular processor
// 100 BPM - native arrange - sample source + dry input lane + grain cloud
//
// How it maps onto the real module (stock Strudel cannot tap another lane's
// audio, so the 'input' is a sample that loops through the module):
//   INPUT   dry lane = the source sample stretched over BUF bars, always looping.
//           Grains read from the very same loop, so position is 'time ago'.
//   POSITION  where in the last WINF*BUF bars the grains are read from.
//   SIZE      grain length, 12 ms .. ~1 s (exponential).
//   PITCH     +-2 octaves (slider 0..48, 24 = no shift - no negative literals).
//   DENSITY   noon (0.5) = no grains; left = random firing, right = regular.
//   TEXTURE   left half: grain window rect -> smooth; right half: diffusion
//             (random position / pitch / pan scatter) rising to the max.
//   BLEND     dry/wet crossfade (equal power); SPREAD stereo scatter;
//             FEEDBACK wet regeneration (delay loop); REVERB wet amount.
//   FREEZE    live = read head follows the input; freeze = the window is held
//             at 'freeze at' and Position scans inside it.
//   MODE      0 grain, 1 pitch-shifter / time-stretcher (regular overlap, no
//             jitter), 2 looping delay (one grain per Size), 3 spectral
//             (band-passed grains at random centres).
//   QUALITY   0 16-bit stereo, 1 16-bit mono, 2 8-bit stereo, 3 8-bit mono.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms
const CPS = BPM / 240 // cycles per second, same as setcpm(BPM / 4)
const GRID = 48 // grain trigger slots per bar (max ~20 grains/s at 100 BPM)
const BUF = 2 // bars the source sample is stretched over (the input buffer)
const WINF = 0.5 // position range as a fraction of the buffer (1 bar of 2)

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

// -- UI manifest --------------------------------------------------
const UI = {
  switches: {
    src: ['pad', 'arpy', 'moog', 'wind'],
    mode: ['grain', 'stretch', 'loop', 'spectral'],
    quality: ['16 st', '16 mono', '8 st', '8 mono'],
    freeze: ['live', 'freeze'],
  },
  switchTargets: {
    src: 'clouds.cl',
    mode: 'clouds.cl',
    quality: 'clouds.cl',
    freeze: 'clouds.cl',
  },
  scenes: {
    cloud: { mode: 0, 'clouds.cl.dens': 0.78, 'clouds.cl.size': 0.45, 'clouds.cl.tex': 0.55, 'clouds.cl.blend': 0.7, 'clouds.cl.fb': 0.25, freeze: 0 },
    shimmer: { mode: 1, 'clouds.cl.dens': 0.9, 'clouds.cl.size': 0.6, 'clouds.cl.pitch': 36, 'clouds.cl.tex': 0.4, 'clouds.cl.blend': 0.6, 'clouds.cl.fb': 0.55, freeze: 0 },
    looper: { mode: 2, 'clouds.cl.size': 0.8, 'clouds.cl.pos': 0.4, 'clouds.cl.blend': 0.85, 'clouds.cl.fb': 0.5, freeze: 0 },
    spectral: { mode: 3, 'clouds.cl.dens': 0.85, 'clouds.cl.size': 0.35, 'clouds.cl.tex': 0.75, 'clouds.cl.blend': 0.9, freeze: 0 },
    frozen: { mode: 0, 'clouds.cl.dens': 0.82, 'clouds.cl.size': 0.7, 'clouds.cl.tex': 0.85, 'clouds.cl.blend': 1, 'clouds.cl.fb': 0.4, freeze: 1 },
  },
}

// -- switches (top-level, min 0, step 1) --------------------------
const src = slider(0, 0, 3, 1)
const mode = slider(0, 0, 3, 1)
const quality = slider(0, 0, 3, 1)
const freeze = slider(0, 0, 1, 1)

// -- mixer --------------------------------------------------------
const instruments = {
  clouds: {
    name: 'Clouds',
    cl: {
      name: 'Clouds',
      vol: slider(1, 0, 2, 0.01), // IN GAIN
      pos: slider(0.35, 0, 1, 0.01), // POSITION
      size: slider(0.45, 0, 1, 0.01), // SIZE
      pitch: slider(24, 0, 48, 0.1), // PITCH, 24 = 0 st, 0 = -2 oct, 48 = +2 oct
      dens: slider(0.78, 0, 1, 0.01), // DENSITY, 0.5 = off, <0.5 random, >0.5 regular
      tex: slider(0.55, 0, 1, 0.01), // TEXTURE
      blend: slider(0.7, 0, 1, 0.01), // BLEND dry -> wet
      spread: slider(0.6, 0, 1, 0.01), // SPREAD
      fb: slider(0.25, 0, 1, 0.01), // FEEDBACK
      rev: slider(0.35, 0, 1, 0.01), // REVERB
      freezeAt: slider(0.3, 0, 1, 0.01), // where the frozen window sits
      fbtime: slider(0.375, 0.05, 1.5, 0.005), // feedback loop time, seconds
      cut: slider(12000, 50, 16000, 100), // tone LPF on the wet signal
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(3.5, 1, 8, 0.1),
    },
  },
}
const { clouds, fx } = instruments
const cl = clouds.cl

// -- form: 32 bars (all multiples of BUF, so the read head stays in sync) --
const AUTOMATION = [
  { path: 'clouds.cl.pos', points: [['CLOUD', 0, 0.5], ['CLOUD', 12, 1.4], ['CLOUD', 24, 0.7], ['OUTRO', 0, 1]] },
  { path: 'clouds.cl.size', points: [['CLOUD', 0, 0.8], ['CLOUD', 16, 1.3], ['CLOUD', 24, 1], ['OUTRO', 0, 1.2]] },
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

// -- Clouds engine: pure functions, then patterns built from the sliders --
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const SRC_NAMES = ['pad', 'arpy', 'moog', 'wind']

// density -> fraction of grid slots that fire (0 at noon)
const rateOf = (d, md) => {
  if (md === 1) return 0.3 + 0.7 * d // stretch: always on, density = overlap
  const r = Math.abs(d - 0.5) * 2
  return r < 0.04 ? 0 : r
}
const isRandom = (d, md) => md !== 1 && d < 0.5

// does grid slot t (in bars) fire a grain? u is a random number 0..1
const fireOf = (t, d, u, md, S) => {
  const i = Math.round(t * GRID)
  if (md === 2) {
    const K = Math.max(1, Math.round(S * CPS * GRID)) // one grain per Size
    return i % K === 0
  }
  const r = rateOf(d, md)
  if (r <= 0) return false
  if (isRandom(d, md)) return u < r
  return Math.floor((i + 1) * r) > Math.floor(i * r) // regular, even spacing
}
// lane id: 0 silent, 1 clean, 2 lo-fi (8 bit), 3 spectral
const laneOf = (go, md, q) => (!go ? 0 : md === 3 ? 3 : q >= 2 ? 2 : 1)

// one grid step per hap, value = its start time in bars
const GRIDT = m('1*' + GRID).withHap((h) => h.withValue(() => h.whole.begin.valueOf()))
const T = signal((t) => t)
const R = (k) => rand.early(k) // decorrelated random streams
const MD = mode.fmap((v) => Math.round(v))
const QL = quality.fmap((v) => Math.round(v))
const FZ = freeze.fmap((v) => (v >= 0.5 ? 1 : 0))

const cloudsLane = (v, autoAt) => {
  const POS = cl.pos.mul(autoAt('clouds.cl.pos')).fmap((x) => clamp(x, 0, 1))
  const SIZE = cl.size.mul(autoAt('clouds.cl.size')).fmap((x) => clamp(x, 0, 1))
  const SEC = SIZE.fmap((z) => 0.012 * Math.pow(80, z)) // grain length, seconds
  const EDGE = cl.tex.fmap((x) => 0.01 + 0.47 * clamp(x * 2, 0, 1)) // window edge fraction
  // diffusion: scatter grows over the right half of TEXTURE; stretch/loop stay tight
  const JIT = cl.tex.fmap((x) => (md) => (md === 1 || md === 2 ? 0.03 : 0.04 + 0.96 * clamp((x - 0.5) * 2, 0, 1))).appLeft(MD)

  const TRIG = GRIDT
    .fmap((t) => (d) => (u) => (md) => (S) => (q) => laneOf(fireOf(t, d, u, md, S), md, q))
    .appLeft(cl.dens).appLeft(R(0.31)).appLeft(MD).appLeft(SEC).appLeft(QL)

  // overlap compensation: more simultaneous grains -> each one quieter
  const NORM = cl.dens.fmap((d) => (md) => (S) => {
    const ov = md === 2 ? 1 : rateOf(d, md) * GRID * CPS * S
    return 1 / Math.sqrt(Math.max(1, ov))
  }).appLeft(MD).appLeft(SEC)

  const BEGIN = T
    .fmap((t) => (p) => (fz) => (fa) => (j) => (u) => {
      const head = (t / BUF) % 1
      const off = p * WINF
      const base = fz === 1 ? fa + off : head - off
      const b = base + (u - 0.5) * 2 * j * 0.12
      return b - Math.floor(b)
    })
    .appLeft(POS).appLeft(FZ).appLeft(cl.freezeAt).appLeft(JIT).appLeft(R(0.17))

  const SPEED = cl.pitch
    .fmap((semi) => (u) => (j) => (CPS / BUF) * Math.pow(2, (semi - 24) / 12) * (1 + (u - 0.5) * j * 0.08))
    .appLeft(R(0.43)).appLeft(JIT)

  const CLIP = SEC.fmap((S) => (a) => S * (1 - a) * CPS * GRID).appLeft(EDGE)
  const ATT = SEC.fmap((S) => (a) => S * a).appLeft(EDGE)
  const PAN = cl.spread
    .fmap((sp) => (q) => (u) => 0.5 + (u - 0.5) * sp * (q % 2 === 0 ? 1 : 0))
    .appLeft(QL).appLeft(R(0.71))
  const WETG = cl.vol
    .fmap((g) => (b) => (nrm) => (md) => g * Math.sin((b * Math.PI) / 2) * nrm * (md === 3 ? 1.8 : 1))
    .appLeft(cl.blend).appLeft(NORM).appLeft(MD)
  const DRYG = cl.vol.fmap((g) => (b) => g * Math.cos((b * Math.PI) / 2) * 0.8).appLeft(cl.blend)
  const FBSEND = cl.fb.fmap((f) => Math.min(1, f * 1.4))
  const FBBACK = cl.fb.fmap((f) => f * 0.88)
  const SRCN = src.fmap((i) => SRC_NAMES[Math.round(i)] || 'pad')

  // shared grain voice: one hap per fired grid slot
  const grain = (lane) => s(SRCN).struct(TRIG.fmap((id) => id === lane))
    .begin(BEGIN).speed(SPEED).unit('c')
    .clip(CLIP)
    .attack(ATT).decay(0.001).sustain(1).release(ATT)
    .gain(WETG.mul(v.wet))
    .pan(PAN)
    .lpf(cl.cut)
    .delay(FBSEND).delaytime(cl.fbtime).delayfeedback(FBBACK)
    .room(cl.rev).roomsize(fx.reverb.size)

  return stack(
    // INPUT - the dry loop: the source sample stretched over BUF bars.
    s(SRCN).struct(m('x')).speed(CPS / BUF).unit('c').slow(BUF)
      .gain(DRYG.mul(v.dry))
      .room(cl.rev.mul(0.5)).roomsize(fx.reverb.size),

    // GRAINS - clean (quality 0/1)
    grain(1),

    // GRAINS - lo-fi (quality 2/3): 8 bit crush, ~20 worklets/s at most
    grain(2).crush(8),

    // GRAINS - spectral mode: random band-pass centre per grain, tex = resonance
    grain(3)
      .bpf(R(0.59).fmap((u) => 150 * Math.pow(2, u * 5)))
      .bpq(cl.tex.fmap((x) => 1.5 + x * 14)),
  )
}

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- native arrange: one scene per section ------------------------
const SCENE_DEFAULTS = { dry: 0, wet: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back.
  const autoAt = (path) => autoCurve(path).early(start)
  return cloudsLane(v, autoAt).filter(audible)
}

const FORM = [
  { name: 'INTRO', bars: 4, values: { dry: 1, wet: 0 } },
  { name: 'CLOUD', bars: 24, values: { dry: 1, wet: 1 } },
  { name: 'OUTRO', bars: 4, values: { dry: 0, wet: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))

/*
Приближения.

Режимы stretch, loop и spectral — похожие по смыслу трактовки, а не точные алгоритмы Clouds.
Spectral — это зёрна через случайный bandpass, а не настоящая спектральная обработка.
Freeze не «запоминает» текущий момент, а переходит к позиции freezeAt. */