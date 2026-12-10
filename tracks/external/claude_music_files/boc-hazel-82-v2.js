// ============================================================
// HAZEL STATIC v2 - Boards of Canada / Warp style
// 82 BPM, F major / D minor, 112 bars (~5:28)
// Same palette as v1 (detuned saw pad, vowel choir, warbly lead,
// round bass, dusty synth boom-bap, vinyl, hiss, air), with the
// bells replaced by a second drifting lead in a lower register.
//
// FORM (bars):
//   DUST 4 | HAZE 8 | TAPE 8 | THEME 16 | DRIFT 8
//   LIFT 4 (transition) | THEME2 16 | PEAK 8 (climax at 2/3 of theme 2)
//   BRIDGE 8 (transition) | THEME3 8 | THEME3B 8 (tension peak ~bar 91)
//   RELEASE 8 (transition) | OUTRO 8
//
// VARIANTS (timeline keys hv / mv / gv, or the theme switch in LOOP):
//   hv harmony : 0 = Fmaj9 Dm9 Bbmaj7#11 Am7
//                1 = same, but bars 7-8 become Bbm(maj7) -> C9sus4
//                2 = quartal voicings, Dm quartal Fmaj9 Bb#11 Am quartal
//   mv melody  : 0 = original motif, 1 = ornamented motif,
//                2 = sparse long-note fragments, 3 = inversion of 2
//   gv groove  : 0 = original boom-bap, 1 = busier, 2 = half-time sparse
// ============================================================

setcps(82 / 60 / 4)

// ---------- global switches ----------
// @switches song=loop,song tape=clean,worn,ruined theme=a,b,c
const song = slider(1, 0, 1, 1)
const tape = slider(1, 0, 2, 1)
const theme = slider(0, 0, 2, 1)

// @mutes muteDrums,muteKeys,muteTex
const muteDrums = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)
const muteTex = slider(0, 0, 1, 1)

// @scenes {"song":{"song":1,"tape":1},"loopA":{"song":0,"theme":0},"loopB":{"song":0,"theme":1},"loopC":{"song":0,"theme":2},"hush":{"song":0,"tape":1,"drums.kick.vol":0,"drums.snare.vol":0,"drums.hat.vol":0,"drums.tom.vol":0,"low.bass.vol":0,"keys.lead.vol":0},"groove":{"song":0,"tape":1,"drums.kick.vol":0.8,"drums.snare.vol":0.45,"drums.hat.vol":0.17,"drums.tom.vol":0.45,"low.bass.vol":0.55,"keys.lead.vol":0.22,"keys.pad.wow":0.15,"keys.lead.wow":0.2,"tex.dust.vol":0.2},"ruined":{"tape":2,"keys.pad.wow":0.5,"keys.lead.wow":0.6,"tex.dust.vol":0.3}}

