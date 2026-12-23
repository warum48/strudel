// TOBIN · MOTHWIRE · 166 BPM · E minor · 4/4 · 184 bars (~4:26)
// Early Tobin, fast side: jazz-jungle built from live funk breaks cut into slices,
// a walking bass, tremolo organ, Rhodes, marimba and kalimba. In the middle the
// floor drops to half speed (83) and the drums become huge and slow.
// Breaks: Funky Drummer, Apache, Think, Chocolate Buttermilk (yaxu/clean-breaks).
// No dominant chords: m9, maj7#11, m11, m(maj9).
// WINGS 16 · WIRE 16 · CHASE 32 · SWAMP 24 · HOVER 16 · SWARM 40 · RETURN 24 · ASH 16
const BPM = 166
setcpm(BPM / 4)

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/vcsl.json')
}

const UI = {}

const instruments = {
  breaks: { name: 'Breaks',
    funky: { name: 'Funky Drummer', vol: slider(0.55, 0, 1.2, 0.01), cut: slider(11000, 50, 16000, 50) },
    apache: { name: 'Apache bongos', vol: slider(0.36, 0, 1, 0.01), cut: slider(10000, 50, 16000, 50) },
    think: { name: 'Think top', vol: slider(0.26, 0, 0.8, 0.01), cut: slider(12000, 50, 16000, 50) },
    slow: { name: 'Half-speed floor', vol: slider(0.7, 0, 1.3, 0.01), cut: slider(7000, 50, 16000, 50) },
  },
  kit: { name: 'Hits',
    kick: { name: 'Deep drum', vol: slider(0.6, 0, 1.2, 0.01) },
    frame: { name: 'Frame drum', vol: slider(0.3, 0, 0.9, 0.01) },
    slit: { name: 'Slit drum', vol: slider(0.24, 0, 0.7, 0.01) },
    junk: { name: 'Ratchet / anvil', vol: slider(0.14, 0, 0.5, 0.01) },
    timp: { name: 'Timpani', vol: slider(0.4, 0, 0.9, 0.01) },
  },
  low: { name: 'Low',
    walk: { name: 'Walking bass', vol: slider(0.5, 0, 0.9, 0.01), cut: slider(650, 50, 2500, 10) },
    sub: { name: 'Sub', vol: slider(0.26, 0, 0.7, 0.01) },
    growl: { name: 'Arco growl', vol: slider(0.2, 0, 0.6, 0.01), cut: slider(420, 50, 2000, 10) },
  },
  keys: { name: 'Keys',
    organ: { name: 'Tremolo organ', vol: slider(0.11, 0, 0.35, 0.01), cut: slider(2400, 50, 8000, 50) },
    rhodes: { name: 'Rhodes cuts', vol: slider(0.2, 0, 0.6, 0.01), cut: slider(2600, 50, 8000, 50) },
    marimba: { name: 'Marimba', vol: slider(0.34, 0, 0.9, 0.01), cut: slider(5000, 50, 12000, 50) },
    kalimba: { name: 'Kalimba wire', vol: slider(0.22, 0, 0.7, 0.01), cut: slider(6000, 50, 12000, 50) },
    moth: { name: 'Moth voice', vol: slider(0.14, 0, 0.45, 0.01), cut: slider(2200, 50, 8000, 50) },
  },
  atmos: { name: 'Atmos',
    dust: { name: 'Vinyl', vol: slider(0.12, 0, 0.5, 0.01) },
    glass: { name: 'Glass and bowed', vol: slider(0.14, 0, 0.5, 0.01) },
  },
  fx: { reverb: { name: 'Reverb', size: slider(5, 1, 8, 0.1) } },
}
const { breaks, kit, low, keys, atmos, fx } = instruments

// ── helpers ──────────────────────────────────────────────────────
const bars = (list) => m('<' + list.map((b) => '[' + b + ']').join(' ') + '>')

// ── break slicer: the number is the slice where playback starts, +100 = reversed
const chop = (name, slices, speed, list) =>
  bars(list).fmap((v) => {
    const n = Number(v)
    const rev = n >= 100
    const i = n % 100
    return { s: name, begin: rev ? 1 - (i + 1) / slices : i / slices, speed: rev ? -speed : speed, clip: 1 }
  })
// source seconds / target seconds keeps every slice on the grid
const fit = (seconds, barCount) => seconds / (barCount * 240 / BPM)

