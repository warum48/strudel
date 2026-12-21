// DARKWAVE · EIN FEST · 124 BPM
setcpm(124 / 4)

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['drive', 'push', 'half', 'stomp'],
    arpVar: ['low', 'high'],
    leadVar: ['verse', 'chorus'],
  },
  switchTargets: {
    arpVar: 'keys.arp',
    leadVar: 'keys.lead',
  },
}

const play = slider(1, 0, 2, 1)
const mode = slider(0, 0, 3, 1)
const arpVar = slider(0, 0, 1, 1)
const leadVar = slider(0, 0, 1, 1)
const holdBar = slider(0, 0, 127, 1)

const verb = slider(0.9, 0, 1, 0.01)
const tape = slider(0.4, 0, 1, 0.01)

const instruments = {
  drums: {
    kick: {
      name: 'Kick',
      vol: slider(0.62, 0, 1, 0.01),
      cut: slider(1200, 300, 6000, 20),
      tune: slider(1, 0.7, 1.4, 0.01),
      decay: slider(0.3, 0.08, 0.6, 0.01),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.4, 0, 0.8, 0.01),
      cut: slider(4200, 800, 9000, 20),
      decay: slider(0.18, 0.05, 0.5, 0.01),
      room: slider(0.7, 0, 1, 0.01),
    },
    clap: {
      name: 'Clap',
      vol: slider(0.24, 0, 0.6, 0.01),
      cut: slider(3600, 800, 9000, 20),
      decay: slider(0.16, 0.04, 0.4, 0.01),
      room: slider(0.6, 0, 1, 0.01),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(9000, 2000, 14000, 50),
      decay: slider(0.05, 0.02, 0.2, 0.005),
      human: slider(0.15, 0, 0.6, 0.01),
    },
    ohat: {
      name: 'Open hat',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(7200, 1500, 12000, 50),
      decay: slider(0.24, 0.05, 0.6, 0.01),
    },
    tom: {
      name: 'Toms',
      vol: slider(0.18, 0, 0.7, 0.01),
      cut: slider(2400, 400, 8000, 20),
      decay: slider(0.22, 0.05, 0.6, 0.01),
    },
    rim: {
      name: 'Rim / click',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(5200, 800, 12000, 20),
      decay: slider(0.06, 0.02, 0.2, 0.005),
      echo: slider(0.18, 0, 0.6, 0.01),
    },
  },
  low: {
    bass: {
      name: 'Pulse bass',
      vol: slider(0.44, 0, 1, 0.01),
      cut: slider(80, 40, 300, 5),
      res: slider(6, 0, 18, 0.5),
      env: slider(2.4, 0, 8, 0.1),
      decay: slider(0.16, 0.04, 0.5, 0.01),
      pw: slider(0.35, 0.1, 0.5, 0.01),
      punch: slider(4, 0, 12, 0.5),
    },
    sub: {
      name: 'Sub',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(120, 40, 400, 5),
      decay: slider(0.5, 0.1, 1.2, 0.01),
    },
  },
  keys: {
    pad: {
      name: 'Hollow pad',
      vol: slider(0.13, 0, 0.5, 0.01),
      cut: slider(860, 300, 6000, 20),
      res: slider(8, 0, 12, 0.1),
      pw: slider(0.28, 0.05, 0.5, 0.01),
      det: slider(0.12, 0, 0.6, 0.01),
      atk: slider(0.9, 0.05, 3, 0.05),
      rel: slider(2.6, 0.4, 6, 0.1),
      chorus: slider(0.84, 0, 1, 0.01),
    },
    strings: {
      name: 'String machine',
      vol: slider(0.08, 0, 0.5, 0.01),
      cut: slider(1240, 400, 8000, 20),
      atk: slider(0.5, 0.05, 3, 0.05),
      rel: slider(2.2, 0.3, 6, 0.1),
      chorus: slider(0.75, 0, 1, 0.01),
    },
    bell: {
      name: 'Glass bell',
      vol: slider(0.28, 0, 0.5, 0.01),
      cut: slider(2420, 600, 10000, 20),
      fm: slider(2, 0, 6, 0.1),
      ratio: slider(2.01, 1, 4, 0.01),
      decay: slider(1.4, 0.2, 3, 0.05),
      rel: slider(2.2, 0.3, 5, 0.1),
      echo: slider(0.3, 0, 0.7, 0.01),
    },
    arp: {
      name: 'Arp',
      vol: slider(0.37, 0, 0.4, 0.01),
      cut: slider(3720, 400, 8000, 20),
      q: slider(2, 0.5, 16, 0.5),
      pw: slider(0.2, 0.05, 0.5, 0.01),
      decay: slider(0.07, 0.02, 0.3, 0.005),
      echo: slider(0.38, 0, 0.8, 0.01),
    },
    lead: {
      name: 'Lead',
      vol: slider(0.43, 0, 0.5, 0.01),
      cut: slider(860, 400, 8000, 20),
      q: slider(4, 0, 12, 0.5),
      pw: slider(0.35, 0.1, 0.5, 0.01),
      atk: slider(0.042, 0.002, 0.3, 0.002),
      decay: slider(0.28, 0.05, 0.8, 0.01),
      echo: slider(0.42, 0, 0.9, 0.01),
    },
  },
  atmos: {
    air: {
      name: 'Air',
      vol: slider(0.08, 0, 0.2, 0.005),
      cut: slider(1400, 200, 5000, 20),
      lfo: slider(0.5, 0, 2, 0.01),
    },
    tape: {
      name: 'Tape',
      vol: slider(0.05, 0, 0.2, 0.005),
      cut: slider(5200, 800, 12000, 20),
    },
    riser: {
      name: 'Noise riser',
      vol: slider(0.04, 0, 0.4, 0.01),
      cut: slider(5000, 800, 12000, 20),
      hpf: slider(400, 100, 2000, 10),
    },
  },
  fx: {
    reverb: { size: slider(6, 1, 10, 0.5) },
    delay: { time: slider(0.375, 0.125, 0.75, 0.005) },
  },
}
const { drums, low, keys, atmos, fx } = instruments

