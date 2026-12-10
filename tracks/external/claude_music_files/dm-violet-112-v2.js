// Strudex track: Depeche Mode style (late 80s / early 90s) - v2 (abstract riff lead)
// 112 BPM, C# minor, 128 bars (about 4:34), written from scratch
//
// Kit:   LinnDrum (kick, snare, hats, tambourine, toms, crash), TR-909 (clap)
// Synth: sequenced mono saw bass + sine sub, pulse arpeggio, detuned saw pad,
//        vowel choir, dry staccato lead (pedal riff + chord accents on 3rd/6th/9th),
//        FM glass counter-line, gritty synth-guitar riff, FM metal hits
// Form:  INTRO / GROOVE / VERSE / PRE / CHORUS / VERSE / PRE / CHORUS /
//        BRIDGE / BUILD / FINAL / OUTRO
// Harmony: i - VII - VI - VII verse, VI - VII - i - III chorus, iv - v - VI - v bridge

setcps(112 / 60 / 4)

if (typeof samples === 'function') {
  samples('https://cdn.jsdelivr.net/gh/felixroos/dough-samples@main/tidal-drum-machines.json')
}

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.85, 0, 1.4, 0.01),
      cut: slider(7000, 1500, 14000, 100),
      punch: slider(0.06, 0, 0.5, 0.01),
    },
    snare: {
      name: 'Snare',
      mute: 'muteDrums',
      vol: slider(0.62, 0, 1.2, 0.01),
      cut: slider(9000, 2000, 16000, 100),
      verb: slider(0.3, 0, 1, 0.01),
    },
    clap: {
      name: 'Clap',
      mute: 'muteDrums',
      vol: slider(0.38, 0, 1, 0.01),
      cut: slider(9500, 2000, 16000, 100),
      verb: slider(0.4, 0, 1, 0.01),
    },
    hat: {
      name: 'Hats',
      mute: 'muteDrums',
      vol: slider(0.26, 0, 1, 0.01),
      hp: slider(6500, 1000, 12000, 100),
    },
    open: {
      name: 'Open Hat',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
      hp: slider(5500, 1000, 12000, 100),
      len: slider(2, 0.5, 6, 0.1),
    },
    tamb: {
      name: 'Tambourine',
      mute: 'muteDrums',
      vol: slider(0.17, 0, 1, 0.01),
      hp: slider(5000, 1000, 12000, 100),
    },
    toms: {
      name: 'Toms',
      mute: 'muteDrums',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(4500, 800, 12000, 100),
      verb: slider(0.45, 0, 1, 0.01),
    },
    metal: {
      name: 'Metal Hits',
      mute: 'muteDrums',
      vol: slider(0.24, 0, 1, 0.01),
      fm: slider(7, 0, 16, 0.1),
      verb: slider(0.6, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low End',
    bass: {
      name: 'Seq Bass',
      mute: 'muteLow',
      vol: slider(0.6, 0, 1.2, 0.01),
      cut: slider(650, 150, 3000, 10),
      res: slider(5, 0, 18, 0.1),
      env: slider(3, 0, 8, 0.1),
    },
    sub: {
      name: 'Sub',
      mute: 'muteLow',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(160, 60, 400, 5),
    },
  },
  syn: {
    name: 'Synths',
    seq: {
      name: 'Pulse Seq',
      mute: 'muteSyn',
      vol: slider(0.26, 0, 1, 0.01),
      cut: slider(2400, 400, 9000, 50),
      res: slider(4, 0, 16, 0.1),
      dly: slider(0.3, 0, 1, 0.01),
    },
    pad: {
      name: 'Pad',
      mute: 'muteSyn',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(1500, 300, 6000, 50),
      att: slider(0.7, 0.05, 2.5, 0.01),
      verb: slider(0.5, 0, 1, 0.01),
    },
    choir: {
      name: 'Choir',
      mute: 'muteSyn',
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(3200, 600, 9000, 50),
      verb: slider(0.6, 0, 1, 0.01),
    },
    lead: {
      name: 'Lead',
      mute: 'muteSyn',
      vol: slider(0.34, 0, 1, 0.01),
      cut: slider(2000, 500, 9000, 50),
      res: slider(5, 0, 14, 0.1),
      env: slider(3, 0, 8, 0.1),
      dly: slider(0.15, 0, 1, 0.01),
    },
    glass: {
      name: 'Glass',
      mute: 'muteSyn',
      vol: slider(0.2, 0, 1, 0.01),
      fm: slider(4, 0, 14, 0.1),
      dly: slider(0.35, 0, 1, 0.01),
    },
    riff: {
      name: 'Riff',
      mute: 'muteSyn',
      vol: slider(0.28, 0, 1, 0.01),
      cut: slider(1900, 400, 6000, 50),
      drive: slider(0.18, 0, 0.7, 0.01),
    },
  },
  fx: {
    name: 'FX',
    riser: {
      name: 'Riser',
      mute: 'muteFx',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(1400, 200, 9000, 50),
    },
    crash: {
      name: 'Crash',
      mute: 'muteFx',
      vol: slider(0.34, 0, 1, 0.01),
      verb: slider(0.55, 0, 1, 0.01),
    },
  },
}
const { drums, low, syn, fx } = instruments

