// DUBSTEP "CONCRETE WOBBLE" - 140 BPM, F minor, half-time (snare on beat 3)
// Strudex format: instruments tree, switches, scenes, TIMELINE + tlCurve, AUTOMATION + autoCurve.
//
// Bass is fully synthesized:
//   sub     - sine, follows the root of every bar
//   wob     - supersaw, every note is its own filter sweep (lpenv + lpa + lpd)
//   growl   - FM sine + vowel formant + distortion ("yoi yoi")
//   riddim  - saw + FM, short stabs with pitch bend (riddim section)
//   screech - FM saw with pitch dive
// The wobble rate comes from the note count per bar: the attack/decay of the filter
// envelope is computed from the note length (BAR / div), so 8 notes per bar is a 1/8 wobble,
// 12 is triplets, 16 is 1/16, 24 is a machine-gun growl.
// Drums are samples (uzu-drumkit from jsDelivr) layered with synth kick / snare bodies.
// Bass lives on orbit 2 and is ducked by the kick (duckorbit).

const BPM = 140
const BAR = 240 / BPM // seconds per bar
setcps(BPM / 60 / 4)

if (typeof samples === 'function') {
  samples(
    {
      dub_bd: ['bd/14_bd_switchangel.wav', 'bd/16_bd_switchangel.wav', 'bd/12_bd_mot4i.wav', 'bd/15_bd_switchangel.wav'],
      dub_sd: ['sd/13_sd_switchangel_2.wav', 'sd/10_sd_switchangel-bounce-2.wav', 'sd/14_sd.wav', 'sd/11_sd_switchangel_3.wav', 'sd/12_sd_switchangel_2.wav'],
      dub_cp: ['cp/11_cp_mot4i.wav', 'cp/10_cp_switchangel.wav'],
      dub_hh: ['hh/12_hh_switchangel.wav', 'hh/13_hh_switchangel.wav', 'hh/11_hh_mot4i.wav', 'hh/10_hh_switchangel.wav'],
      dub_oh: ['oh/12_oh_switchangel.wav', 'oh/13_oh_switchangel.wav', 'oh/11_oh_switchangel.wav', 'oh/10_oh_switchangel.wav'],
      dub_cr: ['cr/10_cr_switchangel.wav', 'cr/11_cr_mot4i.wav'],
      dub_rim: ['rim/10_rim_switchangel.wav', 'rim/11_rim_switch_angel.wav'],
      dub_tom: ['ht/10_ht_mot4i.wav', 'mt/10_mt_mot4i.wav', 'lt/10_lt_mot4i.wav'],
      dub_perc: ['cb/10_perc_switchangel.wav', 'tb/10_tb.wav', 'misc/10_misc_switchangel_ludens.wav', 'misc/12_misc_switchangel_ludens.wav', 'misc/13_misc_switchangel_ludens.wav'],
    },
    'https://cdn.jsdelivr.net/gh/tidalcycles/uzu-drumkit@main/'
  )
}