// ---------- mixer + tone tree ----------
const instruments = {
  tex: {
    name: 'Texture',
    dust: {
      name: 'Vinyl dust',
      mute: 'muteTex',
      vol: slider(0.2, 0, 0.8, 0.01),
      dens: slider(0.05, 0.005, 0.3, 0.005),
      cut: slider(4200, 800, 9000, 100),
    },
    hiss: {
      name: 'Tape hiss',
      mute: 'muteTex',
      vol: slider(0.05, 0, 0.3, 0.005),
      cut: slider(6500, 2000, 14000, 100),
    },
    air: {
      name: 'Air bed',
      mute: 'muteTex',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(520, 120, 3000, 10),
      room: slider(0.5, 0, 1, 0.01),
    },
    swell: {
      name: 'Tape swell',
      mute: 'muteTex',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(4000, 600, 10000, 100),
      room: slider(0.6, 0, 1, 0.01),
    },
  },
  keys: {
    name: 'Keys',
    pad: {
      name: 'Tape pad',
      mute: 'muteKeys',
      vol: slider(0.13, 0, 0.5, 0.005),
      cut: slider(1250, 300, 5000, 10),
      spread: slider(0.12, 0, 0.5, 0.005),
      wow: slider(0.15, 0, 1, 0.01),
      phase: slider(0.35, 0, 1, 0.01),
      room: slider(0.45, 0, 1, 0.01),
    },
    choir: {
      name: 'Vowel choir',
      mute: 'muteKeys',
      vol: slider(0.1, 0, 0.5, 0.005),
      cut: slider(2600, 600, 6000, 50),
      room: slider(0.7, 0, 1, 0.01),
    },
    lead: {
      name: 'Warble lead',
      mute: 'muteKeys',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(2400, 500, 8000, 50),
      snap: slider(0.05, 0.003, 0.5, 0.001),
      wow: slider(0.2, 0, 1, 0.01),
      echo: slider(0.35, 0, 1, 0.01),
    },
    lead2: {
      name: 'Drift lead',
      mute: 'muteKeys',
      vol: slider(0.17, 0, 0.8, 0.01),
      cut: slider(1900, 400, 6000, 50),
      spread: slider(0.17, 0, 0.6, 0.005),
      drift: slider(0.3, 0, 1, 0.01),
      oct: slider(-1, -2, 1, 1),
      echo: slider(0.4, 0, 1, 0.01),
    },
    arp: {
      name: 'Muted pluck',
      mute: 'muteKeys',
      vol: slider(0.1, 0, 0.5, 0.005),
      cut: slider(1500, 400, 5000, 50),
      decay: slider(0.28, 0.08, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Round bass',
      mute: 'muteKeys',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(380, 120, 1200, 10),
      drive: slider(0.15, 0, 0.6, 0.01),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.8, 0, 1.2, 0.01),
      cut: slider(220, 80, 1200, 10),
      decay: slider(0.32, 0.08, 0.8, 0.01),
      sweep: slider(14, 0, 36, 1),
    },
    snare: {
      name: 'Snare',
      mute: 'muteDrums',
      vol: slider(0.45, 0, 1, 0.01),
      cut: slider(5200, 1500, 12000, 100),
      decay: slider(0.16, 0.05, 0.5, 0.01),
      ghost: slider(0.3, 0, 1, 0.01),
    },
    hat: {
      name: 'Hats',
      mute: 'muteDrums',
      vol: slider(0.17, 0, 0.6, 0.005),
      cut: slider(9500, 3000, 16000, 100),
      decay: slider(0.035, 0.01, 0.15, 0.005),
    },
    tom: {
      name: 'Toms',
      mute: 'muteDrums',
      vol: slider(0.45, 0, 1, 0.01),
      tune: slider(0, -7, 7, 1),
      decay: slider(0.28, 0.08, 0.8, 0.01),
    },
    tick: {
      name: 'Ticks',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 0.8, 0.01),
      cut: slider(6000, 1500, 12000, 100),
      decay: slider(0.025, 0.008, 0.12, 0.002),
    },
  },
}
const { tex, keys, low, drums } = instruments

