// DARKWAVE · COLD HARBOUR · 120 BPM · B minor

// Everything is synthesized in the engine (no sample packs).
// Progression A: Bm - G - D - F#   (F# major = leading tone A#, the dark pull)
// Progression B: Bm - Em - G - F#
// 144 bars = 4:48. SONG plays the TIMELINE, LOOP plays everything with the knobs.

setcps(120 / 60 / 4)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.85, 0, 1.5, 0.01),
      pitch: slider(31, 26, 44, 1),
      sweep: slider(28, 0, 60, 1),
      decay: slider(0.34, 0.1, 0.8, 0.01),
      cut: slider(1400, 200, 4000, 50),
    },
    snare: {
      name: 'Gated Snare',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(1800, 500, 6000, 50),
      decay: slider(0.2, 0.05, 0.6, 0.01),
      room: slider(0.35, 0, 1, 0.01),
    },
    hat: {
      name: 'Closed Hat',
      mute: 'muteDrums',
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(7500, 3000, 14000, 100),
      decay: slider(0.045, 0.01, 0.15, 0.005),
    },
    ohat: {
      name: 'Open Hat',
      mute: 'muteDrums',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(6500, 3000, 14000, 100),
      decay: slider(0.22, 0.05, 0.6, 0.01),
    },
    tom: {
      name: 'Tribal Toms',
      mute: 'muteDrums',
      vol: slider(0.55, 0, 1, 0.01),
      decay: slider(0.3, 0.1, 0.8, 0.01),
      sweep: slider(7, 0, 24, 1),
      cut: slider(900, 200, 4000, 50),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Driving Bass',
      mute: 'muteLow',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(420, 80, 3000, 10),
      res: slider(3, 0, 15, 0.1),
      snap: slider(1.2, 0, 5, 0.1),
    },
    sub: {
      name: 'Sub',
      mute: 'muteLow',
      vol: slider(0.45, 0, 1, 0.01),
      cut: slider(160, 60, 400, 5),
    },
  },
  keys: {
    name: 'Keys',
    pad: {
      name: 'Cold Pad',
      mute: 'muteKeys',
      vol: slider(0.26, 0, 1, 0.01),
      cut: slider(1100, 200, 6000, 50),
      atk: slider(1.0, 0.05, 4, 0.05),
      det: slider(9, 0, 40, 1),
    },
    arp: {
      name: 'Square Arp',
      mute: 'muteKeys',
      vol: slider(0.26, 0, 1, 0.01),
      cut: slider(2200, 400, 9000, 50),
      decay: slider(0.22, 0.05, 0.8, 0.01),
    },
    lead: {
      name: 'Lead',
      mute: 'muteKeys',
      vol: slider(0.28, 0, 1, 0.01),
      cut: slider(2600, 400, 9000, 50),
      vib: slider(0.18, 0, 1, 0.01),
    },
    bell: {
      name: 'FM Bell',
      mute: 'muteKeys',
      vol: slider(0.18, 0, 1, 0.01),
      fm: slider(3, 0, 10, 0.1),
    },
  },
  fx: {
    name: 'FX',
    wash: {
      name: 'Noise Wash',
      mute: 'muteFx',
      vol: slider(0.12, 0, 1, 0.01),
      cut: slider(900, 200, 8000, 10),
      hp: slider(250, 40, 2000, 10),
    },
  },
}
const { drums, low, keys, fx } = instruments

const verb = slider(0.35, 0, 1, 0.01)
const dly = slider(0.4, 0, 1, 0.01)

// @switches song=loop,song groove=pulse,drive,half harmony=cycleA,cycleB
const song = slider(1, 0, 1, 1)
const groove = slider(0, 0, 2, 1)
const harmony = slider(0, 0, 1, 1)

// @mutes muteDrums,muteLow,muteKeys,muteFx
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)
const muteFx = slider(0, 0, 1, 1)
const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)
const onFx = muteFx.fmap((v) => 1 - v)

// @scenes {"intro":{"song":0,"groove":0,"harmony":0,"muteDrums":1,"muteLow":1,"muteKeys":0,"muteFx":0},"verse":{"song":0,"groove":1,"harmony":0,"muteDrums":0,"muteLow":0,"muteKeys":0,"muteFx":1},"chorus":{"song":0,"groove":1,"harmony":1,"muteDrums":0,"muteLow":0,"muteKeys":0,"muteFx":0},"halftime":{"song":0,"groove":2,"harmony":1,"muteDrums":0,"muteLow":0,"muteKeys":0,"muteFx":0},"full song":{"song":1,"muteDrums":0,"muteLow":0,"muteKeys":0,"muteFx":0}}