const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { kick: 0, snare: 0, clap: 0, hat: 0, ohat: 0, tom: 0, rim: 0, bass: 0, sub: 0, pad: 1, strings: 0, bell: 1, arp: 0, lead: 0, air: 1, tape: 1, riser: 0, mode: 2, arpVar: 0, leadVar: 0 } },
  { bars: 16, name: 'VERSE', values: { kick: 1, snare: 1, clap: 0, hat: 1, ohat: 0.2, tom: 0.2, rim: 0.3, bass: 1, sub: 0, pad: 1, strings: 0, bell: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 0, arpVar: 0, leadVar: 0 } },
  { bars: 8, name: 'PRE', values: { kick: 1, snare: 0.7, clap: 0.4, hat: 1, ohat: 0.4, tom: 0.8, rim: 0.4, bass: 1, sub: 0, pad: 1, strings: 1, bell: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 1, mode: 1, arpVar: 1, leadVar: 0 } },
  { bars: 16, name: 'CHORUS', values: { kick: 1, snare: 1, clap: 1, hat: 1, ohat: 0.7, tom: 0.5, rim: 0.2, bass: 1, sub: 1, pad: 1, strings: 1, bell: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 1, arpVar: 1, leadVar: 1 } },
  { bars: 8, name: 'INTERLUDE', values: { kick: 0, snare: 0, clap: 0, hat: 0.3, ohat: 0, tom: 0.5, rim: 0.4, bass: 1, sub: 0, pad: 1, strings: 1, bell: 1, arp: 1, lead: 0, air: 1, tape: 1, riser: 1, mode: 3, arpVar: 0, leadVar: 0 } },
  { bars: 16, name: 'VERSE 2', values: { kick: 1, snare: 1, clap: 0, hat: 0.8, ohat: 0.15, tom: 0.2, rim: 0.3, bass: 1, sub: 0, pad: 1, strings: 0, bell: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 2, arpVar: 0, leadVar: 0 } },
  { bars: 16, name: 'CHORUS 2', values: { kick: 1, snare: 1, clap: 1, hat: 1, ohat: 0.7, tom: 0.5, rim: 0.2, bass: 1, sub: 1, pad: 1, strings: 1, bell: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 1, arpVar: 1, leadVar: 1 } },
  { bars: 8, name: 'OUTRO', values: { kick: 0.5, snare: 0, clap: 0, hat: 0.4, ohat: 0, tom: 0.2, rim: 0.2, bass: 1, sub: 0, pad: 1, strings: 1, bell: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 3, arpVar: 0, leadVar: 0 } },
  { bars: 8, name: 'OUTRO 2', values: { kick: 0, snare: 0, clap: 0, hat: 0, ohat: 0, tom: 0, rim: 0, bass: 0, sub: 0, pad: 1, strings: 1, bell: 1, arp: 0, lead: 0, air: 1, tape: 1, riser: 0, mode: 3, arpVar: 0, leadVar: 0 } },
]