// ---------- timeline ----------
// hv / mv / gv are variant indexes, not levels (see header)
const TIMELINE = [
  { bars: 4,  name: 'DUST',    values: { dust: 1,   hiss: 1,   air: 0.5, pad: 0,    choir: 0.8, bass: 0,   lead: 0,   lead2: 0,   kick: 0,   snare: 0,   hat: 0,   tom: 0,   tick: 0,   arp: 0,   swell: 0, hv: 0, mv: 0, gv: 0 } },
  { bars: 8,  name: 'HAZE',    values: { dust: 1,   hiss: 1,   air: 1,   pad: 1,    choir: 1,   bass: 0,   lead: 0,   lead2: 0.7, kick: 0,   snare: 0,   hat: 0,   tom: 0,   tick: 0,   arp: 0,   swell: 0, hv: 0, mv: 0, gv: 0 } },
  { bars: 8,  name: 'TAPE',    values: { dust: 1,   hiss: 1,   air: 0.8, pad: 1,    choir: 0.9, bass: 1,   lead: 0,   lead2: 0.6, kick: 1,   snare: 1,   hat: 0.8, tom: 0,   tick: 0,   arp: 0,   swell: 0, hv: 0, mv: 0, gv: 0 } },
  { bars: 16, name: 'THEME',   values: { dust: 0.8, hiss: 0.8, air: 0.6, pad: 1,    choir: 0.8, bass: 1,   lead: 1,   lead2: 0.5, kick: 1,   snare: 1,   hat: 1,   tom: 1,   tick: 0,   arp: 0,   swell: 0, hv: 0, mv: 0, gv: 0 } },
  { bars: 8,  name: 'DRIFT',   values: { dust: 1.3, hiss: 1,   air: 1.4, pad: 1.1,  choir: 1.2, bass: 0.8, lead: 0,   lead2: 1,   kick: 0,   snare: 0,   hat: 0.5, tom: 0,   tick: 0,   arp: 0,   swell: 0, hv: 0, mv: 0, gv: 0 } },
  { bars: 4,  name: 'LIFT',    values: { dust: 1,   hiss: 1,   air: 1,   pad: 1.1,  choir: 1.1, bass: 0.9, lead: 0,   lead2: 1,   kick: 0,   snare: 0,   hat: 0.9, tom: 1,   tick: 0,   arp: 0,   swell: 1, hv: 0, mv: 0, gv: 1 } },
  { bars: 16, name: 'THEME2',  values: { dust: 0.7, hiss: 0.8, air: 0.5, pad: 1.05, choir: 1,   bass: 1,   lead: 1,   lead2: 0.9, kick: 1,   snare: 1,   hat: 1,   tom: 1,   tick: 0.4, arp: 0.5, swell: 0, hv: 1, mv: 1, gv: 1 } },
  { bars: 8,  name: 'PEAK',    values: { dust: 0.6, hiss: 0.7, air: 0.5, pad: 1.2,  choir: 1.1, bass: 1.1, lead: 1.1, lead2: 1.1, kick: 1,   snare: 1,   hat: 1,   tom: 1,   tick: 0.6, arp: 0.7, swell: 0, hv: 1, mv: 1, gv: 1 } },
  { bars: 8,  name: 'BRIDGE',  values: { dust: 1.1, hiss: 1,   air: 1.2, pad: 1,    choir: 1.1, bass: 0.6, lead: 0,   lead2: 0.8, kick: 0,   snare: 0,   hat: 0.4, tom: 0,   tick: 0.8, arp: 0.7, swell: 1, hv: 2, mv: 2, gv: 2 } },
  { bars: 8,  name: 'THEME3',  values: { dust: 0.9, hiss: 0.9, air: 0.8, pad: 0.85, choir: 0.9, bass: 0.8, lead: 0.9, lead2: 0.9, kick: 0.9, snare: 0.8, hat: 0.6, tom: 0.5, tick: 1,   arp: 1,   swell: 0, hv: 2, mv: 2, gv: 2 } },
  { bars: 8,  name: 'THEME3B', values: { dust: 0.9, hiss: 0.9, air: 0.8, pad: 0.85, choir: 0.9, bass: 0.8, lead: 0.9, lead2: 0.9, kick: 0.9, snare: 0.8, hat: 0.6, tom: 0.5, tick: 1,   arp: 1,   swell: 1, hv: 2, mv: 3, gv: 2 } },
  { bars: 8,  name: 'RELEASE', values: { dust: 1,   hiss: 1,   air: 1,   pad: 1,    choir: 1,   bass: 0.6, lead: 0.8, lead2: 0.8, kick: 0,   snare: 0,   hat: 0,   tom: 0,   tick: 0.4, arp: 0.6, swell: 0, hv: 0, mv: 0, gv: 0 } },
  { bars: 8,  name: 'OUTRO',   values: { dust: 1.2, hiss: 1.1, air: 1.2, pad: 0.7,  choir: 0.8, bass: 0,   lead: 0,   lead2: 0.5, kick: 0,   snare: 0,   hat: 0,   tom: 0,   tick: 0,   arp: 0,   swell: 0, hv: 0, mv: 0, gv: 0 } },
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

// ---------- automation (multipliers on the sliders, absolute bars) ----------
// section starts: DUST 0, HAZE 4, TAPE 12, THEME 20, DRIFT 36, LIFT 44,
//   THEME2 48, PEAK 64, BRIDGE 72, THEME3 80, THEME3B 88, RELEASE 96,
//   OUTRO 104, end 112
// climax of the track: bar ~68 (PEAK). Second, smaller tension peak: bar ~91.
const AUTOMATION = [
  { path: 'keys.pad.cut',    points: [[4, 0.35], [12, 0.9], [20, 1], [36, 1], [41, 0.4], [44, 1], [48, 1.05], [60, 1.2], [64, 1.5], [68, 2], [72, 1.2], [77, 0.7], [80, 0.75], [88, 0.95], [91, 1.3], [96, 0.8], [104, 0.6], [112, 0.25]] },
  { path: 'keys.pad.wow',    points: [[0, 1], [36, 1], [41, 3], [44, 1], [72, 1], [77, 2.4], [80, 1.5], [91, 1.8], [96, 1.2], [104, 1], [112, 2.4]] },
  { path: 'keys.pad.room',   points: [[0, 1], [36, 1], [41, 1.8], [44, 1], [72, 1], [77, 1.7], [80, 1.4], [96, 1.2], [104, 1], [112, 1.6]] },
  { path: 'keys.pad.vol',    points: [[0, 1], [64, 1], [68, 1.15], [72, 1], [96, 0.9], [104, 0.8], [112, 0]] },
  { path: 'keys.choir.cut',  points: [[0, 0.45], [12, 1], [36, 1.3], [44, 0.8], [60, 1.4], [68, 1.7], [72, 1], [80, 0.9], [91, 1.3], [96, 0.8], [112, 0.35]] },
  { path: 'keys.choir.vol',  points: [[0, 1], [104, 1], [112, 0]] },
  { path: 'keys.lead.cut',   points: [[20, 0.55], [36, 1.25], [44, 0.6], [52, 1.15], [60, 1.5], [68, 1.8], [72, 1], [80, 0.55], [91, 1], [96, 0.7], [104, 0.5]] },
  { path: 'keys.lead.vol',   points: [[0, 1], [96, 1], [104, 0]] },
  { path: 'keys.lead2.cut',  points: [[20, 0.6], [36, 1.2], [44, 0.7], [56, 1.2], [68, 1.6], [72, 0.9], [80, 0.7], [91, 1.1], [96, 0.6], [110, 0.4]] },
  { path: 'keys.lead2.drift', points: [[0, 1], [36, 1], [41, 2.5], [44, 1], [72, 1], [77, 2.2], [80, 1.3], [96, 1.3], [104, 1.8], [112, 2.4]] },
  { path: 'keys.lead2.vol',  points: [[0, 1], [100, 1], [110, 0]] },
  { path: 'keys.arp.vol',    points: [[0, 1], [72, 0.5], [80, 1], [91, 1.25], [96, 0.6], [100, 0]] },
  { path: 'keys.arp.cut',    points: [[72, 0.5], [80, 0.8], [91, 1.5], [96, 0.6]] },
  { path: 'low.bass.cut',    points: [[12, 0.55], [20, 1], [36, 0.8], [48, 1], [64, 1.4], [68, 1.8], [72, 0.8], [80, 0.7], [91, 1], [96, 0.6]] },
  { path: 'drums.hat.cut',   points: [[12, 0.55], [20, 1], [44, 0.7], [56, 1], [64, 1.3], [68, 1.45], [72, 0.8], [80, 0.7], [91, 1], [96, 0.6]] },
  { path: 'drums.tick.cut',  points: [[72, 0.7], [80, 0.8], [91, 1.4], [96, 0.8]] },
  { path: 'tex.dust.dens',   points: [[0, 1], [36, 2.2], [44, 1], [72, 1], [78, 1.9], [80, 1], [104, 1], [112, 2.6]] },
  { path: 'tex.air.cut',     points: [[0, 0.5], [12, 1], [36, 1.7], [44, 0.8], [72, 0.8], [78, 1.6], [80, 1], [104, 1], [112, 0.4]] },
  { path: 'tex.swell.vol',   points: [[0, 0], [43, 0], [48, 1.6], [49, 0], [71, 0], [79, 1.5], [80, 0], [88, 0], [91, 0.8], [92, 0]] },
  { path: 'tex.swell.cut',   points: [[0, 0.2], [44, 0.2], [48, 1.3], [49, 0.2], [72, 0.2], [79, 1.2], [80, 0.2], [88, 0.25], [91, 0.9], [92, 0.25]] },
]

const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  if (pts.length < 2) return pure(1)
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

// ---------- loop / song gates ----------
const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
// automation only plays in SONG mode, multiplier is 1 in LOOP
const au = (path) => autoCurve(path).mul(songGate).add(loopGate)

// variant selection: timeline index in SONG, theme switch in LOOP
const varOf = (key) => tlCurve(key).mul(songGate).add(theme.mul(loopGate))
const isV = (key, i) => varOf(key).fmap((v) => (Math.round(v) === i ? 1 : 0))
const pickV = (key, ...pats) => stack(...pats.map((p, i) => p.mask(isV(key, i))))

const onDrums = muteDrums.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)
const onTex = muteTex.fmap((v) => 1 - v)

