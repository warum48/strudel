// AMON TOBIN (Foley Room era) · MENAGERIE · 138 BPM · B minor · 4/4 · 144 bars (~4:10) · native arrange
// Found sound + chamber writing + heavy acoustic drums. Half-time and full-time share one pulse.
// Kit: VCSL orchestral bass drum, modern snare (hits / taps / cross-stick), real hi-hat, frame drum,
//      mallet toms, timpani; "kitchen" percussion (lighter, coins, pebbles, bubbles) from Dirt-Samples.
// Colour: concert harp, bowed psaltery, wine glasses (VCSL) + synth bowed voices, beast, engine, drops.
// Harmony, 2 bars per chord:  A: Bm9 | Gmaj7#11 | Ebmaj7#11 | F#m11
//                             B: Em9 | Cmaj7#11 | Bbmaj7#11 | Gm(maj9)      No dominants.
// Grooves (gr): 0 half-time stalk, 1 broken break, 2 tribal, 3 stampede.
// Audition lanes: set SOLO = ['kick', 'choir'] etc. (null = everything).
const BPM = 138
setcpm(BPM / 4) // one cycle = one bar

if (typeof samples === 'function') {
  samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/vcsl.json')
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {}
const SOLO = null
const lane = (name, pat) => (SOLO && !SOLO.includes(name) ? silence : pat)

// ---------------------------------------------------------------- mixer
const duck = slider(0.45, 0, 1, 0.01)
const verb = slider(0.3, 0, 0.7, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Bass drum', vol: slider(0.8, 0, 1.6, 0.01), cut: slider(2200, 50, 9000, 50) },
    thump: { name: 'Sub thump under kick', vol: slider(0.55, 0, 1.2, 0.01), cut: slider(220, 50, 800, 10) },
    snare: { name: 'Snare', vol: slider(0.8, 0, 1.6, 0.01), cut: slider(9000, 50, 16000, 100), room: slider(0.3, 0, 1, 0.01) },
    ghost: { name: 'Taps + cross-stick', vol: slider(0.55, 0, 1.6, 0.01), cut: slider(8000, 50, 16000, 100) },
    hat: { name: 'Hi-hat', vol: slider(0.45, 0, 1.2, 0.01), hp: slider(3500, 50, 12000, 100), cut: slider(13000, 50, 18000, 100) },
    frame: { name: 'Frame drum', vol: slider(0.6, 0, 1.6, 0.01), cut: slider(5000, 50, 14000, 100) },
    toms: { name: 'Mallet toms', vol: slider(0.55, 0, 1.6, 0.01), cut: slider(5000, 50, 14000, 100) },
    timp: { name: 'Timpani', vol: slider(0.5, 0, 1.6, 0.01), cut: slider(3000, 50, 12000, 100) },
    roll: { name: 'Snare roll cut-ups', vol: slider(0.35, 0, 1.2, 0.01), cut: slider(7000, 50, 16000, 100) },
    sink: { name: 'Kitchen percussion', vol: slider(0.45, 0, 1.2, 0.01), cut: slider(11000, 50, 18000, 100) },
    cym: { name: 'Cymbal hit', vol: slider(0.35, 0, 1.2, 0.01), cut: slider(9000, 50, 16000, 100) },
  },
  synth: {
    name: 'Voices',
    sub: { name: 'Sub', vol: slider(0.42, 0, 1, 0.01), cut: slider(150, 50, 400, 5) },
    wood: {
      name: 'Riff bass',
      vol: slider(0.34, 0, 1, 0.01),
      cut: slider(330, 50, 2500, 10),
      env: slider(3, 0, 7, 0.1),
      drive: slider(1.4, 0, 5, 0.1),
      dvol: slider(0.55, 0.2, 1, 0.01),
    },
    beast: {
      name: 'Beast growl',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(900, 50, 4000, 10),
      drive: slider(2.4, 0, 6, 0.1),
      dvol: slider(0.4, 0.2, 1, 0.01),
    },
    choir: {
      name: 'Bowed voices (4 part)',
      vol: slider(0.16, 0, 0.6, 0.005),
      cut: slider(1700, 50, 8000, 20),
      att: slider(0.35, 0.02, 2, 0.01),
      vib: slider(0.09, 0, 0.5, 0.01),
    },
    harp: { name: 'Harp', vol: slider(0.6, 0, 1.6, 0.01), cut: slider(5500, 50, 14000, 100) },
    bow: { name: 'Bowed psaltery', vol: slider(0.55, 0, 1.6, 0.01), cut: slider(6000, 50, 14000, 100), dly: slider(0.3, 0, 1, 0.01) },
    glass: { name: 'Wine glasses', vol: slider(0.22, 0, 1, 0.01), cut: slider(6000, 50, 14000, 100) },
  },
  fx: {
    name: 'Found sound',
    drops: { name: 'Water drops', vol: slider(0.2, 0, 0.8, 0.005), cut: slider(5000, 50, 12000, 100) },
    engine: { name: 'Engine', vol: slider(0.2, 0, 0.8, 0.005), cut: slider(650, 50, 4000, 10), res: slider(6, 0, 14, 0.5) },
    animals: { name: 'Crows + birds', vol: slider(0.3, 0, 1, 0.01), cut: slider(5000, 50, 12000, 100) },
    air: { name: 'Room tone', vol: slider(0.22, 0, 1, 0.01), cut: slider(700, 50, 5000, 50) },
  },
}
const { drums, synth, fx } = instruments

