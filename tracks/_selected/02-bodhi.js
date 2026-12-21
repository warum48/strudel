// DUB TECHNO · BODHI · 104 BPM
// @roots d d d d bb bb bb bb
setcpm(104 / 4)

if (typeof samples === 'function') {
  samples('github:tidalcycles/uzu-drumkit')
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['half', 'drag', 'step', 'strip'],
    harmony: ['dark', 'ghost'],
  },
}

const play = slider(1, 0, 2, 1)
const mode = slider(0, 0, 3, 1)
const harmony = slider(0, 0, 1, 1)
const holdBar = slider(0, 0, 191, 1)
const verb = slider(0.65, 0, 1, 0.01)

const instruments = {
  atmos: {
    hiss: {
      name: 'Vinyl',
      vol: slider(0.05, 0, 0.3, 0.01),
      cut: slider(3200, 200, 10000, 20),
      hpf: slider(80, 20, 600, 10),
    },
    air: {
      name: 'Air',
      vol: slider(0.03, 0, 0.3, 0.01),
      cut: slider(450, 100, 5000, 20),
      lfo: slider(0.7, 0, 6, 0.1),
    },
    field: {
      name: 'Field',
      vol: slider(0.035, 0, 0.3, 0.01),
      cut: slider(650, 100, 5000, 20),
    },
  },
  drums: {
    kick: {
      name: 'Muted kick',
      vol: slider(0.45, 0, 0.5, 0.01),
      cut: slider(240, 80, 700, 5),
      shape: slider(0.32, 0, 0.8, 0.01),
      decay: slider(0.55, 0.1, 1.6, 0.01),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.3, 0, 0.5, 0.01),
      cut: slider(2800, 400, 10000, 50),
      decay: slider(0.18, 0.03, 0.8, 0.01),
      room: slider(0.4, 0, 1, 0.01),
    },
    hat: {
      name: 'Shuffled hats',
      vol: slider(0.22, 0, 0.5, 0.01),
      cut: slider(6500, 800, 14000, 50),
      swing: slider(0.12, 0, 0.3, 0.01),
      decay: slider(0.06, 0.02, 0.4, 0.01),
    },
    open: {
      name: 'Open hat',
      vol: slider(0.12, 0, 0.5, 0.01),
      cut: slider(6000, 800, 12000, 50),
      decay: slider(0.2, 0.03, 0.8, 0.01),
    },
    rim: {
      name: 'Rim',
      vol: slider(0.15, 0, 0.5, 0.01),
      cut: slider(4200, 400, 12000, 50),
      decay: slider(0.05, 0.02, 0.3, 0.01),
      echo: slider(0.25, 0, 0.8, 0.01),
    },
    shaker: {
      name: 'Shaker',
      vol: slider(0.05, 0, 0.5, 0.01),
      cut: slider(7000, 800, 14000, 100),
    },
    click: {
      name: 'Clicks',
      vol: slider(0.04, 0, 0.4, 0.01),
      cut: slider(9000, 1000, 16000, 100),
      echo: slider(0.3, 0, 0.8, 0.01),
    },
  },
  bass: {
    sub: {
      name: 'Sub ≤80',
      vol: slider(0.5, 0, 1.1, 0.01),
      cut: slider(70, 40, 80, 1),
      decay: slider(1.3, 0.2, 3, 0.01),
    },
    growl: {
      name: 'Growl (mid)',
      vol: slider(0.25, 0, 0.8, 0.01),
      cut: slider(345, 100, 1000, 5),
      q: slider(7, 0, 18, 0.5),
      lfo: slider(0.55, 0, 4, 0.05),
      sync: slider(0.5, 0.0625, 2, 0.0625),
      grit: slider(0.28, 0, 0.8, 0.01),
      decay: slider(0.9, 0.1, 2.5, 0.01),
    },
  },
  chords: {
    pad: {
      name: 'Vowel pad',
      vol: slider(0.18, 0, 0.7, 0.01),
      cut: slider(850, 80, 5000, 10),
      hpf: slider(100, 20, 600, 10),
      q: slider(2.2, 0, 20, 0.5),
      lfo: slider(0.35, 0, 6, 0.05),
      det: slider(0.09, 0, 0.4, 0.01),
      fb: slider(0.6, 0, 1, 0.01),
    },
    stab: {
      name: 'Dub stab',
      vol: slider(0.14, 0, 0.8, 0.01),
      cut: slider(950, 100, 6000, 10),
      res: slider(9.5, 0, 18, 0.5),
      decay: slider(0.71, 0.05, 1.8, 0.01),
      room: slider(0.63, 0, 1, 0.01),
    },
  },
  moog: {
    note: {
      name: 'Moog note',
      vol: slider(0.2, 0, 0.6, 0.01),
      octave: slider(2, 0, 4, 1),
      cut: slider(940, 100, 4000, 10),
      q: slider(3, 0, 18, 0.5),
      det: slider(0.08, 0, 0.3, 0.01),
      attack: slider(0.45, 0.005, 1, 0.005),
      decay: slider(2.39, 0.2, 4, 0.01),
      sustain: slider(0.49, 0, 1, 0.01),
      release: slider(2.4, 0.1, 6, 0.01),
      shape: slider(0.12, 0, 0.8, 0.01),
      lfo: slider(1.45, 0, 4, 0.05),
      sync: slider(0.4375, 0.0625, 2, 0.0625),
      echo: slider(0.5, 0, 1, 0.01),
      room: slider(0.94, 0, 1, 0.01),
      slide: slider(0.135, 0, 0.3, 0.005),
    },
    arp: {
      name: 'Moog arp',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(2200, 200, 5000, 10),
      q: slider(4, 0, 18, 0.5),
      det: slider(0.04, 0, 0.3, 0.01),
      attack: slider(0.02, 0.005, 0.5, 0.005),
      decay: slider(0.32, 0.03, 1.5, 0.01),
      sustain: slider(0.15, 0, 1, 0.01),
      release: slider(1.1, 0.05, 3, 0.01),
      shape: slider(0.08, 0, 0.8, 0.01),
      lfo: slider(0.25, 0, 4, 0.05),
      sync: slider(1.3125, 0.0625, 2, 0.0625),
      echo: slider(0.76, 0, 1, 0.01),
      room: slider(0.85, 0, 1, 0.01),
      pace: slider(4, 4, 16, 1),
    },
  },
  fx: {
    dub: {
      name: 'Dub delay',
      send: slider(0.6, 0, 1, 0.01),
      time: slider(0.375, 0.0625, 0.75, 0.0625),
      feedback: slider(0.75, 0, 0.85, 0.01),
    },
    reverb: {
      name: 'Reverb',
      size: slider(10, 1, 20, 0.5),
    },
  },
}
const { atmos, drums, bass, chords, moog, fx } = instruments