// tape character: bit depth, wow depth, dust amount
const crushBits = tape.fmap((v) => [16, 11, 8][v])
const tapeWow = tape.fmap((v) => [0.6, 1, 2.2][v])
const tapeDust = tape.fmap((v) => [0.4, 1, 2.2][v])

// scale degree (F major, 0 = F4) to midi, for lanes that need fractional detune
const degToMidi = (d) => 65 + 12 * Math.floor(d / 7) + [0, 2, 4, 5, 7, 9, 11][((d % 7) + 7) % 7]

// ---------- material: harmony ----------
// one bar per event, 2 bars per chord (variant B splits the last pair)
const chordsA = "<[53,57,60,64,67]!2 [50,53,57,60,64]!2 [53,58,62,64,69]!2 [52,57,60,64,67]!2>"
const chordsB = "<[53,57,60,64,67]!2 [50,53,57,60,64]!2 [53,58,62,64,69]!2 [53,58,61,65,69] [55,58,60,62,65]>"
const chordsC = "<[50,55,60,65,70]!2 [53,57,60,64,67]!2 [53,58,62,64,69]!2 [52,57,62,67,72]!2>"
const choirA = "<[72,76,79]!2 [69,72,76]!2 [74,76,81]!2 [72,76,79]!2>"
const choirB = "<[72,76,79]!2 [69,72,76]!2 [74,76,81]!2 [73,77,81] [72,74,77]>"
const choirC = "<[69,74,79]!2 [72,76,81]!2 [72,77,81]!2 [67,72,77]!2>"
const rootsA = "<41 38 34 33>/2"
const rootsB = "<41!2 38!2 34!2 34 36>"
const rootsC = "<38 41 34 40>/2"