// Funky Drummer (2 bars = 32 slices): kicks 0 2 16 24 · snares 4 12 20 29
const FUNKY_A = [
  '0 _ 2 _ 4 _ _ 7 _ 9 2 _ 12 _ _ 15',
  '16 _ 18 _ 20 _ _ 23 24 _ 26 _ 29 _ 12 _',
  '0 _ 2 _ 4 _ 2 _ _ 9 _ 24 12 _ 15 _',
  '16 _ 18 _ 20 _ 24 _ _ 27 4 _ 29 _ 29 29',
]
const FUNKY_B = [
  '0 _ 4 _ _ 2 12 _ 0 0 4 _ 15 _ 20 _',
  '24 _ _ 27 20 _ 2 _ 112 _ 12 _ 29 29 29 29',
  '0 2 4 _ 0 _ 20 23 _ 9 24 _ 12 _ 104 _',
  '16 _ 29 _ 24 24 120 _ 4 4 4 4 12 12 129 _',
]
// Apache (2 bars): kicks 0 10 16 18 26 · snares 4 12 20 28
const APACHE = [
  '0 _ _ _ 4 _ _ _ 8 _ 10 _ 12 _ 14 _',
  '16 _ 18 _ 20 _ _ _ 24 _ 26 _ 28 _ 30 31',
  '0 _ 10 _ 4 _ 14 15 _ 9 10 _ 12 _ _ _',
  '26 _ 28 _ 20 _ 18 _ 130 _ 24 25 28 28 _ _',
]
// Think (1 bar = 16 slices): only its cymbals and voice-like ghosts survive the high-pass
const THINK = ['0 _ 2 3 4 _ 6 _ 8 _ 10 11 12 _ 14 _', '2 _ 6 6 4 _ 14 _ 10 _ 2 _ 12 _ 6 7']
// Chocolate Buttermilk at HALF speed: 8 eighths per bar · kicks 0 3 16 19 · snares 4 12 20 28
const SWAMP = [
  '0 _ _ 3 4 _ _ 7',
  '8 _ 11 _ 12 _ 13 _',
  '16 _ _ 19 20 _ 3 _',
  '24 _ 27 _ 28 _ 112 _',
  '0 _ 0 3 4 _ _ _',
  '11 _ 13 _ 12 _ 28 28',
  '16 _ 19 _ 20 _ 22 23',
  '24 _ 3 3 28 _ 104 _',
]

// ── harmony ──────────────────────────────────────────────────────
// A  Em9 Em9 Cmaj7#11 Cmaj7#11 Gm9 Gm9 Ebmaj9#11 F#m11
const A = ['g3,b3,d4,f#4', 'g3,b3,d4,f#4', 'e3,f#3,b3,d4', 'e3,f#3,b3,d4',
  'bb3,d4,f4,a4', 'bb3,d4,f4,a4', 'g3,a3,d4,f4', 'a3,b3,e4,g#4']
const A_ROOT = ['e1', 'e1', 'c2', 'c2', 'g1', 'g1', 'eb2', 'f#1']
// B (swamp)  Em(maj9) Cm9 Abmaj7#11 F#m11 · two bars each
const B = ['g3,b3,d#4,f#4', 'g3,b3,d#4,f#4', 'eb3,g3,bb3,d4', 'eb3,g3,bb3,d4',
  'c4,d4,g4,bb4', 'c4,d4,g4,bb4', 'a3,b3,e4,g#4', 'a3,b3,e4,g#4']
const B_ROOT = ['e1', 'e1', 'c2', 'c2', 'ab1', 'ab1', 'f#1', 'f#1']
// C (hover)  Bbmaj7#11 C#m9 Am11 Fmaj7#11 · two bars each
const C = ['d4,e4,a4,c5', 'd4,e4,a4,c5', 'e4,g#4,b4,d#5', 'e4,g#4,b4,d#5',
  'c4,d4,g4,b4', 'c4,d4,g4,b4', 'a3,b3,e4,g4', 'a3,b3,e4,g4']
const C_ROOT = ['bb1', 'bb1', 'c#2', 'c#2', 'a1', 'a1', 'f1', 'f1']
const HARM = [A, B, C]
const ROOTS = [A_ROOT, B_ROOT, C_ROOT]
const chords = (h) => bars(h.map((c) => '[' + c + ']'))