// ---------------------------------------------------------------- mixer
const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.8, 0, 1.5, 0.01),
      body: slider(0.7, 0, 1.5, 0.01),
      punch: slider(30, 0, 48, 1),
      cut: slider(6000, 400, 12000, 100),
      duck: slider(0.85, 0, 1, 0.01),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.7, 0, 1.5, 0.01),
      body: slider(0.5, 0, 1.2, 0.01),
      cut: slider(10000, 1500, 16000, 100),
      room: slider(0.3, 0, 1, 0.01),
    },
    clap: {
      name: 'Clap',
      vol: slider(0.45, 0, 1.2, 0.01),
      room: slider(0.35, 0, 1, 0.01),
    },
    hats: {
      name: 'Hats',
      vol: slider(0.32, 0, 1, 0.01),
      cut: slider(5000, 800, 12000, 100),
    },
    ohat: {
      name: 'Open hat',
      vol: slider(0.26, 0, 1, 0.01),
      cut: slider(4000, 800, 12000, 100),
    },
    perc: {
      name: 'Perc',
      vol: slider(0.4, 0, 1, 0.01),
      room: slider(0.25, 0, 1, 0.01),
    },
    crash: {
      name: 'Crash',
      vol: slider(0.3, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Bass',
    sub: {
      name: 'Sub',
      vol: slider(0.75, 0, 1.5, 0.01),
      cut: slider(150, 60, 400, 5),
      drive: slider(0.2, 0, 1, 0.01),
    },
    wob: {
      name: 'Wobble',
      vol: slider(0.37, 0, 1.2, 0.01),
      cut: slider(190, 60, 900, 5),
      depth: slider(2.4, 0, 7, 0.1),
      q: slider(2, 0, 25, 0.5),
      drive: slider(2.35, 0, 4, 0.05),
      wide: slider(0.29, 0, 1, 0.01),
    },
    growl: {
      name: 'Growl',
      vol: slider(0.51, 0, 1.2, 0.01),
      cut: slider(1850, 300, 8000, 50),
      fm: slider(5, 0, 16, 0.1),
      fmh: slider(1, 0.5, 4, 0.5),
      drive: slider(1.3, 0, 4, 0.05),
    },
    riddim: {
      name: 'Riddim',
      vol: slider(0.53, 0, 1.2, 0.01),
      cut: slider(150, 60, 900, 5),
      depth: slider(4, 0, 7, 0.1),
      bend: slider(5, 0, 12, 0.5),
      drive: slider(1.2, 0, 4, 0.05),
    },
  },
  hi: {
    name: 'Top',
    screech: {
      name: 'Screech',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(3200, 500, 9000, 50),
      fm: slider(6, 0, 16, 0.1),
    },
    lead: {
      name: 'Lead',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(3800, 500, 9000, 50),
      room: slider(0.45, 0, 1, 0.01),
    },
    pad: {
      name: 'Pad',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(1600, 200, 6000, 50),
      room: slider(0.6, 0, 1, 0.01),
    },
    arp: {
      name: 'Arp',
      vol: slider(0.28, 0, 1, 0.01),
      cut: slider(1800, 300, 6000, 50),
      room: slider(0.35, 0, 1, 0.01),
    },
    fx: {
      name: 'FX',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(250, 60, 2000, 10),
    },
  },
}
const { drums, low, hi } = instruments

// ---------------------------------------------------------------- globals
const verb = slider(1, 0, 2, 0.01)
// @switches hatMode=8ths,16ths
// @switchTargets hatMode=drums.hats
const hatMode = slider(0, 0, 1, 1)
// @scenes {"classic":{"low.wob.drive":1.1,"low.wob.q":9,"low.wob.depth":4.4,"low.growl.fm":5},"tight":{"low.wob.drive":0.6,"low.wob.q":6,"low.wob.depth":3.4,"low.growl.fm":3},"filthy":{"low.wob.drive":2.6,"low.wob.q":14,"low.wob.depth":5.4,"low.growl.fm":9,"low.growl.drive":2.4}}

// ---------------------------------------------------------------- arrangement
// 112 bars: 8+8+8+16+8+8+16+16+16+8
const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { kick: 0, snare: 0, clap: 0, hats: 0, ohat: 0, perc: 0, crash: 0.6, sub: 0, wob: 0, growl: 0, riddim: 0, screech: 0, lead: 0, pad: 1, arp: 0.55, fx: 1 } },
  { bars: 8, name: 'INTRO2', values: { kick: 0.55, snare: 0, clap: 0, hats: 0.7, ohat: 0.4, perc: 0.6, crash: 0.7, sub: 0, wob: 0, growl: 0, riddim: 0, screech: 0, lead: 0.5, pad: 1, arp: 1, fx: 1 } },
  { bars: 8, name: 'BUILD1', values: { kick: 0.9, snare: 0.8, clap: 0.7, hats: 1, ohat: 0, perc: 1, crash: 0, sub: 0, wob: 0, growl: 0, riddim: 0, screech: 0, lead: 0, pad: 0.8, arp: 1, fx: 1 } },
  { bars: 16, name: 'DROP1', values: { kick: 1, snare: 1, clap: 0.8, hats: 0.8, ohat: 0.7, perc: 0.7, crash: 1, sub: 1, wob: 1, growl: 0, riddim: 0, screech: 0, lead: 0, pad: 0.25, arp: 0, fx: 0.7 } },
  { bars: 8, name: 'BREAK', values: { kick: 0, snare: 0, clap: 0, hats: 0.5, ohat: 0, perc: 0.4, crash: 1, sub: 0.6, wob: 0, growl: 0, riddim: 0, screech: 0, lead: 1, pad: 1, arp: 1, fx: 1 } },
  { bars: 8, name: 'BUILD2', values: { kick: 1, snare: 0.9, clap: 0.8, hats: 1, ohat: 0, perc: 1, crash: 0, sub: 0, wob: 0, growl: 0, riddim: 0, screech: 0, lead: 0.6, pad: 0.6, arp: 1, fx: 1 } },
  { bars: 16, name: 'DROP2', values: { kick: 1, snare: 1, clap: 1, hats: 1, ohat: 1, perc: 1, crash: 1, sub: 1, wob: 1, growl: 1, riddim: 0, screech: 1, lead: 0, pad: 0.2, arp: 0, fx: 0.7 } },
  { bars: 16, name: 'RIDDIM', values: { kick: 1, snare: 1, clap: 0.8, hats: 0.7, ohat: 0.6, perc: 1, crash: 1, sub: 1, wob: 0, growl: 0, riddim: 1, screech: 0.7, lead: 0, pad: 0.15, arp: 0, fx: 0.7 } },
  { bars: 16, name: 'DROP3', values: { kick: 1, snare: 1, clap: 1, hats: 1, ohat: 1, perc: 1, crash: 1, sub: 1, wob: 1, growl: 1, riddim: 0, screech: 1, lead: 0.8, pad: 0.3, arp: 0, fx: 0.7 } },
  { bars: 8, name: 'OUTRO', values: { kick: 0.5, snare: 0, clap: 0, hats: 0.4, ohat: 0, perc: 0.3, crash: 1, sub: 0.4, wob: 0, growl: 0, riddim: 0, screech: 0, lead: 0, pad: 1, arp: 1, fx: 1 } },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}