const chordsSel = pickV('hv', chordsA, chordsB, chordsC)
const choirSel = pickV('hv', choirA, choirB, choirC)
const rootsSel = pickV('hv', rootsA, rootsB, rootsC)

// ---------- material: melody (scale degrees of F major, 2 bars per chord) ----------
const motifA = "<[4 ~ ~ 2 ~ ~ 4 ~ 5 ~ ~ ~ 4 ~ 2 ~] [5 ~ ~ 4 ~ ~ 2 ~ 1 ~ ~ ~ 2 ~ ~ ~] [3 ~ ~ 4 ~ ~ 6 ~ 5 ~ ~ ~ 4 ~ 3 ~] [2 ~ ~ 4 ~ ~ 2 ~ 1 ~ ~ ~ 0 ~ ~ ~]>/2"
const motifB = "<[4 ~ ~ 2 ~ 4 ~ 5 ~ ~ 6 ~ 5 ~ 4 ~] [5 ~ ~ 4 ~ 2 ~ 4 ~ ~ 2 ~ 1 ~ 2 ~] [3 ~ ~ 5 ~ ~ 6 ~ 7 ~ ~ 6 ~ 5 ~ 3] [3 ~ ~ 2 ~ ~ 0 ~ 4 ~ 5 ~ 4 ~ 1 ~]>/2"
const motifC = "<[5 ~ ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ 4 ~ ~ ~] [4 ~ ~ ~ 6 ~ ~ ~ ~ ~ 5 ~ ~ ~ ~ ~] [3 ~ ~ ~ ~ ~ 6 ~ ~ ~ ~ ~ ~ ~ 4 ~] [2 ~ ~ ~ ~ 5 ~ ~ ~ ~ 4 ~ ~ ~ 1 ~]>/2"
// inversion of motifC around degree 4
const motifD = motifC.fmap((d) => 8 - d)
const motifSel = pickV('mv', motifA, motifB, motifC, motifD)

