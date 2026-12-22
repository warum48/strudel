// TOBIN · LOW TIDE · 104 BPM · G minor · 4/4 · 104 bars (~4:00)
// Broken downtempo jazz: spliced breaks + "found object" kit (orchestral bass drum,
// rope snare, cajon, brake drum, darbuka), bowed vibraphone, soft vibes, piano cut-ups.
// No dominant chords: maj7#11, m9, m11 and one phrygian sus.
// INTRO 8 · HEAD 16 · CRATES 16 · BRIDGE 8 · HEAD2 16 · UNDERTOW 8 · FLOOD 24 · OUTRO 8
const BPM = 104
setcpm(BPM / 4)

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/vcsl.json')
  samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/piano.json')
}

const UI = {}

const instruments = {
  drums: { name: 'Drums',
    brk:    { name: 'Break',       vol: slider(0.55, 0, 1.2, 0.01), cut: slider(9000, 50, 14000, 50) },
    air:    { name: 'Break air',   vol: slider(0.24, 0, 0.8, 0.01), cut: slider(3200, 50, 8000, 50) },
    kick:   { name: 'Bass drum',   vol: slider(0.7, 0, 1.5, 0.01),  cut: slider(900, 50, 4000, 10) },
    snare:  { name: 'Rope snare',  vol: slider(0.55, 0, 1.2, 0.01), cut: slider(8000, 50, 14000, 50) },
    cajon:  { name: 'Cajon',       vol: slider(0.35, 0, 1, 0.01) },
    metal:  { name: 'Brake drum',  vol: slider(0.14, 0, 0.6, 0.01) },
    shaker: { name: 'Shaker',      vol: slider(0.22, 0, 0.8, 0.01) },
    fill:   { name: 'Darbuka/toms',vol: slider(0.45, 0, 1, 0.01) },
  },
  low: { name: 'Low',
    bass: { name: 'Double bass', vol: slider(0.5, 0, 0.9, 0.01),  cut: slider(520, 50, 2000, 10) },
    wood: { name: 'Bass wood',   vol: slider(0.35, 0, 1, 0.01),   cut: slider(900, 50, 3000, 10) },
  },
  keys: { name: 'Keys',
    bow:   { name: 'Bowed vibes', vol: slider(0.3, 0, 1, 0.01),    cut: slider(2600, 50, 9000, 50) },
    vibes: { name: 'Soft vibes',  vol: slider(0.5, 0, 1.2, 0.01),  cut: slider(5000, 50, 12000, 50) },
    piano: { name: 'Piano cuts',  vol: slider(0.45, 0, 1.2, 0.01), cut: slider(2400, 50, 9000, 50) },
    ghost: { name: 'Tape swell',vol: slider(0.4, 0, 1.2, 0.01),  cut: slider(1800, 50, 8000, 50) },
    harp:  { name: 'Psaltery',    vol: slider(0.25, 0, 0.8, 0.01), cut: slider(4200, 50, 12000, 50) },
  },
  atmos: { name: 'Atmos',
    dust: { name: 'Vinyl dust', vol: slider(0.12, 0, 0.5, 0.01) },
    sea:  { name: 'Ocean/gong', vol: slider(0.25, 0, 0.8, 0.01) },
  },
  fx: { reverb: { name: 'Reverb', size: slider(5, 1, 8, 0.1) } },
}
const { drums, low, keys, atmos, fx } = instruments

// ── helpers ──────────────────────────────────────────────────────
const bars = (list) => m('<' + list.map((b) => '[' + b + ']').join(' ') + '>')