// ---------------------------------------------------------------- automation (x1 = neutral)
const AUTOMATION = [
  { path: 'synth.choir.cut', points: [['HARP', 0, 0.35], ['HARP', 8, 0.9], ['HUNT', 0, 0.8], ['HUNT', 16, 1.2], ['NAVE', 0, 0.6], ['NAVE', 16, 1.8], ['STAMPEDE', 0, 1.1], ['STAMPEDE', 24, 1.8], ['ASH', 0, 1], ['ASH', 16, 0.6], ['OUT', 8, 0.25]] },
  { path: 'synth.wood.cut', points: [['STALK', 0, 0.55], ['STALK', 16, 1.1], ['HUNT', 0, 1], ['HUNT', 16, 1.5], ['MENAGERIE', 0, 0.9], ['MENAGERIE', 16, 1.7], ['STAMPEDE', 0, 1.3], ['STAMPEDE', 24, 2.2], ['ASH', 0, 0.9], ['ASH', 16, 0.5]] },
  { path: 'synth.beast.cut', points: [['STALK', 0, 0.5], ['STALK', 16, 1.3], ['MENAGERIE', 0, 0.8], ['MENAGERIE', 16, 1.7], ['STAMPEDE', 0, 1], ['STAMPEDE', 24, 2]] },
  { path: 'synth.harp.cut', points: [['HARP', 0, 0.5], ['HARP', 8, 1], ['HUNT', 0, 0.9], ['SINK', 0, 0.5], ['SINK', 8, 1.4], ['STAMPEDE', 0, 1.2], ['ASH', 0, 0.9], ['OUT', 8, 0.3]] },
  { path: 'fx.engine.cut', points: [['ENGINE', 0, 0.5], ['ENGINE', 8, 3]] },
  { path: 'drums.hat.cut', points: [['HUNT', 0, 0.6], ['HUNT', 8, 1], ['MENAGERIE', 0, 0.8], ['MENAGERIE', 16, 1.2], ['STAMPEDE', 0, 1], ['ASH', 0, 0.7]] },
]

// ---------------------------------------------------------------- note helpers
// 'd4:40 c#4:24' = note and length in 16ths; a line fills 8 bars = 128 sixteenths
const line = (s) => {
  const body = s.split(' ').map((w) => w.split(':')).map(([n, d]) => n + '@' + d).join(' ')
  return note(m('[' + body + ']/8'))
}

