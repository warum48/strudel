// AMBIENT · DUB TRIO — a small dub piece with a real form (not a loop)
// 72 BPM, 36 bars (≈2:00): INTRO 4 → DUB A 8 → BREAK 4 → DUB B 8 → PERC 8 → OUTRO 4.
//
//   · Plaits (inspired) — the drums: kick (model 10), snare (model 11), hat
//     (model 12), plus the formant "chat" (native vowel) and the pad (worklet
//     chord model).
//   · BIA (Basimilus Iteritas Alter) — the percussion (metal mode) and the bass
//     (liquid mode). Mode / range switches are per instrument, as in bia-lite.
//   · Elements (inspired) — the melody: struck/bowed modal bell.
//
// Every engine source is inline Kabel, so this plays in stock strudel.cc.

setcpm(72 / 4) // 72 BPM, one cycle = one 4/4 bar

const ELEMENTS_SRC = [
  '(noise().qf(2, Math.min(12000, sFreq * (2 + pat[8] * 12)), 1.2).mul(sGate.adsr(0.001, Math.max(0.02, pat[11] * 0.35), 0, 0.05)).mul(pat[5])',
  '  .add(pink().qf(2, Math.min(8000, sFreq * (1 + pat[10] * 5)), 2).mul(sGate.adsr(0.06, 0.05, 0.9, Math.max(0.05, pat[11] * 0.5))).mul(pat[6] * 0.18))',
  '  .add(brown().qf(2, Math.min(6000, sFreq * (0.5 + pat[9] * 2)), 6).add(pink().qf(2, Math.min(9000, sFreq * (2 + pat[9] * 6)), 3)).mul(sGate.adsr(0.09, 0.05, 0.92, Math.max(0.05, pat[11] * 0.5))).mul(pat[7] * 0.10)))',
  '  .apply(ex => (pat[4] === 1',
  '    ? ex.add(x => x.delay(Math.max(0.0005, 1 / sFreq)).qf(0, 600 + pat[1] * 6000, 0.7).mul(0.55 + (1 - pat[2]) * 0.43)).mul(2.5)',
  '    : [1,2,3,4,5,6,7,8].map(k => ex.qf(2, Math.min(18000, sFreq * Math.pow(k, 1 + pat[0] * 1.3)), 1.5 + (1 - pat[2]) * 120 / k).mul(Math.cos(Math.PI * pat[3] * k) * Math.pow(k, -(1 + (1 - pat[1]) * 2)))).reduce((a, b) => a.add(b)).mul(4)))',
  '  .mul(pat[12] * 1.6)',
  '  .clamp(-1, 1)',
  '  .mul(cc(\'live:elements.voice\').mul(0).add(1))',
  '  .out()',
].join('\n')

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
  // pre-scale keeps fold=0 clean while the knob still reaches heavy folding
  '  .mul(0.2)',
  '  .fold(pat[3]*8)',
  '  .mul(0.35)',
  ').out()',
].join('\n')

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
  // Intra-note LFO (Kabel node): with depth > 0 the fold amount is swept inside
  // the graph, so a held note moves. Depth 0 keeps the original number, so the
  // default patch is unchanged. pat[6] = rate Hz, pat[7] = depth.
  '  .fold(pat[7] > 0 ? sine(pat[6]).mul(pat[7]*1.2).add(1 + pat[5]*4) : pat[5]*6)',
  '  .mul([1.07,0.91,0.95,2.25,1.64,2.31,0.99,4.4,1.57,2.3,1.8,8.2,1.16,1.32,6.69,2.69,2.13,3.9,1.65,1.61,1.61,1.61,1.61,1.63][pat[3]])',
  ').mul(cc(\'live:plaits.voice\').mul(0).add(1)).out()',
].join('\n')

const UI = {
  switches: {
    elemModel: ['modal', 'string'],
    percMode: ['skin', 'liquid', 'metal'],
    percRange: ['bass', 'alto', 'treble'],
    bassMode: ['skin', 'liquid', 'metal'],
    bassRange: ['bass', 'alto', 'treble'],
  },
}

