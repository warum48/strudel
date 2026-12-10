// ============================================================
// HAZEL STATIC - Boards of Canada / Warp style
// 82 BPM, F major / D minor, 84 bars (~4:06)
// Fully synthesized, no sample packs:
//   detuned saw ensemble pad, vowel "choir", FM glass bells,
//   warbly triangle lead, round sine/triangle bass,
//   dusty synth boom-bap (sine kick, noise snare/hats),
//   vinyl crackle, tape hiss, brown-noise air bed.
// Harmony: Fmaj9 | Dm9 | Bbmaj7#11 | Am7, two bars per chord.
// Tape switch: clean / worn / ruined (wow depth, dust, bit depth).
// ============================================================

setcps(82 / 60 / 4)

// ---------- global switches ----------
// @switches song=loop,song tape=clean,worn,ruined
const song = slider(1, 0, 1, 1)
const tape = slider(1, 0, 2, 1)

// @mutes muteDrums,muteKeys,muteTex
const muteDrums = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)
const muteTex = slider(0, 0, 1, 1)

// @scenes {"song":{"song":1,"tape":1},"hush":{"song":0,"tape":1,"drums.kick.vol":0,"drums.snare.vol":0,"drums.hat.vol":0,"drums.tom.vol":0,"low.bass.vol":0,"keys.lead.vol":0},"groove":{"song":0,"tape":1,"drums.kick.vol":0.8,"drums.snare.vol":0.45,"drums.hat.vol":0.17,"drums.tom.vol":0.45,"low.bass.vol":0.55,"keys.lead.vol":0.22,"keys.pad.wow":0.15,"keys.lead.wow":0.2,"tex.dust.vol":0.2},"ruined":{"tape":2,"keys.pad.wow":0.5,"keys.lead.wow":0.6,"tex.dust.vol":0.3}}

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
    bell: {
      name: 'Glass bell',
      mute: 'muteKeys',
      vol: slider(0.11, 0, 0.5, 0.005),
      fm: slider(1.4, 0, 6, 0.05),
      decay: slider(0.55, 0.1, 2, 0.01),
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
  },
}
const { tex, keys, low, drums } = instruments

