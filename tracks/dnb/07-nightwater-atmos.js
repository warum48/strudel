// NIGHTWATER · ATMOSPHERIC DnB · 170 BPM · D Dorian / Aeolian
// Good Looking / LTJ Bukem school, written from scratch.
//
// Taken from the sources (not copied):
//   · Good Looking / Bukem: jazz-fusion warmth (Lonnie Liston Smith, Roy Ayers),
//     slow pads that breathe at a quarter of the beat, a melody that is
//     sung rather than played, breaks mixed under the harmony, strings and
//     "nature" textures between drops.
//   · Liquid DnB guides: 170–174 BPM, pads HPF 200 Hz, Rhodes HPF 120 Hz,
//     dotted-8th delay, ghost snares on 2.5 / 4.5.
//   · Amen: jungle chop by transient, soft ghosts, swing held back.
//
// Differences from the existing tracks in this folder:
//   · break = the full `amen` loop (not Apache, not the 32-slice chop);
//   · bass = warm 808-style sine walk plus a soft pulse sub, no reese/mentasm;
//   · keys = a pulse-wave "glass" melody with a 3-vs-4 pulse, not FM Rhodes;
//   · a string bed of detuned triangles with a slow attack (the Bukem strings);
//   · the whole form lives in one TIMELINE with AUTOMATION on top.
//
// Harmony: Dm9 (bar 1–2) → Gm9 → Bbmaj9 → A7sus4 → Fmaj9 → C6/9 → Bbmaj9 → A7sus4.
// The lift to B natural (Dorian) happens only in the BREAK section.
// @roots d g bb a f c bb a

const BPM = 170
setcpm(BPM / 4) // one cycle = one 4/4 bar

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1)
const holdBar = slider(0, 0, 120, 1)
const verb = slider(0.5, 0, 1, 0.01)
const tape = slider(0.35, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    amen: {
      name: 'Amen loop',
      vol: slider(0.42, 0, 1, 0.01),
      cut: slider(6800, 50, 14000, 100),
      crush: slider(12, 4, 16, 0.5),
    },
    ghost: {
      name: 'Ghost snares',
      vol: slider(0.18, 0, 0.6, 0.01),
      cut: slider(5000, 50, 10000, 50),
    },
    kick: {
      name: 'Kick',
      vol: slider(0.36, 0, 1, 0.01),
      cut: slider(140, 50, 600, 10),
      decay: slider(0.22, 0.05, 0.6, 0.01),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(6500, 50, 14000, 100),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.1, 0, 0.5, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
  },
  low: {
    name: 'Low',
    walk: {
      name: '808 walk',
      vol: slider(0.7, 0, 1.4, 0.01),
      cut: slider(180, 50, 500, 10),
      drop: slider(0.7, 0, 2, 0.05),
      decay: slider(0.55, 0.1, 1.5, 0.01),
    },
    pulse: {
      name: 'Pulse sub',
      vol: slider(0.38, 0, 1, 0.01),
      cut: slider(320, 50, 1200, 10),
      width: slider(0.42, 0.1, 0.9, 0.01),
    },
  },
  keys: {
    name: 'Keys',
    glass: {
      name: 'Glass melody',
      vol: slider(0.3, 0, 0.8, 0.01),
      cut: slider(3800, 50, 9000, 50),
      width: slider(0.35, 0.1, 0.9, 0.01),
      echo: slider(0.36, 0, 0.8, 0.01),
    },
    stab: {
      name: 'Rhodes ghost',
      vol: slider(0.2, 0, 0.6, 0.01),
      cut: slider(2400, 50, 6000, 50),
    },
  },
  pads: {
    name: 'Pads',
    strings: {
      name: 'Strings',
      vol: slider(0.2, 0, 0.5, 0.01),
      cut: slider(1800, 50, 5000, 50),
      det: slider(0.12, 0, 0.5, 0.01),
    },
    fog: {
      name: 'Fog',
      vol: slider(0.14, 0, 0.4, 0.01),
      cut: slider(1100, 50, 4000, 50),
    },
  },
  atmos: {
    name: 'Atmos',
    wind: {
      name: 'Wind',
      vol: slider(0.08, 0, 0.3, 0.01),
      cut: slider(1200, 50, 6000, 50),
    },
    vinyl: {
      name: 'Vinyl',
      vol: slider(0.03, 0, 0.2, 0.01),
      cut: slider(2400, 50, 12000, 50),
    },
  },
  fx: {
    name: 'FX',
    reverb: {
      name: 'Hall',
      size: slider(7, 2, 10, 0.5),
    },
  },
}
const { drums, low, keys, pads, atmos, fx } = instruments

