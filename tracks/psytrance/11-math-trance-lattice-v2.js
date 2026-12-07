// psytrance · MATH TRANCE — LATTICE v2 · 150 BPM · A minor (pedal) · 280 bars (8:00)
// Dark hypnotic trance on a single A pedal: no functional IV–V, no pop axis.
// The Am chord only recolours — Am9 → Am11 → Am(b2) phrygian — while the lead
// unfolds stepwise inside A minor. Intro/drift/outro ride a long low drone.
setcpm(150 / 4)

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
  // German poetry excerpt: Schiller, LibriVox "Einige Gedichte" (public domain).
  samples({
    dePoem: ['https://archive.org/download/einige_gedichte_1606_librivox/gedichte_01_schiller_64kb.mp3'],
  })
}

// @mutes muteDrums,muteBass,muteSynths,muteFx

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['acid-a', 'acid-b'],
  },
}

const play = slider(1, 0, 2, 1)
const mode = slider(0, 0, 1, 1)
const holdBar = slider(0, 0, 279, 1)
const verb = slider(0.25, 0, 0.6, 0.01)
const duck = slider(0.9, 0, 1, 0.01)
const duckRel = slider(0.22, 0.05, 0.4, 0.005)
const duckBass = slider(0.35, 0, 1, 0.01)

const instruments = {
  drums: {
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(0.95, 0, 1, 0.01),
      tune: slider(1, 0.7, 1.4, 0.01),
      cut: slider(200, 50, 700, 5),
      shape: slider(0.3, 0, 0.9, 0.01),
      decay: slider(0.28, 0.08, 0.5, 0.005),
    },
    sbd: {
      name: 'SBD kick',
      mute: 'muteDrums',
      vol: slider(0.6, 0, 0.9, 0.01),
    },
    hat: {
      name: 'Closed hat',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 0.4, 0.01),
      cut: slider(9500, 50, 14000, 100),
      decay: slider(0.03, 0.01, 0.12, 0.002),
    },
    open: {
      name: 'Open hat',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 0.35, 0.01),
      cut: slider(7500, 50, 12000, 100),
      decay: slider(0.25, 0.05, 0.6, 0.01),
    },
    clap: {
      name: 'Clap',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 0.4, 0.01),
      cut: slider(4200, 50, 9000, 50),
      decay: slider(0.15, 0.03, 0.4, 0.005),
    },
    ride: {
      name: 'Ride',
      mute: 'muteDrums',
      vol: slider(0.18, 0, 0.3, 0.01),
      cut: slider(9000, 50, 14000, 100),
      decay: slider(0.9, 0.3, 1.6, 0.01),
    },
  },
  bass: {
    bass: {
      name: 'Saw bass',
      mute: 'muteBass',
      vol: slider(0.34, 0, 0.7, 0.01),
      cut: slider(500, 50, 1600, 10),
      res: slider(8, 0, 18, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.2, 0.05, 0.4, 0.01),
      drive: slider(0.45, 0, 0.9, 0.01)
    },
    sub: {
      name: 'Clean sub',
      mute: 'muteBass',
      vol: slider(0.45, 0, 0.8, 0.01),
      cut: slider(60, 50, 80, 1),
      decay: slider(0.18, 0.05, 0.35, 0.005),
    },
  },
  synths: {
    pad: {
      name: 'Wide pad',
      mute: 'muteSynths',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(700, 50, 2500, 10),
      attack: slider(1.6, 0.2, 4, 0.05),
    },
    lead: {
      name: 'Supersaw lead',
      mute: 'muteSynths',
      vol: slider(0.065, 0, 0.5, 0.005),
      cut: slider(1800, 50, 6000, 20),
      res: slider(2, 0, 18, 0.5),
      decay: slider(0.2, 0.03, 0.5, 0.005),

    },
    acid: {
      name: 'Fat acid',
      mute: 'muteSynths',
      vol: slider(0.24, 0, 0.5, 0.01),
      cut: slider(240, 50, 1200, 10),
      q: slider(10, 0, 15, 0.5),
      env: slider(3.5, 0, 6, 0.1),
      fdecay: slider(0.07, 0.02, 0.2, 0.005),
      decay: slider(0.06, 0.02, 0.2, 0.005),
    },
    stab: {
      name: 'Power stab',
      mute: 'muteSynths',
      vol: slider(0.11, 0, 0.5, 0.01),
      cut: slider(1200, 50, 5000, 20),
      res: slider(4, 0, 18, 0.5),
      decay: slider(0.15, 0.03, 0.5, 0.005),
      unison: slider(2, 1, 5, 1),
      detune: slider(0.25, 0, 0.4, 0.01),
    },
    brArp: {
      name: 'Break arp',
      mute: 'muteSynths',
      vol: slider(0.18, 0, 0.5, 0.01),
      cut: slider(900, 50, 4000, 10),
      res: slider(6, 0, 18, 0.5),
      decay: slider(0.12, 0.03, 0.4, 0.005),
      echo: slider(0.45, 0, 0.8, 0.01),
    },
    air: {
      name: 'Air phrase',
      mute: 'muteSynths',
      vol: slider(0.13, 0, 0.3, 0.005),
      cut: slider(1400, 50, 5000, 20),
      res: slider(4, 0, 18, 0.5),
      decay: slider(0.2, 0.05, 0.6, 0.005),
    },
    drone: {
      name: 'Intro drone',
      mute: 'muteSynths',
      vol: slider(0.16, 0, 0.4, 0.005),
      cut: slider(420, 50, 1600, 10),
      attack: slider(3.5, 1, 6, 0.1),
      release: slider(4, 1, 8, 0.1),
    },
  },
  fx: {
    dark: {
      name: 'Dark bed',
      mute: 'muteFx',
      vol: slider(0.12, 0, 0.3, 0.005),
      cut: slider(200, 50, 600, 5),
    },
    poem: {
      name: 'German poem',
      mute: 'muteFx',
      vol: slider(0.3, 0, 0.7, 0.01),
      cut: slider(2600, 50, 9000, 50),
      begin: slider(0, 0, 0.8, 0.01),
      end: slider(0.12, 0.02, 0.5, 0.01),
      pitch: slider(0.95, 0.7, 1.2, 0.01),
    },
    riser: {
      name: 'Riser',
      mute: 'muteFx',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(1200, 50, 9000, 50),
      res: slider(6, 0, 18, 0.5),
    },
  },
}

