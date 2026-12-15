// SYNTHESIS · PLAITS ENGINE — DEMO
// The engine in a short musical context: a Plaits lead over a saw bass and two
// drum lanes. Flip the model switch in TONE to audition all 24 branches. The
// canonical engine lives in `tracks/synthesis/plaits/strudel/plaits-engine.js` — keep
// PLAITS_SRC in sync when a branch changes. Contract: docs/PLAITS.md.

setcpm(120 / 4)

const PLAITS_SRC = [
  '(',
  '  pat[3] === 0',
  '    ? sine(sFreq).mul(1-pat[1]).add(zaw(sFreq*(1+pat[0]*0.05)).mul(pat[1])).add(sine(sFreq*0.5).mul(pat[2]*0.5)).mix(1)',
  '    : pat[3] === 1',
  '    ? sine([1,2,3,4,5].map(k=>sFreq*k)).mul([1, pat[0]*.6*(.2+pat[1]*1.6)*(1-pat[2]*.15), pat[0]*.4*(.2+pat[1]*1.2)*(1-pat[2]*.3), pat[0]*.28*(.2+pat[1]*.9)*(1-pat[2]*.45), pat[0]*.18*(.2+pat[1]*.6)*(1-pat[2]*.6)]).mix(1)',
  '    : pat[3] === 2',
  '    ? qf(noise().hold(impulse(8.1758*Math.pow(2,pat[1]*128/12))), 2, sFreq, -6+pat[2]*60).add(qf(noise().hold(impulse(8.1758*Math.pow(2,pat[1]*128/12)*Math.pow(2,pat[0]*4-2))), 2, sFreq*Math.pow(2,pat[0]*4-2), -6+pat[2]*60)).mul(.5)',
  '    : pat[3] === 3',
  '    ? sine(sFreq, 0, sine(sFreq*Math.pow(2, [-12,-8.92,-5.09,-1.57,.16,6,8.75,12,14.04,17.51,19.82,24,25.93,28.4,32.25,36][Math.min(15,Math.floor(pat[0]*16))]/12)).mul(pat[1]*pat[1]*4)).fold(1+Math.max(0,pat[2]-.5)*4).mul(.5)',
  '    : pat[3] === 4',
  '    ? qf(sine([sFreq, sFreq*(1.19+pat[0]*.14), sFreq*(1.5-pat[0]*.06), sFreq*(1.78+pat[0]*.18)]).mul(.25).mix(1).add(sine(sFreq*2).mul(pat[2]*.3)).add(zaw(sFreq*4).mul(pat[1]*.25)), 0, 500+pat[1]*7000, 1)',
  '    : pat[3] === 5',
  '    ? zaw([sFreq, sFreq*(1+(.004+pat[0]*.02)), sFreq*(1-(.004+pat[0]*.02)), sFreq*1.005, sFreq*.995]).mul([1, pat[1]*.9, pat[1]*.9, pat[2]*.8, pat[2]*.8]).mix(1).mul(.3)',
  '    : pat[3] === 6',
  '    ? pulse([[[1,1.25,1.5],[1.25,1.5,2],[1.5,2,2.5]],[[1,1.2,1.5],[1.2,1.5,1.8],[1.5,1.8,2.4]],[[1,1.25,1.5,1.75],[1.25,1.5,1.75,2],[1.5,1.75,2,2.5]],[[1,1.5,2,3],[1.5,2,3,4],[2,3,4,6]]][Math.min(3,Math.floor(pat[0]*4))][Math.min(2,Math.floor(pat[1]*3))].map(r=>sFreq*r), .5-pat[2]*.45).mix(1).mul(.33)',
  '    : pat[3] === 7',
  '    ? qf(zaw(sFreq).mul(1-pat[2]*.5).add(pulse(sFreq,.5).mul(pat[2]*.5)).mix(1), 0, 200+pat[1]*6000, 1+pat[0]*18).mul(.4)',
  '    : pat[3] === 8',
  '    ? qf(zaw(sFreq).add(zaw(sFreq*(1.003+pat[0]*.012))).add(zaw(sFreq*(.997-pat[0]*.012))).mix(1), 0, 400+pat[1]*pat[1]*7500, 1+pat[2]*16).mul(.33)',
  '    : pat[3] === 9',
  '    ? zaw(sFreq).fold(1+pat[1]*6).add(zaw(sFreq*(1+pat[0]*.01)).fold(1+pat[1]*3).mul(pat[0]*.5)).add(pulse(sFreq,.5).mul(pat[2]*.5)).mul(.4)',
  '    : pat[3] === 10',
  '    ? sine(sGate.adsr(0,.05,0,.05).mul(pat[1]*72).add(sFreq)).fold(1+pat[0]*4).add(noise().mul(pat[2]*.35).mul(sGate.adsr(0,.004,0,.02))).mul(.6)',
  '    : pat[3] === 11',
  '    ? qf(qf(noise(), 2, sFreq*(3+pat[1]*9), 3+pat[2]*9).mul(.7).add(sine(sFreq*(1.3+pat[2]*.7)).mul(.45)), 1, 300+pat[0]*4000, 1).mul(.9)',
  '    : pat[3] === 12',
  '    ? qf(pulse(sFreq*(6+pat[2]*18),.5).add(pulse(sFreq*(9+pat[2]*23),.5)).add(pulse(sFreq*(13+pat[2]*29),.5)).mix(1), 1, 3000+pat[0]*9000, pat[1]*18).mul(.5)',
  '    : pat[3] === 13',
  '    ? sine([1,2,3,4,5,6].map(k=>sFreq*k)).mul([1, pat[1]*.8, pat[1]*.6, pat[2]*.4, pat[2]*.3, pat[2]*.2]).mix(1).mul(.5).add(sine([3,5].map(k=>sFreq*k)).mul(pat[0]*.35).mix(1))',
  '    : pat[3] === 14',
  '    ? sine(sFreq*(1+pat[0]*.6)).mul(dust(pat[1]*80).lag(.03)).mul(2.5).add(sine(sFreq*(2+pat[2]*3)).mul(dust(pat[1]*45).lag(.05)).mul(1.2)).add(sine(sFreq).mul(.12))',
  '    : pat[3] === 15',
  '    ? zaw(sFreq*(1+pat[0]*.01)).fold(1+pat[1]*3).mul(.2+pat[2]*.3)',
  '    : pat[3] === 16',
  '    ? noise().mul(dust(pat[1]*80).lag(.03)).mul(6).add(qf(noise(), 2, sFreq*(1+pat[0]*4), 4+pat[2]*14).mul(.8)).add(qf(noise(), 1, 1500, 1).mul(.4))',
  '    : pat[3] === 17',
  '    ? qf(noise(), 2, sFreq*(1+pat[0]*.5), 6+pat[2]*18).add(qf(noise(), 2, sFreq*(2+pat[1]*2), 6+pat[2]*18)).mul(.6)',
  '    : pat[3] === 18',
  '    ? zaw(sFreq).apply(x => zaw(sFreq*(1.3+pat[0]*0.4)).apply(y => sin(x.mul(2+pat[1]*3).add(y.mul(1+pat[2]*3))).mul(.5)))',
  '    : pat[3] === 19',
  '    ? zaw(sFreq).apply(p => { const ph = p.add(1).mul(.5); const pw = .5+pat[2]*.49; const w = lt(ph,pw).mul(ph.mul(.5/pw)).add(gt(ph,pw).mul(ph.sub(pw).mul(.5/(1-pw)).add(.5))); const warped = ph.add(w.sub(ph).mul(pat[1]*pat[1])); return sin(warped.mul(2*Math.PI)); }).mul(1-pat[0]*.5).add(pulse(sFreq,.5+pat[2]*.49).mul(pat[0]*.5)).mul(.5)',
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
  '  .mul([1.07,0.91,0.95,2.25,1.64,2.31,0.99,4.4,1.57,2.3,1.8,8.2,1.16,1.32,6.69,2.69,2.13,3.9,1.65,1.61,1.61,1.61,1.61,1.63][pat[3]])',
  ').out()',
].join('\n')

