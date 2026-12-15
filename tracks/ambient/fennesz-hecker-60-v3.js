// FENNESZ / HECKER - "Static Bloom" v3 - 60 BPM - D / B pentatonic - native arrange
// v3 on top of v2 (v2 harmony kept: one pentatonic pool D E F# A B, five
// independent drifting voices with coprime slots, no chord progression):
//   - the middle was one plain saw: now detuned supersaw copies left and right
//     (different detune per note), a clean additive bed with micro-detuned
//     partial copies, a saw+noise "air" layer, and slow phasers for shimmer.
//   - hiss: two broadband noise lanes (left/right, different slots) that
//     breathe through a slow phaser.
//   - wall filter closed (cut 1100 -> 650, lower bloom, lower peaks).
//   - drops: more partials, random touch, two echo orbits with different delay
//     times (0.75 s left, 1.125 s right), hits scattered left/right.
//   - octaves are made with .add(note(n)): ctranspose is NOT applied by the
//     stock engine, so v1/v2 octave layers may have been silent outside Strudex.
// Form (96 bars, ~6:24): HAZE 16, SWELL 16, PEAK 16, PEAK2 16, FADE 16, ASH 16.
//
// LOUDNESS RULE (drive / fold):
//   every distorting stage gets an automatic make-up: distortvol / postgain is
//   computed from the CURRENT drive value (foldComp / shapeComp). `trim` next to
//   each drive is the manual correction on top. Wall has a compressor after the
//   fold as a safety net.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 60
setcpm(BPM / 4) // one cycle = one 4/4 bar = 4 s

const UI = {}

// -- global mix ----------------------------------------------------
const verb = slider(0.8, 0, 1.2, 0.01)

const instruments = {
  drone: {
    name: 'Drone',
    bed: {
      name: 'Organ bed (clean)',
      vol: slider(0.07, 0, 0.3, 0.005),
      cut: slider(2200, 50, 8000, 50),
      att: slider(3, 0.2, 6, 0.1),
    },
    wall: {
      name: 'Wall (fold)',
      vol: slider(0.075, 0, 0.4, 0.005),
      cut: slider(650, 50, 5000, 20),
      det: slider(0.3, 0.02, 1.2, 0.01),
      drive: slider(1.6, 0, 8, 0.1),
      trim: slider(1, 0.2, 1.6, 0.01),
    },
    air: {
      name: 'Air (saw + noise)',
      vol: slider(0.05, 0, 0.3, 0.005),
      cut: slider(2400, 50, 8000, 50),
    },
    sub: {
      name: 'Sub',
      vol: slider(0.38, 0, 1, 0.01),
      cut: slider(80, 50, 160, 1),
    },
  },
  noise: {
    name: 'Noise',
    haze: {
      name: 'Tonal haze',
      vol: slider(0.7, 0, 3, 0.05),
      q: slider(14, 2, 30, 0.5),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.05, 0, 0.3, 0.005),
      cut: slider(6500, 50, 12000, 100),
    },
    rumble: {
      name: 'Rumble',
      vol: slider(0.5, 0, 1.2, 0.01),
      cut: slider(140, 50, 400, 5),
    },
    dust: {
      name: 'Crackle',
      vol: slider(0.22, 0, 0.8, 0.01),
    },
    click: {
      name: 'Digital clicks',
      vol: slider(0.18, 0, 0.6, 0.01),
      cut: slider(3000, 50, 9000, 50),
    },
  },
  lead: {
    name: 'Lead',
    glass: {
      name: 'Glass drops',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(3600, 50, 9000, 50),
      dec: slider(1.8, 0.2, 4, 0.05),
      echo: slider(0.7, 0, 1, 0.01),
      fb: slider(0.64, 0.2, 0.85, 0.01),
    },
    grain: {
      name: 'Glitch grains',
      vol: slider(0.2, 0, 0.8, 0.01),
      cut: slider(4000, 50, 9000, 50),
      drive: slider(0.45, 0, 0.9, 0.01),
      trim: slider(1, 0.2, 1.6, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(6, 1, 8, 0.5),
    },
  },
}
const { drone, noise, lead, fx } = instruments