const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { hiss: 1, air: 1, field: 1, kick: 0, snare: 0, hat: 0, open: 0, rim: 0, shaker: 0, click: 0, sub: 0, growl: 0, pad: 1, stab: 0, moogNote: 1, moogArp: 0, mode: 0, harmony: 0 } },
  { bars: 8, name: 'INTRO 2', values: { hiss: 1, air: 1, field: 1, kick: 0, snare: 0, hat: 0, open: 0, rim: 0, shaker: 0, click: 0, sub: 0, growl: 0, pad: 1, stab: 1, moogNote: 1, moogArp: 0, mode: 0, harmony: 0 } },
  { bars: 16, name: 'A', values: { hiss: 1, air: 1, field: 1, kick: 1, snare: 1, hat: 0, open: 0, rim: 1, shaker: 0, click: 0, sub: 1, growl: 0, pad: 1, stab: 1, moogNote: 1, moogArp: 0, mode: 0, harmony: 0 } },
  { bars: 8, name: 'BUILD', values: { hiss: 1, air: 1, field: 1, kick: 1, snare: 1, hat: 1, open: 0, rim: 1, shaker: 0, click: 1, sub: 1, growl: 1, pad: 1, stab: 1, moogNote: 1, moogArp: 1, mode: 0, harmony: 0 } },
  { bars: 16, name: 'MAIN 1', values: { hiss: 1, air: 1, field: 1, kick: 1, snare: 1, hat: 1, open: 1, rim: 1, shaker: 1, click: 0, sub: 1, growl: 1, pad: 1, stab: 1, moogNote: 1, moogArp: 1, mode: 0, harmony: 0 } },
  { bars: 16, name: 'BREAK', values: { hiss: 1, air: 1, field: 1, kick: 0, snare: 0, hat: 1, open: 1, rim: 0, shaker: 1, click: 1, sub: 1, growl: 0, pad: 1, stab: 1, moogNote: 1, moogArp: 1, mode: 3, harmony: 1 } },
  { bars: 24, name: 'MAIN 2', values: { hiss: 1, air: 1, field: 1, kick: 1, snare: 1, hat: 1, open: 1, rim: 1, shaker: 1, click: 0, sub: 1, growl: 1, pad: 1, stab: 1, moogNote: 1, moogArp: 1, mode: 2, harmony: 0 } },
  { bars: 16, name: 'OUTRO', values: { hiss: 1, air: 1, field: 1, kick: 0, snare: 0, hat: 0, open: 0, rim: 0, shaker: 0, click: 0, sub: 0, growl: 1, pad: 1, stab: 1, moogNote: 1, moogArp: 1, mode: 0, harmony: 1 } },
]

