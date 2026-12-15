// MURCOF 01 v2 . meridian . 104 BPM . two pentatonic zones (G minor pent / D minor pent) . native arrange
// Style: Fernando Corona (Murcof) - Martes / Remembranza / Cosmos era.
//   minimal techno skeleton + slow chamber-string harmony + dry glitch clicks +
//   deep muffled kick + very large dark reverb + air/crackle texture.
// Lineup: 4 synthesized string voices (detuned saw ensemble, bowed swell), soft synth piano
//   (sparse, wide leaps, no tune), sub drone, 808 kick (muffled), click/glitch/rim/hat samples,
//   pink-noise air, crackle bed. No FM bells, no acoustic imitation samples.
// Harmony: NO chord progression and NO dominants. Every note comes from one of two
//   pentatonic pools that contain no semitone and no tritone:
//     zone 0 = G Bb C D F   (G minor pentatonic)
//     zone 1 = D F G A C    (D minor pentatonic)
//   Four string voices move on coprime periods (4/5/6/7 bars), so chords dissolve into
//   each other instead of changing in blocks.
// Form: 128 bars = MIST, STRINGS, PULSE, TURN, ROLL, DEEP, VOID, RETURN, DISSOLVE, TAIL.
// Energy = density + filter opening + reverb, not volume (instrument levels are constant).
// v2: rebalanced (v1 kept as reference). Pads/sub/air were masking everything: the sustained
//   bed (pads + sub) was as loud as the kick peak. Now about -12 dB under it; drums, piano and
//   glitch raised, reverb send lowered, strings high-passed so they do not double the sub.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 104
setcpm(BPM / 4) // one cycle = one 4/4 bar = about 2.31 s

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {}

// -- global mix ---------------------------------------------------
const verb = slider(0.65, 0, 1.4, 0.01)
const tape = slider(0.35, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick (808, muffled)',
      vol: slider(0.8, 0, 1, 0.01),
      cut: slider(110, 50, 400, 5),
      decay: slider(0.34, 0.08, 0.9, 0.01),
    },
    click: {
      name: 'Click',
      vol: slider(0.34, 0, 0.6, 0.01),
      cut: slider(7000, 50, 14000, 100),
    },
    hat: {
      name: 'Hats (soft)',
      vol: slider(0.14, 0, 0.4, 0.01),
    },
    rim: {
      name: 'Rim',
      vol: slider(0.3, 0, 0.6, 0.01),
    },
    glitch: {
      name: 'Glitch',
      vol: slider(0.28, 0, 0.6, 0.01),
      cut: slider(5200, 50, 12000, 100),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub drone',
      vol: slider(0.2, 0, 1.2, 0.01),
      cut: slider(70, 50, 120, 1),
    },
  },
  keys: {
    name: 'Keys',
    strLow: {
      name: 'Strings low',
      vol: slider(0.075, 0, 0.8, 0.01),
      cut: slider(520, 50, 3000, 10),
      att: slider(1.7, 0.05, 4, 0.05),
      rel: slider(3.4, 0.2, 6, 0.1),
    },
    strHigh: {
      name: 'Strings high',
      vol: slider(0.055, 0, 0.8, 0.01),
      cut: slider(1100, 50, 4000, 10),
      att: slider(1.2, 0.05, 4, 0.05),
      rel: slider(3.0, 0.2, 6, 0.1),
    },
    piano: {
      name: 'Soft piano',
      vol: slider(0.7, 0, 1.2, 0.01),
      cut: slider(1700, 50, 5000, 20),
      dec: slider(2.4, 0.3, 5, 0.1),
    },
  },
  atmos: {
    name: 'Atmos',
    air: {
      name: 'Air (pink noise)',
      vol: slider(0.06, 0, 0.4, 0.01),
      cut: slider(700, 50, 4000, 10),
    },
    crackle: {
      name: 'Crackle',
      vol: slider(0.05, 0, 0.25, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(6.5, 1, 10, 0.1),
    },
  },
}
const { drums, low, keys, atmos, fx } = instruments

