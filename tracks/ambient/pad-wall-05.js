// AMBIENT · PAD WALL 05 — drone with a LIVE cutoff
//
// Why this one retriggers often: in Strudel a control value (cutoff, gain,
// drive...) is sampled at the moment a note STARTS. A note that lasts 7–13
// bars (like pad-wall-01..04) keeps its old cutoff for up to a minute, so
// dragging the slider seems to do nothing. Here every voice re-triggers every
// 1–3 bars (4–12 s) while a long attack/release overlaps the notes, so the
// pad stays continuous and the `cut` slider is heard within ~one slot.
//
// Same proven recipe otherwise: supersaw wall + sine/triangle organ bed + sub
// into one shared reverb, conservative level budget, no compressor.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

const UI = {}

const instruments = {
  wall: {
    name: 'Wall (supersaw)',
    voice: {
      vol: slider(0.06, 0, 0.2, 0.005),
      cut: slider(1100, 50, 5000, 20),
      lpq: slider(2, 0, 12, 0.1),
      drive: slider(1.2, 0, 6, 0.1),
      trim: slider(0.8, 0.2, 1.6, 0.01),
      att: slider(1.5, 0.2, 6, 0.05),
      rel: slider(4.5, 0.5, 10, 0.1),
    },
  },
  bed: {
    name: 'Organ bed',
    voice: {
      vol: slider(0.04, 0, 0.2, 0.005),
      cut: slider(2200, 50, 8000, 50),
      att: slider(1.5, 0.2, 6, 0.05),
      rel: slider(4.5, 0.5, 10, 0.1),
    },
  },
  sub: {
    name: 'Sub',
    voice: {
      vol: slider(0.28, 0, 0.8, 0.01),
      cut: slider(80, 50, 160, 1),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(6, 1, 8, 0.5),
    },
  },
}
const { wall, bed, sub, fx } = instruments
const verb = slider(0.75, 0, 1.2, 0.01)

const foldComp = (d) => d.fmap((a) => 1 / (1 + (3 * a) / (a + 3)))

// Voice = [notes, slot length in bars]. SHORT slots (1–3 bars) = live controls.
const VOICES = [
  ['d3 b2 e3 f#3 d3', 1],
  ['f#3 e3 b3 d4 a3 f#3', 2],
  ['b3 d4 f#4 e4 d4 b3 e4', 2],
  ['f#4 b4 e4 d5 f#4', 3],
  ['e5 d5 f#5 b4 e5 f#5', 1],
]
const ROOTS = ['d1', 'b1', 'e1', 'b1', 'd1']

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
