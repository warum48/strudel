// IDM · ODD COMFORT · 126 BPM · Eb major
// Warm Warp-flavoured melodic IDM: maj9 pads, a 7-note bell motif drifting
// over 4/4, broken drums, a melodic bass and dub delay. Plaid-style: the
// harmony is soft, the rhythm is not. Guide: docs/idm/README.en.md.
setcpm(126 / 4)

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

// ── switches / transport ─────────────────────────────────────────
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['loose', 'tight'],
  },
}
const play = slider(1, 0, 2, 1)     // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 71, 1) // HOLD snapshot bar
const mode = slider(0, 0, 1, 1)     // 0 loose, 1 tight

// ── globals + mixer ──────────────────────────────────────────────
const verb = slider(0.26, 0, 0.8, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.48, 0, 1, 0.01),
      cut: slider(180, 50, 500, 5),
      shape: slider(0.22, 0, 0.6, 0.01),
      decay: slider(0.28, 0.05, 0.6, 0.01),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.30, 0, 1, 0.01),
      cut: slider(4800, 50, 12000, 50),
      decay: slider(0.14, 0.03, 0.4, 0.01),
    },
    hats: {
      name: 'Hats',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(9000, 50, 16000, 100),
      swing: slider(0.05, 0, 0.2, 0.01),
      decay: slider(0.04, 0.01, 0.2, 0.005),
    },
    ticks: {
      name: 'Micro Ticks',
      vol: slider(0.09, 0, 0.4, 0.01),
      cut: slider(6500, 50, 14000, 100),
    },
    texture: {
      name: 'Vinyl Dust',
      vol: slider(0.035, 0, 0.2, 0.005),
      cut: slider(3600, 50, 10000, 100),
    },
  },
  bass: {
    name: 'Bass',
    sub: {
      name: 'Sub',
      vol: slider(0.23, 0, 1, 0.01),
      cut: slider(72, 40, 100, 1),
      decay: slider(0.34, 0.08, 1, 0.01),
    },
    mid: {
      name: 'Rubber Bass',
      vol: slider(0.20, 0, 0.8, 0.01),
      cut: slider(420, 50, 1800, 10),
      fm: slider(2.4, 0, 8, 0.1),
    },
  },
  keys: {
    name: 'Keys',
    pad: {
      name: 'Warm Pad',
      vol: slider(0.18, 0, 0.8, 0.01),
      cut: slider(1300, 50, 5000, 25),
      res: slider(2.5, 0.3, 12, 0.1),
    },
    bells: {
      name: 'Glass Bells',
      vol: slider(0.19, 0, 0.8, 0.01),
      cut: slider(3800, 50, 9000, 50),
      fm: slider(2.8, 0.5, 12, 0.1),
      fmh: slider(3.01, 0.5, 12, 0.01),
      fmdecay: slider(0.16, 0.02, 1, 0.01),
    },
    lead: {
      name: 'Lead',
      vol: slider(0.20, 0, 0.8, 0.01),
      cut: slider(1600, 50, 6000, 25),
      res: slider(6, 0.5, 18, 0.5),
    },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(3.5, 1, 8, 0.5) },
    delay: {
      name: 'Delay',
      send: slider(0.30, 0, 1, 0.01),
      time: slider(0.375, 0.125, 0.5, 0.0625),
      feedback: slider(0.42, 0, 0.8, 0.01),
    },
  },
}
const { drums, bass, keys, fx } = instruments

// ── form (72 bars) ───────────────────────────────────────────────
// INTRO(8) → GATHER(8) → MAIN(16) → BREAK(8) → LIFT(16) → DRIFT(8) → OUTRO(8)
const TIMELINE = [
  { at: 0, len: 8, name: 'INTRO', values: { pad: 1, bells: 1, lead: 0, texture: 1, kick: 0, snare: 0, hats: 0, ticks: 0, sub: 0, mid: 0 } },
  { at: 8, len: 8, name: 'GATHER', values: { pad: 1, bells: 1, lead: 0, texture: 1, kick: 0, snare: 0, hats: 1, ticks: 1, sub: 1, mid: 0 } },
  { at: 16, len: 16, name: 'MAIN', values: { pad: 1, bells: 1, lead: 0, texture: 1, kick: 1, snare: 1, hats: 1, ticks: 1, sub: 1, mid: 1 } },
  { at: 32, len: 8, name: 'BREAK', values: { pad: 1, bells: 1, lead: 0, texture: 1, kick: 0, snare: 0, hats: 0, ticks: 1, sub: 0, mid: 0 } },
  { at: 40, len: 16, name: 'LIFT', values: { pad: 1, bells: 1, lead: 1, texture: 1, kick: 1, snare: 1, hats: 1, ticks: 1, sub: 1, mid: 1 } },
  { at: 56, len: 8, name: 'DRIFT', values: { pad: 1, bells: 1, lead: 0, texture: 1, kick: 1, snare: 0, hats: 1, ticks: 1, sub: 1, mid: 0 } },
  { at: 64, len: 8, name: 'OUTRO', values: { pad: 1, bells: 1, lead: 0, texture: 1, kick: 0, snare: 0, hats: 0, ticks: 0, sub: 0, mid: 0 } },
]

