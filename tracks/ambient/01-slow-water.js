// AMBIENT · SLOW WATER · 52 BPM · D minor
// Generative Namlook-ish drift: a 16-bar chord bed above a sub drone, with
// small unpredictable events — drops, glass, pulses — that appear and dissolve.
// Two layers are truly generative: irand().pick() chooses arp / drop / glass
// notes from fixed D-minor pools, and degradeBy() thins each event lane anew
// every cycle, so no two passes through the arrangement are identical.
// One chord per bar = 4.6 s; a full 80-bar form is about six minutes.
// @dark — E against Bb in the Bbmaj9#11 voicings, and Bb against A in A7sus(b9),
// are deliberate amber friction, not a slip of the voicing.

const BPM = 52
setcpm(BPM / 4) // one cycle = one 4/4 bar

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

// ── transport ───────────────────────────────────────────────────
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 79, 1)

// @switches weather=drift,rain,shower
const weather = slider(1, 0, 2, 1)

// ── global mix ──────────────────────────────────────────────────
const verb = slider(0.68, 0, 1, 0.01)
const tape = slider(0.3, 0, 1, 0.01)
const drift = slider(0.42, 0, 1, 0.01)

// ── mixer / tone tree ───────────────────────────────────────────
const instruments = {
  bed: {
    name: 'Bed',
    pad: {
      name: 'Pad',
      vol: slider(0.26, 0, 0.8, 0.01),
      cut: slider(1150, 200, 5000, 20),
      att: slider(0.7, 0.01, 2, 0.01),
      dec: slider(2.4, 0.2, 6, 0.1),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.3, 0, 0.9, 0.01),
      cut: slider(220, 60, 900, 5),
    },
    sub: {
      name: 'Sub',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(70, 40, 140, 1),
    },
  },
  voice: {
    name: 'Voice',
    arp: {
      name: 'Arp',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(2400, 400, 8000, 20),
      dec: slider(0.5, 0.05, 2, 0.05),
    },
    glass: {
      name: 'Glass',
      vol: slider(0.12, 0, 0.5, 0.01),
      cut: slider(3200, 600, 10000, 50),
    },
  },
  events: {
    name: 'Events',
    drop: {
      name: 'Drops',
      vol: slider(0.2, 0, 0.6, 0.01),
      cut: slider(6000, 1000, 12000, 100),
      decay: slider(0.18, 0.03, 0.7, 0.01),
    },
    pulse: {
      name: 'Pulses',
      vol: slider(0.07, 0, 0.3, 0.01),
      cut: slider(1800, 200, 6000, 50),
    },
    spark: {
      name: 'Sparks',
      vol: slider(0.09, 0, 0.4, 0.01),
      cut: slider(7600, 2000, 14000, 100),
    },
  },
  air: {
    name: 'Air',
    wind: {
      name: 'Wind',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(900, 200, 4000, 20),
      rate: slider(8, 1, 40, 1),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.08, 0, 0.4, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(8, 1, 10, 0.5),
    },
  },
}
const { bed, voice, events, air, fx } = instruments

// ── form: 80 bars ───────────────────────────────────────────────
const TIMELINE = [
  { at: 0,  len: 8,  name: 'TIDE',      values: { pad: 1, drone: 1, sub: 1, arp: 0, glass: 1, drop: 0, pulse: 0, spark: 0, wind: 1, hiss: 1 } },
  { at: 8,  len: 8,  name: 'CONDENSE',  values: { pad: 1, drone: 1, sub: 1, arp: 0, glass: 1, drop: 1, pulse: 0, spark: 1, wind: 1, hiss: 1 } },
  { at: 16, len: 16, name: 'CURRENT',   values: { pad: 1, drone: 1, sub: 1, arp: 1, glass: 1, drop: 1, pulse: 1, spark: 1, wind: 1, hiss: 1 } },
  { at: 32, len: 8,  name: 'STILL',     values: { pad: 1, drone: 1, sub: 1, arp: 0, glass: 1, drop: 1, pulse: 0, spark: 0, wind: 1, hiss: 1 } },
  { at: 40, len: 16, name: 'SURF',      values: { pad: 1, drone: 1, sub: 1, arp: 1, glass: 1, drop: 1.4, pulse: 1, spark: 1.3, wind: 1, hiss: 1 } },
  { at: 56, len: 8,  name: 'UNDERTOW',  values: { pad: 1, drone: 1, sub: 1, arp: 1, glass: 1, drop: 1, pulse: 1, spark: 1, wind: 1, hiss: 1 } },
  { at: 64, len: 8,  name: 'RAIN',      values: { pad: 1, drone: 1, sub: 1, arp: 0, glass: 1, drop: 1.6, pulse: 1, spark: 1.2, wind: 1, hiss: 1 } },
  { at: 72, len: 8,  name: 'EVAPORATE', values: { pad: 1, drone: 1, sub: 1, arp: 0, glass: 1, drop: 1, pulse: 0, spark: 0, wind: 1, hiss: 1 } },
]