// @switches song=loop,song
const song = slider(1, 0, 1, 1)

// @mutes muteDrums,muteLow,muteSyn,muteFx
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteSyn = slider(0, 0, 1, 1)
const muteFx = slider(0, 0, 1, 1)
const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onSyn = muteSyn.fmap((v) => 1 - v)
const onFx = muteFx.fmap((v) => 1 - v)

// @scenes {"song":{"song":1},"loop":{"song":0,"muteFx":1},"noir":{"song":0,"syn.lead.vol":0,"syn.riff.vol":0,"syn.glass.vol":0,"drums.metal.vol":0}}

// ---------------------------------------------------------------------------
// TIMELINE (bars). Values are level multipliers per lane.
// keys: kick snare clap hat open tamb toms metal bass sub seq pad choir lead glass riff riser crash
// ---------------------------------------------------------------------------
const TIMELINE = [
  { bars: 4,  name: 'INTRO',    values: { kick: 0, snare: 0, clap: 0, hat: 0,   open: 0,   tamb: 0,    toms: 0,   metal: 0,   bass: 0, sub: 0,   seq: 1,   pad: 0.3,  choir: 0,   lead: 0,   glass: 0,   riff: 0,   riser: 0, crash: 0 } },
  { bars: 4,  name: 'GROOVE',   values: { kick: 1, snare: 0, clap: 0, hat: 0.6, open: 0,   tamb: 0.7,  toms: 0,   metal: 0,   bass: 0, sub: 0.6, seq: 1,   pad: 0.6,  choir: 0,   lead: 0,   glass: 0,   riff: 0,   riser: 0, crash: 0 } },
  { bars: 16, name: 'VERSE 1',  values: { kick: 1, snare: 1, clap: 0.8, hat: 1, open: 0,   tamb: 0.7,  toms: 0,   metal: 0.6, bass: 1, sub: 0.8, seq: 0.6, pad: 0.55, choir: 0,   lead: 0.9, glass: 0,   riff: 0,   riser: 0, crash: 0 } },
  { bars: 8,  name: 'PRE 1',    values: { kick: 1, snare: 1, clap: 1, hat: 1,   open: 0.6, tamb: 1,    toms: 0.8, metal: 0.8, bass: 1, sub: 1,   seq: 0.8, pad: 0.8,  choir: 0.7, lead: 0.5, glass: 0,   riff: 0,   riser: 1, crash: 0 } },
  { bars: 16, name: 'CHORUS 1', values: { kick: 1, snare: 1, clap: 1, hat: 1,   open: 1,   tamb: 1,    toms: 0,   metal: 0.7, bass: 1, sub: 1,   seq: 0.7, pad: 1,    choir: 0.8, lead: 1,   glass: 0,   riff: 0,   riser: 0, crash: 1 } },
  { bars: 16, name: 'VERSE 2',  values: { kick: 1, snare: 1, clap: 0.8, hat: 1, open: 0,   tamb: 0.7,  toms: 0,   metal: 0.8, bass: 1, sub: 0.8, seq: 0.5, pad: 0.55, choir: 0.3, lead: 0.9, glass: 0.7, riff: 0.4, riser: 0, crash: 0 } },
  { bars: 8,  name: 'PRE 2',    values: { kick: 1, snare: 1, clap: 1, hat: 1,   open: 0.6, tamb: 1,    toms: 0.8, metal: 0.8, bass: 1, sub: 1,   seq: 0.8, pad: 0.8,  choir: 0.8, lead: 0.5, glass: 0.6, riff: 0.5, riser: 1, crash: 0 } },
  { bars: 16, name: 'CHORUS 2', values: { kick: 1, snare: 1, clap: 1, hat: 1,   open: 1,   tamb: 1,    toms: 0,   metal: 0.7, bass: 1, sub: 1,   seq: 0.7, pad: 1,    choir: 0.9, lead: 1,   glass: 0.8, riff: 0.7, riser: 0, crash: 1 } },
  { bars: 12, name: 'BRIDGE',   values: { kick: 0.7, snare: 0, clap: 0, hat: 0.3, open: 0, tamb: 0,    toms: 0,   metal: 1,   bass: 0.6, sub: 1, seq: 0.4, pad: 1,    choir: 1,   lead: 0.7, glass: 1,   riff: 0,   riser: 0, crash: 1 } },
  { bars: 4,  name: 'BUILD',    values: { kick: 1, snare: 1, clap: 0, hat: 1,   open: 1,   tamb: 1,    toms: 1,   metal: 0.8, bass: 1, sub: 1,   seq: 0.8, pad: 1,    choir: 1,   lead: 0.4, glass: 0.6, riff: 0.8, riser: 1, crash: 0 } },
  { bars: 16, name: 'FINAL',    values: { kick: 1, snare: 1, clap: 1, hat: 1,   open: 1,   tamb: 1,    toms: 0,   metal: 0.8, bass: 1, sub: 1,   seq: 0.8, pad: 1,    choir: 1,   lead: 1,   glass: 1,   riff: 1,   riser: 0, crash: 1 } },
  { bars: 8,  name: 'OUTRO',    values: { kick: 1, snare: 0, clap: 0, hat: 0.5, open: 0,   tamb: 0.6,  toms: 0,   metal: 0.5, bass: 0.8, sub: 0.8, seq: 1, pad: 0.5,  choir: 0,   lead: 0,   glass: 0.5, riff: 0,   riser: 0, crash: 0 } },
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

// ---------------------------------------------------------------------------
// AUTOMATION: multipliers on the sliders (absolute bars).
// Section starts: INTRO 0, GROOVE 4, VERSE1 8, PRE1 24, CHORUS1 32, VERSE2 48,
// PRE2 64, CHORUS2 72, BRIDGE 88, BUILD 100, FINAL 104, OUTRO 120, end 128
// ---------------------------------------------------------------------------
const AUTOMATION = [
  { path: 'syn.seq.cut',       points: [[0, 0.2], [8, 1.3], [24, 0.7], [32, 1.1], [48, 0.7], [64, 0.8], [72, 1.2], [88, 0.5], [100, 0.9], [104, 1.3], [120, 1.3], [128, 0.3]] },
  { path: 'syn.pad.cut',       points: [[0, 0.5], [24, 0.6], [32, 1.6], [40, 1.2], [48, 0.6], [64, 0.8], [72, 1.8], [88, 0.6], [100, 1.7], [104, 1.8], [120, 0.8], [128, 0.4]] },
  { path: 'syn.choir.cut',     points: [[0, 0.6], [24, 0.6], [32, 1.3], [48, 0.8], [64, 0.8], [72, 1.4], [88, 1.1], [100, 1.5], [104, 1.4], [128, 0.8]] },
  { path: 'syn.lead.cut',      points: [[0, 0.6], [8, 0.6], [24, 1.0], [32, 1.3], [48, 0.7], [64, 1.0], [72, 1.4], [88, 0.8], [100, 1.1], [104, 1.5], [120, 1.5]] },
  { path: 'syn.glass.fm',      points: [[0, 1], [48, 0.8], [60, 1.6], [72, 1.0], [88, 1.8], [100, 1], [104, 1.4], [128, 0.8]] },
  { path: 'syn.riff.cut',      points: [[0, 1], [64, 0.8], [72, 1.3], [100, 0.8], [104, 1.4]] },
  { path: 'low.bass.cut',      points: [[0, 1], [8, 0.7], [24, 1.2], [32, 1.0], [40, 1.5], [48, 0.7], [64, 1.2], [72, 1.0], [80, 1.5], [88, 0.6], [100, 1.3], [104, 1.1], [120, 0.7]] },
  { path: 'drums.snare.verb',  points: [[0, 1], [32, 1.4], [48, 0.8], [72, 1.6], [88, 0.6], [104, 1.7], [128, 1]] },
  { path: 'drums.metal.fm',    points: [[0, 1], [48, 1.2], [88, 1.8], [100, 1], [128, 0.8]] },
  { path: 'fx.riser.cut',      points: [[0, 0.3], [24, 0.3], [32, 4], [32, 0.3], [64, 0.3], [72, 4], [72, 0.3], [100, 0.3], [104, 5], [104, 0.3]] },
  { path: 'fx.riser.vol',      points: [[0, 0], [24, 0.15], [32, 1.6], [32, 0], [64, 0.15], [72, 1.6], [72, 0], [100, 0.2], [104, 1.8], [104, 0]] },
  { path: 'drums.kick.vol',    points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'drums.hat.vol',     points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'drums.tamb.vol',    points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'drums.metal.vol',   points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'low.bass.vol',      points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'low.sub.vol',       points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'syn.pad.vol',       points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'syn.glass.vol',     points: [[0, 1], [120, 1], [128, 0]] },
  { path: 'syn.seq.vol',       points: [[0, 1], [124, 1], [128, 0]] },
]

const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  if (pts.length === 0) return pure(1)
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

// LOOP / SONG switch: in LOOP everything plays at full level, riser and crash stay off
const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))

