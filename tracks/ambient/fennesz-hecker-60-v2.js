// FENNESZ / HECKER - "Static Bloom" v2 - 60 BPM - D / B pentatonic - native arrange
// v2: harmony rebuilt. v1 had chord changes with semitone clashes and tritones
// (horror). Now ONE pentatonic pool (D E F# A B): no minor 2nds, no tritones, so
// any voice may sit against any other. No chord progression at all: five
// independent drone voices change note at different times (slots of 10, 7, 9,
// 13 and 11 bars), every change is a long crossfade, the sub root and the haze
// move on their own cycles. The harmony drifts, it never "changes".
// Style: overloaded soundscapes. A folded saw wall, tonal noise haze,
// glitch grains of a sparse motif, crackle and digital clicks.
// No drums on purpose: the form is breathing, not a groove.
// Form (96 bars, ~6:24): HAZE 16, SWELL 16, PEAK 16, PEAK2 16, FADE 16, ASH 16.
//
// LOUDNESS RULE (drive / fold):
//   every distorting stage gets an automatic make-up: the postgain / distortvol
//   is computed from the CURRENT drive value (foldComp / shapeComp). When the
//   drive slider or its automation goes up, the level is pulled down by itself.
//   `trim` next to each drive is the manual correction on top of that.
//   Wall also has a compressor after the fold as a safety net.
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
      vol: slider(0.1, 0, 0.4, 0.005),
      cut: slider(1100, 50, 5000, 20),
      drive: slider(1.6, 0, 8, 0.1),
      trim: slider(1, 0.2, 1.6, 0.01),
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
      vol: slider(1.2, 0, 3, 0.05),
      q: slider(14, 2, 30, 0.5),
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
      name: 'Glass motif',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(3200, 50, 8000, 50),
      dec: slider(1.8, 0.2, 4, 0.05),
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
  { path: 'drone.wall.cut', points: [['SWELL', 0, 0.5], ['SWELL', 15, 1], ['PEAK', 0, 1.1], ['PEAK', 15, 1.6], ['PEAK2', 0, 1.2], ['PEAK2', 15, 1.9], ['FADE', 0, 0.8], ['FADE', 15, 0.4]] },
  { path: 'drone.wall.drive', points: [['SWELL', 0, 0.3], ['SWELL', 15, 0.6], ['PEAK', 0, 0.8], ['PEAK', 15, 1], ['PEAK2', 0, 1], ['PEAK2', 15, 1.5], ['FADE', 0, 0.5], ['FADE', 15, 0.15]] },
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
// Pool: D E F# A B (= D major pentatonic = B minor pentatonic). Darkness comes
// from the B root under it and from register + drive, never from the notes.
// The dominant (A) is only a passing inner tone; roots and the motif avoid it.
// Voice = [notes, slot length in bars]. Coprime slots => the stack never repeats
// in any audible way and no two voices ever change together.
const VOICES = [
  ['d3 b2 e3 f#3 d3', 10],
  ['f#3 e3 b3 d4 a3 f#3', 7],
  ['b3 d4 f#4 e4 d4 b3 e4', 9],
  ['f#4 b4 e4 d5 f#4', 13],
  ['e5 d5 f#5 b4 e5 f#5', 11],
]
const ROOTS = ['d1', 'b1', 'e1', 'b1', 'd1'] // 12 bars each
// tonal haze centres (Hz): e5 f#5 d5 b5 f#5 e5, 6 bars each
const HAZE_HZ = [659, 740, 587, 988, 740, 659]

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
const voiceLoop = (v) => note(m('<' + v[0] + '>').slow(v[1]))
const rootLoop = () => note(m('<' + ROOTS.join(' ') + '>').slow(12))
const hazeLoop = () => m('<' + HAZE_HZ.join(' ') + '>').slow(6)
const motifLoop = () => note(m('<' + MOTIF.map((b) => '[' + b + ']').join(' ') + '>'))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- scene ---------------------------------------------------------
const SCENE_DEFAULTS = { bed: 0, wall: 0, sub: 0, haze: 0, rumble: 0, dust: 0, click: 0, clickDeg: 0.85, glass: 0, grain: 0, ply: 1 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  const G = (p) => p.early(start) // global time
  const VO = VOICES.map((x) => G(voiceLoop(x)))
  const MEL = G(motifLoop())
  const ROOT = G(rootLoop())
  const wallDrive = drone.wall.drive.mul(autoAt('drone.wall.drive'))
  const grainDrive = lead.grain.drive
  return stack(
    // ORGAN BED - clean partials of the five voices. Harmonic anchor, not driven.
    stack(
      ...VO.map((p) => stack(
        p.s('sine').gain(drone.bed.vol.mul(v.bed)),
        p.ctranspose(12).s('sine').gain(drone.bed.vol.mul(v.bed).mul(0.3)),
        p.s('triangle').gain(drone.bed.vol.mul(v.bed).mul(0.12)),
      )),
    )
      .attack(drone.bed.att).sustain(1).release(8)
      .lpf(drone.bed.cut.mul(autoAt('drone.bed.cut'))).lpq(1)
      .chorus(0.3)
      .room(verb.mul(0.8)).roomsize(fx.reverb.size)
      .pan(sine.slow(29).range(0.4, 0.6))
      .orbit(1),

    // WALL - detuned saws on the three low voices, filter blooms inside every note, then
    // fold. Make-up gain follows the drive value; compressor catches the rest.
    stack(VO[0].ctranspose(-12), VO[0], VO[1], VO[2]).s('supersaw')
      .gain(drone.wall.vol.mul(v.wall))
      .attack(5).decay(2).sustain(1).release(8)
      .hpf(60)
      .lpf(drone.wall.cut.mul(autoAt('drone.wall.cut'))).lpq(2)
      .lpenv(2).lpa(6).lpd(10).lps(0.4)
      .distort(wallDrive).distorttype('fold')
      .distortvol(foldComp(wallDrive).mul(drone.wall.trim))
      .compressor('-24:6:10:0.02:0.25')
      .room(verb.mul(0.9)).roomsize(fx.reverb.size)
      .pan(sine.slow(23).range(0.3, 0.7))
      .orbit(1),

    // SUB - sine root (D / B / E), 12-bar slots, long crossfades.
    stack(
      ROOT.s('sine').gain(drone.sub.vol.mul(v.sub)),
      ROOT.ctranspose(12).s('sine').gain(drone.sub.vol.mul(v.sub).mul(0.3)),
    )
      .attack(6).sustain(1).release(8)
      .lpf(drone.sub.cut)
      .pan(0.5)
      .orbit(1),

    // TONAL HAZE - pink noise through a high-Q bandpass on a pool tone.
    G(s('pink').slow(6))
      .bpf(G(hazeLoop())).bpq(noise.haze.q)
      .attack(4).sustain(1).release(6)
      .gain(noise.haze.vol.mul(v.haze))
      .room(verb.mul(0.9)).roomsize(fx.reverb.size)
      .pan(sine.slow(17).range(0.2, 0.8))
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

    // GLASS MOTIF - soft triangle + sine octave, long tail into a feedback delay.
    stack(
      MEL.s('triangle').gain(lead.glass.vol.mul(v.glass))
        .attack(0.03).decay(lead.glass.dec).sustain(0.1).release(3),
      MEL.ctranspose(12).s('sine').gain(lead.glass.vol.mul(v.glass).mul(0.3))
        .attack(0.02).decay(lead.glass.dec.mul(0.6)).sustain(0).release(2),
    )
      .clip(8)
      .lpf(lead.glass.cut.mul(autoAt('lead.glass.cut'))).lpq(1)
      .chorus(0.35)
      .delay(0.45).delaytime(0.75).delayfeedback(0.58)
      .room(verb.mul(1.0)).roomsize(fx.reverb.size)
      .pan(sine.slow(13).range(0.35, 0.65))
      .orbit(2),

    // GLITCH GRAINS - the motif cut into stutters, bit-reduced and soft-clipped.
    // shape postgain follows the drive; crush stays at a polite 10 bits.
    MEL.ply(v.ply).every(8, (p) => p.ply(4)).degradeBy(0.3)
      .s('sawtooth')
      .gain(lead.grain.vol.mul(v.grain))
      .attack(0.002).decay(0.12).sustain(0).release(0.05).clip(0.15)
      .hpf(300).lpf(lead.grain.cut).lpq(1)
      .crush(10)
      .shape(grainDrive).postgain(shapeComp(grainDrive).mul(lead.grain.trim))
      .delay(0.3).delaytime(0.75).delayfeedback(0.58)
      .room(verb.mul(0.7)).roomsize(fx.reverb.size)
      .pan(rand)
      .orbit(2),
  ).filter(audible)
}

// -- form: 96 bars -------------------------------------------------
const FORM = [
  { name: 'HAZE', bars: 16, values: { bed: 1, haze: 1, dust: 1, click: 1, clickDeg: 0.92 } },
  { name: 'SWELL', bars: 16, values: { bed: 1, wall: 1, sub: 1, haze: 1, dust: 1, click: 1, clickDeg: 0.88, glass: 1 } },
  { name: 'PEAK', bars: 16, values: { bed: 1, wall: 1, sub: 1, haze: 1, rumble: 1, dust: 1, click: 1, clickDeg: 0.75, glass: 1, grain: 1, ply: 1 } },
  { name: 'PEAK2', bars: 16, values: { bed: 1, wall: 1, sub: 1, haze: 1, rumble: 1, dust: 1, click: 1, clickDeg: 0.6, glass: 1, grain: 1, ply: 3 } },
  { name: 'FADE', bars: 16, values: { bed: 1, wall: 1, sub: 1, haze: 1, dust: 1, click: 1, clickDeg: 0.88, glass: 1, grain: 1, ply: 2 } },
  { name: 'ASH', bars: 16, values: { bed: 1, sub: 1, haze: 1, dust: 1, click: 1, clickDeg: 0.95, glass: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