const AUTOMATION = [
  { path: 'bed.pad.cut', points: [[0, 0.5], [16, 1], [32, 0.65], [40, 1.3], [56, 0.8], [64, 1.5], [80, 0.5]] },
  { path: 'air.wind.cut', points: [[0, 0.6], [24, 1.2], [40, 0.7], [56, 1.4], [80, 0.6]] },
  { path: 'voice.glass.cut', points: [[8, 0.5], [24, 1], [40, 1.4], [64, 0.8], [80, 0.5]] },
  { path: 'events.drop.cut', points: [[8, 0.7], [40, 1.2], [64, 1.6], [80, 0.7]] },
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
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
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

// ── material ────────────────────────────────────────────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// @roots d d d d bb bb bb bb f f e e g g a a
const CHORDS = [
  '[d3,f3,a3,c4,e4]',
  '[d3,f3,a3,e4,g4]',
  '[d3,f3,bb3,c4,e4]',
  '[d3,a3,c4,e4,g4]',
  '[bb2,d3,f3,c4,e4]',
  '[bb2,d3,f3,g3,c4]',
  '[bb2,d3,f3,b3,e4]',
  '[bb2,f3,a3,d4,e4]',
  '[f2,a2,c3,e3,g3]',
  '[f2,a2,c3,e3,b3]',
  '[e3,g3,bb3,d4,f4]',
  '[e3,g3,bb3,d4,a4]',
  '[g2,bb2,d3,f3,a3]',
  '[g2,bb2,d3,f3,c4]',
  '[a2,d3,g3,bb3,e4]',
  '[a2,d3,g3,c4,e4]',
]
// MIDI numbers, not note names: ctranspose/octave leave note strings alone,
// while arithmetic on numeric patterns really moves the voice.
// d2=38, bb1=34, f2=41, e2=40, g2=43, a2=45
const ROOTS = m('<38 38 38 38 34 34 34 34 41 41 40 40 43 43 45 45>')

// Fixed pitch pools. Random choice happens inside the lanes, not in the pool,
// so the generative result can never leave the harmony.
const ARP_POOL = [
  pure('a3'), pure('c4'), pure('d4'), pure('e4'),
  pure('g4'), pure('a4'), pure('c5'), pure('e5'),
]
const GLASS_POOL = [
  pure('a4'), pure('c5'), pure('d5'), pure('e5'),
  pure('g5'), pure('a5'), pure('c6'), pure('e6'),
]
const DROP_POOL = [
  pure('c5'), pure('e5'), pure('g5'), pure('a5'),
  pure('c6'), pure('d6'), pure('e6'), pure('a6'),
]

// Three densities for the small events, chosen by the WEATHER switch.
const arpStruct = weather.pick([
  m('~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~'),
  m('~ ~ x ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~'),
  m('~ x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ ~'),
])
const dropStruct = weather.pick([
  m('~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x'),
  m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
  m('x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x'),
])
const glassStruct = weather.pick([
  m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
  m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
  m('~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'),
])
const sparkStruct = weather.pick([
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~'),
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~'),
  m('~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~'),
])
const pulseStruct = weather.pick([
  m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x'),
  m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
  m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
])

// ── lanes ───────────────────────────────────────────────────────

const padVoice = (pat, g, cut, att, dec, hold) => stack(
  pat.s('triangle').gain(g).attack(att).decay(dec).sustain(0.85).release(2.4),
  pat.s('sawtooth').gain(g.mul(0.14)).attack(att.mul(2)).decay(dec).sustain(0.6).release(3),
  pat.ctranspose(12).s('sine').gain(g.mul(0.1)).attack(0.01).decay(1.2).sustain(0.3).release(1.8),
  )
  .clip(hold)
  .lpf(cut).lpq(1)
  .chorus(0.45)
  .tremolo(2.2).tremolodepth(drift.mul(0.42))
  .delay(0.3).delaytime(0.75).delayfeedback(0.38)

// PAD — the bed. Each voicing hangs for a whole bar, then dissolves into the next.
$: padVoice(note(phrase(CHORDS)), bed.pad.vol.mul(tlOr('pad')), bed.pad.cut.mul(autoAt('bed.pad.cut')), bed.pad.att, bed.pad.dec, 2)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size).roomlp(6000).roomdim(0.35)
  .pan(perlin.range(0.25, 0.75))
  .orbit(3)
  .mask(gateOf('pad'))
  ._pianoroll()

