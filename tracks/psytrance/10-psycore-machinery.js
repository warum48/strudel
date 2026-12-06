// psytrance · PSYCORE — MACHINERY · 200 BPM · 313 bars (~6:16)
// Hybrid kick with an audible body (909 + saturated speedcore sine), pierced
// 400 Hz bass over a clean G1 sub, acid riff, rave stabs, a dark drone, glitch
// and noise, FM siren, and rave shouts. Real break and half-time block; rate
// switch gives half/normal/double feel without changing BPM.
setcpm(200 / 4)

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

// @mutes muteDrums,muteBass,muteGlitch,muteSynths

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['roll', 'burst'],
    rate: ['half', 'normal', 'double'],
  },
}

const play = slider(1, 0, 2, 1)
const mode = slider(0, 0, 1, 1)
const rate = slider(1, 0, 2, 1)
const holdBar = slider(0, 0, 312, 1)
const verb = slider(0.22, 0, 0.6, 0.01)

const instruments = {
  drums: {
    kick: {
      name: 'Psy kick',
      mute: 'muteDrums',
      vol: slider(0.9, 0, 1, 0.01),
      tune: slider(1, 0.7, 1.4, 0.01),
      cut: slider(220, 50, 800, 5),
      shape: slider(0.45, 0, 0.9, 0.01),
      decay: slider(0.2, 0.06, 0.4, 0.005),
    },
    sat: {
      name: 'Speedcore kick',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 0.9, 0.01),
      penv: slider(30, 0, 48, 1),
      pdecay: slider(0.02, 0.005, 0.1, 0.002),
      body: slider(0.18, 0.06, 0.35, 0.005),
      cut: slider(150, 50, 400, 5),
      drive: slider(0.75, 0, 0.95, 0.01),
    },
    snare: {
      name: 'Noise snare',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 0.6, 0.01),
      cut: slider(6000, 50, 12000, 100),
      decay: slider(0.07, 0.015, 0.25, 0.005),
    },
    glitch: {
      name: 'Glitch',
      mute: 'muteGlitch',
      vol: slider(0.12, 0, 0.5, 0.01),
      cut: slider(8000, 50, 12000, 100),
      pitch: slider(1, 0.5, 1.5, 0.01),
    },
    noise: {
      name: 'Noise storm',
      mute: 'muteGlitch',
      vol: slider(0.07, 0, 0.35, 0.01),
      bp: slider(1200, 50, 8000, 50),
      q: slider(4, 0, 18, 0.5),
    },
  },
  bass: {
    pierce: {
      name: 'Pierced bass',
      mute: 'muteBass',
      vol: slider(0.24, 0, 0.8, 0.01),
      bp: slider(380, 50, 1200, 10),
      q: slider(8, 0, 18, 0.5),
      crush: slider(6, 1, 16, 1),
      drive: slider(0.55, 0, 0.9, 0.01),
      decay: slider(0.05, 0.015, 0.2, 0.005),
    },
    sub: {
      name: 'Clean sub',
      mute: 'muteBass',
      vol: slider(0.45, 0, 0.8, 0.01),
      cut: slider(60, 50, 80, 1),
      decay: slider(0.22, 0.05, 0.35, 0.005),
    },
  },
  synths: {
    acid: {
      name: 'Acid',
      mute: 'muteSynths',
      vol: slider(0.22, 0, 0.5, 0.01),
      cut: slider(140, 50, 900, 5),
      q: slider(4, 0, 15, 0.5),
      env: slider(4, 0, 8, 0.1),
      decay: slider(0.08, 0.02, 0.3, 0.005),
    },
    stab: {
      name: 'Rave stab',
      mute: 'muteSynths',
      vol: slider(0.3, 0, 0.6, 0.01),
      cut: slider(3000, 50, 9000, 50),
      unison: slider(3, 1, 5, 1),
      detune: slider(0.18, 0, 0.4, 0.01),
      decay: slider(0.09, 0.02, 0.3, 0.005),
      room: slider(0.25, 0, 0.8, 0.01),
    },
    pad: {
      name: 'Dark drone',
      mute: 'muteSynths',
      vol: slider(0.32, 0, 0.5, 0.01),
      cut: slider(320, 50, 2500, 10),
      unison: slider(3, 1, 5, 1),
      detune: slider(0.15, 0, 0.4, 0.01),
    },
    siren: {
      name: 'FM siren',
      mute: 'muteSynths',
      vol: slider(0.4, 0, 0.5, 0.01),
      fm: slider(8, 0.5, 20, 0.1),
      ratio: slider(3, 0.5, 8, 0.1),
      penv: slider(12, 0, 24, 1),
      vib: slider(6, 0, 12, 0.1),
      depth: slider(0.4, 0, 1, 0.01),
      decay: slider(0.4, 0.05, 1, 0.01),
      cut: slider(6000, 50, 12000, 100),
    },
    voice: {
      name: 'Rave shout',
      mute: 'muteSynths',
      vol: slider(0.45, 0, 0.6, 0.01),
      cut: slider(9000, 50, 12000, 100),
      pitch: slider(0.85, 0.6, 1.2, 0.01),
      echo: slider(0.25, 0, 0.8, 0.01),
    },
  },
}

