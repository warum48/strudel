// idm · XENOLITH V3 · 144 BPM · C dorian / phrygian modal jazz · 88 bars
// Extended arc of XENOLITH V2 on the same palette: the original six sections
// plus CATHEDRAL (a drummerless break), REPRISE (the theme returns thin), APEX
// (full mutation) and a 4-bar OUTRO tail. The melodic cells grow from four bars
// to eight with written responses, and automation follows the longer curve.
// High-density dark jazz-IDM: Cm9/Abmaj9/Fm9/Dbmaj9 voicings (no dominant V7),
// frantic break-style micro-edits, polymetric FM bells & rubber, Squarepusher bass runs,
// hocketed chords, Euclidean micro-clicks, and 303 acid call-and-response.
setcpm(144 / 4)

if (typeof samples === 'function') {
  const CDN = 'https://cdn.jsdelivr.net/gh/tidalcycles/uzu-drumkit@main/'
  samples({
    bd: ['bd/11_bd_mot4i.wav'],
    hh: ['hh/10_hh_switchangel.wav'],
  }, CDN)
}

// ── switches / transport ─────────────────────────────────────────
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['dense', 'mutated'],
  },
}
const play = slider(1, 0, 2, 1)      // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 87, 1)  // HOLD snapshot bar
const mode = slider(0, 0, 1, 1)      // 0 dense, 1 mutated (LOOP mode)

// ── globals + mixer ──────────────────────────────────────────────
const verb = slider(0.32, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.68, 0, 1, 0.01),
      cut: slider(240, 50, 600, 10),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.48, 0, 1, 0.01),
      cut: slider(2800, 50, 9000, 50),
    },
    hat: {
      name: 'Hats & Dust',
      vol: slider(0.24, 0, 0.7, 0.01),
      cut: slider(5800, 50, 12000, 100),
    },
    clicks: {
      name: 'Glitch Clicks',
      vol: slider(0.20, 0, 0.6, 0.01),
      cut: slider(4800, 50, 12000, 100),
    },
    metal: {
      name: 'FM Metal',
      vol: slider(0.26, 0, 0.8, 0.01),
      fm: slider(7.5, 1, 16, 0.5),
    },
  },
  low: {
    name: 'Low End',
    sub: {
      name: 'Sub',
      vol: slider(0.60, 0, 1, 0.01),
      cut: slider(82, 50, 130, 1),
    },
    growl: {
      name: 'Neuro Growl',
      vol: slider(0.42, 0, 0.9, 0.01),
      cut: slider(540, 50, 2600, 20),
      fm: slider(2.2, 0, 8, 0.1),
    },
    rubber: {
      name: 'FM Fusion',
      vol: slider(0.36, 0, 0.8, 0.01),
      fm: slider(4.5, 0.5, 12, 0.1),
    },
  },
  synths: {
    name: 'Synths',
    acid: {
      name: '303 Acid',
      vol: slider(0.30, 0, 0.8, 0.01),
      cut: slider(480, 50, 3000, 20),
      res: slider(10, 2, 18, 0.5),
    },
    pad: {
      name: 'Jazz Rhodes',
      vol: slider(0.32, 0, 0.8, 0.01),
      cut: slider(1100, 50, 4200, 25),
    },
    bells: {
      name: 'FM Bells',
      vol: slider(0.22, 0, 0.7, 0.01),
      cut: slider(3600, 50, 9000, 50),
    },
    sweep: {
      name: 'Noise Choir',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(420, 50, 1800, 20),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(3.5, 1, 8, 0.5),
    },
  },
}
const { drums, low, synths, fx } = instruments