// ---------- material: bass rhythm ----------
const bassRhythmA = cat("x ~ ~ x ~ ~ x ~", "x ~ ~ x ~ ~ ~ x")
const bassRhythmB = cat("x ~ ~ x ~ x ~ x", "x ~ x ~ ~ x ~ ~")
const bassRhythmC = cat("x ~ ~ ~ ~ ~ x ~", "x ~ ~ ~ ~ ~ ~ ~")
const bassRhythmSel = pickV('gv', bassRhythmA, bassRhythmB, bassRhythmC)

// ---------- material: drums, 16th grid ----------
const kickA = "x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~"
const kickB = "x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ x"
const kickC = "x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~"
const kickPat = cat(kickA, kickA, kickB, kickC)
const kickBusy1 = "x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~"
const kickBusy2 = "x ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~"
const kickBusy3 = "x ~ ~ ~ ~ ~ x ~ ~ x ~ ~ x ~ ~ x"
const kickPatB = cat(kickBusy1, kickBusy2, kickBusy1, kickBusy3)
const kickSpar1 = "x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~"
const kickSpar2 = "x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~"
const kickSpar3 = "x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~"
const kickPatC = cat(kickSpar1, kickSpar2, kickSpar1, kickSpar3)
const kickSel = pickV('gv', kickPat, kickPatB, kickPatC)

const snareHit = "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~"
const snareFill = "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x x ~ ~ x"
const snarePatB = cat(snareHit, snareHit, snareHit, snareFill)
const snareLate = "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~"
const snareEarly = "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~"
const snarePatC = cat(snareLate, snareEarly)
const snareSel = pickV('gv', snareHit, snarePatB, snarePatC)

const ghostA = "~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~"
const ghostB = "~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~"
const ghostPat = cat(ghostA, ghostA, ghostA, ghostB)
const ghostBusy1 = "~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ x ~"
const ghostBusy2 = "~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ x"
const ghostPatB = cat(ghostBusy1, ghostBusy1, ghostBusy2, ghostB)
const ghostSpar = "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~"
const ghostPatC = cat("~", ghostSpar)
const ghostSel = pickV('gv', ghostPat, ghostPatB, ghostPatC)

const sw = (p) => p.swingBy(0.1, 8)
const hatA = "x ~ x x x ~ x ~ x ~ x x x ~ x ~"
const hatB = "x ~ x x x ~ x x x ~ x ~ x x x x"
const hatPat = sw(cat(hatA, hatA, hatA, hatB))
const hatBusy1 = "x x x x x ~ x x x x x ~ x x x x"
const hatBusy2 = "x ~ x x x x x ~ x ~ x x x x x ~"
const hatPatB = sw(cat(hatBusy1, hatBusy2, hatBusy1, hatB))
const hatSpar1 = "~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~"
const hatSpar2 = "~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ ~ x x"
const hatPatC = sw(cat(hatSpar1, hatSpar1, hatSpar1, hatSpar2))
const hatSel = pickV('gv', hatPat, hatPatB, hatPatC)

const openOne = "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~"
const openTwo = "~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~"
const openPat = cat("~", openOne)
const openPatB = cat(openOne, openTwo)
const openSel = pickV('gv', openPat, openPatB, silence)

const tomPat = cat("~", "~", "~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 52 50 47 ~")
const tomPatB = cat("~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 50 ~ 47", "~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 55 52 50 47")
const tomPatC = cat("~", "~", "~", "~", "~", "~", "~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 47 ~")
const tomSel = pickV('gv', tomPat, tomPatB, tomPatC)

const tickPat = cat("x(5,16)", "x(3,16,2)", "x(5,16,3)", "x(7,16,1)")

// ---------- texture ----------
$: s('crackle')
  .density(tex.dust.dens.mul(au('tex.dust.dens')).mul(tapeDust))
  .attack(0.05).decay(0.1).sustain(1).release(0.3)
  .hpf(300).lpf(tex.dust.cut)
  .pan(rand)
  .gain(tex.dust.vol.mul(onTex).mul(tlOr('dust')))
  .orbit(5)

$: s('pink')
  .attack(0.3).decay(0.1).sustain(1).release(0.4)
  .hpf(2500).lpf(tex.hiss.cut)
  .gain(tex.hiss.vol.mul(onTex).mul(tlOr('hiss')).mul(tapeDust))
  .orbit(5)

