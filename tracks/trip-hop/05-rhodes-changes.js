// RHODES CHANGES · acid jazz · 90 BPM half-time · C minor
// The crate-changes sound (eddyflux crate drums + GM Rhodes + GM acoustic
// bass) with new harmony and a new line. Every event has a bar: no chord()
// /voicing(), no stochastic melody — written phrases only.
// Harmony: Cm9 | Amaj9 | Fm11 | Ebmaj9, two bars each, looped. The Cm → Amaj
// move is a chromatic mediant, not a cadence: no dominant chords anywhere,
// the voicings just hang and return by step. Melody uses each chord's own
// mode (C minor hexatonic / A major pentatonic / F natural minor / Eb major)
// and lands on 3rds, 7ths and 9ths — Chick Corea register, motifs instead of
// scale runs.
// Head and solo are Rhodes (triangle body + octave tines, tremolo).
// @roots c c a a f f eb eb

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
const holdBar = slider(0, 0, 95, 1)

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
    chords: { name: 'Rhodes chords', vol: slider(0.32, 0, 1.2, 0.01), cut: slider(2400, 50, 8000, 50) },
    head: { name: 'Rhodes head', vol: slider(0.5, 0, 1, 0.01), cut: slider(1800, 50, 6000, 50) },
    soloA: { name: 'Rhodes solo A', vol: slider(0.5, 0, 1, 0.01), cut: slider(2200, 50, 7000, 50) },
    soloB: { name: 'Rhodes solo B', vol: slider(0.5, 0, 1, 0.01), cut: slider(2200, 50, 7000, 50) },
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

// ── form: 96 bars ───────────────────────────────────────────────
// Energy is density (layers, fills, cutoff), never a change of vol.
const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { kick: 0, snare: 0, hat: 0, ride: 0, rim: 0, head: 0, soloA: 0, soloB: 0 } },
  { bars: 8, name: 'VERSE', values: { kick: 1, snare: 0, hat: 1, ride: 0, rim: 0, head: 0, soloA: 0, soloB: 0 } },
  { bars: 8, name: 'GROOVE', values: { kick: 1, snare: 1, hat: 1, ride: 0, rim: 1, head: 0, soloA: 0, soloB: 0 } },
  { bars: 8, name: 'HEAD A', values: { kick: 1, snare: 1, hat: 1, ride: 0, rim: 1, head: 1, soloA: 0, soloB: 0 } },
  { bars: 8, name: 'HEAD B', values: { kick: 1, snare: 1, hat: 1, ride: 1, rim: 1, head: 1, soloA: 0, soloB: 0 } },
  { bars: 16, name: 'SOLO A', values: { kick: 1, snare: 1, hat: 1, ride: 1, rim: 1, head: 0, soloA: 1, soloB: 0 } },
  { bars: 8, name: 'BREAK', values: { kick: 0, snare: 0, hat: 1, ride: 0, rim: 1, head: 0, soloA: 1, soloB: 0 } },
  { bars: 16, name: 'SOLO B', values: { kick: 1, snare: 1, hat: 1, ride: 1, rim: 1, head: 0, soloA: 0, soloB: 1 } },
  { bars: 8, name: 'HEAD C', values: { kick: 1, snare: 1, hat: 1, ride: 1, rim: 1, head: 1, soloA: 0, soloB: 0 } },
  { bars: 8, name: 'OUTRO', values: { kick: 1, snare: 1, hat: 1, ride: 0, rim: 0, head: 0, soloA: 0, soloB: 0 } },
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

// ── automation: cutoffs open toward the solo climax ─────────────
// Native arrange of pure/saw.range — the panel only draws the points.
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)
const AUTOMATION = [
  { path: 'keys.chords.cut', points: [[0, 1], [24, 1], [40, 1.35], [64, 1.7], [80, 1.3], [96, 1]] },
  { path: 'keys.soloB.cut', points: [[0, 1], [64, 1], [80, 1.5], [88, 1.2], [96, 1]] },
  { path: 'drums.hat.cut', points: [[0, 1], [16, 1], [40, 1.3], [72, 1.6], [88, 1.2], [96, 1]] },
]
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
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

