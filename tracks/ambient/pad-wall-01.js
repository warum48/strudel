// AMBIENT · PAD WALL 01 — deep drone pad on the proven recipe
// Native supersaw WALL (the two low voices, octave-down + centre) + a clean
// sine/triangle organ bed + a sine sub, all on long overlapping notes (coprime
// slots) into one shared reverb. No noise, grains or clicks: a continuous
// drone you can open up with the wall filter / drive / bed sliders.
//
// Material: D-major pentatonic (D E F# A B). Voice slots are coprime so the
// stack never repeats audibly and no two voices change together.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

const UI = {}

const instruments = {
  wall: {
    name: 'Wall (supersaw)',
    voice: {
      vol: slider(0.1, 0, 0.4, 0.005),
      cut: slider(1100, 50, 5000, 20),
      lpq: slider(2, 0, 12, 0.1),
      drive: slider(1.6, 0, 8, 0.1),
      trim: slider(1, 0.2, 1.6, 0.01),
      att: slider(5, 0.5, 12, 0.1),
      rel: slider(8, 1, 16, 0.1),
    },
  },
  bed: {
    name: 'Organ bed',
    voice: {
      vol: slider(0.07, 0, 0.3, 0.005),
      cut: slider(2200, 50, 8000, 50),
      att: slider(3, 0.2, 10, 0.1),
      rel: slider(8, 1, 16, 0.1),
    },
  },
  sub: {
    name: 'Sub',
    voice: {
      vol: slider(0.38, 0, 1, 0.01),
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
const verb = slider(0.8, 0, 1.2, 0.01)

// Soft-knee make-up for the fold drive (same as the fennesz original).
const foldComp = (d) => d.fmap((a) => 1 / (1 + (3 * a) / (a + 3)))

// Voice = [notes, slot length in bars], coprime slots -> never repeats audibly.
const VOICES = [
  ['d3 b2 e3 f#3 d3', 10],
  ['f#3 e3 b3 d4 a3 f#3', 7],
  ['b3 d4 f#4 e4 d4 b3 e4', 9],
  ['f#4 b4 e4 d5 f#4', 13],
  ['e5 d5 f#5 b4 e5 f#5', 11],
]
const ROOTS = ['d1', 'b1', 'e1', 'b1', 'd1'] // 12 bars each

const voiceLoop = (v) => note(m('<' + v[0] + '>').slow(v[1]))
const rootLoop = () => note(m('<' + ROOTS.join(' ') + '>').slow(12))
const VO = VOICES.map(voiceLoop)
const ROOT = rootLoop()

// WALL - native supersaw on the three low voices; slow filter env blooms
// inside the note, then fold. Long attack/release, shared reverb.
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

// ORGAN BED - clean partials of the five voices: harmonic anchor, not driven.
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

// SUB - sine root, 12-bar slots, long crossfades.
$: stack(
  ROOT.s('sine').gain(sub.voice.vol),
  ROOT.ctranspose(12).s('sine').gain(sub.voice.vol.mul(0.3)),
)
  .attack(6).sustain(1).release(8)
  .lpf(sub.voice.cut)
  .pan(0.5)
  .orbit(1).label('pad.sub')