$: s("brown*2")
  .attack(0.6).decay(0.2).sustain(1).release(1.2)
  .lpf(tex.air.cut.mul(au('tex.air.cut')).mul(perlin.range(0.6, 1.4).slow(8)))
  .pan(rand)
  .room(tex.air.room).roomsize(6)
  .gain(tex.air.vol.mul(onTex).mul(tlOr('air')))
  .orbit(2)

// noise riser used by the transitions (silent in LOOP)
$: s("white*8")
  .attack(0.25).decay(0.1).sustain(1).release(0.5)
  .hpf(250).lpf(tex.swell.cut.mul(au('tex.swell.cut')))
  .pan(rand)
  .room(tex.swell.room).roomsize(6)
  .gain(tex.swell.vol.mul(onTex).mul(tlOr('swell', pure(0))).mul(au('tex.swell.vol')))
  .mask(tlOr('swell', pure(0)))
  .orbit(2)

// ---------- keys ----------
$: stack(
  note(chordsSel.add(keys.pad.spread.mul(-1))).s('sawtooth'),
  note(chordsSel.add(keys.pad.spread)).s('sawtooth'),
  note(chordsSel).s('triangle').velocity(0.7),
)
  .attack(0.9).decay(0.3).sustain(1).release(1.8)
  .lpf(keys.pad.cut.mul(au('keys.pad.cut'))).lpq(2)
  .vib(0.37).vibmod(keys.pad.wow.mul(au('keys.pad.wow')).mul(tapeWow))
  .phaser(0.18).phaserdepth(keys.pad.phase)
  .room(keys.pad.room.mul(au('keys.pad.room'))).roomsize(6)
  .gain(keys.pad.vol.mul(onKeys).mul(tlOr('pad')).mul(au('keys.pad.vol')))
  .orbit(2)

$: note(choirSel).s('sawtooth')
  .vowel("<a o u o>/2")
  .attack(1.2).decay(0.3).sustain(1).release(2.4)
  .hpf(300).lpf(keys.choir.cut.mul(au('keys.choir.cut')))
  .vib(0.5).vibmod(0.25)
  .room(keys.choir.room).roomsize(6)
  .gain(keys.choir.vol.mul(onKeys).mul(tlOr('choir')).mul(au('keys.choir.vol')))
  .orbit(2)

$: stack(
  n(motifSel).scale("F4:major").s('triangle'),
  n(motifSel).scale("F4:major").s('sawtooth').velocity(0.28),
)
  .attack(keys.lead.snap).decay(0.5).sustain(0.35).release(1.4)
  .lpf(keys.lead.cut.mul(au('keys.lead.cut'))).lpq(2)
  .vib(0.42).vibmod(keys.lead.wow.mul(tapeWow))
  .crush(crushBits)
  .delay(keys.lead.echo).delaytime(0.549).delayfeedback(0.52)
  .room(0.5).roomsize(5)
  .gain(keys.lead.vol.mul(onKeys).mul(tlOr('lead')).mul(au('keys.lead.vol')))
  .orbit(3)

// second lead: same motif in another register, two detuned voices whose
// pitch wanders slowly (perlin drift + wide tape vibrato), canon offset of a beat
const lead2Deg = motifSel.add(keys.lead2.oct.mul(7)).fmap(degToMidi).degradeBy(0.2)

$: stack(
  note(lead2Deg.add(keys.lead2.spread).add(perlin.range(-0.25, 0.25).slow(5))).s('sawtooth'),
  note(lead2Deg.add(keys.lead2.spread.mul(-1)).add(perlin.range(-0.25, 0.25).slow(7.3))).s('triangle'),
)
  .late(0.25)
  .attack(0.12).decay(0.5).sustain(0.5).release(1.8)
  .lpf(keys.lead2.cut.mul(au('keys.lead2.cut'))).lpq(2)
  .vib(0.28).vibmod(keys.lead2.drift.mul(au('keys.lead2.drift')).mul(tapeWow))
  .crush(crushBits)
  .delay(keys.lead2.echo).delaytime(0.549).delayfeedback(0.52)
  .room(0.6).roomsize(5)
  .gain(keys.lead2.vol.mul(onKeys).mul(tlOr('lead2')).mul(au('keys.lead2.vol')))
  .mask(tlOr('lead2'))
  .orbit(3)