// -- drive make-up -------------------------------------------------
// fold / distort: low-level input is boosted by roughly (1 + amount) until the
// folder saturates, so the gain reduction follows a soft-knee curve.
const foldComp = (d) => d.fmap((a) => 1 / (1 + (3 * a) / (a + 3)))
// shape (soft clip, 0..0.9): k = 2x/(1-x); small signals gain about (1 + k).
const shapeComp = (d) => d.fmap((x) => {
  const k = (2 * x) / (1 - x)
  return (1 + 0.2 * k) / (1 + k)
})

// -- automation (section relative) ---------------------------------
const AUTOMATION = [
  { path: 'drone.bed.cut', points: [['HAZE', 0, 0.35], ['HAZE', 15, 0.8], ['SWELL', 0, 0.8], ['PEAK', 0, 1], ['FADE', 0, 0.8], ['ASH', 0, 0.5], ['ASH', 15, 0.35]] },
  { path: 'drone.wall.cut', points: [['SWELL', 0, 0.55], ['SWELL', 15, 1], ['PEAK', 0, 1.1], ['PEAK', 15, 1.5], ['PEAK2', 0, 1.2], ['PEAK2', 15, 1.7], ['FADE', 0, 0.9], ['FADE', 15, 0.5]] },
  { path: 'drone.wall.drive', points: [['SWELL', 0, 0.3], ['SWELL', 15, 0.6], ['PEAK', 0, 0.8], ['PEAK', 15, 1], ['PEAK2', 0, 1], ['PEAK2', 15, 1.5], ['FADE', 0, 0.5], ['FADE', 15, 0.15]] },
  { path: 'drone.air.cut', points: [['SWELL', 0, 0.5], ['PEAK', 0, 1], ['PEAK2', 15, 1.3], ['FADE', 0, 0.8], ['FADE', 15, 0.4]] },
  { path: 'lead.glass.cut', points: [['SWELL', 0, 0.6], ['PEAK', 0, 1], ['PEAK2', 15, 1.2], ['FADE', 0, 0.8], ['ASH', 0, 0.5]] },
]

