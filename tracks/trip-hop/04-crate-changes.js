// CRATE CHANGES · jazzy breaks · 90 BPM half-time · Bb minor
// The eddyflux/crate sketch expanded into plain notes and a bar timeline:
// no chord()/voicing(), no mask/rarely/chunk puzzles — every event has a bar.
// Harmony: Bbm9 (4 bars) → Fm9 (4 bars), looped. The stochastic
// segment/rarely/chunk melody is frozen into two written 8-bar phrases.
// Sounds are the crate drums + GM Rhodes + GM acoustic bass from the sketch.
// @roots bb bb bb bb f f f f

setcps(.75) // 45 bars/min = 180 grid; heard as 90 BPM half-time

if (typeof samples === 'function') {
  samples('github:eddyflux/crate')
}

// ── transport ───────────────────────────────────────────────────
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {},
}
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 63, 1)

// ── mixer ───────────────────────────────────────────────────────
const verb = slider(0.42, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', vol: slider(0.6, 0, 1, 0.01), cut: slider(7000, 50, 14000, 100) },
    snare: { name: 'Snare', vol: slider(0.34, 0, 0.8, 0.01), cut: slider(8000, 50, 16000, 100) },
    rim: { name: 'Rim', vol: slider(0.16, 0, 0.6, 0.01) },
    hat: { name: 'Hat', vol: slider(0.16, 0, 0.5, 0.01), cut: slider(9000, 50, 16000, 100) },
    ride: { name: 'Ride', vol: slider(0.16, 0, 0.5, 0.01), cut: slider(8000, 50, 16000, 100) },
  },
  keys: {
    name: 'Keys',
    chords: { name: 'Rhodes chords', vol: slider(0.32, 0, 1.2, 0.01) },
    melodyA: { name: 'Melody A', vol: slider(0.5, 0, 1, 0.01), cut: slider(900, 50, 3000, 20), fm: slider(5, 0, 12, 0.1) },
    melodyB: { name: 'Melody B', vol: slider(0.5, 0, 1, 0.01), cut: slider(900, 50, 3000, 20), fm: slider(5, 0, 12, 0.1) },
  },
  low: {
    name: 'Low',
    bass: { name: 'Acoustic bass', vol: slider(0.85, 0, 1.2, 0.01) },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(4, 1, 8, 0.1) },
  },
}
const { drums, keys, low, fx } = instruments

// ── form: 64 bars ───────────────────────────────────────────────
const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { kick: 0, snare: 0, hat: 0, ride: 0, melodyA: 0, melodyB: 0 } },
  { bars: 8, name: 'VERSE', values: { kick: 1, snare: 1, hat: 1, ride: 0, melodyA: 0, melodyB: 0 } },
  { bars: 16, name: 'GROOVE', values: { kick: 1, snare: 1, hat: 1, ride: 0, melodyA: 1, melodyB: 0 } },
  { bars: 16, name: 'CLIMAX', values: { kick: 1, snare: 1, hat: 1, ride: 1, melodyA: 0, melodyB: 1 } },
  { bars: 16, name: 'OUTRO', values: { kick: 1, snare: 1, hat: 1, ride: 1, melodyA: 0, melodyB: 0 } },
]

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

// ── material: one bar per string, 16 steps per bar ──────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// Harmony, exactly the two voicings the loop produced.
const CHORDS = note(m('<[ab3,db4,f4,bb4,c5] [ab3,c4,eb4,f4,g4]>')).slow(4)

// Bass: root for three bars, then the second chord tone on 1 and 3.
const BASS = note(phrase([
  'bb1',
  'bb1',
  'bb1',
  'db2 db2',
  'f2',
  'f2',
  'f2',
  'ab2 ab2',
]))

// Kick: 8-bar phrase, syncopated on odd bars.
const KICK = phrase([
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])

// Hat: three bars of quarters, one bar of eighths; n picks the sample.
const HAT = n(phrase([
  '0 1 0 3',
  '0 1 0 3',
  '0 1 0 3',
  '0 1 0 3 0 1 0 3',
]))

// Snare + rim on beat 3; snare sample alternates 3 / 2 each bar.
const SNARE_N = m('<3 2>')

// Ride on beats 1 and 3; second hit alternates sample 1 / 2.
const RIDE = m('<[1 1] [1 2]>')

