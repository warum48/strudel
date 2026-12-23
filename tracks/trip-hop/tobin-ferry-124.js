// NIGHT FERRY · early Amon Tobin manner · 124 BPM · 4/4 · A minor (chromatic)
// Swung noir: two spliced breaks + jazz kit + taiko, walking upright bass,
// organ, baritone tremolo guitar, synth theremin, harp, timpani, strings.
// Harmony (2 bars each): Am9 | Fm(maj7) | Dbmaj7#11 | Bm11. No dominants.
// Form: 112 bars.
// @roots a a f f db db b b

setcps(124 / 240)

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('github:tidalcycles/dirt-samples')
}

const UI = {}

const verb = slider(0.4, 0, 1, 0.01)
const room = slider(5, 1, 8, 0.1)

const instruments = {
  drums: {
    name: 'Drums',
    breakA: { name: 'Break A', vol: slider(0.55, 0, 1, 0.01), cut: slider(7000, 50, 14000, 100) },
    breakB: { name: 'Break B', vol: slider(0.5, 0, 1, 0.01), cut: slider(6000, 50, 14000, 100) },
    cuts: { name: 'Cut-ups', vol: slider(0.4, 0, 1, 0.01) },
    kick: { name: 'Jazz kick', vol: slider(0.7, 0, 1.2, 0.01) },
    snare: { name: 'Jazz snare', vol: slider(0.3, 0, 0.8, 0.01) },
    hat: { name: 'Hat', vol: slider(0.22, 0, 0.6, 0.01) },
    taiko: { name: 'Taiko', vol: slider(0.55, 0, 1, 0.01) },
    wood: { name: 'Wood + bottles', vol: slider(0.22, 0, 0.7, 0.01) },
  },
  low: {
    name: 'Low',
    bass: { name: 'Upright bass', vol: slider(0.95, 0, 1.4, 0.01), cut: slider(1400, 50, 4000, 50) },
    timp: { name: 'Timpani', vol: slider(0.5, 0, 1, 0.01) },
  },
  keys: {
    name: 'Keys',
    organ: { name: 'Organ', vol: slider(0.24, 0, 0.8, 0.01), cut: slider(1900, 50, 6000, 50) },
    guitar: { name: 'Baritone guitar', vol: slider(0.6, 0, 1.2, 0.01), cut: slider(2200, 50, 6000, 50) },
    theremin: { name: 'Theremin', vol: slider(0.22, 0, 0.6, 0.01), cut: slider(2600, 50, 6000, 50) },
    harp: { name: 'Harp', vol: slider(0.32, 0, 1, 0.01) },
    strings: { name: 'Tremolo strings', vol: slider(0.22, 0, 0.8, 0.01), cut: slider(2400, 50, 7000, 50) },
  },
  fx: { vinyl: { name: 'Vinyl', vol: slider(0.12, 0, 0.5, 0.01) } },
}
const { drums, low, keys, fx } = instruments

// one bar per string
const phrase = (bars) => m('<' + bars.map((b) => '[' + b + ']').join(' ') + '>')

// ── breaks: 16 slices = 2 original bars, 8 slices per bar ───────
const BREAK_A = phrase([
  '0 1 2 3 4 5 6 7', '8 9 10 11 12 13 14 15',
  '0 1 2 3 4 4 6 7', '8 9 2 3 12 13 [14 14] 15',
  '0 1 2 3 4 5 6 7', '8 9 10 11 4 5 14 15',
  '0 1 0 1 4 5 6 7', '8 [9 9] 10 3 12 [13 13] [12 12 12] 15',
])
const BREAK_B = phrase([
  '0 1 2 3 4 5 6 7', '8 9 10 11 12 13 14 15',
  '0 ~ 2 3 ~ 5 6 7', '8 9 10 [11 11] 4 ~ 14 15',
])
const CUTS = phrase([
  '~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ [4 4] 12',
  '~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ [2 2 2] ~ [4 4 4 4] 6',
])