// Instrument switches (labelled buttons in the panel).
const elemModel = slider(0, 0, 1, 1)
const percMode = slider(2, 0, 2, 1)
const percRange = slider(1, 0, 2, 1)
const bassMode = slider(1, 0, 2, 1)
const bassRange = slider(1, 0, 2, 1)

const instruments = {
  elements: {
    name: 'Elements',
    voice: {
      name: 'Elements',
      vol: slider(0.7, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      geometry: slider(0.45, 0, 1, 0.01),
      brightness: slider(0.55, 0, 1, 0.01),
      damping: slider(0.45, 0, 1, 0.01),
      position: slider(0.25, 0, 1, 0.01),
      strike: slider(0.55, 0, 1, 0.01),
      bow: slider(0.2, 0, 1, 0.01),
      blow: slider(0, 0, 1, 0.01),
      strikeTone: slider(0.5, 0, 1, 0.01),
      blowTone: slider(0.4, 0, 1, 0.01),
      bowTone: slider(0.4, 0, 1, 0.01),
      decay: slider(1.4, 0.02, 3, 0.01),
      strength: slider(0.8, 0, 1, 0.01),
      cutLive: slider(18000, 50, 18000, 50),
      room: slider(0.55, 0, 1, 0.01),
      delay: slider(0.3, 0, 1, 0.01),
    },
  },
  kick: {
    name: 'Plaits Kick',
    voice: {
      name: 'Kick',
      vol: slider(0.28, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      harmonics: slider(0.4, 0, 1, 0.01),
      timbre: slider(0.6, 0, 1, 0.01),
      morph: slider(0.1, 0, 1, 0.01),
      decay: slider(0.34, 0.01, 1.5, 0.01),
      cut: slider(1200, 50, 6000, 50),
      res: slider(1, 0, 20, 0.1),
    },
  },
  snare: {
    name: 'Plaits Snare',
    voice: {
      name: 'Snare',
      vol: slider(0.3, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      harmonics: slider(0.35, 0, 1, 0.01),
      timbre: slider(0.6, 0, 1, 0.01),
      morph: slider(0.5, 0, 1, 0.01),
      decay: slider(0.16, 0.01, 1.5, 0.01),
      cut: slider(6000, 50, 12000, 50),
      res: slider(1, 0, 20, 0.1),
    },
  },
  hat: {
    name: 'Plaits Hat',
    voice: {
      name: 'Hat',
      vol: slider(0.7, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      harmonics: slider(0.45, 0, 1, 0.01),
      timbre: slider(0.55, 0, 1, 0.01),
      morph: slider(0.45, 0, 1, 0.01),
      decay: slider(0.08, 0.01, 1.5, 0.01),
      cut: slider(9000, 50, 14000, 50),
      res: slider(1, 0, 20, 0.1),
    },
  },
  perc: {
    name: 'BIA Percussion',
    voice: {
      name: 'Perc',
      vol: slider(0.7, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      attack: slider(0.002, 0.001, 0.2, 0.001),
      decay: slider(0.09, 0.01, 1.5, 0.01),
      morph: slider(0.5, 0, 1, 0.01),
      fold: slider(0.35, 0, 1, 0.01),
      harm: slider(0.5, 0, 1, 0.01),
      spread: slider(0.4, 0, 1, 0.01),
      noise: slider(0.3, 0, 1, 0.01),
      penv: slider(0.4, 0, 1, 0.01),
      cut: slider(5200, 50, 9000, 50),
      res: slider(2, 0, 20, 0.1),
      room: slider(0.25, 0, 1, 0.01),
      delay: slider(0.2, 0, 1, 0.01),
    },
  },
  bass: {
    name: 'BIA Bass',
    voice: {
      name: 'Bass',
      vol: slider(0.75, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      attack: slider(0.004, 0.001, 0.2, 0.001),
      decay: slider(0.45, 0.01, 1.5, 0.01),
      morph: slider(0.35, 0, 1, 0.01),
      fold: slider(0.35, 0, 1, 0.01),
      harm: slider(0.55, 0, 1, 0.01),
      spread: slider(0.2, 0, 1, 0.01),
      noise: slider(0, 0, 1, 0.01),
      penv: slider(0.5, 0, 1, 0.01),
      cut: slider(900, 50, 5000, 50),
      res: slider(2, 0, 20, 0.1),
      room: slider(0.05, 0, 1, 0.01),
      delay: slider(0, 0, 1, 0.01),
    },
  },
  plaits: {
    name: 'Plaits',
    voice: {
      name: 'Plaits',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      decay: slider(0.25, 0.01, 1.5, 0.01),
      fold: slider(0.2, 0, 1, 0.01),
      harmonics: slider(0.55, 0, 1, 0.01),
      timbre: slider(0.5, 0, 1, 0.01),
      morph: slider(0.35, 0, 1, 0.01),
      cut: slider(3600, 50, 9000, 50),
      cutLive: slider(18000, 50, 18000, 50),
      res: slider(1, 0, 20, 0.1),
      lfoRate: slider(0.4, 0.05, 8, 0.01),
      lfoDepth: slider(0, 0, 1, 0.01),
      padModel: slider(4, 0, 23, 1),
      room: slider(0.35, 0, 1, 0.01),
      delay: slider(0.18, 0, 1, 0.01),
    },
  },
}
const { elements, kick, snare, hat, perc, bass, plaits } = instruments
const ve = elements.voice
const vk = kick.voice
const vs = snare.voice
const vh = hat.voice
const vpc = perc.voice
const vb = bass.voice
const vp = plaits.voice

const elementsVoice = (p) =>
  p
    .worklet(
      ELEMENTS_SRC,
      ve.geometry, ve.brightness, ve.damping, ve.position, elemModel,
      ve.strike, ve.bow, ve.blow,
      ve.strikeTone, ve.blowTone, ve.bowTone,
      ve.decay, ve.strength,
    )
    .room(ve.room).delay(ve.delay)

// Plaits drum voices: fixed models (10 kick, 11 snare, 12 hat).
const PLAITS_DRUM_SRC = PLAITS_SRC.replace('cc(\'live:plaits.voice\').mul(0).add(1)', '1')

const plaitsDrum = (p, v, model, foldVal) =>
  p
    .worklet(
      PLAITS_DRUM_SRC,
      v.harmonics, v.timbre, v.morph, model, v.decay, foldVal, 0.4, 0,
    )
    .lpf(v.cut).lpq(v.res)

const biaVoice = (p, v, mode) =>
  p
    .worklet(
      BIA_SRC,
      v.attack, v.decay, v.morph, v.fold, v.harm, v.spread, v.noise, mode, v.penv,
    )
    .lpf(v.cut).lpq(v.res).room(v.room).delay(v.delay)

const plaitsPad = (p) =>
  p
    .worklet(
      PLAITS_SRC,
      vp.harmonics, vp.timbre, vp.morph, vp.padModel, vp.decay, vp.fold, vp.lfoRate, vp.lfoDepth,
    )
    .lpf(vp.cut).lpq(vp.res).room(vp.room).delay(vp.delay)

const VOWELS = ['a', 'e', 'i', 'o', 'u', 'ae', 'aa', 'oe', 'ue', 'y', 'uh', 'un', 'en', 'an', 'on']
const VOWEL = vp.morph.mul(14).round().pick(VOWELS)

// ── form ───────────────────────────────────────────────────────────
// 36 bars at 72 BPM (≈ 2:00). Each lane gets a level per section; zero = masked.
const FORM = [
  ['INTRO', 4],
  ['DUB A', 8],
  ['BREAK', 4],
  ['DUB B', 8],
  ['PERC', 8],
  ['OUTRO', 4],
]
const laneLevel = (levels) =>
  arrange(...FORM.map(([name, bars]) => [bars, pure(levels[name] ?? 0)]))

// ── patterns ───────────────────────────────────────────────────────
// Plaits drums — dub groove: syncopated kick, one-drop snare, offbeat hats.
const KICK = m('x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~')
const SNARE = m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~')
const HAT = m('~ x ~ x ~ x ~ x ~ x ~ x ~ x ~ x')

// BIA percussion — metallic 16th syncopations.
const PERC = m('~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~')

// BIA bass — deep eighth-note dub line.
const BASS = m('a1@3 ~ a1@2 c2@2 d2@2 ~@2 a1@3 e1@2')

// Elements melody — dotted dub phrase.
const MEL = m('d4@3 a4@2 g4@2 f4@3 e4@2 d4@4')

// Plaits formants — sparse vowel stabs.
const FORMANT = m('~ ~ a3 ~ ~ e4 ~ ~ ~ a3 ~ g3 ~ ~ ~ ~')

// Plaits pad — slow four-chord progression.
const PAD = m('<[a2,e3,a3,c4] [g2,d3,g3,b3] [f2,c3,f3,a3] [e2,b2,e3,g3]>').slow(2)

// ── lanes ──────────────────────────────────────────────────────────
const lvElem = laneLevel({ 'DUB A': 0.9, BREAK: 0.6, 'DUB B': 1, PERC: 0.85, OUTRO: 0.5 })
const lvKick = laneLevel({ 'DUB A': 1, BREAK: 0.55, 'DUB B': 1, PERC: 1 })
const lvSnare = laneLevel({ 'DUB A': 1, 'DUB B': 1, PERC: 1 })
const lvHat = laneLevel({ INTRO: 0.55, 'DUB A': 0.75, BREAK: 0.5, 'DUB B': 0.8, PERC: 1, OUTRO: 0.35 })
const lvPerc = laneLevel({ INTRO: 0.6, 'DUB A': 0.6, BREAK: 0.8, 'DUB B': 0.8, PERC: 1.1, OUTRO: 0.5 })
const lvBass = laneLevel({ 'DUB A': 0.9, BREAK: 0.55, 'DUB B': 0.9, PERC: 1, OUTRO: 0.3 })
const lvFormant = laneLevel({ 'DUB A': 0.7, BREAK: 0.9, 'DUB B': 0.6, PERC: 0.45, OUTRO: 0.25 })
const lvPad = laneLevel({ INTRO: 1, 'DUB A': 0.75, BREAK: 1, 'DUB B': 0.65, PERC: 0.5, OUTRO: 0.9 })
const on = (lv) => lv.fmap((v) => v > 0)

$: elementsVoice(note(MEL.add(ve.root)))
  .delayfeedback(0.35)
  .mask(on(lvElem))
  .gain(ve.vol.mul(lvElem))
  .label('elements.melody')

$: plaitsDrum(note(m('a1').add(vk.root)).struct(KICK), vk, 10, 0.2)
  .room(0.1).delay(0.02)
  .mask(on(lvKick))
  .gain(vk.vol.mul(lvKick))
  .label('plaits.kick')

$: plaitsDrum(note(m('f#3').add(vs.root)).struct(SNARE), vs, 11, 0)
  .room(0.3).delay(0.18).delayfeedback(0.4)
  .mask(on(lvSnare))
  .gain(vs.vol.mul(lvSnare))
  .label('plaits.snare')

$: plaitsDrum(note(m('a4').add(vh.root)).struct(HAT), vh, 12, 0)
  .room(0.12).delay(0.05)
  .mask(on(lvHat))
  .gain(vh.vol.mul(lvHat))
  .label('plaits.hat')

$: biaVoice(note(m('a3').add(vpc.root).add(percRange.sub(1).mul(12))).struct(PERC), vpc, percMode)
  .mask(on(lvPerc))
  .gain(vpc.vol.mul(lvPerc).mul(1.8))
  .label('bia.perc')

$: biaVoice(note(BASS.add(vb.root).add(bassRange.sub(1).mul(12))), vb, bassMode)
  .mask(on(lvBass))
  .gain(vb.vol.mul(lvBass).mul(1.3))
  .label('bia.bass')

$: note(FORMANT.add(vp.root))
  .s('sawtooth')
  .partials(vp.harmonics.mul(56).add(8))
  .vowel(VOWEL)
  .hpf(vp.timbre.mul(400))
  .attack(0.002).decay(vp.decay).sustain(0).release(vp.decay)
  .lpf(vp.cut).lpq(vp.res)
  .room(vp.room).delay(vp.delay).delayfeedback(0.35)
  .mask(on(lvFormant))
  .gain(vp.vol.mul(lvFormant).mul(0.6))
  .label('plaits.formant')

$: plaitsPad(note(PAD.add(vp.root)))
  .delayfeedback(0.25)
  .mask(on(lvPad))
  .gain(vp.vol.mul(lvPad).mul(0.35))
  .label('plaits.pad')
