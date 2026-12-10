// COLD HARBOUR v2 - darkwave, 120 BPM, B minor
// Drums: LinnDrum + Oberheim DMX + Simmons SDS-5 (the actual 1982-86 machines) with a big snare room.
// Tape: slow wow, flutter, hiss, dust and a little saturation on everything.
// Synths stay in-engine. 152 bars = 5:04.
// Progression A: Bm - G - D - F#   (F# major = leading tone A#)
// Progression B: Bm - Em - G - F#

setcps(120 / 60 / 4)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.8, 0, 1.5, 0.01),
      thump: slider(0.45, 0, 1, 0.01),
      pitch: slider(30, 24, 40, 1),
      decay: slider(0.3, 0.1, 0.8, 0.01),
      cut: slider(5000, 500, 12000, 100),
    },
    snare: {
      name: 'Gated Snare',
      mute: 'muteDrums',
      vol: slider(0.6, 0, 1.2, 0.01),
      room: slider(0.5, 0, 1, 0.01),
      size: slider(4, 1, 8, 0.1),
      gate: slider(0.55, 0.1, 1.5, 0.01),
      cut: slider(9000, 2000, 16000, 100),
    },
    hat: {
      name: 'Closed Hat',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(900, 200, 8000, 50),
      len: slider(0.6, 0.1, 1.5, 0.01),
    },
    ohat: {
      name: 'Open Hat',
      mute: 'muteDrums',
      vol: slider(0.15, 0, 1, 0.01),
      cut: slider(12000, 3000, 16000, 100),
      len: slider(1, 0.2, 3, 0.05),
    },
    tom: {
      name: 'Simmons Toms',
      mute: 'muteDrums',
      vol: slider(0.55, 0, 1, 0.01),
      tune: slider(1, 0.6, 1.6, 0.01),
      room: slider(0.35, 0, 1, 0.01),
      cut: slider(8000, 1000, 16000, 100),
    },
  },
  perc: {
    name: 'Percussion',
    rim: {
      name: 'Sidestick',
      mute: 'mutePerc',
      vol: slider(0.3, 0, 1, 0.01),
      room: slider(0.4, 0, 1, 0.01),
      cut: slider(7000, 1500, 16000, 100),
    },
    cow: {
      name: 'Cowbell',
      mute: 'mutePerc',
      vol: slider(0.18, 0, 1, 0.01),
      room: slider(0.4, 0, 1, 0.01),
      cut: slider(5000, 1500, 16000, 100),
    },
    tamb: {
      name: 'Tambourine',
      mute: 'mutePerc',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(2000, 300, 8000, 50),
    },
    shake: {
      name: 'Cabasa',
      mute: 'mutePerc',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(3000, 300, 8000, 50),
    },
    clap: {
      name: 'Clap',
      mute: 'mutePerc',
      vol: slider(0.3, 0, 1, 0.01),
      room: slider(0.5, 0, 1, 0.01),
    },
    crash: {
      name: 'Crash + Reverse',
      mute: 'mutePerc',
      vol: slider(0.3, 0, 1, 0.01),
      rev: slider(0.8, 0, 1.5, 0.01),
      cut: slider(9000, 1500, 16000, 100),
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
      vol: slider(0.24, 0, 1, 0.01),
      cut: slider(1100, 200, 6000, 50),
      atk: slider(1.0, 0.05, 4, 0.05),
      det: slider(9, 0, 40, 1),
    },
    strings: {
      name: 'Ensemble Strings',
      mute: 'muteKeys',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(3200, 800, 9000, 50),
      atk: slider(1.6, 0.2, 4, 0.05),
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
    pings: {
      name: 'Glass Pings',
      mute: 'muteKeys',
      vol: slider(0.14, 0, 1, 0.01),
      dly: slider(0.5, 0, 1, 0.01),
      hp: slider(300, 40, 2000, 10),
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
    tape: {
      name: 'Cassette',
      mute: 'muteFx',
      vol: slider(0.05, 0, 0.3, 0.005),
      hp: slider(6000, 1000, 12000, 100),
      dust: slider(0.12, 0, 1, 0.01),
      wow: slider(12, 0, 60, 1),
      flut: slider(0.06, 0, 0.4, 0.01),
      sat: slider(0.12, 0, 0.6, 0.01),
    },
  },
}
const { drums, perc, low, keys, fx } = instruments

const verb = slider(0.35, 0, 1, 0.01)
const dly = slider(0.4, 0, 1, 0.01)

// @switches song=loop,song groove=pulse,drive,half harmony=cycleA,cycleB
const song = slider(1, 0, 1, 1)
const groove = slider(0, 0, 2, 1)
const harmony = slider(0, 0, 1, 1)

// @mutes muteDrums,mutePerc,muteLow,muteKeys,muteFx
const muteDrums = slider(0, 0, 1, 1)
const mutePerc = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)
const muteFx = slider(0, 0, 1, 1)
const onDrums = muteDrums.fmap((v) => 1 - v)
const onPerc = mutePerc.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)
const onFx = muteFx.fmap((v) => 1 - v)