// ---------- timeline ----------
const TIMELINE = [
  { bars: 4,  name: 'DUST',   values: { dust: 1,   hiss: 1,   air: 0.5, pad: 0,   choir: 0.8, bass: 0,   lead: 0,   bell: 0,   kick: 0, snare: 0, hat: 0,   tom: 0 } },
  { bars: 8,  name: 'HAZE',   values: { dust: 1,   hiss: 1,   air: 1,   pad: 1,   choir: 1,   bass: 0,   lead: 0,   bell: 0.7, kick: 0, snare: 0, hat: 0,   tom: 0 } },
  { bars: 8,  name: 'TAPE',   values: { dust: 1,   hiss: 1,   air: 0.8, pad: 1,   choir: 0.9, bass: 1,   lead: 0,   bell: 0.6, kick: 1, snare: 1, hat: 0.8, tom: 0 } },
  { bars: 16, name: 'THEME',  values: { dust: 0.8, hiss: 0.8, air: 0.6, pad: 1,   choir: 0.8, bass: 1,   lead: 1,   bell: 0.5, kick: 1, snare: 1, hat: 1,   tom: 1 } },
  { bars: 8,  name: 'DRIFT',  values: { dust: 1.3, hiss: 1,   air: 1.4, pad: 1.1, choir: 1.2, bass: 0.8, lead: 0,   bell: 1,   kick: 0, snare: 0, hat: 0.5, tom: 0 } },
  { bars: 16, name: 'THEME2', values: { dust: 0.7, hiss: 0.8, air: 0.5, pad: 1,   choir: 1,   bass: 1,   lead: 1,   bell: 0.8, kick: 1, snare: 1, hat: 1,   tom: 1 } },
  { bars: 8,  name: 'PEAK',   values: { dust: 0.6, hiss: 0.7, air: 0.5, pad: 1.2, choir: 1.1, bass: 1.1, lead: 1.1, bell: 1,   kick: 1, snare: 1, hat: 1,   tom: 1 } },
  { bars: 8,  name: 'DECAY',  values: { dust: 1,   hiss: 1,   air: 0.8, pad: 1,   choir: 1,   bass: 0.7, lead: 1,   bell: 1,   kick: 0, snare: 0, hat: 0.5, tom: 0 } },
  { bars: 8,  name: 'OUTRO',  values: { dust: 1.2, hiss: 1.1, air: 1.2, pad: 0.7, choir: 0.8, bass: 0,   lead: 0,   bell: 0.5, kick: 0, snare: 0, hat: 0,   tom: 0 } },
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
// section starts: DUST 0, HAZE 4, TAPE 12, THEME 20, DRIFT 36,
//                 THEME2 44, PEAK 60, DECAY 68, OUTRO 76, end 84
const AUTOMATION = [
  { path: 'keys.pad.cut',   points: [[4, 0.35], [12, 0.9], [20, 1], [36, 1], [41, 0.4], [44, 1], [60, 1.1], [65, 1.9], [68, 1.1], [76, 0.7], [84, 0.25]] },
  { path: 'keys.pad.wow',   points: [[0, 1], [36, 1], [41, 3], [44, 1], [76, 1], [84, 2.4]] },
  { path: 'keys.pad.room',  points: [[0, 1], [36, 1], [41, 1.8], [44, 1], [76, 1], [84, 1.6]] },
  { path: 'keys.pad.vol',   points: [[0, 1], [76, 1], [84, 0]] },
  { path: 'keys.choir.cut', points: [[0, 0.45], [12, 1], [36, 1.3], [44, 0.8], [60, 1.4], [84, 0.35]] },
  { path: 'keys.choir.vol', points: [[0, 1], [76, 1], [84, 0]] },
  { path: 'keys.lead.cut',  points: [[20, 0.55], [36, 1.25], [44, 0.6], [52, 1.15], [60, 1.5], [68, 1], [76, 0.5]] },
  { path: 'keys.lead.vol',  points: [[0, 1], [68, 1], [76, 0]] },
  { path: 'keys.bell.vol',  points: [[0, 1], [68, 1], [82, 0]] },
  { path: 'low.bass.cut',   points: [[12, 0.55], [20, 1], [36, 0.8], [60, 1.6], [68, 0.7]] },
  { path: 'drums.hat.cut',  points: [[12, 0.55], [20, 1], [44, 0.7], [60, 1.25], [68, 0.7]] },
  { path: 'tex.dust.dens',  points: [[0, 1], [36, 2.2], [44, 1], [76, 1], [84, 2.6]] },
  { path: 'tex.air.cut',    points: [[0, 0.5], [12, 1], [36, 1.7], [44, 0.8], [76, 1], [84, 0.4]] },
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

const onDrums = muteDrums.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)
const onTex = muteTex.fmap((v) => 1 - v)

// tape character: bit depth, wow depth, dust amount
const crushBits = tape.fmap((v) => [16, 11, 8][v])
const tapeWow = tape.fmap((v) => [0.6, 1, 2.2][v])
const tapeDust = tape.fmap((v) => [0.4, 1, 2.2][v])

// ---------- material ----------
// harmony, one bar per event (2 bars per chord)
const chords = "<[53,57,60,64,67]!2 [50,53,57,60,64]!2 [53,58,62,64,69]!2 [52,57,60,64,67]!2>"
const choirChords = "<[72,76,79]!2 [69,72,76]!2 [74,76,81]!2 [72,76,79]!2>"
// roots, one chord = 2 bars
const roots = "<41 38 34 33>/2"
const bassRhythm = cat("x ~ ~ x ~ ~ x ~", "x ~ ~ x ~ ~ ~ x")

// motif: scale degrees of F major, 2 bars per chord, 8th-note grid
const motif = "<[4 ~ ~ 2 ~ ~ 4 ~ 5 ~ ~ ~ 4 ~ 2 ~] [5 ~ ~ 4 ~ ~ 2 ~ 1 ~ ~ ~ 2 ~ ~ ~] [3 ~ ~ 4 ~ ~ 6 ~ 5 ~ ~ ~ 4 ~ 3 ~] [2 ~ ~ 4 ~ ~ 2 ~ 1 ~ ~ ~ 0 ~ ~ ~]>/2"

// drums, 16th grid, laid-back boom-bap with a broken 4th bar
const kickA = "x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~"
const kickB = "x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ x"
const kickC = "x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~"
const kickPat = cat(kickA, kickA, kickB, kickC)
const snareHit = "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~"
const ghostA = "~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~"
const ghostB = "~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~"
const ghostPat = cat(ghostA, ghostA, ghostA, ghostB)
const hatA = "x ~ x x x ~ x ~ x ~ x x x ~ x ~"
const hatB = "x ~ x x x ~ x x x ~ x ~ x x x x"
const hatPat = cat(hatA, hatA, hatA, hatB).swingBy(0.1, 8)
const openPat = cat("~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~")
const tomPat = cat("~", "~", "~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 52 50 47 ~")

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

// ---------- keys ----------
$: stack(
  note(chords.add(keys.pad.spread.mul(-1))).s('sawtooth'),
  note(chords.add(keys.pad.spread)).s('sawtooth'),
  note(chords).s('triangle').velocity(0.7),
)
  .attack(0.9).decay(0.3).sustain(1).release(1.8)
  .lpf(keys.pad.cut.mul(au('keys.pad.cut'))).lpq(2)
  .vib(0.37).vibmod(keys.pad.wow.mul(au('keys.pad.wow')).mul(tapeWow))
  .phaser(0.18).phaserdepth(keys.pad.phase)
  .room(keys.pad.room.mul(au('keys.pad.room'))).roomsize(6)
  .gain(keys.pad.vol.mul(onKeys).mul(tlOr('pad')).mul(au('keys.pad.vol')))
  .orbit(2)

$: note(choirChords).s('sawtooth')
  .vowel("<a o u o>/2")
  .attack(1.2).decay(0.3).sustain(1).release(2.4)
  .hpf(300).lpf(keys.choir.cut.mul(au('keys.choir.cut')))
  .vib(0.5).vibmod(0.25)
  .room(keys.choir.room).roomsize(6)
  .gain(keys.choir.vol.mul(onKeys).mul(tlOr('choir')).mul(au('keys.choir.vol')))
  .orbit(2)

$: stack(
  n(motif).scale("F4:major").s('triangle'),
  n(motif).scale("F4:major").s('sawtooth').velocity(0.28),
)
  .attack(keys.lead.snap).decay(0.5).sustain(0.35).release(1.4)
  .lpf(keys.lead.cut.mul(au('keys.lead.cut'))).lpq(2)
  .vib(0.42).vibmod(keys.lead.wow.mul(tapeWow))
  .crush(crushBits)
  .delay(keys.lead.echo).delaytime(0.549).delayfeedback(0.52)
  .room(0.5).roomsize(5)
  .gain(keys.lead.vol.mul(onKeys).mul(tlOr('lead')).mul(au('keys.lead.vol')))
  .orbit(3)

$: n(motif.add(7).degradeBy(0.35)).scale("F4:major").late(0.25)
  .s('sine')
  .fm(keys.bell.fm).fmh(3.5)
  .attack(0.003).decay(keys.bell.decay).sustain(0).release(0.3)
  .hpf(500)
  .crush(crushBits)
  .delay(0.45).delaytime(0.549).delayfeedback(0.52)
  .room(0.5).roomsize(5)
  .gain(keys.bell.vol.mul(onKeys).mul(tlOr('bell')).mul(au('keys.bell.vol')))
  .orbit(3)

// ---------- low ----------
$: stack(
  note(roots).s('sine')
    .attack(0.04).decay(0.2).sustain(0.85).release(0.5).velocity(0.9),
  note(roots.add(12)).struct(bassRhythm).s('triangle')
    .attack(0.01).decay(0.35).sustain(0).release(0.1).velocity(0.5),
)
  .lpf(low.bass.cut.mul(au('low.bass.cut')))
  .shape(low.bass.drive)
  .crush(crushBits)
  .gain(low.bass.vol.mul(onKeys).mul(tlOr('bass')))
  .orbit(4)

// ---------- drums ----------
$: note("31").struct(kickPat).s('sine')
  .penv(drums.kick.sweep).pattack(0.001).pdecay(0.05).psustain(0)
  .pcurve('linear').panchor(0)
  .attack(0.002).decay(drums.kick.decay).sustain(0).release(0.06).clip(2)
  .lpf(drums.kick.cut)
  .crush(crushBits)
  .room(0.1).roomsize(1.2)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr('kick')))
  .orbit(1)