// walking line, one note per beat, with a few pushed eighths
const WALK = [
  'e2 ~ g2 ~ a2 ~ b2 [~ b2]', 'd3 ~ b2 ~ g2 ~ f#2 ~',
  'c2 ~ e2 ~ g2 ~ b2 [~ a#2]', 'a2 ~ f#2 ~ e2 [~ e2] d2 ~',
  'g1 ~ bb1 ~ d2 ~ f2 ~', 'a2 ~ f2 [~ f2] d2 ~ e2 ~',
  'eb2 ~ g2 ~ a2 ~ bb2 [a2 g2]', 'f#2 ~ c#3 ~ b2 ~ e2 f2',
]
const WALK_SLOW = [
  'e1@5 ~ b1@2', 'e1@3 ~@3 g1 d#2', 'c2@5 ~ g1@2', 'c2@3 ~@3 eb2 d2',
  'ab1@5 ~ eb2@2', 'ab1@3 ~@3 d2 c2', 'f#1@5 ~ c#2@2', 'f#1@3 ~@3 e2 f2',
]

// marimba: short questions, long rests
const MARIMBA = [
  '~ ~ ~ b4 ~ ~ f#5 ~ ~ e5 ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ d5 ~ b4 ~ ~ ~ g4 ~',
  '~ ~ f#5 ~ ~ ~ ~ b4 ~ ~ ~ ~ e5 ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ a4 ~ ~ d5 ~ ~ f5 ~ ~ ~ ~ a5 ~', '~ ~ ~ ~ g5 ~ ~ ~ ~ ~ d5 ~ ~ ~ ~ ~',
  '~ d5 ~ ~ a5 ~ ~ ~ ~ ~ g5 ~ ~ f5 ~ ~', '~ ~ ~ ~ ~ ~ e5 ~ g#5 ~ ~ ~ b4 ~ ~ ~',
]
// kalimba: a 7-note figure running across 16-step bars, picking chord tones
const FIG = [0, -1, 2, 1, -1, 3, -1]
const wire = (h) => bars(h.map((c, bar) => {
  const tones = c.split(',')
  return Array.from({ length: 16 }, (_, k) => {
    const i = FIG[(bar * 16 + k) % 7]
    return i < 0 ? '~' : tones[i]
  }).join(' ')
}))
// moth voice: wide slow intervals, mostly 9ths and #11ths
const MOTH = [
  ['f#5@3 ~', '~@2 b4@2', 'f#5@4', '~ d5@3', 'a5@3 ~', '~@2 d5@2', 'a4@4', '~ g#5@3'],
  ['f#5@3 ~', '~@2 b4@2', 'd5@4', '~ g5@3', 'g5@3 ~', '~@2 d5@2', 'b4@4', '~ g#5@3'],
  ['e5@3 ~', '~@2 a4@2', 'd#5@4', '~ b4@3', 'd5@3 ~', '~@2 b4@2', 'b4@4', '~ e5@3'],
]
// marimba over the hover chords
const MARIMBA_C = [
  '~ ~ ~ e5 ~ ~ a5 ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ c5 ~ e5 ~ ~ ~ ~ ~',
  '~ ~ d#5 ~ ~ ~ g#5 ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ b4 ~ ~ ~ e5 ~',
  '~ ~ ~ d5 ~ ~ b4 ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ g5 ~ ~ d5 ~ ~ ~ ~',
  '~ b4 ~ ~ e5 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ g5 ~ ~ ~ ~ ~ a4 ~ ~ ~',
]
// hover: the bass just holds the roots
const WALK_HOVER = ['bb1', 'bb1', 'c#2', 'c#2', 'a1', 'a1', 'f1', 'f1']

// ── drums: one-shots over the breaks ─────────────────────────────
const KICK = ['x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~']
const FRAME = ['~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~', '~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x']