// ── harmony: A (8 bars) and B (bridge, 8 bars) ───────────────────
// @roots g g eb db c ab bb d
const A = [
  ['bb3', 'd4', 'f4', 'a4'],    // Gm9
  ['bb3', 'd4', 'f4', 'a4'],
  ['g3', 'a3', 'd4', 'f4'],     // Ebmaj9#11
  ['f3', 'g3', 'c4', 'eb4'],    // Dbmaj7#11
  ['eb3', 'g3', 'bb3', 'd4'],   // Cm9
  ['g3', 'c4', 'd4', 'eb4'],    // Abmaj7#11
  ['ab3', 'c4', 'db4', 'f4'],   // Bbm9
  ['eb3', 'g3', 'a3', 'c4'],    // D phrygian sus
]
const A_ROOT = m('<31 31 39 37 36 32 34 38>')
const B = [
  ['gb3', 'bb3', 'db4', 'f4'],  // Ebm9
  ['gb3', 'bb3', 'db4', 'f4'],
  ['eb3', 'f3', 'bb3', 'd4'],   // Bmaj7#11 (d# = eb)
  ['eb3', 'f3', 'bb3', 'd4'],
  ['gb3', 'a3', 'bb3', 'd4'],   // Gm(maj9)
  ['gb3', 'a3', 'bb3', 'd4'],
  ['g3', 'bb3', 'c4', 'eb4'],   // Abmaj9
  ['eb3', 'g3', 'a3', 'c4'],    // D phrygian sus
]
const B_ROOT = m('<39 39 35 35 31 31 32 38>')

const chords = (h) => bars(h.map((c) => '[' + c.join(',') + ']'))

// ── bass: semitone offsets above the root, four phrases ──────────
const BASS_HEAD = [
  '0 ~ ~ ~ ~ ~ 7 ~ ~ ~ 12 ~ ~ 10 ~ ~',
  '0 ~ ~ 0 ~ ~ ~ ~ 7 ~ ~ 3 ~ ~ 5 ~',
  '0 ~ ~ ~ ~ ~ ~ 7 ~ ~ 11 ~ 12 ~ ~ ~',
  '0 ~ ~ ~ ~ 12 ~ ~ ~ ~ 7 ~ 6 ~ 4 ~',
]
const BASS_WALK = [
  '0 ~ ~ ~ 3 ~ ~ ~ 5 ~ ~ ~ 7 ~ ~ 10',
  '12 ~ ~ 10 ~ ~ 7 ~ 5 ~ ~ ~ 3 ~ 2 ~',
  '0 ~ 0 ~ ~ ~ 7 ~ 9 ~ ~ 11 ~ ~ 12 ~',
  '0 ~ ~ ~ 7 ~ ~ 6 ~ ~ 5 ~ 3 ~ 1 ~',
]
const BASS_SLOW = ['0@6 ~@2 7@5 ~@3', '0@10 ~@2 12@3 ~', '0@7 ~ 11@4 ~@4', '0@12 ~@4']

// ── vibes: sparse motif, one bar per chord ───────────────────────
const VIB_1 = [
  '~ ~ a5 ~ ~ ~ ~ ~ ~ ~ f5 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ d5 ~ ~ a4 ~ ~ ~ ~ ~ ~',
  '~ ~ a5@3 ~ ~ ~ ~ ~ ~ ~ ~ ~ d5 ~',
  '~ ~ ~ ~ g5 ~ ~ eb5 ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ d5 ~ ~ ~ ~ ~ ~ ~ g5 ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ d5 ~ ~ ~ ~ ~ eb5 ~ ~ ~',
  '~ c5 ~ ~ ~ ~ ~ ~ ~ ~ f5 ~ ~ ~ db5 ~',
  '~ ~ a4@6 ~ ~ ~ ~ ~ ~ ~ ~',
]
const VIB_2 = [
  '~ ~ a5 ~ ~ f5 ~ d5 ~ ~ ~ ~ bb4 ~ ~ ~',
  '~ ~ ~ ~ ~ ~ c5 ~ d5 ~ ~ a5 ~ ~ ~ ~',
  '[g5 a5] ~ ~ ~ ~ ~ d5 ~ ~ ~ f5 ~ ~ ~ a4 ~',
  '~ ~ eb5 ~ ~ g5 ~ ~ c6 ~ ~ ~ ~ ~ ~ ~',
  'd6 ~ ~ ~ bb5 ~ ~ g5 ~ ~ ~ ~ eb5 ~ d5 ~',
  '~ ~ ~ d5 ~ ~ g5 ~ ~ ~ c6 ~ ~ ~ ~ ~',
  '~ ~ f5 ~ db5 ~ ~ ab4 ~ ~ c5 ~ ~ ~ ~ ~',
  'g5 ~ ~ ~ ~ ~ eb5 ~ ~ ~ ~ ~ a4 ~ ~ ~',
]