// ── form: AWAKEN(8) -> FRACTURE(8) -> DRILL(12) -> DRIFT(8) -> OVERDRIVE(12)
//          -> CATHEDRAL(8) -> REPRISE(8) -> APEX(12) -> DECAY(8) -> OUTRO(4) ──
const TIMELINE = [
  { at: 0, len: 8, name: 'AWAKEN', values: { mode: 0, kick: 0, snare: 0, hat: 1, clicks: 1, metal: 1, sub: 1, growl: 0, rubber: 1, acid: 0, pad: 1, bells: 1, sweep: 1 } },
  { at: 8, len: 8, name: 'FRACTURE', values: { mode: 0, kick: 1, snare: 1, hat: 1, clicks: 1, metal: 1, sub: 1, growl: 1, rubber: 1, acid: 0, pad: 1, bells: 1, sweep: 0 } },
  { at: 16, len: 12, name: 'DRILL', values: { mode: 0, kick: 1, snare: 1, hat: 1, clicks: 1, metal: 1, sub: 1, growl: 1, rubber: 1, acid: 1, pad: 1, bells: 1, sweep: 0 } },
  { at: 28, len: 8, name: 'DRIFT', values: { mode: 1, kick: 0, snare: 0, hat: 0, clicks: 1, metal: 1, sub: 1, growl: 0, rubber: 0, acid: 0, pad: 1, bells: 1, sweep: 1 } },
  { at: 36, len: 12, name: 'OVERDRIVE', values: { mode: 1, kick: 1, snare: 1, hat: 1, clicks: 1, metal: 1, sub: 1, growl: 1, rubber: 1, acid: 1, pad: 1, bells: 1, sweep: 1 } },
  { at: 48, len: 8, name: 'CATHEDRAL', values: { mode: 1, kick: 0, snare: 0, hat: 0, clicks: 1, metal: 1, sub: 0, growl: 0, rubber: 0, acid: 0, pad: 1, bells: 1, sweep: 1 } },
  { at: 56, len: 8, name: 'REPRISE', values: { mode: 0, kick: 1, snare: 1, hat: 1, clicks: 1, metal: 0, sub: 1, growl: 1, rubber: 1, acid: 1, pad: 1, bells: 1, sweep: 0 } },
  { at: 64, len: 12, name: 'APEX', values: { mode: 1, kick: 1, snare: 1, hat: 1, clicks: 1, metal: 1, sub: 1, growl: 1, rubber: 1, acid: 1, pad: 1, bells: 1, sweep: 1 } },
  { at: 76, len: 8, name: 'DECAY', values: { mode: 0, kick: 0, snare: 0, hat: 1, clicks: 1, metal: 0, sub: 1, growl: 0, rubber: 1, acid: 0, pad: 1, bells: 1, sweep: 1 } },
  { at: 84, len: 4, name: 'OUTRO', values: { mode: 0, kick: 0, snare: 0, hat: 0, clicks: 1, metal: 0, sub: 0, growl: 0, rubber: 0, acid: 0, pad: 1, bells: 1, sweep: 1 } },
]

// ── automation: evolving tension across 88 bars ──────────────────
const AUTOMATION = [
  { path: 'low.growl.cut', points: [[8, 0.7], [16, 1.1], [24, 2.0], [36, 1.2], [44, 2.5], [48, 0.6], [56, 1.3], [64, 2.6], [72, 1.8], [76, 0.7]] },
  { path: 'low.growl.fm', points: [[8, 0.6], [22, 1.4], [36, 1.1], [46, 2.0], [56, 1.2], [64, 1.7], [72, 1.3]] },
  { path: 'synths.acid.cut', points: [[16, 0.95], [18, 2.2], [20, 2.8], [36, 2.4], [40, 3.0], [48, 1.0], [56, 1.15], [58, 2.6], [64, 3.1], [76, 2.4], [84, 0.7]] },
  { path: 'synths.pad.cut', points: [[0, 0.65], [14, 1.1], [28, 1.65], [36, 1.2], [44, 1.8], [48, 0.9], [56, 1.3], [64, 2.0], [72, 1.4], [84, 0.5]] },
  { path: 'low.rubber.fm', points: [[0, 0.6], [12, 1.2], [24, 1.6], [36, 1.3], [46, 2.1], [48, 0.7], [56, 1.4], [64, 2.3], [72, 1.6], [84, 0.5]] },
]

// ── timeline + automation engine (native Strudel) ────────────────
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
const sectionValue = (key) => holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))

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

const modeIdx = autoSwitch('mode', mode).fmap((v) => Math.round(v))
const lfoSlow = sine.range(0, 1).slow(6)
const lfoFast = sine.range(0, 1).fast(1.25)