// Melody A — first 16 bars of the loop (Bbm9 | Fm9).
const MELODY_A = note(phrase([
  'bb3 ~ ~ ~ ~ ~ ab3 ~ ~ ~ ~ ~ f4 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ bb4 ~ ~ ~ ~ ~ c5 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ ab3 ~ bb3 ~ bb3 ~ c5 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ f4 ~ ~ ~ ~ ~ ab4 ~ ~ ~',
  'bb3 ~ ~ ~ ~ ~ ab3 ~ ~ ~ ~ ~ ab4 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ c5 ~ ~ ~ ~ ~ ab4 ~ ~ ~',
  'ab3 ~ ~ ~ ab3 ~ ~ ~ bb3 ~ bb3 ~ g4 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ ab3 ~ ~ ~ ~ ~ c5 ~ ~ g4',
]))

// Melody B — the second half of the loop, same chords, other contour.
const MELODY_B = note(phrase([
  'bb3 ~ ~ ~ ~ ~ ab3 ~ ~ ~ ~ ~ bb4 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ ab3 ~ bb3 ~ c5 ~ ~ ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ ab3 ~ ~ ~ ~ ~ c5 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ f4 ~ ~ ~ ~ ~ ab4 ~ ~ ~',
  'ab3 ~ ~ ~ ab3 ~ ~ ~ ~ ~ ~ ~ ab4 ~ ~ ~',
  'ab3 ~ ~ ~ ~ ~ c5 ~ ~ ~ ~ ~ ab4 ~ ~ ~',
  'bb3 ~ ~ ~ ab3 ~ ~ ~ ~ ~ ~ ~ g4 ~ ~ ~',
  'ab3 ~ ~ ~ ab3 ~ ~ ~ ~ ~ ~ ~ c5 ~ ~ g4',
]))

// ── lanes ───────────────────────────────────────────────────────

// RHODES — the loop's chord bed, 4 bars per voicing, all song long.
$: CHORDS.s('gm_epiano1:1')
  .gain(keys.chords.vol)
  .phaser(4)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .label('keys.chords')

// ACOUSTIC BASS — written out, no chord indexing.
$: BASS.s('gm_acoustic_bass')
  .gain(low.bass.vol)
  .label('low.bass')
  ._pianoroll()

// KICK
$: s('bd').struct(KICK).bank('crate')
  .gain(drums.kick.vol)
  .lpf(drums.kick.cut)
  .mask(gateOf('kick'))
  .label('drums.kick')
  ._scope()

// SNARE + RIM — both on beat 3, rim is the dry shadow.
$: stack(
  s('sd').n(SNARE_N).bank('crate')
    .gain(drums.snare.vol)
    .lpf(drums.snare.cut)
    .room(verb.mul(0.22)).roomsize(fx.reverb.size),
  s('rim').bank('crate')
    .gain(drums.rim.vol),
  )
  .struct(m('~ ~ x@2'))
  .mask(gateOf('snare'))
  .label('drums.snare')

// HAT
$: HAT.s('hh').bank('crate')
  .gain(drums.hat.vol)
  .lpf(drums.hat.cut)
  .mask(gateOf('hat'))
  .label('drums.hat')

// RIDE — enters only in CLIMAX.
$: s('rd').n(RIDE).bank('crate')
  .gain(drums.ride.vol.mul(0.5))
  .lpf(drums.ride.cut)
  .mask(gateOf('ride'))
  .label('drums.ride')

// MELODY A / B — same triangle + FM voice, split by section.
$: MELODY_A.s('triangle')
  .gain(keys.melodyA.vol)
  .fm(keys.melodyA.fm)
  .lpf(keys.melodyA.cut).lpq(5)
  .attack(0.005).decay(0.18).sustain(0.05).release(0.25)
  .shape(0.3).delay(0.25).delaytime(0.375).delayfeedback(0.3)
  .room(verb.mul(0.75)).roomsize(fx.reverb.size)
  .mask(gateOf('melodyA'))
  .label('keys.melodyA')
  ._pianoroll()

// MELODY B — same voice, second contour.
$: MELODY_B.s('triangle')
  .gain(keys.melodyB.vol)
  .fm(keys.melodyB.fm)
  .lpf(keys.melodyB.cut).lpq(5)
  .attack(0.005).decay(0.18).sustain(0.05).release(0.25)
  .shape(0.3).delay(0.25).delaytime(0.375).delayfeedback(0.3)
  .room(verb.mul(0.75)).roomsize(fx.reverb.size)
  .mask(gateOf('melodyB'))
  .label('keys.melodyB')
  ._pianoroll()
