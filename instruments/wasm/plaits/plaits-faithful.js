// SYNTHESIS · PLAITS — FAITHFUL (panel only)
// The real Plaits DSP: all 24 engines from the MIT wasm in web/plaits.wasm,
// driven by the custom `s('plaits')` source in web/plaits.js. Unlike the Kabel
// engine this is not stock strudel.cc compatible — the panel registers the
// source and the worklet. See docs/PLAITS.md.

setcpm(120 / 4)

const UI = {
  switches: {
    engine: [
      'virtual analog VCF', 'phase distortion', 'six-op FM 1', 'six-op FM 2',
      'six-op FM 3', 'wave terrain', 'string machine', 'chiptune',
      'virtual analog', 'waveshaping', 'FM', 'grain',
      'additive', 'wavetable', 'chord', 'speech',
      'swarm', 'noise', 'particle', 'string',
      'modal', 'bass drum', 'snare drum', 'hi-hat',
    ],
  },
  voice: { target: 'plaits.voice', switches: ['engine'] },
}

const engine = slider(0, 0, 23, 1)

const instruments = {
  plaits: {
    name: 'PLAITS',
    voice: {
      name: 'Engine',
      vol: slider(0.6, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      harmonics: slider(0.5, 0, 1, 0.01),
      timbre: slider(0.5, 0, 1, 0.01),
      morph: slider(0.5, 0, 1, 0.01),
      decay: slider(0.5, 0, 1, 0.01),
      lpg: slider(0.5, 0, 1, 0.01),
      aux: slider(0, 0, 1, 0.01),
      cut: slider(6000, 50, 12000, 50),
      res: slider(1, 0, 20, 0.1),
      room: slider(0.2, 0, 1, 0.01),
      delay: slider(0.1, 0, 1, 0.01),
    },
  },
}
const { plaits } = instruments
const v = plaits.voice

const MEL = m('<[a1 c2 e2 g2 a2 g2 e2 c2] [a1 c2 e2 g2 a2 g2 e2 d2] [f1 a1 c2 e2 g2 e2 c2 a1] [g1 b1 d2 f2 a2 f2 d2 b1]>')

$: note(MEL.add(v.root))
  .s('plaits')
  .engine(engine)
  .harmonics(v.harmonics)
  .timbre(v.timbre)
  .morph(v.morph)
  .decay(v.decay)
  .lpg(v.lpg)
  .aux(v.aux)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol)
  .label('plaits.faithful')
