// BONOBO / NINJA TUNE — "Salt Road Cartography"
// 96 BPM · Eb dorian · 120 bars (~5:00) · written from scratch
// Fully synthesized (no sample packs): dusty swung boom-bap, FM Rhodes, phasing kalimba/harp,
// upright-style bass + sub, slow string pad, breathy flute, vinyl + wind, hand percussion.
// Harmony is stacked thirds on dorian degrees: Ebm9 · Ab9 · Gbmaj9 · Dbmaj9 · Bbm9.
// Timeline = section levels, AUTOMATION = filter / reverb / volume moves (native curves).

setcps(96 / 60 / 4)
const BEAT = 60 / 96

// ───────────────────────── mixer ─────────────────────────
const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(380, 120, 3000, 10),
      decay: slider(0.34, 0.1, 0.9, 0.01),
      thump: slider(14, 3, 30, 1),
    },
    snare: {
      name: 'Snare',
      mute: 'muteDrums',
      vol: slider(0.42, 0, 1, 0.01),
      cut: slider(5200, 900, 12000, 100),
      decay: slider(0.17, 0.05, 0.5, 0.01),
      body: slider(0.6, 0, 1, 0.01),
    },
    ghost: {
      name: 'Ghost',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(3000, 800, 8000, 50),
      decay: slider(0.06, 0.02, 0.2, 0.01),
    },
    hat: {
      name: 'Hats',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(7000, 3000, 12000, 100),
      decay: slider(0.035, 0.01, 0.2, 0.005),
    },
    shaker: {
      name: 'Shaker',
      mute: 'muteDrums',
      vol: slider(0.18, 0, 1, 0.01),
      cut: slider(6500, 2000, 11000, 100),
      decay: slider(0.06, 0.02, 0.2, 0.005),
    },
    frame: {
      name: 'Frame drum',
      mute: 'muteDrums',
      vol: slider(0.34, 0, 1, 0.01),
      cut: slider(650, 150, 2000, 10),
      decay: slider(0.3, 0.08, 0.8, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      mute: 'muteLow',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(130, 50, 400, 1),
      rel: slider(0.25, 0.05, 1, 0.01),
    },
    bass: {
      name: 'Bass',
      mute: 'muteLow',
      vol: slider(0.46, 0, 1, 0.01),
      cut: slider(520, 150, 2500, 10),
      decay: slider(0.26, 0.05, 1, 0.01),
      snap: slider(3, 0, 8, 0.1),
    },
  },
  keys: {
    name: 'Keys',
    rhodes: {
      name: 'Rhodes',
      mute: 'muteKeys',
      vol: slider(0.34, 0, 1, 0.01),
      cut: slider(3200, 500, 9000, 50),
      bell: slider(1.4, 0, 6, 0.1),
      decay: slider(1.1, 0.2, 3, 0.05),
      room: slider(0.45, 0, 1, 0.01),
    },
    pluck: {
      name: 'Kalimba',
      mute: 'muteKeys',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(4200, 800, 12000, 50),
      decay: slider(0.5, 0.1, 2, 0.01),
      room: slider(0.4, 0, 1, 0.01),
      echo: slider(0.28, 0, 0.8, 0.01),
    },
    pad: {
      name: 'Strings pad',
      mute: 'muteKeys',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(1400, 300, 6000, 50),
      attack: slider(1.2, 0.1, 4, 0.05),
      room: slider(0.5, 0, 1, 0.01),
      drift: slider(11, 0, 30, 1),
    },
  },
  lead: {
    name: 'Lead',
    flute: {
      name: 'Flute',
      mute: 'muteKeys',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(3800, 800, 9000, 50),
      vibe: slider(0.25, 0, 1, 0.01),
      breath: slider(0.3, 0, 1, 0.01),
      room: slider(0.45, 0, 1, 0.01),
      echo: slider(0.3, 0, 0.8, 0.01),
    },
  },
  fx: {
    name: 'Texture',
    vinyl: {
      name: 'Vinyl',
      vol: slider(0.12, 0, 1, 0.01),
      cut: slider(5200, 1500, 12000, 100),
    },
    air: {
      name: 'Wind',
      vol: slider(0.1, 0, 1, 0.01),
      cut: slider(1400, 300, 6000, 50),
    },
    riser: {
      name: 'Riser',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(900, 200, 4000, 10),
    },
  },
}
const { drums, low, keys, lead, fx } = instruments