// DRONE — root an octave up plus a quiet fifth; never at the sub's pitch.
$: stack(
  note(ROOTS.add(12)).s('sine').gain(bed.drone.vol.mul(tlOr('drone'))).attack(1.5).release(3),
  note(ROOTS.add(19)).s('triangle').gain(bed.drone.vol.mul(tlOr('drone')).mul(0.18)).attack(2).release(4),
  )
  .lpf(bed.drone.cut)
  .orbit(2)
  .mask(gateOf('drone'))

// SUB — the root itself, slow and dry, below the drone.
$: note(ROOTS).s('sine')
  .gain(bed.sub.vol.mul(tlOr('sub')))
  .lpf(bed.sub.cut)
  .attack(0.8).release(2)
  .orbit(2)
  .mask(gateOf('sub'))

// ARP — deliberately rare: a random note from the pool, then thinned again.
$: note(irand(8).pick(ARP_POOL)).struct(arpStruct).degradeBy(0.35)
  .s('triangle')
  .gain(voice.arp.vol.mul(tlOr('arp')))
  .lpf(voice.arp.cut).lpq(1)
  .decay(voice.arp.dec).sustain(0.05).release(0.9)
  .delay(0.25).delaytime(0.5).delayfeedback(0.4)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .pan(sine.slow(11).range(0.35, 0.65))
  .orbit(3)
  .mask(gateOf('arp'))

// GLASS — high sine bells with a long delay tail.
$: note(irand(8).pick(GLASS_POOL)).struct(glassStruct).degradeBy(0.3)
  .s('sine')
  .gain(voice.glass.vol.mul(tlOr('glass')))
  .lpf(voice.glass.cut.mul(autoAt('voice.glass.cut')))
  .hpf(1000)
  .attack(0.005).decay(0.9).sustain(0).release(1.2)
  .delay(0.35).delaytime(0.375).delayfeedback(0.5)
  .room(verb.mul(0.8)).roomsize(fx.reverb.size)
  .pan(rand.range(0.2, 0.8))
  .orbit(4)
  .mask(gateOf('glass'))

// DROPS — the plip is a fast downward pitch envelope, not a sample.
$: note(irand(8).pick(DROP_POOL)).struct(dropStruct).degradeBy(0.25)
  .s('sine')
  .gain(events.drop.vol.mul(tlOr('drop')))
  .penv(-14).pdecay(0.09)
  .attack(0.001).decay(events.drop.decay).sustain(0).release(0.08)
  .hpf(400).lpf(events.drop.cut.mul(autoAt('events.drop.cut')))
  .delay(0.4).delaytime(0.42).delayfeedback(0.55)
  .room(verb.mul(1.0)).roomsize(fx.reverb.size)
  .pan(rand.range(0.15, 0.85))
  .orbit(4)
  .mask(gateOf('drop'))

// PULSES — almost inaudible ticks; they only give the silence a pulse.
$: s('white').struct(pulseStruct).degradeBy(0.35)
  .gain(events.pulse.vol.mul(tlOr('pulse')))
  .hpf(events.pulse.cut).clip(0.02)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('pulse'))

// SPARKS — tiny high shimmers, further out than the glass.
$: note(irand(8).pick(['e6', 'g6', 'a6', 'b6', 'd7', 'e7', 'g7', 'a7'])).struct(sparkStruct).degradeBy(0.3)
  .s('sine')
  .gain(events.spark.vol.mul(tlOr('spark')))
  .hpf(events.spark.cut)
  .attack(0.002).decay(0.25).sustain(0).release(0.4)
  .delay(0.5).delaytime(0.66).delayfeedback(0.6)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .pan(rand.range(0.1, 0.9))
  .orbit(4)
  .mask(gateOf('spark'))

// WIND — filtered noise, cutoff and pan breathing at the knob's rate.
$: s('white')
  .gain(air.wind.vol.mul(tlOr('wind')).mul(sine.slow(air.wind.rate).range(0.3, 1)))
  .hpf(320).lpf(air.wind.cut.mul(autoAt('air.wind.cut')).mul(sine.slow(air.wind.rate).range(0.5, 2)))
  .pan(sine.slow(air.wind.rate).range(0.2, 0.8))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .orbit(4)
  .mask(gateOf('wind'))

// HISS — the tape the whole thing was recorded onto.
$: s('crackle')
  .gain(air.hiss.vol.mul(tape).mul(tlOr('hiss')))
  .hpf(1600)
  .mask(gateOf('hiss'))

// @scenes {"tide":{"weather":0,"drift":0.2,"verb":0.74,"bed.pad.cut":900,"air.wind.cut":650,"events.drop.vol":0,"voice.arp.vol":0},"current":{"weather":1,"drift":0.45,"verb":0.62,"bed.pad.cut":1400,"air.wind.cut":950,"events.drop.vol":0.2,"voice.arp.vol":0.1},"rain":{"weather":2,"drift":0.8,"verb":0.7,"bed.pad.cut":1100,"air.wind.cut":1200,"events.drop.vol":0.32,"voice.arp.vol":0.05}}