const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoDef = (path) => AUTOMATION.find((a) => a.path === path)
const autoPoints = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return []
  return (def.points || []).map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return pure(1)
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, def.step === true || va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// -- material ------------------------------------------------------
// Pool: D E F# A B (= D major pentatonic = B minor pentatonic): no minor 2nds,
// no tritones. Octave partials only (1, 2, 4): partials 3 and 5 of F# / E / B
// would leave the pool. The dominant (A) is only a passing inner tone.
// Voice = [notes, slot length in bars]; coprime slots, no two voices change
// together. Notes are converted to MIDI numbers so that micro-detune copies can
// be made by adding fractions of a semitone.
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const midiOf = (nm) => {
  const mt = /^([a-g])(#|b)?(-?\d)$/.exec(nm)
  return PC[mt[1]] + (mt[2] === '#' ? 1 : mt[2] === 'b' ? -1 : 0) + 12 * (Number(mt[3]) + 1)
}
const VOICES = [
  ['d3 b2 e3 f#3 d3', 10],
  ['f#3 e3 b3 d4 a3 f#3', 7],
  ['b3 d4 f#4 e4 d4 b3 e4', 9],
  ['f#4 b4 e4 d5 f#4', 13],
  ['e5 d5 f#5 b4 e5 f#5', 11],
]
const ROOTS = ['d1', 'b1', 'e1', 'b1', 'd1'] // 12 bars each
// micro-detune per note slot (semitone fractions): the copies beat against the
// centre voice and the amount changes at every note change.
const DET_A = [-0.05, -0.09, -0.03, -0.07, -0.11]
const DET_B = [0.06, 0.03, 0.1, 0.05, 0.08]
// tonal haze centres (Hz): left 6-bar slots, right 8-bar slots
const HAZE_L = [659, 740, 587, 988, 740, 659]
const HAZE_R = [988, 587, 740, 659]
// hiss band centres (Hz): left 9-bar slots, right 14-bar slots
const HISS_L = [5200, 7400, 6200, 8800]
const HISS_R = [7800, 5600, 9200]

// Motif: 24 bars, 16 steps a bar, one or two notes, a third of the bars empty.
// Only E F# B D (no A), wide leaps, nothing that sings.
const MOTIF = [
  '~ ~ ~ ~ f#4 ~ ~ ~ ~ ~ ~ ~ b4 ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ e5 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ d5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ f#4 ~ ~ ~ ~ ~ ~ ~ ~ e5 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ b4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ d5 ~ ~ ~ ~ ~ ~ ~ f#5 ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ e4 ~ ~ ~ ~ ~ ~ ~ ~ ~ b4 ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ f#5 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ d5 ~ ~ ~ ~ ~ e5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ b4 ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ f#4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ d5 ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ e5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ b4 ~ ~ ~ ~ ~ ~ ~ f#5 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ d5 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ e4 ~ ~ ~ ~ ~ ~ ~ ~ b4 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
]

// All material runs on GLOBAL time: scene() shifts it by the section start, so
// section boundaries do not restart or re-trigger anything.
const up = (p, n) => p.add(note(n))
const voiceLoop = (v, offs = [0]) => note(m('<' + v[0].split(' ').map((n, i) => (midiOf(n) + offs[i % offs.length]).toFixed(2)).join(' ') + '>').slow(v[1]))
const rootLoop = () => note(m('<' + ROOTS.map((n) => midiOf(n)).join(' ') + '>').slow(12))
const freqLoop = (seq, slot) => m('<' + seq.join(' ') + '>').slow(slot)
const motifLoop = () => note(m('<' + MOTIF.map((b) => '[' + b + ']').join(' ') + '>'))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- scene ---------------------------------------------------------
const SCENE_DEFAULTS = { bed: 0, wall: 0, air: 0, sub: 0, haze: 0, hiss: 0, rumble: 0, dust: 0, click: 0, clickDeg: 0.85, glass: 0, grain: 0, ply: 1 }

const DT_L = 0.75 // echo orbit 2 (left)
const DT_R = 1.125 // echo orbit 3 (right), 2:3 against the left

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  const G = (p) => p.early(start) // global time
  const V0 = VOICES.map((x) => G(voiceLoop(x)))
  const VA = VOICES.map((x) => G(voiceLoop(x, DET_A)))
  const VB = VOICES.map((x) => G(voiceLoop(x, DET_B)))
  const MEL = G(motifLoop())
  const ROOT = G(rootLoop())
  const wallDrive = drone.wall.drive.mul(autoAt('drone.wall.drive'))
  const grainDrive = lead.grain.drive
  const bedG = drone.bed.vol.mul(v.bed)
  const wallG = drone.wall.vol.mul(v.wall)
  const glassG = lead.glass.vol.mul(v.glass).mul(rand.range(0.65, 1))

  // WALL source: three low voices plus the lowest one an octave down.
  const wallSrc = (V) => stack(up(V[0], -12), V[0], V[1], V[2])
    .s('supersaw').unison(5).spread(1)
    .detune(drone.wall.det.mul(rand.range(0.6, 1.4)))
    .attack(5).decay(2).sustain(1).release(8)
    .hpf(60)
    .lpf(drone.wall.cut.mul(autoAt('drone.wall.cut'))).lpq(1.5)
    .lpenv(1.5).lpa(6).lpd(10).lps(0.4)
    .phaser(0.06).phaserdepth(0.5).phasercenter(700).phasersweep(900)
    .distort(wallDrive).distorttype('fold')
    .distortvol(foldComp(wallDrive).mul(drone.wall.trim))
    .compressor('-24:6:10:0.02:0.25')
    .room(verb.mul(0.9)).roomsize(fx.reverb.size)
    .orbit(1)

  // DROPS: one lane per side, each on its own echo orbit.
  const glassLane = (P, orb, panLo, panHi, dtime) => stack(
    P.s('triangle').gain(glassG).noise(0.04)
      .attack(0.03).decay(lead.glass.dec).sustain(0.1).release(3),
    up(P, 12).s('sine').gain(glassG.mul(0.3))
      .attack(0.02).decay(lead.glass.dec.mul(0.6)).sustain(0).release(2),
    up(P, 24).s('sine').gain(glassG.mul(0.12))
      .attack(0.004).decay(0.5).sustain(0).release(1),
    up(P, -12).s('sine').gain(glassG.mul(0.25))
      .attack(0.12).decay(lead.glass.dec.mul(1.5)).sustain(0).release(3),
  )
    .clip(8)
    .lpf(lead.glass.cut.mul(autoAt('lead.glass.cut'))).lpq(1)
    .chorus(0.35)
    .delay(lead.glass.echo).delaytime(dtime).delayfeedback(lead.glass.fb)
    .room(verb.mul(1.0)).roomsize(fx.reverb.size)
    .pan(rand.range(panLo, panHi))
    .orbit(orb)

  // GRAINS: same split, shared echo orbits (same delay time / feedback).
  const grainLane = (P, orb, panLo, panHi, dtime) => P.ply(v.ply).every(8, (p) => p.ply(4)).degradeBy(0.3)
    .s('sawtooth')
    .gain(lead.grain.vol.mul(v.grain))
    .attack(0.002).decay(0.12).sustain(0).release(0.05).clip(0.15)
    .hpf(300).lpf(lead.grain.cut).lpq(1)
    .crush(10)
    .shape(grainDrive).postgain(shapeComp(grainDrive).mul(lead.grain.trim))
    .delay(lead.glass.echo.mul(0.7)).delaytime(dtime).delayfeedback(lead.glass.fb)
    .room(verb.mul(0.7)).roomsize(fx.reverb.size)
    .pan(rand.range(panLo, panHi))
    .orbit(orb)

  return stack(
    // ORGAN BED - clean octave partials of the five voices. The centre copy is
    // steady, the A/B copies are micro-detuned (slow beating) and sit left/right.
    // Not driven.
    stack(
      ...V0.map((p, i) => stack(
        p.s('sine').gain(bedG).pan(0.5),
        p.s('triangle').gain(bedG.mul(0.12)).pan(0.5),
        up(p, 12).s('sine').gain(bedG.mul(0.25)).pan(0.5),
        VA[i].s('sine').gain(bedG.mul(0.5)).pan(0.2),
        VB[i].s('sine').gain(bedG.mul(0.5)).pan(0.8),
        up(VA[i], 12).s('sine').gain(bedG.mul(0.15)).pan(0.15),
        up(VB[i], 12).s('sine').gain(bedG.mul(0.15)).pan(0.85),
      )),
    )
      .attack(drone.bed.att).sustain(1).release(8)
      .lpf(drone.bed.cut.mul(autoAt('drone.bed.cut'))).lpq(1)
      .chorus(0.3)
      .phaser(0.04).phaserdepth(0.4).phasercenter(1200).phasersweep(1500)
      .room(verb.mul(0.8)).roomsize(fx.reverb.size)
      .orbit(1),

    // WALL - detuned supersaw copies, left and right (different detune every
    // note, right side a few ms late), filter closed, bloom inside every note,
    // then fold with automatic make-up gain.
    stack(
      wallSrc(VA).gain(wallG.mul(0.7)).pan(0.25),
      wallSrc(VB).gain(wallG.mul(0.7)).pan(0.75).late(0.004),
    ),

    // AIR - saw + pink noise inside the oscillator, so the middle has grain and
    // breath instead of a clean tone. Through its own filter and phaser.
    stack(VA[1], VB[2], V0[3]).s('sawtooth').noise(0.35)
      .gain(drone.air.vol.mul(v.air))
      .attack(5).sustain(1).release(8)
      .hpf(120)
      .lpf(drone.air.cut.mul(autoAt('drone.air.cut'))).lpq(1)
      .phaser(0.05).phaserdepth(0.6).phasercenter(1500).phasersweep(2000)
      .room(verb.mul(0.9)).roomsize(fx.reverb.size)
      .pan(rand.range(0.2, 0.8))
      .orbit(1),

    // SUB - sine root (D / B / E), 12-bar slots, long crossfades.
    stack(
      ROOT.s('sine').gain(drone.sub.vol.mul(v.sub)),
      up(ROOT, 12).s('sine').gain(drone.sub.vol.mul(v.sub).mul(0.3)),
    )
      .attack(6).sustain(1).release(8)
      .lpf(drone.sub.cut)
      .pan(0.5)
      .orbit(1),

    // TONAL HAZE - pink noise through a high-Q bandpass on a pool tone, left and
    // right on different slot lengths so the two sides never move together.
    stack(
      G(s('pink').slow(6)).bpf(G(freqLoop(HAZE_L, 6))).pan(0.25),
      G(s('pink').slow(8)).bpf(G(freqLoop(HAZE_R, 8))).pan(0.75),
    )
      .bpq(noise.haze.q)
      .attack(4).sustain(1).release(6)
      .gain(noise.haze.vol.mul(v.haze))
      .room(verb.mul(0.9)).roomsize(fx.reverb.size)
      .orbit(1),

    // HISS - broadband white noise, left and right, slow phaser. The shimmer.
    stack(
      G(s('white').slow(9)).bpf(G(freqLoop(HISS_L, 9)).mul(noise.hiss.cut.div(6500))).pan(0.2),
      G(s('white').slow(14)).bpf(G(freqLoop(HISS_R, 14)).mul(noise.hiss.cut.div(6500))).pan(0.8),
    )
      .bpq(0.8).hpf(3500)
      .attack(6).sustain(1).release(8)
      .gain(noise.hiss.vol.mul(v.hiss))
      .phaser(0.045).phaserdepth(0.7).phasercenter(5000).phasersweep(3000)
      .room(verb.mul(0.7)).roomsize(fx.reverb.size)
      .orbit(1),

    // RUMBLE - low brown noise, a floor under the wall.
    G(s('brown').slow(6))
      .attack(4).sustain(1).release(6)
      .lpf(noise.rumble.cut).hpf(30)
      .gain(noise.rumble.vol.mul(v.rumble))
      .orbit(1),

    // CRACKLE - dust bed.
    s('crackle').density(0.04)
      .gain(noise.dust.vol.mul(v.dust))
      .hpf(1500)
      .pan(sine.slow(11).range(0.25, 0.75))
      .orbit(1),

    // CLICKS - 16th grid, mostly dropped, random band and pan per click.
    s('white').struct(m('x*16')).degradeBy(v.clickDeg)
      .attack(0.001).decay(0.01).sustain(0).release(0.01).clip(0.02)
      .bpf(rand.range(2500, 9000).mul(noise.click.cut.div(3000))).bpq(3)
      .gain(noise.click.vol.mul(v.click).mul(rand.range(0.3, 1)))
      .pan(rand)
      .orbit(1),

    // GLASS DROPS - hits are scattered: one half goes left on echo orbit 2
    // (0.75 s), the other half right on orbit 3 (1.125 s). Each hit has its own
    // touch (random gain) and a tiny random pitch offset.
    glassLane(MEL.degradeBy(0.5).add(note(rand.range(-0.08, 0.08))), 2, 0.1, 0.45, DT_L),
    glassLane(MEL.undegradeBy(0.5).add(note(rand.range(-0.08, 0.08))), 3, 0.55, 0.9, DT_R),

    // GLITCH GRAINS - the motif cut into stutters, bit-reduced and soft-clipped,
    // split over the same two echo orbits.
    grainLane(MEL.degradeBy(0.5), 2, 0.05, 0.5, DT_L),
    grainLane(MEL.undegradeBy(0.5), 3, 0.5, 0.95, DT_R),
  ).filter(audible)
}