// effective gain of an instrument: slider * timeline * group mute * automation
const gv = (inst, key, gate, path, loopLevel = pure(1)) =>
  inst.vol.mul(tlOr(key, loopLevel)).mul(gate).mul(autoCurve(path))

// one pattern per timeline section, in order
const by = (...pats) => arrange(...pats.map((p, i) => [TIMELINE[i].bars, p]))

// ---------------------------------------------------------------------------
// Harmony: chord root as scale degree (0=C#, 2=E, 3=F#, 4=G#, 5=A, 6=B), per bar
// ---------------------------------------------------------------------------
const HARM = [
  [0, 6, 5, 6],                      // INTRO
  [0, 6, 5, 6],                      // GROOVE
  [0, 6, 5, 6, 0, 6, 3, 4],          // VERSE 1
  [3, 3, 5, 5, 6, 6, 4, 4],          // PRE 1
  [5, 6, 0, 2, 5, 6, 3, 0],          // CHORUS 1
  [0, 6, 5, 6, 0, 6, 3, 4],          // VERSE 2
  [3, 3, 5, 5, 6, 6, 4, 4],          // PRE 2
  [5, 6, 0, 2, 5, 6, 3, 0],          // CHORUS 2
  [3, 4, 5, 4],                      // BRIDGE
  [4, 4, 4, 4],                      // BUILD
  [5, 6, 0, 2, 5, 6, 3, 0],          // FINAL
  [0, 6, 5, 6],                      // OUTRO
]
const progBars = TIMELINE.flatMap((sec, i) =>
  Array.from({ length: sec.bars }, (_, b) => HARM[i][b % HARM[i].length])
)
const cr = slowcat(...progBars)
const crBass = cr.fmap((x) => (x >= 5 ? x - 7 : x))
const crPad = cr.fmap((x) => (x >= 4 ? x - 7 : x))

