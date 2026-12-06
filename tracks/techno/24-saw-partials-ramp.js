// SAW PARTIALS · HARD TECHNO RAMP · 120 BPM · 208 bars (6:56)
// Light house intro → current hard kit → hardcore kick + rolling hard bass.
// The clap stays muted (vol 0) by default. A/B defaults come from
// dumps/02-saw-partials_doubled.js; house/hard defaults from the synthesis loop.

setcpm(120 / 4) // 120 BPM; one cycle = one bar (fixed, not a slider)

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {},
}
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 207, 1)

const instruments = {
  synth: {
    name: 'Synth',
    sawA: {
      name: 'Saw A',
      // output level; two voices at 0.32 ≈ the old single 0.4
      vol: slider(0.34, 0, 1, 0.01),
      // classic low-pass cutoff; automation is relative (multiplier)
      cut: slider(2400, 50, 12000, 50),
      // events per bar: 16 = sixteenth-note grid
      seg: slider(16, 1, 32, 1),
      // irand(degrees): random scale degree 0..degrees-1 for every event
      degrees: slider(12, 1, 24, 1),
      // semitone shift of the whole F-minor scale; 0 keeps the root at F1
      transpose: slider(7, -24, 24, 1),
      // pitch envelope amount in semitones; positive = starts high and falls
      penv: slider(-48, -48, 48, 1),
      // 0 = [note, note+penv], 1 = [note-penv, note]; direction of the slide
      panchor: slider(0, 0, 1, 0.25),
      // pitch envelope decay time in seconds; short = click, long = slow dive
      pdec: slider(0.001, 0.001, 1, 0.001),
      // delay wet level; 0 = dry
      delay: slider(0.25, 0, 1, 0.01),
      // reverb wet level; 0 = dry, 1 = washed out
      room: slider(0.25, 0, 1, 0.01),
      // compressor threshold in dB
      compThreshold: slider(-20, -60, 0, 1),
      // compressor ratio
      compRatio: slider(10, 1, 20, 0.5),
      // compressor knee in dB
      compKnee: slider(10, 0, 40, 1),
      // compressor attack in seconds
      compAttack: slider(0.005, 0, 0.1, 0.001),
      // compressor release in seconds
      compRelease: slider(0.05, 0, 1, 0.01),
      // vibrato rate in Hz
      vib: slider(0.5, 0, 20, 0.1),
      // vibrato depth in semitones
      vibmod: slider(0.5, 0, 2, 0.01),
      // random partial magnitudes (harmonics 1..N); min 2, values below mute
      partials: slider(2, 2, 256, 2),
      // random partial phases (0..1); min 2
      phases: slider(126, 2, 256, 2),
      // stereo position: 0 = left, 0.5 = centre, 1 = right; A 0.2 / B 0.8
      pan: slider(0.5, 0, 1, 0.01),
      // random seed: A 0 / B 1; different seeds pick different irand notes
      seed: slider(0, 0, 100, 1),
    },
    sawB: {
      name: 'Saw B',
      // output level; two voices at 0.32 ≈ the old single 0.4
      vol: slider(0.34, 0, 1, 0.01),
      // classic low-pass cutoff; automation is relative (multiplier)
      cut: slider(2400, 50, 12000, 50),
      // events per bar: 16 = sixteenth-note grid
      seg: slider(16, 1, 32, 1),
      // irand(degrees): random scale degree 0..degrees-1 for every event
      degrees: slider(12, 1, 24, 1),
      // semitone shift of the whole F-minor scale; 0 keeps the root at F1
      transpose: slider(0, -24, 24, 1),
      // pitch envelope amount in semitones; positive = starts high and falls
      penv: slider(0, -48, 48, 1),
      // 0 = [note, note+penv], 1 = [note-penv, note]; direction of the slide
      panchor: slider(0, 0, 1, 0.25),
      // pitch envelope decay time in seconds; short = click, long = slow dive
      pdec: slider(0.05, 0.001, 1, 0.001),
      // delay wet level; 0 = dry
      delay: slider(0.25, 0, 1, 0.01),
      // reverb wet level; 0 = dry, 1 = washed out
      room: slider(0.25, 0, 1, 0.01),
      // compressor threshold in dB
      compThreshold: slider(-20, -60, 0, 1),
      // compressor ratio
      compRatio: slider(10, 1, 20, 0.5),
      // compressor knee in dB
      compKnee: slider(10, 0, 40, 1),
      // compressor attack in seconds
      compAttack: slider(0.005, 0, 0.1, 0.001),
      // compressor release in seconds
      compRelease: slider(0.05, 0, 1, 0.01),
      // vibrato rate in Hz
      vib: slider(0.3, 0, 20, 0.1),
      // vibrato depth in semitones
      vibmod: slider(0.5, 0, 2, 0.01),
      // random partial magnitudes (harmonics 1..N); min 2, values below mute
      partials: slider(8, 2, 256, 2),
      // random partial phases (0..1); min 2
      phases: slider(200, 2, 256, 2),
      // stereo position: 0 = left, 0.5 = centre, 1 = right; A 0.2 / B 0.8
      pan: slider(0.51, 0, 1, 0.01),
      // random seed: A 0 / B 1; different seeds pick different irand notes
      seed: slider(0, 0, 100, 1),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      // kick level in the mix, 0..1
      vol: slider(0.8, 0, 1, 0.01),
      // sidechain depth/attack for orbit 2 (hard bass)
      duck: slider(0.6, 0, 1, 0.01),
      duckattack: slider(0.01, 0.001, 0.1, 0.001),
      // drum-bus compressor (orbit 3): subtle glue, slow attack
      compThreshold: slider(-18, -40, 0, 1),
      compRatio: slider(2, 1, 8, 0.5),
      compAttack: slider(0.02, 0.001, 0.1, 0.001),
      compRelease: slider(0.15, 0.01, 1, 0.01),
    },
    synthkick: {
      name: 'Synth kick',
      // layer level, 0..1; sits under the 909
      vol: slider(0.5, 0, 1, 0.01),
      // penv: how far the pitch starts above G1, in semitones (1..80)
      penv: slider(32, 1, 80, 1),
      // pdec: pitch fall time in seconds; 0.5 = long drop
      pdec: slider(0.5, 0.01, 2, 0.01),
      // pcurve: 0 = linear, 1 = exponential (more clicky)
      pcurve: slider(1, 0, 1, 1),
    },
  },
  rhythm: {
    name: 'Rhythm',
    hat: {
      name: 'Hat',
      // closed 909 hat level
      vol: slider(0.16, 0, 1, 0.01),
      // hat brightness
      cut: slider(9000, 50, 16000, 100),
    },
    clap: {
      name: 'Clap',
      // 909 clap level on beats 2 and 4
      vol: slider(0, 0, 1, 0.01),
    },
  },
  hard: {
    name: 'Hard techno',
    snare: {
      name: 'Snare',
      // 909 snare level on beats 2 and 4
      vol: slider(0.4, 0, 1, 0.01),
      // snare brightness
      cut: slider(7000, 50, 14000, 100),
    },
    ride: {
      name: 'Ride',
      // 909 ride level, 8th-note drive
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    crash: {
      name: 'Crash',
      // 909 crash every 4 bars
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    hatHard: {
      name: 'Hard hat',
      // aggressive 16th closed hat
      vol: slider(0.18, 0, 1, 0.01),
      cut: slider(11000, 50, 16000, 100),
    },
    hardkick: {
      name: 'Hard kick',
      // distorted 909 kick level
      vol: slider(0.5, 0, 1, 0.01),
      // hard kick low-pass cutoff
      cut: slider(140, 50, 500, 5),
      // waveshaper drive
      shape: slider(0.5, 0, 1, 0.01),
    },
    bass: {
      name: 'Hard bass',
      // rolling F1 bass level
      vol: slider(0.34, 0, 1, 0.01),
      // bass low-pass cutoff
      cut: slider(220, 50, 800, 5),
      // waveshaper drive
      shape: slider(0.35, 0, 1, 0.01),
      // short bass decay
      decay: slider(0.08, 0.01, 1, 0.01),
    },
    openhat: {
      name: 'Open hat',
      // offbeat open 909 hat level
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(12000, 50, 16000, 100),
    },
  },
  harmony: {
    name: 'Harmony',
    stab: {
      name: 'Fm9 stab',
      // short house stab level
      vol: slider(0.32, 0, 1, 0.01),
      // stab low-pass cutoff
      cut: slider(400, 50, 8000, 50),
      // envelope decay in seconds
      decay: slider(0.18, 0.02, 1, 0.01),
      // reverb wet / size
      room: slider(0.8, 0, 1, 0.01),
      size: slider(0.9, 0, 2, 0.01),
      // delay wet / time / feedback
      delay: slider(0.55, 0, 1, 0.01),
      delaytime: slider(0.375, 0.0625, 1, 0.0625),
      delayfeedback: slider(0.5, 0, 0.95, 0.01),
    },
  },
}
const { synth, drums, rhythm, hard, harmony } = instruments

// ── form: 208 bars / 6:56 at 120 BPM ───────────────────────────
const TIMELINE = [
  { bars: 16, name: 'INTRO', values: { sawA: 0, synthkick: 0, hat: 0, stab: 0, ride: 0, snare: 0, hardhat: 0, crash: 0, hardkick: 0, hardbass: 0, openhat: 0 } },
  { bars: 16, name: 'HOUSE', values: { sawA: 1, synthkick: 1, hat: 1, stab: 1 } },
  { bars: 16, name: 'HATS', values: { hardhat: 1 } },
  { bars: 16, name: 'SNARE', values: { snare: 1 } },
  { bars: 16, name: 'HARD', values: { crash: 1 } },
  { bars: 16, name: 'RELAX', values: { snare: 0, hardhat: 0, hat: 0 } },
  { bars: 16, name: 'RIDE', values: { ride: 1, snare: 1, hardhat: 1, hat: 1 } },
  { bars: 16, name: 'DRIVE', values: { hardkick: 1 } },
  { bars: 16, name: 'BASS', values: { hardbass: 1 } },
  { bars: 16, name: 'PEAK', values: { openhat: 1 } },
  { bars: 32, name: 'PEAK+', values: {} },
  { bars: 16, name: 'OUTRO', values: { ride: 0, snare: 0, hardhat: 0, crash: 0, hardkick: 0, hardbass: 0, openhat: 0 } },
]

const AUTOMATION = [
  { path: 'synth.sawA.partials', absolute: true, points: [['INTRO', 0, 2], ['HOUSE', 0, 12]] },
  { path: 'synth.sawB.partials', absolute: true, points: [['INTRO', 0, 2], ['HOUSE', 0, 12], ['HOUSE', 8, 36]] },
  { path: 'synth.sawA.cut', points: [['INTRO', 0, 1], ['HOUSE', 0, 1.15], ['HARD', 0, 1.4], ['RELAX', 0, 0.55], ['PEAK', 0, 1.7], ['OUTRO', 0, 1]] },
  { path: 'synth.sawB.cut', points: [['INTRO', 0, 1], ['HOUSE', 0, 1.1], ['HARD', 0, 1.5], ['RELAX', 0, 0.5], ['PEAK', 0, 1.8], ['OUTRO', 0, 1]] },
  { path: 'synth.sawB.penv', absolute: true, points: [
    ['INTRO', 0, 0], ['HARD', 15, 0],
    ['RELAX', 0, 24], ['RELAX', 12, 48], ['RELAX', 15, 24],
    ['RIDE', 0, 0],
  ] },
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
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
// Automation points are absolute partial counts; the instrument slider is a
// scale factor (its dump default is the reference), so both controls matter.
const partialsAt = (path, base, ref) => {
  const scale = base.mul(1 / ref)
  return autoCurve(path).mul(scale).mul(songGate)
    .add(base.mul(loopGate))
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(scale).mul(holdGate))
    .fmap((v) => Math.max(2, Math.round(v)))
}

const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

const autoAbsAt = (path, base) =>
  autoCurve(path).mul(songGate)
    .add(base.mul(loopGate))
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

// ── voice A ──────────────────────────────────────────────────
$: s('saw')
  .seg(synth.sawA.seg)
  .n(irand(synth.sawA.degrees))
  .scale('F1:minor')
  .transpose(synth.sawA.transpose)
  .lpf(synth.sawA.cut.mul(autoAt('synth.sawA.cut'))).lpq(1)
  .penv(synth.sawA.penv)
  .panchor(synth.sawA.panchor)
  .pdec(synth.sawA.pdec)
  .delay(synth.sawA.delay)
  .room(synth.sawA.room)
  .compressor(synth.sawA.compThreshold)
  .compressorRatio(synth.sawA.compRatio)
  .compressorKnee(synth.sawA.compKnee)
  .compressorAttack(synth.sawA.compAttack)
  .compressorRelease(synth.sawA.compRelease)
  .vib(synth.sawA.vib)
  .vibmod(synth.sawA.vibmod)
  .partials(randL(partialsAt('synth.sawA.partials', synth.sawA.partials, 2)))
  .phases(randL(synth.sawA.phases))
  .pan(synth.sawA.pan)
  .seed(synth.sawA.seed)
  .gain(synth.sawA.vol)
  .mask(gateOf('sawA'))
  .label('synth.sawA')
  ._pianoroll()

// ── voice B ──────────────────────────────────────────────────
$: s('saw')
  .seg(synth.sawB.seg)
  .n(irand(synth.sawB.degrees))
  .scale('F1:minor')
  .transpose(synth.sawB.transpose)
  .lpf(synth.sawB.cut.mul(autoAt('synth.sawB.cut'))).lpq(1)
  .penv(autoAbsAt('synth.sawB.penv', synth.sawB.penv))
  .panchor(synth.sawB.panchor)
  .pdec(synth.sawB.pdec)
  .delay(synth.sawB.delay)
  .room(synth.sawB.room)
  .compressor(synth.sawB.compThreshold)
  .compressorRatio(synth.sawB.compRatio)
  .compressorKnee(synth.sawB.compKnee)
  .compressorAttack(synth.sawB.compAttack)
  .compressorRelease(synth.sawB.compRelease)
  .vib(synth.sawB.vib)
  .vibmod(synth.sawB.vibmod)
  .partials(randL(partialsAt('synth.sawB.partials', synth.sawB.partials, 8)))
  .phases(randL(synth.sawB.phases))
  .pan(synth.sawB.pan)
  .seed(synth.sawB.seed)
  .gain(synth.sawB.vol)
  .label('synth.sawB')
  ._pianoroll()

// ── kick: one hit on every beat ─────────────────────────────────
// s('bd').bank('RolandTR909') = 909 kick. struct('x*4') = 4 hits per bar.
$: s('bd').bank('RolandTR909').struct(m('x*4'))
  .gain(drums.kick.vol)
  .duckorbit(2).duckdepth(drums.kick.duck).duckattack(drums.kick.duckattack)
  .compressor(drums.kick.compThreshold)
  .compressorRatio(drums.kick.compRatio)
  .compressorAttack(drums.kick.compAttack)
  .compressorRelease(drums.kick.compRelease)
  .orbit(3)
  .label('drums.kick')

// ── synth kick: sine with a pitch envelope ──────────────────────
// note('g1*4') = G1 on every beat. penv starts the pitch above G1 and pdec
// sets how fast it falls; pcurve 1 = exponential (more click).
$: note(m('g1*4')).s('sine')
  .pdec(drums.synthkick.pdec)
  .penv(drums.synthkick.penv)
  .pcurve(drums.synthkick.pcurve)
  .gain(drums.synthkick.vol)
  .mask(gateOf('synthkick'))
  .orbit(3)
  .label('drums.synthkick')

// ── hats: offbeat 8ths, one closed 909 hat ──────────────────────
$: s('hh').bank('RolandTR909').struct(m('~ x ~ x ~ x ~ x'))
  .gain(rhythm.hat.vol.mul(m('[1 .65 .85 .65]')))
  .lpf(rhythm.hat.cut)
  .mask(gateOf('hat'))
  .orbit(3)
  .label('rhythm.hat')

// ── clap: beats 2 and 4 ─────────────────────────────────────────
$: s('cp').bank('RolandTR909').struct(m('~ x ~ x'))
  .gain(rhythm.clap.vol)
  .mask(rhythm.clap.vol.fmap((v) => v > 0.001))
  .orbit(3)
  .label('rhythm.clap')

// ── house stab: short Fm9 once per bar, big room + delay ────────
$: note(m('~ [f4,ab4,c5,eb5,g5] ~ ~')).s('sawtooth')
  .lpf(harmony.stab.cut).lpq(2)
  .attack(0.005).decay(harmony.stab.decay).sustain(0).release(0.22)
  .room(harmony.stab.room).size(harmony.stab.size)
  .delay(harmony.stab.delay).delaytime(harmony.stab.delaytime).delayfeedback(harmony.stab.delayfeedback)
  .mask(gateOf('stab'))
  .gain(harmony.stab.vol)
  .label('harmony.stab')
  ._pianoroll()

// ── hard techno kit ─────────────────────────────────────────────
// Snare on 2 and 4, driving ride, crash every 4 bars, 16th hats.
$: s('sd').bank('RolandTR909').struct(m('~ x ~ x'))
  .gain(hard.snare.vol.mul(m('[1 .9]')))
  .lpf(hard.snare.cut)
  .mask(gateOf('snare'))
  .orbit(3)
  .label('hard.snare')

$: s('rd').bank('RolandTR909').struct(m('x*8'))
  .gain(hard.ride.vol.mul(m('[1 .8 .9 .8]*2')))
  .lpf(hard.ride.cut)
  .mask(gateOf('ride'))
  .orbit(3)
  .label('hard.ride')

$: s('cr').bank('RolandTR909').struct(m('x ~ ~ ~')).slow(4)
  .gain(hard.crash.vol)
  .lpf(hard.crash.cut)
  .mask(gateOf('crash'))
  .orbit(3)
  .label('hard.crash')

$: s('hh').bank('RolandTR909').struct(m('x*16'))
  .gain(hard.hatHard.vol.mul(m('[1 .3 .55 .3]*4')))
  .lpf(hard.hatHard.cut)
  .mask(gateOf('hardhat'))
  .orbit(3)
  .label('hard.hatHard')

// ── hardcore kick: driven 909 on every beat ─────────────────────
$: s('bd').bank('RolandTR909').struct(m('x*4'))
  .lpf(hard.hardkick.cut).shape(hard.hardkick.shape)
  .gain(hard.hardkick.vol)
  .mask(gateOf('hardkick'))
  .orbit(3)
  .label('hard.hardkick')

// ── hard bass: rolling F1 8ths ─────────────────────────────────
$: note(m('f1*8')).s('sawtooth')
  .lpf(hard.bass.cut).lpq(2).shape(hard.bass.shape)
  .decay(hard.bass.decay).sustain(0.25).release(0.04)
  .gain(hard.bass.vol)
  .mask(gateOf('hardbass'))
  .orbit(2)
  .label('hard.bass')

// ── open hat: offbeat 8ths for the peak ────────────────────────
$: s('oh').bank('RolandTR909').struct(m('~ x ~ x ~ x ~ x'))
  .lpf(hard.openhat.cut)
  .gain(hard.openhat.vol.mul(m('[1 .6 .8 .6]')))
  .mask(gateOf('openhat'))
  .orbit(3)
  .label('hard.openhat')