const UI = {
  switches: {
    model: ['va', 'additive', 'noise', 'fm', 'chord', 'swarm', 'chiptune', 'vcf', 'string', 'wave', 'kick', 'snare', 'hat', 'wavetable', 'grain', 'speech', 'particle', 'modal', 'terrain', 'phase', 'sixA', 'sixB', 'sixC', 'stringmachine'],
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
const VOWELS = ['a', 'e', 'i', 'o', 'u', 'ae', 'aa', 'oe', 'ue', 'y', 'uh', 'un', 'en', 'an', 'on']
const VOWEL = v.morph.mul(14).round().pick(VOWELS)
const SPEECH_TRIM = 0.5

// Four-bar lead phrase in A minor.
const LEAD = m('<[a3 ~ c4 e4 ~ g4 e4 ~] [a3 ~ c4 e4 ~ d4 b3 ~] [f3 ~ a3 c4 ~ e4 c4 ~] [g3 ~ b3 d4 ~ e4 d4 b3 ~]>')

$: note(LEAD.add(v.root))
  .worklet(PLAITS_SRC, v.harmonics, v.timbre, v.morph, model, v.decay, v.fold)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .mask(model.eq(15).fmap((on) => !on))
  .label('plaits.lead')
// Speech: Strudel's native 5-band vowel filter (stock-compatible). morph picks
// the vowel; harmonics opens the saw; timbre thins it. The worklet is muted for
// model 15 by the mask above.
$: note(LEAD.add(v.root))
  .s('sawtooth')
  .partials(v.harmonics.mul(56).add(8))
  .vowel(VOWEL)
  .hpf(v.timbre.mul(400))
  .attack(0.002).decay(v.decay).sustain(0).release(v.decay)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(SPEECH_TRIM))
  .mask(model.eq(15))
  .label('plaits.speech')


// Simple frame for auditioning the voice.
$: note(m('<[a1 ~ a1 ~] [a1 ~ a1 ~] [f1 ~ f1 ~] [g1 ~ g1 ~]>')).s('sawtooth')
  .lpf(low.bass.cut).lpq(2)
  .gain(low.bass.vol)

$: s(m('bd*4')).gain(drums.kick.vol)
$: s(m('~ hh ~ hh ~ hh ~ hh')).gain(drums.hat.vol)