// ── harmony and lines ───────────────────────────────────────────
const ORGAN = m('<[g3,b3,c4,e4]!2 [ab3,c4,e4,g4]!2 [f3,ab3,c4,g4]!2 [a3,d4,e4,f#4]!2>')
const STRINGS = m('<[e5,b5]!2 [e5,ab5]!2 [g5,c6]!2 [e5,a5]!2>')
const BASS = phrase([
  'a1 c2 e2 g2', 'a2 g2 [e2 e2] f#2',
  'f2 ab2 c2 e2', 'f2 e2 c2 [c2 c#2]',
  'db2 f2 ab2 c3', 'db3 c3 [g2 g2] c2',
  'b1 d2 f#2 a2', 'b2 a2 [f#2 d2] bb1',
])
const TIMP = phrase([
  'a2 ~ ~ ~', '~ ~ ~ [~ e2]', 'f2 ~ ~ ~', '~ ~ ~ ~',
  'db2 ~ ~ ~', '~ ~ ~ ~', 'b1 ~ ~ ~', '~ ~ [b1 b1] [b1 b1 b1 b1]',
])
const GUITAR = phrase([
  '~ ~ e3 ~ b3 ~ ~ ~', 'c4 ~ ~ b3 ~ g3 ~ ~',
  '~ ~ e3 ~ ab3 ~ ~ ~', 'g3 ~ ~ ~ ~ ~ e3 f3',
  '~ ~ ab3 ~ c4 ~ ~ ~', 'g4 ~ ~ f4 ~ c4 ~ ~',
  '~ ~ b3 ~ e4 ~ d4 ~', 'f#3 ~ ~ ~ ~ ~ ~ ~',
])
const THEREMIN = m('<[~ b4@3] [e5@3 c5] [~ ab4@3] g4 [~ c5 g5@2] f5 [~ e5@2 d5] c#5>')
const HARP = phrase([
  'e5 b5 g5 c5 b5 e6', 'g5 b4 e5 c5 g5 b5',
  'e5 ab5 c5 g5 e6 c6', 'ab4 c5 g5 e5 c6 g5',
  'f5 c6 g5 ab5 c5 g5', 'c5 g5 f5 ab4 c6 f5',
  'e5 a5 d5 f#5 b5 d6', 'f#5 d5 a4 e5 d5 b4',
])

const KICK = phrase(['x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~'])
const SNARE = phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ ~'])