// ── psaltery: chord tones picked by a rotating figure ────────────
const FIGS = ['0 ~ 2 ~ ~ 1 ~ 3 ~ ~ 2 ~ ~ ~ 1 ~', '~ 3 ~ ~ 1 ~ 2 ~ ~ 0 ~ ~ 3 ~ ~ 2']
const harpBars = (h) => bars(h.map((c, i) => FIGS[i % 2].replace(/\d/g, (d) => c[(Number(d) + (i >> 1)) % 4])))

// ── drums ────────────────────────────────────────────────────────
// mechanicalman = 1 bar, 8 slices
const CUT_A = ['0 1 2 3 4 5 6 7', '0 1 2 [3 3] 4 1 6 7', '0 1 2 3 0 [2 3] 6 5', '0 3 2 5 4 [5 5] [6 7] [1 1 1 1]']
const CUT_B = ['0 ~ 2 3 [4 0] 5 2 7', '4 1 [2 2] 3 0 ~ 6 [7 6]', '0 1 6 2 [~ 0] 5 6 [3 3 3]', '[0 0] 3 4 ~ 2 [1 5] 6 ~']
const KICK = [
  'x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~',
  'x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~',
  'x x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~',
]
const SNARE = [
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~',
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x',
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~',
  '~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~ x ~ x',
]
const FILL = ['~', '~', '~', '~', '~', '~', '~', '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 0 3 ~ 5 8 11']