const AUTOMATION = [
  { path: 'chords.pad.cut', points: [['INTRO', 0, 0.5], ['A', 0, 0.7], ['MAIN 1', 0, 1], ['BREAK', 0, 1.2], ['MAIN 2', 0, 0.8], ['OUTRO', 0, 1.3], ['OUTRO', 16, 0.2]] },
  { path: 'chords.stab.cut', points: [['BUILD', 0, 0.6], ['MAIN 1', 0, 1], ['BREAK', 0, 1.2], ['MAIN 2', 0, 0.7], ['MAIN 2', 8, 3.7], ['OUTRO', 0, 1.2], ['OUTRO', 16, 0.2]] },
  { path: 'bass.growl.cut', points: [['BUILD', 0, 0.5], ['MAIN 1', 0, 0.9], ['BREAK', 0, 1.2], ['MAIN 2', 0, 0.7], ['OUTRO', 0, 0.8], ['OUTRO', 16, 0]] },
  { path: 'moog.note.cut',  points: [['INTRO', 0, 0.7], ['A', 0, 1], ['BREAK', 0, 1.3], ['MAIN 2', 0, 0.8], ['MAIN 2', 10, 2.8], ['OUTRO', 0, 0.8], ['OUTRO', 16, 0]] },
  { path: 'moog.arp.cut',   points: [['BUILD', 0, 0.6], ['MAIN 1', 0, 1], ['BREAK', 0, 0.8], ['BREAK', 4, 1.9], ['MAIN 2', 0, 0.7], ['MAIN 2', 10, 1.2], ['OUTRO', 0, 0.2], ['OUTRO', 16, 0]] },
  { path: 'moog.arp.pace',  points: [['MAIN 1', 8, 1], ['MAIN 1', 9, 4], ['MAIN 1', 11, 4], ['MAIN 1', 12, 1], ['BREAK', 2, 1], ['BREAK', 3, 4], ['BREAK', 5, 4], ['BREAK', 6, 1], ['BREAK', 12, 1], ['BREAK', 13, 4], ['BREAK', 15, 4], ['MAIN 2', 0, 1], ['MAIN 2', 6, 1], ['MAIN 2', 7, 4], ['MAIN 2', 9, 4], ['MAIN 2', 10, 1], ['MAIN 2', 16, 1], ['MAIN 2', 17, 4], ['MAIN 2', 19, 4], ['MAIN 2', 20, 1]] },
  { path: 'atmos.field.cut', points: [['INTRO', 0, 0.7], ['MAIN 1', 0, 1], ['BREAK', 0, 1.2], ['MAIN 2', 0, 1], ['OUTRO', 0, 0.4], ['OUTRO', 16, 0.2]] },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)