// four independent voices per progression; notes are tied across chord changes (suspensions)
const VOICES = [
  [ // A
    'c#5:40 b4:32 a4:36 e5:20',
    'f#4:56 g4:24 d4:16 e4:32',
    'd4:72 a3:24 b3:32',
    'a3:24 b3:40 bb3:32 a3:32',
  ],
  [ // B
    'b4:40 a4:56 bb4:32',
    'g4:32 f#4:40 f4:24 f#4:32',
    'd4:24 e4:40 d4:64',
    'b3:48 a3:48 bb3:32',
  ],
]

const ROOTS = [['b1', 'g1', 'eb2', 'f#1'], ['e2', 'c2', 'bb1', 'g1']]
const SUBLINE = ROOTS.map((r) => note(m('<' + r.join(' ') + '>/2')))

// riff bass: R root, F fifth, O octave, N ninth, L semitone below (approach)
const OFF = { R: 0, F: 7, O: 12, N: 14, L: 11 }
const RIFF = [
  ['R@3 ~ R@2 ~@4 F@2 ~@2 L@2', 'R@3 ~ R@2 ~@2 N@2 O@2 ~@4'],
  ['R@2 ~ R@1 ~@2 O@2 R@2 ~@2 F@2 N@2', '~@2 R@2 R@1 ~ F@2 ~@2 O@3 ~ L@2'],
  ['R@3 R@3 F@2 R@3 R@3 O@2', 'R@3 R@3 N@2 F@3 O@3 L@2'],
  ['R@2 O@1 R@1 ~ R@2 F@1 R@2 ~ O@2 R@2 L@2', 'R@1 R@1 ~ F@2 R@1 ~ N@2 O@2 ~ F@2 L@2 O@1'],
]
const riffLine = (prog, g) =>
  cat(...Array.from({ length: 8 }, (_, bar) => {
    const root = ROOTS[prog][Math.floor(bar / 2)]
    const cell = RIFF[g][bar % 2].split(' ').map((w) => {
      const [t, d] = w.split('@')
      return (t === '~' ? '~' : String(OFF[t])) + (d ? '@' + d : '')
    }).join(' ')
    return note(m(cell)).add(note(m(root)))
  }))
const RIFFS = [0, 1].map((p) => [0, 1, 2, 3].map((g) => riffLine(p, g)))

// harp: seven notes per chord, read by an index formula so the figure keeps turning
const POOL = [
  [
    ['b2', 'f#3', 'c#4', 'd4', 'f#4', 'a4', 'c#5'],
    ['g2', 'd3', 'b3', 'c#4', 'f#4', 'b4', 'd5'],
    ['eb3', 'bb3', 'd4', 'g4', 'a4', 'd5', 'g5'],
    ['f#2', 'c#3', 'a3', 'b3', 'e4', 'a4', 'c#5'],
  ],
  [
    ['e2', 'b2', 'f#3', 'g3', 'd4', 'f#4', 'b4'],
    ['c3', 'g3', 'b3', 'e4', 'f#4', 'b4', 'e5'],
    ['bb2', 'f3', 'a3', 'd4', 'e4', 'f4', 'a4'],
    ['g2', 'd3', 'f#3', 'a3', 'bb3', 'd4', 'a4'],
  ],
]
const harpLine = (prog, dense) =>
  cat(...Array.from({ length: 8 }, (_, bar) => {
    const pool = POOL[prog][Math.floor(bar / 2)]
    const toks = Array.from({ length: 16 }, (_, i) => {
      const g = bar * 16 + i
      // sparse: 3+3+2 accents; dense: everything except a moving hole every 5th step
      const on = dense ? g % 5 !== 4 : [0, 3, 6, 10, 13].includes(i)
      return on ? pool[(g * 3 + (g % 7)) % 7] : '~'
    })
    return note(m(toks.join(' ')))
  }))
const HARP = [0, 1].map((p) => [harpLine(p, false), harpLine(p, true)])