// Section starts (bars): INTRO 0, INTRO2 8, BUILD1 16, DROP1 24, BREAK 40, BUILD2 48,
// DROP2 56, RIDDIM 72, DROP3 88, OUTRO 104
const AUTOMATION = [
  { path: 'hi.pad.cut', points: [[0, 0.3], [16, 1.2], [24, 0.5], [40, 0.7], [46, 1.8], [48, 0.6], [104, 0.6], [112, 0.25]] },
  { path: 'low.wob.cut', points: [[24, 1], [32, 1.6], [40, 1], [56, 1], [64, 2], [72, 1.2], [88, 1], [100, 2.4], [104, 1]] },
  { path: 'low.growl.cut', points: [[56, 0.6], [64, 1.6], [72, 0.8], [88, 0.6], [100, 1.8], [104, 1]] },
  { path: 'hi.lead.cut', points: [[40, 0.6], [46, 1.5], [48, 0.6], [88, 0.8], [100, 1.6], [104, 0.8]] },
  { path: 'drums.hats.cut', points: [[16, 1], [24, 2.4], [25, 1], [48, 1], [56, 2.4], [57, 1]] },
]

const autoDef = (path) => AUTOMATION.find((a) => a.path === path)
const autoCurve = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return pure(1)
  const pts = def.points || []
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, def.step === true || va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts.length ? pts.at(-1)[1] : 1)])
  return arrange(...segs)
}

// per-section content: sec({ NAME: pattern }) plays pattern from its own cycle 0 in that section
const sec = (map) =>
  arrange(...TIMELINE.map((s) => [s.bars, map[s.name] !== undefined ? cat(map[s.name]) : silence]))

// ---------------------------------------------------------------- bass phrases
// spec row = [notes, div]: notes are repeated to fill div events per bar
const mk = (spec, up = 0) => {
  const rows = spec.map(([n, div]) => {
    const nn = up ? n.replace(/\d/g, (d) => String(Number(d) + up)) : n
    const len = n.split(' ').length
    const per = BAR / div
    return { m: '[' + nn + ']*' + div / len, s: nn, a: per * 0.42, d: per * 0.5 }
  })
  return {
    notes: cat(...rows.map((r) => r.m)),
    sub: cat(...rows.map((r) => r.s)),
    att: cat(...rows.map((r) => pure(r.a))),
    dec: cat(...rows.map((r) => pure(r.d))),
  }
}