// @scenes {"intro":{"song":0,"groove":0,"harmony":0,"muteDrums":1,"mutePerc":1,"muteLow":1,"muteKeys":0,"muteFx":0},"verse":{"song":0,"groove":1,"harmony":0,"muteDrums":0,"mutePerc":0,"muteLow":0,"muteKeys":0,"muteFx":1},"chorus":{"song":0,"groove":1,"harmony":1,"muteDrums":0,"mutePerc":0,"muteLow":0,"muteKeys":0,"muteFx":0},"halftime":{"song":0,"groove":2,"harmony":1,"muteDrums":0,"mutePerc":0,"muteLow":0,"muteKeys":0,"muteFx":0},"drift":{"song":0,"groove":2,"harmony":1,"muteDrums":1,"mutePerc":1,"muteLow":1,"muteKeys":0,"muteFx":0},"full song":{"song":1,"muteDrums":0,"mutePerc":0,"muteLow":0,"muteKeys":0,"muteFx":0}}

// ---------------------------------------------------------------- TIMELINE
// prog: 0 = progression A, 1 = progression B (in LOOP it follows the harmony switch)
// crash hits every 8 bars, rev (reverse crash) lands in the last bar of every 8
const TIMELINE = [
  { at: 0,   len: 8,  name: 'INTRO',    values: { kick: 0,    snare: 0, hat: 0,   ohat: 0,   tom: 0,   rim: 0,   cow: 0,   tamb: 0,   shake: 0,   clap: 0,   crash: 0,   rev: 0,   bass: 0,   sub: 0,   pad: 1,   strings: 0,   arp: 0,   lead: 0,   bell: 0,   pings: 0.6, wash: 1,   tape: 1,   prog: 0 } },
  { at: 8,   len: 8,  name: 'PULSE',    values: { kick: 0.85, snare: 0, hat: 0.6, ohat: 0,   tom: 0.5, rim: 0,   cow: 0,   tamb: 0,   shake: 0.5, clap: 0,   crash: 0,   rev: 0,   bass: 1,   sub: 0.8, pad: 0.8, strings: 0,   arp: 0,   lead: 0,   bell: 0.6, pings: 0.5, wash: 0.5, tape: 1,   prog: 0 } },
  { at: 16,  len: 16, name: 'VERSE 1',  values: { kick: 1,    snare: 1, hat: 1,   ohat: 0.6, tom: 0.7, rim: 0.6, cow: 0,   tamb: 0.6, shake: 0.7, clap: 0,   crash: 1,   rev: 0,   bass: 1,   sub: 1,   pad: 0.7, strings: 0.4, arp: 0,   lead: 0,   bell: 0.5, pings: 0.3, wash: 0,   tape: 1,   prog: 0 } },
  { at: 32,  len: 8,  name: 'LIFT',     values: { kick: 1,    snare: 1, hat: 1,   ohat: 1,   tom: 1,   rim: 0.6, cow: 0.5, tamb: 1,   shake: 1,   clap: 0,   crash: 1,   rev: 1,   bass: 1,   sub: 1,   pad: 0.9, strings: 0.7, arp: 1,   lead: 0,   bell: 0.8, pings: 0.6, wash: 1,   tape: 1,   prog: 0 } },
  { at: 40,  len: 16, name: 'CHORUS 1', values: { kick: 1,    snare: 1, hat: 1,   ohat: 1,   tom: 1,   rim: 0,   cow: 0.6, tamb: 1,   shake: 1,   clap: 0.8, crash: 1,   rev: 0,   bass: 1,   sub: 1,   pad: 1,   strings: 1,   arp: 1,   lead: 1,   bell: 1,   pings: 0.5, wash: 0.3, tape: 1,   prog: 0 } },
  { at: 56,  len: 16, name: 'DRIFT',    values: { kick: 0,    snare: 0, hat: 0,   ohat: 0,   tom: 0.7, rim: 0.5, cow: 0,   tamb: 0,   shake: 0.6, clap: 0,   crash: 0.6, rev: 0.8, bass: 0.4, sub: 1,   pad: 1,   strings: 1,   arp: 0.6, lead: 0,   bell: 1,   pings: 1,   wash: 1,   tape: 1.8, prog: 1 } },
  { at: 72,  len: 16, name: 'VERSE 2',  values: { kick: 1,    snare: 1, hat: 1,   ohat: 1,   tom: 0.6, rim: 0.7, cow: 0.4, tamb: 0.6, shake: 0.7, clap: 0,   crash: 1,   rev: 0,   bass: 1,   sub: 1,   pad: 0.7, strings: 0.5, arp: 1,   lead: 0,   bell: 0.7, pings: 0.4, wash: 0,   tape: 1,   prog: 1 } },
  { at: 88,  len: 8,  name: 'BUILD',    values: { kick: 1,    snare: 1, hat: 1,   ohat: 1,   tom: 1,   rim: 0.5, cow: 0.6, tamb: 1,   shake: 1,   clap: 0.5, crash: 0,   rev: 1,   bass: 1,   sub: 1,   pad: 0.9, strings: 0.8, arp: 1,   lead: 0.5, bell: 1,   pings: 0.7, wash: 1,   tape: 1,   prog: 1 } },
  { at: 96,  len: 16, name: 'CHORUS 2', values: { kick: 1,    snare: 1, hat: 1,   ohat: 1,   tom: 1,   rim: 0,   cow: 0.6, tamb: 1,   shake: 1,   clap: 1,   crash: 1,   rev: 0.7, bass: 1,   sub: 1,   pad: 1,   strings: 1,   arp: 1,   lead: 1,   bell: 1,   pings: 0.6, wash: 0.3, tape: 1,   prog: 0 } },
  { at: 112, len: 16, name: 'FINAL',    values: { kick: 1,    snare: 1, hat: 1,   ohat: 1,   tom: 1,   rim: 0.5, cow: 0.8, tamb: 1,   shake: 1,   clap: 1,   crash: 1,   rev: 1,   bass: 1,   sub: 1,   pad: 1,   strings: 1,   arp: 1,   lead: 1,   bell: 1,   pings: 0.8, wash: 0.5, tape: 1.2, prog: 1 } },
  { at: 128, len: 8,  name: 'BREAK',    values: { kick: 0,    snare: 0, hat: 0.5, ohat: 0,   tom: 1,   rim: 0.6, cow: 0,   tamb: 0,   shake: 0.5, clap: 0,   crash: 0.6, rev: 0,   bass: 0.5, sub: 1,   pad: 1,   strings: 1,   arp: 1,   lead: 0.7, bell: 1,   pings: 1,   wash: 1,   tape: 1.5, prog: 0 } },
  { at: 136, len: 16, name: 'OUTRO',    values: { kick: 0.7,  snare: 0, hat: 0.3, ohat: 0,   tom: 0.6, rim: 0,   cow: 0,   tamb: 0,   shake: 0.3, clap: 0,   crash: 0.5, rev: 0,   bass: 0,   sub: 0.8, pad: 1,   strings: 0.8, arp: 0.5, lead: 0,   bell: 1,   pings: 1,   wash: 1,   tape: 2,   prog: 0 } },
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
// fx.tape.wow grows in DRIFT and keeps growing through the OUTRO: the tape starts to sag.
const AUTOMATION = [
  { path: 'low.bass.cut',      points: [[0, 0.35], [8, 0.35], [16, 1], [32, 0.75], [40, 1.9], [56, 1.5], [56, 0.4], [72, 0.45], [88, 1.2], [96, 2.4], [112, 1.8], [124, 2.9], [128, 2.9], [128, 0.5], [136, 0.3], [152, 0.3]] },
  { path: 'keys.pad.cut',      points: [[0, 0.3], [8, 0.9], [16, 0.8], [32, 1], [40, 1.7], [56, 0.5], [64, 1.3], [72, 0.8], [88, 1.1], [96, 1.8], [112, 2], [128, 0.7], [136, 0.5], [152, 0.2]] },
  { path: 'keys.strings.cut',  points: [[16, 0.4], [40, 1.2], [56, 0.6], [64, 1.6], [72, 0.7], [96, 1.3], [112, 1.8], [128, 0.8], [152, 0.3]] },
  { path: 'keys.arp.cut',      points: [[32, 0.35], [40, 1.2], [56, 0.5], [72, 0.6], [88, 1.4], [96, 1.6], [112, 2], [124, 2.8], [128, 0.7], [136, 0.4], [152, 0.2]] },
  { path: 'keys.lead.cut',     points: [[40, 0.5], [56, 1.6], [56, 0.7], [96, 0.5], [112, 1.8], [112, 1], [128, 2.4], [128, 0.6], [152, 0.6]] },
  { path: 'fx.wash.cut',       points: [[0, 0.6], [8, 1.4], [8, 0.5], [32, 0.5], [40, 3.5], [40, 0.5], [56, 0.5], [64, 3], [64, 0.7], [72, 0.7], [88, 0.5], [96, 4], [96, 0.5], [112, 0.5], [120, 3.5], [120, 0.6], [128, 0.6], [136, 3], [136, 0.5], [152, 0.2]] },
  { path: 'drums.snare.room',  points: [[0, 0.6], [96, 0.6], [112, 1], [120, 1.6], [136, 1.6], [152, 0.8]] },
  { path: 'fx.tape.wow',       points: [[0, 0.6], [8, 0.8], [40, 0.8], [56, 1.2], [64, 2.2], [72, 1], [96, 0.8], [112, 1], [128, 1.6], [136, 2], [148, 3], [152, 3.5]] },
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

// ------------------------------------------------------------------- TAPE
// wow in cents (slow drift, sampled per note) and the same thing as a sample speed ratio
const tapeDet = sine.slow(9).mul(fx.tape.wow).mul(autoCurve('fx.tape.wow'))
  .add(sine.slow(23).mul(fx.tape.wow).mul(0.6))
const tapeSpd = tapeDet.mul(0.000578).add(1)

// ----------------------------------------------------------------- SAMPLES
// Drum machine banks (LinnDrum, OberheimDMX, SimmonsSDS5) from the tidal-drum-machines map
if (typeof samples === 'function') {
  samples('https://cdn.jsdelivr.net/gh/felixroos/dough-samples@main/tidal-drum-machines.json')
}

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

const stringChords = prog.pick([
  m('<[f#4,b4,d5] [g4,b4,d5,f#5] [a4,d5,f#5] [a#4,c#5,e5,f#5]>'),
  m('<[f#4,b4,d5] [g4,b4,e5] [g4,b4,d5,f#5] [a#4,c#5,e5,f#5]>'),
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
const rimPat = m('<[~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~] [~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~]>')
const cowPat = m('<[~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x]>')
const backPat = m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')
const shakePat = m('x x x x x x x x x x x x x x x x')

// ------------------------------------------------------------------ DRUMS
$: s('bd').bank('LinnDrum')
  .struct(kickPat)
  .speed(tapeSpd)
  .lpf(drums.kick.cut)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr('kick')))

$: note(drums.kick.pitch).s('sine')
  .struct(kickPat)
  .penv(24).pdecay(0.04)
  .attack(0.001).decay(drums.kick.decay).sustain(0).release(0.05).clip(3)
  .gain(drums.kick.vol.mul(drums.kick.thump).mul(onDrums).mul(tlOr('kick')))

$: s('sd').bank('LinnDrum').n(1)
  .struct(snarePat)
  .speed(tapeSpd)
  .clip(drums.snare.gate)
  .lpf(drums.snare.cut)
  .room(drums.snare.room.mul(autoCurve('drums.snare.room'))).roomsize(drums.snare.size).orbit(2)
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))

