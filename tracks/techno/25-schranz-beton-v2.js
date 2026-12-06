// techno · SCHRANZ — BETON V2 · 150 BPM · 178 bars (~4:45)
// V2 of the Schranz study: the same kick/drive skeleton with synths used as
// percussion — a short detuned saw bass pulse and one static rave stab in the
// drive grid. No melody, no FX stunts. The kick ducks the rumble and the bass.
// Repetition carries the track; sections add and remove roles instead of
// replacing the groove. DJ-friendly intro/outro.
setcpm(150 / 4)

if (typeof samples === 'function') {
  samples('github:tidalcycles/uzu-drumkit')
  samples('github:tidalcycles/Dirt-Samples')
}

// @mutes muteDrums,muteDrives,muteSynths

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['straight', 'broken'],
  },
}

const play = slider(1, 0, 2, 1)        // 0 LOOP, 1 SONG, 2 HOLD
const mode = slider(0, 0, 1, 1)        // 0 straight, 1 broken
const holdBar = slider(0, 0, 177, 1)   // HOLD snapshot bar
const verb = slider(0.22, 0, 0.6, 0.01)
const duck = slider(0.6, 0, 1, 0.01)
const swing = slider(0.04, 0, 0.12, 0.005)

const instruments = {
  drums: {
    kick: {
      name: 'Kick',
      vol: slider(0.62, 0, 1, 0.01),
      tune: slider(1, 0.7, 1.4, 0.01),
      cut: slider(210, 50, 800, 5),
      shape: slider(0.45, 0, 0.9, 0.01),
      decay: slider(0.24, 0.06, 0.5, 0.01),
    },
    click: {
      name: 'Kick click',
      vol: slider(0.045, 0, 0.2, 0.005),
      cut: slider(14000, 50, 16000, 100),
      decay: slider(0.018, 0.006, 0.08, 0.002),
    },
    rumble: {
      name: 'Rumble',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(160, 50, 400, 5),
      decay: slider(0.55, 0.15, 1.4, 0.01),
      drive: slider(0.7, 0, 0.95, 0.01),
      size: slider(7, 2, 10, 0.5),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(8500, 50, 16000, 100),
      decay: slider(0.04, 0.01, 0.2, 0.005),
    },
    ride: {
      name: 'Ride',
      vol: slider(0.07, 0, 0.3, 0.01),
      cut: slider(9000, 50, 14000, 100),
      decay: slider(0.1, 0.03, 0.4, 0.01),
    },
    perc: {
      name: 'Offbeat perc',
      vol: slider(0.1, 0, 0.35, 0.01),
      cut: slider(2200, 50, 9000, 50),
      decay: slider(0.06, 0.02, 0.2, 0.005),
      room: slider(0.3, 0, 0.8, 0.01),
    },
  },
  drives: {
    d1: {
      name: 'Drive · perc',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(5200, 50, 16000, 100),
      decay: slider(0.03, 0.01, 0.12, 0.002),
    },
    d2: {
      name: 'Drive · noise',
      vol: slider(0.085, 0, 0.4, 0.005),
      cut: slider(2600, 50, 12000, 50),
      res: slider(6, 0, 18, 0.5),
      decay: slider(0.03, 0.01, 0.15, 0.002),
    },
    d3: {
      name: 'Drive · bitcrush',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(3400, 50, 12000, 50),
      crush: slider(7, 1, 16, 1),
      decay: slider(0.035, 0.01, 0.15, 0.002),
    },
  },
  synths: {
    bass: {
      name: 'Saw bass',
      mute: 'muteSynths',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(320, 50, 1600, 10),
      res: slider(8, 0, 18, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.12, 0.03, 0.4, 0.005),
      drive: slider(0.55, 0, 0.9, 0.01),
      unison: slider(2, 1, 4, 1),
      detune: slider(0.04, 0, 0.4, 0.01),
    },
    stab: {
      name: 'Synth stab',
      mute: 'muteSynths',
      vol: slider(0.12, 0, 1, 0.005),
      cut: slider(900, 50, 6000, 20),
      res: slider(8, 0, 18, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.08, 0.02, 0.3, 0.005),
      drive: slider(0.55, 0, 0.9, 0.01),
      dist: slider(1, 0, 4, 0.1),
      unison: slider(3, 1, 4, 1),
      detune: slider(0.12, 0, 0.4, 0.01),
      spread: slider(0.25, 0, 1, 0.01),
    },
  },
  fx: {
    riser: {
      name: 'Riser',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(1400, 50, 9000, 50),
      res: slider(8, 0, 20, 0.5),
      size: slider(6, 2, 10, 0.5),
    },
  },
}

