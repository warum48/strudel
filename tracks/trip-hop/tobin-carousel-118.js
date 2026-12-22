// CAROUSEL · broken noir-jazz waltz · 3/4 · 118 BPM · E flat minor
// Early Amon Tobin approach: old breaks cut into slices and re-assembled, here
// into three beats a bar, so the 4/4 drummers keep tripping over themselves.
// A: Ebm9 | Bmaj9 | Abm11 | Emaj9 Bbm11      B: Gmaj9 | Ebm(maj9) | Cm11 | Amaj9
// No dominant cadences: the chords slide past each other.
// One cycle = one 3/4 bar = 12 sixteenths. 176 bars.

setcps(118 / 180)

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('github:eddyflux/crate')
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {},
}
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 175, 1)
const verb = slider(0.4, 0, 1, 0.01)

const instruments = {
  breaks: {
    name: 'Breaks',
    main: { name: 'Break A (New Orleans)', vol: slider(0.62, 0, 1.2, 0.01), cut: slider(9000, 50, 16000, 50) },
    second: { name: 'Break B (Squib)', vol: slider(0.55, 0, 1.2, 0.01), cut: slider(10000, 50, 16000, 50) },
    top: { name: 'Break C top (Sneakin)', vol: slider(0.3, 0, 1, 0.01), cut: slider(12000, 50, 16000, 50) },
    tape: { name: 'Tape stop', vol: slider(0.6, 0, 1.2, 0.01) },
  },
  kit: {
    name: 'Dusty hits',
    kick: { name: 'Kick', vol: slider(0.55, 0, 1, 0.01), cut: slider(2600, 50, 9000, 50) },
    snare: { name: 'Snare', vol: slider(0.3, 0, 0.8, 0.01) },
    rim: { name: 'Cross-rhythm stick', vol: slider(0.22, 0, 0.6, 0.01) },
    perc: { name: 'Glass and bottles', vol: slider(0.2, 0, 0.6, 0.01) },
    crackle: { name: 'Vinyl', vol: slider(0.12, 0, 0.5, 0.01) },
  },
  low: {
    name: 'Low',
    bass: { name: 'Upright', vol: slider(0.85, 0, 1.3, 0.01), cut: slider(900, 50, 3000, 10) },
    sub: { name: 'Sub', vol: slider(0.32, 0, 0.8, 0.01), cut: slider(160, 50, 400, 5) },
    bow: { name: 'Bowed drone', vol: slider(0.14, 0, 0.5, 0.01), cut: slider(340, 50, 1500, 10) },
  },
  keys: {
    name: 'Harmony',
    rev: { name: 'Reversed strings', vol: slider(0.13, 0, 0.4, 0.01), cut: slider(1500, 50, 6000, 50) },
    stab: { name: 'Old record keys', vol: slider(0.3, 0, 0.8, 0.01), cut: slider(1700, 50, 5000, 50) },
    vib: { name: 'Glass vibes', vol: slider(0.34, 0, 0.8, 0.01), cut: slider(3200, 50, 8000, 50) },
    lead: { name: 'Night voice', vol: slider(0.2, 0, 0.6, 0.01), cut: slider(1100, 50, 5000, 50) },
  },
}
const { breaks, kit, low, keys } = instruments

// ── form ────────────────────────────────────────────────────────
const S = (bars, name, on, bsec = 0) => {
  const values = { brk: 0, sq: 0, snk: 0, drm: 0, rim: 0, perc: 0, bass: 0, sub: 0, bow: 0, rev: 0, stab: 0, vib: 0, lead: 0, tape: 0, bsec }
  on.split(' ').forEach((k) => { values[k] = 1 })
  return { bars, name, values }
}
const TIMELINE = [
  S(16, 'FOG', 'rev bow perc'),
  S(16, 'STEPS', 'rev bass perc brk'),
  S(24, 'WALTZ', 'brk drm bass sub stab rev'),
  S(24, 'THEME', 'brk drm bass sub stab rev vib'),
  S(16, 'EMPTY ROOM', 'rev bow perc vib rim', 1),
  S(32, 'COLLISION', 'brk sq snk drm rim bass sub stab lead rev', 1),
  S(8, 'TAPE', 'tape bow perc rev'),
  S(24, 'RETURN', 'sq snk drm rim bass sub stab vib rev'),
  S(16, 'OUTRO', 'brk bass bow rev perc'),
]

const tlCurve = (key) => arrange(...TIMELINE.map((sec) => [sec.bars, pure(sec.values[key] ?? 0)]))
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
const gateOf = (key) => tlOr(key, pure(key === 'tape' ? 0 : 1)).fmap((v) => v > 0.001)
const inA = tlOr('bsec', pure(0)).fmap((v) => v < 0.5)
const inB = tlOr('bsec', pure(0)).fmap((v) => v > 0.5)