$: s('sd').bank('OberheimDMX').n(0)
  .struct(snarePat)
  .speed(tapeSpd)
  .clip(drums.snare.gate)
  .lpf(drums.snare.cut)
  .room(drums.snare.room.mul(autoCurve('drums.snare.room'))).roomsize(drums.snare.size).orbit(2)
  .gain(drums.snare.vol.mul(0.45).mul(onDrums).mul(tlOr('snare')))

$: s('hh').bank('LinnDrum').n(irand(3))
  .struct(hatPat)
  .velocity(m('[1 0.45 0.75 0.45]*4'))
  .speed(tapeSpd)
  .hpf(drums.hat.cut)
  .clip(drums.hat.len).cut(1)
  .pan(0.58)
  .gain(drums.hat.vol.mul(onDrums).mul(tlOr('hat')))

$: s('oh').bank('LinnDrum')
  .struct(ohatPat)
  .speed(tapeSpd)
  .lpf(drums.ohat.cut)
  .clip(drums.ohat.len).cut(1)
  .pan(0.42)
  .gain(drums.ohat.vol.mul(onDrums).mul(tlOr('ohat')))

const tomVoice = (p) => p.bank('SimmonsSDS5').n(irand(3))
  .speed(drums.tom.tune.mul(tapeSpd))
  .lpf(drums.tom.cut)
  .room(drums.tom.room).roomsize(4).orbit(2)
  .gain(drums.tom.vol.mul(onDrums).mul(tlOr('tom')))