const SPEC_A = [
  ['f1', 8], ['f1', 8], ['f1 f1 f1 ab1', 8], ['f1 ~ f1 f1', 4],
  ['f1', 8], ['ab1 ab1 ab1 bb1', 8], ['f1', 12], ['c2 c2 c2 ~ c2 c2 ~ ~', 8],
]
const SPEC_B = [
  ['f1', 8], ['f1', 16], ['f1 f1 ab1 f1', 8], ['db2 db2 c2 c2', 8],
  ['f1', 8], ['f1', 16], ['eb2 eb2 db2 db2 c2 c2 bb1 bb1', 8], ['f1 ~ ~ ~ f1 ~ ~ ~', 8],
]
const SPEC_C = [
  ['f1', 12], ['f1', 12], ['f1 f1 ~ f1 f1 ~ f1 ~', 8], ['ab1', 16],
  ['f1', 12], ['bb1', 12], ['c2 c2 c2 c2 db2 db2 c2 c2', 8], ['f1 ~ f1 ~ f1 f1 f1 ~', 8],
]
const SPEC_D = [
  ['f1', 8], ['f1', 16], ['f1 ab1 f1 bb1', 8], ['eb2 eb2 eb2 eb2 c2 c2 c2 c2', 8],
  ['f1', 12], ['db2', 12], ['c2 ~ c2 ~ ab1 ~ bb1 ~', 8], ['f1', 24],
]

const D1 = mk([...SPEC_A, ...SPEC_B])
const D2 = mk([...SPEC_C, ...SPEC_D])
const D3 = mk([...SPEC_D, ...SPEC_C])
const G2 = mk([...SPEC_C, ...SPEC_D], 1) // growl, one octave up
const G3 = mk([...SPEC_D, ...SPEC_C], 1)

const wobN = {
  notes: sec({ DROP1: D1.notes, DROP2: D2.notes, DROP3: D3.notes }),
  att: sec({ DROP1: D1.att, DROP2: D2.att, DROP3: D3.att }),
  dec: sec({ DROP1: D1.dec, DROP2: D2.dec, DROP3: D3.dec }),
}
const growlN = {
  notes: sec({ DROP2: G2.notes, DROP3: G3.notes }),
  att: sec({ DROP2: G2.att, DROP3: G3.att }),
  dec: sec({ DROP2: G2.dec, DROP3: G3.dec }),
}

// riddim: 4-bar loop of 8th-note stabs (tresillo feel)
const ridPat = cat(
  'f1 ~ ~ f1 ~ ~ f1 ~',
  'f1 ~ ~ f1 ~ ~ [f1 f1] ~',
  'f1 ~ ~ f1 ~ ~ ab1 ~',
  'db2 ~ ~ c2 ~ ~ bb1 c2'
)
const ridUp = cat(
  'f2 ~ ~ f2 ~ ~ f2 ~',
  'f2 ~ ~ f2 ~ ~ [f2 f2] ~',
  'f2 ~ ~ f2 ~ ~ ab2 ~',
  'db3 ~ ~ c3 ~ ~ bb2 c3'
)
const RID_EVT = BAR / 8

// ---------------------------------------------------------------- bass voices
$: note(sec({
  DROP1: D1.sub, DROP2: D2.sub, DROP3: D3.sub, RIDDIM: ridPat, BREAK: 'f1', OUTRO: 'f1',
})).s('sine')
  .clip(1).attack(0.005).release(0.05)
  .lpf(low.sub.cut).shape(low.sub.drive)
  .gain(low.sub.vol.mul(tlCurve('sub')))
  .orbit(2)

$: note(wobN.notes).s('supersaw')
  .unison(5).detune(0.3).spread(low.wob.wide)
  .clip(1).attack(0.003).release(0.04)
  .hpf(35)
  .lpf(low.wob.cut.mul(autoCurve('low.wob.cut')))
  .lpq(low.wob.q).lpenv(low.wob.depth)
  .lpa(wobN.att).lpd(wobN.dec).lps(0).lpr(0.02)
  .ftype('24db')
  .distort(low.wob.drive)
  .gain(low.wob.vol.mul(tlCurve('wob')))
  .orbit(2)

$: note(growlN.notes).s('sine')
  .clip(1).attack(0.003).release(0.04)
  .fm(low.growl.fm).fmh(low.growl.fmh)
  .fmattack(growlN.att).fmdecay(growlN.dec).fmsustain(0)
  .vowel('<a o a e>')
  .hpf(80)
  .lpf(low.growl.cut.mul(autoCurve('low.growl.cut')))
  .distort(low.growl.drive)
  .gain(low.growl.vol.mul(tlCurve('growl')))
  .orbit(2)