const AUTOMATION = [
  { path: 'keys.pad.cut',     points: [['INTRO', 0, 1], ['PRE', 0, 1.4], ['CHORUS', 0, 2.2], ['INTERLUDE', 0, 2.2], ['VERSE 2', 0, 1], ['CHORUS 2', 0, 2.2], ['OUTRO', 0, 1], ['OUTRO 2', 8, 0.15]] },
  { path: 'keys.strings.cut', points: [['INTERLUDE', 0, 1], ['VERSE 2', 0, 2], ['CHORUS 2', 0, 1.6], ['OUTRO', 0, 1.2], ['OUTRO 2', 0, 0.4], ['OUTRO 2', 8, 0.1]] },
  { path: 'keys.arp.cut',     points: [['VERSE', 0, 0.5], ['PRE', 0, 1.6], ['CHORUS', 0, 2.2], ['CHORUS', 8, 3.2], ['INTERLUDE', 0, 2.2], ['VERSE 2', 0, 1.2], ['CHORUS 2', 0, 3.4], ['OUTRO', 0, 2.4], ['OUTRO 2', 0, 1], ['OUTRO 2', 8, 0.2]] },
  { path: 'keys.arp.q',       points: [['VERSE 2', 0, 1], ['VERSE 2', 8, 2], ['CHORUS 2', 0, 1]] },
  { path: 'keys.lead.cut',    points: [['VERSE', 0, 0.3], ['PRE', 0, 1], ['CHORUS', 0, 2.6], ['CHORUS', 8, 1], ['INTERLUDE', 0, 2.6], ['VERSE 2', 0, 1], ['CHORUS 2', 0, 0.5], ['OUTRO', 0, 2.8], ['OUTRO 2', 0, 1.2], ['OUTRO 2', 8, 0.2]] },
  { path: 'low.bass.cut',     points: [['INTRO', 0, 1], ['PRE', 0, 1], ['CHORUS', 0, 1.3], ['INTERLUDE', 0, 1.3], ['VERSE 2', 0, 1], ['CHORUS 2', 0, 1.3], ['OUTRO', 0, 1], ['OUTRO 2', 0, 1], ['OUTRO 2', 8, 0.3]] },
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
const sectionValue = (key) =>
  holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) => {
  const base = tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeAuto = autoSwitch('mode', mode)
const arpAuto = autoSwitch('arpVar', arpVar)
const leadAuto = autoSwitch('leadVar', leadVar)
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
const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))
const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)

const figures = {
  chords: note(m('<[a3,c4,e4,b4] [bb2,d3,f3,a3] [f2,a2,c3,e3] [d3,f3,a3,c4]>')),
  pedal: note(m('<a1 a1 bb1 a1>')),
  sub: note(m('<a1 a1 a1 a1>')).slow(2),
  leadVerse: note(m('a3 c4 b3 a3 f4 e4 d4 c4')),
  leadChorus: note(m('e4 f4 e4 d4 c4 b3 a3 ~')),
  bell: note(m('<a4 ~ ~ ~ b4 ~ e5 ~>')).slow(2),
}
const { chords } = figures