// ---------------------------------------------------------------- TIMELINE
// prog: 0 = progression A, 1 = progression B (in LOOP it follows the harmony switch)
const TIMELINE = [
  { at: 0,   len: 8,  name: 'INTRO',     values: { kick: 0,   snare: 0, hat: 0,   ohat: 0,   tom: 0,   bass: 0,   sub: 0,   pad: 1,   arp: 0,   lead: 0,   bell: 0,   wash: 1,   prog: 0 } },
  { at: 8,   len: 8,  name: 'PULSE',     values: { kick: 0.85, snare: 0, hat: 0.6, ohat: 0,   tom: 0.5, bass: 1,   sub: 0.8, pad: 0.8, arp: 0,   lead: 0,   bell: 0.6, wash: 0.5, prog: 0 } },
  { at: 16,  len: 16, name: 'VERSE 1',   values: { kick: 1,   snare: 1, hat: 1,   ohat: 0.6, tom: 0.7, bass: 1,   sub: 1,   pad: 0.7, arp: 0,   lead: 0,   bell: 0.5, wash: 0,   prog: 0 } },
  { at: 32,  len: 8,  name: 'LIFT',      values: { kick: 1,   snare: 1, hat: 1,   ohat: 1,   tom: 1,   bass: 1,   sub: 1,   pad: 0.9, arp: 1,   lead: 0,   bell: 0.8, wash: 1,   prog: 0 } },
  { at: 40,  len: 16, name: 'CHORUS 1',  values: { kick: 1,   snare: 1, hat: 1,   ohat: 1,   tom: 1,   bass: 1,   sub: 1,   pad: 1,   arp: 1,   lead: 1,   bell: 1,   wash: 0.3, prog: 0 } },
  { at: 56,  len: 8,  name: 'BREAK',     values: { kick: 0,   snare: 0, hat: 0,   ohat: 0,   tom: 0.9, bass: 0.5, sub: 1,   pad: 1,   arp: 0.8, lead: 0,   bell: 1,   wash: 1,   prog: 1 } },
  { at: 64,  len: 16, name: 'VERSE 2',   values: { kick: 1,   snare: 1, hat: 1,   ohat: 1,   tom: 0.6, bass: 1,   sub: 1,   pad: 0.7, arp: 1,   lead: 0,   bell: 0.7, wash: 0,   prog: 1 } },
  { at: 80,  len: 8,  name: 'BUILD',     values: { kick: 1,   snare: 1, hat: 1,   ohat: 1,   tom: 1,   bass: 1,   sub: 1,   pad: 0.9, arp: 1,   lead: 0.5, bell: 1,   wash: 1,   prog: 1 } },
  { at: 88,  len: 16, name: 'CHORUS 2',  values: { kick: 1,   snare: 1, hat: 1,   ohat: 1,   tom: 1,   bass: 1,   sub: 1,   pad: 1,   arp: 1,   lead: 1,   bell: 1,   wash: 0.3, prog: 0 } },
  { at: 104, len: 16, name: 'FINAL',     values: { kick: 1,   snare: 1, hat: 1,   ohat: 1,   tom: 1,   bass: 1,   sub: 1,   pad: 1,   arp: 1,   lead: 1,   bell: 1,   wash: 0.5, prog: 1 } },
  { at: 120, len: 8,  name: 'BREAK 2',   values: { kick: 0,   snare: 0, hat: 0.5, ohat: 0,   tom: 1,   bass: 0.5, sub: 1,   pad: 1,   arp: 1,   lead: 0.7, bell: 1,   wash: 1,   prog: 0 } },
  { at: 128, len: 16, name: 'OUTRO',     values: { kick: 0.7, snare: 0, hat: 0.3, ohat: 0,   tom: 0.6, bass: 0,   sub: 0.8, pad: 1,   arp: 0.5, lead: 0,   bell: 1,   wash: 1,   prog: 0 } },
]
const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (let i = 0; i < TIMELINE.length; i++) {
    const sec = TIMELINE[i]
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    const next = i + 1 < TIMELINE.length ? TIMELINE[i + 1].at : TL_TOTAL
    if (next - sec.at > 0) segs.push([next - sec.at, pure(last)])
  }
  return arrange(...segs)
}

const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))