// ── form: 120 bars, relative lengths ────────────────────────────────
const TIMELINE = [
  { bars: 8,  name: 'DAWN',      values: { amen: 0, kick: 0, snare: 0, hat: 0, ghost: 0, walk: 0, pulse: 0, glass: 0, stab: 0, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 8,  name: 'PULSE',     values: { amen: 1, kick: 1, snare: 0, hat: 0, ghost: 0, walk: 1, pulse: 0, glass: 1, stab: 0, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 16, name: 'GROOVE',    values: { amen: 1, kick: 1, snare: 1, hat: 1, ghost: 1, walk: 1, pulse: 1, glass: 1, stab: 1, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 8,  name: 'BREAK',     values: { amen: 1, kick: 0, snare: 0, hat: 0, ghost: 1, walk: 0, pulse: 1, glass: 1, stab: 1, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 16, name: 'LIFT',      values: { amen: 1, kick: 1, snare: 1, hat: 1, ghost: 1, walk: 1, pulse: 1, glass: 1, stab: 1, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 8,  name: 'STILL',     values: { amen: 0, kick: 0, snare: 0, hat: 0, ghost: 0, walk: 0, pulse: 0, glass: 1, stab: 1, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 16, name: 'SURGE',     values: { amen: 1, kick: 1, snare: 1, hat: 1, ghost: 1, walk: 1, pulse: 1, glass: 1, stab: 1, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 8,  name: 'OPEN WATER', values: { amen: 1, kick: 1, snare: 1, hat: 0, ghost: 0, walk: 1, pulse: 0, glass: 1, stab: 0, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 16, name: 'FADE',      values: { amen: 0, kick: 0, snare: 0, hat: 0, ghost: 0, walk: 0, pulse: 0, glass: 1, stab: 0, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
  { bars: 8,  name: 'STILLNESS', values: { amen: 0, kick: 0, snare: 0, hat: 0, ghost: 0, walk: 0, pulse: 0, glass: 0, stab: 0, strings: 1, fog: 1, wind: 1, vinyl: 1 } },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const AUTOMATION = [
  { path: 'drums.amen.cut', points: [
    ['DAWN', 0, 0.6], ['PULSE', 0, 1], ['GROOVE', 0, 1.1], ['BREAK', 0, 0.55],
    ['LIFT', 0, 1.25], ['SURGE', 0, 1.3], ['OPEN WATER', 0, 0.8], ['FADE', 0, 0.5],
  ] },
  { path: 'keys.glass.cut', points: [
    ['DAWN', 0, 0.8], ['PULSE', 0, 1], ['BREAK', 0, 1.2], ['LIFT', 0, 1.1],
    ['STILL', 0, 0.8], ['SURGE', 0, 1.3], ['FADE', 0, 0.7],
  ] },
  { path: 'pads.fog.cut', points: [
    ['DAWN', 0, 0.7], ['GROOVE', 0, 1], ['STILL', 0, 1.4], ['SURGE', 0, 1.1],
    ['STILLNESS', 0, 0.6],
  ] },
  { path: 'fx.reverb.size', points: [
    ['DAWN', 0, 0.85], ['GROOVE', 0, 1], ['BREAK', 0, 1.25], ['LIFT', 0, 1.1],
    ['STILL', 0, 1.35], ['FADE', 0, 1.4], ['STILLNESS', 0, 1.5],
  ] },
]

// ── timeline machinery (same convention as 00-jazzy-breaks) ─────────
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
const sectionValue = (key) =>
  holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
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
const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ── form-level helpers ──────────────────────────────────────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// Pad chords: static Dm9 / Gm9 / Bbmaj9 / A7sus4 / Fmaj9 / C6/9 / Bbmaj9 / A7sus4.
const CHORDS = phrase([
  '[d3,f3,a3,c4,e4]',
  '[g2,bb2,d3,f3,a3]',
  '[bb2,d3,f3,a3,c4]',
  '[a2,d3,e3,g3]',
  '[f3,a3,c4,e4,g4]',
  '[c3,e3,g3,a3,d4]',
  '[bb2,d3,f3,a3,c4]',
  '[a2,d3,e3,g3]',
])

// Walking sub: one root on the bar + one passing note on the and of 2.
const WALK = phrase([
  'd1 ~ ~ ~ ~ ~ ~ ~ a1 ~ ~ ~ ~ ~ ~ ~',
  'g1 ~ ~ ~ ~ ~ ~ ~ f#1 ~ ~ ~ ~ ~ ~ ~',
  'bb1 ~ ~ ~ ~ ~ ~ ~ a1 ~ ~ ~ ~ ~ ~ ~',
  'a1 ~ ~ ~ ~ ~ ~ ~ e1 ~ ~ ~ ~ ~ ~ ~',
  'f1 ~ ~ ~ ~ ~ ~ ~ g1 ~ ~ ~ ~ ~ ~ ~',
  'c2 ~ ~ ~ ~ ~ ~ ~ g1 ~ ~ ~ ~ ~ ~ ~',
  'bb1 ~ ~ ~ ~ ~ ~ ~ d2 ~ ~ ~ ~ ~ ~ ~',
  'a1 ~ ~ ~ ~ ~ ~ ~ e1 ~ ~ ~ ~ ~ ~ ~',
])

// Pulse sub: 3-vs-4 polyrhythm against the Amen, sustained under the chords.
const PULSE = phrase([
  'd2 ~ ~ d2 ~ ~ d2 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'g1 ~ g1 ~ ~ g1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'bb1 ~ ~ bb1 ~ ~ bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'a1 ~ a1 ~ ~ a1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'f1 ~ ~ f1 ~ ~ f1 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'c2 ~ ~ c2 ~ ~ c2 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'bb1 ~ ~ bb1 ~ ~ bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'a1 ~ ~ a1 ~ ~ a1 ~ ~ ~ ~ ~ ~ ~ ~ ~',
])

// Glass melody: a sung line, long gaps, notes in the chord tones. The
// Dorian B appears only in the BREAK / LIFT, through the bar-2 lines.
const GLASS = phrase([
  '~ ~ a4 ~ ~ ~ d5 ~ ~ ~ ~ ~ f5 ~ ~ ~',
  '~ g4 ~ ~ bb4 ~ ~ ~ ~ d5 ~ ~ ~ ~ ~ ~',
  '~ ~ d5 ~ f5 ~ ~ ~ ~ ~ a5 ~ ~ ~ ~ ~',
  '~ e5 ~ ~ ~ a4 ~ ~ ~ c5 ~ ~ ~ ~ e5 ~',
  '~ ~ ~ f5 ~ ~ ~ a5 ~ ~ c6 ~ ~ ~ ~ ~',
  '~ ~ c5 ~ ~ e5 ~ ~ ~ g5 ~ ~ ~ ~ ~ ~',
  '~ ~ bb4 ~ ~ d5 ~ ~ ~ ~ f5 ~ ~ ~ ~ ~',
  '~ ~ a4 ~ ~ c5 ~ ~ e5 ~ ~ ~ ~ ~ ~ ~',
])

// Rhodes ghost: one note per bar, as a wet answer under the melody.
const GHOST = phrase([
  'd3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'g3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'bb3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'a3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'f3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'c4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'bb3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'a3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])

// Amen slices: 16 slots per bar, the standard "half-time edit" at 8 slots.
const AMEN_MAIN = m('0 ~ ~ ~ 4 ~ ~ ~ 8 ~ ~ ~ 12 ~ ~ ~')
const AMEN_GHOST = m('~ ~ ~ 2 ~ ~ 6 ~ ~ ~ 10 ~ ~ 14 ~ ~')

// ── lanes ───────────────────────────────────────────────────────────

// STRINGS — detuned triangles, very slow attack: the Bukem-style sustained air.
$: note(CHORDS).s('triangle').unison(3).detune(pads.strings.det)
  .gain(pads.strings.vol.mul(tlOr('strings')))
  .lpf(pads.strings.cut.mul(autoAt('keys.glass.cut')))
  .hpf(200)
  .attack(2.4).decay(1).sustain(0.8).release(5)
  .chorus(0.4)
  .room(verb.mul(0.8)).roomsize(fx.reverb.size.mul(autoAt('fx.reverb.size')))
  .mask(gateOf('strings'))
  .filter(audible)

// FOG — a second, low-passed sine chord bed, slower than the strings.
$: note(CHORDS).s('sine').ctranspose(12)
  .gain(pads.fog.vol.mul(tlOr('fog')))
  .lpf(pads.fog.cut.mul(autoAt('pads.fog.cut')))
  .hpf(260)
  .attack(3.2).release(5)
  .room(verb.mul(0.6)).roomsize(fx.reverb.size.mul(autoAt('fx.reverb.size')))
  .mask(gateOf('fog'))
  .filter(audible)

// 808 WALK — warm sine walk; pitch drop gives the thud.
$: note(WALK).s('sine')
  .gain(low.walk.vol.mul(tlOr('walk')))
  .lpf(low.walk.cut)
  .penv(low.walk.drop).panchor(0).pdecay(0.1).psustain(0)
  .decay(low.walk.decay).sustain(0.5).release(0.25)
  .hpf(35)
  .orbit(2)
  .mask(gateOf('walk'))
  .filter(audible)

// PULSE SUB — soft pulse wave under the bar; the 3-vs-4 against the Amen.
$: note(PULSE).s('pulse').pw(low.pulse.width)
  .gain(low.pulse.vol.mul(tlOr('pulse')))
  .lpf(low.pulse.cut)
  .attack(0.02).decay(0.4).sustain(0.5).release(0.2)
  .hpf(40)
  .orbit(2)
  .mask(gateOf('pulse'))
  .filter(audible)

// AMEN — the full loop, sliced only by the main slot grid.
$: s(m('amen:0/4')).fit().slice(16, AMEN_MAIN).cut(1)
  .gain(drums.amen.vol.mul(tlOr('amen')))
  .lpf(drums.amen.cut.mul(autoAt('drums.amen.cut')))
  .hpf(50)
  .crush(drums.amen.crush)
  .room(0.18).roomsize(fx.reverb.size)
  .mask(gateOf('amen'))
  .filter(audible)

// GHOST SNARES — off-beat ghosts from the same break, cut group 2.
$: s(m('amen:1/4')).fit().slice(16, AMEN_GHOST).cut(2)
  .gain(drums.ghost.vol.mul(tlOr('ghost')))
  .lpf(drums.ghost.cut)
  .hpf(160)
  .mask(gateOf('ghost'))
  .filter(audible)

// KICK — 909-style pitched down a little, kicks on 1 and the and of 3.
$: s('bd').struct(m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'))
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .lpf(drums.kick.cut).lpq(1)
  .decay(drums.kick.decay).sustain(0).release(0.06)
  .duckorbit(2).duckdepth(0.5).duckattack(0.012)
  .mask(gateOf('kick'))
  .filter(audible)

// SNARE — backbeat on 2 and 4 (in 16ths: 4 and 12).
$: s('sd:1').struct(m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'))
  .gain(drums.snare.vol.mul(tlOr('snare')))
  .lpf(drums.snare.cut).hpf(180)
  .room(verb.mul(0.2)).roomsize(fx.reverb.size)
  .mask(gateOf('snare'))
  .filter(audible)

// HATS — soft 16ths, low in the mix: the shimmer is the pad's business.
$: s('hh').struct(m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'))
  .gain(drums.hat.vol.mul(m('[1 .5 .7 .5]*4')).mul(tlOr('hat')))
  .lpf(drums.hat.cut).hpf(6000)
  .swingBy(0.12, 16)
  .mask(gateOf('hat'))
  .filter(audible)

// RHODES GHOST — one wet note per bar, mono-pan, gentle echo.
$: note(GHOST).s('sine').fm(1.2).fmh(1.01)
  .gain(keys.stab.vol.mul(tlOr('stab')))
  .lpf(keys.stab.cut).hpf(120)
  .attack(0.004).decay(0.9).sustain(0).release(1.2)
  .delay(0.25).delaytime(0.353).delayfeedback(0.4)
  .room(verb.mul(0.85)).roomsize(fx.reverb.size)
  .mask(gateOf('stab'))
  .filter(audible)

// GLASS MELODY — pulse wave with a 3-vs-4 pulse, sung rather than played.
$: note(GLASS).s('pulse').pw(keys.glass.width)
  .gain(keys.glass.vol.mul(tlOr('glass')))
  .lpf(keys.glass.cut.mul(autoAt('keys.glass.cut'))).lpq(2)
  .attack(0.06).decay(0.6).sustain(0.35).release(1.4)
  .lpenv(1.2).lpa(0.02).lpd(0.4).lpsustain(0.3)
  .delay(keys.glass.echo).delaytime(0.353).delayfeedback(0.42)
  .room(verb).roomsize(fx.reverb.size.mul(autoAt('fx.reverb.size')))
  .pan(sine.slow(8).range(0.35, 0.65))
  .orbit(3)
  .mask(gateOf('glass'))
  .filter(audible)

// WIND — band-passed noise drifting across the stereo field.
$: s('white').slow(4)
  .gain(atmos.wind.vol.mul(tlOr('wind')))
  .bpf(atmos.wind.cut).bpq(4)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .pan(sine.slow(16).range(0.25, 0.75))
  .mask(gateOf('wind'))
  .filter(audible)

// VINYL — the tape bed under the whole piece.
$: s('crackle')
  .gain(atmos.vinyl.vol.mul(tape).mul(tlOr('vinyl')))
  .hpf(1200).lpf(atmos.vinyl.cut)
  .room(0.15)
  .mask(gateOf('vinyl'))
  .filter(audible)