// psaltery theme: few long notes, wide leaps, lots of rest
const THEME = [
  line('~:8 f#4:20 ~:4 d5:28 c#5:12 ~:8 a4:30 ~:2 b4:16'),
  line('~:6 b4:26 f#5:24 ~:8 d5:20 ~:4 a4:28 ~:12'),
]
const GLASS = ['<[d4,a4] [f#4,c#5] [d4,a4] [e4,c#5]>/2', '<[f#4,d5] [e4,b4] [d4,a4] [d4,bb4]>/2'].map((s) => note(m(s)))

// ---------------------------------------------------------------- rhythm (16 steps a bar)
const phrase = (bars) => m('<' + bars.map((b) => '[' + b + ']').join(' ') + '>')
const KICK = [
  phrase(['x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~', 'x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~']),
  phrase(['x ~ x ~ ~ ~ ~ ~ ~ ~ x x ~ ~ ~ ~', 'x ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ x ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~', '~ ~ x x ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~']),
  phrase(['x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~', 'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ x ~']),
  phrase(['x ~ x ~ ~ ~ x ~ ~ x x ~ ~ ~ ~ ~', 'x ~ x ~ ~ ~ ~ x ~ ~ x x ~ ~ x ~', 'x ~ ~ x ~ ~ x ~ ~ x x ~ ~ ~ ~ x', 'x x ~ ~ ~ ~ x ~ x ~ x ~ ~ x ~ ~']),
]
const SNARE = [
  phrase(['~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x x']),
  phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~', '~ x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x']),
  phrase(['~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x']),
  phrase(['~ ~ ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ x ~ ~ x', '~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ x ~', '~ ~ x ~ x ~ ~ x ~ x ~ x x ~ x x']),
]
const GHOST = [m('x(3,16,<6 13>)'), m('x(7,16,<3 1 5>)'), m('x(5,16,<2 7>)'), m('x(9,16,<1 3 5>)')]
const HAT = [
  m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  phrase(['x ~ x ~ x ~ x x x ~ x ~ x ~ x ~', 'x ~ x x x ~ x ~ x ~ x x x ~ x x']),
  m('x(5,8)'),
  m('x x x ~ x x x x x x ~ x x [x x] x x'),
]
const FRAME = [m('x(3,8,<0 3>)'), m('~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~'), m('x(7,16,<0 2>)'), m('x(5,16,3)')]
const TOMS = [
  m('<~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x x]>'),
  m('<~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x x x x]>'),
  m('x(9,16,<0 5 2 7>)'),
  m('<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x x] [~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x x x x]>'),
]
const TIMP = m('<[x ~ ~ ~ ~ ~ ~ ~] ~ [~ ~ ~ ~ ~ ~ x ~] ~>')

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ---------------------------------------------------------------- scene
const SCENE_DEFAULTS = {
  gr: 0, hm: 0, dense: 0,
  kick: 0, snare: 0, ghost: 0, hat: 0, frame: 0, toms: 0, timp: 0, roll: 0, sink: 0, cym: 0,
  sub: 0, wood: 0, beast: 0, choir: 0, harp: 0, bow: 0, glass: 0,
  drops: 0, engine: 0, animals: 0, air: 0,
}