const { drums, bass, synths, fx } = instruments

// ── form: INTRO(24) -> GROOVE(40) -> ARP(32) -> BREAK(16) -> BUILD(16)
//          -> DROP 1(40) -> DRIFT(16) -> CLIMAX(56) -> OUTRO(40) ──
const TIMELINE = [
  { at: 0, len: 24, name: 'INTRO', values: { kick: 0, bass: 0, hat: 1, open: 0, clap: 0, ride: 0, pad: 1, drone: 1, lead: 0, acid: 0, air: 0, poem: 0, riser: 0, dark: 1, stab: 0, peak: 0, brArp: 0, smooth: 0, oct: 0, mode: 0 } },
  { at: 24, len: 40, name: 'GROOVE', values: { kick: 1, bass: 1, hat: 1, open: 1, clap: 0, ride: 0, pad: 1, drone: 0, lead: 0, acid: 0, air: 0, poem: 0, riser: 0, dark: 0, stab: 0, peak: 0, brArp: 0, smooth: 0, oct: 0, mode: 0 } },
  { at: 64, len: 32, name: 'ARP', values: { kick: 1, bass: 1, hat: 1, open: 1, clap: 1, ride: 0, pad: 1, drone: 0, lead: 0, acid: 1, air: 0, poem: 0, riser: 0, dark: 0, stab: 0, peak: 0, brArp: 0, smooth: 0, oct: 0, mode: 0 } },
  { at: 96, len: 16, name: 'BREAK', values: { kick: 0, bass: 0, hat: 0, open: 0, clap: 0, ride: 0, pad: 1, drone: 1, lead: 0, acid: 0, air: 0, poem: 1, riser: 0, dark: 1, stab: 0, peak: 0, brArp: 1, smooth: 1, oct: -24, mode: 0 } },
  { at: 112, len: 16, name: 'BUILD', values: { kick: 1, bass: 1, hat: 1, open: 1, clap: 1, ride: 0, pad: 1, drone: 0, lead: 0, acid: 1, air: 0, poem: 0, riser: 1, dark: 0, stab: 0, peak: 0, brArp: 0, smooth: 0, oct: 0, mode: 0 } },
  { at: 128, len: 40, name: 'DROP 1', values: { kick: 1, bass: 1, hat: 1, open: 0, clap: 1, ride: 1, pad: 1, drone: 0, lead: 1, acid: 1, air: 1, poem: 0, riser: 0, dark: 0, stab: 1, peak: 1, brArp: 0, smooth: 0, oct: 0, mode: 0 } },
  { at: 168, len: 16, name: 'DRIFT', values: { kick: 0, bass: 0, hat: 0, open: 0, clap: 0, ride: 0, pad: 1, drone: 1, lead: 0, acid: 0, air: 0, poem: 1, riser: 0, dark: 1, stab: 0, peak: 0, brArp: 1, smooth: 1, oct: -24, mode: 0 } },
  { at: 184, len: 56, name: 'CLIMAX', values: { kick: 1, bass: 1, hat: 1, open: 0, clap: 1, ride: 1, pad: 1, drone: 0, lead: 1, acid: 1, air: 1, poem: 0, riser: 0, dark: 0, stab: 1, peak: 1, brArp: 0, smooth: 0, oct: 0, mode: 1 } },
  { at: 240, len: 40, name: 'OUTRO', values: { kick: 1, bass: 1, hat: 1, open: 0, clap: 0, ride: 0, pad: 1, drone: 1, lead: 0, acid: 0, air: 0, poem: 0, riser: 0, dark: 1, stab: 0, peak: 0, brArp: 0, smooth: 0, oct: 0, mode: 0 } },
]