// ── form ─────────────────────────────────────────────────────────
const FORM = [
  { name: 'INTRO',    bars: 8,  values: { bow: 1, dust: 1, sea: 1, ghost: 1, metal: 0.7, harp: 0.6 } },
  { name: 'HEAD',     bars: 16, values: { brk: 1, kick: 0.8, bass: 1, wood: 1, bow: 0.8, vibes: 1, dust: 0.7, metal: 0.6, fill: 0.8 } },
  { name: 'CRATES',   bars: 16, values: { brk: 1, cut: 1, air: 0.7, kick: 1, snare: 1, cajon: 1, shaker: 0.8, bass: 1, wood: 1, piano: 1, harp: 1, dust: 0.5, fill: 1 } },
  { name: 'BRIDGE',   bars: 8,  values: { part: 1, snare: 0.6, cajon: 1, metal: 1, bass: 2, wood: 0.8, bow: 1, ghost: 1, harp: 1, sea: 0.8, dust: 1 } },
  { name: 'HEAD2',    bars: 16, values: { brk: 1, cut: 1, kick: 1, snare: 1, cajon: 0.7, shaker: 1, bass: 1, wood: 1, bow: 1, vibes: 2, piano: 0.7, dust: 0.5, fill: 1 } },
  { name: 'UNDERTOW', bars: 8,  values: { cajon: 1, metal: 1, shaker: 0.6, bass: 3, wood: 1, ghost: 1, piano: 0.6, sea: 1, dust: 1, fill: 1 } },
  { name: 'FLOOD',    bars: 24, values: { brk: 1, cut: 1, air: 1, kick: 1, snare: 1, cajon: 1, metal: 1, shaker: 1, bass: 3, wood: 1, bow: 1, vibes: 2, piano: 1, ghost: 0.7, harp: 1, sea: 0.6, dust: 0.4, fill: 1 } },
  { name: 'OUTRO',    bars: 8,  values: { brk: 0.6, bass: 2, bow: 1, vibes: 1, ghost: 1, sea: 1, dust: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at

// filter arcs: [bar, multiplier]
const arc = (pts) => arrange(...pts.slice(1).map(([b, v], i) => [b - pts[i][0], saw.range(pts[i][1], v).slow(b - pts[i][0])]))
const S = SECTION_START
const BRK_ARC = arc([[0, 0.1], [S.HEAD, 0.12], [S.HEAD + 16, 0.55], [S.CRATES, 1], [S.HEAD2, 0.9], [S.FLOOD, 0.4], [S.FLOOD + 8, 1.3], [S.OUTRO, 0.6], [TL_TOTAL, 0.08]])
const KEY_ARC = arc([[0, 0.25], [S.HEAD, 0.8], [S.BRIDGE, 1], [S.UNDERTOW, 0.5], [S.FLOOD, 0.9], [S.FLOOD + 16, 1.5], [S.OUTRO, 1], [TL_TOTAL, 0.2]])

const DEFAULTS = { part: 0, cut: 0, brk: 0, air: 0, kick: 0, snare: 0, cajon: 0, metal: 0, shaker: 0, fill: 0, bass: 0, wood: 0, bow: 0, vibes: 0, piano: 0, ghost: 0, harp: 0, dust: 0, sea: 0 }
const audible = (h) => (h.value.gain ?? 1) > 0.001

const scene = (overrides, start) => {
  const v = { ...DEFAULTS, ...overrides }
  const on = (x) => (x ? 1 : 0)
  const brkArc = BRK_ARC.early(start)
  const keyArc = KEY_ARC.early(start)
  const harm = v.part ? B : A
  const roots = v.part ? B_ROOT : A_ROOT
  const bassLine = bars([BASS_HEAD, BASS_HEAD, BASS_SLOW, BASS_WALK][v.bass] || BASS_HEAD)
  const vibeLine = bars(v.vibes === 2 ? VIB_2 : VIB_1)
  const bassNotes = note(bassLine.add(roots))

  return stack(
    // BREAK: one bar, re-spliced
    s('mechanicalman').splice(8, bars(v.cut ? [...CUT_A.slice(0, 2), ...CUT_B] : CUT_A))
      .gain(drums.brk.vol.mul(v.brk)).hpf(50).lpf(drums.brk.cut.mul(brkArc))
      .room(0.08).roomsize(fx.reverb.size),
    // second break, high-passed, only its dust and hats
    s('neworleans').splice(16, bars(['0 1 2 3 4 5 6 7', '8 9 10 11 12 13 14 15', '0 1 2 [3 3] 4 5 6 7', '8 [9 9] 10 11 14 13 14 [15 15 15]']))
      .gain(drums.air.vol.mul(v.air)).hpf(drums.air.cut).pan(0.65),

    s('bassdrum1').n(2).struct(bars(KICK))
      .gain(drums.kick.vol.mul(v.kick)).lpf(drums.kick.cut).clip(1).release(0.25),
    s('snare_low').n(m('<2 3 2 4>*4')).struct(bars(SNARE))
      .gain(drums.snare.vol.mul(v.snare)).hpf(120).lpf(drums.snare.cut)
      .clip(1).release(0.15).room(0.18).roomsize(fx.reverb.size),
    s('cajon').n(m('0 3 5 1 8 2 6 4')).struct(m('~ ~ x ~ ~ x ~ [x x] ~ x ~ ~ x ~ ~ x'))
      .gain(drums.cajon.vol.mul(v.cajon).mul(m('0.5 1 0.35 0.7 0.45'))).swingBy(1 / 8, 8)
      .pan(0.35).room(0.12).roomsize(fx.reverb.size),
    // brake drum: 3+3+... euclid, drifting over the bar line
    s('brakedrum').n(m('<1 4 2 6 3>*5')).struct(m('x(3,16,2)'))
      .gain(drums.metal.vol.mul(v.metal)).hpf(600).clip(0.4).release(0.1)
      .pan(sine.range(0.2, 0.8).slow(5)).delay(0.2).delaytime(60 / BPM * 0.75).delayfeedback(0.35),
    s('shaker_small').n(m('0 1 2 3')).struct(m('x*16'))
      .gain(drums.shaker.vol.mul(v.shaker).mul(m('0.3 0.55 1 0.45'))).swingBy(1 / 8, 8)
      .hpf(3000).clip(1).pan(0.7),
    n(bars(FILL)).s('darbuka')
      .gain(drums.fill.vol.mul(v.fill)).pan(sine.range(0.25, 0.75).fast(2))
      .room(0.25).roomsize(fx.reverb.size),
    n(m('<~ ~ ~ [~ ~ ~ [3 1]] ~ ~ ~ [~ ~ 5 [2 0]]>')).s('tom_mallet')
      .gain(drums.fill.vol.mul(v.fill)).lpf(2500).room(0.3).roomsize(fx.reverb.size),

    // DOUBLE BASS: round synth body + the low piano string as "wood"
    bassNotes.s('triangle')
      .gain(low.bass.vol.mul(on(v.bass))).lpf(low.bass.cut).lpenv(2).lpdecay(0.14).lpsustain(0.2)
      .attack(0.008).decay(0.7).sustain(0.35).release(0.09).clip(0.95),
    bassNotes.s('piano')
      .gain(low.wood.vol.mul(v.wood).mul(on(v.bass))).lpf(low.wood.cut).clip(0.6).release(0.08),

    note(chords(harm)).s('vibraphone_bowed')
      .gain(keys.bow.vol.mul(v.bow)).attack(0.5).release(1.4).clip(1)
      .lpf(keys.bow.cut.mul(keyArc)).vib(3.5).vibmod(0.08)
      .pan(sine.range(0.3, 0.7).slow(7)).room(0.6).roomsize(fx.reverb.size),
    note(vibeLine).s('vibraphone_soft')
      .gain(keys.vibes.vol.mul(on(v.vibes))).lpf(keys.vibes.cut.mul(keyArc)).clip(1).release(1.2)
      .delay(0.28).delaytime(60 / BPM * 0.75).delayfeedback(0.4)
      .room(0.4).roomsize(fx.reverb.size),
    // PIANO CUT-UPS: a chord chopped like a sampler pad
    note(chords(harm)).s('piano')
      .struct(bars(['~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~', '~ ~ ~ ~ ~ ~ x x ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~ x x x']))
      .gain(keys.piano.vol.mul(v.piano)).lpf(keys.piano.cut.mul(keyArc)).hpf(180)
      .clip(0.7).release(0.06).room(0.2).roomsize(fx.reverb.size),
    // "tape in reverse": bowed psaltery that only swells, then is cut dead
    note(chords(harm)).s('psaltery_bow').struct(m('<~ [~ x]>'))
      .gain(keys.ghost.vol.mul(v.ghost)).lpf(keys.ghost.cut.mul(keyArc))
      .attack(1.05).clip(1).release(0.02)
      .room(0.5).roomsize(fx.reverb.size),
    note(harpBars(harm)).s('psaltery_pluck')
      .gain(keys.harp.vol.mul(v.harp)).lpf(keys.harp.cut.mul(keyArc)).clip(1).release(0.5)
      .pan(m('0.2 0.8 0.4 0.65')).delay(0.3).delaytime(60 / BPM * 0.5).delayfeedback(0.3)
      .room(0.35).roomsize(fx.reverb.size),

    s('crackle*4').density(0.05).gain(atmos.dust.vol.mul(v.dust)).hpf(900),
    s('oceandrum').n(m('<0 1 2 1>')).slow(4)
      .gain(atmos.sea.vol.mul(v.sea)).attack(1.5).release(2).clip(1).lpf(3500)
      .room(0.5).roomsize(fx.reverb.size),
    s('gong').n(1).struct(m('<x ~ ~ ~ ~ ~ ~ ~>'))
      .gain(atmos.sea.vol.mul(v.sea)).lpf(1400).room(0.7).roomsize(fx.reverb.size),
  ).filter(audible)
}

const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