// ── one scene per section ───────────────────────────────────────
// open: [from, to] sweeps cutoffs across the section.
const scene = (v, bars) => {
  const open = v.open ? saw.range(v.open[0], v.open[1]).slow(bars) : pure(1)
  const on = (key, pat) => (v[key] ? pat() : silence)
  return stack(
    on('breakA', () => s('neworleans').slice(16, BREAK_A).fit().cut(1)
      .gain(drums.breakA.vol).hpf(60).lpf(drums.breakA.cut.mul(open))),
    on('breakB', () => s('squib').slice(16, BREAK_B).fit().cut(2)
      .gain(drums.breakB.vol).hpf(140).lpf(drums.breakB.cut.mul(open)).pan(0.62)),
    on('cuts', () => s('sport').slice(8, CUTS).fit().cut(3)
      .gain(drums.cuts.vol).hpf(300).pan(sine.range(0.2, 0.8).slow(3))
      .room(verb.mul(0.5)).roomsize(room)),
    on('kick', () => s('jazz').n(0).struct(KICK).gain(drums.kick.vol)),
    on('snare', () => s('jazz').n(7).struct(SNARE).gain(drums.snare.vol)
      .room(verb.mul(0.3)).roomsize(room)),
    on('hat', () => s('jazz').n(3).struct(m('x ~ x x x ~ x x'))
      .gain(drums.hat.vol.mul(m('1 0.5 0.9 0.6'))).swingBy(0.17, 4).pan(0.4)),
    on('taiko', () => s('east').n(m('<6 7 6 8>'))
      .struct(m('<[x ~ ~ ~] [~ ~ ~ ~] [x ~ ~ [~ x]] [~ ~ ~ ~]>'))
      .gain(drums.taiko.vol).room(verb).roomsize(room)),
    on('wood', () => stack(
      s('east').n(0).struct(m('x(3,8,2)')),
      s('bottle').n(m('2 5 9 3 11')).struct(m('x(5,16,3)')).speed(m('<1 1.19 0.89 1.33>')),
    ).gain(drums.wood.vol).pan(sine.range(0.15, 0.85).slow(5))
      .delay(0.25).delaytime(0.363).delayfeedback(0.3)),
    on('bass', () => note(BASS).s('gm_acoustic_bass').swingBy(0.14, 4)
      .gain(low.bass.vol).lpf(low.bass.cut.mul(open))),
    on('timp', () => note(TIMP).s('gm_timpani').gain(low.timp.vol)
      .room(verb.mul(0.8)).roomsize(room)),
    on('organ', () => note(ORGAN).s('gm_drawbar_organ')
      .struct(m('<[~ x ~ ~ ~ ~ x ~] [~ ~ ~ x ~ ~ ~ ~]>')).clip(0.6)
      .gain(keys.organ.vol).lpf(keys.organ.cut.mul(open))
      .phaser(0.4).room(verb.mul(0.45)).roomsize(room)),
    on('guitar', () => note(GUITAR).s('gm_electric_guitar_clean').clip(1.6)
      .gain(keys.guitar.vol).lpf(keys.guitar.cut.mul(open))
      .tremolo(8).tremolodepth(0.6)
      .delay(0.22).delaytime(0.363).delayfeedback(0.35)
      .room(verb.mul(0.7)).roomsize(room)),
    on('theremin', () => note(THEREMIN).s('triangle').vib(5.5).vibmod(0.22)
      .attack(0.18).decay(0.4).sustain(0.7).release(0.6)
      .gain(keys.theremin.vol).lpf(keys.theremin.cut.mul(open))
      .delay(0.3).delaytime(0.484).delayfeedback(0.4)
      .room(verb).roomsize(room)),
    on('harp', () => note(HARP).s('gm_orchestral_harp')
      .gain(keys.harp.vol).pan(sine.range(0.25, 0.75).slow(4))
      .room(verb.mul(0.8)).roomsize(room)),
    on('strings', () => note(STRINGS).s('gm_tremolo_strings')
      .attack(0.6).release(1.2)
      .gain(keys.strings.vol).lpf(keys.strings.cut.mul(open))
      .room(verb.mul(0.8)).roomsize(room)),
    on('vinyl', () => s('crackle*4').density(0.08).gain(fx.vinyl.vol)),
  )
}

const FORM = [
  { name: 'FOG', bars: 8, values: { strings: 1, harp: 1, timp: 1, vinyl: 1, open: [0.3, 1] } },
  { name: 'WALK', bars: 8, values: { bass: 1, hat: 1, wood: 1, organ: 1, vinyl: 1, open: [0.5, 1] } },
  { name: 'DECK', bars: 8, values: { breakA: 1, bass: 1, organ: 1, wood: 1, vinyl: 1, open: [0.25, 1] } },
  { name: 'THEME A', bars: 16, values: { breakA: 1, kick: 1, bass: 1, organ: 1, guitar: 1, vinyl: 1 } },
  { name: 'CUT-UP', bars: 8, values: { breakB: 1, cuts: 1, snare: 1, taiko: 1, wood: 1, timp: 1, strings: 1, open: [0.4, 1.3] } },
  { name: 'THEME B', bars: 16, values: { breakA: 1, breakB: 1, kick: 1, bass: 1, organ: 1, guitar: 1, theremin: 1, cuts: 1 } },
  { name: 'UNDERTOW', bars: 8, values: { kick: 1, snare: 1, theremin: 1, harp: 1, strings: 1, taiko: 1, vinyl: 1, open: [1, 0.6] } },
  { name: 'SURFACE', bars: 8, values: { breakB: 1, bass: 1, harp: 1, theremin: 1, hat: 1, timp: 1, open: [0.3, 1.2] } },
  { name: 'STORM', bars: 16, values: { breakA: 1, breakB: 1, cuts: 1, kick: 1, snare: 1, taiko: 1, timp: 1, bass: 1, organ: 1, guitar: 1, theremin: 1, strings: 1, open: [1, 1.5] } },
  { name: 'WAKE', bars: 8, values: { breakA: 1, bass: 1, guitar: 1, harp: 1, wood: 1, vinyl: 1, open: [1, 0.35] } },
  { name: 'DOCK', bars: 8, values: { bass: 1, harp: 1, strings: 1, timp: 1, vinyl: 1, open: [0.8, 0.25] } },
]

const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, s.bars)

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