$: stack(
  s('white').struct(snareHit)
    .attack(0.001).decay(drums.snare.decay).sustain(0).release(0.04)
    .hpf(900).lpf(drums.snare.cut),
  note("55").struct(snareHit).s('triangle')
    .attack(0.001).decay(0.1).sustain(0).release(0.04).velocity(0.7),
  s('white').struct(ghostPat)
    .attack(0.001).decay(0.07).sustain(0).release(0.03)
    .hpf(1200).lpf(4200).velocity(drums.snare.ghost),
)
  .late(0.006)
  .crush(crushBits)
  .room(0.2).roomsize(1.2)
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))
  .orbit(1)

$: stack(
  s('white').struct(hatPat)
    .attack(0.001).decay(drums.hat.decay).sustain(0).release(0.02),
  s('white').struct(openPat)
    .attack(0.001).decay(drums.hat.decay.mul(6)).sustain(0).release(0.05).velocity(0.8),
)
  .velocity(rand.range(0.45, 0.95))
  .hpf(5500).lpf(drums.hat.cut.mul(au('drums.hat.cut')))
  .late(0.002)
  .crush(crushBits)
  .room(0.1).roomsize(1.2)
  .gain(drums.hat.vol.mul(onDrums).mul(tlOr('hat')))
  .orbit(1)

$: note(tomPat.add(drums.tom.tune)).s('sine')
  .penv(6).pattack(0.001).pdecay(0.07).psustain(0)
  .pcurve('linear').panchor(0)
  .attack(0.003).decay(drums.tom.decay).sustain(0).release(0.08).clip(2)
  .lpf(900)
  .crush(crushBits)
  .room(0.15).roomsize(1.2)
  .gain(drums.tom.vol.mul(onDrums).mul(tlOr('tom')))
  .orbit(1)
