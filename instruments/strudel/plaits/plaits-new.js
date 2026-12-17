// SYNTHESIS · PLAITS NEW MODELS
// Inspired native approximations of Plaits models 0-7 (the "new" engines):
// VCF, Phase Distortion, Six-Op A/B/C, String Machine, Chiptune.
// Wave Terrain (5) is left for a real port. See docs/PLAITS.md.

setcpm(120 / 4)

const UI = {
  switches: {
    model: ['vcf', 'phase', 'sixA', 'sixB', 'sixC', 'string', 'chip'],
  },
  voice: {
    target: 'plaits.voice',
    switches: ['model'],
  },
}

const model = slider(0, 0, 6, 1)

const instruments = {
  plaits: {
    name: 'Plaits New',
    voice: {
      name: 'Model',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      attack: slider(0.005, 0.001, 0.5, 0.001),
      decay: slider(0.2, 0.01, 2, 0.01),
      cut: slider(2600, 50, 9000, 50),
      res: slider(1, 0, 20, 0.1),
      room: slider(0.15, 0, 1, 0.01),
      delay: slider(0.1, 0, 1, 0.01),
      harmonics: slider(0.5, 0, 1, 0.01),
      timbre: slider(0.5, 0, 1, 0.01),
      morph: slider(0.5, 0, 1, 0.01),
    },
  },
}
const { plaits } = instruments
const v = plaits.voice
const PICK = (i) => model.fmap((x) => (x === i ? 1 : 0))
const TRIM = 0.65

const MEL = m('<[a1 c2 e2 g2 a2 g2 e2 c2] [a1 c2 e2 g2 a2 g2 e2 d2] [f1 a1 c2 e2 g2 e2 c2 a1] [g1 b1 d2 f2 a2 f2 d2 b1]>')

$: note(MEL.add(v.root))
  .s('sawtooth').unison(2).detune(v.harmonics.mul(0.4))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut.mul(v.timbre.mul(1.5).add(0.3))).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(0))
  .label('plaits.vcf')

$: note(MEL.add(v.root))
  .s('sine').fmi(v.timbre.mul(6)).fmh(1)
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(1))
  .label('plaits.phase')

$: note(MEL.add(v.root))
  .s('sine')
  .fmi(v.harmonics.mul(24))
  .fmh(v.morph.mul(5).add(1))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(2))
  .label('plaits.sixA')

$: note(MEL.add(v.root))
  .s('sine')
  .fmi(v.harmonics.mul(24))
  .fmh(v.morph.mul(5).add(2))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(3))
  .label('plaits.sixB')

$: note(MEL.add(v.root))
  .s('sine')
  .fmi(v.harmonics.mul(24))
  .fmh(v.morph.mul(5).add(3))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(4))
  .label('plaits.sixC')

$: note(MEL.add(v.root))
  .s('sawtooth').unison(3).detune(v.harmonics.mul(0.5))
  .attack(v.attack.add(0.08)).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM * 0.8))
  .mask(PICK(5))
  .label('plaits.string')

$: note(MEL.add(v.root))
  .s('square')
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(6))
  .label('plaits.chip')