// ── automation over 280 bars ────────────────────────────────────
const AUTOMATION = [
  { path: 'bass.bass.cut', points: [[0, 0.7], [24, 1], [64, 1.1], [96, 0.7], [128, 1.2], [168, 0.8], [184, 1.3], [240, 0.8]] },
  { path: 'synths.lead.cut', points: [[64, 0.6], [96, 0.8], [112, 1.1], [128, 1.25], [168, 0.7], [184, 1.5], [240, 0.7]] },
  { path: 'synths.acid.cut', points: [[0, 0.6], [24, 0.9], [64, 1.1], [96, 0.7], [128, 1.2], [168, 0.8], [184, 1.4], [240, 0.7]] },
  { path: 'synths.brArp.cut', points: [[96, 0.5], [111, 1.3], [168, 0.5], [183, 1.3]] },
  { path: 'synths.air.cut', points: [[128, 0.6], [152, 1.3], [184, 0.7], [220, 1.4], [240, 0.7]] },
  { path: 'synths.pad.cut', points: [[0, 0.6], [24, 0.9], [96, 0.6], [128, 1.2], [168, 0.8], [184, 1.4], [240, 0.7]] },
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
const breakOct = tlVal('oct', 0)
const smooth = tlVal('smooth', 0).fmap((v) => (v > 0.5 ? 1 : 0))
const hard = smooth.fmap((v) => 1 - v)
const peakOn = tlVal('peak', 0).fmap((v) => (v > 0.5 ? 1 : 0))
const peakOff = peakOn.fmap((v) => 1 - v)
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeIdx = autoSwitch('mode', mode).fmap((v) => Math.round(v))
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

// ── MATERIAL ────────────────────────────────────────────────────
// Mono-harmonic: A pedal throughout. No IV–V. The pad only recolours the
// static Am chord (Am9 → Am11 → Am(b2) phrygian); the lead stays in A minor.
const ROOTS = m('a1')
const PAD = m('<[a3,c4,e4,g4,b4] [a3,c4,e4,g4,b4] [a3,c4,e4,g4,d5] [a3,c4,e4,g4,b4] [a3,c4,e4,g4,bb4] [a3,c4,e4,g4,b4] [a3,c4,e4,g4,bb4] [a3,c4,e4,g4,b4]>')
const LEAD = m('<[a4 b4 c5 b4 a4 g4 a4 b4 c5 b4 a4 g4 f4 g4 a4 b4] [a4 b4 c5 d5 c5 b4 a4 g4 a4 c5 b4 a4 g4 f4 e4 f4] [e4 f4 g4 a4 g4 f4 e4 d4 e4 f4 g4 f4 e4 d4 c4 d4] [e4 f4 g4 a4 b4 a4 g4 f4 e4 d4 e4 f4 g4 a4 b4 c5] [d5 c5 b4 a4 g4 a4 b4 c5 d5 c5 b4 a4 g4 f4 e4 d4] [c4 d4 e4 f4 g4 a4 g4 f4 e4 d4 c4 b3 c4 d4 e4 f4] [a4 b4 c5 b4 a4 g4 f4 g4 a4 c5 b4 a4 g4 f4 e4 d4] [e4 f4 g4 a4 g4 f4 e4 d4 c4 d4 e4 f4 e4 d4 c4 a3]>')
const ACID_A = m('<[a1 c2 a1 eb2 a1 bb1 a1 g1] [a1 c2 a1 f2 a1 eb2 a1 bb1]>')
const ACID_B = m('<[a1 ~ c2 a1 eb2 a1 bb1 a1] [a1 c2 ~ eb2 a1 f2 c2 a1]>')
const ACID_SAFE = m('<[a1 c2 a1 f2 a1 bb1 a1 g1] [a1 c2 a1 f2 a1 e2 a1 bb1]>')
const AIR_A = m('<[a4 c5 e5 c5] [a4 b4 d5 b4] [a4 c5 e5 d5] [a4 g4 b4 g4]>')
const AIR_B = m('<[e5 d5 c5 d5] [g5 f5 e5 d5] [c5 b4 a4 b4] [e5 d5 c5 b4]>')
const STAB = m('<[a3,c4,e4,g4] [a3,c4,e4,g4] [a3,c4,e4,g4,bb4] [a3,c4,e4,g4]>')
const BR_ARP = m('<[a4 c5 e5 bb4 a4 c5 e5 bb4 a4 c5 f5 e5 a4 c5 e5 f5] [a4 c5 e5 bb4 a4 c5 e5 bb4 a4 c5 f5 e5 a4 eb5 e5 c5]>')

// ── KICK + SUB ──────────────────────────────────────────────────
$: s(m('bd*4'))
  .bank('RolandTR909')
  .speed(drums.kick.tune)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .shape(drums.kick.shape)
  .lpf(drums.kick.cut).lpq(1)
  .decay(drums.kick.decay).sustain(0)
  .duckorbit(2).duckdepth(duck).duckattack(duckRel)
  .mask(gateOf('kick')).filter(audible)
  .label('drums.kick')

$: note(m('a1*4'))
  .s(m('sine'))
  .lpf(bass.sub.cut).lpq(1)
  .decay(bass.sub.decay).sustain(0)
  .gain(bass.sub.vol.mul(tlOr('bass')))
  .orbit(3)
  .mask(gateOf('bass')).filter(audible)
  .label('bass.sub')

$: s(m('sbd*4'))
  .distort(m('2:.3'))
  .gain(drums.sbd.vol.mul(tlOr('kick')))
  .duckorbit(3).duckdepth(duckBass).duckattack(0.12)
  .mask(gateOf('kick')).filter(audible)
  .label('drums.sbd')

// ── HATS / CLAP ─────────────────────────────────────────────────
$: s(m('hh*8'))
  .bank('RolandTR909')
  .struct(m('x ~ x ~ x ~ x ~'))
  .gain(drums.hat.vol.mul(tlOr('hat')).mul(m('<.9 .55 .75 .5>')))
  .lpf(drums.hat.cut)
  .decay(drums.hat.decay).sustain(0)
  .pan(0.45)
  .mask(gateOf('hat')).filter(audible)
  .label('drums.hat')

$: s(m('oh*8'))
  .bank('RolandTR909')
  .struct(m('~ x ~ x ~ x ~ x'))
  .gain(drums.open.vol.mul(tlOr('open')))
  .lpf(drums.open.cut)
  .decay(drums.open.decay).sustain(0)
  .pan(0.5)
  .mask(gateOf('open')).filter(audible)
  .label('drums.open')

$: s(m('cp*8'))
  .bank('RolandTR909')
  .struct(m('~ ~ x ~ ~ ~ x ~'))
  .gain(drums.clap.vol.mul(tlOr('clap')))
  .lpf(drums.clap.cut)
  .decay(drums.clap.decay).sustain(0)
  .room(verb.mul(0.3)).roomsize(7)
  .mask(gateOf('clap')).filter(audible)
  .label('drums.clap')

$: s(m('rd*8'))
  .bank('RolandTR909')
  .struct(m('~ x ~ x ~ x ~ x'))
  .velocity(m('<.75 1 .65 .9>'))
  .gain(drums.ride.vol.mul(tlOr('ride')))
  .hpf(700).lpf(drums.ride.cut)
  .decay(drums.ride.decay).sustain(0).release(0.2)
  .room(0.3).roomsize(7)
  .pan(0.4)
  .mask(gateOf('ride')).filter(audible)
  .label('drums.ride')

// ── SAW BASS (offbeat, ducked) ──────────────────────────────────
$: note(ROOTS)
  .s(m('sawtooth'))
  .struct(m('~ x x x ~ x x x ~ x x x ~ x x x'))
  .gain(bass.bass.vol.mul(tlOr('bass')))
  .shape(bass.bass.drive)
  .lpf(bass.bass.cut.mul(autoAt('bass.bass.cut'))).lpq(bass.bass.res)
  .lpenv(bass.bass.env).lpa(0.002).lpd(0.08)
  .decay(bass.bass.decay).sustain(0).release(0.04)
  .orbit(3)
  .mask(gateOf('bass')).filter(audible)
  .label('bass.bass')

// ── PAD ─────────────────────────────────────────────────────────
$: note(PAD)
  .s(m('sawtooth'))
  .add(note(-0.06))
  .attack(synths.pad.attack).release(2).sustain(0.75)
  .lpf(synths.pad.cut.mul(autoAt('synths.pad.cut'))).lpq(2)
  .gain(synths.pad.vol.mul(1).mul(tlOr('pad')))
  .room(0.55).roomsize(8)
  .orbit(2)
  .pan(0.45)
  .mask(gateOf('pad')).filter(audible)
  .label('synths.padA')

$: note(PAD)
  .s(m('sawtooth'))
  .add(note(0.06))
  .attack(synths.pad.attack).release(2).sustain(0.75)
  .lpf(synths.pad.cut.mul(autoAt('synths.pad.cut'))).lpq(2)
  .gain(synths.pad.vol.mul(1).mul(tlOr('pad')))
  .room(0.55).roomsize(8)
  .orbit(2)
  .pan(0.55)
  .mask(gateOf('pad')).filter(audible)
  .label('synths.padB')

// ── INTRO DRONE: slow low pad, long swell (intro/drift/outro) ────
$: note(PAD)
  .s(m('sawtooth'))
  .transpose(-12)
  .add(note(-0.04))
  .slow(2)
  .attack(synths.drone.attack).release(synths.drone.release).sustain(1)
  .lpf(synths.drone.cut).lpq(2)
  .gain(synths.drone.vol.mul(tlOr('drone')))
  .room(0.6).roomsize(9)
  .orbit(2)
  .pan(0.5)
  .mask(gateOf('drone')).filter(audible)
  .label('synths.drone')

// ── LEAD: 8-bar stepwise phrase (neighbour motion, no fifth leaps) ──
$: note(LEAD)
  .s(m('sawtooth'))
  .transpose(breakOct)
  .add(note(-0.05))
  .gain(synths.lead.vol.mul(1.35).mul(tlOr('lead')))
  .lpf(synths.lead.cut.mul(autoAt('synths.lead.cut'))).lpq(synths.lead.res)
  .attack(0.01)
  .decay(synths.lead.decay).sustain(0.25).release(0.15)
  .delay(0.4).delaytime(0.321).delayfeedback(0.3)
  .room(0.5).roomsize(7)
  .pan(0.46)
  .mask(gateOf('lead')).filter(audible)
  .label('synths.leadA')

$: note(LEAD)
  .s(m('sawtooth'))
  .transpose(breakOct)
  .add(note(0.05))
  .gain(synths.lead.vol.mul(1.35).mul(tlOr('lead')))
  .lpf(synths.lead.cut.mul(autoAt('synths.lead.cut'))).lpq(synths.lead.res)
  .attack(0.01)
  .decay(synths.lead.decay).sustain(0.25).release(0.15)
  .delay(0.4).delaytime(0.321).delayfeedback(0.3)
  .room(0.5).roomsize(7)
  .pan(0.54)
  .mask(gateOf('lead')).filter(audible)
  .label('synths.leadB')

$: note(AIR_A)
  .s(m('sawtooth'))
  .unison(2).detune(0.1)
  .gain(synths.air.vol.mul(tlOr('air')))
  .lpf(synths.air.cut.mul(autoAt('synths.air.cut'))).lpq(synths.air.res)
  .decay(synths.air.decay).sustain(0).release(0.2)
  .pan(sine.slow(8).range(0.1, 0.9))
  .delay(0.45).delaytime(0.321).delayfeedback(0.3)
  .room(0.5).roomsize(7)
  .mask(gateOf('air')).filter(audible)
  .label('synths.airA')

$: note(AIR_B)
  .s(m('sawtooth'))
  .unison(2).detune(0.14)
  .gain(synths.air.vol.mul(0.55).mul(tlOr('air')))
  .lpf(synths.air.cut.mul(autoAt('synths.air.cut'))).lpq(synths.air.res)
  .decay(synths.air.decay).sustain(0).release(0.2)
  .pan(sine.slow(11).range(0.9, 0.1))
  .delay(0.4).delaytime(0.321).delayfeedback(0.3)
  .room(0.5).roomsize(7)
  .mask(gateOf('air')).filter(audible)
  .label('synths.airB')

// ── ACID: 16th line, low cutoff, fat resonance ──────────────────
$: note(peakOn.pick([modeIdx.pick([ACID_A, ACID_B]), ACID_SAFE]))
  .s(m('sawtooth'))
  .gain(synths.acid.vol.mul(tlOr('acid')))
  .lpf(synths.acid.cut.mul(autoAt('synths.acid.cut')).mul(peakOff.add(peakOn.mul(0.72)))).lpq(synths.acid.q.mul(peakOff).add(peakOn.mul(8)))
  .lpenv(synths.acid.env).lpa(hard.mul(0.002).add(smooth.mul(0.01))).lpd(synths.acid.fdecay.mul(hard).add(smooth.mul(0.4)))
  .decay(synths.acid.decay.mul(hard).add(smooth.mul(0.35)))
  .sustain(smooth.mul(0.5))
  .release(smooth.mul(0.3))
  .room(0.2).roomsize(7)
  .pan(0.5)
  .mask(gateOf('acid')).filter(audible)
  .label('synths.acid')

// ── POWER STAB: fat fifth chord, offbeat, sidechained ───────────
$: note(STAB)
  .s(m('supersaw'))
  .unison(synths.stab.unison).detune(synths.stab.detune).spread(0.4)
  .struct(m('~ ~ x ~ ~ ~ x ~'))
  .gain(synths.stab.vol.mul(tlOr('stab')))
  .lpf(synths.stab.cut).lpq(synths.stab.res)
  .decay(synths.stab.decay).sustain(0).release(0.08)
  .orbit(2)
  .room(0.2).roomsize(8)
  .mask(gateOf('stab')).filter(audible)
  .label('synths.stab')

// ── BREAK ARP: 16th filtered pluck over the cluster ─────────────
$: note(BR_ARP)
  .s(m('square'))
  .ftype('24db')
  .gain(synths.brArp.vol.mul(tlOr('brArp')))
  .lpf(synths.brArp.cut.mul(autoAt('synths.brArp.cut'))).lpq(synths.brArp.res)
  .decay(synths.brArp.decay).sustain(0).release(0.08)
  .delay(synths.brArp.echo).delaytime(0.321).delayfeedback(0.3)
  .room(0.6).roomsize(7)
  .pan(0.5)
  .mask(gateOf('brArp')).filter(audible)
  .label('synths.brArp')

// ── GERMAN POEM: LibriVox Schiller, one phrase per 16 bars ─────
$: s(m('dePoem'))
  .struct(m('<x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~>'))
  .begin(fx.poem.begin).end(fx.poem.end)
  .speed(fx.poem.pitch)
  .gain(fx.poem.vol.mul(tlOr('poem')))
  .lpf(fx.poem.cut).lpq(1)
  .room(0.5).roomsize(7)
  .pan(sine.slow(16).range(0.3, 0.7))
  .mask(gateOf('poem')).filter(audible)
  .label('fx.poem')

// ── DARK BED ────────────────────────────────────────────────────
$: s(m('pink'))
  .slow(8)
  .attack(2).release(3)
  .gain(fx.dark.vol.mul(tlOr('dark')))
  .lpf(fx.dark.cut).lpq(1)
  .room(0.35).roomsize(7)
  .pan(0.5)
  .mask(gateOf('dark')).filter(audible)
  .label('fx.dark')

// ── RISER ───────────────────────────────────────────────────────
$: s(m('pink'))
  .slow(2)
  .attack(1.5).release(0.5)
  .gain(fx.riser.vol.mul(tlOr('riser')))
  .bpf(fx.riser.cut).bpq(fx.riser.res)
  .room(0.4).roomsize(7)
  .pan(0.5)
  .mask(gateOf('riser')).filter(audible)
  .label('fx.riser')