const { drums, drives, synths, fx } = instruments

// ── form: INTRO-HP(16) -> INTRO(16) -> RIDE(16) -> BREAK(8) -> BUILD(8)
//          -> GAP(1) -> DROP1(28) -> STRIPPED(8) -> BUILD2(8) -> GAP(1)
//          -> DROP2(28) -> OUTRO(32) -> TAIL(8) ──
const TIMELINE = [
  { at: 0, len: 16, name: 'INTRO-HP', values: { kick: 1, click: 1, rumble: 0, hat: 1, ride: 0, perc: 0, d1: 1, d2: 0, d3: 0, stab: 0, bass: 0, riser: 0, mode: 0, intro: 1 } },
  { at: 16, len: 16, name: 'INTRO', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 0, perc: 1, d1: 1, d2: 1, d3: 0, stab: 0, bass: 1, riser: 0, mode: 0, intro: 0 } },
  { at: 32, len: 16, name: 'RIDE', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 1, perc: 1, d1: 1, d2: 1, d3: 1, stab: 0, bass: 1, riser: 0, mode: 0, intro: 0 } },
  { at: 48, len: 8, name: 'BREAK', values: { kick: 0, click: 0, rumble: 0, hat: 0, ride: 0, perc: 1, d1: 0, d2: 1, d3: 0, stab: 1, bass: 0, riser: 0, mode: 0, intro: 0 } },
  { at: 56, len: 8, name: 'BUILD', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 1, perc: 1, d1: 1, d2: 1, d3: 1, stab: 1, bass: 1, riser: 1, mode: 0, intro: 0 } },
  { at: 64, len: 1, name: 'GAP', values: { kick: 0, click: 0, rumble: 0, hat: 0, ride: 0, perc: 0, d1: 0, d2: 0, d3: 0, stab: 0, bass: 0, riser: 0, mode: 0, intro: 0 } },
  { at: 65, len: 28, name: 'DROP 1', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 1, perc: 1, d1: 1, d2: 1, d3: 1, stab: 1, bass: 1, riser: 0, mode: 0, intro: 0 } },
  { at: 93, len: 8, name: 'STRIPPED', values: { kick: 1, click: 1, rumble: 1, hat: 0, ride: 0, perc: 1, d1: 1, d2: 0, d3: 0, stab: 0, bass: 1, riser: 0, mode: 0, intro: 0 } },
  { at: 101, len: 8, name: 'BUILD 2', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 1, perc: 1, d1: 1, d2: 1, d3: 1, stab: 1, bass: 1, riser: 1, mode: 1, intro: 0 } },
  { at: 109, len: 1, name: 'GAP', values: { kick: 0, click: 0, rumble: 0, hat: 0, ride: 0, perc: 0, d1: 0, d2: 0, d3: 0, stab: 0, bass: 0, riser: 0, mode: 0, intro: 0 } },
  { at: 110, len: 28, name: 'DROP 2', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 1, perc: 1, d1: 1, d2: 1, d3: 1, stab: 1, bass: 1, riser: 0, mode: 1, intro: 0 } },
  { at: 138, len: 32, name: 'OUTRO', values: { kick: 1, click: 1, rumble: 1, hat: 1, ride: 0, perc: 1, d1: 1, d2: 0, d3: 0, stab: 0, bass: 1, riser: 0, mode: 0, intro: 0 } },
  { at: 170, len: 8, name: 'TAIL', values: { kick: 1, click: 1, rumble: 1, hat: 0, ride: 0, perc: 0, d1: 0, d2: 0, d3: 0, stab: 0, bass: 0, riser: 0, mode: 0, intro: 0 } },
]

