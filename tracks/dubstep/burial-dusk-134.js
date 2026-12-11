// BURIAL / UK GARAGE  -  "dusk"   134 BPM, F# minor, 112 bars
// Strudex track: TIMELINE (section gains) + AUTOMATION (section-relative knob curves)
//
// Style notes (what makes it Burial):
//  - 2-step garage skeleton: kick on 1 and the "and" of 3, snare/clap on 2 and 4
//  - swung 16ths (one global swing knob), ghost rim-shots in the gaps
//  - 12-bit drum machine hits (SP-12, R8, RY30, MPC60, 909) with dark, long reverb
//  - rain + vinyl crackle + hiss bed all the way through
//  - soft detuned pads, minor 9ths, ghost-choir vowels with pitch scoops
//  - long sine-ish sub, found-sound clicks, reversed crash swells into sections
//  - drums drop out entirely in the breaks and come back with a swell

const BPM = 134
setcps(BPM / 60 / 4)
const DT = (60 / BPM) * 0.75 // dotted-eighth echo time, seconds

// ---------------------------------------------------------------- samples
// Every list below is one "bank"; the SMP knob of an instrument steps through it
// (index wraps around). Files come from the tidal-drum-machines collection.
if (typeof samples === 'function') {
  const BASE = 'https://cdn.jsdelivr.net/gh/ritchse/tidal-drum-machines@main/machines/'
  // BASE alternative if jsDelivr is slow:
  // 'https://raw.githubusercontent.com/ritchse/tidal-drum-machines/main/machines/'
  const nn = (dir, pre, n, pad = 2) =>
    Array.from({ length: n }, (_, i) => dir + '/' + pre + String(i + 1).padStart(pad, '0') + '.wav')
  samples(
    {
      bu_bd: [
        ...nn('EmuSP12/emusp12-bd', 'Bassdrum-', 14),
        ...nn('RolandR8/rolandr8-bd', 'Bassdrum-', 7),
        ...nn('YamahaRY30/yamahary30-bd', 'Bassdrum-', 13),
      ],
      bu_sd: [
        ...nn('EmuSP12/emusp12-sd', 'Snaredrum-', 21),
        ...nn('RolandR8/rolandr8-sd', 'Snaredrum-', 12),
        ...Array.from({ length: 21 }, (_, i) => 'YamahaRY30/yamahary30-sd/Snare' + (i + 1) + '.wav'),
      ],
      bu_cp: [
        'RolandR8/rolandr8-cp/Clap.wav',
        'AkaiMPC60/akaimpc60-cp/Clap.wav',
        'YamahaRY30/yamahary30-cp/Clap.wav',
        'EmuSP12/emusp12-cp/Clap.wav',
        'AlesisHR16/alesishr16-cp/Clap.wav',
        'AlesisSR16/alesissr16-cp/Clap.wav',
        'RolandTR707/rolandtr707-cp/Clap.wav',
        ...nn('RolandTR909/rolandtr909-cp', 'cp', 4),
      ],
      bu_rim: [
        'RolandR8/rolandr8-rim/Rimshot1.wav',
        'RolandR8/rolandr8-rim/Rimshot2.wav',
        'YamahaRY30/yamahary30-rim/Rimshot1.wav',
        'YamahaRY30/yamahary30-rim/Rimshot2.wav',
        'EmuSP12/emusp12-rim/zRim%20Shot-01.wav',
        'EmuSP12/emusp12-rim/zRim%20Shot-02.wav',
        'AkaiMPC60/akaimpc60-rim/Rim%20Gated.wav',
        'RolandTR626/rolandtr626-rim/Rimshot.wav',
        'RolandTR707/rolandtr707-rim/Rimshot.wav',
        ...nn('LinnDrum/linndrum-rim', 'Sidestick-', 3),
      ],
      bu_hh: [
        'EmuSP12/emusp12-hh/Hat%20Closed-01.wav',
        'EmuSP12/emusp12-hh/Hat%20Closed-02.wav',
        'RolandR8/rolandr8-hh/Hat%20Closed.wav',
        'YamahaRY30/yamahary30-hh/Hat%20Closed-01.wav',
        'YamahaRY30/yamahary30-hh/Hat%20Closed-02.wav',
        'AkaiMPC60/akaimpc60-hh/Closed%20Hat.wav',
        'AlesisHR16/alesishr16-hh/Closed%20Hat.wav',
        'RolandTR626/rolandtr626-hh/Hat%20Closed.wav',
        ...nn('RolandTR909/rolandtr909-hh', 'hh', 4),
        ...nn('LinnDrum/linndrum-hh', 'Hat%20Closed-', 3),
      ],
      bu_oh: [
        'EmuSP12/emusp12-oh/Hhopen1.wav',
        'RolandR8/rolandr8-oh/Hat%20Open.wav',
        'AkaiMPC60/akaimpc60-oh/Open%20Hat.wav',
        ...nn('YamahaRY30/yamahary30-oh', 'Hat%20Open-', 4),
        ...nn('RolandTR909/rolandtr909-oh', 'oh', 4),
      ],
      bu_perc: [
        'YamahaRY30/yamahary30-misc/Knock-01.wav',
        'YamahaRY30/yamahary30-misc/Knock-02.wav',
        'YamahaRY30/yamahary30-misc/Button.wav',
        'YamahaRY30/yamahary30-misc/Snap.wav',
        'YamahaRY30/yamahary30-perc/Stick.wav',
        'AkaiMPC60/akaimpc60-perc/Click.wav',
        ...nn('EmuSP12/emusp12-misc', 'Shot-', 3),
        'EmuSP12/emusp12-misc/Scratch.wav',
        ...nn('EmuSP12/emusp12-misc', 'Metal-', 3),
        'YamahaRY30/yamahary30-misc/Pipe.wav',
        ...nn('RolandR70/rolandr70-sd-rev', 'r70-sd-rev-', 3, 3),
      ],
      bu_cr: [
        'RolandR8/rolandr8-cr/Crash.wav',
        'EmuSP12/emusp12-cr/Crash.wav',
        'AkaiMPC60/akaimpc60-cr/Crash.wav',
        'YamahaRY30/yamahary30-cr/Crash1.wav',
        'AlesisSR16/alesissr16-cr/Crash-01.wav',
        'AlesisSR16/alesissr16-cr/Crash-02.wav',
        ...nn('RolandTR909/rolandtr909-cr', 'cr', 4),
      ],
    },
    BASE,
  )
}

