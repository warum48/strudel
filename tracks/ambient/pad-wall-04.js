// AMBIENT · PAD WALL 04 — dense, dark drone (D minor)
// The densest of the pad-wall set: five low supersaw voices (octave down +
// four voices) with a quiet high supersaw, the organ bed, a sine shimmer and a
// strong sub. All slow long voices; no fast modulation, no compressor, and
// conservative per-layer gains so the sum stays clean and fat instead of
// clipping into crackle. One shared reverb.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

const UI = {}

const instruments = {
  wall: {
    name: 'Wall (low)',
    voice: {
      vol: slider(0.05, 0, 0.2, 0.005),
      cut: slider(650, 50, 5000, 20),
      lpq: slider(3, 0, 12, 0.1),
      drive: slider(1.1, 0, 6, 0.1),
      trim: slider(0.8, 0.2, 1.6, 0.01),
      att: slider(7, 0.5, 12, 0.1),
      rel: slider(10, 1, 16, 0.1),
    },
  },
  wallHigh: {
    name: 'Wall (high)',
    voice: {
      vol: slider(0.012, 0, 0.08, 0.002),
      cut: slider(1800, 50, 6000, 20),
      att: slider(7, 0.5, 12, 0.1),
      rel: slider(10, 1, 16, 0.1),
    },
  },
  bed: {
    name: 'Organ bed',
    voice: {
      vol: slider(0.038, 0, 0.2, 0.005),
      cut: slider(1600, 50, 8000, 50),
      att: slider(5, 0.2, 10, 0.1),
      rel: slider(10, 1, 16, 0.1),
    },
  },
  shimmer: {
    name: 'Shimmer',
    voice: {
      vol: slider(0.012, 0, 0.08, 0.002),
      att: slider(6, 0.5, 12, 0.1),
      rel: slider(10, 1, 16, 0.1),
    },
  },
  sub: {
    name: 'Sub',
    voice: {
      vol: slider(0.3, 0, 0.8, 0.01),
      cut: slider(75, 50, 160, 1),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(7, 1, 8, 0.5),
    },
  },
}
const { wall, wallHigh, bed, shimmer, sub, fx } = instruments
const verb = slider(0.85, 0, 1.2, 0.01)

const foldComp = (d) => d.fmap((a) => 1 / (1 + (3 * a) / (a + 3)))

// D minor pool (D F A C G); coprime slots.
const VOICES = [
  ['d3 f3 a3 c4 d3', 10],
  ['f3 a3 d4 c4 f3', 7],
  ['a3 c4 d4 f4 a3', 9],
  ['d4 f4 a4 g4 d4', 13],
  ['f5 d5 a4 c5 f5', 11],
]
const ROOTS = ['d1', 'f1', 'a1', 'c2', 'g1'] // 12 bars each

const voiceLoop = (v) => note(m('<' + v[0] + '>').slow(v[1]))
const rootLoop = () => note(m('<' + ROOTS.join(' ') + '>').slow(12))
const VO = VOICES.map(voiceLoop)
const ROOT = rootLoop()

$: stack(VO[0].ctranspose(-12), VO[0], VO[1], VO[2], VO[3]).s('supersaw')
  .gain(wall.voice.vol)
  .attack(wall.voice.att).decay(2).sustain(1).release(wall.voice.rel)
  .hpf(50)
  .lpf(wall.voice.cut).lpq(wall.voice.lpq)
  .lpenv(2).lpa(6).lpd(10).lps(0.4)
  .distort(wall.voice.drive).distorttype('fold')
  .distortvol(foldComp(wall.voice.drive).mul(wall.voice.trim))
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .pan(sine.slow(23).range(0.3, 0.7))
  .orbit(1).label('pad.wall')

$: stack(VO[3].ctranspose(12), VO[4].ctranspose(12)).s('supersaw')
  .gain(wallHigh.voice.vol)
  .attack(wallHigh.voice.att).decay(2).sustain(1).release(wallHigh.voice.rel)
  .hpf(200)
  .lpf(wallHigh.voice.cut).lpq(1)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .pan(sine.slow(19).range(0.35, 0.65))
  .orbit(1).label('pad.wallHigh')

$: stack(
  ...VO.map((p) => stack(
    p.s('sine').gain(bed.voice.vol),
    p.ctranspose(12).s('sine').gain(bed.voice.vol.mul(0.3)),
    p.s('triangle').gain(bed.voice.vol.mul(0.12)),
  )),
)
  .attack(bed.voice.att).sustain(1).release(bed.voice.rel)
  .lpf(bed.voice.cut).lpq(1)
  .chorus(0.3)
  .room(verb.mul(0.8)).roomsize(fx.reverb.size)
  .pan(sine.slow(29).range(0.4, 0.6))
  .orbit(1).label('pad.bed')

$: stack(VO[3].ctranspose(12), VO[4].ctranspose(12)).s('sine')
  .gain(shimmer.voice.vol)
  .attack(shimmer.voice.att).sustain(1).release(shimmer.voice.rel)
  .lpf(4000)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .pan(sine.slow(17).range(0.3, 0.7))
  .orbit(1).label('pad.shimmer')

$: stack(
  ROOT.s('sine').gain(sub.voice.vol),
  ROOT.ctranspose(12).s('sine').gain(sub.voice.vol.mul(0.3)),
)
  .attack(6).sustain(1).release(8)
  .lpf(sub.voice.cut)
  .pan(0.5)
  .orbit(1).label('pad.sub')
