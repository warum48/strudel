// MURCOF-STYLE · fog v2 (lighter: v1 stalled at the PIANO entry) · 100 BPM · D aeolian (no leading tone) · native arrange
// Lineup (all synthesized, only the drums are samples):
//   strings  — detuned supersaw pad, slow attack, long release (open fifths/sus, no thirds)
//   piano    — soft triangle electric piano, sparse 1-2 note cells, huge hall (no bells)
//   drone    — low-passed saw bed + sine sub, one root per 4 bars
//   drums    — muffled 909 kick, dry brush snare, quiet hat ticks, clicks, glitch cuts
//   atmos    — crackle + pink hiss
// Harmony: Dsus2 → Bbsus → Fsus2 → Gsus2, 4 bars each (16-bar cycle).
// No dominants, no resolutions, no leading tone, no stepwise "singing" lines.
// Form (144 bars ≈ 5:46): INTRO 8 · PAD 16 · PIANO 16 · BEAT1 16 · BEAT2 16
//   · BREAK 16 · PEAK 16 · THIN 8 · BEAT2B 16 · OUTRO 8 · OUTRO2 8.
// v2 changes vs v1: roomsize 6→3.5; 4 reverb orbits→2 (drums, keys); drone/sub dry;
//   strings 3 notes × unison 2 (was 4 × 3), release 3.2→2.4; piano 2 layers (was 3),
//   clip 12→8, release shorter. Same notes, form, harmony and sections.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 100
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2400 ms

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {}

// ── global mix ───────────────────────────────────────────────────
const verb = slider(0.55, 0, 1, 0.01)
const tape = slider(0.5, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(95, 50, 400, 5),
      decay: slider(0.3, 0.05, 0.8, 0.01),
    },
    snare: {
      name: 'Brush snare',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(2600, 50, 8000, 50),
    },
    hat: {
      name: 'Hat ticks',
      vol: slider(0.07, 0, 0.3, 0.01),
    },
    click: {
      name: 'Clicks',
      vol: slider(0.2, 0, 0.8, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    glitch: {
      name: 'Glitch cuts',
      vol: slider(0.14, 0, 0.6, 0.01),
      cut: slider(7000, 50, 16000, 100),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.6, 0, 1.4, 0.01),
      cut: slider(80, 50, 120, 1),
    },
    drone: {
      name: 'Low drone',
      vol: slider(0.42, 0, 1.2, 0.01),
      cut: slider(420, 50, 1200, 10),
      att: slider(1.6, 0.05, 3, 0.05),
    },
  },
  keys: {
    name: 'Keys',
    strings: {
      name: 'Strings pad',
      vol: slider(0.55, 0, 1.4, 0.01),
      cut: slider(1100, 50, 4000, 20),
      att: slider(1.4, 0.05, 3, 0.05),
      rel: slider(2.4, 0.2, 6, 0.1),
    },
    piano: {
      name: 'Soft piano',
      vol: slider(0.9, 0, 1.8, 0.01),
      cut: slider(1800, 50, 5000, 20),
      dec: slider(1.8, 0.2, 3, 0.05),
    },
  },
  atmos: {
    name: 'Atmos',
    vinyl: {
      name: 'Crackle',
      vol: slider(0.05, 0, 0.25, 0.01),
    },
    hiss: {
      name: 'Tape hiss',
      vol: slider(0.035, 0, 0.15, 0.005),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(3.5, 1, 8, 0.1),
    },
  },
}
const { drums, low, keys, atmos, fx } = instruments

