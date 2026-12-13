// SYNTHESIS · PLAITS ENGINE — INSERT TEMPLATE
// Minimal copy-paste starter for the Plaits-style Kabel engine: one voice and
// one lane. The canonical engine and its per-model gain table live in
// `tracks/synthesis/plaits-engine.js` — keep PLAITS_SRC in sync when a branch
// changes. Insert contract and model indices: docs/PLAITS.md.

setcpm(120 / 4)

const PLAITS_SRC = [
  '(',
  '  pat[3] === 0',
  '    ? sine(sFreq).mul(1-pat[1]).add(zaw(sFreq*(1+pat[0]*0.05)).mul(pat[1])).add(sine(sFreq*0.5).mul(pat[2]*0.5)).mix(1)',
  '    : pat[3] === 1',
  '    ? sine([sFreq, sFreq*2, sFreq*3, sFreq*4, sFreq*5]).mul([1, pat[0]*.6, pat[0]*.4, pat[0]*.25, pat[0]*.15]).mix(1)',
  '    : pat[3] === 2',
  '    ? noise().mul(.12).add(sine(sFreq).mul(.2)).mix(1)',
  '    : pat[3] === 3',
  '    ? sine(sFreq, 0, sine(sFreq*(1+pat[2]*4)).mul(pat[0]*4)).mul(.5)',
  '    : pat[3] === 4',
  '    ? sine([sFreq, sFreq*1.25, sFreq*1.5]).mul(1/3).mix(1)',
  '    : pat[3] === 5',
  '    ? zaw([sFreq, sFreq*(1+pat[0]*.01), sFreq*(1-pat[0]*.01), sFreq*1.005, sFreq*0.995]).mix(1).mul(.3)',
  '    : pat[3] === 6',
  '    ? pulse(sFreq, 0.25 + pat[1]*0.5).mul(.5)',
  '    : pat[3] === 7',
  '    ? zaw(sFreq).add(zaw(sFreq*(1+pat[0]*.02))).mix(1).lpf(200 + pat[1]*6000).mul(.4)',
  '    : pat[3] === 8',
  '    ? zaw(sFreq).add(zaw(sFreq*1.005)).add(zaw(sFreq*0.995)).mix(1).mul(.33)',
  '    : pat[3] === 9',
  '    ? zaw(sFreq).fold(1 + pat[1]*6).mul(.4)',
  '    : pat[3] === 10',
  '    ? sine(sGate.adsr(0, .05, 0, .05).mul(pat[0]*120).add(sFreq)).mul(.8)',
  '    : pat[3] === 11',
  '    ? noise().hpf(800).mul(.5).add(sine(sFreq*1.5).mul(.3))',
  '    : pat[3] === 12',
  '    ? noise().hpf(7000).mul(1.2)',
  '    : pat[3] === 13',
  '    ? sine([sFreq, sFreq*2, sFreq*3, sFreq*4, sFreq*5, sFreq*6]).mul([1, pat[1]*.8, pat[1]*.6, pat[2]*.4, pat[2]*.3, pat[2]*.2]).mix(1).mul(.5)',
  '    : pat[3] === 14',
  '    ? sine(sFreq).mul(dust(pat[1]*80).lag(.03)).mul(2.5).add(sine(sFreq).mul(.12))',
  '    : pat[3] === 15',
  '    ? zaw(sFreq).bpf(sFreq*(2+pat[0]*4), 8).add(zaw(sFreq).bpf(sFreq*(6+pat[1]*8), 8)).mul(4).add(zaw(sFreq).mul(.15))',
  '    : pat[3] === 16',
  '    ? noise().mul(dust(pat[1]*80).lag(.03)).mul(6).add(noise().hpf(1500).mul(.5))',
  '    : pat[3] === 17',
  '    ? bpf(noise(), sFreq*(1+pat[0]*.5), 25).add(bpf(noise(), sFreq*(2+pat[1]*2), 25)).mul(.6)',
  '    : pat[3] === 18',
  '    ? zaw(sFreq).apply(x => zaw(sFreq*(1.3+pat[0]*0.4)).apply(y => sin(x.mul(2+pat[1]*3).add(y.mul(1+pat[2]*3))).mul(.5)))',
  '    : pat[3] === 19',
  '    ? sine(sFreq).apply(x => sin(x.mul(1 + pat[1]*4)).mul(.5))',
  '    : pat[3] === 20',
  '    ? sine(sFreq, 0, sine(sFreq*(1+pat[2]*4)).mul(pat[0]*4)).mul(.5)',
  '    : pat[3] === 21',
  '    ? sine(sFreq, 0, sine(sFreq*(1.5+pat[2]*4)).mul(pat[0]*4)).mul(.5)',
  '    : pat[3] === 22',
  '    ? sine(sFreq, 0, sine(sFreq*(2+pat[2]*4)).mul(pat[0]*4)).mul(.5)',
  '    : zaw([sFreq, sFreq*1.003, sFreq*0.997, sFreq*1.007, sFreq*0.993]).mix(1).mul(.25)',
  ').apply(x => x',
  '  .mul(sGate.adsr(0.002, pat[4], 0, pat[4]))',
  '  .fold(pat[5]*6)',
  '  .mul([1.4, 1.2, 4.7, 2.1, 1.9, 1.4, 1.5, 2.6, 1.7, 3.2, 1.3, 3.3, 4.2, 1.8, 8.7, 1.1, 10, 1.1, 2.1, 2.3, 2.1, 2.1, 2.1, 1.5][pat[3]])',
  ').out()',
].join('\n')

const UI = {
  switches: {
    model: ['va', 'additive', 'noise', 'fm', 'chord', 'swarm', 'pulse', 'vcf', 'string', 'wave', 'kick', 'snare', 'hat', 'wavetable', 'grain', 'speech', 'particle', 'modal', 'terrain', 'phase', 'sixA', 'sixB', 'sixC', 'stringmachine'],
  },
  voice: {
    target: 'plaits.voice',
    switches: ['model'],
  },
}

const model = slider(0, 0, 23, 1)

const instruments = {
  plaits: {
    name: 'Plaits Engine',
    voice: {
      name: 'Engine',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      decay: slider(0.3, 0.01, 1.5, 0.01),
      fold: slider(0.2, 0, 1, 0.01),
      harmonics: slider(0.5, 0, 1, 0.01),
      timbre: slider(0.5, 0, 1, 0.01),
      morph: slider(0.5, 0, 1, 0.01),
      cut: slider(2600, 50, 9000, 50),
      res: slider(1, 0, 20, 0.1),
      room: slider(0.15, 0, 1, 0.01),
      delay: slider(0.1, 0, 1, 0.01),
    },
  },
}
const { plaits } = instruments
const v = plaits.voice
const TRIM = 0.7

// Short arpeggio on the current model. Replace with your own melody.
$: note(m('a2 c3 e3 a3 g3 e3 c3 e3').add(v.root))
  .worklet(PLAITS_SRC, v.harmonics, v.timbre, v.morph, model, v.decay, v.fold)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .label('plaits.voice')