const grooves = {
  kick: [
    m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
    m('x ~ ~ x x ~ ~ ~ x ~ ~ x x ~ ~ ~'),
    m('x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
    m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  ],
  snare: [
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
    m('~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ x'),
    m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ x ~ ~ ~'),
  ],
  hat: [
    m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
    m('x x x x x x x x x x x x x x x x'),
    m('x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~'),
    m('x ~ x x ~ x ~ x x ~ x ~ x x ~ ~'),
  ],
  bass: [
    m('x ~ x ~ x ~ x ~'),
    m('x ~ x x ~ x x ~'),
    m('x ~ ~ ~ x ~ ~ ~'),
    m('x x ~ x x ~ x x'),
  ],
}
const groove = (part) => modeAuto.pick(grooves[part])

$: s('bd').bank('RolandTR909').struct(groove('kick'))
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .lpf(drums.kick.cut).lpq(1)
  .speed(drums.kick.tune)
  .decay(drums.kick.decay).sustain(0).release(0.03)
  .duckorbit(2).duckdepth(0.4).duckattack(0.12)
  .mask(gateOf('kick'))
  .filter(audible)
  ._scope()

$: s('sd').bank('RolandTR909').struct(groove('snare'))
  .gain(drums.snare.vol.mul(tlOr('snare')))
  .lpf(drums.snare.cut).lpq(2).hpf(220)
  .decay(drums.snare.decay).sustain(0).release(0.06)
  .room(verb.mul(drums.snare.room)).roomsize(fx.reverb.size)
  .mask(gateOf('snare'))
  .filter(audible)
  ._scope()

$: s('cp').bank('RolandTR909').struct(groove('snare'))
  .gain(drums.clap.vol.mul(tlOr('clap')))
  .lpf(drums.clap.cut).hpf(600).lpq(1)
  .decay(drums.clap.decay).sustain(0)
  .room(verb.mul(drums.clap.room)).roomsize(fx.reverb.size)
  .mask(gateOf('clap'))
  .filter(audible)

$: s('hh').bank('RolandTR909').struct(groove('hat'))
  .sometimesBy(drums.hat.human, (x) => x.late(0.015))
  .gain(drums.hat.vol.mul(tlOr('hat')).mul(m('[1 .55 .8 .45]*4')))
  .lpf(drums.hat.cut).hpf(700)
  .decay(drums.hat.decay).sustain(0)
  .mask(gateOf('hat'))
  .filter(audible)

$: s('oh').bank('RolandTR909').struct(m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~'))
  .gain(drums.ohat.vol.mul(tlOr('ohat')))
  .lpf(drums.ohat.cut).hpf(500)
  .decay(drums.ohat.decay).sustain(0)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('ohat'))
  .filter(audible)

$: s('lt').bank('RolandTR808').struct('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~')
  .sometimesBy(0.5, (x) => x.struct('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x x ~'))
  .gain(drums.tom.vol.mul(tlOr('tom')))
  .lpf(drums.tom.cut).lpq(2)
  .decay(drums.tom.decay).sustain(0)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .mask(gateOf('tom'))
  .filter(audible)

$: s('rim').bank('RolandTR808').struct('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~')
  .gain(drums.rim.vol.mul(tlOr('rim')))
  .lpf(drums.rim.cut).hpf(900).lpq(2)
  .decay(drums.rim.decay).sustain(0)
  .delay(drums.rim.echo).delaytime(fx.delay.time).delayfeedback(0.3)
  .mask(gateOf('rim'))
  .filter(audible)

$: figures.pedal.struct(groove('bass'))
  .sometimesBy(0.14, (x) => x.add(note(12)))
  .s('pulse').pw(low.bass.pw).unison(1)
  .gain(low.bass.vol.mul(tlOr('bass')))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut')).mul(perlin.slow(8).range(0.85, 1))).lpq(low.bass.res).ftype('24db')
  .lpenv(low.bass.env).lpa(0.002).lpd(low.bass.decay).lpsustain(0.15)
  .penv(low.bass.punch).pattack(0.001).pdecay(0.05)
  .clip(0.9).decay(0.12).sustain(0.45).release(0.04)
  .orbit(2)
  .mask(gateOf('bass'))
  .filter(audible)
  ._pianoroll()

$: figures.sub.s('sine')
  .gain(low.sub.vol.mul(tlOr('sub')))
  .lpf(low.sub.cut)
  .attack(0.02).decay(low.sub.decay).sustain(0.8).release(0.3)
  .orbit(2)
  .mask(gateOf('sub'))
  .filter(audible)

$: chords.slow(2)
  .s('pulse').pw(keys.pad.pw).unison(2).detune(keys.pad.det)
  .gain(keys.pad.vol.mul(tlOr('pad')))
  .hpf(200)
  .lpf(keys.pad.cut.mul(autoAt('keys.pad.cut')).mul(perlin.slow(16).range(0.8, 1.2))).lpq(keys.pad.res)
  .attack(keys.pad.atk).decay(1.8).sustain(0.85).release(keys.pad.rel)
  .chorus(keys.pad.chorus)
  .room(verb).roomsize(fx.reverb.size)
  .mask(gateOf('pad'))
  .filter(audible)

$: chords.slow(2).add(note(12))
  .s('sawtooth').unison(4).detune(0.18)
  .gain(keys.strings.vol.mul(tlOr('strings')))
  .hpf(380)
  .lpf(keys.strings.cut.mul(autoAt('keys.strings.cut'))).lpq(1)
  .attack(keys.strings.atk).decay(2).sustain(0.8).release(keys.strings.rel)
  .chorus(keys.strings.chorus)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .mask(gateOf('strings'))
  .filter(audible)

$: figures.bell
  .s('sine').fmi(keys.bell.fm).fmh(keys.bell.ratio)
  .gain(keys.bell.vol.mul(tlOr('bell')))
  .lpf(keys.bell.cut)
  .attack(0.002).decay(keys.bell.decay).sustain(0).release(keys.bell.rel)
  .delay(keys.bell.echo).delaytime(fx.delay.time).delayfeedback(0.45)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.35, 0.65))
  .mask(gateOf('bell'))
  .filter(audible)