// ── automation (section-relative; filters only, levels stay constant) ──
const AUTOMATION = [
  { path: 'keys.strings.cut', points: [['PAD', 0, 0.5], ['PAD', 15, 1], ['BEAT2', 0, 1.2], ['BREAK', 0, 0.65], ['BREAK', 15, 1.5], ['PEAK', 0, 1.35], ['THIN', 0, 1], ['BEAT2B', 15, 1], ['OUTRO', 0, 0.1], ['OUTRO2', 0, 0.2]] },
  { path: 'low.drone.cut', points: [['INTRO', 0, 0.6], ['PAD', 0, 1], ['BEAT2', 0, 1.3], ['BREAK', 0, 0.7], ['PEAK', 0, 1.4], ['OUTRO', 0, 1], ['OUTRO2', 7, 0.5]] },
  { path: 'keys.piano.cut', points: [['PIANO', 0, 0.8], ['BEAT2', 0, 1], ['BREAK', 0, 0.75], ['PEAK', 0, 1.2], ['OUTRO', 0, 0.9], ['OUTRO', 7, 0.6]] },
  { path: 'drums.kick.cut', points: [['BEAT1', 0, 0.85], ['PEAK', 0, 1.15]] },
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
  const pts = autoPoints(path).sort((a, b) => a[0] - b[0])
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

// ── material ─────────────────────────────────────────────────────
// One root / chord per 4 bars. Every section restarts the 16-bar cycle.
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

const CHORDS = note(m('<[d3,a3,e4] [bb2,f3,c4] [f3,c4,g4] [g3,d4,a4]>/4'))
const DRONE = note(m('<d3 bb2 f3 g2>/4'))
const SUBN = note(m('<d2 bb1 f2 g1>/4'))

// @roots d d d d bb bb bb bb f f f f g g g g
// Cell: root + open fifth, a held reply, long rests. Last bar of each chord breathes.
const PIANO_A = phrase([
  'a3 ~ ~ ~ ~ ~ ~ ~ e4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ d4 ~ ~ ~',
  'a3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ e4 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'f3 ~ ~ ~ ~ ~ ~ ~ c4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ bb3 ~ ~ ~',
  'f3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ c4 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'c4 ~ ~ ~ ~ ~ ~ ~ g4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ f4 ~ ~ ~',
  'c4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ g3 ~ ~ ~ ~ ~ ~ ~ ~ ~',
  'd4 ~ ~ ~ ~ ~ ~ ~ a4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ g4 ~ ~ ~',
  'd4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ a3 ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
// Same cells, shifted in time and doubled one octave down — slightly denser for PEAK/THIN.
const PIANO_B = phrase([
  'd3 ~ ~ a3 ~ ~ ~ ~ e4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ a3 ~ ~ ~ ~ ~ d4 ~ ~ ~ ~ ~',
  'd3 ~ ~ a3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ e4 ~ ~ ~ a4 ~ ~ ~',
  'bb2 ~ ~ f3 ~ ~ ~ ~ c4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ f3 ~ ~ ~ ~ ~ bb3 ~ ~ ~ ~ ~',
  'bb2 ~ ~ f3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ c4 ~ ~ ~ f4 ~ ~ ~',
  'f3 ~ ~ c4 ~ ~ ~ ~ g4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ c4 ~ ~ ~ ~ ~ f4 ~ ~ ~ ~ ~',
  'f3 ~ ~ c4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ g3 ~ ~ ~ c4 ~ ~ ~',
  'g3 ~ ~ d4 ~ ~ ~ ~ a4 ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ d4 ~ ~ ~ ~ ~ g4 ~ ~ ~ ~ ~',
  'g3 ~ ~ d4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ a3 ~ ~ ~ d4 ~ ~ ~',
])
const PIANO_PARTS = [note(PIANO_A), note(PIANO_B)]

// Rhythm sets, picked by `mode`: 0 sparse heartbeat · 1 broken halftime · 2 soft four.
const grooves = {
  kick: [
    m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'),
    m('x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~'),
    m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
  ],
  snare: [
    m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
    m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x'),
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
  ],
  hat: [
    m('~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x'),
    m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x ~ ~'),
    m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  ],
  click: [
    m('~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~'),
    m('~ x ~ ~ ~ x ~ ~ ~ ~ x ~ ~ x ~ ~'),
    m('~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~'),
  ],
  glitch: [
    m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~'),
    m('~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~'),
    m('~ ~ x ~ ~ x ~ ~ ~ x ~ ~ ~ ~ x x'),
  ],
}

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ── voices ───────────────────────────────────────────────────────
// Soft piano: triangle body plus a quiet octave below.
const softPiano = (pat, g, cut, dec) => stack(
  pat.s('triangle').gain(g).attack(0.004).decay(dec).sustain(0).release(1.0),
  pat.ctranspose(-12).s('sine').gain(g.mul(0.18)).attack(0.004).decay(dec).sustain(0).release(0.6),
  )
  .clip(8)
  .lpf(cut).lpq(1)

// ── native arrange: one scene per section ─────────────────────────
const SCENE_DEFAULTS = { mode: 0, kick: 0, snare: 0, hat: 0, click: 0, glitch: 0, sub: 0, drone: 0, strings: 0, piano: 0, pianoPart: 0, vinyl: 0, hiss: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back by the section start.
  const autoAt = (path) => autoCurve(path).early(start)
  const mode = v.mode ?? 0
  const pianoPat = PIANO_PARTS[v.pianoPart ?? 0] || PIANO_PARTS[0]
  return stack(
    // KICK — muffled, low-passed, no shape/distortion. Also ducks orbit 2 (sub + drone).
    s('bd').bank('RolandTR909').struct(grooves.kick[mode])
      .gain(drums.kick.vol.mul(v.kick))
      .lpf(drums.kick.cut.mul(autoAt('drums.kick.cut'))).lpq(1)
      .decay(drums.kick.decay).sustain(0).release(0.08)
      .room(verb.mul(0.05)).roomsize(fx.reverb.size)
      .duckorbit(2).duckdepth(0.4).duckattack(0.2),

    // BRUSH SNARE — dry 909 snare, band-limited, wet tail. Sparse.
    s('sd').bank('RolandTR909').struct(grooves.snare[mode])
      .gain(drums.snare.vol.mul(v.snare))
      .hpf(250).lpf(drums.snare.cut)
      .room(verb.mul(0.5)).roomsize(fx.reverb.size),

    // HAT TICKS — very quiet, uneven.
    s('hh').bank('RolandTR909').struct(grooves.hat[mode])
      .gain(drums.hat.vol.mul(v.hat).mul(m('<1 .6 .85 .5>')))
      .hpf(7000)
      .pan(rand.mul(0.4).add(0.3)),

    // CLICKS — short dirt clicks, scattered across the field, wet.
    s('click').n(m('<0 1 2 3 1 0 3 2>')).struct(grooves.click[mode])
      .gain(drums.click.vol.mul(v.click))
      .hpf(1500).lpf(drums.click.cut)
      .pan(rand.mul(0.7).add(0.15))
      .room(verb.mul(0.45)).roomsize(fx.reverb.size),

    // GLITCH CUTS — rare micro-edits, never a pattern you can hum.
    s('glitch').n(m('<0 3 7 5 2 6 1 4>')).struct(grooves.glitch[mode])
      .gain(drums.glitch.vol.mul(v.glitch))
      .hpf(500).lpf(drums.glitch.cut).clip(0.6)
      .pan(rand.mul(0.6).add(0.2))
      .room(verb.mul(0.3)).roomsize(fx.reverb.size),

    // SUB — sine on the chord root, one note per 4 bars.
    SUBN.s('sine')
      .gain(low.sub.vol.mul(v.sub))
      .attack(0.3).decay(1).sustain(1).release(1.5)
      .lpf(low.sub.cut).hpf(30)
      .pan(0.5)
      .orbit(2),

    // LOW DRONE — low-passed saw bed, slow swell, one root per 4 bars.
    DRONE.s('sawtooth')
      .gain(low.drone.vol.mul(v.drone))
      .attack(low.drone.att).decay(1).sustain(0.9).release(2.5)
      .lpf(low.drone.cut.mul(autoAt('low.drone.cut'))).lpq(1)
      .hpf(60)
      .pan(sine.slow(16).range(0.4, 0.6))
      .orbit(2),

    // STRINGS — detuned supersaw chords, open fifths, 4 bars each, slow bloom.
    CHORDS.s('supersaw').unison(2).detune(0.1).spread(0.7)
      .gain(keys.strings.vol.mul(v.strings))
      .attack(keys.strings.att).decay(1).sustain(0.85).release(keys.strings.rel)
      .hpf(120).lpf(keys.strings.cut.mul(autoAt('keys.strings.cut'))).lpq(1)
      .room(verb.mul(1.0)).roomsize(fx.reverb.size)
      .pan(sine.slow(24).range(0.35, 0.65))
      .orbit(3),

    // PIANO — soft, sparse, drowned in hall.
    softPiano(pianoPat, keys.piano.vol.mul(v.piano), keys.piano.cut.mul(autoAt('keys.piano.cut')), keys.piano.dec)
      .room(verb.mul(1.0)).roomsize(fx.reverb.size)
      .pan(0.5)
      .orbit(3),

    // CRACKLE + HISS — constant bed.
    s('crackle')
      .gain(atmos.vinyl.vol.mul(tape).mul(v.vinyl))
      .hpf(1800),
    s('pink').slow(8)
      .gain(atmos.hiss.vol.mul(tape).mul(v.hiss))
      .attack(0.5).release(0.5)
      .hpf(5000),
  ).filter(audible)
}

// Levels are constant: sections only switch layers on/off (0/1), apart from the
// quiet percussion/noise accents.
const FORM = [
  { name: 'INTRO', bars: 8, values: { drone: 1, vinyl: 1, hiss: 1, glitch: 0.5 } },
  { name: 'PAD', bars: 16, values: { drone: 1, sub: 1, strings: 1, vinyl: 1, hiss: 1, click: 0.5, glitch: 0.5 } },
  { name: 'PIANO', bars: 16, values: { drone: 1, sub: 1, strings: 1, piano: 1, vinyl: 1, hiss: 1, click: 0.5, glitch: 0.5 } },
  { name: 'BEAT1', bars: 16, values: { mode: 0, kick: 1, hat: 0.5, click: 1, glitch: 0.7, drone: 1, sub: 1, strings: 1, piano: 1, vinyl: 0.6, hiss: 1 } },
  { name: 'BEAT2', bars: 16, values: { mode: 1, kick: 1, snare: 1, hat: 1, click: 1, glitch: 1, drone: 1, sub: 1, strings: 1, piano: 1, vinyl: 0.6, hiss: 1 } },
  { name: 'BREAK', bars: 16, values: { glitch: 0.5, click: 0.3, drone: 1, strings: 1, piano: 1, vinyl: 1, hiss: 1 } },
  { name: 'PEAK', bars: 16, values: { mode: 2, kick: 1, snare: 1, hat: 1, click: 1, glitch: 1, drone: 1, sub: 1, strings: 1, piano: 1, pianoPart: 1, vinyl: 0.6, hiss: 1 } },
  { name: 'THIN', bars: 8, values: { mode: 0, kick: 1, click: 0.5, glitch: 0.5, drone: 1, sub: 1, strings: 1, piano: 1, pianoPart: 1, vinyl: 1, hiss: 1 } },
  { name: 'BEAT2B', bars: 16, values: { mode: 1, kick: 1, snare: 1, hat: 1, click: 1, glitch: 1, drone: 1, sub: 1, strings: 1, piano: 1, vinyl: 0.6, hiss: 1 } },
  { name: 'OUTRO', bars: 8, values: { drone: 1, strings: 1, piano: 1, vinyl: 1, hiss: 1, glitch: 0.3 } },
  { name: 'OUTRO2', bars: 8, values: { drone: 1, vinyl: 1, hiss: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