$: note(sec({ RIDDIM: ridPat })).s('sawtooth')
  .clip(0.9).attack(0.003).release(0.05)
  .lpf(low.riddim.cut).lpq(10).lpenv(low.riddim.depth)
  .lpa(0.015).lpd(RID_EVT * 0.7).lps(0)
  .penv(low.riddim.bend).pattack(0.001).pdecay(RID_EVT * 0.35).psustain(0)
  .ftype('24db')
  .distort(low.riddim.drive)
  .gain(low.riddim.vol.mul(tlCurve('riddim')))
  .orbit(2)

$: note(sec({ RIDDIM: ridUp })).s('sine')
  .clip(0.9).attack(0.003).release(0.05)
  .fm(6).fmh(1).fmattack(0.005).fmdecay(RID_EVT * 0.6).fmsustain(0)
  .vowel('<o a>')
  .lpf(3000)
  .distort(low.riddim.drive)
  .gain(low.riddim.vol.mul(0.7).mul(tlCurve('riddim')))
  .orbit(2)

// screech: FM saw with a pitch dive, only at the end of phrases
const scrA = cat('~', '~', '~', '~ ~ [f5 f5] [ab5 c6]', '~', '~', '~', 'f5@3 ab5@1 c6@4')
const scrB = cat('~', '~', '~', '[f5 ~] [ab5 ~] [c6 ~] [ab5 f5]')
$: note(sec({ DROP2: scrA, RIDDIM: scrB, DROP3: scrA })).s('sawtooth')
  .clip(1).attack(0.005).release(0.12)
  .penv(7).pattack(0.001).pdecay(0.18).psustain(0)
  .fm(hi.screech.fm).fmh(1.5).fmattack(0.002).fmdecay(0.25).fmsustain(0.2)
  .lpf(hi.screech.cut).lpq(6)
  .distort(0.8)
  .delay(0.3).delaytime(BAR / 8 * 1.5).delayfeedback(0.4)
  .room(0.25).roomsize(2)
  .gain(hi.screech.vol.mul(tlCurve('screech')))