// ── automation: 178 bars of tension by filter and drive ──────────
const AUTOMATION = [
  { path: 'drums.kick.cut', points: [[0, 0.8], [16, 0.9], [65, 1], [93, 1], [110, 1.05], [138, 0.95], [170, 0.7]] },
  { path: 'drums.rumble.cut', points: [[0, 0.8], [16, 1], [65, 1.1], [110, 1.2], [138, 1], [170, 0.7]] },
  { path: 'drives.d1.cut', points: [[0, 0.7], [16, 0.85], [32, 1], [48, 0.6], [56, 0.95], [65, 1.1], [93, 0.7], [101, 0.9], [110, 1.2], [138, 0.85], [170, 0.55]] },
  { path: 'drives.d2.cut', points: [[0, 0.6], [16, 0.8], [32, 1], [48, 0.7], [56, 1.15], [65, 1], [93, 0.65], [101, 1], [110, 1.2], [138, 0.8], [170, 0.5]] },
  { path: 'synths.stab.cut', points: [[48, 0.35], [56, 0.85], [65, 1], [80, 1.25], [93, 0.55], [101, 0.85], [110, 1.1], [120, 1.35], [138, 0.6]] },
  { path: 'fx.riser.cut', points: [[56, 0.45], [64, 1.3], [101, 0.5], [109, 1.4]] },
  { path: 'synths.bass.cut', points: [[0, 0.7], [16, 0.9], [48, 0.6], [65, 1], [93, 0.8], [110, 1.1], [138, 0.9], [170, 0.6]] },
]
const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))
const autoCurve = (path) => {
  const lane = AUTOMATION.find((a) => a.path === path)
  const pts = lane?.points || []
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
  for (let i = 0; i < TIMELINE.length; i++) {
    const sec = TIMELINE[i]
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    const next = i + 1 < TIMELINE.length ? TIMELINE[i + 1].at : TL_TOTAL
    if (next - sec.at > 0) segs.push([next - sec.at, pure(last)])
  }
  return arrange(...segs)
}
const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  for (let i = 0; i < TIMELINE.length; i++) {
    if (bar < TIMELINE[i].at + TIMELINE[i].len) return i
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
const tlVal = (key, loopValue = 0) => {
  const base = tlCurve(key).mul(songGate).add(pure(loopValue).mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeAuto = autoSwitch('mode', mode)
const autoValueAt = (path, bar) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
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
  autoCurve(path).mul(songGate).add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))
const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)

// Intro is high-passed: the same kick, no low end, no rumble.
const introHp = tlVal('intro', 0).fmap((v) => (v > 0.5 ? 320 : 28))

// ── MATERIAL ────────────────────────────────────────────────────
const d1Straight = m('<[x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~] [x ~ x x ~ x x ~ x ~ x x ~ x x ~]>')
const d1Broken = m('<[x ~ x x ~ x x ~ x ~ x x ~ x x ~] [x x ~ x ~ x x ~ x x ~ x ~ x x ~]>')
const d2Straight = m('<[~ x ~ x ~ x ~ x ~ x ~ x ~ x ~ x] [x ~ x ~ x x ~ x ~ x ~ x x ~ x ~]>')
const d2Broken = m('<[x ~ x x ~ x x ~ x ~ x x ~ x x ~] [x x ~ x ~ x x ~ x x ~ x ~ x x ~]>')
const d3Straight = m('<[~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~ x ~] [x ~ ~ x ~ x ~ ~ x ~ x ~ ~ x ~ x]>')
const d3Broken = m('<[~ x ~ x x ~ x ~ x ~ x x ~ x ~ x] [x ~ x ~ ~ x x ~ x x ~ x ~ x ~ x]>')
const hatPat = m('<[x ~ x ~ x ~ x ~] [x ~ x x ~ x ~ x]>')
const ridePat = m('<[x ~ x ~ x ~ x ~] [x ~ x x ~ x x ~]>')
const percPat = m('~ ~ x ~ ~ ~ x ~')

// ── LAYERS ──────────────────────────────────────────────────────
$: s(m('bd*4'))
  .speed(drums.kick.tune)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .shape(drums.kick.shape)
  .hpf(introHp)
  .lpf(drums.kick.cut.mul(autoAt('drums.kick.cut'))).lpq(1)
  .decay(drums.kick.decay).sustain(0).release(0.02)
  .duckorbit(m('2:3')).duckdepth(duck).duckattack(0.015)
  .mask(gateOf('kick')).filter(audible)
  .label('drums.kick')

$: s(m('click:0*4'))
  .gain(drums.click.vol.mul(tlOr('click')))
  .hpf(3200).lpf(drums.click.cut)
  .decay(drums.click.decay).sustain(0)
  .pan(0.5)
  .mask(gateOf('click')).filter(audible)
  .label('drums.click')

// Rumble: the kick into a long wet reverb, saturated, LP — the bass layer.
$: s(m('bd*4'))
  .gain(drums.rumble.vol.mul(tlOr('rumble')))
  .attack(0.004).decay(drums.rumble.decay).sustain(0)
  .shape(drums.rumble.drive)
  .lpf(drums.rumble.cut.mul(autoAt('drums.rumble.cut'))).lpq(5)
  .room(0.95).roomsize(drums.rumble.size)
  .orbit(2).pan(0.5)
  .mask(gateOf('rumble')).filter(audible)
  .label('drums.rumble')

$: s(m('hh*16'))
  .bank('RolandTR909')
  .n(m('<0 1 0 1>'))
  .struct(hatPat)
  .swingBy(swing, 8)
  .gain(drums.hat.vol.mul(tlOr('hat')).mul(m('<.9 .5 .75 .45>')))
  .hpf(600).lpf(drums.hat.cut)
  .decay(drums.hat.decay).sustain(0)
  .mask(gateOf('hat')).filter(audible)
  .label('drums.hat')