const scene = (overrides, start, len) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  const g = v.gr
  const h = v.hm
  const first = (p) => cat(p, ...Array.from({ length: len - 1 }, () => silence))
  const last = (p) => cat(...Array.from({ length: len - 1 }, () => silence), p)
  return stack(
    lane('kick', s('bassdrum2').n(m('<4 5 4 2>'))
      .struct(KICK[g])
      .gain(drums.kick.vol.mul(v.kick))
      .decay(0.5).sustain(0)
      .hpf(30).lpf(drums.kick.cut)
      .orbit(1)
      .label('drums.kick')),

    lane('thump', note(m('b0')).s('sine')
      .struct(KICK[g])
      .penv(14).pdecay(0.05).psustain(0)
      .attack(0.002).decay(0.22).sustain(0).release(0.05)
      .gain(drums.thump.vol.mul(v.kick))
      .lpf(drums.thump.cut)
      .duckorbit(2).duckdepth(duck).duckattack(0.18)
      .orbit(1)
      .label('drums.thump')),

    lane('snare', s('snare_modern').n(m('<35 37 39 41>').add(m('0 1')))
      .struct(SNARE[g])
      .gain(drums.snare.vol.mul(v.snare))
      .hpf(110).lpf(drums.snare.cut)
      .room(verb.mul(drums.snare.room)).roomsize(3)
      .orbit(1)
      .label('drums.snare')),

    lane('ghost', s('snare_modern').n(m('<51 52 43 51 44 52>*4'))
      .struct(GHOST[g])
      .gain(drums.ghost.vol.mul(v.ghost).mul(rand.range(0.35, 0.9)))
      .hpf(250).lpf(drums.ghost.cut)
      .pan(0.4)
      .orbit(1)
      .label('drums.ghost')),

    lane('hat', s('hihat').n(m('2 4 3 5 6 4 3 7'))
      .struct(HAT[g])
      .gain(drums.hat.vol.mul(v.hat).mul(m('1 .45 .7 .5 .9 .45 .7 .55')))
      .clip(1).release(0.04)
      .hpf(drums.hat.hp).lpf(drums.hat.cut.mul(autoAt('drums.hat.cut')))
      .pan(0.62)
      .orbit(1)
      .label('drums.hat')),

    lane('frame', s('framedrum').n(m('<1 5 3 7 10 14>*4'))
      .struct(FRAME[g])
      .gain(drums.frame.vol.mul(v.frame).mul(rand.range(0.6, 1)))
      .hpf(70).lpf(drums.frame.cut)
      .room(verb.mul(0.6)).roomsize(3)
      .pan(0.32)
      .orbit(1)
      .label('drums.frame')),

    lane('toms', s(m('<tom2_mallet tom_mallet>*8')).n(m('0 2 4 1 3 5'))
      .struct(TOMS[g])
      .gain(drums.toms.vol.mul(v.toms))
      .hpf(60).lpf(drums.toms.cut)
      .room(verb).roomsize(4)
      .pan(sine.range(0.25, 0.75).fast(2))
      .orbit(1)
      .label('drums.toms')),

    lane('timp', s('timpani').n(m('<4 10 16 22>'))
      .struct(TIMP)
      .gain(drums.timp.vol.mul(v.timp))
      .hpf(40).lpf(drums.timp.cut)
      .room(0.5).roomsize(6)
      .orbit(3)
      .label('drums.timp')),

    // snare roll, sliced and thrown back in pieces at the end of every fourth bar
    lane('roll', s('snare_modern').n(47)
      .struct(m('<~ ~ ~ [~ ~ ~ x(5,8)]>'))
      .begin(m('<0 .2 .45 .1>*8')).clip(1).release(0.02)
      .speed(m('<1 1.5 .75 2>*4'))
      .gain(drums.roll.vol.mul(v.roll))
      .hpf(300).lpf(drums.roll.cut)
      .pan(rand.range(0.2, 0.8))
      .orbit(1)
      .label('drums.roll')),

    lane('sink', s(m('<lighter coins lighter bubble pebbles lighter>*7')).n(irand(8))
      .struct(m('x(11,16,<0 3 7 2>)'))
      .speed(rand.range(0.8, 1.5))
      .gain(drums.sink.vol.mul(v.sink).mul(rand.range(0.3, 1)))
      .clip(1).release(0.05)
      .hpf(400).lpf(drums.sink.cut)
      .room(verb.mul(0.5)).roomsize(2)
      .pan(rand.range(0.1, 0.9))
      .orbit(1)
      .label('drums.sink')),

    lane('cym', first(s('sus_cymbal2').n(9))
      .gain(drums.cym.vol.mul(v.cym))
      .hpf(300).lpf(drums.cym.cut)
      .room(0.4).roomsize(5)
      .orbit(3)
      .label('drums.cym')),

    lane('sub', SUBLINE[h].s('sine')
      .gain(synth.sub.vol.mul(v.sub))
      .attack(0.02).release(0.25)
      .lpf(synth.sub.cut)
      .orbit(2)
      .label('synth.sub')),

    lane('wood', RIFFS[h][g].s('sawtooth')
      .gain(synth.wood.vol.mul(v.wood))
      .lpf(synth.wood.cut.mul(autoAt('synth.wood.cut'))).lpq(4)
      .lpenv(synth.wood.env).lpa(0.003).lpd(0.12).lps(0.1)
      .distort(synth.wood.drive).distorttype('scurve').distortvol(synth.wood.dvol)
      .attack(0.004).decay(0.3).sustain(0.45).release(0.06)
      .hpf(55)
      .orbit(2)
      .label('synth.wood')),

    // beast: a low saw shouting through vowels, falling in pitch
    lane('beast', SUBLINE[h].add(note(12))
      .struct(m('<~ [~ ~ x@2 ~ ~ ~ ~] ~ [~ ~ ~ ~ ~ x@3]>'))
      .s('sawtooth')
      .vowel(m('<[o a] [u o] [a e] [o u]>'))
      .penv(7).pattack(0.01).pdecay(0.35).psustain(0.3)
      .vib(m('<11 17 23>')).vibmod(0.45)
      .attack(0.06).decay(0.4).sustain(0.7).release(0.25)
      .lpf(synth.beast.cut.mul(autoAt('synth.beast.cut'))).lpq(3)
      .distort(synth.beast.drive).distorttype('scurve').distortvol(synth.beast.dvol)
      .gain(synth.beast.vol.mul(v.beast))
      .room(0.3).roomsize(4)
      .orbit(3)
      .label('synth.beast')),

    lane('choir', stack(...VOICES[h].map((voice, i) =>
      line(voice).s('sawtooth')
        .detune(0.1)
        .vib(4.2 + i * 0.45).vibmod(synth.choir.vib)
        .attack(synth.choir.att).decay(0.6).sustain(0.8).release(0.7)
        .lpf(synth.choir.cut.mul(autoAt('synth.choir.cut'))).lpq(2)
        .pan([0.7, 0.55, 0.42, 0.28][i])))
      .hpf(180)
      .gain(synth.choir.vol.mul(v.choir))
      .room(0.55).roomsize(6)
      .orbit(3)
      .label('synth.choir')),

    lane('harp', HARP[h][v.dense].s('harp')
      .gain(synth.harp.vol.mul(v.harp).mul(m('1 .6 .75 .55 .9 .6 .8 .5')))
      .release(0.8)
      .hpf(120).lpf(synth.harp.cut.mul(autoAt('synth.harp.cut')))
      .pan(sine.range(0.2, 0.8).slow(3))
      .room(0.35).roomsize(4)
      .orbit(2)
      .label('synth.harp')),

    lane('bow', THEME[h].s('psaltery_bow')
      .gain(synth.bow.vol.mul(v.bow))
      .clip(1).attack(0.06).release(0.6)
      .hpf(250).lpf(synth.bow.cut)
      .delay(synth.bow.dly).delaytime((60 / BPM) * 1.5).delayfeedback(0.4)
      .room(0.55).roomsize(6)
      .orbit(3)
      .label('synth.bow')),

    lane('glass', GLASS[h].s('wineglass_slow')
      .gain(synth.glass.vol.mul(v.glass))
      .clip(1).attack(1).release(1.5)
      .lpf(synth.glass.cut)
      .room(0.6).roomsize(7)
      .orbit(3)
      .label('synth.glass')),

    // water: tiny sine chirps upwards, scattered by two coprime euclid cells
    lane('drops', note(m('<b5 f#6 d6 a5 c#6 e6 b6>*5')).s('sine')
      .struct(m('<x(3,16,5) x(2,16,11) x(5,16,2) ~>'))
      .penv(16).pattack(0.035).panchor(0.5)
      .attack(0.001).decay(0.09).sustain(0).release(0.04)
      .gain(fx.drops.vol.mul(v.drops).mul(rand.range(0.4, 1)))
      .lpf(fx.drops.cut)
      .delay(0.45).delaytime((60 / BPM) * 0.75).delayfeedback(0.45)
      .pan(rand)
      .orbit(3)
      .label('fx.drops')),

    // engine: 32 bursts a bar, revs climbing and dropping like gear changes
    lane('engine', note(saw.range(23, 38).slow(2).add(sine.range(0, 1.5).fast(3)).segment(32)).s('sawtooth')
      .fm(2.5).fmh(0.5)
      .attack(0.002).decay(0.04).sustain(0.25).release(0.01).clip(0.7)
      .gain(fx.engine.vol.mul(v.engine))
      .hpf(45).lpf(fx.engine.cut.mul(autoAt('fx.engine.cut'))).lpq(fx.engine.res)
      .pan(sine.range(0.15, 0.85).slow(4))
      .orbit(2)
      .label('fx.engine')),

    lane('animals', s(m('<crow ~ birds3 ~ ~ crow ~ ~>')).n(m('<0 2 5 1 3 7>'))
      .late(0.31)
      .gain(fx.animals.vol.mul(v.animals))
      .hpf(500).lpf(fx.animals.cut)
      .room(0.7).roomsize(8)
      .pan(m('<.15 .85 .7 .3>'))
      .orbit(3)
      .label('fx.animals')),

    lane('air', s('brown').slow(4)
      .attack(1.5).release(2)
      .gain(fx.air.vol.mul(v.air))
      .lpf(perlin.range(0.6, 1.5).slow(7).mul(fx.air.cut))
      .orbit(3)
      .label('fx.air')),
  ).filter(audible)
}