// ───────────────────────── globals ─────────────────────────
// @switches song=loop,song feel=tight,swung,drunk
const song = slider(1, 0, 1, 1)
const feel = slider(1, 0, 2, 1)
// @mutes muteDrums,muteLow,muteKeys
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)
const space = slider(1, 0, 2, 0.01)

// @scenes {"dust":{"song":0,"feel":2,"drums.kick.vol":0,"drums.snare.vol":0,"drums.ghost.vol":0.1,"drums.hat.vol":0.1,"low.bass.vol":0,"lead.flute.vol":0,"keys.pad.vol":0.1},"groove":{"song":0,"feel":1,"drums.kick.vol":0.55,"drums.snare.vol":0.42,"low.bass.vol":0.46,"lead.flute.vol":0,"keys.pad.vol":0.1},"full":{"song":0,"feel":1,"drums.kick.vol":0.55,"drums.snare.vol":0.42,"low.bass.vol":0.46,"lead.flute.vol":0.3,"keys.pad.vol":0.2},"stiff":{"song":0,"feel":0,"drums.ghost.vol":0,"keys.pluck.echo":0.1}}

const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)
const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const swing = feel.fmap((v) => [0, 0.3, 0.46][v])

// ───────────────────────── timeline ─────────────────────────
// keys: kick snare ghost hat perc sub bass rhodes pluck pad flute air vinyl riser | harm: 0=A 1=B 2=A+B 3=B+A (picks progression)
const TIMELINE = [
  { at: 0,   len: 8,  name: 'INTRO',   values: { kick: 0, snare: 0, ghost: 0,   hat: 0,   perc: 0,   sub: 0, bass: 0,   rhodes: 1, pluck: 0.7, pad: 0,   flute: 0,   air: 1,   vinyl: 1, riser: 0, harm: 0 } },
  { at: 8,   len: 8,  name: 'BEAT IN', values: { kick: 1, snare: 1, ghost: 0.4, hat: 0.7, perc: 0.5, sub: 0, bass: 0.8, rhodes: 1, pluck: 0.7, pad: 0,   flute: 0,   air: 1,   vinyl: 1, riser: 0, harm: 0 } },
  { at: 16,  len: 16, name: 'GROOVE',  values: { kick: 1, snare: 1, ghost: 1,   hat: 1,   perc: 1,   sub: 1, bass: 1,   rhodes: 1, pluck: 1,   pad: 0.5, flute: 0,   air: 0.6, vinyl: 1, riser: 0, harm: 0 } },
  { at: 32,  len: 8,  name: 'LIFT',    values: { kick: 1, snare: 1, ghost: 1,   hat: 1,   perc: 1,   sub: 1, bass: 1,   rhodes: 1, pluck: 1,   pad: 1,   flute: 0.8, air: 0.5, vinyl: 1, riser: 0, harm: 0 } },
  { at: 40,  len: 16, name: 'MAIN',    values: { kick: 1, snare: 1, ghost: 1,   hat: 1,   perc: 1,   sub: 1, bass: 1,   rhodes: 1, pluck: 1,   pad: 1,   flute: 1,   air: 0.4, vinyl: 1, riser: 0, harm: 2 } },
  { at: 56,  len: 8,  name: 'BRIDGE',  values: { kick: 0, snare: 0, ghost: 0.5, hat: 0.5, perc: 1,   sub: 1, bass: 0.6, rhodes: 1, pluck: 0.8, pad: 1,   flute: 0.5, air: 1,   vinyl: 1, riser: 1, harm: 1 } },
  { at: 64,  len: 16, name: 'MAIN 2',  values: { kick: 1, snare: 1, ghost: 1,   hat: 1,   perc: 1,   sub: 1, bass: 1,   rhodes: 1, pluck: 1,   pad: 1,   flute: 1,   air: 0.5, vinyl: 1, riser: 0, harm: 3 } },
  { at: 80,  len: 8,  name: 'DOWN',    values: { kick: 0, snare: 0, ghost: 0.6, hat: 0.4, perc: 1,   sub: 0.8, bass: 0.5, rhodes: 0.8, pluck: 1, pad: 0.7, flute: 0,   air: 1,   vinyl: 1, riser: 1, harm: 1 } },
  { at: 88,  len: 16, name: 'FINAL',   values: { kick: 1, snare: 1, ghost: 1,   hat: 1,   perc: 1,   sub: 1, bass: 1,   rhodes: 1, pluck: 1,   pad: 1,   flute: 1,   air: 0.4, vinyl: 1, riser: 0, harm: 2 } },
  { at: 104, len: 8,  name: 'FADE',    values: { kick: 0.8, snare: 0.6, ghost: 0.6, hat: 0.6, perc: 0.6, sub: 0.6, bass: 0.6, rhodes: 1, pluck: 1, pad: 1, flute: 0.6, air: 0.8, vinyl: 1, riser: 0, harm: 0 } },
  { at: 112, len: 8,  name: 'OUTRO',   values: { kick: 0, snare: 0, ghost: 0,   hat: 0,   perc: 0,   sub: 0, bass: 0,   rhodes: 1, pluck: 0.6, pad: 0.8, flute: 0,   air: 1,   vinyl: 1, riser: 0, harm: 0 } },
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
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))