const tomMain = s(m('<[~ ~ ~ ~ ~ ~ mt ~ ~ ~ ~ ~ lt ~ ht mt] [~ ~ ~ ~ ~ ~ lt ~ ~ ~ mt ~ ~ ~ ~ ~]>'))
const tomFill = s(m('~ ~ ~ ~ ht ~ mt ht mt ~ lt ~ lt lt mt ht'))
$: tomVoice(tomMain.lastOf(4, () => tomFill))

// ------------------------------------------------------------ PERCUSSION
$: s('rim').bank('LinnDrum').n(irand(3))
  .struct(rimPat)
  .speed(tapeSpd)
  .lpf(perc.rim.cut)
  .room(perc.rim.room).roomsize(4).orbit(2)
  .gain(perc.rim.vol.mul(onPerc).mul(tlOr('rim')))

$: s('cb').bank('LinnDrum')
  .struct(cowPat)
  .speed(tapeSpd)
  .lpf(perc.cow.cut)
  .room(perc.cow.room).roomsize(4).orbit(2)
  .pan(0.65)
  .gain(perc.cow.vol.mul(onPerc).mul(tlOr('cow')))

$: s('tb').bank('LinnDrum')
  .struct(backPat)
  .speed(tapeSpd)
  .hpf(perc.tamb.cut)
  .pan(0.35)
  .gain(perc.tamb.vol.mul(onPerc).mul(tlOr('tamb')))

