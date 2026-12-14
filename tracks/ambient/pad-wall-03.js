// AMBIENT · PAD WALL 03 — wide, dense drone pad (A minor pentatonic)
// Density comes from many SLOW layers in different registers, not fast LFOs:
// low supersaw wall + high supersaw wall + sine/triangle organ bed + quiet sine
// shimmer + sub, all on long coprime slots into one reverb. Level budget is
// deliberately conservative (each layer quieter than in 01/02) and there is no
// compressor in the chain, so nothing overloads and nothing turns to crackle.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

const UI = {}

const instruments = {
  wall: {
    name: 'Wall (low)',
    voice: {
      vol: slider(0.055, 0, 0.2, 0.005),
      cut: slider(1100, 50, 5000, 20),
      lpq: slider(2, 0, 12, 0.1),
      drive: slider(1.0, 0, 6, 0.1),
      trim: slider(0.8, 0.2, 1.6, 0.01),
      att: slider(6, 0.5, 12, 0.1),
      rel: slider(9, 1, 16, 0.1),
    },
  },
  wallHigh: {
    name: 'Wall (high)',
    voice: {
      vol: slider(0.015, 0, 0.08, 0.002),
      cut: slider(2200, 50, 6000, 20),
      att: slider(6, 0.5, 12, 0.1),
      rel: slider(9, 1, 16, 0.1),
    },
  },
  bed: {
    name: 'Organ bed',
    voice: {
      vol: slider(0.04, 0, 0.2, 0.005),
      cut: slider(2400, 50, 8000, 50),
      att: slider(4, 0.2, 10, 0.1),
      rel: slider(9, 1, 16, 0.1),
    },
  },
  shimmer: {
    name: 'Shimmer',
    voice: {
      vol: slider(0.015, 0, 0.08, 0.002),
      att: slider(5, 0.5, 12, 0.1),
      rel: slider(9, 1, 16, 0.1),
    },
  },
  sub: {
    name: 'Sub',
    voice: {
      vol: slider(0.26, 0, 0.8, 0.01),
      cut: slider(80, 50, 160, 1),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(6.5, 1, 8, 0.5),
    },
  },
}
const { wall, wallHigh, bed, shimmer, sub, fx } = instruments
const verb = slider(0.8, 0, 1.2, 0.01)

const foldComp = (d) => d.fmap((a) => 1 / (1 + (3 * a) / (a + 3)))

// A minor pentatonic (A C D E G); coprime slots.
const VOICES = [
  ['a2 g2 c3 e3 a2', 10],
  ['e3 c3 g3 a3 d3 e3', 7],
  ['c4 e4 g4 d4 c4 e4', 9],
  ['a4 d5 g4 e5 a4', 13],
  ['g5 e5 d5 a5 e5', 11],
]
const ROOTS = ['a1', 'f1', 'c2', 'g1', 'd2'] // 12 bars each

const voiceLoop = (v) => note(m('<' + v[0] + '>').slow(v[1]))
const rootLoop = () => note(m('<' + ROOTS.join(' ') + '>').slow(12))
const VO = VOICES.map(voiceLoop)
const ROOT = rootLoop()

$: stack(VO[0].ctranspose(-12), VO[0], VO[1], VO[2]).s('supersaw')
  .gain(wall.voice.vol)
  .attack(wall.voice.att).decay(2).sustain(1).release(wall.voice.rel)
  .hpf(60)
  .lpf(wall.voice.cut).lpq(wall.voice.lpq)
  .lpenv(2).lpa(6).lpd(10).lps(0.4)
  .distort(wall.voice.drive).distorttype('fold')
  .distortvol(foldComp(wall.voice.drive).mul(wall.voice.trim))
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .pan(sine.slow(23).range(0.3, 0.7))
  .orbit(1).label('pad.wall')

$: stack(VO[2].ctranspose(12), VO[3], VO[4]).s('supersaw')
  .gain(wallHigh.voice.vol)
  .attack(wallHigh.voice.att).decay(2).sustain(1).release(wallHigh.voice.rel)
  .hpf(180)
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
  .lpf(5000)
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
