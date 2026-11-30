// AMBIENT · PHASING GLASS (v2) · 96 BPM · A minor
// Same Reich/Glass skeleton as 03 — four lines on 16 / 15 / 12 / 7 notes per
// bar — but the sound is softened instead of chiselled. What changed:
//  - the pad's G7 (the pop dominant that made it hurt AND sound like a radio
//    chorus) is gone. Voicings are sus2 / add9, no dominant seventh;
//  - 303 resonance 11 -> 6, drive 0.22 -> 0.08, portamento + long delay;
//  - square/saw lines -> triangle/sine, slower attacks, tiny random nudge;
//  - longer filtered reverb on pad alone, delays carry the rest of the space.
// Ambient practice applied: soften transients, low-pass the top, keep motion
// in slow filters and stereo instead of in note events. CPU stays lean.

const BPM = 96
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2.5 s

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

// ── transport ───────────────────────────────────────────────────
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 95, 1)

// @switches phase=drift,shift,lock
const phase = slider(0, 0, 2, 1)

// ── global mix ──────────────────────────────────────────────────
const verb = slider(0.72, 0, 1, 0.01)
const drive = slider(0.08, 0, 0.7, 0.01)
const air = slider(0.4, 0, 1, 0.01)

// ── mixer / tone tree ───────────────────────────────────────────
const instruments = {
  acid: {
    name: 'Acid',
    bass: {
      name: '303',
      vol: slider(0.28, 0, 0.8, 0.01),
      cut: slider(160, 60, 1200, 5),
      res: slider(6, 1, 20, 0.5),
      dec: slider(0.3, 0.05, 0.8, 0.01),
    },
    sub: {
      name: 'Sub',
      vol: slider(0.2, 0, 0.6, 0.01),
      cut: slider(75, 40, 160, 1),
    },
  },
  lines: {
    name: 'Lines',
    a: {
      name: 'Line A · 16',
      vol: slider(0.13, 0, 0.5, 0.01),
      cut: slider(2600, 400, 8000, 20),
    },
    b: {
      name: 'Line B · 15',
      vol: slider(0.11, 0, 0.5, 0.01),
      cut: slider(3200, 400, 9000, 20),
    },
    c: {
      name: 'Line C · 12',
      vol: slider(0.1, 0, 0.5, 0.01),
      cut: slider(2100, 300, 7000, 20),
    },
    d: {
      name: 'Line D · 7',
      vol: slider(0.08, 0, 0.4, 0.01),
      cut: slider(4200, 600, 11000, 50),
    },
  },
  bed: {
    name: 'Bed',
    pad: {
      name: 'Pad',
      vol: slider(0.18, 0, 0.6, 0.01),
      cut: slider(900, 200, 4000, 20),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.22, 0, 0.6, 0.01),
      cut: slider(280, 80, 900, 5),
    },
  },
  texture: {
    name: 'Texture',
    grain: {
      name: 'Grains',
      vol: slider(0.05, 0, 0.3, 0.01),
      cut: slider(4200, 1000, 12000, 100),
    },
    shimmer: {
      name: 'Shimmer',
      vol: slider(0.07, 0, 0.3, 0.01),
      cut: slider(6400, 2000, 12000, 100),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.06, 0, 0.3, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(7, 1, 10, 0.5),
    },
  },
}
const { acid, lines, bed, texture, fx } = instruments

// ── form: 96 bars ───────────────────────────────────────────────
const TIMELINE = [
  { at: 0,  len: 8,  name: 'SEED',   values: { bass: 1, sub: 1, a: 1, b: 0, c: 0, d: 0, pad: 1, drone: 1, grain: 0, shimmer: 1, hiss: 1 } },
  { at: 8,  len: 8,  name: 'PHASE 1', values: { bass: 1, sub: 1, a: 1, b: 1, c: 0, d: 0, pad: 1, drone: 1, grain: 0, shimmer: 1, hiss: 1 } },
  { at: 16, len: 16, name: 'PHASE 2', values: { bass: 1, sub: 1, a: 1, b: 1, c: 1, d: 0, pad: 1, drone: 1, grain: 1, shimmer: 1, hiss: 1 } },
  { at: 32, len: 16, name: 'SHIFT',   values: { bass: 1, sub: 1, a: 1, b: 1, c: 1, d: 1, pad: 1, drone: 1, grain: 1, shimmer: 1, hiss: 1 } },
  { at: 48, len: 16, name: 'GLASS',   values: { bass: 1, sub: 1, a: 1, b: 1, c: 1, d: 1, pad: 1, drone: 1, grain: 1, shimmer: 1, hiss: 1 } },
  { at: 64, len: 16, name: 'DRIFT',   values: { bass: 1, sub: 1, a: 1, b: 1, c: 0, d: 1, pad: 1, drone: 1, grain: 1, shimmer: 1, hiss: 1 } },
  { at: 80, len: 16, name: 'DISSOLVE', values: { bass: 1, sub: 1, a: 1, b: 0, c: 0, d: 0, pad: 1, drone: 1, grain: 0, shimmer: 1, hiss: 1 } },
]