// ── KICK: syncopated breakbeat punch + rapid fills + ducking ─────
$: s('bd')
  .struct(modeIdx.pick([
    m('<[x ~ ~ x ~ x ~ [x x]] [x ~ x ~ ~ ~ x ~] [x ~ ~ x x ~ ~ [x x]] [x ~ x ~ ~ x [x x] ~]>'),
    m('<[x ~ x ~ ~ x ~ [x x]] [x x ~ ~ x ~ x ~] [x ~ ~ x ~ x [x x] ~] [x ~ x [x x] ~ x ~ x]>'),
  ]))
  .sometimesBy(0.22, (p) => p.ply(2))
  .lastOf(2, (p) => p.fast(2).sometimesBy(0.4, (x) => x.late(1 / 32)))
  .lpf(drums.kick.cut)
  .decay(0.31).sustain(0)
  .shape(0.32)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .duckorbit(2).duckdepth(0.46).duckattack(0.008)
  .mask(gateOf('kick'))
  .label('drums.kick')
  ._scope()

// ── SNARE: frantic drill-n-bass ghosts, ply, scramble & early ────
$: note(m('c2'))
  .s('triangle')
  .struct(modeIdx.pick([
    m('<[~ ~ x ~ x ~ [x x] ~ x ~ ~ x x ~ [x*3] ~] [~ ~ ~ ~ x ~ x ~ ~ x [x x] ~ x ~ [x x] ~]>'),
    m('<[~ x ~ x ~ [x x] x ~ ~ x ~ [x*3] x ~ [x*4] ~] [~ ~ x ~ x ~ [x*2] ~ x ~ x ~ [x*3] ~ [x*2] ~]>'),
  ]))
  .velocity(m('.32 1 .25 .9 .4 1 .28 .85'))
  .sometimesBy(0.32, (p) => p.early(1 / 64))
  .sometimesBy(0.18, (p) => p.ply(2))
  .lastOf(2, (p) => p.fast(2).scramble(4))
  .fm(8.5).fmh(2.37).fmdecay(0.075)
  .hpf(180).lpf(drums.snare.cut)
  .decay(0.12).sustain(0)
  .compressor('-18:12:8:.002:.03')
  .gain(drums.snare.vol.mul(tlOr('snare')))
  .room(verb.mul(0.32)).roomsize(fx.reverb.size)
  .mask(gateOf('snare'))
  .label('drums.snare')

// ── HATS & DUST: dense 16th/32nd shuffled hi-hats ────────────────
$: s('hh')
  .struct(modeIdx.pick([
    m('<[x*4 x*3 x*4 [x*6]] [x*3 x*4 x*2 x*6]>'),
    m('<[x*6 x*4 x*3 x*8] [x*4 x*6 x*4 x*4]>'),
  ]))
  .sometimesBy(0.3, (p) => p.early(1 / 64))
  .sometimesBy(0.2, (p) => p.fast(2))
  .scramble(4)
  .hpf(2600).lpf(drums.hat.cut)
  .decay(m('<0.018 0.032 0.015 0.055>')).sustain(0)
  .pan(rand.range(0.15, 0.85))
  .gain(drums.hat.vol.mul(tlOr('hat')))
  .mask(gateOf('hat'))
  .label('drums.hat')

// ── GLITCH CLICKS: Euclidean high-end micro-dust (zero worklets) ─
$: s('white')
  .struct(m('<x(11,16) x(13,16) x(9,16) [x(7,16) x*4]>'))
  .sometimesBy(0.35, (p) => p.ply(2))
  .hpf(drums.clicks.cut)
  .decay(0.014).sustain(0)
  .pan(rand.range(0.1, 0.9))
  .gain(drums.clicks.vol.mul(tlOr('clicks')))
  .mask(gateOf('clicks'))
  .label('drums.clicks')

// ── FM METAL PERC: polymetric 5/8 crushed hits + delay throws ────
$: note(m('<[c5 g5 eb5 bb4 f5] [f5 eb5 c5 bb4 g4]>'))
  .s('sine')
  .struct(modeIdx.pick([
    m('[x ~ x ~ x ~ ~ x]'),
    m('[x ~ x x ~ x ~ x]'),
  ]))
  .sometimesBy(0.25, (p) => p.fast(2))
  .fm(drums.metal.fm).fmh(2.73).fmdecay(0.055)
  .crush(9)
  .hpf(950)
  .decay(0.09).sustain(0)
  .pan(rand.range(0.15, 0.85))
  .gain(drums.metal.vol.mul(tlOr('metal')))
  .delay(0.38).delaytime(0.375).delayfeedback(0.45)
  .room(verb.mul(0.38)).roomsize(fx.reverb.size)
  .mask(gateOf('metal'))
  .label('drums.metal')