$: s(m('rd*8'))
  .bank('RolandTR909')
  .struct(ridePat)
  .gain(drums.ride.vol.mul(tlOr('ride')))
  .hpf(700).lpf(drums.ride.cut)
  .decay(drums.ride.decay).sustain(0)
  .pan(0.4)
  .mask(gateOf('ride')).filter(audible)
  .label('drums.ride')

$: s(m('ht*8'))
  .bank('RolandTR909')
  .struct(percPat)
  .gain(drums.perc.vol.mul(tlOr('perc')))
  .hpf(400).lpf(drums.perc.cut)
  .decay(drums.perc.decay).sustain(0)
  .pan(rand.mul(0.3).add(0.35))
  .room(verb.mul(drums.perc.room)).roomsize(fx.riser.size)
  .mask(gateOf('perc')).filter(audible)
  .label('drums.perc')

// ── DRIVES: three loops with different jobs ─────────────────────
$: s(m('hh*16'))
  .bank('RolandTR909')
  .n(m('<2 3 2 1>'))
  .struct(modeAuto.pick([d1Straight, d1Broken]))
  .gain(drives.d1.vol.mul(tlOr('d1')))
  .hpf(500).lpf(drives.d1.cut.mul(autoAt('drives.d1.cut'))).lpq(1)
  .decay(drives.d1.decay).sustain(0)
  .pan(0.5)
  .mask(gateOf('d1')).filter(audible)
  .label('drives.d1')

$: s(m('white*16'))
  .struct(modeAuto.pick([d2Straight, d2Broken]))
  .gain(drives.d2.vol.mul(tlOr('d2')))
  .hpf(1200).lpf(drives.d2.cut.mul(autoAt('drives.d2.cut'))).lpq(drives.d2.res)
  .decay(drives.d2.decay).sustain(0)
  .pan(0.5)
  .mask(gateOf('d2')).filter(audible)
  .label('drives.d2')

$: s(m('rim*16'))
  .bank('RolandTR909')
  .struct(modeAuto.pick([d3Straight, d3Broken]))
  .gain(drives.d3.vol.mul(tlOr('d3')))
  .crush(drives.d3.crush)
  .hpf(300).lpf(drives.d3.cut.mul(autoAt('drives.d1.cut')))
  .decay(drives.d3.decay).sustain(0)
  .mask(gateOf('d3')).filter(audible)
  .label('drives.d3')

// ── SYNTH: short saw bass pulse and a static rave stab ─────────
$: note(m('c2'))
  .s(m('supersaw'))
  .struct(m('~ x ~ ~ ~ x ~ ~'))
  .unison(synths.bass.unison).detune(synths.bass.detune).spread(0)
  .gain(synths.bass.vol.mul(tlOr('bass')))
  .shape(synths.bass.drive)
  .lpf(synths.bass.cut.mul(autoAt('synths.bass.cut'))).lpq(synths.bass.res)
  .lpenv(synths.bass.env).lpa(0.002).lpd(0.05)
  .decay(synths.bass.decay).sustain(0).release(0.04)
  .orbit(3).pan(0.5)
  .mask(gateOf('bass')).filter(audible)
  .label('synths.bass')

$: note(m('[c2,eb2,g2]'))
  .s(m('supersaw'))
  .struct(m('~ ~ x ~ ~ ~ x ~'))
  .unison(synths.stab.unison).detune(synths.stab.detune).spread(synths.stab.spread)
  .gain(synths.stab.vol.mul(tlOr('stab')))
  .shape(synths.stab.drive)
  .distort(synths.stab.dist)
  .lpf(synths.stab.cut.mul(autoAt('synths.stab.cut'))).lpq(synths.stab.res)
  .lpenv(synths.stab.env).lpa(0.002).lpd(0.04)
  .decay(synths.stab.decay).sustain(0).release(0.03)
  .room(verb.mul(0.4)).roomsize(4)
  .pan(0.5)
  .mask(gateOf('stab')).filter(audible)
  .label('synths.stab')

// ── RISER: noise swell in the builds only ───────────────────────
$: s(m('white'))
  .slow(2)
  .attack(1.6).release(0.4)
  .gain(fx.riser.vol.mul(tlOr('riser')))
  .bpf(fx.riser.cut.mul(autoAt('fx.riser.cut'))).bpq(fx.riser.res)
  .room(0.5).roomsize(fx.riser.size)
  .pan(0.5)
  .mask(gateOf('riser')).filter(audible)
  .label('fx.riser')