const sectionStart = (name) => {
  let at = 0
  for (const s of TIMELINE) {
    if (s.name === name) return at
    at += s.bars
  }
  return TL_TOTAL
}
const autoPoints = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  return pts.map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}
const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  let at = 0
  for (let i = 0; i < TIMELINE.length; i++) {
    at += TIMELINE[i].bars
    if (bar < at) return i
  }
  return TIMELINE.length - 1
}
const holdIndex = holdBar.fmap((bar) => sectionAt(Math.max(0, Math.round(bar))))
const sectionValue = (key) => holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) => {
  const base = tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}
const autoSwitch = (key, knob) => tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeAuto = autoSwitch('mode', mode)
const harmonyAuto = autoSwitch('harmony', harmony)
const hA = harmonyAuto.fmap((v) => (v === 0 ? 1 : 0))
const hB = harmonyAuto.fmap((v) => (v === 1 ? 1 : 0))
const autoValueAt = (path, bar) => {
  const pts = autoPoints(path)
  if (!pts.length) return 1
  if (bar < pts[0][0]) return 1
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (bar <= b) return a === b ? vb : va + ((vb - va) * (bar - a)) / (b - a)
  }
  return pts[pts.length - 1][1]
}
const autoAt = (path) => autoCurve(path).mul(songGate).add(loopGate).add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))
const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
const phrase = (bars) => m('<' + bars.join(' ') + '>')

const SUB = phrase([
  '[d1 ~ ~ ~ ~ ~ ~ ~ ~ ~ d1 ~ ~ ~ ~ ~]',
  '[d1 ~ ~ ~ ~ ~ ~ ~ ~ ~ d1 ~ ~ ~ ~ ~]',
  '[d1 ~ ~ ~ ~ ~ ~ ~ ~ ~ d1 ~ ~ ~ ~ ~]',
  '[d1 ~ ~ ~ ~ ~ ~ ~ ~ ~ d1 ~ ~ ~ ~ ~]',
  '[bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~ bb1 ~ ~ ~ ~ ~]',
  '[bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~ bb1 ~ ~ ~ ~ ~]',
  '[bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~ bb1 ~ ~ ~ ~ ~]',
  '[bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~ bb1 ~ ~ ~ ~ ~]',
])
const GROWL = phrase([
  '[d2 ~ ~ ~ ~ ~ a1 ~]', '[~ ~ f2 ~ ~ ~ ~ ~]', '[d2 ~ ~ ~ c2 ~ ~ ~]', '[~ ~ ~ ~ ~ g1 ~ ~]',
  '[bb1 ~ ~ ~ ~ ~ f2 ~]', '[~ ~ d2 ~ ~ ~ ~ ~]', '[bb1 ~ ~ ~ a1 ~ ~ ~]', '[~ ~ ~ ~ ~ f2 ~ ~]',
])
const PAD_A = phrase([
  '[d3,f3,a3,c4,e4]', '[d3,f3,a3,c4,e4]', '[d3,f3,a3,c4,e4]', '[d3,f3,a3,c4,e4]',
  '[bb2,d3,f3,c4,a4]', '[bb2,d3,f3,c4,a4]', '[bb2,d3,f3,c4,a4]', '[bb2,d3,f3,c4,a4]',
])
const PAD_B = phrase([
  '[d3,a3,e4]', '[d3,a3,e4]', '[d3,a3,e4]', '[d3,a3,e4]',
  '[bb3,f4,c5]', '[bb3,f4,c5]', '[bb3,f4,c5]', '[bb3,f4,c5]',
])
const STAB = phrase([
  '[[d3,f3,a3,c4] ~ ~ ~ ~ ~ ~ ~]', '[~ ~ ~ ~ ~ ~ ~ ~]', '[~ ~ [d3,f3,a3,c4] ~ ~ ~ ~ ~]', '[~ ~ ~ ~ ~ ~ ~ ~]',
  '[~ ~ ~ ~ [bb3,d4,f4,a4] ~ ~ ~]', '[~ ~ ~ ~ ~ ~ ~ ~]', '[~ ~ [bb3,d4,f4,a4] ~ ~ ~ ~ ~]', '[~ ~ ~ ~ ~ ~ ~ ~]',
])
const MOOG = phrase([
  '[~ ~ ~ ~ ~ ~ ~ d3]', '[~ ~ ~ ~ ~ ~ ~ ~]', '[~ ~ ~ ~ ~ ~ a2 ~]', '[~ ~ ~ ~ ~ ~ ~ ~]',
  '[~ ~ ~ ~ ~ ~ ~ bb2]', '[~ ~ ~ ~ ~ ~ ~ ~]', '[~ ~ ~ ~ ~ ~ d3 ~]', '[~ ~ ~ ~ ~ ~ ~ ~]',
])
const MOOG_ARP_CHORDS = phrase([
  '[d5,f5,a5]', '[a5,c6,e6]', '[d5,f5,a5]', '[f5,a5,c6]',
  '[bb3,f4,d5]', '[d4,f4,a4]', '[f4,a4,c5]', '[bb3,f4,d5]',
])