// ── filter automation (multipliers) ─────────────────────────────
const TL_TOTAL = 176
const AUTOMATION = [
  { path: 'breaks.main.cut', points: [[0, 0.12], [16, 0.12], [32, 0.7], [40, 1], [160, 1], [176, 0.1]] },
  { path: 'keys.rev.cut', points: [[0, 0.5], [32, 1], [96, 0.8], [112, 1], [144, 1.8], [160, 1], [176, 0.5]] },
  { path: 'keys.lead.cut', points: [[0, 1], [112, 0.8], [144, 2.2], [176, 1]] },
]
const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path).points
  const segs = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
  }
  const end = pts[pts.length - 1][0]
  if (end < TL_TOTAL) segs.push([TL_TOTAL - end, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const autoValueAt = (path, bar) => {
  const pts = AUTOMATION.find((a) => a.path === path).points
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (bar <= b) return va + ((vb - va) * (bar - a)) / (b - a)
  }
  return pts[pts.length - 1][1]
}
const autoAt = (path) =>
  autoCurve(path).mul(songGate).add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

// ── material: one string per bar, 12 steps ──────────────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// Break slicer. Each source is cut into 32 sixteenths. The number is the slice
// where playback starts, it runs until the next event. +100 = same slice reversed.
// Kicks / snares: New Orleans 0 10 18 26 / 4 12 20 29 · Squib 0 2 10 19 26 / 4 12 20 28
const chop = (name, speed, bars) =>
  phrase(bars).fmap((v) => {
    const n = Number(v)
    const rev = n >= 100
    const i = n % 100
    return { s: name, begin: rev ? 1 - (i + 1) / 32 : i / 32, speed: rev ? -speed : speed, clip: 1 }
  })

const BREAK_A = chop('neworleans', 1.014, [
  '0 _ _ _ 4 _ 10 _ _ 12 _ _',
  '0 _ 6 7 4 _ _ 18 _ 20 _ _',
  '0 _ _ _ 4 _ 10 _ _ 12 _ 14',
  '26 _ _ 29 _ _ 10 _ 4 4 _ 29',
  '0 _ _ _ 4 _ 10 _ _ 12 _ _',
  '18 _ 20 _ _ 0 _ _ 112 _ 4 _',
  '0 _ _ _ 20 _ _ 10 _ 12 _ _',
  '10 4 _ 10 12 _ 20 20 29 29 104 _',
])
const BREAK_B = chop('squib', 1.058, [
  '0 _ 2 _ 4 _ _ 10 _ 12 _ _',
  '19 _ _ 20 _ _ 2 _ 4 _ 28 _',
  '0 _ 2 _ 4 _ 14 _ 10 _ 12 _',
  '26 _ 28 _ _ 10 _ _ 20 20 128 _',
  '0 _ _ 10 _ _ 12 _ _ 19 _ _',
  '0 _ 2 3 4 _ _ 26 _ 28 _ _',
  '16 _ _ _ 20 _ 19 _ _ 12 _ 14',
  '10 _ 12 12 _ 10 28 28 28 28 112 _',
])
const BREAK_C = chop('sneakin', 1.236, [
  '0 _ 2 _ 4 _ 7 _ _ 10 _ 12',
  '16 _ _ 20 _ _ 23 _ _ 12 _ _',
  '0 _ 7 _ 4 _ 10 _ 26 _ 28 _',
  '16 _ 20 20 _ 23 _ 112 _ 28 28 28',
])

const KICK = phrase([
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x',
])
const SNARE = phrase([
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~',
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x',
])

// Upright: its own dotted line against the breaks, not a walk up the chord.
const BASS_A = phrase([
  'eb2 _ _ _ _ _ bb1 _ db2 _ _ _', 'eb2 _ ~ gb2 _ _ _ _ f2 _ bb1 _',
  'b1 _ _ _ _ _ gb2 _ bb2 _ _ _', 'b1 _ ~ db2 _ _ _ _ eb2 _ gb1 _',
  'ab1 _ _ _ _ _ eb2 _ gb2 _ _ _', 'ab1 _ ~ bb1 _ _ _ _ db2 _ eb2 _',
  'e2 _ _ _ _ _ b1 _ eb2 _ _ _', 'bb1 _ _ _ ab1 _ _ _ f2 _ db2 _',
])
const BASS_B = phrase([
  'g1 _ _ d2 _ _ gb2 _ _ _ a1 _', 'g1 _ _ _ ~ b1 _ _ d2 _ _ _',
  'eb2 _ _ bb1 _ _ d2 _ _ _ gb1 _', 'eb2 _ _ _ ~ f2 _ _ bb1 _ _ _',
  'c2 _ _ g1 _ _ bb1 _ _ _ d2 _', 'c2 _ _ _ ~ eb2 _ _ f2 _ _ _',
  'a1 _ _ e2 _ _ ab2 _ _ _ b1 _', 'a1 _ _ _ ~ db2 _ _ e2 _ _ _',
])

const CH_A = ['gb3,bb3,db4,f4', 'gb3,bb3,db4,f4', 'eb3,gb3,bb3,db4', 'eb3,gb3,bb3,db4',
  'b3,db4,gb4,bb4', 'b3,db4,gb4,bb4', 'ab3,b3,eb4,gb4', 'ab3,db4,eb4,f4']
const CH_B = ['b3,d4,gb4,a4', 'b3,d4,gb4,a4', 'gb3,bb3,d4,f4', 'gb3,bb3,d4,f4',
  'eb3,f3,bb3,d4', 'eb3,f3,bb3,d4', 'db4,e4,ab4,b4', 'db4,e4,ab4,b4']
const ROOT_A = m('<eb2 eb2 b1 b1 ab1 ab1 e2 bb1>')
const ROOT_B = m('<g1 g1 eb2 eb2 c2 c2 a1 a1>')
const pads = (ch) => phrase(ch.map((c) => '[' + c + ']'))
// stabs: the chord is re-cut each bar, like a needle dropped on the same record
const cuts = (ch) => phrase(ch.map((c, i) => {
  const k = '[' + c + ']'
  return [
    `~ ~ ~ ${k} ~ ~ ~ ~ ${k} _ ~ ~`,
    `~ ~ ~ ~ ~ ~ ${k} ~ ~ ~ ~ ~`,
    `~ ${k} ~ ~ ~ ~ ~ ${k} ~ ~ ~ ~`,
    `~ ~ ~ ${k} ~ ${k} ~ ~ ~ ~ ${k} ${k}`,
  ][i % 4]
}))

const VIB = phrase([
  'bb4 _ _ _ _ _ _ _ f5 _ _ _', '~ ~ db5 _ _ _ _ _ _ _ _ _',
  'db5 _ _ _ _ _ bb4 _ _ _ _ _', 'gb5 _ _ _ _ _ _ _ _ ~ ~ ~',
  'bb4 _ _ _ db5 _ _ _ gb5 _ _ _', 'eb5 _ _ _ _ _ _ _ _ _ ~ ~',
  'eb5 _ _ _ _ _ ab4 _ _ _ _ _', 'f5 _ _ _ _ _ db5 _ _ _ _ _',
])
const LEAD = phrase([
  '~ ~ ~ gb4 _ _ a4 _ _ _ _ _', 'b4 _ _ _ _ _ _ _ d5 _ _ _',
  '~ ~ ~ d5 _ _ bb4 _ _ _ _ _', 'f4 _ _ _ _ _ _ _ gb4 _ _ _',
  '~ ~ ~ eb4 _ _ g4 _ _ _ _ _', 'bb4 _ _ _ _ _ _ _ d5 _ _ _',
  '~ ~ ~ ab4 _ _ b4 _ _ _ _ _', 'db5 _ _ _ _ _ _ _ e4 _ _ _',
])

// ── lanes ───────────────────────────────────────────────────────
// BREAK A: the spine. Slow swing comes from the drummer himself.
$: BREAK_A.gain(breaks.main.vol)
  .lpf(breaks.main.cut.mul(autoAt('breaks.main.cut')))
  .hpf(45).attack(0.002).release(0.015)
  .room(verb.mul(0.2)).roomsize(3)
  .mask(gateOf('brk'))
  .label('breaks.main')
  ._scope()

// BREAK B: crunchier answer, slightly left.
$: BREAK_B.gain(breaks.second.vol)
  .lpf(breaks.second.cut).hpf(90).attack(0.002).release(0.015)
  .pan(0.4).crush(12)
  .mask(gateOf('sq'))
  .label('breaks.second')

// BREAK C: only its cymbals and ghosts, right side.
$: BREAK_C.gain(breaks.top.vol)
  .hpf(1800).lpf(breaks.top.cut).attack(0.002).release(0.01)
  .pan(0.7)
  .mask(gateOf('snk'))
  .label('breaks.top')

// TAPE: stutter that slows down over eight bars.
$: chop('squib', 1.058, ['0 0 0 0 4 4 4 4 12 12 12 12', '26 _ 26 _ 28 28 28 28 128 _ _ _'])
  .speed(saw.range(1.1, 0.42).slow(8))
  .gain(breaks.tape.vol).lpf(saw.range(9000, 600).slow(8))
  .delay(0.3).delaytime(0.381).delayfeedback(0.4)
  .mask(gateOf('tape'))
  .label('breaks.tape')

$: s('bd').bank('crate').n(3).struct(KICK)
  .gain(kit.kick.vol).lpf(kit.kick.cut)
  .mask(gateOf('drm'))
  .label('kit.kick')

$: s('sd').bank('crate').n(m('<2 2 2 4>')).struct(SNARE)
  .gain(kit.snare.vol).lpf(7000)
  .room(verb.mul(0.35)).roomsize(3)
  .mask(gateOf('drm'))
  .label('kit.snare')

// STICK: three against two, one hit per eight sixteenths.
$: s('rim').bank('crate').struct(m('x*3').slow(2))
  .gain(kit.rim.vol).pan(0.68)
  .delay(0.25).delaytime(0.254).delayfeedback(0.35)
  .mask(gateOf('rim'))
  .label('kit.rim')

$: s(m('<[~ ~ ~ ~ ~ bottle ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ glasstap ~] [~ metal ~ ~ ~ ~ ~ ~ bottle ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ glasstap ~ ~ ~ ~ bottle ~ ~ ~ bottle]>'))
  .n(m('<0 2 5 7 3 9 1>'))
  .speed(m('<1 0.75 1.5 -1 0.5 -0.75 1.25 1 0.66 -1.5 0.8>'))
  .gain(kit.perc.vol)
  .pan(sine.range(0.15, 0.85).slow(7))
  .hpf(300).room(verb.mul(0.9)).roomsize(6)
  .mask(gateOf('perc'))
  .label('kit.perc')

$: s('crackle').density(0.04).seg(1)
  .gain(kit.crackle.vol).hpf(900).lpf(7000)
  .label('kit.crackle')

// UPRIGHT + SUB
const bassLine = () => stack(note(BASS_A).mask(inA), note(BASS_B).mask(inB))

$: bassLine().s('gm_acoustic_bass')
  .gain(low.bass.vol).lpf(low.bass.cut).clip(0.96)
  .mask(gateOf('bass'))
  .label('low.bass')
  ._pianoroll()

$: bassLine().s('sine')
  .gain(low.sub.vol).lpf(low.sub.cut)
  .attack(0.012).decay(0.5).sustain(0.55).release(0.08).clip(0.9)
  .mask(gateOf('sub'))
  .label('low.sub')

$: stack(note(ROOT_A).mask(inA), note(ROOT_B).mask(inB))
  .s('sawtooth')
  .gain(low.bow.vol)
  .lpf(low.bow.cut.mul(sine.range(0.7, 1.4).slow(11))).lpq(4)
  .attack(0.5).sustain(1).release(0.6)
  .vib(4.2).vibmod(0.12)
  .mask(gateOf('bow'))
  .label('low.bow')

// REVERSED STRINGS: long swell, hard stop, so it reads as tape run backwards.
$: stack(note(pads(CH_A)).mask(inA), note(pads(CH_B)).mask(inB))
  .s('gm_string_ensemble_1')
  .gain(keys.rev.vol)
  .lpf(keys.rev.cut.mul(autoAt('keys.rev.cut')))
  .attack(1.25).decay(0.1).sustain(1).release(0.03).clip(0.97)
  .room(verb.mul(0.7)).roomsize(6)
  .mask(gateOf('rev'))
  .label('keys.rev')

// OLD RECORD KEYS: narrow band, a little broken.
$: stack(note(cuts(CH_A)).mask(inA), note(cuts(CH_B)).mask(inB))
  .s('gm_epiano1')
  .gain(keys.stab.vol)
  .hpf(380).lpf(keys.stab.cut).clip(0.85)
  .crush(11).pan(0.34)
  .room(verb.mul(0.45)).roomsize(3)
  .mask(gateOf('stab'))
  .label('keys.stab')

// GLASS VIBES: two partials and a slow motor.
$: stack(
  note(VIB).s('sine').attack(0.008).decay(1.6).sustain(0.15).release(1.2),
  note(VIB).add(note(24)).s('sine').gain(0.09).attack(0.002).decay(0.35).sustain(0).release(0.2),
)
  .mul(gain(keys.vib.vol))
  .lpf(keys.vib.cut)
  .tremolo(4.3).tremolodepth(0.45)
  .delay(0.32).delaytime(0.508).delayfeedback(0.36)
  .room(verb.mul(0.8)).roomsize(6)
  .mask(gateOf('vib'))
  .label('keys.vib')
  ._pianoroll()

// NIGHT VOICE: dark detuned line over the collision.
$: stack(note(LEAD).s('sawtooth'), note(LEAD).add(note(0.11)).s('square').gain(0.5))
  .mul(gain(keys.lead.vol))
  .lpf(keys.lead.cut.mul(autoAt('keys.lead.cut'))).lpq(5)
  .attack(0.07).decay(0.6).sustain(0.65).release(0.35)
  .vib(5).vibmod(0.16)
  .delay(0.3).delaytime(0.381).delayfeedback(0.4)
  .room(verb.mul(0.6)).roomsize(6)
  .mask(gateOf('lead'))
  .label('keys.lead')
  ._pianoroll()