// ── SUB BASS: C dorian/phrygian weight matching jazz roots (orbit 2) ──
$: note(m('<[c1 ~ c1 ~ c1 ~ g1 ~] [ab0 ~ ab0 ~ eb1 ~ ab0 ~] [f1 ~ f1 ~ c1 ~ f1 ~] [db1 ~ db1 ~ ab0 ~ db1 ~] [c1 ~ eb1 ~ g1 ~ c1 ~] [ab0 ~ c1 ~ eb1 ~ ab0 ~] [f1 ~ ab1 ~ c2 ~ f1 ~] [db1 ~ f1 ~ ab0 ~ db1 ~]>'))
  .s('sine')
  .lpf(low.sub.cut)
  .attack(0.008).decay(0.32).sustain(0.65).release(0.15)
  .gain(low.sub.vol.mul(tlOr('sub')))
  .orbit(2)
  .mask(gateOf('sub'))
  .label('low.sub')

// ── NEURO GROWL: rhythmic gnarled FM sawtooth mid-bass ───────────
$: note(m('<[c2 ~ c2 g1 ~ c2 eb2 ~] [ab1 ~ ab1 eb2 ~ g1 ab1 ~] [f1 ~ c2 f2 ~ eb2 c2 ~] [db2 ~ ab1 db2 ~ c2 bb1 ~] [c2 eb2 g1 c2 ~ bb1 c2 ~] [ab1 c2 eb2 ~ ab1 g1 ~ eb2] [f1 ab1 c2 ~ f2 eb2 c2 ~] [db2 f2 ab1 c2 ~ bb1 db2 ~]>'))
  .s('sawtooth').unison(3).detune(lfoSlow.mul(0.22).add(0.14))
  .fm(low.growl.fm.mul(autoAt('low.growl.fm'))).fmh(0.5)
  .hpf(115).lpf(low.growl.cut.mul(autoAt('low.growl.cut'))).lpq(8)
  .attack(0.01).decay(0.22).sustain(0.4).release(0.1)
  .shape(0.42)
  .gain(low.growl.vol.mul(tlOr('growl')))
  .orbit(2)
  .mask(gateOf('growl'))
  .label('low.growl')

// ── FM FUSION: Squarepusher-style frantic chromatic/dorian runs ──
$: note(m('<[c2 eb2 f2 g2 bb2 c3 bb2 g2] [ab1 c2 eb2 g2 ab2 bb2 g2 eb2] [f2 g2 ab2 c3 eb3 c3 bb2 g2] [db2 f2 ab2 c3 eb3 db3 c3 bb1] [g2 bb2 c3 eb3 f3 g3 eb3 c3] [eb2 g2 ab2 c3 eb3 g3 ab3 g3] [c3 eb3 f3 ab3 c4 eb4 c4 ab3] [db3 eb3 f3 ab3 db4 c4 ab3 f3]>'))
  .s('triangle')
  .struct(modeIdx.pick([
    m('[x ~ x x ~ x x ~ x ~ x x ~ x ~ x]'),
    m('[x x ~ x x ~ x x ~ x x ~ x x x ~]'),
  ]))
  .lastOf(2, (p) => p.add(note(12)).sometimesBy(0.35, (x) => x.rev()))
  .fm(low.rubber.fm.mul(autoAt('low.rubber.fm')).add(lfoFast.mul(2.2)))
  .fmh(1.5).fmdecay(0.14).fm13(0.35)
  .lpf(1900).lpq(5)
  .attack(0.004).decay(0.14).sustain(0.08).release(0.06)
  .pan(sine.range(0.32, 0.68).slow(3))
  .gain(low.rubber.vol.mul(tlOr('rubber')))
  .delay(0.28).delaytime(0.25).delayfeedback(0.36)
  .room(verb.mul(0.28)).roomsize(fx.reverb.size)
  .mask(gateOf('rubber'))
  .label('low.rubber')