const kicks = [
  m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x'),
  m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'),
  m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x'),
]
const snares = [
  m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
]
const hats = [
  m('x*16'), m('x*8'), m('x*16'), m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
]
const opens = [
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~'),
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~'),
]
const rims = [
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ rim ~ ~ ~ ~'),
  m('~ ~ rim ~ ~ ~ ~ ~ ~ rim ~ ~ ~ ~ rim ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ rim ~ ~ ~ ~ ~'),
  m('~ ~ ~ rim ~ ~ ~ ~ ~ ~ ~ ~ rim ~ ~ ~'),
]
const kickPat = modeAuto.pick(kicks)
const snarePat = modeAuto.pick(snares)
const hatPat = modeAuto.pick(hats)
const openPat = modeAuto.pick(opens)
const rimPat = modeAuto.pick(rims)

$: s('crackle')
  .gain(atmos.hiss.vol.mul(tlOr('hiss')))
  .lpf(atmos.hiss.cut).hpf(atmos.hiss.hpf)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .mask(gateOf('hiss')).filter(audible)

$: s('pink')
  .gain(atmos.air.vol.mul(tlOr('air')))
  .lpf(atmos.air.cut).hpf(150).lpq(0.7)
  .lpdepth(atmos.air.lfo).lpsync(0.125).lpdc(0)
  .room(verb).roomsize(fx.reverb.size)
  .mask(gateOf('air')).filter(audible)

$: s('wind:0')
  .loopAt(8)
  .gain(atmos.field.vol.mul(tlOr('field')))
  .lpf(atmos.field.cut.mul(autoAt('atmos.field.cut'))).hpf(200)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .pan(sine.slow(64).range(0.3, 0.7))
  .mask(gateOf('field')).filter(audible)

$: s('bd*16')
  .struct(kickPat)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .lpf(drums.kick.cut).lpq(1).shape(drums.kick.shape)
  .decay(drums.kick.decay).sustain(0).release(0.12)
  .mask(gateOf('kick')).filter(audible)
  ._scope()

$: s('sd*16')
  .struct(snarePat)
  .gain(drums.snare.vol.mul(tlOr('snare')))
  .lpf(drums.snare.cut).hpf(180).lpq(1.5)
  .decay(drums.snare.decay).sustain(0)
  .room(drums.snare.room.mul(verb)).roomsize(fx.reverb.size)
  .mask(gateOf('snare')).filter(audible)
  ._scope()

$: s('hh*16')
  .struct(hatPat)
  .swingBy(drums.hat.swing, 8)
  .gain(drums.hat.vol.mul(tlOr('hat')).mul('<0.35 0.12 0.22 0.1 0.3 0.12 0.18 0.08 0.32 0.12 0.2 0.1 0.28 0.12 0.16 0.07>'))
  .lpf(drums.hat.cut).hpf(600).lpq(1)
  .decay(drums.hat.decay).sustain(0)
  .delay(fx.dub.send.mul(0.2)).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback.mul(0.4))
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('hat')).filter(audible)

