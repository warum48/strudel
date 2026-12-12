// SYNTHESIS · PLAITS DRUMS LAB
// Plaits-inspired drum models (Kick / Snare / Hat), one model at a time.
// Native approximations for now; see docs/PLAITS.md for the full port plan.

setcpm(120 / 4)

const UI = {
  switches: {
    model: ['kick', 'snare', 'hat'],
  },
  voice: {
    target: 'plaits.voice',
    switches: ['model'],
  },
}

const model = slider(0, 0, 2, 1)

const instruments = {
  plaits: {
    name: 'Plaits Drums',
    voice: {
      name: 'Model',
      vol: slider(0.55, 0, 1, 0.01),
      attack: slider(0.001, 0.001, 0.2, 0.001),
      decay: slider(0.25, 0.01, 1.5, 0.01),
      cut: slider(5000, 50, 9000, 50),
      res: slider(1, 0, 20, 0.1),
      room: slider(0.12, 0, 1, 0.01),
      delay: slider(0.05, 0, 1, 0.01),
      harmonics: slider(0.4, 0, 1, 0.01),
      timbre: slider(0.5, 0, 1, 0.01),
      morph: slider(0.5, 0, 1, 0.01),
    },
  },
}
const { plaits } = instruments
const v = plaits.voice
const PICK = (i) => model.fmap((x) => (x === i ? 1 : 0))

$: note(m('c1*4'))
  .s('sine')
  .penv(v.harmonics.mul(36).add(6))
  .pdec(0.04)
  .attack(v.attack).decay(v.decay)
  .shape(v.timbre.mul(0.25))
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(0.9))
  .mask(PICK(0))
  .label('plaits.kick')

$: note(m('~ c2 ~ c2'))
  .s('white')
  .hpf(v.harmonics.mul(2000).add(400))
  .lpf(v.morph.mul(6000).add(1200))
  .attack(v.attack).decay(v.decay.mul(0.5))
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(0.55))
  .mask(PICK(1))
  .label('plaits.snare')

$: note(m('c3*16'))
  .s('white')
  .hpf(v.timbre.mul(6000).add(3000))
  .lpf(v.cut)
  .attack(v.attack).decay(v.decay.mul(0.18).add(0.02))
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(0.35))
  .mask(PICK(2))
  .label('plaits.hat')