// ---------------------------------------------------------------- mixer tree
const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
      smp: slider(2, 0, 33, 1),
      cut: slider(240, 60, 2000, 10),
      len: slider(0.5, 0.1, 1, 0.01),
      tune: slider(0, -7, 7, 0.5),
    },
    snare: {
      name: 'Snare',
      mute: 'muteDrums',
      vol: slider(0.34, 0, 1, 0.01),
      smp: slider(6, 0, 53, 1),
      cut: slider(5200, 1200, 12000, 100),
      room: slider(0.55, 0, 1, 0.01),
      tune: slider(0, -7, 7, 0.5),
    },
    clap: {
      name: 'Clap',
      mute: 'muteDrums',
      vol: slider(0.24, 0, 1, 0.01),
      smp: slider(0, 0, 10, 1),
      cut: slider(4500, 1200, 12000, 100),
      room: slider(0.5, 0, 1, 0.01),
    },
    rim: {
      name: 'Rim ghosts',
      mute: 'muteDrums',
      vol: slider(0.26, 0, 1, 0.01),
      smp: slider(2, 0, 18, 1),
      cut: slider(6500, 1500, 14000, 100),
      room: slider(0.5, 0, 1, 0.01),
    },
    hat: {
      name: 'Hats',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
      smp: slider(3, 0, 20, 1),
      hp: slider(3200, 400, 9000, 100),
      lp: slider(7500, 3000, 16000, 100),
    },
    ohat: {
      name: 'Open hat',
      mute: 'muteDrums',
      vol: slider(0.14, 0, 1, 0.01),
      smp: slider(1, 0, 10, 1),
      hp: slider(2500, 400, 9000, 100),
      lp: slider(6500, 3000, 16000, 100),
      room: slider(0.4, 0, 1, 0.01),
    },
    perc: {
      name: 'Found clicks',
      mute: 'muteDrums',
      vol: slider(0.26, 0, 1, 0.01),
      smp: slider(0, 0, 18, 1),
      lp: slider(7000, 1500, 14000, 100),
      room: slider(0.6, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low end',
    sub: {
      name: 'Sub',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(200, 60, 900, 5),
      rel: slider(0.3, 0.05, 1.5, 0.01),
    },
    bass: {
      name: 'Mid bass',
      mute: 'muteDrums',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(480, 120, 3000, 10),
      res: slider(2, 0, 12, 0.1),
      rel: slider(0.25, 0.05, 1, 0.01),
    },
  },
  keys: {
    name: 'Keys and voices',
    pad: {
      name: 'Pad',
      mute: 'muteKeys',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(1500, 300, 6000, 10),
      res: slider(1.5, 0, 12, 0.1),
      det: slider(0.22, 0, 0.8, 0.01),
      att: slider(0.6, 0.01, 2, 0.01),
      room: slider(0.5, 0, 1, 0.01),
    },
    ep: {
      name: 'EP stabs',
      mute: 'muteKeys',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(3200, 500, 9000, 50),
      fm: slider(1.4, 0, 6, 0.1),
      room: slider(0.5, 0, 1, 0.01),
      dly: slider(0.3, 0, 1, 0.01),
    },
    lead: {
      name: 'Lead',
      mute: 'muteKeys',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(2400, 500, 8000, 50),
      res: slider(2, 0, 12, 0.1),
      vib: slider(0.12, 0, 1, 0.01),
      dly: slider(0.55, 0, 1, 0.01),
      room: slider(0.55, 0, 1, 0.01),
    },
    vox: {
      name: 'Ghost choir',
      mute: 'muteKeys',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(3000, 600, 9000, 50),
      vib: slider(0.25, 0, 1, 0.01),
      dly: slider(0.35, 0, 1, 0.01),
      room: slider(0.7, 0, 1, 0.01),
    },
    chop: {
      name: 'Vowel chops',
      mute: 'muteKeys',
      vol: slider(0.14, 0, 1, 0.01),
      cut: slider(4200, 800, 10000, 50),
      dly: slider(0.4, 0, 1, 0.01),
      room: slider(0.5, 0, 1, 0.01),
    },
  },
  fx: {
    name: 'Textures',
    rain: {
      name: 'Rain',
      mute: 'muteFx',
      vol: slider(0.1, 0, 1, 0.01),
      hp: slider(900, 100, 4000, 50),
      lp: slider(7000, 1500, 14000, 100),
    },
    crackle: {
      name: 'Vinyl crackle',
      mute: 'muteFx',
      vol: slider(0.14, 0, 1, 0.01),
      dens: slider(0.02, 0.004, 0.3, 0.002),
      hp: slider(1200, 100, 6000, 50),
    },
    hiss: {
      name: 'Tape hiss',
      mute: 'muteFx',
      vol: slider(0.025, 0, 0.3, 0.005),
      lp: slider(9000, 2000, 16000, 100),
    },
    swell: {
      name: 'Reverse swell',
      mute: 'muteFx',
      vol: slider(0.28, 0, 1, 0.01),
      smp: slider(0, 0, 9, 1),
      lp: slider(6500, 1500, 14000, 100),
      lag: slider(0.22, 0, 0.7, 0.01),
      room: slider(0.45, 0, 1, 0.01),
    },
  },
}
const { drums, low, keys, fx } = instruments