$: s('oh*16')
  .struct(openPat)
  .gain(drums.open.vol.mul(tlOr('open')))
  .lpf(drums.open.cut).hpf(500)
  .decay(drums.open.decay).sustain(0)
  .delay(fx.dub.send.mul(0.3)).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback.mul(0.5))
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .mask(gateOf('open')).filter(audible)

$: s('rim*16')
  .struct(rimPat)
  .gain(drums.rim.vol.mul(tlOr('rim')))
  .lpf(drums.rim.cut).hpf(600).lpq(2)
  .decay(drums.rim.decay).sustain(0)
  .pan(rand.mul(1.2).sub(0.6))
  .delay(drums.rim.echo.mul(fx.dub.send)).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback.mul(0.6))
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('rim')).filter(audible)

$: s('sh*16')
  .gain(drums.shaker.vol.mul(tlOr('shaker')).mul(0.5))
  .lpf(drums.shaker.cut).hpf(3000)
  .decay(0.03).sustain(0)
  .pan(rand.mul(0.8).add(0.1))
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('shaker')).filter(audible)

$: s('click:0')
  .struct('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~')
  .gain(drums.click.vol.mul(tlOr('click')))
  .lpf(drums.click.cut).hpf(2000)
  .decay(0.03).sustain(0)
  .pan(rand.mul(1.6).sub(0.8))
  .delay(drums.click.echo.mul(fx.dub.send)).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('click')).filter(audible)

$: SUB
  .s('sine')
  .gain(bass.sub.vol.mul(tlOr('sub')))
  .lpf(bass.sub.cut).lpq(1).shape(0.1)
  .attack(0.01).decay(bass.sub.decay).sustain(0.8).release(0.5)
  .mask(gateOf('sub')).filter(audible)

$: note(GROWL)
  .s('sawtooth').unison(2).detune(0.04)
  .gain(bass.growl.vol.mul(tlOr('growl')))
  .lpf(bass.growl.cut.mul(autoAt('bass.growl.cut'))).lpq(bass.growl.q).ftype('24db')
  .lpdepth(bass.growl.lfo).lpsync(bass.growl.sync).lpdc(0)
  .shape(bass.growl.grit)
  .attack(0.02).decay(bass.growl.decay).sustain(0.6).release(0.5)
  .mask(gateOf('growl')).filter(audible)
  ._pianoroll()

$: note(PAD_A)
  .s('sawtooth').partials([1, 0.5])
  .unison(1).detune(chords.pad.det).vowel('<a o>')
  .gain(chords.pad.vol.mul(tlOr('pad')).mul(hA))
  .lpf(chords.pad.cut.mul(autoAt('chords.pad.cut'))).hpf(chords.pad.hpf).lpq(chords.pad.q.mul(chords.pad.fb)).ftype('24db')
  .lpdepth(chords.pad.lfo.mul(chords.pad.fb)).lpsync(0.25).lpdc(0)
  .chorus(chords.pad.fb.mul(0.5))
   .attack(3).decay(3).sustain(0.9).release(6)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .mask(gateOf('pad').mul(hA).fmap((v) => v > 0.001)).filter(audible)

$: note(PAD_B)
  .s('triangle').partials([1, 0.3])
  .unison(2).detune(chords.pad.det.mul(1.5))
  .gain(chords.pad.vol.mul(tlOr('pad')).mul(hB))
  .lpf(chords.pad.cut.mul(1.3).mul(autoAt('chords.pad.cut'))).hpf(300).lpq(chords.pad.q.mul(0.7).mul(chords.pad.fb))
  .lpdepth(chords.pad.lfo.mul(chords.pad.fb)).lpsync(0.25).lpdc(0)
  .chorus(chords.pad.fb.mul(0.7))
   .attack(4).decay(4).sustain(0.9).release(8)
  .room(verb).roomsize(fx.reverb.size)
  .mask(gateOf('pad').mul(hB).fmap((v) => v > 0.001)).filter(audible)