// The 303 opens here — from a barely audible 60 Hz to a wide squelch.
const AUTOMATION = [
  { path: 'acid.bass.cut', points: [[0, 0.7], [8, 0.9], [16, 1.3], [32, 2], [48, 3], [56, 4], [64, 5], [80, 2.2], [96, 0.7]] },
  { path: 'lines.a.cut', points: [[0, 0.45], [32, 0.9], [48, 1.4], [80, 0.6]] },
  { path: 'bed.pad.cut', points: [[0, 0.45], [32, 0.85], [64, 1.2], [96, 0.45]] },
  { path: 'texture.shimmer.cut', points: [[16, 0.6], [48, 1.3], [80, 0.7]] },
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

// ── material: four counter-lines on different cycle lengths ──────
// Each string is one bar. A has 16 slots, B 15, C 12, D 7: they cannot land
// together for a long time, which is the Reich part. Notes barely move.
// @roots a a a a a a a a
const BED = m('<[a2,e3,b3] [a2,e3,a3,c4] [f2,c3,g3] [f2,c3,f3,a3] [d2,a2,e3] [d2,a2,d3,f3] [g2,d3,a3] [a2,e3,a3,c4]>')

const A_DRIFT = m('a3 e4 a4 c5 a4 e4 c4 e4 a3 e4 a4 c5 a4 g4 c4 e4')
const A_SHIFT = m('a3 e4 a4 c5 a4 e4 c4 e4 a3 e4 a4 d5 a4 g4 c4 e4')
const A_LOCK  = m('a3 a4 c5 a4 e4 a4 c5 a4 a4 c5 a4 e4 a4 c5 e4 a4')
const A = phase.pick([A_DRIFT, A_SHIFT, A_LOCK])

// 15 slots: the line slides a sixteenth every bar against A's 16.
const B_DRIFT = m('e4 a4 c5 e5 a4 c5 e4 a4 c5 e5 a4 e4 a4 c5 e4')
const B_SHIFT = m('e4 a4 c5 e5 a4 c5 e4 a4 c5 e5 g5 a4 e4 c5 e4')
const B_LOCK  = m('e4 c5 e5 c5 a4 c5 e5 c5 e4 a4 c5 a4 e4 c5 a4')
const B = phase.pick([B_DRIFT, B_SHIFT, B_LOCK])

// 12 slots: three against four.
const C_DRIFT = m('c4 g4 a4 c5 g4 a4 c5 e5 a4 c5 g4 e5')
const C_SHIFT = m('c4 g4 a4 c5 g4 b4 c5 e5 a4 c5 g4 e5')
const C_LOCK  = m('c4 a4 c5 a4 g4 c5 a4 g4 c5 a4 g4 c5')
const C = phase.pick([C_DRIFT, C_SHIFT, C_LOCK])

// 7 slots: a seven-against-sixteen counter-voice, very quiet.
const D_DRIFT = m('a4 c5 e5 a4 g4 e5 c5')
const D_SHIFT = m('a4 c5 e5 a4 f5 e5 c5')
const D_LOCK  = m('a4 e5 c5 a4 e5 c5 a4')
const D = phase.pick([D_DRIFT, D_SHIFT, D_LOCK])

// 303: mostly one note, two chromatic neighbours. Accents come from velocity.
const ACID = m('a1 ~ a1 a1 ~ c2 ~ a1 g1 ~ a1 ~ e2 ~ a1 c2 ~')
const ACID_VEL = m('1 ~ .7 1 ~ .8 ~ 1 .8 ~ 1 ~ .7 1 ~ .8 ~')

// ── lanes ───────────────────────────────────────────────────────

// 303 — filter starts nearly shut and is opened by AUTOMATION.
$: note(ACID).s('sawtooth')
  .gain(acid.bass.vol.mul(tlOr('bass')))
  .velocity(ACID_VEL)
  .lpf(acid.bass.cut.mul(autoAt('acid.bass.cut'))).lpq(acid.bass.res)
  .lpenv(3)
  .slide(0.03)
  .distort(drive)
  .hpf(25)
  .attack(0.02).decay(acid.bass.dec).sustain(0.15).release(0.2)
  .delay(0.32).delaytime(0.75).delayfeedback(0.42)
  .pan(0.5).orbit(2)
  .mask(gateOf('bass'))

// SUB — the root underneath the acid, no phase movement.
$: note('a1').s('sine')
  .gain(acid.sub.vol.mul(tlOr('sub')))
  .lpf(acid.sub.cut)
  .attack(0.4).release(1.2)
  .orbit(2)
  .mask(gateOf('sub'))

// PAD — two soft layers, slow attacks, one filtered reverb send.
$: stack(
  note(BED).s('triangle').gain(bed.pad.vol.mul(tlOr('pad'))).attack(1.1).decay(1.4).sustain(0.6).release(1.3).detune(-6),
  note(BED).s('sine').gain(bed.pad.vol.mul(tlOr('pad')).mul(0.16)).attack(1.4).decay(1.6).sustain(0.4).release(1.5).detune(6),
  )
  .clip(1)
  .lpf(bed.pad.cut.mul(autoAt('bed.pad.cut')))
  .tremolo(0.6).tremolodepth(0.06)
  .pan(sine.slow(19).range(0.35, 0.65))
  .room(verb.mul(0.95)).roomsize(fx.reverb.size).roomlp(5200).roomdim(0.35)
  .orbit(3)
  .mask(gateOf('pad'))

// DRONE — A and its fifth, constant.
$: stack(
  note('a2').s('sine').gain(bed.drone.vol.mul(tlOr('drone'))).attack(1).release(2),
  note('e3').s('triangle').gain(bed.drone.vol.mul(tlOr('drone')).mul(0.18)).attack(1.4).release(2),
  )
  .lpf(bed.drone.cut)
  .orbit(2)
  .mask(gateOf('drone'))

// Four arpeggio lines. Each has its own timbre, cutoff and pan.
$: note(A).s('triangle').clip(0.8).nudge(rand.range(0, 0.008))
  .gain(lines.a.vol.mul(tlOr('a')))
  .lpf(lines.a.cut.mul(autoAt('lines.a.cut')))
  .attack(0.02).decay(0.3).sustain(0.08).release(0.35)
  .delay(0.4).delaytime(0.75).delayfeedback(0.45)
  .pan(sine.slow(13).range(0.2, 0.5)).orbit(3)
  .mask(gateOf('a'))

$: note(B).s('triangle').clip(0.7).nudge(rand.range(0, 0.01)).detune(4)
  .gain(lines.b.vol.mul(tlOr('b')))
  .lpf(lines.b.cut)
  .attack(0.015).decay(0.22).sustain(0.04).release(0.3)
  .delay(0.25).delaytime(0.5).delayfeedback(0.4)
  .pan(sine.slow(17).range(0.55, 0.85)).orbit(3)
  .mask(gateOf('b'))

$: note(C).s('sine').clip(0.75)
  .gain(lines.c.vol.mul(tlOr('c')))
  .lpf(lines.c.cut)
  .attack(0.004).decay(0.22).sustain(0.04).release(0.3)
  .pan(sine.slow(9).range(0.4, 0.6)).orbit(3)
  .mask(gateOf('c'))

$: note(D).s('triangle').clip(0.42)
  .gain(lines.d.vol.mul(tlOr('d')))
  .lpf(lines.d.cut)
  .attack(0.002).decay(0.1).sustain(0).release(0.12)
  .pan(0.5).orbit(3)
  .mask(gateOf('d'))

// GRAINS — tiny filtered clicks, thinned so they never form a rhythm.
$: s('white').struct(m('x ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ x ~ ~')).degradeBy(0.55)
  .gain(texture.grain.vol.mul(tlOr('grain')).mul(air))
  .hpf(texture.grain.cut).clip(0.015)
  .orbit(4)
  .mask(gateOf('grain'))

// SHIMMER — a soft high halo above the lines; its own slow filter lane.
$: note(m('a4 ~ ~ ~ e5 ~ ~ ~ c5 ~ ~ ~ g5 ~ ~ ~')).s('sine')
  .gain(texture.shimmer.vol.mul(air).mul(tlOr('shimmer')))
  .lpf(texture.shimmer.cut.mul(autoAt('texture.shimmer.cut')))
  .attack(1.2).decay(1.6).sustain(0.3).release(2.4)
  .delay(0.18).delaytime(0.75).delayfeedback(0.35)
  .pan(sine.slow(7).range(0.25, 0.75))
  .orbit(3)
  .mask(gateOf('shimmer'))

// HISS — the tape under everything.
$: s('crackle')
  .gain(texture.hiss.vol.mul(air).mul(tlOr('hiss')))
  .hpf(1800)
  .mask(gateOf('hiss'))

// @scenes {"seed":{"phase":0,"drive":0.1,"air":0.2,"verb":0.4,"acid.bass.cut":80,"lines.b.vol":0,"lines.c.vol":0,"lines.d.vol":0},"glass":{"phase":1,"drive":0.3,"air":0.4,"verb":0.55,"acid.bass.cut":300,"lines.b.vol":0.12,"lines.c.vol":0.11,"lines.d.vol":0.08},"dissolve":{"phase":2,"drive":0.12,"air":0.5,"verb":0.7,"acid.bass.cut":90,"lines.b.vol":0,"lines.c.vol":0,"lines.d.vol":0}}