// ---------------------------------------------------------------- global knobs
// @switches song=loop,song harm=A,B
const song = slider(1, 0, 1, 1)
const harm = slider(0, 0, 1, 1)
// @mutes muteDrums,muteKeys,muteFx
const muteDrums = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)
const muteFx = slider(0, 0, 1, 1)
const swing = slider(0.22, 0, 0.5, 0.005) // delay of every 2nd 16th, in 16th steps (0.33 = full triplet)
const lofiD = slider(12, 6, 16, 1)
const lofiK = slider(13, 6, 16, 1)
const wet = slider(1, 0, 1.5, 0.05)

// @scenes {"loop A":{"song":0,"harm":0},"loop B":{"song":0,"harm":1},"ghosts only":{"drums.kick.vol":0,"drums.snare.vol":0,"drums.clap.vol":0,"drums.hat.vol":0},"crushed":{"lofiD":9,"lofiK":9}}

const onDrums = muteDrums.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)
const onFx = muteFx.fmap((v) => 1 - v)

// ---------------------------------------------------------------- arrangement
const TIMELINE = [
  { bars: 8,  name: 'INTRO',  values: { kick: 0, clap: 0, snare: 0,   rim: 0,   hat: 0,   ohat: 0,   perc: 0.6, sub: 0,   bass: 0,   pad: 0.8, ep: 0,   lead: 0,   leadHi: 0,   vox: 0.6, chop: 0,   rain: 1,   crackle: 1, hiss: 0.7, swell: 0.6, hB: 0 } },
  { bars: 16, name: 'VERSE',  values: { kick: 1, clap: 0, snare: 0.6, rim: 0.7, hat: 0.8, ohat: 0.6, perc: 0.5, sub: 0.85, bass: 0,  pad: 1,   ep: 0.6, lead: 0,   leadHi: 0,   vox: 0.35, chop: 0,  rain: 0.6, crackle: 1, hiss: 0.6, swell: 0, hB: 0 } },
  { bars: 8,  name: 'RAIN',   values: { kick: 0, clap: 0, snare: 0,   rim: 0.85, hat: 0.35, ohat: 0, perc: 0.8, sub: 0.6, bass: 0,   pad: 1.1, ep: 0,   lead: 0,   leadHi: 0,   vox: 1,   chop: 0,   rain: 1.2, crackle: 1, hiss: 0.8, swell: 1, hB: 0 } },
  { bars: 16, name: 'THEME',  values: { kick: 1, clap: 0.8, snare: 1, rim: 0.8, hat: 1,   ohat: 0.8, perc: 0.7, sub: 1,   bass: 0.8, pad: 0.9, ep: 0.8, lead: 1,   leadHi: 0,   vox: 0.5, chop: 0.6, rain: 0.5, crackle: 0.9, hiss: 0.5, swell: 0, hB: 0 } },
  { bars: 8,  name: 'BRIDGE', values: { kick: 0.8, clap: 0, snare: 0, rim: 1,  hat: 0.7, ohat: 0.5, perc: 1,   sub: 0.8, bass: 0.5, pad: 1,   ep: 1,   lead: 0,   leadHi: 0,   vox: 0.8, chop: 0,   rain: 0.8, crackle: 1, hiss: 0.6, swell: 1, hB: 1 } },
  { bars: 16, name: 'LIFT',   values: { kick: 1, clap: 1,   snare: 1, rim: 1,   hat: 1,   ohat: 1,   perc: 1,   sub: 1,   bass: 1,   pad: 1,   ep: 0.9, lead: 1,   leadHi: 0,   vox: 0.9, chop: 1,   rain: 0.4, crackle: 0.8, hiss: 0.4, swell: 0, hB: 1 } },
  { bars: 8,  name: 'BREAK',  values: { kick: 0, clap: 0, snare: 0,   rim: 0.7, hat: 0,   ohat: 0,   perc: 0.7, sub: 0.5, bass: 0,   pad: 0.9, ep: 0.7, lead: 0,   leadHi: 0,   vox: 1,   chop: 0.8, rain: 1.1, crackle: 1, hiss: 0.8, swell: 1, hB: 0 } },
  { bars: 8,  name: 'RETURN', values: { kick: 1, clap: 0.9, snare: 1, rim: 0.9, hat: 1,   ohat: 0.9, perc: 0.8, sub: 1,   bass: 1,   pad: 1,   ep: 1,   lead: 1,   leadHi: 0.45, vox: 0.8, chop: 0.8, rain: 0.5, crackle: 0.9, hiss: 0.5, swell: 0, hB: 0 } },
  { bars: 8,  name: 'ECHO',   values: { kick: 1, clap: 1,   snare: 1, rim: 1,   hat: 1,   ohat: 1,   perc: 1,   sub: 1,   bass: 1,   pad: 1.1, ep: 1,   lead: 0.7, leadHi: 0.8,  vox: 1,   chop: 1,   rain: 0.4, crackle: 0.8, hiss: 0.4, swell: 0.5, hB: 1 } },
  { bars: 8,  name: 'FADE',   values: { kick: 0.8, clap: 0, snare: 0.5, rim: 0.6, hat: 0.6, ohat: 0.4, perc: 0.6, sub: 0.8, bass: 0, pad: 1,   ep: 0.6, lead: 0.5, leadHi: 0,   vox: 0.7, chop: 0,   rain: 0.8, crackle: 1, hiss: 0.6, swell: 0, hB: 0 } },
  { bars: 8,  name: 'OUTRO',  values: { kick: 0, clap: 0, snare: 0,   rim: 0,   hat: 0,   ohat: 0,   perc: 0.5, sub: 0.4, bass: 0,   pad: 0.9, ep: 0,   lead: 0,   leadHi: 0,   vox: 0.6, chop: 0,   rain: 1.1, crackle: 1, hiss: 0.8, swell: 0, hB: 0 } },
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

const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key, loopLevel = pure(1)) => tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))