$: s('sh').bank('LinnDrum')
  .struct(shakePat)
  .velocity(m('[0.9 0.4 0.6 0.4]*4'))
  .speed(tapeSpd)
  .hpf(perc.shake.cut)
  .clip(0.5)
  .pan(0.7)
  .gain(perc.shake.vol.mul(onPerc).mul(tlOr('shake')))

$: s('cp').bank('LinnDrum')
  .struct(backPat)
  .speed(tapeSpd)
  .room(perc.clap.room).roomsize(4).orbit(2)
  .gain(perc.clap.vol.mul(onPerc).mul(tlOr('clap', pure(0.6))))

$: s('cr').bank('LinnDrum')
  .struct(m('<x ~ ~ ~ ~ ~ ~ ~>'))
  .speed(tapeSpd)
  .lpf(perc.crash.cut)
  .room(0.4).roomsize(4).orbit(2)
  .gain(perc.crash.vol.mul(onPerc).mul(tlOr('crash', pure(0.5))))

$: s('cr').bank('LinnDrum')
  .struct(m('<~ ~ ~ ~ ~ ~ ~ x>'))
  .speed(-1)
  .lpf(perc.crash.cut)
  .room(0.4).roomsize(4).orbit(2)
  .gain(perc.crash.vol.mul(perc.crash.rev).mul(onPerc).mul(tlOr('rev', pure(0))))

// -------------------------------------------------------------------- LOW
$: note(m('<[0 0 12 0 0 12 0 7] [0 0 12 0 0 12 5 7]>').add(roots))
  .s('sawtooth')
  .detune(tapeDet.mul(0.5))
  .attack(0.004).decay(0.18).sustain(0.55).release(0.06).clip(0.92)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(low.bass.res)
  .lpenv(low.bass.snap)
  .shape(fx.tape.sat)
  .gain(low.bass.vol.mul(onLow).mul(tlOr('bass')))

$: note(roots).s('sine')
  .attack(0.02).decay(0.2).sustain(0.9).release(0.15).clip(1)
  .lpf(low.sub.cut)
  .gain(low.sub.vol.mul(onLow).mul(tlOr('sub')))