// ------------------------------------------------------------- AUTOMATION
// Points are [bar, multiplier] and scale the slider value of the path.
// Filters close at section starts and open towards the end; FINAL is the peak.
const AUTOMATION = [
  { path: 'low.bass.cut',     points: [[0, 0.35], [8, 0.35], [16, 1], [32, 0.75], [40, 1.9], [56, 1.5], [56, 0.4], [64, 0.45], [80, 1.2], [88, 2.4], [104, 1.8], [112, 2.8], [120, 2.8], [120, 0.5], [128, 0.3], [144, 0.3]] },
  { path: 'keys.pad.cut',     points: [[0, 0.3], [8, 0.9], [16, 0.8], [32, 1], [40, 1.7], [56, 0.5], [64, 0.8], [80, 1.1], [88, 1.8], [104, 2], [120, 0.7], [128, 0.5], [144, 0.2]] },
  { path: 'keys.arp.cut',     points: [[32, 0.35], [40, 1.2], [56, 0.5], [64, 0.6], [80, 1.4], [88, 1.6], [104, 2], [112, 2.6], [120, 0.7], [128, 0.4], [144, 0.2]] },
  { path: 'keys.lead.cut',    points: [[40, 0.5], [56, 1.6], [56, 0.7], [88, 0.5], [104, 1.8], [104, 1], [120, 2.4], [120, 0.6], [144, 0.6]] },
  { path: 'fx.wash.cut',      points: [[0, 0.6], [8, 1.4], [8, 0.5], [28, 0.5], [32, 3.5], [32, 0.5], [52, 0.5], [56, 3], [56, 0.7], [76, 0.7], [88, 4], [88, 0.5], [100, 0.5], [104, 3.5], [104, 0.6], [116, 0.6], [120, 3], [120, 0.5], [128, 0.5], [144, 0.2]] },
  { path: 'drums.snare.room', points: [[0, 0.6], [88, 0.6], [104, 1], [112, 2], [120, 2], [144, 0.6]] },
]

const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts.at(-1)[1])])
  return arrange(...segs)
}

// ----------------------------------------------------------------- SAMPLES
// none: the whole track is built from oscillators and noise

// ---------------------------------------------------------------- HARMONY
const prog = tlOr('prog', harmony)

const roots = prog.pick([
  m('<35 31 38 30>'),
  m('<35 40 43 42>'),
])

const padChords = prog.pick([
  m('<[b2,f#3,d4,f#4] [g2,d3,b3,f#4] [d3,a3,d4,e4] [f#2,c#3,a#3,e4]>'),
  m('<[b2,f#3,d4,f#4] [e3,g3,b3,d4] [g2,d3,b3,f#4] [f#2,c#3,a#3,e4]>'),
])

const arpNotes = prog.pick([
  m('<[b3 f#4 d5 f#4 b4 f#4 d5 c#5] [g3 d4 b4 d4 f#5 d4 b4 d4] [d4 a4 e5 a4 d5 a4 f#5 e5] [f#3 c#4 a#4 c#4 f#4 c#5 a#4 e5]>'),
  m('<[b3 f#4 d5 f#4 b4 f#4 d5 c#5] [e4 g4 b4 g4 d5 b4 g4 b4] [g3 d4 b4 d4 f#5 d4 b4 d4] [f#3 c#4 a#4 c#4 f#4 c#5 a#4 e5]>'),
])

const leadNotes = prog.pick([
  m('<[d5@3 c#5@1 b4@2 ~@2] [b4@2 a4@1 g4@3 f#4@2] [a4@3 f#4@1 e4@2 d4@2] [c#5@3 a#4@1 f#4@2 ~@2]>'),
  m('<[b4@3 d5@1 f#5@2 ~@2] [e5@3 d5@1 b4@4] [d5@2 b4@2 g4@4] [a#4@4 c#5@2 ~@2]>'),
])

const bellNotes = m('<[~ ~ ~ ~ b5 ~ ~ ~] ~ [~ ~ f#5 ~ ~ ~ a5 ~] ~>')

// ------------------------------------------------------------------ RHYTHM
const kickPat = groove.pick([
  m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
  m('x ~ ~ ~ x ~ ~ x x ~ ~ ~ x ~ x ~'),
  m('x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~'),
])
const snarePat = groove.pick([
  m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
  m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
])
const hatPat = groove.pick([
  m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  m('x x x x x x x x x x x x x x x x'),
  m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
])
const ohatPat = groove.pick([
  m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~'),
  m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~'),
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~'),
])

// ------------------------------------------------------------------ DRUMS
$: note(drums.kick.pitch).s('sine')
  .struct(kickPat)
  .penv(drums.kick.sweep).pdecay(0.045)
  .attack(0.001).decay(drums.kick.decay).sustain(0).release(0.05).clip(4)
  .lpf(drums.kick.cut)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr('kick')))

$: s('white')
  .struct(snarePat)
  .hpf(drums.snare.cut).lpf(10000)
  .attack(0.001).decay(drums.snare.decay).sustain(0).release(0.05).clip(2)
  .room(drums.snare.room.mul(autoCurve('drums.snare.room'))).roomsize(3).orbit(2)
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))

$: note('g3').s('triangle')
  .struct(snarePat)
  .penv(10).pdecay(0.05)
  .attack(0.001).decay(0.12).sustain(0).release(0.03).clip(2)
  .room(0.2).roomsize(3).orbit(2)
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')).mul(0.55))