// ── 303 ACID: busy C-dorian/phrygian call-and-response with slide ─
$: note(m('<[c3 ~ eb3 g3 ~ bb3 c4 ~ g3 eb3 ~ c3 ~ g2 bb2 ~] [ab2 ~ c3 eb3 ~ g3 ab3 ~ eb3 c3 ~ ab2 ~ eb2 g2 ~] [f3 ~ ab3 c4 ~ eb4 c4 ~ ab3 f3 ~ c3 ~ eb3 g3 ~] [db3 ~ f3 ab3 ~ c4 eb4 ~ c4 ab3 ~ f3 ~ db3 eb3 ~] [c3 c3 eb3 ~ g3 ~ bb3 c4 ~ ~ g3 eb3 c3 ~ bb2 g2] [ab2 c3 ~ eb3 g3 ~ ab3 ~ bb3 ~ g3 eb3 c3 ~ ab2 ~] [f3 ~ f3 ab3 ~ c4 ~ eb4 c4 ab3 ~ f3 eb3 ~ c3 ~] [db3 ~ db3 f3 ~ ab3 c4 ~ eb4 ~ c4 ab3 f3 ~ db3 ~]>'))
  .s('sawtooth')
  .slide(m('0 0 0.12 0 0 0.14 0 0 0 0.12 0 0 0 0.14 0 0'))
  .ftype('ladder')
  .drive(0.5)
  .lpf(synths.acid.cut.mul(autoAt('synths.acid.cut')))
  .lpq(synths.acid.res)
  .fanchor(0).lpenv(3.2).lpa(0.004).lpd(0.16)
  .attack(0.003).decay(0.15).sustain(0).release(0.04)
  .gain(synths.acid.vol.mul(tlOr('acid')))
  .delay(0.32).delaytime(0.375).delayfeedback(0.42)
  .mask(gateOf('acid'))
  .label('synths.acid')
  ._pianoroll()

// ── JAZZ RHODES PAD: lush Cm9 -> Abmaj9 -> Fm9 -> Dbmaj9 (hocketed) ──
$: note(m('<[c3,eb3,g3,bb3,d4] [ab2,c3,eb3,g3,bb3] [f2,ab2,c3,eb3,g3] [db3,f3,ab3,c4,eb4] [eb3,g3,bb3,c4,d4] [c3,eb3,g3,bb3] [ab2,c3,eb3,g3] [f3,ab3,c4,eb4]>'))
  .s('sine')
  .struct(modeIdx.pick([
    m('<[x ~ ~ x ~ ~ x ~] [x ~ ~ ~ x ~ x ~]>'),
    m('<[x ~ x ~ ~ x ~ x] [x ~ ~ x x ~ ~ x]>'),
  ]))
  .fm(1.8).fmh(2).fmdecay(0.35)
  .hpf(160).lpf(synths.pad.cut.mul(autoAt('synths.pad.cut'))).lpq(2.5)
  .attack(0.04).decay(0.45).sustain(0.55).release(0.9)
  .pan(sine.range(0.35, 0.65).slow(5))
  .gain(synths.pad.vol.mul(tlOr('pad')))
  .delay(0.25).delaytime(0.375).delayfeedback(0.35)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .orbit(2)
  .mask(gateOf('pad'))
  .label('synths.pad')

// ── FM BELLS: 7-step polymetric jazz-extension arps in top register ─
$: note(m('<[c5 g5 bb5 d6 eb6 c6 bb5] [ab5 g5 eb5 c5 bb4 g4 eb5]>'))
  .s('sine')
  .struct(m('[x ~ x x ~ x x ~ x ~ x ~]'))
  .shuffle(5)
  .sometimesBy(0.3, (p) => p.add(note(12)))
  .fm(3.2).fmh(3).fmdecay(0.12)
  .hpf(600).lpf(synths.bells.cut)
  .decay(0.18).sustain(0).release(0.15)
  .pan(rand.range(0.2, 0.8))
  .gain(synths.bells.vol.mul(tlOr('bells')))
  .delay(0.4).delaytime(0.375).delayfeedback(0.48)
  .room(verb.mul(0.55)).roomsize(fx.reverb.size)
  .mask(gateOf('bells'))
  .label('synths.bells')

// ── NOISE CHOIR: resonant bandpass sweep from pink noise ─────────
$: s('pink').slow(4)
  .bpf(synths.sweep.cut).bpq(13).bpenv(3.5)
  .bpa(0.35).bpd(1.2).bps(0.25)
  .attack(0.4).decay(1.4).sustain(0.5).release(1.2)
  .pan(sine.range(0.2, 0.8).slow(7))
  .gain(synths.sweep.vol.mul(tlOr('sweep')))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .mask(gateOf('sweep'))
  .label('synths.sweep')