// harmony switch: A = F#m9 Dmaj9 Bm9 Gmaj7 ; B = Amaj9 C#m11 Dmaj9 Eadd9
const hB = tlOr('hB', harm.fmap((v) => (v > 0.5 ? 1 : 0)))
const hA = hB.fmap((v) => 1 - v)

// ---------------------------------------------------------------- automation
// multipliers on the knob value; points are [bar, mult] or [SECTION, bars-in, mult]
const AUTOMATION = [
  { path: 'keys.pad.cut',     points: [['INTRO', 0, 0.4], ['VERSE', 0, 0.7], ['RAIN', 0, 1.15], ['RAIN', 4, 1.5], ['THEME', 0, 0.8], ['BRIDGE', 0, 1.3], ['LIFT', 0, 0.6], ['LIFT', 12, 1.9], ['BREAK', 0, 0.8], ['ECHO', 0, 1.5], ['FADE', 0, 1.9], ['OUTRO', 0, 1.0], ['OUTRO', 8, 0.35]] },
  { path: 'keys.lead.cut',    points: [['THEME', 0, 0.6], ['THEME', 12, 1.4], ['BRIDGE', 0, 0.7], ['LIFT', 0, 0.8], ['LIFT', 14, 1.9], ['RETURN', 0, 1.0], ['ECHO', 0, 1.2], ['ECHO', 8, 1.9], ['FADE', 8, 0.5]] },
  { path: 'keys.ep.cut',      points: [['VERSE', 0, 0.6], ['RAIN', 0, 1.2], ['THEME', 0, 0.8], ['BRIDGE', 4, 1.6], ['LIFT', 0, 0.9], ['BREAK', 0, 0.6], ['RETURN', 8, 1.5], ['FADE', 8, 0.7]] },
  { path: 'keys.vox.cut',     points: [['INTRO', 0, 0.5], ['RAIN', 0, 1.2], ['THEME', 0, 0.7], ['LIFT', 0, 1.0], ['BREAK', 0, 1.4], ['BREAK', 8, 0.8], ['ECHO', 0, 1.3], ['OUTRO', 0, 0.9], ['OUTRO', 8, 0.5]] },
  { path: 'low.sub.cut',      points: [['VERSE', 0, 0.8], ['THEME', 0, 1.0], ['THEME', 16, 1.5], ['BRIDGE', 0, 0.8], ['LIFT', 16, 1.7], ['BREAK', 0, 0.7], ['ECHO', 8, 1.6], ['OUTRO', 0, 0.7]] },
  { path: 'low.bass.cut',     points: [['THEME', 0, 0.6], ['THEME', 16, 1.3], ['BRIDGE', 0, 0.7], ['LIFT', 0, 0.9], ['LIFT', 16, 2.2], ['RETURN', 0, 1.0], ['ECHO', 8, 2.0]] },
  { path: 'drums.hat.lp',     points: [['VERSE', 0, 0.6], ['VERSE', 16, 1.0], ['THEME', 0, 0.8], ['THEME', 16, 1.3], ['BRIDGE', 0, 0.7], ['LIFT', 16, 1.5], ['FADE', 0, 1.0], ['FADE', 8, 0.5]] },
  { path: 'drums.snare.room', points: [['VERSE', 0, 0.9], ['RAIN', 0, 1.7], ['THEME', 0, 1.0], ['BRIDGE', 0, 1.3], ['LIFT', 0, 1.1], ['BREAK', 0, 1.7], ['RETURN', 0, 1.0], ['FADE', 0, 1.4], ['FADE', 8, 1.8]] },
  { path: 'drums.kick.cut',   points: [['VERSE', 0, 0.8], ['VERSE', 16, 1.0], ['THEME', 16, 1.4], ['BRIDGE', 0, 0.9], ['LIFT', 16, 1.5], ['FADE', 0, 1.0], ['FADE', 8, 0.6]] },
  { path: 'fx.rain.lp',       points: [['INTRO', 0, 0.6], ['INTRO', 8, 1.0], ['RAIN', 0, 1.3], ['THEME', 0, 0.7], ['LIFT', 0, 0.6], ['BREAK', 0, 1.2], ['OUTRO', 0, 1.0], ['OUTRO', 8, 0.5]] },
]

