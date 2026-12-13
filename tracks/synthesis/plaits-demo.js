// SYNTHESIS · PLAITS ENGINE — DEMO
// The engine in a short musical context: a Plaits lead over a saw bass and two
// drum lanes. Flip the model switch in TONE to audition all 24 branches. The
// canonical engine lives in `tracks/synthesis/plaits-engine.js` — keep
// PLAITS_SRC in sync when a branch changes. Contract: docs/PLAITS.md.

setcpm(120 / 4)

const PLAITS_SRC = [
  '(',
  '  pat[3] === 0',
  '    ? sine(sFreq).mul(1-pat[1]).add(zaw(sFreq*(1+pat[0]*0.05)).mul(pat[1])).add(sine(sFreq*0.5).mul(pat[2]*0.5)).mix(1)',
  '    : pat[3] === 1',
  '    ? sine([1,2,3,4,5].map(k=>sFreq*k)).mul([1, pat[0]*.6*(.2+pat[1]*1.6), pat[0]*.4*(.2+pat[2]*1.6), pat[0]*.25*(.2+pat[1]*1.6), pat[0]*.15*(.2+pat[2]*1.6)]).mix(1)',
  '    : pat[3] === 2',
  '    ? qf(qf(noise(), 2, sFreq*(1+pat[0]*4), 10+pat[2]*14).add(qf(noise(), 2, sFreq*(2+pat[0]*8), 10+pat[2]*14)), 0, 500+pat[1]*8000, 1).mul(.5)',
  '    : pat[3] === 3',
  '    ? sine(sFreq, 0, sine(sFreq*(1+pat[2]*4)).mul(pat[0]*4*(.3+pat[1]*2.4))).mul(.5)',
  '    : pat[3] === 4',
  '    ? qf(sine([sFreq, sFreq*(1.19+pat[0]*.14), sFreq*(1.5-pat[0]*.06), sFreq*(1.78+pat[0]*.18)]).mul(.25).mix(1).add(sine(sFreq*2).mul(pat[2]*.3)).add(zaw(sFreq*4).mul(pat[1]*.25)), 0, 500+pat[1]*7000, 1)',
  '    : pat[3] === 5',
  '    ? zaw([sFreq, sFreq*(1+(.004+pat[0]*.02)), sFreq*(1-(.004+pat[0]*.02)), sFreq*1.005, sFreq*.995]).mul([1, pat[1]*.9, pat[1]*.9, pat[2]*.8, pat[2]*.8]).mix(1).mul(.3)',
  '    : pat[3] === 6',
  '    ? pulse(sFreq, .25+pat[1]*.5).add(pulse(sFreq*(1+pat[0]*.02), .5).mul(pat[0]*.5)).add(zaw(sFreq*.5).mul(pat[2]*.6)).mul(.5)',
  '    : pat[3] === 7',
  '    ? qf(zaw(sFreq).add(zaw(sFreq*(1+pat[0]*.02))).mix(1), 0, 200+pat[1]*6000, 1+pat[2]*18).mul(.4)',
  '    : pat[3] === 8',
  '    ? qf(zaw(sFreq).add(zaw(sFreq*(1.003+pat[0]*.012))).add(zaw(sFreq*(.997-pat[0]*.012))).mix(1), 0, 400+pat[1]*pat[1]*7500, 1+pat[2]*16).mul(.33)',
  '    : pat[3] === 9',
  '    ? zaw(sFreq).fold(1+pat[1]*6).add(zaw(sFreq*(1+pat[0]*.01)).fold(1+pat[1]*3).mul(pat[0]*.5)).add(pulse(sFreq,.5).mul(pat[2]*.5)).mul(.4)',
  '    : pat[3] === 10',
  '    ? sine(sGate.adsr(0,.05,0,.05).mul(pat[0]*72).add(sFreq)).add(noise().mul(pat[1]*.35).mul(sGate.adsr(0,.004,0,.02))).fold(1+pat[2]*3).mul(.6)',
  '    : pat[3] === 11',
  '    ? qf(qf(noise(), 2, sFreq*(3+pat[1]*9), 3+pat[2]*9).mul(.7).add(sine(sFreq*(1.3+pat[2]*.7)).mul(.45)), 1, 300+pat[0]*4000, 1).mul(.9)',
  '    : pat[3] === 12',
  '    ? qf(pulse(sFreq*(6+pat[2]*18),.5).add(pulse(sFreq*(9+pat[2]*23),.5)).add(pulse(sFreq*(13+pat[2]*29),.5)).mix(1), 1, 3000+pat[0]*9000, pat[1]*18).mul(.5)',
  '    : pat[3] === 13',
  '    ? sine([1,2,3,4,5,6].map(k=>sFreq*k)).mul([1, pat[1]*.8, pat[1]*.6, pat[2]*.4, pat[2]*.3, pat[2]*.2]).mix(1).mul(.5).add(sine([3,5].map(k=>sFreq*k)).mul(pat[0]*.35).mix(1))',
  '    : pat[3] === 14',
  '    ? sine(sFreq*(1+pat[0]*.6)).mul(dust(pat[1]*80).lag(.03)).mul(2.5).add(sine(sFreq*(2+pat[2]*3)).mul(dust(pat[1]*45).lag(.05)).mul(1.2)).add(sine(sFreq).mul(.12))',
  '    : pat[3] === 15',
  '    ? qf(pulse(sFreq, 0.5), 0, sFreq*(6+pat[0]*30), 1).apply(src =>',
  '                qf(src, 2, [480,320,264,176,408,232,104,160,104][Math.round(pat[2]*8)]*(1+pat[1]*2.5), 18).mul([.49,.34,.41,.34,.49,.34,.28,.49,.11][Math.round(pat[2]*8)])',
  '                  .add(qf(src, 2, [720,912,1240,1512,792,520,824,912,1312][Math.round(pat[2]*8)]*(1+pat[1]*2.5), 18).mul([.34,.28,.28,.20,.28,.14,.05,.05,.05][Math.round(pat[2]*8)]))',
  '                  .add(qf(src, 2, [1600,1112,1672,1976,1560,1440,1456,1704,1776][Math.round(pat[2]*8)]*(1+pat[1]*2.5), 20).mul([.04,.09,.11,.14,.04,.03,.03,.03,.41][Math.round(pat[2]*8)]))',
  '                  .add(qf(noise().mul(pat[0]*.05), 2, 1800, 6))',
  '              ).mul(2.2)',
  '    : pat[3] === 16',
  '    ? noise().mul(dust(pat[1]*80).lag(.03)).mul(6).add(qf(noise(), 2, sFreq*(1+pat[0]*4), 4+pat[2]*14).mul(.8)).add(qf(noise(), 1, 1500, 1).mul(.4))',
  '    : pat[3] === 17',
  '    ? qf(noise(), 2, sFreq*(1+pat[0]*.5), 6+pat[2]*18).add(qf(noise(), 2, sFreq*(2+pat[1]*2), 6+pat[2]*18)).mul(.6)',
  '    : pat[3] === 18',
  '    ? zaw(sFreq).apply(x => zaw(sFreq*(1.3+pat[0]*0.4)).apply(y => sin(x.mul(2+pat[1]*3).add(y.mul(1+pat[2]*3))).mul(.5)))',
  '    : pat[3] === 19',
  '    ? sine(sFreq, 0, sine(sFreq*(.5+pat[2]*2)).mul(pat[1]*pat[1]*8)).mul(.5).add(sine(sFreq*(1+pat[0]*.5)).mul(pat[0]*.25))',
  '    : pat[3] === 20',
  '    ? sine(sFreq, 0, sine(sFreq*(1+pat[2]*4)).mul(pat[0]*4*(.3+pat[1]*2.4))).mul(.5)',
  '    : pat[3] === 21',
  '    ? sine(sFreq, 0, sine(sFreq*(1.5+pat[2]*4)).mul(pat[0]*4*(.3+pat[1]*2.4))).mul(.5)',
  '    : pat[3] === 22',
  '    ? sine(sFreq, 0, sine(sFreq*(2+pat[2]*4)).mul(pat[0]*4*(.3+pat[1]*2.4))).mul(.5)',
  '    : qf(zaw([sFreq, sFreq*(1.003+pat[0]*.008), sFreq*.997, sFreq*2.005, sFreq*3.01]).mul([1, 1, 1, pat[2]*.7, pat[2]*.5]).mix(1), 0, 600+pat[1]*6000, 1).mul(.25)',
  '  ).apply(x => x',
  '  .mul(sGate.adsr(0.002, pat[4], 0, pat[4]))',
  '  .fold(pat[5]*6)',
  '  .mul([1.07,0.91,2.55,1.61,1.64,2.31,1.07,1.59,1.57,2.3,1.53,8.5,1.16,1.32,6.69,1.12,2.13,3.9,1.65,1.61,1.61,1.61,1.61,1.63][pat[3]])',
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
  low: {
    name: 'Low',
    bass: {
      name: 'Saw bass',
      vol: slider(0.32, 0, 1, 0.01),
      cut: slider(500, 50, 2000, 10),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.5, 0, 1, 0.01),
    },
    hat: {
      name: 'Hat',
      vol: slider(0.18, 0, 1, 0.01),
    },
  },
}
const { plaits, low, drums } = instruments
const v = plaits.voice
const TRIM = 0.7

// Four-bar lead phrase in A minor.
const LEAD = m('<[a3 ~ c4 e4 ~ g4 e4 ~] [a3 ~ c4 e4 ~ d4 b3 ~] [f3 ~ a3 c4 ~ e4 c4 ~] [g3 ~ b3 d4 ~ e4 d4 b3 ~]>')

$: note(LEAD.add(v.root))
  .worklet(PLAITS_SRC, v.harmonics, v.timbre, v.morph, model, v.decay, v.fold)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .label('plaits.lead')

// Simple frame for auditioning the voice.
$: note(m('<[a1 ~ a1 ~] [a1 ~ a1 ~] [f1 ~ f1 ~] [g1 ~ g1 ~]>')).s('sawtooth')
  .lpf(low.bass.cut).lpq(2)
  .gain(low.bass.vol)

$: s(m('bd*4')).gain(drums.kick.vol)
$: s(m('~ hh ~ hh ~ hh ~ hh')).gain(drums.hat.vol)