// ───────────────────────── automation ─────────────────────────
// points: [bar, multiplier] — multipliers on the slider value, native curves (play the same in plain Strudel)
const AUTOMATION = [
  { path: 'keys.rhodes.cut',  points: [[0, 0.45], [8, 1.2], [16, 1], [56, 1], [64, 1.5], [72, 1], [104, 1], [120, 0.4]] },
  { path: 'keys.rhodes.room', points: [[0, 1.6], [16, 1], [56, 1.5], [64, 1], [104, 1.2], [120, 1.8]] },
  { path: 'keys.pluck.cut',   points: [[0, 0.5], [16, 1], [80, 0.5], [88, 1.5], [104, 0.6]] },
  { path: 'keys.pad.cut',     points: [[32, 0.4], [40, 1], [56, 1], [64, 0.5], [80, 1.4], [88, 1]] },
  { path: 'keys.pad.vol',     points: [[16, 0.4], [32, 1], [80, 1], [88, 1], [112, 0.6]] },
  { path: 'low.bass.cut',     points: [[8, 0.6], [32, 1], [56, 0.6], [64, 1.2], [80, 0.6], [88, 1.3], [104, 0.5]] },
  { path: 'lead.flute.cut',   points: [[32, 0.6], [40, 1], [88, 1.4], [104, 0.6]] },
  { path: 'drums.hat.cut',    points: [[8, 0.7], [16, 1], [56, 0.8], [64, 1], [104, 0.7]] },
  { path: 'fx.air.cut',       points: [[0, 0.5], [8, 1], [32, 0.6], [56, 1.8], [64, 0.6], [80, 1.5], [104, 0.5]] },
  { path: 'fx.riser.cut',     points: [[56, 0.3], [64, 3], [80, 0.3], [88, 3]] },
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
const auto = (param, path) => param.mul(autoCurve(path))

// ───────────────────────── harmony ─────────────────────────
// chord roots as scale degrees, 2 bars per chord, 8-bar progressions
const progA = "<0 3 2 -1>/2"            // Ebm9  Ab9   Gbmaj9 Dbmaj9
const progB = "<0 -1 4 3>/2"            // Ebm9  Dbmaj9 Bbm9  Ab9
const progC = "<0 3 2 -1 0 -1 4 3>/2"   // A then B
const progD = "<0 -1 4 3 0 3 2 -1>/2"   // B then A
const harmSel = tlOr('harm', pure(0))
const hs = (k) => harmSel.fmap((v) => (v === k ? 1 : 0))
const roots = progA.mul(hs(0)).add(progB.mul(hs(1))).add(progC.mul(hs(2))).add(progD.mul(hs(3)))
const chordN = (v) => n(v.add(roots))   // v: degrees relative to the chord root

// ───────────────────────── rhythm material (16 steps per bar) ─────────────────────────
const kickBars = slowcat(
  "x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~",
  "x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x",
  "x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~",
  "x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~",
  "x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~",
  "x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~",
  "x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~",
  "x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ x ~ ~",
)
const snareBars = slowcat(
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ x ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ x x",
)
const ghostBars = slowcat(
  "~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~",
  "~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~ x",
  "~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~",
  "~ ~ x ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~",
)
const openBars = slowcat(
  "~", "~", "~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~",
  "~", "~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~", "~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~",
)
const frameBars = slowcat(
  "~ ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~",
  "~ ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ x ~ ~",
)
const bassBars = slowcat(
  "0 ~ ~ 0 ~ ~ 4 ~ ~ ~ 2 ~ 0 ~ ~ ~",
  "0 ~ ~ 0 ~ ~ ~ 4 ~ 5 ~ 4 ~ 2 ~ ~",
  "0 ~ ~ 0 ~ ~ 4 ~ ~ ~ 2 ~ 0 ~ ~ ~",
  "0 ~ ~ 0 ~ 2 ~ ~ 4 ~ ~ ~ 5 ~ 4 ~",
)
const rhodesBars = slowcat(
  "~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ x ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~",
)
// flute phrase, 8th grid, degrees relative to the chord root (8 bars)
const fluteBars = slowcat(
  "~ 8@2 7 6@3 ~",
  "4 6 8@2 ~ 7 6 ~",
  "~ 9@2 8 6@2 4@2",
  "~ [8 9] 10@3 9 ~ ~",
  "~ 8@2 7 6@3 ~",
  "4 6 8@2 [7 6] 4@2 ~",
  "~ 6 8 10@2 9 8 ~",
  "6@3 ~ 4@2 ~@2",
)

// ───────────────────────── drums ─────────────────────────
$: note('a1').struct(kickBars)
  .s('sine')
  .penv(drums.kick.thump).pdecay(0.045)
  .attack(0.001).decay(drums.kick.decay).sustain(0).release(0.04)
  .lpf(drums.kick.cut)
  .swingBy(swing, 8)
  .gain(drums.kick.vol.mul(tlOr('kick')).mul(onDrums))
  .orbit(1)

$: stack(
  s('white').struct(snareBars).hpf(1100).velocity(0.9).decay(drums.snare.decay),
  note('g3').struct(snareBars).s('triangle').penv(9).pdecay(0.035).velocity(drums.snare.body).decay(0.11),
)
  .sustain(0).attack(0.001).release(0.03)
  .lpf(drums.snare.cut)
  .crush(10)
  .swingBy(swing, 8)
  .room(space.mul(0.2)).size(1.5)
  .gain(drums.snare.vol.mul(tlOr('snare')).mul(onDrums))
  .orbit(1)

$: s('white').struct(ghostBars).velocity(rand.range(0.5, 1))
  .bpf(drums.ghost.cut).bpq(1.5)
  .sustain(0).attack(0.001).decay(drums.ghost.decay).release(0.02)
  .crush(10)
  .swingBy(swing, 8)
  .room(space.mul(0.15)).size(1.5)
  .gain(drums.ghost.vol.mul(tlOr('ghost')).mul(onDrums))
  .orbit(1)

$: stack(
  s('white').struct("x*16").velocity("[1 .35 .7 .3]*4").degradeBy(0.12).decay(drums.hat.decay),
  s('white').struct(openBars).velocity(0.8).decay(0.22),
)
  .sustain(0).attack(0.002).release(0.02)
  .hpf(auto(drums.hat.cut, 'drums.hat.cut'))
  .swingBy(swing, 8)
  .pan(0.4)
  .gain(drums.hat.vol.mul(tlOr('hat')).mul(onDrums))
  .orbit(1)

$: s('pink').struct("x*16").velocity("[.35 1 .5 .8]*4")
  .sustain(0).attack(0.003).decay(drums.shaker.decay).release(0.02)
  .bpf(drums.shaker.cut).bpq(1.2)
  .swingBy(swing, 8)
  .pan(0.65)
  .gain(drums.shaker.vol.mul(tlOr('perc')).mul(onDrums))
  .orbit(1)

$: note("<a2 a2 d3 a2>").struct(frameBars)
  .s('sine').penv(7).pdecay(0.09)
  .attack(0.002).decay(drums.frame.decay).sustain(0).release(0.05)
  .lpf(drums.frame.cut)
  .swingBy(swing, 8)
  .room(space.mul(0.25)).size(1.5)
  .gain(drums.frame.vol.mul(tlOr('perc')).mul(onDrums))
  .orbit(1)

// ───────────────────────── low end ─────────────────────────
$: chordN(bassBars)
  .scale('Eb2:dorian')
  .s('triangle')
  .attack(0.004).decay(low.bass.decay).sustain(0.18).release(0.12).clip(1.8)
  .lpf(auto(low.bass.cut, 'low.bass.cut'))
  .lpenv(low.bass.snap).lpa(0.002).lpd(0.14).lps(0)
  .swingBy(swing, 8)
  .gain(low.bass.vol.mul(tlOr('bass')).mul(onLow))
  .orbit(1)

$: n("~ 0@6 ~".add(roots))
  .scale('Eb1:dorian')
  .s('sine')
  .attack(0.03).decay(0.1).sustain(0.9).release(low.sub.rel)
  .lpf(low.sub.cut)
  .gain(low.sub.vol.mul(tlOr('sub')).mul(onLow))
  .orbit(1)

// ───────────────────────── harmony voices ─────────────────────────
$: chordN("[2,4,6,8]").struct(rhodesBars)
  .scale('Eb3:dorian')
  .s('sine').fm(keys.rhodes.bell).fmh(1)
  .attack(0.004).decay(keys.rhodes.decay).sustain(0.12).release(0.6).clip(2)
  .velocity(rand.range(0.65, 1))
  .lpf(auto(keys.rhodes.cut, 'keys.rhodes.cut'))
  .pan(sine.range(0.4, 0.6).slow(5))
  .room(auto(keys.rhodes.room, 'keys.rhodes.room').mul(space)).size(5)
  .gain(keys.rhodes.vol.mul(tlOr('rhodes')).mul(onKeys))
  .orbit(2)

$: n("{-2 0 2 ~ 4 7 ~}%8".add(roots))
  .scale('Eb4:dorian')
  .s('triangle')
  .attack(0.002).decay(keys.pluck.decay).sustain(0).release(0.15)
  .lpf(auto(keys.pluck.cut, 'keys.pluck.cut'))
  .lpenv(2).lpa(0.001).lpd(0.18).lps(0)
  .velocity(rand.range(0.55, 1))
  .pan(sine.range(0.3, 0.7).slow(3))
  .delay(keys.pluck.echo).delaytime(BEAT * 0.75).delayfeedback(0.42)
  .room(keys.pluck.room.mul(space)).size(4)
  .gain(keys.pluck.vol.mul(tlOr('pluck')).mul(onKeys))
  .orbit(3)

$: stack(
  chordN("[0,2,4,6,8]/2").scale('Eb3:dorian').s('sawtooth').detune(keys.pad.drift),
  chordN("[0,2,4,6,8]/2").scale('Eb3:dorian').s('sawtooth').detune(keys.pad.drift.mul(-1)),
)
  .attack(keys.pad.attack).decay(0.5).sustain(1).release(2.2)
  .lpf(auto(keys.pad.cut, 'keys.pad.cut'))
  .room(keys.pad.room.mul(space)).size(5)
  .gain(auto(keys.pad.vol, 'keys.pad.vol').mul(tlOr('pad', pure(0.8))).mul(onKeys))
  .orbit(2)

// ───────────────────────── lead ─────────────────────────
const flutePhrase = chordN(fluteBars.sub(2)).scale('Eb4:dorian')

$: flutePhrase
  .s('sine').fm(0.25).fmh(2)
  .vib(5.2).vibmod(lead.flute.vibe)
  .attack(0.05).decay(0.15).sustain(0.8).release(0.25)
  .lpf(auto(lead.flute.cut, 'lead.flute.cut'))
  .delay(lead.flute.echo).delaytime(BEAT * 0.75).delayfeedback(0.42)
  .room(lead.flute.room.mul(space)).size(4)
  .gain(lead.flute.vol.mul(tlOr('flute')).mul(onKeys))
  .orbit(3)

$: flutePhrase
  .s('pink')
  .bpf(2400).bpq(2)
  .attack(0.02).decay(0.08).sustain(0).release(0.05)
  .room(0.3).size(4)
  .gain(lead.flute.vol.mul(lead.flute.breath).mul(tlOr('flute')).mul(onKeys).mul(0.5))
  .orbit(3)

// ───────────────────────── textures ─────────────────────────
$: s('crackle').slow(2)
  .density(0.05)
  .attack(0.4).sustain(1).release(0.4).clip(1.1)
  .lpf(fx.vinyl.cut)
  .gain(fx.vinyl.vol.mul(tlOr('vinyl')))
  .orbit(4)

$: s('pink').slow(4)
  .attack(1.6).sustain(1).release(1.8).clip(1.1)
  .bpf(auto(fx.air.cut, 'fx.air.cut').mul(sine.range(0.7, 1.3).slow(9))).bpq(2)
  .pan(sine.range(0.2, 0.8).slow(13))
  .gain(fx.air.vol.mul(tlOr('air')))
  .orbit(4)

$: s('white').slow(8)
  .attack(2).sustain(1).release(0.3).clip(1)
  .hpf(auto(fx.riser.cut, 'fx.riser.cut'))
  .gain(fx.riser.vol.mul(tlOr('riser', pure(0))).mul(saw.slow(8).mul(saw.slow(8))))
  .orbit(4)