const arpLine = arpAuto.pick([
  chords.slow(2).arp('0 1 2 1 2 3 2 1'),
  chords.slow(2).arp('0 2 3 2 1 0 1 2').add(note(12)),
])
$: arpLine
  .s('pulse').pw(keys.arp.pw).unison(1)
  .gain(keys.arp.vol.mul(tlOr('arp')))
  .lpf(keys.arp.cut.mul(autoAt('keys.arp.cut'))).lpq(keys.arp.q.mul(autoAt('keys.arp.q')))
  .attack(0.002).decay(keys.arp.decay).sustain(0).release(0.05)
  .delay(keys.arp.echo).delaytime(fx.delay.time).delayfeedback(0.45)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.3, 0.7))
  .mask(gateOf('arp'))
  .filter(audible)

const leadLine = leadAuto.pick([
  figures.leadVerse.struct('x ~ ~ ~ x ~ ~ ~'),
  figures.leadChorus.struct('x ~ x ~ x ~ x ~'),
])
$: leadLine
  .s('square').pw(keys.lead.pw).unison(1)
  .gain(keys.lead.vol.mul(tlOr('lead')))
  .lpf(keys.lead.cut.mul(autoAt('keys.lead.cut'))).lpq(keys.lead.q)
  .attack(keys.lead.atk).decay(keys.lead.decay).sustain(0.3).release(0.2)
  .delay(keys.lead.echo).delaytime(fx.delay.time).delayfeedback(0.5)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.42, 0.58))
  .mask(gateOf('lead'))
  .filter(audible)
  ._pianoroll()

$: s('brown').struct('x*2')
  .gain(atmos.air.vol.mul(tlOr('air')))
  .lpf(atmos.air.cut.mul(atmos.air.lfo.fmap((v) => 0.5 + v * 4))).hpf(300)
  .mask(gateOf('air'))
  .filter(audible)

$: s('crackle').struct('x*2')
  .gain(atmos.tape.vol.mul(tape).mul(tlOr('tape')))
  .lpf(atmos.tape.cut).hpf(400)
  .mask(gateOf('tape'))
  .filter(audible)

$: s('white').slow(4)
  .gain(atmos.riser.vol.mul(tlOr('riser')))
  .hpf(atmos.riser.hpf)
  .lpf(atmos.riser.cut)
  .lpenv(2).lpa(6).lpd(2).lpsustain(0.2)
  .attack(2).decay(2).sustain(0.7).release(1.2)
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .mask(gateOf('riser'))
  .filter(audible)
const HARMONY = {
  // Track harmony for the Harmony Bus: key + per-bar chord segments.
  version: 1,
  hash: '78dfd8bf',
  key: { root: 9, mode: 'phrygian' },
  bars: 104,
  segments: [
    { bar: 0, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.85 },
    { bar: 2, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 4, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 6, bars: 2, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.77 },
    { bar: 8, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.9 },
    { bar: 10, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 12, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 14, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.78 },
    { bar: 15, bars: 1, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 16, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 18, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 20, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 22, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.77 },
    { bar: 23, bars: 1, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 24, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.92 },
    { bar: 26, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 28, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 30, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 31, bars: 1, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.77 },
    { bar: 32, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.84 },
    { bar: 34, bars: 2, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 36, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 38, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 39, bars: 1, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 40, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.9 },
    { bar: 42, bars: 2, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 44, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 46, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 47, bars: 1, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 48, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.86 },
    { bar: 50, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 52, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 54, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.77 },
    { bar: 55, bars: 1, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 56, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.9 },
    { bar: 58, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 60, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 62, bars: 2, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.75 },
    { bar: 64, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.83 },
    { bar: 66, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 68, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 70, bars: 2, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.75 },
    { bar: 72, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.9 },
    { bar: 74, bars: 2, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 76, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 78, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 79, bars: 1, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 80, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.84 },
    { bar: 82, bars: 2, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 84, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 86, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.74 },
    { bar: 87, bars: 1, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 88, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.92 },
    { bar: 90, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 92, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.82 },
    { bar: 94, bars: 1, root: 10, quality: 'maj9', pcs: [0, 2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.77 },
    { bar: 95, bars: 1, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.76 },
    { bar: 96, bars: 2, root: 9, quality: 'm9', pcs: [0, 4, 7, 9, 11], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.88 },
    { bar: 98, bars: 2, root: 10, quality: 'maj7', pcs: [2, 5, 9, 10], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 100, bars: 2, root: 5, quality: 'maj7', pcs: [0, 4, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.81 },
    { bar: 102, bars: 2, root: 2, quality: 'm7', pcs: [0, 2, 5, 9], scalePcs: [9, 10, 0, 2, 4, 5, 7], conf: 0.77 },
  ],
};