// ---------------------------------------------------------------- form
const FULL = { kick: 1, snare: 1, ghost: 1, hat: 1, frame: 1, toms: 1, roll: 1, sub: 1, wood: 1 }
const FORM = [
  { name: 'ROOM', bars: 8, values: { drops: 1, animals: 1, air: 1, glass: 1, sink: 1 } },
  { name: 'HARP', bars: 8, values: { harp: 1, choir: 1, glass: 1, drops: 1, air: 1, sub: 1, timp: 1 } },
  { name: 'STALK', bars: 16, values: { gr: 0, kick: 1, snare: 1, ghost: 1, hat: 1, frame: 1, toms: 1, sub: 1, wood: 1, beast: 1, harp: 1, choir: 1, air: 1, cym: 1 } },
  { name: 'HUNT', bars: 16, values: { ...FULL, gr: 1, harp: 1, choir: 1, bow: 1, cym: 1 } },
  { name: 'SINK', bars: 8, values: { gr: 2, hm: 1, sink: 1, frame: 1, roll: 1, sub: 1, harp: 1, dense: 1, drops: 1, animals: 1 } },
  { name: 'MENAGERIE', bars: 16, values: { ...FULL, gr: 1, hm: 1, sink: 1, beast: 1, choir: 1, harp: 1, bow: 1, glass: 1, animals: 1, cym: 1 } },
  { name: 'NAVE', bars: 16, values: { hm: 0, choir: 1, bow: 1, glass: 1, drops: 1, timp: 1, air: 1, sub: 1, cym: 1 } },
  { name: 'ENGINE', bars: 8, values: { gr: 2, hm: 1, engine: 1, frame: 1, toms: 1, timp: 1, sub: 1, choir: 1, roll: 1, animals: 1 } },
  { name: 'STAMPEDE', bars: 24, values: { ...FULL, gr: 3, timp: 1, sink: 1, beast: 1, choir: 1, harp: 1, dense: 1, bow: 1, engine: 1, cym: 1 } },
  { name: 'ASH', bars: 16, values: { gr: 0, hm: 1, kick: 1, snare: 1, ghost: 1, hat: 1, frame: 1, sub: 1, wood: 1, choir: 1, bow: 1, glass: 1, drops: 1, air: 1, cym: 1 } },
  { name: 'OUT', bars: 8, values: { harp: 1, choir: 1, glass: 1, drops: 1, animals: 1, air: 1, sub: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at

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

const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name], sec.bars)

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