// ── material: one bar per string, 16 steps per bar ──────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// Harmony — two bars per voicing, jazz comping (1 / and-of-2 / and-of-4).
const PAD = phrase([
  '[eb3,g3,bb3,d4] ~ ~ ~ ~ ~ [eb3,g3,bb3,d4] ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ [eb3,g3,bb3,d4] ~ ~ ~ ~ ~ [eb3,g3,bb3,d4] ~',
  '[c#4,e4,g#4,b4] ~ ~ ~ ~ ~ [c#4,e4,g#4,b4] ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ [c#4,e4,g#4,b4] ~ ~ ~ ~ ~ [c#4,e4,g#4,b4] ~',
  '[ab3,c4,eb4,g4] ~ ~ ~ ~ ~ [ab3,c4,eb4,g4] ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ [ab3,c4,eb4,g4] ~ ~ ~ ~ ~ [ab3,c4,eb4,g4] ~',
  '[g3,bb3,d4,f4] ~ ~ ~ ~ ~ [g3,bb3,d4,f4] ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ [g3,bb3,d4,f4] ~ ~ ~ ~ ~ [g3,bb3,d4,f4] ~',
])

// Bass — two long notes a bar, counterpoint, not a walk from the tonic.
const BASS = phrase([
  'c2 ~ ~ ~ ~ ~ ~ ~ ~ ~ g1 ~ ~ ~ ~ ~',
  'c2 ~ ~ ~ ~ ~ bb1 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'a1 ~ ~ ~ ~ ~ ~ ~ ~ ~ e2 ~ ~ ~ ~ ~',
  'a1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ c#2 ~ ~ ~',
  'f2 ~ ~ ~ ~ ~ ~ ~ ~ ~ c2 ~ ~ ~ ~ ~',
  'f2 ~ ~ ~ ~ ~ ab1 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'eb2 ~ ~ ~ ~ ~ ~ ~ ~ ~ bb1 ~ ~ ~ ~ ~',
  'eb2 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ d2 ~ ~ ~',
])

// Kick: half-time, syncopated pickups on odd bars.
const KICK = phrase([
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
])

// Hat: swung 8ths (swingBy on the lane), doubled at phrase ends.
const HAT = phrase([
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 0 1 1',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~',
  '0 ~ 1 ~ 0 ~ 1 ~ 0 ~ 1 ~ 0 0 1 1',
])

// Ride: beats 1 and 3, the second hit alternates sample 1 / 2.
const RIDE = phrase([
  '1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ ~',
  '1 ~ ~ ~ ~ ~ ~ ~ 2 ~ ~ ~ ~ ~ ~ ~',
])

// Snare + rim on beat 3; snare sample alternates 3 / 2 each bar.
const SNARE_N = m('<3 2>')

// Head — the theme. Motif rises a fourth then answers a step lower.
// Landings are 3rds / 7ths / 9ths; every phrase ends on a chord tone.
const HEAD = phrase([
  'g4 ~ ~ ~ ~ ~ bb4 ~ ~ ~ c5 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ d5 ~ ~ ~ ~ ~ bb4 ~ ~ ~ ~ ~',
  'c#5 ~ ~ ~ ~ ~ b4 ~ ~ ~ ~ ~ g#4 ~ ~ ~',
  'e5 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'f4 ~ ~ ~ ~ ~ g4 ~ ~ ~ ~ ~ c5 ~ ~ ~',
  '~ ~ ~ ~ bb4 ~ ~ ~ ~ ~ g4 ~ ~ ~ ~ ~',
  'd5 ~ ~ ~ ~ ~ bb4 ~ ~ ~ ~ ~ g4 ~ ~ ~',
  'f4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ d4 ~',
])

// Solo A — the 3-up / 1-back cell: three notes climb, the next group starts
// one note back, then a rest and a descending answer.
const SOLO_A = phrase([
  'c5 d5 eb5 ~ ~ ~ d5 eb5 f5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ g5 ~ ~ f5 ~ ~ eb5 ~ ~ ~',
  'b4 c#5 e5 ~ ~ ~ c#5 e5 f#5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ g#5 ~ ~ f#5 ~ ~ e5 ~ ~ ~',
  'c5 eb5 f5 ~ ~ ~ eb5 f5 g5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ bb5 ~ ~ g5 ~ ~ f5 ~ ~ ~',
  'bb4 c5 d5 ~ ~ ~ c5 d5 f5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ g5 ~ ~ f5 ~ ~ d5 ~ ~ ~',
])