const SEC_AT = {}
TIMELINE.reduce((at, s) => {
  if (!(s.name in SEC_AT)) SEC_AT[s.name] = at
  return at + s.bars
}, 0)
const resolvePt = (p) => (typeof p[0] === 'string' ? [SEC_AT[p[0]] + p[1], p[2]] : p)

const autoCurve = (path) => {
  const found = AUTOMATION.find((a) => a.path === path)
  if (!found) return pure(1)
  const pts = found.points.map(resolvePt).sort((x, y) => x[0] - y[0])
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = Math.max(pos, b)
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const A = (path) => autoCurve(path).mul(songGate).add(loopGate)

// ---------------------------------------------------------------- helpers
const semi = (p) => p.fmap((t) => Math.pow(2, t / 12))
const on = (g) => g.fmap((v) => (v > 0.0005 ? 1 : 0))

// gain = knob volume * timeline level * mute * extra ; silent events are masked out
const lay = (pat, inst, key, mute, loop = 1, extra = pure(1)) => {
  const g = inst.vol.mul(tlOr(key, pure(loop))).mul(mute).mul(extra)
  return pat.mask(on(g)).gain(g)
}

// one reverb/delay setup per orbit (the engine shares one tail per orbit)
const o1 = (p) => p.orbit(1).rsize(3).rlp(3200)
const o2 = (p) => p.orbit(2).rsize(6).rlp(5200)
const o3 = (p) => p.orbit(3).rsize(8).rlp(4600).delaytime(DT).delayfeedback(0.55)
const o4 = (p) => p.orbit(4).rsize(4).rlp(6000)

// ---------------------------------------------------------------- rhythm cells (16 steps per bar)
const kickPat = "<[x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~]>"
const snarePat = "<[~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ x ~]>"
const rimPat = "<[~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~] [~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~ x] [~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~] [~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ x]>"
const hatPat = "<[x ~ x x x ~ x x x ~ x x x ~ x x] [x ~ x x x ~ x x x ~ x x x ~ x x] [x ~ ~ x ~ ~ x ~ x ~ x x x ~ ~ x] [x ~ x x x ~ x x x ~ x ~ x ~ x x]>"
const hatVel = "[.5 .2 .3 .4]*4"
const ohatPat = "<[~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~] [~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~]>"
const percPat = "<[~ ~ ~ ~ ~ x? ~ ~ ~ ~ ~ ~ ~ ~ x? ~] [~ ~ x? ~ ~ ~ ~ ~ ~ ~ ~ x? ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ x? ~ ~ ~ ~ ~ ~ ~ ~] [~ x? ~ ~ ~ ~ ~ ~ ~ ~ x? ~ ~ ~ x? ~]>"
const epPat = "<[~@3 x ~@7 x ~@4] [~@6 x ~@9]>"

// ---------------------------------------------------------------- harmony
const CH_A = ['f#3,a3,c#4,e4,g#4', 'd3,f#3,a3,c#4,e4', 'b2,d3,f#3,a3,c#4', 'g2,b2,d3,f#3,a3']
const CH_B = ['a2,c#3,e3,g#3,b3', 'c#3,g#3,b3,e4,f#4', 'd3,f#3,a3,c#4,e4', 'e3,g#3,b3,f#4']
const RT_A = ['f#1', 'd2', 'b1', 'g1']
const RT_B = ['a1', 'c#2', 'd2', 'e1']
// m('...') is the built-in mini-notation parser; used for strings built in code
const up = (s) => s.replace(/([a-g]#?)(\d)/g, (_, n, o) => n + (Number(o) + 1))

// every chord lasts 2 bars, 8-bar cycle
const prog = (chords) => cat(...chords.flatMap((c) => [note(m(c)), note(m(c))]))
const bassBars = (roots, hi = false) =>
  cat(
    ...roots.flatMap((r) => {
      const n = hi ? up(r) : r
      return [note(m(n + '@7 ~ ' + n + '@6 ~@2')), note(m(n + '@10 ~@2 ' + n + '@4'))]
    }),
  )

// lead: few long notes, lots of air, no D anywhere (phrases drift over the chords)
const M1 = [
  '~@3 c#5@9 ~@4',
  '~@6 a4@10',
  '~@3 e5@10 ~@3',
  '~@16',
  '~@16',
  '~@3 f#5@13',
  '~@3 b4@13',
  '~@8 f#4@8',
]
const M2 = [
  '~@3 e5@13',
  '~@6 c#5@10',
  '~@16',
  '~@3 g#5@13',
  '~@16',
  '~@3 f#5@13',
  '~@3 b4@13',
  '~@10 c#5@6',
]
const V1 = ['~@6 c#5@10', 'b4@10 a4@6', 'a4@6 ~@2 c#5@8', 'e5@12 ~@4', 'd5@8 b4@8', 'a4@12 ~@4', 'b4@4 d5@6 f#5@6', 'f#4@16']
const V2 = ['e5@8 ~@8', 'c#5@10 b4@6', 'g#4@8 b4@8', 'e5@12 ~@4', 'f#5@8 e5@8', 'a4@12 ~@4', 'g#4@8 b4@8', 'e5@10 c#5@6']
const bars = (arr, shift = false) => cat(...arr.map((b) => note(m(shift ? up(b) : b))))

// ---------------------------------------------------------------- DRUMS
$: o1(lay(
  s('bu_bd').struct(kickPat).n(drums.kick.smp).speed(semi(drums.kick.tune)).end(drums.kick.len)
    .lpf(drums.kick.cut.mul(A('drums.kick.cut'))).swingBy(swing, 8).crush(lofiD).label('drums.kick'),
  drums.kick, 'kick', onDrums))

$: o1(lay(
  s('bu_sd').struct(snarePat).n(drums.snare.smp).speed(semi(drums.snare.tune))
    .lpf(drums.snare.cut).room(drums.snare.room.mul(A('drums.snare.room')).mul(wet))
    .swingBy(swing, 8).crush(lofiD).label('drums.snare'),
  drums.snare, 'snare', onDrums))

$: o1(lay(
  s('bu_cp').struct(snarePat).n(drums.clap.smp).late(0.004)
    .lpf(drums.clap.cut).room(drums.clap.room.mul(wet))
    .swingBy(swing, 8).crush(lofiD).label('drums.clap'),
  drums.clap, 'clap', onDrums))

$: o1(lay(
  s('bu_rim').struct(rimPat).n(drums.rim.smp)
    .lpf(drums.rim.cut).room(drums.rim.room.mul(wet))
    .swingBy(swing, 8).crush(lofiD).label('drums.rim'),
  drums.rim, 'rim', onDrums))

$: o1(lay(
  s('bu_hh').struct(hatPat).velocity(hatVel).n(drums.hat.smp)
    .hpf(drums.hat.hp).lpf(drums.hat.lp.mul(A('drums.hat.lp')))
    .swingBy(swing, 8).crush(lofiD).label('drums.hat'),
  drums.hat, 'hat', onDrums))

$: o1(lay(
  s('bu_oh').struct(ohatPat).n(drums.ohat.smp)
    .hpf(drums.ohat.hp).lpf(drums.ohat.lp).room(drums.ohat.room.mul(wet))
    .swingBy(swing, 8).crush(lofiD).label('drums.ohat'),
  drums.ohat, 'ohat', onDrums))

// found-sound clicks: random pick above the SMP knob, random pitch and pan
$: o1(lay(
  s('bu_perc').struct(percPat).n(drums.perc.smp.add(irand(8)))
    .speed(rand.range(0.8, 1.2)).pan(rand)
    .lpf(drums.perc.lp).room(drums.perc.room.mul(wet))
    .swingBy(swing, 8).crush(lofiD).label('drums.perc'),
  drums.perc, 'perc', onDrums))

// ---------------------------------------------------------------- LOW
const subLayer = (roots, gate) => o1(lay(
  bassBars(roots).s('triangle').attack(0.02).release(low.sub.rel)
    .lpf(low.sub.cut.mul(A('low.sub.cut'))).swingBy(swing, 8).label('low.sub'),
  low.sub, 'sub', onDrums, 1, gate))
$: subLayer(RT_A, hA)
$: subLayer(RT_B, hB)

const bassLayer = (roots, gate) => o1(lay(
  bassBars(roots, true).s('sawtooth').attack(0.02).release(low.bass.rel)
    .lpf(low.bass.cut.mul(A('low.bass.cut'))).lpq(low.bass.res).swingBy(swing, 8).label('low.bass'),
  low.bass, 'bass', onDrums, 0.6, gate))
$: bassLayer(RT_A, hA)
$: bassLayer(RT_B, hB)

// ---------------------------------------------------------------- KEYS
const padLayer = (chords, gate) => o2(lay(
  prog(chords).s('supersaw').unison(5).spread(0.8).detune(keys.pad.det)
    .attack(keys.pad.att).release(2).crush(lofiK)
    .lpf(keys.pad.cut.mul(A('keys.pad.cut')).mul(sine.range(0.85, 1.15).slow(5))).lpq(keys.pad.res)
    .room(keys.pad.room.mul(wet)).label('keys.pad'),
  keys.pad, 'pad', onKeys, 1, gate))
$: padLayer(CH_A, hA)
$: padLayer(CH_B, hB)

const epLayer = (chords, gate) => o2(lay(
  prog(chords).struct(epPat).s('sine').fm(keys.ep.fm).fmh(1).fmdecay(0.35)
    .attack(0.004).release(0.6).crush(lofiK)
    .lpf(keys.ep.cut.mul(A('keys.ep.cut')))
    .room(keys.ep.room.mul(wet)).delay(keys.ep.dly).delaytime(DT).delayfeedback(0.5)
    .swingBy(swing, 8).label('keys.ep'),
  keys.ep, 'ep', onKeys, 0.8, gate))
$: epLayer(CH_A, hA)
$: epLayer(CH_B, hB)

// ---------------------------------------------------------------- LEAD / VOICES (orbit 3)
const leadLayer = (pat, gate, key = 'lead', loop = 1) => o3(lay(
  pat.s('supersaw').unison(3).spread(0.5).detune(0.14)
    .attack(0.09).release(1.5).penv(1.5).pattack(0.1).pdecay(0.01)
    .vib(5.2).vibmod(keys.lead.vib).crush(lofiK)
    .lpf(keys.lead.cut.mul(A('keys.lead.cut'))).lpq(keys.lead.res)
    .room(keys.lead.room.mul(wet)).delay(keys.lead.dly).label('keys.lead'),
  keys.lead, key, onKeys, loop, gate))
$: leadLayer(bars(M1), hA)
$: leadLayer(bars(M2), hB)
// octave-up doubling: bars 80-87 follow M1, bars 88-95 follow M2 (16-bar cycle)
$: leadLayer(bars([...M1, ...M2], true), pure(1), 'leadHi', 0)

const voxLayer = (arr, gate) => o3(lay(
  bars(arr).s('sawtooth').vowel("<o a o u>").attack(0.35).release(1.6)
    .penv(1).pattack(0.15).pdecay(0.01).vib(4.6).vibmod(keys.vox.vib).crush(lofiK)
    .lpf(keys.vox.cut.mul(A('keys.vox.cut')))
    .room(keys.vox.room.mul(wet)).delay(keys.vox.dly).label('keys.vox'),
  keys.vox, 'vox', onKeys, 0.5, gate))
$: voxLayer(V1, hA)
$: voxLayer(V2, hB)

$: o3(lay(
  note("<[~@3 c#5 ~@4 e5 ~ c#5@2 ~@4] [~@6 e5 ~@2 c#5 ~ b4@2 ~@3]>").s('sawtooth').vowel("<a e a o>")
    .attack(0.01).release(0.25).clip(0.6).crush(lofiK)
    .lpf(keys.chop.cut).room(keys.chop.room.mul(wet)).delay(keys.chop.dly)
    .swingBy(swing, 8).label('keys.chop'),
  keys.chop, 'chop', onKeys, 0.6))

// ---------------------------------------------------------------- TEXTURES (orbit 4)
$: o4(lay(
  s('pink').attack(0.3).release(0.6).clip(1.05)
    .hpf(fx.rain.hp).lpf(fx.rain.lp.mul(A('fx.rain.lp'))).pan(sine.range(0.3, 0.7).slow(7)),
  fx.rain, 'rain', onFx, 0.7))

$: o4(lay(
  s('crackle').density(fx.crackle.dens).clip(1.02).hpf(fx.crackle.hp),
  fx.crackle, 'crackle', onFx))

$: o4(lay(
  s('white').attack(0.4).release(0.6).clip(1.05).lpf(fx.hiss.lp).hpf(2500),
  fx.hiss, 'hiss', onFx, 0.7))

// reversed crash into the next section (last bar of a section whose swell level > 0)
const SEC_END = []
TIMELINE.reduce((at, s) => {
  SEC_END.push(at + s.bars - 1)
  return at + s.bars
}, 0)
$: o4(lay(
  cat(...Array.from({ length: TL_TOTAL }, (_, i) => (SEC_END.includes(i) ? s('bu_cr') : silence)))
    .n(fx.swell.smp).speed(-1).late(fx.swell.lag).lpf(fx.swell.lp).room(fx.swell.room.mul(wet))
    .label('fx.swell'),
  fx.swell, 'swell', onFx, 0))