const { drums, bass, synths } = instruments

// ── form: INTRO(24) -> BUILD(12) -> ROLL(32) -> BREAK(12) -> BURST(24)
//          -> SCREAM(32) -> HALF(16) -> THEME(32) -> GAP(1) -> DOUBLE(64)
//          -> RETURN(32) -> OUTRO(32) ──
const TIMELINE = [
  { at: 0, len: 24, name: 'INTRO', values: { kick: 0, bass: 0, snare: 0, glitch: 1, noise: 0, siren: 0, voice: 1, acid: 0, stab: 0, pad: 1, mode: 0, rate: 1 } },
  { at: 24, len: 12, name: 'BUILD', values: { kick: 1, bass: 1, snare: 0, glitch: 1, noise: 0, siren: 0, voice: 0, acid: 0, stab: 0, pad: 1, mode: 0, rate: 1 } },
  { at: 36, len: 32, name: 'ROLL', values: { kick: 1, bass: 1, snare: 0, glitch: 1, noise: 0, siren: 0, voice: 0, acid: 1, stab: 1, pad: 0, mode: 0, rate: 1 } },
  { at: 68, len: 12, name: 'BREAK', values: { kick: 0, bass: 0, snare: 0, glitch: 1, noise: 0, siren: 1, voice: 1, acid: 1, stab: 0, pad: 1, mode: 0, rate: 1 } },
  { at: 80, len: 24, name: 'BURST', values: { kick: 1, bass: 1, snare: 1, glitch: 1, noise: 1, siren: 0, voice: 0, acid: 1, stab: 1, pad: 0, mode: 1, rate: 1 } },
  { at: 104, len: 32, name: 'SCREAM', values: { kick: 1, bass: 1, snare: 1, glitch: 1, noise: 1, siren: 1, voice: 1, acid: 1, stab: 1, pad: 0, mode: 1, rate: 1 } },
  { at: 136, len: 16, name: 'HALF', values: { kick: 1, bass: 1, snare: 0, glitch: 0, noise: 0, siren: 0, voice: 0, acid: 0, stab: 0, pad: 1, mode: 0, rate: 0 } },
  { at: 152, len: 32, name: 'THEME', values: { kick: 1, bass: 1, snare: 1, glitch: 1, noise: 0, siren: 1, voice: 1, acid: 1, stab: 1, pad: 0, mode: 0, rate: 1 } },
  { at: 184, len: 1, name: 'GAP', values: { kick: 0, bass: 0, snare: 0, glitch: 0, noise: 0, siren: 0, voice: 0, acid: 0, stab: 0, pad: 0, mode: 0, rate: 1 } },
  { at: 185, len: 64, name: 'DOUBLE', values: { kick: 1, bass: 1, snare: 1, glitch: 1, noise: 1, siren: 1, voice: 1, acid: 1, stab: 1, pad: 0, mode: 1, rate: 2 } },
  { at: 249, len: 32, name: 'RETURN', values: { kick: 1, bass: 1, snare: 1, glitch: 1, noise: 0, siren: 1, voice: 1, acid: 1, stab: 1, pad: 0, mode: 0, rate: 1 } },
  { at: 281, len: 32, name: 'OUTRO', values: { kick: 1, bass: 1, snare: 0, glitch: 0, noise: 0, siren: 0, voice: 0, acid: 0, stab: 0, pad: 1, mode: 0, rate: 1 } },
]