$: s('white')
  .struct(hatPat)
  .velocity(m('[1 0.45 0.75 0.45]*4'))
  .hpf(drums.hat.cut)
  .attack(0.001).decay(drums.hat.decay).sustain(0).release(0.02)
  .pan(0.58)
  .gain(drums.hat.vol.mul(onDrums).mul(tlOr('hat')))

$: s('white')
  .struct(ohatPat)
  .hpf(drums.ohat.cut)
  .attack(0.001).decay(drums.ohat.decay).sustain(0).release(0.04).clip(2)
  .pan(0.42)
  .gain(drums.ohat.vol.mul(onDrums).mul(tlOr('ohat')))

const tomVoice = (p) => p.s('sine')
  .penv(drums.tom.sweep).pdecay(0.07)
  .attack(0.001).decay(drums.tom.decay).sustain(0).release(0.05).clip(4)
  .lpf(drums.tom.cut)
  .room(0.3).roomsize(3).orbit(2)
  .gain(drums.tom.vol.mul(onDrums).mul(tlOr('tom')))
const tomMain = note(m('<[~ ~ ~ ~ ~ ~ e2 ~ ~ ~ ~ ~ b1 ~ g2 f#2] [~ ~ ~ ~ ~ ~ b1 ~ ~ ~ e2 ~ ~ ~ ~ ~]>'))
const tomFill = note(m('~ ~ ~ ~ e2 ~ e2 g2 f#2 ~ e2 ~ b1 b1 e2 g2'))
$: tomVoice(tomMain.lastOf(4, () => tomFill))

// -------------------------------------------------------------------- LOW
$: note(m('<[0 0 12 0 0 12 0 7] [0 0 12 0 0 12 5 7]>').add(roots))
  .s('sawtooth')
  .attack(0.004).decay(0.18).sustain(0.55).release(0.06).clip(0.92)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(low.bass.res)
  .lpenv(low.bass.snap)
  .gain(low.bass.vol.mul(onLow).mul(tlOr('bass')))

$: note(roots).s('sine')
  .attack(0.02).decay(0.2).sustain(0.9).release(0.15).clip(1)
  .lpf(low.sub.cut)
  .gain(low.sub.vol.mul(onLow).mul(tlOr('sub')))

// ------------------------------------------------------------------- KEYS
const padLayer = (dir, pan) => note(padChords).s('sawtooth')
  .detune(keys.pad.det.mul(dir))
  .pan(pan)
  .attack(keys.pad.atk).decay(0.6).sustain(0.85).release(1.6).clip(1)
  .lpf(keys.pad.cut.mul(autoCurve('keys.pad.cut')))
  .room(verb.mul(0.9)).roomsize(6).orbit(3)
  .gain(keys.pad.vol.mul(onKeys).mul(tlOr('pad')))
$: padLayer(1, 0.3)
$: padLayer(-1, 0.7)

$: note(arpNotes).s('square')
  .attack(0.003).decay(keys.arp.decay).sustain(0.2).release(0.12).clip(1)
  .lpf(keys.arp.cut.mul(autoCurve('keys.arp.cut')))
  .pan(sine.range(0.3, 0.7).slow(3))
  .delay(dly.mul(0.55)).delaytime(0.375).delayfeedback(0.5)
  .room(verb.mul(0.5)).roomsize(6).orbit(3)
  .gain(keys.arp.vol.mul(onKeys).mul(tlOr('arp')))

$: note(leadNotes).s('sawtooth')
  .vib(5.2).vibmod(keys.lead.vib)
  .attack(0.04).decay(0.3).sustain(0.7).release(0.6).clip(1)
  .lpf(keys.lead.cut.mul(autoCurve('keys.lead.cut')))
  .delay(dly.mul(0.6)).delaytime(0.375).delayfeedback(0.5)
  .room(verb.mul(0.8)).roomsize(6).orbit(3)
  .gain(keys.lead.vol.mul(onKeys).mul(tlOr('lead')))

$: note(bellNotes).s('sine')
  .fm(keys.bell.fm).fmh(3.5).fmdecay(0.6).fmsustain(0)
  .attack(0.002).decay(1.2).sustain(0).release(0.6).clip(4)
  .delay(0.5).delaytime(0.75).delayfeedback(0.6)
  .room(verb).roomsize(8).orbit(4)
  .gain(keys.bell.vol.mul(onKeys).mul(tlOr('bell')))

// --------------------------------------------------------------------- FX
$: s('pink').slow(4)
  .attack(2).decay(1).sustain(1).release(2).clip(1)
  .hpf(fx.wash.hp)
  .lpf(fx.wash.cut.mul(autoCurve('fx.wash.cut')))
  .pan(sine.range(0.2, 0.8).slow(16))
  .gain(fx.wash.vol.mul(onFx).mul(tlOr('wash', pure(0.4))))