// ---------------------------------------------------------------- drums
const kHalf = m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~')
const kQtr = m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~')
const kEig = m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~')
const kAcc = m('x*2 x*4 x*8 ~')
const kickSoft = cat(kHalf, kHalf, kHalf, 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~')
const kickBuild = cat(kHalf, kHalf, kHalf, kHalf, kQtr, kQtr, kEig, kAcc)
const kickD1 = cat(
  kHalf,
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~',
  'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~'
)
const kickD2 = cat(
  kHalf,
  'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  kHalf,
  'x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ x ~'
)
const kickRid = cat(
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x x ~'
)
const kickPat = sec({
  INTRO2: kickSoft, BUILD1: kickBuild, DROP1: kickD1, BUILD2: kickBuild,
  DROP2: kickD2, RIDDIM: kickRid, DROP3: kickD2, OUTRO: kickSoft,
})

$: s('dub_bd').struct(kickPat).n('<0 0 0 1>')
  .hpf(28).lpf(drums.kick.cut)
  .duckorbit(2).duckattack(0.14).duckdepth(drums.kick.duck)
  .gain(drums.kick.vol.mul(tlCurve('kick')))

$: note('f1').s('sine').struct(kickPat)
  .clip(3).attack(0.001).decay(0.3).sustain(0).release(0.05)
  .penv(drums.kick.punch).pattack(0.001).pdecay(0.05).psustain(0)
  .lpf(400)
  .gain(drums.kick.vol.mul(drums.kick.body).mul(tlCurve('kick')))

// snare on beat 3 (half-time)
const snBase = m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~')
const snD = cat(
  snBase, snBase, snBase, '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~',
  snBase, snBase, snBase, '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~ x ~ x'
)
const snBuild = cat(
  snBase, snBase, snBase, snBase,
  'x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~',
  'x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~',
  'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~',
  'x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'
)
const snPat = sec({
  BUILD1: snBuild, DROP1: snD, BUILD2: snBuild, DROP2: snD, RIDDIM: snD, DROP3: snD,
})

$: s('dub_sd').struct(snPat).n('<0 0 1 0 0 2 0 1>')
  .hpf(120).lpf(drums.snare.cut)
  .room(drums.snare.room.mul(verb).mul(0.5)).roomsize(2)
  .gain(drums.snare.vol.mul(tlCurve('snare')))

$: s('white').struct(snPat)
  .clip(0.5).attack(0.001).decay(0.16).sustain(0).release(0.02)
  .hpf(1800).lpf(drums.snare.cut)
  .gain(drums.snare.vol.mul(drums.snare.body).mul(0.6).mul(tlCurve('snare')))

$: note('g3').s('triangle').struct(snPat)
  .clip(1).attack(0.001).decay(0.12).sustain(0).release(0.02)
  .penv(9).pattack(0.001).pdecay(0.04).psustain(0)
  .gain(drums.snare.vol.mul(drums.snare.body).mul(tlCurve('snare')))

$: s('dub_cp').struct(snPat).n('<1 0>')
  .hpf(400)
  .room(drums.clap.room.mul(verb)).roomsize(3)
  .gain(drums.clap.vol.mul(tlCurve('clap')))

// hats
const hatsD = cat(
  'dub_hh*8', 'dub_hh*8', 'dub_hh*8', 'dub_hh*2 dub_hh*2 dub_hh*4 dub_hh*8',
  'dub_hh*8', 'dub_hh*8', 'dub_hh*8', 'dub_hh*4 dub_hh*4 dub_hh*8 dub_hh*8'
)
const hatsBuild = cat(
  'dub_hh*8', 'dub_hh*8', 'dub_hh*8', 'dub_hh*8',
  'dub_hh*16', 'dub_hh*16', 'dub_hh*16', 'dub_hh*2 dub_hh*4 dub_hh*8 ~'
)
const hatsPat = sec({
  INTRO2: 'dub_hh*8', BUILD1: hatsBuild, DROP1: hatsD, BREAK: 'dub_hh*4', BUILD2: hatsBuild,
  DROP2: hatsD, RIDDIM: hatsD, DROP3: hatsD, OUTRO: 'dub_hh*8',
})
const hatCut = drums.hats.cut.mul(autoCurve('drums.hats.cut'))

$: s(hatsPat).n(irand(4)).cut(1)
  .velocity('1 .5 .8 .5 1 .5 .8 .6')
  .hpf(hatCut)
  .pan(rand.range(0.35, 0.65))
  .gain(drums.hats.vol.mul(tlCurve('hats')))

$: s(hatsPat).n(irand(4)).cut(1).late(1 / 16)
  .velocity('.4 .3 .5 .3')
  .hpf(hatCut)
  .pan(rand.range(0.4, 0.7))
  .gain(drums.hats.vol.mul(0.6).mul(hatMode).mul(tlCurve('hats')))

const ohD = cat(
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ dub_oh:2 ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ dub_oh:2 ~',
  '~ ~ ~ dub_oh:1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ dub_oh:2 ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ [dub_oh:2 dub_oh:3] ~ dub_oh:2 ~'
)
$: s(sec({ INTRO2: ohD, DROP1: ohD, DROP2: ohD, RIDDIM: ohD, DROP3: ohD })).cut(1)
  .hpf(drums.ohat.cut)
  .pan(0.6)
  .gain(drums.ohat.vol.mul(tlCurve('ohat')))

// percussion: rim ghosts, tin hits, tom fills at the end of 8-bar phrases
const pcA = m('~ ~ ~ dub_rim:0 ~ ~ ~ ~ ~ dub_rim:1 ~ ~ ~ ~ ~ ~')
const pcB = m('~ ~ ~ ~ ~ ~ dub_rim:0 ~ ~ ~ ~ ~ ~ dub_perc:0 ~ ~')
const pcC = m('~ ~ ~ ~ ~ ~ dub_rim:0 ~ ~ ~ ~ ~ [dub_perc:1 dub_perc:1] ~ dub_perc:2 ~')
const percDrop = cat(pcA, pcB, pcA, pcC, pcA, pcB, pcA, '~ ~ ~ [dub_tom:0 dub_tom:1 dub_tom:2 dub_tom:2]')
const percBuild = cat(
  pcA, pcB, pcA, pcC, pcA, pcB,
  '[dub_tom:2 dub_tom:2] [dub_tom:1 dub_tom:1] [dub_tom:0 dub_tom:0] dub_tom:0',
  'dub_tom:2*2 dub_tom:1*4 dub_tom:0*8 ~'
)
$: s(sec({
  INTRO2: percDrop, BUILD1: percBuild, DROP1: percDrop, BREAK: pcB, BUILD2: percBuild,
  DROP2: percDrop, RIDDIM: percDrop, DROP3: percDrop, OUTRO: pcB,
}))
  .room(drums.perc.room.mul(verb)).roomsize(2)
  .gain(drums.perc.vol.mul(tlCurve('perc')))

// crash at every 8 bars
$: s('dub_cr').n('<0 1>').slow(8).late(0)
  .gain(drums.crash.vol.mul(tlCurve('crash')))

// ---------------------------------------------------------------- harmony / melody
const prog = m('<[f3,ab3,c4,eb4] [db3,f3,ab3,c4] [ab3,c4,eb4,g4] [eb3,g3,bb3,d4]>/2')

$: note(prog).s('supersaw')
  .unison(4).detune(0.4).spread(0.9)
  .attack(1.2).release(1.5)
  .lpf(hi.pad.cut.mul(autoCurve('hi.pad.cut')))
  .room(hi.pad.room.mul(verb)).roomsize(5)
  .gain(hi.pad.vol.mul(tlCurve('pad')))

$: note(prog).arp('0 1 2 3 2 1 3 2 1 2 3 2 1 0 1 2').s('sawtooth')
  .clip(0.6).attack(0.002).decay(0.18).sustain(0).release(0.05)
  .lpf(hi.arp.cut).lpenv(3).lpa(0.002).lpd(0.14).lps(0)
  .delay(0.35).delaytime(BAR / 8 * 1.5).delayfeedback(0.45)
  .room(hi.arp.room.mul(verb)).roomsize(3)
  .gain(hi.arp.vol.mul(tlCurve('arp')))

const melody = cat(
  'c5 ~ ~ c5 ab4 ~ f4 ~',
  'db5 ~ ~ db5 c5 ~ ab4 ~',
  'eb5 ~ ~ eb5 c5 ~ ab4 ~',
  'd5 ~ bb4 ~ g4 ~ bb4 c5',
  'f5 ~ eb5 c5 ~ ab4 c5 ~',
  'ab5 ~ f5 ~ db5 ~ f5 ab5',
  'c6 ~ ab5 ~ eb5 ~ c5 ~',
  'bb5 ~ g5 ~ d5 ~ ~ ~'
)
$: note(melody).s('supersaw')
  .unison(3).detune(0.25).spread(0.6)
  .clip(0.9).attack(0.01).release(0.4)
  .lpf(hi.lead.cut.mul(autoCurve('hi.lead.cut'))).lpq(2)
  .delay(0.3).delaytime(BAR / 8 * 1.5).delayfeedback(0.4)
  .room(hi.lead.room.mul(verb)).roomsize(4)
  .gain(hi.lead.vol.mul(tlCurve('lead')))

// ---------------------------------------------------------------- fx
// riser: pitch, filter and volume all climb over the 8 bars of a build
$: note('f3').s('sawtooth').slow(8)
  .attack(BAR * 7).release(0.3)
  .penv(24).pattack(BAR * 8).pdecay(0.01).psustain(1)
  .lpf(hi.fx.cut).lpenv(5).lpa(BAR * 8).lpd(0.01).lps(1)
  .room(0.3).roomsize(3)
  .gain(hi.fx.vol.mul(0.5).mul(tlCurve('fx')).mul(sec({ BUILD1: pure(1), BUILD2: pure(1) })))

$: s('white').slow(8)
  .attack(BAR * 7).release(0.4)
  .hpf(200).hpenv(5).hpa(BAR * 8).hpd(0.01).hps(1)
  .gain(hi.fx.vol.mul(0.7).mul(tlCurve('fx')).mul(sec({ BUILD1: pure(1), BUILD2: pure(1) })))

// impact boom at the start of every drop
$: note('f1').s('sine').slow(8)
  .clip(1).attack(0.001).decay(1.6).sustain(0).release(0.2)
  .penv(36).pattack(0.001).pdecay(0.25).psustain(0)
  .room(0.3).roomsize(4)
  .gain(hi.fx.vol.mul(2.2).mul(tlCurve('fx')).mul(sec({ DROP1: pure(1), DROP2: pure(1), RIDDIM: pure(1), DROP3: pure(1) })))

// atmosphere: crackle and a slow noise swell
$: stack(
  s('crackle').density(0.2).slow(8).gain(0.5),
  s('pink').slow(8).attack(BAR * 2).release(BAR * 2).lpf(1400).gain(0.5)
)
  .room(0.3).roomsize(4)
  .gain(hi.fx.vol.mul(0.8).mul(tlCurve('fx')).mul(sec({ INTRO: pure(1), INTRO2: pure(1), BREAK: pure(1), OUTRO: pure(1) })))
