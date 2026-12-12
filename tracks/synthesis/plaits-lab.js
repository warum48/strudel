// SYNTHESIS · PLAITS LAB
// One melody, four Plaits-inspired models (Virtual Analog, FM, Additive, Noise).
// This is the working switchboard for the longer Plaits import; see docs/PLAITS.md.
// Models are native Strudel approximations for now, not faithful DSP ports.

setcpm(120 / 4)

const UI = {
  switches: {
    model: ['va', 'fm', 'additive', 'noise', 'chord', 'swarm', 'wave'],
  },
  voice: {
    target: 'plaits.voice',
    switches: ['model'],
  },
}

const model = slider(0, 0, 6, 1)

const instruments = {
  plaits: {
    name: 'Plaits',
    voice: {
      name: 'Model',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      attack: slider(0.005, 0.001, 0.5, 0.001),
      decay: slider(0.2, 0.01, 2, 0.01),
      cut: slider(2400, 50, 9000, 50),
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
const TRIM = 0.7

const MEL = m('<[a1 c2 e2 g2 a2 g2 e2 c2] [a1 c2 e2 g2 a2 g2 e2 d2] [f1 a1 c2 e2 g2 e2 c2 a1] [g1 b1 d2 f2 a2 f2 d2 b1]>')

$: note(MEL.add(v.root))
  .s('sawtooth').unison(2).detune(v.harmonics.mul(0.4))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(0))
  .label('plaits.va')

$: note(MEL.add(v.root))
  .s('sine')
  .fmi(v.harmonics.mul(14).add(0.5))
  .fmh(v.morph.mul(5).add(1))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(1))
  .label('plaits.fm')

$: note(MEL.add(v.root))
  .s('sawtooth')
  .partials(randL(v.harmonics.mul(28).add(4)))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(2))
  .label('plaits.additive')

$: note(MEL.add(v.root))
  .s('white')
  .hpf(v.timbre.mul(4000).add(50))
  .lpf(v.morph.mul(6000).add(400))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(PICK(3))
  .label('plaits.noise')

$: note(MEL.add(v.root).add(m('0,4,7')))
  .s('sawtooth').unison(2).detune(v.timbre.mul(0.3))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM * 0.7))
  .mask(PICK(4))
  .label('plaits.chord')

$: note(MEL.add(v.root))
  .s('sawtooth').unison(7).detune(v.harmonics.mul(0.5))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM * 0.5))
  .mask(PICK(5))
  .label('plaits.swarm')

$: note(MEL.add(v.root))
  .s('sawtooth')
  .partials(randL(v.harmonics.mul(24).add(4)))
  .shape(v.timbre.mul(0.8))
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM * 0.8))
  .mask(PICK(6))
  .label('plaits.wave')