// -- form: 96 bars -------------------------------------------------
const FORM = [
  { name: 'HAZE', bars: 16, values: { bed: 1, haze: 1, hiss: 1, dust: 1, click: 1, clickDeg: 0.92 } },
  { name: 'SWELL', bars: 16, values: { bed: 1, wall: 1, air: 1, sub: 1, haze: 1, hiss: 1, dust: 1, click: 1, clickDeg: 0.88, glass: 1 } },
  { name: 'PEAK', bars: 16, values: { bed: 1, wall: 1, air: 1, sub: 1, haze: 1, hiss: 1, rumble: 1, dust: 1, click: 1, clickDeg: 0.75, glass: 1, grain: 1, ply: 1 } },
  { name: 'PEAK2', bars: 16, values: { bed: 1, wall: 1, air: 1, sub: 1, haze: 1, hiss: 1, rumble: 1, dust: 1, click: 1, clickDeg: 0.6, glass: 1, grain: 1, ply: 3 } },
  { name: 'FADE', bars: 16, values: { bed: 1, wall: 1, air: 1, sub: 1, haze: 1, hiss: 1, dust: 1, click: 1, clickDeg: 0.88, glass: 1, grain: 1, ply: 2 } },
  { name: 'ASH', bars: 16, values: { bed: 1, sub: 1, haze: 1, hiss: 1, dust: 1, click: 1, clickDeg: 0.95, glass: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