// ------------------------------------------------------------------- KEYS
const padLayer = (dir, pan) => note(padChords).s('sawtooth')
  .detune(keys.pad.det.mul(dir).add(tapeDet))
  .pan(pan)
  .attack(keys.pad.atk).decay(0.6).sustain(0.85).release(1.6).clip(1)
  .lpf(keys.pad.cut.mul(autoCurve('keys.pad.cut')))
  .vib(5.7).vibmod(fx.tape.flut)
  .shape(fx.tape.sat)
  .room(verb.mul(0.9)).roomsize(6).orbit(3)
  .gain(keys.pad.vol.mul(onKeys).mul(tlOr('pad')))
$: padLayer(1, 0.3)
$: padLayer(-1, 0.7)

$: note(stringChords).s('sawtooth')
  .detune(tapeDet.add(7))
  .attack(keys.strings.atk).decay(0.6).sustain(0.8).release(2.2).clip(1)
  .hpf(450)
  .lpf(keys.strings.cut.mul(autoCurve('keys.strings.cut')))
  .vib(5.7).vibmod(fx.tape.flut)
  .shape(fx.tape.sat)
  .pan(sine.range(0.25, 0.75).slow(11))
  .room(verb).roomsize(6).orbit(3)
  .gain(keys.strings.vol.mul(onKeys).mul(tlOr('strings')))

$: note(arpNotes).s('square')
  .detune(tapeDet)
  .attack(0.003).decay(keys.arp.decay).sustain(0.2).release(0.12).clip(1)
  .lpf(keys.arp.cut.mul(autoCurve('keys.arp.cut')))
  .pan(sine.range(0.3, 0.7).slow(3))
  .delay(dly.mul(0.55)).delaytime(0.375).delayfeedback(0.5)
  .room(verb.mul(0.5)).roomsize(6).orbit(3)
  .gain(keys.arp.vol.mul(onKeys).mul(tlOr('arp')))

$: note(leadNotes).s('sawtooth')
  .detune(tapeDet)
  .vib(5.2).vibmod(keys.lead.vib)
  .attack(0.04).decay(0.3).sustain(0.7).release(0.6).clip(1)
  .lpf(keys.lead.cut.mul(autoCurve('keys.lead.cut')))
  .shape(fx.tape.sat)
  .delay(dly.mul(0.6)).delaytime(0.375).delayfeedback(0.5)
  .room(verb.mul(0.8)).roomsize(6).orbit(3)
  .gain(keys.lead.vol.mul(onKeys).mul(tlOr('lead')))

$: note(bellNotes).s('sine')
  .detune(tapeDet)
  .fm(keys.bell.fm).fmh(3.5).fmdecay(0.6).fmsustain(0)
  .attack(0.002).decay(1.2).sustain(0).release(0.6).clip(4)
  .delay(0.5).delaytime(0.75).delayfeedback(0.6)
  .room(verb).roomsize(8).orbit(4)
  .gain(keys.bell.vol.mul(onKeys).mul(tlOr('bell')))

// abstract layer: random glass tones from the Bm / Em pitch set, thinned out, random pan
$: note(m('[b4|d5|f#5|e5|b5|d6]*8')).s('triangle')
  .degradeBy(0.55)
  .detune(tapeDet)
  .attack(0.002).decay(0.5).sustain(0).release(0.3).clip(2)
  .hpf(keys.pings.hp)
  .pan(rand)
  .delay(keys.pings.dly).delaytime(0.75).delayfeedback(0.55)
  .room(0.9).roomsize(8).orbit(5)
  .gain(keys.pings.vol.mul(onKeys).mul(tlOr('pings', pure(0.5))))

// --------------------------------------------------------------------- FX
$: s('pink').slow(4)
  .attack(2).decay(1).sustain(1).release(2).clip(1)
  .hpf(fx.wash.hp)
  .lpf(fx.wash.cut.mul(autoCurve('fx.wash.cut')))
  .pan(sine.range(0.2, 0.8).slow(16))
  .gain(fx.wash.vol.mul(onFx).mul(tlOr('wash', pure(0.4))))

// cassette: hiss and dust under everything
$: s('white').slow(8)
  .attack(0.05).decay(0.1).sustain(1).release(0.05).clip(1)
  .hpf(fx.tape.hp).lpf(14000)
  .gain(fx.tape.vol.mul(onFx).mul(tlOr('tape')))

$: s('crackle').slow(8)
  .density(fx.tape.dust)
  .attack(0.05).decay(0.1).sustain(1).release(0.05).clip(1)
  .gain(fx.tape.vol.mul(8).mul(onFx).mul(tlOr('tape')))