// -- section-relative automation ----------------------------------
// Multipliers on knobs (x1 = neutral). Strings open towards DEEP, close in VOID/TAIL.
const AUTOMATION = [
  { path: 'keys.strLow.cut', points: [['MIST', 0, 0.55], ['MIST', 8, 0.7], ['STRINGS', 8, 1], ['PULSE', 16, 1.1], ['ROLL', 16, 1.3], ['DEEP', 8, 1.9], ['DEEP', 16, 1.4], ['VOID', 8, 0.6], ['RETURN', 16, 1.2], ['DISSOLVE', 16, 0.8], ['TAIL', 16, 0.45]] },
  { path: 'keys.strHigh.cut', points: [['MIST', 0, 0.5], ['STRINGS', 8, 1], ['PULSE', 16, 1.1], ['ROLL', 16, 1.4], ['DEEP', 8, 2.0], ['DEEP', 16, 1.5], ['VOID', 8, 0.55], ['RETURN', 16, 1.3], ['DISSOLVE', 16, 0.8], ['TAIL', 16, 0.4]] },
  { path: 'keys.piano.cut', points: [['MIST', 0, 0.8], ['PULSE', 0, 1], ['DEEP', 0, 1.3], ['DEEP', 16, 1.3], ['VOID', 0, 0.8], ['TAIL', 0, 0.7], ['TAIL', 16, 0.6]] },
  { path: 'drums.click.cut', points: [['PULSE', 0, 0.55], ['PULSE', 16, 0.9], ['ROLL', 16, 1.2], ['DEEP', 16, 1.6], ['RETURN', 0, 0.8], ['DISSOLVE', 16, 0.5]] },
  { path: 'atmos.air.cut', points: [['MIST', 0, 0.5], ['MIST', 8, 1], ['DEEP', 0, 1.4], ['DEEP', 16, 2.2], ['VOID', 8, 1], ['TAIL', 0, 1], ['TAIL', 16, 0.4]] },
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

// -- material -----------------------------------------------------
// One bar = 16 steps. B({ step: 'note' }) builds a bar with a few events.
const B = (o = {}) => Array.from({ length: 16 }, (_, i) => (o[i] !== undefined ? o[i] : '~')).join(' ')
const bars = (list) => m('<' + list.map((b) => '[' + B(b) + ']').join(' ') + '>')

// Soft piano: rare events, wide leaps, no tune, no stepwise motion. 8-bar loops.
// Index = zone + 2 * variation (0 G, 1 D, 2 G variant, 3 D variant).
const PIANO = [
  bars([{ 2: 'd4' }, {}, { 6: 'g3', 7: 'bb4' }, {}, { 10: 'f4' }, { 3: 'c4', 12: 'g4' }, {}, { 8: 'd3' }]),
  bars([{ 4: 'a3' }, {}, { 0: 'd4', 11: 'c5' }, {}, { 7: 'f3' }, { 13: 'g4' }, { 2: 'a4', 9: 'd3' }, {}]),
  bars([{}, { 5: 'bb3' }, {}, { 0: 'g4', 8: 'd5' }, {}, { 9: 'c4' }, { 3: 'f3', 4: 'c4' }, {}]),
  bars([{ 9: 'c4' }, {}, { 3: 'g3', 14: 'f5' }, {}, {}, { 6: 'd4' }, {}, { 1: 'a3', 12: 'f4' }]),
].map((p) => note(p))

// String voices: one long note per step, each voice on its own period (bars per note).
const voice = (notes, barsPerNote) => note(m('<' + notes + '>')).slow(barsPerNote)
const STR = [
  { // zone 0: G Bb C D F
    v1: voice('g2 c2 d2 bb1 g2 f2', 6),
    v2: voice('d3 g3 c3 f3 bb3 d3 g3', 4),
    v3: voice('bb3 d4 f4 c4 g3 d4', 5),
    v4: voice('f4 c5 g4 d5 bb4 g4 c5', 7),
  },
  { // zone 1: D F G A C
    v1: voice('d2 a1 g2 c2 f2 d2', 6),
    v2: voice('a2 d3 f3 c3 g2 a2 d3', 4),
    v3: voice('f3 c4 a3 d4 g3', 5),
    v4: voice('c5 a4 f4 d5 g4 c5', 7),
  },
]

// Sub drone follows the zone root very slowly.
const SUBS = [
  note(m('<g1 g1 c2 bb1>')).slow(8),
  note(m('<d2 d2 a1 g1>')).slow(8),
]

// Rhythm grids (16 steps). Sparse, dry, irregular - minimal techno skeleton.
const grooves = {
  kick: [
    m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
    m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'),
    m('x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~'),
    m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
  ],
  hat: [
    m('~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'),
    m('~ ~ x ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~'),
    m('x ~ x x ~ x ~ x x ~ x ~ ~ x x ~'),
  ],
  click: [
    m('~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~'),
    m('x ~ ~ x ~ ~ ~ x ~ x ~ ~ ~ ~ x ~'),
    m('~ x ~ ~ x ~ x ~ ~ x ~ x ~ ~ ~ x'),
  ],
}

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// Synthesized string ensemble: three detuned saws + soft triangle body, slow bowed attack,
// filter envelope that blooms with the note, chorus, long release (voices dissolve).
const strings = (pat, g, cut, att, rel) => stack(
  pat.s('sawtooth').gain(g),
  pat.ctranspose(0.12).s('sawtooth').gain(g.mul(0.7)),
  pat.ctranspose(-0.1).s('sawtooth').gain(g.mul(0.7)),
  pat.s('triangle').gain(g.mul(0.45)),
  )
  .clip(1)
  .attack(att).decay(2).sustain(0.9).release(rel)
  .lpf(cut).lpq(1).lpenv(1.1).lpa(att).lpd(2).lps(0.6)
  .hpf(95)
  .chorus(0.3)

// Soft synth piano: triangle body, tiny octave tine, sub-octave weight. Sparse and wet.
const piano = (pat, g, cut, dec) => stack(
  pat.s('triangle').gain(g).attack(0.004).decay(dec).sustain(0).release(1.2),
  pat.ctranspose(12).s('sine').gain(g.mul(0.16)).attack(0.001).decay(0.18).sustain(0).release(0.08),
  pat.ctranspose(-12).s('sine').gain(g.mul(0.35)).attack(0.002).decay(dec.mul(0.8)).sustain(0).release(0.8),
  )
  .clip(4)
  .lpf(cut).lpq(1).hpf(80)
  .delay(0.26).delaytime(0.43).delayfeedback(0.42)

// One reverb config per orbit: strings = orbit 3, piano = orbit 4, drums = orbit 1.
const wet3 = (p, amt) => p.room(verb.mul(amt)).roomsize(fx.reverb.size).roomlp(6500).roomdim(0.3).orbit(3)

// -- native arrange: one scene per section ------------------------
const SCENE_DEFAULTS = { zone: 0, ph: 0, pp: 0, km: 0, hm: 0, cm: 0, kick: 0, click: 0, hat: 0, rim: 0, glitch: 0, sub: 0, vo1: 0, vo2: 0, vo3: 0, vo4: 0, piano: 0, air: 0, crackle: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back by the section start.
  const autoAt = (path) => autoCurve(path).early(start)
  const z = v.zone
  const S = STR[z]
  const ph = v.ph
  return stack(
    // KICK - 808 bd, low-passed hard and short: a muffled thump, not a punch.
    s('bd').bank('RolandTR808').struct(grooves.kick[Math.min(v.km, 3)])
      .gain(drums.kick.vol.mul(v.kick).mul(m('<1 .8 .9 .7>')))
      .lpf(drums.kick.cut).lpq(1)
      .decay(drums.kick.decay).sustain(0).release(0.1)
      .room(verb.mul(0.3)).roomsize(fx.reverb.size),

    // CLICK - dry micro-clicks, irregular, panned loosely.
    s('click').n(m('<0 2 1 3>')).struct(grooves.click[Math.min(v.cm, 2)])
      .gain(drums.click.vol.mul(v.click).mul(m('<1 .7 .85 .6>')))
      .hpf(1500).lpf(drums.click.cut.mul(autoAt('drums.click.cut')))
      .pan(rand.mul(0.6).add(0.2))
      .room(verb.mul(0.4)).roomsize(fx.reverb.size),

    // HATS - barely there ticks (TR-909 closed), high-passed and soft.
    s('hh').bank('RolandTR909').struct(grooves.hat[Math.min(v.hm, 2)])
      .gain(drums.hat.vol.mul(v.hat).mul(m('<1 .5 .75 .6>')))
      .hpf(7000).lpf(12000)
      .pan(rand.mul(0.3).add(0.35))
      .room(verb.mul(0.3)).roomsize(fx.reverb.size),

    // RIM - one dry accent, wandering through the bar every four bars.
    s('rim').struct(m('<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]>'))
      .gain(drums.rim.vol.mul(v.rim))
      .hpf(500)
      .room(verb.mul(0.5)).roomsize(fx.reverb.size),

    // GLITCH - rare grains, eight different slices, one or two a bar group.
    s('glitch').n(m('<0 3 5 1 2 6 4 7>'))
      .struct(m('<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~] ~ ~ ~ [~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] ~ ~ ~>'))
      .gain(drums.glitch.vol.mul(v.glitch))
      .hpf(600).lpf(drums.glitch.cut)
      .pan(rand.mul(0.8).add(0.1))
      .room(verb.mul(0.5)).roomsize(fx.reverb.size),

    // SUB DRONE - sine on the zone root, very slow, dry and centred.
    SUBS[z].early(ph).s('sine')
      .gain(low.sub.vol.mul(v.sub))
      .lpf(low.sub.cut).clip(1)
      .attack(0.5).decay(1).sustain(1).release(1.6)
      .pan(0.5)
      .orbit(2),

    // STRINGS - four independent voices; the harmony is whatever the periods line up to.
    wet3(strings(S.v1.early(ph), keys.strLow.vol.mul(v.vo1), keys.strLow.cut.mul(autoAt('keys.strLow.cut')), keys.strLow.att, keys.strLow.rel)
      .pan(0.5), 0.8),
    wet3(strings(S.v2.early(ph), keys.strLow.vol.mul(v.vo2), keys.strLow.cut.mul(autoAt('keys.strLow.cut')), keys.strLow.att, keys.strLow.rel)
      .pan(0.42), 0.8),
    wet3(strings(S.v3.early(ph), keys.strHigh.vol.mul(v.vo3), keys.strHigh.cut.mul(autoAt('keys.strHigh.cut')), keys.strHigh.att, keys.strHigh.rel)
      .pan(0.6), 0.8),
    wet3(strings(S.v4.early(ph), keys.strHigh.vol.mul(v.vo4), keys.strHigh.cut.mul(autoAt('keys.strHigh.cut')), keys.strHigh.att, keys.strHigh.rel)
      .pan(sine.slow(14).range(0.3, 0.7)), 0.9),

    // PIANO - almost nothing; the reverb tail is the instrument.
    piano(PIANO[v.pp], keys.piano.vol.mul(v.piano), keys.piano.cut.mul(autoAt('keys.piano.cut')), keys.piano.dec)
      .room(verb.mul(1.1)).roomsize(fx.reverb.size).roomlp(6500).roomdim(0.3)
      .pan(sine.slow(10).range(0.4, 0.6))
      .orbit(4),

    // AIR - slow pink-noise bed, band-limited (breath of the hall).
    s('pink').slow(8)
      .gain(atmos.air.vol.mul(v.air))
      .lpf(atmos.air.cut.mul(autoAt('atmos.air.cut'))).hpf(120)
      .pan(sine.slow(11).range(0.3, 0.7)),

    // CRACKLE - tape bed.
    s('crackle')
      .gain(atmos.crackle.vol.mul(tape).mul(v.crackle))
      .hpf(1800),
  ).filter(audible)
}

// Voices on (vo1..vo4), zone (0 = G pent, 1 = D pent), ph = phase shift in bars so each
// section starts on a different point of the 4/5/6/7-bar cycle.
const FORM = [
  { name: 'MIST', bars: 8, values: { zone: 0, ph: 0, sub: 1, vo1: 1, air: 1, crackle: 1 } },
  { name: 'STRINGS', bars: 8, values: { zone: 0, ph: 2, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 0, air: 0.8, crackle: 0.7, glitch: 0.5 } },
  { name: 'PULSE', bars: 16, values: { zone: 0, ph: 5, km: 1, hm: 0, cm: 0, kick: 1, click: 0.7, hat: 0.5, glitch: 0.5, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 0, air: 0.6, crackle: 0.5 } },
  { name: 'TURN', bars: 8, values: { zone: 1, ph: 1, cm: 1, click: 1, glitch: 1, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 1, air: 0.7, crackle: 0.5 } },
  { name: 'ROLL', bars: 16, values: { zone: 1, ph: 3, km: 2, hm: 1, cm: 1, kick: 1, click: 1, hat: 0.7, rim: 0.7, glitch: 1, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 1, air: 0.6, crackle: 0.4 } },
  { name: 'DEEP', bars: 16, values: { zone: 1, ph: 6, km: 3, hm: 2, cm: 2, kick: 1, click: 1, hat: 1, rim: 1, glitch: 1, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 3, air: 1, crackle: 0.3 } },
  { name: 'VOID', bars: 8, values: { zone: 0, ph: 7, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 2, air: 1, crackle: 0.8 } },
  { name: 'RETURN', bars: 16, values: { zone: 0, ph: 2, km: 2, hm: 1, cm: 1, kick: 1, click: 1, hat: 0.7, rim: 0.6, glitch: 0.8, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 2, air: 0.7, crackle: 0.4 } },
  { name: 'DISSOLVE', bars: 16, values: { zone: 1, ph: 4, km: 0, cm: 0, kick: 1, click: 0.5, glitch: 0.6, sub: 1, vo1: 1, vo2: 1, vo3: 1, vo4: 1, piano: 1, pp: 3, air: 0.8, crackle: 0.7 } },
  { name: 'TAIL', bars: 16, values: { zone: 1, ph: 9, sub: 1, vo1: 1, vo4: 1, piano: 1, pp: 1, air: 1, crackle: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
