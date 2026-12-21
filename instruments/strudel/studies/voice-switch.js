// SYNTHESIS · VOICE SWITCH
// One melody, three instruments: BIA lite (Kabel worklet), saw partials, FM sine.
// The panel's VOICE switch shows only the active voice's knobs; all voices stay
// in the file and are masked, so switching is instant.

setcpm(120 / 4)

const BIA_SRC = [
  '(',
  '  pat[7] === 0',
  '    ? sine([sFreq, sFreq*(1.5 + pat[5]*0.2), sFreq*(2 + pat[5]*0.4), sFreq*(2.5 + pat[5]*0.6), sFreq*(3 + pat[5]*0.8), sFreq*(4 + pat[5])])',
  '        .mul([1, .7+pat[4]*.2, .5+pat[4]*.3, .35+pat[4]*.3, .25+pat[4]*.2, .18+pat[4]*.2])',
  '        .add(zaw([sFreq, sFreq*(1.5 + pat[5]*0.2), sFreq*(2 + pat[5]*0.4), sFreq*(2.5 + pat[5]*0.6), sFreq*(3 + pat[5]*0.8), sFreq*(4 + pat[5])]).mul(pat[2]))',
  '        .mix(1)',
  '    : pat[7] === 1',
  '    ? sGate.adsr(0, .05, 0, .05).mul(pat[8]).add(1).mul(sFreq).apply(f =>',
  '        sine([f, f.mul(1.5), f.mul(2), f.mul(2.5), f.mul(3), f.mul(4)])',
  '          .mul([1, .7, .5, .35, .25, .18])',
  '          .add(zaw([f, f.mul(1.5), f.mul(2), f.mul(2.5), f.mul(3), f.mul(4)]).mul(pat[2]))',
  '          .mix(1)',
  '      )',
  '    : sine([sFreq, sFreq*1.5, sFreq*2])',
  '        .add(sine([sFreq*2, sFreq*3, sFreq*4]).mul(1 + pat[2]*4 + pat[4]*2))',
  '        .mix(1)',
  ').apply(x => x',
  '  .mul(sGate.adsr(pat[0], pat[1], 0, pat[1]))',
  '  .add(noise().mul(pat[6]).mul(sGate.adsr(pat[0], .05, 0, .05)))',
  '  .mul(0.2)',
  '  .fold(pat[3]*8)',
  '  .mul(0.35)',
  ').out()',
].join('\n')

const UI = {
  switches: {
    voice: ['bia', 'saw', 'fm'],
    biaMode: ['skin', 'liquid', 'metal'],
    biaRange: ['bass', 'alto', 'treble'],
  },
  switchTargets: {
    voice: 'lead.voice',
  },
  voice: {
    switch: 'voice',
    labels: ['bia', 'saw', 'fm'],
    target: 'lead.voice',
    common: ['vol', 'root', 'attack', 'decay', 'cut', 'res', 'room', 'delay'],
    params: {
      bia: ['morph', 'fold', 'harm', 'spread', 'noise', 'penv'],
      saw: ['partials', 'detune'],
      fm: ['fm', 'ratio'],
    },
    switches: {
      bia: ['biaMode', 'biaRange'],
      saw: [],
      fm: [],
    },
  },
}

const voice = slider(0, 0, 2, 1)
const biaMode = slider(0, 0, 2, 1)
const biaRange = slider(1, 0, 2, 1)

const instruments = {
  lead: {
    name: 'Lead',
    voice: {
      name: 'Voice',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      attack: slider(0.005, 0.001, 0.5, 0.001),
      decay: slider(0.2, 0.01, 2, 0.01),
      cut: slider(2400, 50, 9000, 50),
      res: slider(1, 0, 20, 0.1),
      room: slider(0.15, 0, 1, 0.01),
      delay: slider(0.1, 0, 1, 0.01),
      morph: slider(0.55, 0, 1, 0.01),
      fold: slider(0.35, 0, 1, 0.01),
      harm: slider(0.55, 0, 1, 0.01),
      spread: slider(0.35, 0, 1, 0.01),
      noise: slider(0.08, 0, 1, 0.01),
      penv: slider(0.55, 0, 1, 0.01),
      partials: slider(16, 2, 128, 1),
      detune: slider(0.1, 0, 0.5, 0.01),
      fm: slider(2, 0, 20, 0.1),
      ratio: slider(2, 0.5, 8, 0.1),
    },
  },
}
const { lead } = instruments
const v = lead.voice
const BIA_TRIM = 0.9

const MEL = m('<[a1 c2 e2 g2 a2 g2 e2 c2] [a1 c2 e2 g2 a2 g2 e2 d2] [f1 a1 c2 e2 g2 e2 c2 a1] [g1 b1 d2 f2 a2 f2 d2 b1]>')
const PICK = (i) => voice.fmap((x) => (x === i ? 1 : 0))

$: note(MEL.add(v.root).add(biaRange.sub(1).mul(24)))
  .worklet(BIA_SRC, v.attack, v.decay, v.morph, v.fold, v.harm, v.spread, v.noise, biaMode, v.penv)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(BIA_TRIM))
  .mask(PICK(0))
  .label('lead.bia')

$: note(MEL.add(v.root))
  .s('sawtooth')
  .partials(randL(v.partials))
  .detune(v.detune)
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol)
  .mask(PICK(1))
  .label('lead.saw')

$: note(MEL.add(v.root))
  .s('sine')
  .fmi(v.fm).fmh(v.ratio)
  .attack(v.attack).decay(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol)
  .mask(PICK(2))
  .label('lead.fm')