const deg = (p, oct) => n(p).scale('C#' + oct + ':minor')

// ---------------------------------------------------------------------------
// Rhythm patterns
// ---------------------------------------------------------------------------
const kStomp = m('x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~')
const kVerse = slowcat(
  m('x ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~ ~ ~'),
  m('x ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~ x ~')
)
const kFour = m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~')
const kChorus = slowcat(
  m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x'),
  m('x ~ ~ ~ x ~ ~ x x ~ ~ ~ x ~ ~ ~')
)
const kBridge = m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~')
const kickP = by(kStomp, kStomp, kVerse, kFour, kChorus, kVerse, kFour, kChorus, kBridge, kFour, kChorus, kStomp)

const sBack = m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')
const sChorus = slowcat(sBack, m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x'))
const snareP = by(silence, silence, sBack, sBack, sChorus, sBack, sBack, sChorus, silence, sBack, sChorus, silence)

const cVerse = m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')
const clapP = by(silence, silence, cVerse, sBack, sBack, cVerse, sBack, sBack, silence, sBack, sBack, silence)

const hV = slowcat(
  m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  m('x ~ x ~ x ~ x x x ~ x ~ x ~ x ~')
)
const h16 = m('x x x x x x x x x x x x x x x x')
const hB = m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~')
const hatP = by(hV, hV, hV, h16, h16, hV, h16, h16, hB, h16, h16, hV)
const hatVel = m('0.9 0.5 0.75 0.5').fast(4)

const oOff = m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~')
const oPre = m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~')
const openP = by(silence, silence, silence, oPre, oOff, silence, oPre, oOff, silence, oOff, oOff, silence)

const tambP = m('x x x x x x x x x x x x x x x x')
const tambVel = m('0.55 0.25 0.9 0.3').fast(4)

// tom fills: 8-bar cycle, fills only in the last bars (no snare rolls)
const tomP = slowcat(
  silence,
  silence,
  silence,
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ht ~ mt ~'),
  m('lt ~ ~ lt ~ ~ mt ~ ~ ht ~ ~ ht ~ mt ~'),
  m('lt ~ ~ lt ~ mt ~ ~ ht ~ ht ~ mt ~ mt lt'),
  m('lt ~ lt ~ mt ~ mt ~ ht ~ ht ~ ht ht mt mt'),
  m('lt lt mt mt ht ht ht ht ~ ~ ~ ~ ~ ~ ~ ~')
)

const hitBars = [32, 72, 88, 104]
const crashP = slowcat(
  ...Array.from({ length: TL_TOTAL }, (_, i) => (hitBars.includes(i) ? pure('x') : silence))
)

// metal hits: scale degrees on C#4, shifted by the chord root
const metalP = slowcat(
  m('~ ~ ~ ~ ~ ~ ~ 0 ~ ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 4 ~ ~ ~ ~'),
  m('~ ~ ~ 0 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 4 ~ ~')
)

// ---------------------------------------------------------------------------
// Pitch patterns
// ---------------------------------------------------------------------------
const bA = slowcat(
  m('0 ~ ~ 0 ~ ~ 7 ~ 0 ~ ~ 0 ~ 4 ~ ~'),
  m('0 ~ ~ 0 ~ ~ 7 ~ 0 ~ 7 ~ 4 ~ 2 ~')
)
const bP = m('0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~')
const bC = slowcat(
  m('0 ~ 0 ~ 0 ~ 7 ~ 0 ~ 0 ~ 0 ~ 7 4'),
  m('0 ~ 0 ~ 0 ~ 7 ~ 0 ~ 0 7 ~ 4 2 ~')
)
const bBr = m('0 _ _ _ _ _ _ _ 0 _ _ _ 7 _ 4 _')
const bassP = by(bA, bA, bA, bP, bC, bA, bP, bC, bBr, bP, bC, bA)

const subP = m('0 _ _ _ _ _ _ _ 0 _ _ _ _ _ _ _')

const qA = slowcat(
  m('0 ~ 4 0 7 ~ 4 0 9 ~ 7 4 7 ~ 4 0'),
  m('0 ~ 4 0 7 ~ 4 0 9 ~ 7 4 11 ~ 9 7')
)
const qB = m('0 4 7 4 9 7 4 7 0 4 7 4 9 7 11 9')
const qThin = m('0 ~ ~ ~ 7 ~ ~ ~ 4 ~ ~ ~ 9 ~ ~ ~')
const seqP = by(qA, qA, qA, qA, qB, qA, qB, qB, qThin, qB, qB, qA)

const padN = stack(...[0, 2, 4, 7].map((o) => crPad.add(o)))
const choirN = stack(...[0, 2, 4].map((o) => crPad.add(o)))

// lead: abstract techno-style riff instead of a melody.
// A static pedal (C# or G#, common tones against most chords) plays short rhythmic cells,
// and a few accent notes follow the chord on its 3rd (+2), 6th (+5) and 9th (+8).
// Pedal degrees are absolute on C#4; accent degrees are added to the chord root (crPad).
// Pedal rests sit exactly on the accent steps, so the two never collide.
const pedV = slowcat(
  m('0 ~ ~ 0 ~ ~ ~ ~ 0 ~ ~ ~ ~ ~ ~ ~'),
  m('0 ~ ~ 0 ~ ~ ~ ~ 0 ~ ~ 0 ~ ~ ~ ~')
)
const accV = slowcat(
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~'),
  silence,
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 5 ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 8 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 8 ~ ~ ~'),
  silence,
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~')
)

const pedPre = slowcat(
  m('0 ~ ~ ~ 0 ~ ~ ~ 0 ~ ~ ~ 0 ~ ~ ~'),
  m('0 ~ ~ ~ 0 ~ ~ ~ 0 ~ ~ ~ 0 ~ 0 ~'),
  m('0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~ ~ ~'),
  m('0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~ 0 ~ ~ ~'),
  m('4 4 4 ~ 4 4 4 ~ 4 4 4 ~ 4 4 ~ ~'),
  m('4 4 4 ~ 4 4 4 ~ 4 4 4 ~ 4 4 ~ ~'),
  m('4 4 4 4 4 4 4 4 4 4 4 4 ~ ~ ~ ~'),
  silence
)
const accPre = slowcat(
  silence,
  silence,
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 5 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 8 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 8 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~'),
  silence
)

const pedC = m('0 ~ 0 0 ~ 0 ~ 0 0 ~ 0 ~ 0 0 ~ 0')
const accC = slowcat(
  m('~ ~ ~ ~ ~ ~ 5 ~ ~ ~ ~ ~ ~ ~ 8 ~'),
  m('~ ~ ~ ~ ~ ~ 5 ~ ~ ~ ~ 2 ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ 8 ~ ~ ~ ~ ~ ~ ~ 2 ~'),
  m('~ ~ ~ ~ ~ ~ 5 ~ ~ ~ ~ 8 ~ ~ 2 ~'),
  m('~ ~ ~ ~ ~ ~ 8 ~ ~ ~ ~ ~ ~ ~ 5 ~'),
  m('~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~ 5 ~'),
  m('~ ~ ~ ~ ~ ~ 5 ~ ~ ~ ~ 8 ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~ ~ ~')
)
const pedF = m('0 ~ 0 7 ~ 0 ~ 7 0 ~ 7 ~ 0 7 ~ 0')

const pedBr = slowcat(
  m('4 ~ ~ ~ ~ ~ ~ ~ 4 ~ ~ ~ ~ ~ ~ ~'),
  m('4 ~ ~ ~ ~ ~ ~ ~ 4 ~ ~ ~ 4 ~ ~ ~'),
  m('4 ~ ~ ~ ~ ~ ~ ~ 4 ~ ~ ~ ~ ~ ~ ~'),
  m('4 ~ ~ ~ ~ ~ ~ ~ 4 ~ ~ ~ ~ ~ 4 ~')
)
const accBr = slowcat(
  m('~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ ~ ~ 5 ~ ~ ~ ~ ~ ~ ~ 8 ~'),
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~')
)
const pedBu = slowcat(
  m('4 ~ ~ ~ 4 ~ ~ ~ 4 ~ ~ ~ 4 ~ ~ ~'),
  m('4 ~ 4 ~ 4 ~ 4 ~ 4 ~ 4 ~ 4 ~ 4 ~'),
  m('4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4'),
  m('4 4 4 4 4 4 4 4 4 4 4 4 ~ ~ ~ ~')
)

const leadPed = by(silence, silence, pedV, pedPre, pedC, pedV, pedPre, pedC, pedBr, pedBu, pedF, silence)
const leadAcc = by(silence, silence, accV, accPre, accC, accV, accPre, accC, accBr, silence, accC, silence)

// glass: arpeggio on chord tones, degrees shifted by chord root, base C#4
const gA = m('~ ~ 4 ~ ~ 7 ~ 4 ~ ~ 9 ~ 7 ~ 4 ~')
const gB = m('~ 4 ~ 7 ~ 9 ~ 11 ~ 9 ~ 7 ~ 4 ~ 2')
const glassP = slowcat(gA, gA, gB, gA)

// guitar-like riff, degrees shifted by chord root, base C#3
const rA = m('0 ~ 0 ~ 0 ~ 2 ~ 0 ~ 0 ~ 3 ~ 2 ~')
const rB = m('0 ~ 0 ~ 0 ~ 2 ~ 3 ~ 3 ~ 2 ~ 0 ~')
const riffP = slowcat(rA, rA, rA, rB)

// ===========================================================================
// DRUMS
// ===========================================================================
$: s('bd').bank('LinnDrum').struct(kickP)
  .gain(gv(drums.kick, 'kick', onDrums, 'drums.kick.vol'))
  .lpf(drums.kick.cut)
  .shape(drums.kick.punch)
  .orbit(1)

$: s('sd').bank('LinnDrum').struct(snareP)
  .gain(gv(drums.snare, 'snare', onDrums, 'drums.snare.vol'))
  .lpf(drums.snare.cut)
  .room(drums.snare.verb.mul(autoCurve('drums.snare.verb')))
  .size(2.4)
  .orbit(2)

$: s('cp').bank('RolandTR909').struct(clapP)
  .gain(gv(drums.clap, 'clap', onDrums, 'drums.clap.vol'))
  .lpf(drums.clap.cut)
  .room(drums.clap.verb)
  .size(2.4)
  .orbit(2)

$: s('hh').bank('LinnDrum').struct(hatP).velocity(hatVel)
  .gain(gv(drums.hat, 'hat', onDrums, 'drums.hat.vol'))
  .hpf(drums.hat.hp)
  .pan(0.4)
  .orbit(1)

$: s('oh').bank('LinnDrum').struct(openP)
  .gain(gv(drums.open, 'open', onDrums, 'drums.open.vol'))
  .hpf(drums.open.hp)
  .clip(drums.open.len)
  .pan(0.6)
  .orbit(1)

$: s('tb').bank('LinnDrum').struct(tambP).velocity(tambVel)
  .gain(gv(drums.tamb, 'tamb', onDrums, 'drums.tamb.vol'))
  .hpf(drums.tamb.hp)
  .pan(0.65)
  .orbit(1)

$: s(tomP).bank('LinnDrum')
  .gain(gv(drums.toms, 'toms', onDrums, 'drums.toms.vol'))
  .lpf(drums.toms.cut)
  .room(drums.toms.verb)
  .size(2.4)
  .orbit(2)

$: deg(metalP.add(cr), 4).s('sine')
  .fm(drums.metal.fm.mul(autoCurve('drums.metal.fm')))
  .fmh(2.76)
  .attack(0.001).decay(0.32).sustain(0)
  .hpf(700)
  .gain(gv(drums.metal, 'metal', onDrums, 'drums.metal.vol'))
  .room(drums.metal.verb)
  .size(3)
  .orbit(2)

$: s('cr').bank('LinnDrum').struct(crashP)
  .gain(gv(fx.crash, 'crash', onFx, 'fx.crash.vol', pure(0)))
  .room(fx.crash.verb)
  .size(3)
  .orbit(2)

// ===========================================================================
// LOW END
// ===========================================================================
const bassV = deg(bassP.add(crBass), 2)
$: stack(
    bassV.s('sawtooth'),
    bassV.add(note(0.1)).s('square').velocity(0.45)
  )
  .attack(0.004).decay(0.25).sustain(0.55).release(0.09).clip(0.92)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(low.bass.res)
  .lpenv(low.bass.env).lpa(0.001).lpd(0.22).lps(0)
  .gain(gv(low.bass, 'bass', onLow, 'low.bass.vol'))
  .orbit(1)

$: deg(subP.add(cr), 1).s('sine')
  .attack(0.01).sustain(1).release(0.12)
  .lpf(low.sub.cut)
  .gain(gv(low.sub, 'sub', onLow, 'low.sub.vol'))
  .orbit(1)

// ===========================================================================
// SYNTHS
// ===========================================================================
const seqV = deg(seqP.add(cr), 3)
$: stack(
    seqV.s('square'),
    seqV.add(note(12)).s('triangle').velocity(0.5)
  )
  .attack(0.002).decay(0.14).sustain(0)
  .lpf(syn.seq.cut.mul(autoCurve('syn.seq.cut')))
  .lpq(syn.seq.res)
  .gain(gv(syn.seq, 'seq', onSyn, 'syn.seq.vol'))
  .delay(syn.seq.dly).delaytime(0.402).delayfeedback(0.4)
  .pan(sine.range(0.35, 0.65).slow(8))
  .orbit(5)

const padV = deg(padN, 3)
$: stack(
    padV.s('sawtooth'),
    padV.add(note(0.12)).s('sawtooth'),
    padV.add(note(-0.1)).s('square').velocity(0.4)
  )
  .attack(syn.pad.att).decay(0.5).sustain(0.9).release(1.4).clip(1)
  .lpf(syn.pad.cut.mul(autoCurve('syn.pad.cut')).mul(sine.range(0.85, 1.15).slow(11)))
  .gain(gv(syn.pad, 'pad', onSyn, 'syn.pad.vol'))
  .room(syn.pad.verb).size(4.5)
  .orbit(3)

$: deg(choirN, 4).s('sawtooth')
  .vowel('<a o u o>')
  .attack(0.5).sustain(1).release(1.2).clip(1)
  .lpf(syn.choir.cut.mul(autoCurve('syn.choir.cut')))
  .gain(gv(syn.choir, 'choir', onSyn, 'syn.choir.vol'))
  .room(syn.choir.verb).size(4.5)
  .orbit(3)

// pedal is a bit softer, accents hit full velocity
const leadNotes = stack(
  deg(leadPed, 4).velocity(0.7),
  deg(leadAcc.add(crPad), 4)
)
$: stack(
    leadNotes.s('sawtooth'),
    leadNotes.add(note(0.14)).mul(velocity(0.5)).s('square')
  )
  .attack(0.002).decay(0.11).sustain(0.12).release(0.04).clip(0.8)
  .lpf(syn.lead.cut.mul(autoCurve('syn.lead.cut')))
  .lpq(syn.lead.res)
  .lpenv(syn.lead.env).lpa(0.001).lpd(0.09).lps(0)
  .gain(gv(syn.lead, 'lead', onSyn, 'syn.lead.vol'))
  .delay(syn.lead.dly).delaytime(0.268).delayfeedback(0.35)
  .room(0.06)
  .orbit(4)

$: deg(glassP.add(cr), 4).s('sine')
  .fm(syn.glass.fm.mul(autoCurve('syn.glass.fm')))
  .fmh(3)
  .attack(0.002).decay(0.45).sustain(0)
  .gain(gv(syn.glass, 'glass', onSyn, 'syn.glass.vol'))
  .delay(syn.glass.dly).delaytime(0.536).delayfeedback(0.45)
  .room(0.4).size(3)
  .pan(0.35)
  .orbit(6)

const riffV = deg(riffP.add(crPad), 3)
$: stack(
    riffV.s('sawtooth'),
    riffV.add(note(0.1)).s('sawtooth')
  )
  .attack(0.003).decay(0.16).sustain(0.35).release(0.08)
  .shape(syn.riff.drive)
  .lpf(syn.riff.cut.mul(autoCurve('syn.riff.cut')))
  .gain(gv(syn.riff, 'riff', onSyn, 'syn.riff.vol'))
  .pan(0.6)
  .orbit(4)

// ===========================================================================
// FX
// ===========================================================================
$: s('white*2')
  .attack(0.4).release(0.3)
  .hpf(180)
  .lpf(fx.riser.cut.mul(autoCurve('fx.riser.cut')))
  .lpq(6)
  .gain(gv(fx.riser, 'riser', onFx, 'fx.riser.vol', pure(0)))
  .pan(sine.range(0.3, 0.7).slow(4))
  .orbit(7)
