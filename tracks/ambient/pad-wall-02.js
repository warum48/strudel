// AMBIENT · PAD WALL 02 — darker drone pad on the proven recipe
// Same construction as 01 (native supersaw wall + sine/triangle organ bed +
// sub + reverb, long overlapping notes) but in D minor, lower filter, more
// fold drive and a longer attack: a deep, slow, dark drone.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

const UI = {}

const instruments = {
  wall: {
    name: 'Wall (supersaw)',
    voice: {
      vol: slider(0.1, 0, 0.4, 0.005),
      cut: slider(800, 50, 5000, 20),
      lpq: slider(2.5, 0, 12, 0.1),
      drive: slider(2.2, 0, 8, 0.1),
      trim: slider(1, 0.2, 1.6, 0.01),
      att: slider(6, 0.5, 12, 0.1),
      rel: slider(9, 1, 16, 0.1),
    },
  },
  bed: {
    name: 'Organ bed',
    voice: {
      vol: slider(0.06, 0, 0.3, 0.005),
      cut: slider(1800, 50, 8000, 50),
      att: slider(4, 0.2, 10, 0.1),
      rel: slider(9, 1, 16, 0.1),
    },
  },
  sub: {
    name: 'Sub',
    voice: {
      vol: slider(0.42, 0, 1, 0.01),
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
const { wall, bed, sub, fx } = instruments
const verb = slider(0.85, 0, 1.2, 0.01)

const foldComp = (d) => d.fmap((a) => 1 / (1 + (3 * a) / (a + 3)))

// D minor pool (D F A C G); voice slots coprime.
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

$: stack(VO[0].ctranspose(-12), VO[0], VO[1], VO[2]).s('supersaw')
  .gain(wall.voice.vol)
  .attack(wall.voice.att).decay(2).sustain(1).release(wall.voice.rel)
  .hpf(60)
  .lpf(wall.voice.cut).lpq(wall.voice.lpq)
  .lpenv(2).lpa(6).lpd(10).lps(0.4)
  .distort(wall.voice.drive).distorttype('fold')
  .distortvol(foldComp(wall.voice.drive).mul(wall.voice.trim))
  .compressor('-24:6:10:0.02:0.25')
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .pan(sine.slow(23).range(0.3, 0.7))
  .orbit(1).label('pad.wall')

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

$: stack(
  ROOT.s('sine').gain(sub.voice.vol),
  ROOT.ctranspose(12).s('sine').gain(sub.voice.vol.mul(0.3)),
)
  .attack(6).sustain(1).release(8)
  .lpf(sub.voice.cut)
  .pan(0.5)
  .orbit(1).label('pad.sub')