// ── form ─────────────────────────────────────────────────────────
const FORM = [
  { name: 'WINGS', bars: 16, values: { organ: 1, kalimba: 1, glass: 1, dust: 1, funky: 0.6, junk: 0.7 } },
  { name: 'WIRE', bars: 16, values: { funky: 1, walk: 1, rhodes: 1, organ: 0.6, kalimba: 0.6, slit: 1, dust: 0.7 } },
  { name: 'CHASE', bars: 32, values: { funky: 1, apache: 1, kick: 1, walk: 1, sub: 1, rhodes: 1, marimba: 1, organ: 0.6, frame: 0.8, slit: 0.8, dust: 0.4 } },
  { name: 'SWAMP', bars: 24, values: { part: 1, slow: 1, kick: 1, sub: 1, walk: 2, growl: 1, organ: 0.7, timp: 1, junk: 1, moth: 0.8, glass: 0.6, dust: 0.8 } },
  { name: 'HOVER', bars: 16, values: { part: 2, organ: 1, moth: 1, kalimba: 1, marimba: 0.7, sub: 0.6, glass: 1, dust: 1, frame: 0.6 } },
  { name: 'SWARM', bars: 40, values: { funky: 1, apache: 1, think: 1, cut: 1, kick: 1, walk: 1, sub: 1, growl: 0.6, rhodes: 1, marimba: 1, kalimba: 0.8, moth: 0.8, frame: 1, slit: 1, junk: 1, timp: 0.6 } },
  { name: 'RETURN', bars: 24, values: { funky: 1, think: 0.7, walk: 1, sub: 0.8, rhodes: 1, organ: 0.8, marimba: 1, slit: 1, frame: 0.6, moth: 0.6, dust: 0.6 } },
  { name: 'ASH', bars: 16, values: { part: 1, slow: 0.6, organ: 1, moth: 0.7, growl: 0.6, glass: 1, dust: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const S = SECTION_START

// filter arcs: [bar, multiplier]
const arc = (pts) => arrange(...pts.slice(1).map(([b, v], i) => [b - pts[i][0], saw.range(pts[i][1], v).slow(b - pts[i][0])]))
const DRUM_ARC = arc([[0, 0.05], [S.WIRE, 0.25], [S.CHASE, 1], [S.SWAMP, 1], [S.SWAMP + 8, 0.6], [S.HOVER, 1.3], [S.SWARM, 0.5], [S.SWARM + 16, 1.2], [S.RETURN, 1], [S.ASH, 0.8], [TL_TOTAL, 0.1]])
const KEY_ARC = arc([[0, 0.2], [S.WIRE, 0.8], [S.CHASE, 1], [S.SWAMP, 0.5], [S.HOVER, 0.9], [S.SWARM, 1], [S.RETURN, 1.5], [S.ASH, 0.8], [TL_TOTAL, 0.15]])
const LOW_ARC = arc([[0, 0.5], [S.WIRE, 0.7], [S.CHASE, 1], [S.SWAMP, 0.6], [S.HOVER, 2.2], [S.SWARM, 1], [S.SWARM + 40, 1.8], [S.ASH, 0.7], [TL_TOTAL, 0.3]])

const DEFAULTS = { part: 0, cut: 0, funky: 0, apache: 0, think: 0, slow: 0, kick: 0, frame: 0, slit: 0, junk: 0, timp: 0, walk: 0, sub: 0, growl: 0, organ: 0, rhodes: 0, marimba: 0, kalimba: 0, moth: 0, dust: 0, glass: 0 }
const audible = (h) => (h.value.gain ?? 1) > 0.001

const scene = (overrides, start) => {
  const v = { ...DEFAULTS, ...overrides }
  const drumArc = DRUM_ARC.early(start)
  const keyArc = KEY_ARC.early(start)
  const lowArc = LOW_ARC.early(start)
  const harm = HARM[v.part]
  const roots = bars(ROOTS[v.part])
  const bassLine = bars(v.part === 2 ? WALK_HOVER : v.part === 1 ? WALK_SLOW : WALK)

  return stack(
    // ── breaks ──
    chop('funkydrummer', 32, fit(4.657, 2), v.cut ? [...FUNKY_A.slice(0, 2), ...FUNKY_B] : FUNKY_A)
      .gain(breaks.funky.vol.mul(v.funky)).hpf(45).lpf(breaks.funky.cut.mul(drumArc))
      .attack(0.002).release(0.012).room(0.08).roomsize(fx.reverb.size),
    chop('apache', 32, fit(4.155, 2), APACHE)
      .gain(breaks.apache.vol.mul(v.apache)).hpf(220).lpf(breaks.apache.cut.mul(drumArc))
      .attack(0.002).release(0.012).pan(0.68),
    chop('think', 16, fit(2.098, 1), THINK)
      .gain(breaks.think.vol.mul(v.think)).hpf(2200).lpf(breaks.think.cut)
      .attack(0.002).release(0.01).pan(0.28),
    chop('kool', 32, fit(4.184, 2) / 2, SWAMP)
      .gain(breaks.slow.vol.mul(v.slow)).hpf(35).lpf(breaks.slow.cut.mul(drumArc))
      .attack(0.002).release(0.03).room(0.22).roomsize(fx.reverb.size),

    // ── hits ──
    s('bassdrum2').struct(bars(KICK))
      .gain(kit.kick.vol.mul(v.kick)).lpf(700).clip(1).release(0.2),
    s('framedrum').n(m('<0 2 1 3>*3')).struct(bars(FRAME))
      .gain(kit.frame.vol.mul(v.frame)).hpf(90).pan(0.38).clip(1).release(0.3)
      .room(0.3).roomsize(fx.reverb.size),
    // slit drum in threes against the four
    s('slitdrum').n(m('<0 3 1 5 2>*3')).struct(m('{x ~ ~ x ~ ~ x ~ ~ ~ ~}%16'))
      .gain(kit.slit.vol.mul(v.slit)).hpf(200).clip(0.8).release(0.1)
      .pan(sine.range(0.2, 0.8).slow(6)).delay(0.18).delaytime(60 / BPM * 0.75).delayfeedback(0.3),
    s(m('<[~ ~ ~ ~] [~ ~ ~ ratchet] [~ ~ ~ ~] [~ anvil ~ ~] [~ ~ ~ ~] [~ ~ flexatone ~] [~ ~ ~ ~] [~ ~ ~ vibraslap]>'))
      .gain(kit.junk.vol.mul(v.junk)).hpf(400).pan(sine.range(0.15, 0.85).slow(5))
      .room(0.45).roomsize(fx.reverb.size),
    note(roots.add(12)).s('timpani').struct(bars(['x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ x x']))
      .gain(kit.timp.vol.mul(v.timp)).lpf(1600).room(0.5).roomsize(fx.reverb.size),

    // ── low ──
    note(bassLine).s('triangle')
      .gain(low.walk.vol.mul(v.walk ? 1 : 0)).lpf(low.walk.cut.mul(lowArc))
      .lpenv(2.5).lpdecay(0.12).lpsustain(0.15)
      .attack(0.006).decay(0.5).sustain(0.4).release(0.07).clip(0.92),
    note(bassLine).s('sine')
      .gain(low.sub.vol.mul(v.sub)).attack(0.012).release(0.09).clip(0.9),
    note(roots.add(12)).s('sawtooth').add(note(m('0,0.14')))
      .gain(low.growl.vol.mul(v.growl)).lpf(low.growl.cut.mul(lowArc).mul(sine.range(0.6, 1.6).slow(3))).lpq(7)
      .hpf(55).attack(0.25).sustain(1).release(0.2).clip(0.98).vib(4).vibmod(0.1),

    // ── keys ──
    stack(
      note(chords(harm)).s('sine'),
      note(chords(harm)).add(note(12)).s('sine').gain(0.45),
      note(chords(harm)).add(note(24)).s('triangle').gain(0.14),
    ).mul(gain(keys.organ.vol.mul(v.organ)))
      .lpf(keys.organ.cut.mul(keyArc)).attack(0.08).sustain(1).release(0.25).clip(1)
      .tremolo(5.5).tremolodepth(0.5)
      .room(0.45).roomsize(fx.reverb.size),
    note(chords(harm)).s('fmpiano')
      .struct(bars(['~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~', '~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ x ~ ~']))
      .gain(keys.rhodes.vol.mul(v.rhodes)).hpf(200).lpf(keys.rhodes.cut.mul(keyArc))
      .clip(1.1).release(0.12).pan(0.36).room(0.25).roomsize(fx.reverb.size),
    note(bars(v.part === 2 ? MARIMBA_C : MARIMBA)).s('marimba')
      .gain(keys.marimba.vol.mul(v.marimba)).lpf(keys.marimba.cut.mul(keyArc))
      .pan(0.62).delay(0.28).delaytime(60 / BPM * 1.5).delayfeedback(0.38)
      .room(0.35).roomsize(fx.reverb.size),
    note(wire(harm)).s('kalimba')
      .gain(keys.kalimba.vol.mul(v.kalimba).mul(m('1 0.5 0.7 0.45 0.85'))).hpf(350)
      .lpf(keys.kalimba.cut.mul(keyArc)).clip(1).release(0.3)
      .pan(sine.range(0.2, 0.8).slow(3.5)).delay(0.22).delaytime(60 / BPM * 0.75).delayfeedback(0.3)
      .room(0.3).roomsize(fx.reverb.size),
    note(bars(MOTH[v.part])).s('sine').add(note(m('0,0.09')))
      .gain(keys.moth.vol.mul(v.moth)).lpf(keys.moth.cut.mul(keyArc))
      .attack(0.3).decay(0.4).sustain(0.8).release(0.7).vib(5.5).vibmod(0.22)
      .delay(0.35).delaytime(60 / BPM * 1.5).delayfeedback(0.45)
      .room(0.7).roomsize(fx.reverb.size),

    // ── atmosphere ──
    s(m('crackle*4')).density(0.05).gain(atmos.dust.vol.mul(v.dust)).hpf(900),
    note(chords(harm)).s('vibraphone_bowed').struct(m('<x ~>'))
      .gain(atmos.glass.vol.mul(v.glass)).attack(0.8).release(1.6).clip(1)
      .lpf(3200).room(0.7).roomsize(fx.reverb.size),
  ).filter(audible)
}

const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