// muted pluck arpeggio over the current chord, used by bridge / theme 3 (silent in LOOP)
$: note(chordsSel.add(12))
  .arp("<[0 2 4 3 1 3 2 4] [4 2 3 1 3 2 0 2]>")
  .s('triangle')
  .attack(0.003).decay(keys.arp.decay).sustain(0).release(0.15)
  .lpf(keys.arp.cut.mul(au('keys.arp.cut')))
  .velocity(rand.range(0.5, 1))
  .crush(crushBits)
  .delay(0.3).delaytime(0.549).delayfeedback(0.5)
  .room(0.4).roomsize(5)
  .gain(keys.arp.vol.mul(onKeys).mul(tlOr('arp', pure(0))).mul(au('keys.arp.vol')))
  .mask(tlOr('arp', pure(0)))
  .orbit(3)

// ---------- low ----------
$: stack(
  note(rootsSel).s('sine')
    .attack(0.04).decay(0.2).sustain(0.85).release(0.5).velocity(0.9),
  note(rootsSel.add(12)).struct(bassRhythmSel).s('triangle')
    .attack(0.01).decay(0.35).sustain(0).release(0.1).velocity(0.5),
)
  .lpf(low.bass.cut.mul(au('low.bass.cut')))
  .shape(low.bass.drive)
  .crush(crushBits)
  .gain(low.bass.vol.mul(onKeys).mul(tlOr('bass')))
  .orbit(4)

// ---------- drums ----------
$: note("31").struct(kickSel).s('sine')
  .penv(drums.kick.sweep).pattack(0.001).pdecay(0.05).psustain(0)
  .pcurve('linear').panchor(0)
  .attack(0.002).decay(drums.kick.decay).sustain(0).release(0.06).clip(2)
  .lpf(drums.kick.cut)
  .crush(crushBits)
  .room(0.1).roomsize(1.2)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr('kick')))
  .orbit(1)

$: stack(
  s('white').struct(snareSel)
    .attack(0.001).decay(drums.snare.decay).sustain(0).release(0.04)
    .hpf(900).lpf(drums.snare.cut),
  note("55").struct(snareSel).s('triangle')
    .attack(0.001).decay(0.1).sustain(0).release(0.04).velocity(0.7),
  s('white').struct(ghostSel)
    .attack(0.001).decay(0.07).sustain(0).release(0.03)
    .hpf(1200).lpf(4200).velocity(drums.snare.ghost),
)
  .late(0.006)
  .crush(crushBits)
  .room(0.2).roomsize(1.2)
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))
  .orbit(1)

$: stack(
  s('white').struct(hatSel)
    .attack(0.001).decay(drums.hat.decay).sustain(0).release(0.02),
  s('white').struct(openSel)
    .attack(0.001).decay(drums.hat.decay.mul(6)).sustain(0).release(0.05).velocity(0.8),
)
  .velocity(rand.range(0.45, 0.95))
  .hpf(5500).lpf(drums.hat.cut.mul(au('drums.hat.cut')))
  .late(0.002)
  .crush(crushBits)
  .room(0.1).roomsize(1.2)
  .gain(drums.hat.vol.mul(onDrums).mul(tlOr('hat')))
  .orbit(1)

$: note(tomSel.add(drums.tom.tune)).s('sine')
  .penv(6).pattack(0.001).pdecay(0.07).psustain(0)
  .pcurve('linear').panchor(0)
  .attack(0.003).decay(drums.tom.decay).sustain(0).release(0.08).clip(2)
  .lpf(900)
  .crush(crushBits)
  .room(0.15).roomsize(1.2)
  .gain(drums.tom.vol.mul(onDrums).mul(tlOr('tom')))
  .orbit(1)

// dry noise ticks, the abstract percussion of the bridge and theme 3 (silent in LOOP)
$: s('white').struct(tickPat)
  .attack(0.001).decay(drums.tick.decay).sustain(0).release(0.02)
  .bpf(drums.tick.cut.mul(au('drums.tick.cut'))).bpq(5)
  .velocity(rand.range(0.3, 1))
  .pan(rand)
  .crush(crushBits)
  .room(0.15).roomsize(1.2)
  .gain(drums.tick.vol.mul(onDrums).mul(tlOr('tick', pure(0))))
  .mask(tlOr('tick', pure(0)))
  .orbit(1)