$: note(STAB)
  .s('sawtooth').unison(2).detune(0.05)
  .gain(chords.stab.vol.mul(tlOr('stab')))
  .lpf(chords.stab.cut.mul(autoAt('chords.stab.cut'))).hpf(180).lpq(chords.stab.res).ftype('24db')
  .attack(0.005).decay(chords.stab.decay).sustain(0).release(0.8)
  .delay(fx.dub.send).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback)
  .room(chords.stab.room.mul(verb)).roomsize(fx.reverb.size)
  .mask(gateOf('stab')).filter(audible)

$: note(MOOG)
  .withValue((v) => (o) => ({ ...v, note: midi2note(noteToMidi(v.note) + o * 12) }))
  .appLeft(moog.note.octave.sub(2))
  .s('sawtooth').unison(2).detune(moog.note.det)
  .gain(moog.note.vol.mul(tlOr('moogNote')))
  .lpf(moog.note.cut.mul(autoAt('moog.note.cut'))).hpf(180).lpq(moog.note.q).ftype('24db')
  .lpdepth(moog.note.lfo).lpsync(moog.note.sync).lpdc(0)
  .shape(moog.note.shape).slide(moog.note.slide)
  .attack(moog.note.attack).decay(moog.note.decay).sustain(moog.note.sustain).release(moog.note.release)
  .delay(fx.dub.send.mul(moog.note.echo)).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback)
  .room(verb.mul(moog.note.room)).roomsize(fx.reverb.size)
  .mask(gateOf('moogNote')).filter(audible)

$: note(MOOG_ARP_CHORDS)
  .arp(run(moog.arp.pace.mul(autoAt('moog.arp.pace'))))
  .s('sawtooth').unison(2).detune(moog.arp.det)
  .gain(moog.arp.vol.mul(tlOr('moogArp')))
  .lpf(moog.arp.cut.mul(autoAt('moog.arp.cut'))).hpf(300).lpq(moog.arp.q).ftype('24db')
  .lpdepth(moog.arp.lfo).lpsync(moog.arp.sync).lpdc(0)
  .shape(moog.arp.shape)
  .attack(moog.arp.attack).decay(moog.arp.decay).sustain(moog.arp.sustain).release(moog.arp.release)
  .delay(fx.dub.send.mul(moog.arp.echo)).delaytime(fx.dub.time).delayfeedback(fx.dub.feedback.mul(0.7))
  .room(verb.mul(moog.arp.room)).roomsize(fx.reverb.size)
  .pan(sine.slow(16).range(0.35, 0.65))
  .mask(gateOf('moogArp')).filter(audible)
  ._pianoroll()
const HARMONY = {
  // Track harmony for the Harmony Bus: key + per-bar chord segments.
  version: 1,
  hash: '9ebddb6d',
  key: { root: 2, mode: 'aeolian' },
  bars: 112,
  segments: [
    { bar: 0, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 4, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 8, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 12, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 16, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 20, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 24, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 28, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.99 },
    { bar: 32, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.95 },
    { bar: 36, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 40, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.95 },
    { bar: 44, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 48, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 52, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 56, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.81 },
    { bar: 60, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.81 },
    { bar: 64, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.84 },
    { bar: 68, bars: 3, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.85 },
    { bar: 71, bars: 1, root: 10, quality: 'sus2', pcs: [0, 5, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.73 },
    { bar: 72, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.95 },
    { bar: 76, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 80, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.95 },
    { bar: 84, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 88, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 92, bars: 4, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.96 },
    { bar: 96, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.86 },
    { bar: 100, bars: 3, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.88 },
    { bar: 103, bars: 1, root: 5, quality: 'sus4', pcs: [0, 5, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.79 },
    { bar: 104, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.86 },
    { bar: 108, bars: 3, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.88 },
    { bar: 111, bars: 1, root: 5, quality: 'sus4', pcs: [0, 5, 10], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.79 },
  ],
};