// ── automation: slow filter weather across the song ─────────────
const AUTOMATION = [
  { path: 'keys.pad.cut', points: [[0, 0.45], [8, 0.6], [16, 0.9], [24, 1.1], [32, 0.55], [40, 1.2], [48, 1.6], [56, 0.9], [64, 0.5], [72, 0.4]] },
  { path: 'keys.bells.cut', points: [[0, 0.7], [16, 1], [32, 0.6], [40, 1.2], [56, 1], [72, 0.6]] },
  { path: 'bass.mid.cut', points: [[8, 0.7], [16, 1], [32, 0.5], [40, 1.3], [48, 1.6], [56, 1], [72, 0.6]] },
  { path: 'keys.lead.cut', points: [[40, 0.9], [44, 1.4], [48, 1.8], [52, 1.2], [56, 0.8]] },
  { path: 'fx.delay.feedback', points: [[0, 0.8], [32, 1], [40, 1.2], [56, 0.9], [72, 0.7]] },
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

const modeIdx = mode.fmap((v) => Math.round(v))
const lfoSlow = sine.range(0, 1).slow(7)

// ── phrases: Eb maj9 world, 8 bars ──────────────────────────────
// @roots eb bb c ab g f db bb
// @dark  (the g4 over the Db chord is a lydian #11, not accidental dirt)
const phrase = (bars) => m('<' + bars.join(' ') + '>')

const PAD = phrase([
  '[eb3,g3,bb3,d4,f4]',
  '[d3,f3,bb3,c4]',
  '[c3,eb3,g3,bb3,d4]',
  '[ab2,c3,eb3,g3,bb3]',
  '[g2,bb2,d3,f3,a3]',
  '[f2,ab2,c3,eb3,g3]',
  '[db3,f3,ab3,c4,g4]',
  '[bb2,eb3,f3,ab3]',
])

const SUB = phrase([
  '[eb2]', '[bb1]', '[c2]', '[ab1]', '[g1]', '[f1]', '[db2]', '[bb1]',
])

const MID = phrase([
  '[eb2 ~ g2 ~ bb2 ~ g2 eb2]',
  '[bb1 ~ d2 ~ f2 ~ d2 bb1]',
  '[c2 ~ eb2 ~ g2 ~ eb2 c2]',
  '[ab1 ~ c2 ~ eb2 ~ c2 ab1]',
  '[g1 ~ bb1 ~ d2 ~ bb1 g1]',
  '[f1 ~ ab1 ~ c2 ~ ab1 f1]',
  '[db2 ~ f2 ~ ab2 ~ f2 db2]',
  '[bb1 ~ eb2 ~ f2 ~ eb2 bb1]',
])

// 7 notes against 4/4: the motif walks one step every bar.
const BELL = m('eb5 d5 bb4 g4 ab4 c5 bb4')
const LEAD = m('eb4 ~ ~ g4 ~ bb4 ~ ~ c5 ~ ab4 ~ f4 ~ ~ eb4')

// ── KICK: broken, ducking the bass orbit ─────────────────────────
$: s('bd')
  .struct(modeIdx.pick([
    m('<[x ~ ~ ~ x ~ ~ x] [x ~ ~ x ~ ~ x ~] [x ~ ~ ~ x ~ ~ x] [x ~ x ~ ~ x ~ ~]>'),
    m('<[x ~ ~ ~ x ~ ~ ~] [x ~ ~ ~ x ~ ~ ~] [x ~ ~ x ~ ~ x ~] [x ~ ~ ~ x ~ ~ ~]>'),
  ]))
  .lpf(drums.kick.cut)
  .decay(drums.kick.decay).sustain(0)
  .shape(drums.kick.shape)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .duckorbit(2).duckdepth(0.32).duckattack(0.01)
  .mask(gateOf('kick'))
  .label('drums.kick')
  ._scope()

// ── SNARE: off-grid backbeat with ghost hits ─────────────────────
$: s('sd')
  .struct(modeIdx.pick([
    m('<[~ ~ ~ ~ x ~ ~ ~] [~ ~ x ~ ~ ~ x ~] [~ ~ ~ ~ x ~ x ~] [~ x ~ ~ ~ ~ x ~]>'),
    m('<[~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~] [~ ~ x ~ ~ ~ x ~]>'),
  ]))
  .gain(drums.snare.vol.mul(tlOr('snare')).mul(m('1 .35 .8 .4 .9 .3 .7 .35 1 .3 .75 .4 .85 .3 .65 .35')))
  .hpf(180).lpf(drums.snare.cut)
  .decay(drums.snare.decay).sustain(0)
  .room(verb.mul(0.18)).roomsize(fx.reverb.size)
  .mask(gateOf('snare'))
  .label('drums.snare')

// ── HATS: swung 16ths, accents instead of a metronome ────────────
$: s('hh')
  .struct(m('<x*16>'))
  .swingBy(drums.hats.swing, 8)
  .gain(drums.hats.vol.mul(tlOr('hats')).mul(m('1 .35 .6 .4 .8 .3 .55 .45 .9 .3 .6 .35 .75 .4 .5 .3')))
  .hpf(4200).lpf(drums.hats.cut)
  .decay(drums.hats.decay).sustain(0)
  .pan(rand.range(0.35, 0.75))
  .mask(gateOf('hats'))
  .label('drums.hats')

// ── MICRO TICKS: 5 against 4, high and dry ───────────────────────
$: s('click')
  .struct(m('<x*5 x*5 x*7 x*5>'))
  .gain(drums.ticks.vol.mul(tlOr('ticks')))
  .hpf(2800).lpf(drums.ticks.cut)
  .decay(0.012).sustain(0)
  .pan(rand.range(0.15, 0.85))
  .mask(gateOf('ticks'))
  .label('drums.ticks')

// ── TEXTURE: vinyl dust, slow and quiet ──────────────────────────
$: s('crackle')
  .slow(4)
  .gain(drums.texture.vol.mul(tlOr('texture')))
  .hpf(220).lpf(drums.texture.cut)
  .pan(0.5)
  .mask(gateOf('texture'))
  .label('drums.texture')

// ── SUB: roots only, ≤80 Hz ──────────────────────────────────────
$: note(SUB)
  .struct(m('x ~ ~ x ~ x ~ ~ x ~ x ~ ~ x ~ x'))
  .s('sine')
  .lpf(bass.sub.cut)
  .attack(0.008).decay(bass.sub.decay).sustain(0.55).release(0.12)
  .gain(bass.sub.vol.mul(tlOr('sub')))
  .orbit(2)
  .mask(gateOf('sub'))
  .label('bass.sub')

// ── RUBBER BASS: melodic counterpoint, FM rubber ─────────────────
$: note(MID)
  .s('triangle')
  .fm(bass.mid.fm).fmh(1.5).fmdecay(0.12)
  .lpf(bass.mid.cut.mul(autoAt('bass.mid.cut'))).lpq(6)
  .attack(0.006).decay(0.16).sustain(0.12).release(0.06)
  .pan(0.46)
  .gain(bass.mid.vol.mul(tlOr('mid')))
  .orbit(2)
  .mask(gateOf('mid'))
  .label('bass.mid')

// ── PAD: warm maj9 voicings, slow filter weather ─────────────────
$: note(PAD)
  .s('sawtooth').unison(2).detune(0.08)
  .lpf(keys.pad.cut.mul(autoAt('keys.pad.cut'))).lpq(keys.pad.res)
  .attack(0.6).decay(0.8).sustain(0.75).release(1.4)
  .pan(sine.range(0.25, 0.75).slow(9))
  .gain(keys.pad.vol.mul(tlOr('pad')))
  .room(verb.mul(0.65)).roomsize(fx.reverb.size)
  .mask(gateOf('pad'))
  .label('keys.pad')
  ._pianoroll()

// ── BELLS: 7-note glass motif over 4/4 ───────────────────────────
$: note(BELL)
  .struct(modeIdx.pick([
    m('x*7'),
    m('x ~ x x ~ x ~'),
  ]))
  .sometimesBy(0.25, (p) => p.add(note(12)))
  .s('sine')
  .fm(keys.bells.fm.add(lfoSlow.mul(0.8)))
  .fmh(keys.bells.fmh).fmdecay(keys.bells.fmdecay)
  .hpf(700).lpf(keys.bells.cut.mul(autoAt('keys.bells.cut')))
  .decay(0.22).sustain(0).release(0.18)
  .pan(rand.range(0.25, 0.75))
  .gain(keys.bells.vol.mul(tlOr('bells')))
  .delay(fx.delay.send.mul(0.8)).delaytime(fx.delay.time).delayfeedback(fx.delay.feedback.mul(autoAt('fx.delay.feedback')))
  .room(verb.mul(0.45)).roomsize(fx.reverb.size)
  .mask(gateOf('bells'))
  .label('keys.bells')

// ── LEAD: sparse glassy line, LIFT only ──────────────────────────
$: note(LEAD)
  .s('square')
  .lpf(keys.lead.cut.mul(autoAt('keys.lead.cut'))).lpq(keys.lead.res)
  .lpenv(2.2).lpa(0.004).lpd(0.14)
  .attack(0.004).decay(0.18).sustain(0.08).release(0.1)
  .pan(sine.range(0.3, 0.7).slow(4))
  .gain(keys.lead.vol.mul(tlOr('lead')))
  .delay(0.36).delaytime(fx.delay.time).delayfeedback(fx.delay.feedback)
  .room(verb.mul(0.55)).roomsize(fx.reverb.size)
  .mask(gateOf('lead'))
  .label('keys.lead')
  ._pianoroll()