// ── automation over 313 bars ────────────────────────────────────
const AUTOMATION = [
  { path: 'drums.kick.cut', points: [[0, 0.8], [36, 1], [80, 1.1], [104, 1.25], [136, 0.85], [152, 1.1], [185, 1.35], [249, 1.1], [281, 0.85]] },
  { path: 'bass.pierce.bp', points: [[0, 0.7], [36, 1], [68, 0.7], [80, 1.2], [104, 1.4], [136, 0.7], [152, 1.1], [185, 1.5], [249, 1.2], [281, 0.8]] },
  { path: 'synths.siren.fm', points: [[68, 0.6], [104, 1], [136, 1], [152, 1.2], [185, 1.6], [249, 1.2]] },
  { path: 'synths.pad.cut', points: [[0, 0.5], [24, 0.8], [68, 0.6], [104, 1], [136, 0.7], [152, 1], [185, 1.2], [281, 0.6]] },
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
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeIdx = autoSwitch('mode', mode).fmap((v) => Math.round(v))
const rateIdx = autoSwitch('rate', rate).fmap((v) => Math.round(v))
const rateMul = rateIdx.fmap((v) => (v === 0 ? 0.5 : v === 2 ? 2 : 1))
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
const kickPat = modeIdx.pick([m('x*4'), m('x*8')])
const snarePat = m('<[~ ~ x ~ ~ ~ x ~] [~ ~ x ~ ~ ~ x ~]>')
const glitchPat = modeIdx.pick([
  m('<x ~ ~ x ~ ~ x ~>'),
  m('<x x ~ x x ~ x x>'),
])
const ACID = note(m('<[g1 ~ g1 bb1 ~ g1 db2 ~] [g1 ~ g1 bb1 ~ g1 c2 ~]>'))

// ── HYBRID KICK + BODY ──────────────────────────────────────────
$: s(m('bd*4'))
  .bank('RolandTR909')
  .speed(drums.kick.tune)
  .struct(kickPat)
  .fast(rateMul)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .shape(drums.kick.shape)
  .lpf(drums.kick.cut.mul(autoAt('drums.kick.cut'))).lpq(1)
  .decay(drums.kick.decay).sustain(0)
  .mask(gateOf('kick')).filter(audible)
  .label('drums.kick')

$: note(m('g1*4'))
  .s(m('sine'))
  .penv(drums.sat.penv).pdecay(drums.sat.pdecay)
  .decay(drums.sat.body).sustain(0)
  .fast(rateMul)
  .shape(drums.sat.drive)
  .lpf(drums.sat.cut).lpq(2)
  .gain(drums.sat.vol.mul(tlOr('kick')))
  .mask(gateOf('kick')).filter(audible)
  .label('drums.sat')

// ── SNARE / GLITCH / NOISE ──────────────────────────────────────
$: s(m('white*8'))
  .struct(snarePat)
  .fast(rateMul)
  .sometimesBy(0.25, (p) => p.rev())
  .gain(drums.snare.vol.mul(tlOr('snare')))
  .hpf(1200).lpf(drums.snare.cut)
  .decay(drums.snare.decay).sustain(0)
  .mask(gateOf('snare')).filter(audible)
  .label('drums.snare')

$: s(m('speech'))
  .chop(16)
  .struct(glitchPat)
  .fast(rateMul)
  .sometimesBy(0.4, (p) => p.ply(3))
  .sometimesBy(0.3, (p) => p.rev())
  .speed(drums.glitch.pitch)
  .gain(drums.glitch.vol.mul(tlOr('glitch')))
  .lpf(drums.glitch.cut)
  .mask(gateOf('glitch')).filter(audible)
  .label('drums.glitch')

$: s(m('pink*32'))
  .bpf(rand.mul(drums.noise.bp).add(80)).bpq(drums.noise.q)
  .gain(drums.noise.vol.mul(tlOr('noise')))
  .decay(0.02).sustain(0)
  .mask(gateOf('noise')).filter(audible)
  .label('drums.noise')

// ── PIERCED BASS + CLEAN G1 SUB ─────────────────────────────────
$: note(m('<g1*16 g1*16 g2*16 g1*16>'))
  .s(m('sawtooth'))
  .fast(rateMul)
  .bpf(bass.pierce.bp.mul(autoAt('bass.pierce.bp'))).bpq(bass.pierce.q)
  .crush(bass.pierce.crush)
  .shape(bass.pierce.drive)
  .decay(bass.pierce.decay).sustain(0).release(0)
  .gain(bass.pierce.vol.mul(tlOr('bass')))
  .orbit(2)
  .mask(gateOf('bass')).filter(audible)
  .label('bass.pierce')

$: note(m('g1*4'))
  .s(m('sine'))
  .fast(rateMul)
  .lpf(bass.sub.cut).lpq(1)
  .decay(bass.sub.decay).sustain(0)
  .gain(bass.sub.vol.mul(tlOr('bass')))
  .orbit(2)
  .mask(gateOf('bass')).filter(audible)
  .label('bass.sub')

// ── ACID ────────────────────────────────────────────────────────
$: ACID
  .s(m('sawtooth'))
  .ftype('ladder')
  .lpf(synths.acid.cut).lpq(synths.acid.q)
  .lpenv(synths.acid.env).lpa(0.002).lpd(synths.acid.decay)
  .decay(synths.acid.decay).sustain(0).release(0.03)
  .distort(0.8)
  .gain(synths.acid.vol.mul(tlOr('acid')))
  .room(verb.mul(0.25)).roomsize(6)
  .mask(gateOf('acid')).filter(audible)
  .label('synths.acid')

// ── RAVE STAB / DARK DRONE / SIREN / SHOUT ──────────────────────
$: note(m('[g1,bb1,d2]'))
  .s(m('supersaw'))
  .unison(synths.stab.unison).detune(synths.stab.detune).spread(0.4)
  .struct(m('<x ~ ~ x ~ ~ x ~>'))
  .gain(synths.stab.vol.mul(tlOr('stab')))
  .lpf(synths.stab.cut).lpq(3)
  .decay(synths.stab.decay).sustain(0)
  .shape(0.5)
  .room(verb.mul(synths.stab.room)).roomsize(6)
  .mask(gateOf('stab')).filter(audible)
  .label('synths.stab')

$: note(m('<g1,d2>'))
  .s(m('supersaw'))
  .slow(2)
  .unison(synths.pad.unison).detune(synths.pad.detune).spread(0.4)
  .attack(2).release(2).sustain(0.8)
  .lpf(synths.pad.cut.mul(autoAt('synths.pad.cut'))).lpq(2)
  .gain(synths.pad.vol.mul(tlOr('pad')))
  .room(0.45).roomsize(8)
  .mask(gateOf('pad')).filter(audible)
  .label('synths.pad')

$: note(m('g4'))
  .s(m('sine'))
  .penv(synths.siren.penv).pdecay(0.06)
  .fm(synths.siren.fm.mul(autoAt('synths.siren.fm'))).fmh(synths.siren.ratio)
  .vib(synths.siren.vib).vibmod(synths.siren.depth)
  .sometimesBy(0.4, (p) => p.ply(2))
  .decay(synths.siren.decay).sustain(0)
  .lpf(synths.siren.cut).lpq(2)
  .room(verb.mul(0.4)).roomsize(6)
  .gain(synths.siren.vol.mul(tlOr('siren')))
  .mask(gateOf('siren')).filter(audible)
  .label('synths.siren')

$: s(m('rave'))
  .n(m('<0 1 0 2>'))
  .struct(m('<x ~ ~ ~ ~ ~ ~ ~>'))
  .speed(synths.voice.pitch)
  .gain(synths.voice.vol.mul(tlOr('voice')))
  .lpf(synths.voice.cut)
  .delay(synths.voice.echo).delaytime(0.15).delayfeedback(0.35)
  .room(verb.mul(0.3)).roomsize(6)
  .mask(gateOf('voice')).filter(audible)
  .label('synths.voice')