// Solo B — the climax phrase: a five-note burst, then it settles.
const SOLO_B = phrase([
  'c5 d5 eb5 f5 g5 ~ ~ ~ bb4 ~ ~ ~ c5 ~ ~ ~',
  '~ ~ eb5 d5 c5 bb4 ~ ~ g5 ~ ~ ~ ~ ~ ~ ~',
  'b4 c#5 e5 f#5 g#5 ~ ~ ~ e5 ~ ~ ~ f#5 ~ ~ ~',
  '~ ~ g#5 f#5 e5 c#5 ~ ~ b4 ~ ~ ~ ~ ~ ~ ~',
  'c5 eb5 f5 g5 bb5 ~ ~ ~ f5 ~ ~ ~ g5 ~ ~ ~',
  '~ ~ bb5 g5 f5 eb5 ~ ~ c5 ~ ~ ~ ~ ~ ~ ~',
  'bb4 c5 d5 f5 g5 ~ ~ ~ d5 ~ ~ ~ f5 ~ ~ ~',
  '~ ~ g5 f5 d5 c5 ~ ~ bb4 ~ ~ ~ ~ ~ ~ ~',
])

// ── lanes ───────────────────────────────────────────────────────

// RHODES CHORDS — the comping bed, two bars per voicing, all song long.
$: note(PAD).s('gm_epiano1')
  .gain(keys.chords.vol)
  .lpf(keys.chords.cut.mul(autoAt('keys.chords.cut')))
  .chorus(0.3)
  .attack(0.006).decay(1.2).sustain(0.22).release(1.6)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .label('keys.chords')

// ACOUSTIC BASS — written out, counterpoint, no walking bass.
$: note(BASS).s('gm_acoustic_bass')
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

// SNARE — beat 3, sample alternates 3 / 2 each bar.
$: s('sd').n(SNARE_N).bank('crate')
  .gain(drums.snare.vol)
  .lpf(drums.snare.cut)
  .room(verb.mul(0.22)).roomsize(fx.reverb.size)
  .struct(m('~ ~ x@2'))
  .mask(gateOf('snare'))
  .label('drums.snare')

// RIM — the dry shadow on beat 3; stays in the BREAK when the kit leaves.
$: s('rim').bank('crate')
  .gain(drums.rim.vol)
  .struct(m('~ ~ x@2'))
  .mask(gateOf('rim'))
  .label('drums.rim')

// HAT — swung 8ths.
$: s('hh').n(HAT).bank('crate')
  .gain(drums.hat.vol)
  .lpf(drums.hat.cut.mul(autoAt('drums.hat.cut')))
  .swingBy(0.14, 8)
  .mask(gateOf('hat'))
  .label('drums.hat')

// RIDE — enters with the head.
$: s('rd').n(RIDE).bank('crate')
  .gain(drums.ride.vol.mul(0.5))
  .lpf(drums.ride.cut)
  .mask(gateOf('ride'))
  .label('drums.ride')

// Rhodes voice for the line: triangle body, octave tines, tremolo + delay.
const rhodesLine = (pat, g, cut, hold) => stack(
  pat.s('triangle').gain(g).attack(0.004).decay(0.9).sustain(0.18).release(0.9),
  pat.ctranspose(12).s('sine').gain(g.mul(0.14)).attack(0.001).decay(0.18).sustain(0).release(0.1),
  )
  .clip(hold)
  .lpf(cut).lpq(1)
  .chorus(0.35)
  .tremolo(5).tremolodepth(0.22)
  .delay(0.2).delaytime(0.375).delayfeedback(0.28)

// HEAD — the theme, statement and return.
$: rhodesLine(note(HEAD), keys.head.vol, keys.head.cut, 1.2)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .mask(gateOf('head'))
  .label('keys.head')
  ._pianoroll()

// SOLO A — motif development over the first solo stretch and the break.
$: rhodesLine(note(SOLO_A), keys.soloA.vol, keys.soloA.cut, 1.1)
  .room(verb.mul(0.75)).roomsize(fx.reverb.size)
  .mask(gateOf('soloA'))
  .label('keys.soloA')
  ._pianoroll()

// SOLO B — the climax phrase, filter opens with the section.
$: rhodesLine(note(SOLO_B), keys.soloB.vol, keys.soloB.cut.mul(autoAt('keys.soloB.cut')), 1.1)
  .room(verb.mul(0.75)).roomsize(fx.reverb.size)
  .mask(gateOf('soloB'))
  .label('keys.soloB')
  ._pianoroll()
