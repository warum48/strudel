// NIGHTSHIFT AUTOPSY · 96 BPM · C# minor · cut-up jazz breaks (Amon Tobin school) · 104 bars ≈ 4:20
// Strudex format: instruments + TIMELINE + AUTOMATION. Real jazz-funk breaks, a Gretsch kit,
// synthesized bass / pads / lead / pluck. No dominant resolutions.
// Harmony A: C#m(maj9) · Amaj7#11 · F#m11 · Dmaj7#11   (2 bars each)
// Harmony B: Em11 · Cmaj7#11 · Fmaj7#11 · G#m11
// Orbits: 1 drums · 2 bass · 3 pad + lead · 4 pluck + fx
const BPM = 96
setcpm(BPM / 4)
const BAR = 240 / BPM

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {}

const verb = slider(0.5, 0, 1, 0.01)
const duck = slider(0.45, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    smoke: { name: 'Break 0 (sneakin)', vol: slider(0.36, 0, 1.2, 0.01), cut: slider(9000, 50, 16000, 50) },
    main: { name: 'Break A (new day)', vol: slider(0.36, 0, 1.2, 0.01), cut: slider(13000, 50, 16000, 50) },
    top: { name: 'Break B (squib cakes)', vol: slider(0.41, 0, 1.2, 0.01), cut: slider(14000, 50, 16000, 50), hpf: slider(380, 20, 2000, 10) },
    fire: { name: 'Break C (fire eater)', vol: slider(0.27, 0, 1, 0.01), cut: slider(10000, 50, 16000, 50) },
    jungle: { name: 'Double-time amen', vol: slider(0.31, 0, 1, 0.01), cut: slider(12000, 50, 16000, 50) },
    kick: { name: 'Gretsch kick', vol: slider(0.36, 0, 1.2, 0.01), cut: slider(1400, 50, 6000, 50) },
    snare: { name: 'Gretsch snare', vol: slider(0.27, 0, 1, 0.01), cut: slider(7500, 50, 16000, 50) },
    brush: { name: 'Brushes + ride', vol: slider(0.2, 0, 1, 0.01), cut: slider(9000, 50, 16000, 50) },
    taiko: { name: 'Taiko + toms', vol: slider(0.3, 0, 1, 0.01), cut: slider(3000, 50, 10000, 50) },
  },
  low: {
    name: 'Bass',
    upright: { name: 'Deep pluck bass', vol: slider(0.31, 0, 1.2, 0.01), cut: slider(260, 50, 1200, 10) },
    sub: { name: 'Sub', vol: slider(0.14, 0, 0.8, 0.01), cut: slider(90, 50, 160, 1) },
    reese: { name: 'Reese', vol: slider(0.13, 0, 0.7, 0.01), cut: slider(420, 50, 2500, 10), drive: slider(1.2, 0, 4, 0.1) },
  },
  music: {
    name: 'Music',
    pad: { name: 'Noir pad', vol: slider(0.13, 0, 0.6, 0.01), cut: slider(1100, 50, 5000, 20) },
    lead: { name: 'Bowed voice', vol: slider(0.17, 0, 0.8, 0.01), cut: slider(1900, 50, 6000, 20) },
    pluck: { name: 'Wire pluck', vol: slider(0.13, 0, 0.7, 0.01), cut: slider(2400, 50, 8000, 50) },
  },
  fx: {
    name: 'FX',
    ghost: { name: 'Reversed ghosts', vol: slider(0.2, 0, 1, 0.01), cut: slider(2600, 50, 10000, 50) },
    space: { name: 'Space debris', vol: slider(0.13, 0, 0.8, 0.01), cut: slider(4000, 50, 12000, 50) },
    dust: { name: 'Vinyl dust', vol: slider(0.046, 0, 0.3, 0.005) },
  },
}
const { drums, low, music, fx } = instruments

// ------------------------------ form --------------------------------------
const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { brush: 1, pad: 1, ghost: 1, space: 1, dust: 1 } },
  { bars: 8, name: 'SMOKE', values: { brush: 0, space: 0, smoke: 1, upright: 1 } },
  { bars: 16, name: 'PROWL', values: { smoke: 0, main: 1, top: 1, sub: 1, kick: 1, lead: 1, ghost: 0 } },
  { bars: 16, name: 'MUTATE', values: { snare: 1, pluck: 1, lead: 0, ghost: 1, space: 1, taiko: 1 } },
  { bars: 8, name: 'VOID', values: { main: 0, top: 0, kick: 0, snare: 0, taiko: 0, sub: 0, brush: 1, lead: 1, pluck: 1 } },
  { bars: 16, name: 'CHASE', values: { brush: 0, jungle: 1, kick: 1, snare: 1, sub: 1, reese: 1, upright: 0, lead: 0, taiko: 1 } },
  { bars: 8, name: 'CRAWL', values: { jungle: 0, fire: 1, pluck: 0, lead: 1, upright: 1, reese: 1 } },
  { bars: 16, name: 'AUTOPSY', values: { main: 1, top: 1, pluck: 1, ghost: 1 } },
  { bars: 8, name: 'OUTRO', values: { main: 1, top: 0, fire: 0, kick: 0, snare: 0, taiko: 0, reese: 0, sub: 0, lead: 0, brush: 1, space: 1 } },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const sectionStart = (name) => {
  let at = 0
  for (const s of TIMELINE) {
    if (s.name === name) return at
    at += s.bars
  }
  return TL_TOTAL
}
const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}
const gateOf = (key) => tlCurve(key).fmap((v) => v > 0.001)

// multipliers on the filter sliders
const AUTOMATION = [
  { path: 'drums.smoke.cut', points: [['SMOKE', 0, 0.09], ['SMOKE', 8, 1.2]] },
  { path: 'drums.main.cut', points: [['PROWL', 0, 1], ['OUTRO', 0, 0.8], ['OUTRO', 8, 0.08]] },
  { path: 'drums.jungle.cut', points: [['CHASE', 0, 0.25], ['CHASE', 8, 1.2]] },
  { path: 'low.upright.cut', points: [['SMOKE', 0, 0.6], ['PROWL', 0, 1], ['MUTATE', 0, 1], ['MUTATE', 16, 2], ['VOID', 0, 0.7], ['CRAWL', 0, 1.2], ['AUTOPSY', 0, 1.4], ['AUTOPSY', 16, 2.2], ['OUTRO', 0, 0.8]] },
  { path: 'low.reese.cut', points: [['CHASE', 0, 0.3], ['CHASE', 16, 2.2], ['CRAWL', 0, 0.5], ['CRAWL', 8, 1], ['AUTOPSY', 0, 0.8], ['AUTOPSY', 16, 2.6]] },
  { path: 'music.pad.cut', points: [['INTRO', 0, 0.3], ['INTRO', 8, 0.8], ['PROWL', 0, 0.7], ['MUTATE', 16, 1.3], ['VOID', 0, 1.8], ['CHASE', 0, 0.8], ['CHASE', 16, 1.6], ['OUTRO', 0, 1], ['OUTRO', 8, 0.25]] },
  { path: 'music.pluck.cut', points: [['MUTATE', 0, 0.3], ['MUTATE', 16, 1.2], ['VOID', 0, 0.6], ['VOID', 8, 1.6], ['AUTOPSY', 0, 0.8], ['AUTOPSY', 16, 1.8]] },
]
const autoPoints = (path) => (AUTOMATION.find((a) => a.path === path)?.points || [])
  .map((p) => (p.length >= 3 ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])] : [Number(p[0]), Number(p[1])]))
const autoCurve = (path) => {
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length; i++) {
    const [a, va] = pts[i]
    if (a > pos) {
      segs.push([a - pos, pure(i ? pts[i - 1][1] : va)])
      pos = a
    }
    const next = pts[i + 1]
    if (next && next[0] > a) {
      segs.push([next[0] - a, va === next[1] ? pure(va) : saw.range(va, next[1]).slow(next[0] - a)])
      pos = next[0]
    }
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const byTL = (map) => arrange(...TIMELINE.map((s) => [s.bars, map[s.name] || silence]))

// ------------------------------ breaks ------------------------------------
// One token = one 8th of our bar. sneakin / new day are 2-bar loops at ~95.6 BPM (16 slices);
// squib cakes is 111.5 BPM, slowed to 96 by speed.
const bars = (...b) => cat(...b.map((x) => (typeof x === 'string' ? m(x) : x)))
const ST1 = m('0 1 2 3 4 5 6 7')
const ST2 = m('8 9 10 11 12 13 14 15')
const EASY = bars(ST1, ST2, ST1, '8 9 10 11 4 5 [14 14] 15')
const PROWL = bars(ST1, '8 9 2 3 12 13 14 15', '0 1 2 [3 3] 4 5 10 11', '8 [9 9] 10 2 4 [13 13] 6 7')
const CUT = bars(
  '0 1 4 [3 3] 2 9 [6 6] 7',
  '8 [1 1 1 1] 10 3 12 5 [14 14] 15',
  '0 0 [2 3] 0 12 [5 4] 6 [7 7 7]',
  '8 9 [10 10] 2 [4 12] 13 [6 6 6 6] [15 14]',
  '0 1 2 3 [4 4] 1 2 7',
  '10 ~ 2 [11 3] 0 ~ 6 [13 13]',
  '[0 8] 1 [4 4] 3 2 [5 13] 14 7',
  '0 [0 0] 4 [4 4 4] 12 [12 12 12 12] [15 15 15 15] [7 7 7 7 7 7]',
)
const HALF = bars('0 ~ 2 3 4 ~ ~ 7', '8 ~ 10 [11 11] 12 ~ 14 ~')

const breakA = byTL({ PROWL: PROWL, MUTATE: CUT, AUTOPSY: CUT, OUTRO: HALF })
const breakB = byTL({
  PROWL: PROWL.early(1), MUTATE: CUT.early(3), AUTOPSY: PROWL,
})

$: s('sneakin').slice(16, byTL({ SMOKE: EASY })).clip(1).release(0.01)
  .mask(gateOf('smoke'))
  .lpf(drums.smoke.cut.mul(autoCurve('drums.smoke.cut')))
  .gain(drums.smoke.vol.mul(tlCurve('smoke')))
  .room(verb.mul(0.15)).roomsize(2)
  .orbit(1)

$: s('newday').slice(16, breakA).clip(1).release(0.01)
  .mask(gateOf('main'))
  .lpf(drums.main.cut.mul(autoCurve('drums.main.cut')))
  .gain(drums.main.vol.mul(tlCurve('main')))
  .room(verb.mul(0.12)).roomsize(2)
  .orbit(1)

$: s('squib').slice(16, breakB).speed(96 / 111.5).clip(1).release(0.01)
  .mask(gateOf('top'))
  .hpf(drums.top.hpf).lpf(drums.top.cut)
  .pan(m('<.62 .38 .7 .3>'))
  .gain(drums.top.vol.mul(tlCurve('top')))
  .room(verb.mul(0.12)).roomsize(2)
  .orbit(1)

// Fire Eater: 4-bar loop, 32 slices — the half-time crawl
const FIRE = bars(
  '0 1 2 3 4 5 [6 6] 7', '8 9 10 11 [4 4] 13 14 15',
  '16 17 18 [19 19] 20 21 2 3', '24 25 [26 26 26] 27 28 [29 29] [30 30 30 30] 31',
)
$: s('fireeater').slice(32, byTL({ CRAWL: FIRE, AUTOPSY: FIRE })).clip(1).release(0.01)
  .mask(gateOf('fire'))
  .lpf(drums.fire.cut).hpf(90)
  .gain(drums.fire.vol.mul(tlCurve('fire')))
  .room(verb.mul(0.25)).roomsize(2)
  .orbit(1)

// Amen at 192 BPM over our 96: a 16th of our bar = one 8th of the amen (4-bar loop, 32 slices)
const AMEN_DUR = 6.962
const AMEN_SPEED = (AMEN_DUR / 32) / (BAR / 16)
const AM = bars(
  '0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15',
  '16 17 18 19 4 5 [22 22] 23 8 9 [10 10] 11 28 29 30 31',
  '0 1 2 3 2 3 6 7 8 9 2 3 12 13 [14 14] 15',
  '24 25 [26 26] 27 10 11 [28 28] 29 [4 4] 5 [6 6] 7 26 [27 27 27 27] 30 31',
)
$: s('amen').slice(32, byTL({ CHASE: AM })).speed(AMEN_SPEED).clip(1).release(0.008)
  .mask(gateOf('jungle'))
  .hpf(110).lpf(drums.jungle.cut.mul(autoCurve('drums.jungle.cut')))
  .gain(drums.jungle.vol.mul(tlCurve('jungle')))
  .room(verb.mul(0.1)).roomsize(2)
  .orbit(1)

// ------------------------------ kit ---------------------------------------
const K1 = m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~')
const K2 = m('x ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~')
const K3 = m('x ~ ~ x ~ ~ ~ ~ ~ x x ~ ~ ~ ~ x')
const KC = m('x ~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~')
$: s('gretsch:13')
  .struct(byTL({
    PROWL: bars(K1, K1, K1, K2), MUTATE: bars(K1, K2, K1, K3), CHASE: bars(KC, K2, KC, K3),
    CRAWL: bars(K1, K2), AUTOPSY: bars(K2, K3, K1, K3),
  }))
  .mask(gateOf('kick'))
  .lpf(drums.kick.cut).speed(0.88)
  .gain(drums.kick.vol.mul(tlCurve('kick')))
  .duckorbit(2).duckattack(0.14).duckdepth(duck)
  .orbit(1)

const S1 = m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')
const S2 = m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x')
const SH = m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~')
const snareStruct = byTL({
  MUTATE: bars(S1, S1, S1, S2), CHASE: bars(S1, S1, S1, S2), CRAWL: bars(SH), AUTOPSY: bars(S1, S2),
})
$: s('gretsch:22').struct(snareStruct)
  .mask(gateOf('snare'))
  .lpf(drums.snare.cut).speed(0.92)
  .gain(drums.snare.vol.mul(tlCurve('snare')))
  .room(verb.mul(0.35)).roomsize(2)
  .orbit(1)

// ghosts, drag into the next beat
const GH = m('~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~ ~')
const GH2 = m('~ ~ x ~ ~ ~ ~ x ~ x ~ ~ ~ ~ x [x x]')
$: s('gretsch:21').struct(byTL({ MUTATE: bars(GH, GH2), CHASE: bars(GH), AUTOPSY: bars(GH, GH, GH, GH2) }))
  .mask(gateOf('snare'))
  .hpf(300).lpf(drums.snare.cut).velocity(rand.range(0.25, 0.6))
  .pan(0.4)
  .gain(drums.snare.vol.mul(tlCurve('snare')))
  .orbit(1)

const BRUSH = byTL({
  INTRO: s(m('gretsch:2 ~ gretsch:3 [~ gretsch:3]')),
  VOID: s(m('gretsch:19 [~ gretsch:19] gretsch:19 [~ gretsch:19]')),
  OUTRO: s(m('gretsch:2 gretsch:3 ~ [gretsch:3 gretsch:3]')),
})
$: BRUSH.mask(gateOf('brush'))
  .lpf(drums.brush.cut).hpf(250).velocity(rand.range(0.6, 1))
  .pan(sine.range(0.3, 0.7).slow(4))
  .gain(drums.brush.vol.mul(tlCurve('brush')))
  .room(verb.mul(0.4)).roomsize(2)
  .orbit(1)

// taiko on the phrase start, loose tom fill at the end of 8 bars
const FILL = arrange([1, s(m('east:6 ~ ~ ~'))], [6, silence], [1, s(m('~ ~ [gretsch:15 ~ gretsch:15] [gretsch:12 gretsch:0 gretsch:1 east:7]'))])
$: byTL({ MUTATE: FILL, CHASE: FILL, CRAWL: FILL, AUTOPSY: FILL })
  .mask(gateOf('taiko'))
  .lpf(drums.taiko.cut)
  .gain(drums.taiko.vol.mul(tlCurve('taiko')))
  .room(verb.mul(0.5)).roomsize(2)
  .orbit(1)

// ------------------------------ harmony -----------------------------------
const CH_A = [
  { pad: 'e3,g#3,c4,d#4', tones: ['g#4', 'c5', 'd#5', 'e4', 'c#4'] },
  { pad: 'e3,g#3,c#4,d#4', tones: ['g#4', 'c#5', 'd#5', 'e4', 'a4'] },
  { pad: 'e3,a3,b3,e4', tones: ['a4', 'b4', 'e5', 'c#4', 'f#4'] },
  { pad: 'f#3,a3,c#4,g#4', tones: ['a4', 'c#5', 'g#4', 'e4', 'f#4'] },
]
const CH_B = [
  { pad: 'd3,g3,a3,f#4', tones: ['g4', 'b4', 'd5', 'a4', 'f#4'] },
  { pad: 'e3,g3,b3,f#4', tones: ['g4', 'b4', 'f#5', 'e4', 'c4'] },
  { pad: 'e3,a3,b3,g4', tones: ['a4', 'b4', 'e5', 'g4', 'c5'] },
  { pad: 'd#3,f#3,b3,c#4', tones: ['f#4', 'b4', 'c#5', 'd#4', 'g#4'] },
]
const chords = (set) => note(m('<' + set.map((c) => '[' + c.pad + ']').join(' ') + '>/2'))
const PAD_A = chords(CH_A)
const PAD_B = chords(CH_B)

$: byTL({ INTRO: PAD_A, PROWL: PAD_A, MUTATE: PAD_A, VOID: PAD_B, CHASE: PAD_B, CRAWL: PAD_B, AUTOPSY: PAD_A, OUTRO: PAD_A })
  .mask(gateOf('pad'))
  .s('supersaw').unison(3).detune(0.16).spread(0.7)
  .attack(BAR * 0.6).decay(0.4).sustain(0.85).release(BAR * 0.9)
  .lpf(music.pad.cut.mul(autoCurve('music.pad.cut'))).hpf(170)
  .phaser(0.12).phaserdepth(0.5)
  .gain(music.pad.vol.mul(tlCurve('pad')))
  .room(verb).roomsize(6)
  .orbit(3)

// wire pluck: every 3rd 16th across 2 bars — polymeter against the breaks
const wire = (set) => {
  const out = []
  let k = 0
  for (const c of set) {
    const st = []
    for (let i = 0; i < 32; i++, k++) st.push(k % 3 === 0 ? c.tones[(k / 3 * 2) % 5] : '~')
    out.push('[' + st.slice(0, 16).join(' ') + ']', '[' + st.slice(16).join(' ') + ']')
  }
  return note(m('<' + out.join(' ') + '>'))
}
const WIRE_A = wire(CH_A)
const WIRE_B = wire(CH_B)
$: byTL({ MUTATE: WIRE_A, VOID: WIRE_B, CHASE: WIRE_B, AUTOPSY: WIRE_A })
  .mask(gateOf('pluck'))
  .s('square')
  .attack(0.002).decay(0.16).sustain(0).release(0.12)
  .lpf(music.pluck.cut.mul(autoCurve('music.pluck.cut'))).lpenv(2).lpdecay(0.09).lpsustain(0)
  .hpf(350)
  .velocity(m('[1 .55 .75 .5]*2'))
  .pan(sine.range(0.2, 0.8).slow(3))
  .delay(0.3).delaytime(BAR * 3 / 16).delayfeedback(0.42)
  .gain(music.pluck.vol.mul(tlCurve('pluck')))
  .room(verb.mul(0.4)).roomsize(5)
  .orbit(4)

// bowed voice: long wide intervals, floating over the chords
const LEAD_A = note(m('<[g#4@6 d#5@2] [c5@5 ~@3] [c#5@6 g#4@2] [~@2 d#5@6] [b4@5 e4@3] [~@8] [c#5@4 g#5@4] [g#5@3 ~@5]>'))
const LEAD_B = note(m('<[f#4@6 d5@2] [b4@8] [~@2 f#5@6] [b4@5 ~@3] [e5@6 b4@2] [a4@8] [~@3 c#5@5] [f#4@8]>'))
$: byTL({ PROWL: LEAD_A, VOID: LEAD_B, CRAWL: LEAD_B, AUTOPSY: LEAD_A })
  .mask(gateOf('lead'))
  .s('sawtooth')
  .attack(0.28).decay(0.6).sustain(0.7).release(0.9)
  .vib(4.6).vibmod(0.16)
  .lpf(music.lead.cut).lpq(3).hpf(420)
  .delay(0.35).delaytime(BAR * 3 / 8).delayfeedback(0.45)
  .gain(music.lead.vol.mul(tlCurve('lead')))
  .room(verb).roomsize(6)
  .orbit(3)

// ------------------------------ bass --------------------------------------
// 2 bars per chord, a counter-riff rather than a walk through the chord
const BASS_A = [
  'c#2@3 ~ ~ ~ g#2 ~ ~ ~ c3@2 ~ ~ g#1 ~', '~ ~ c#2 ~ ~ d#2@3 ~ ~ e2 ~ d#2@2 ~ ~',
  'a1@3 ~ ~ ~ e2 ~ ~ ~ g#2@2 ~ ~ e2 ~', '~ ~ a1 ~ ~ d#2@3 ~ ~ c#2 ~ g#1@2 ~ ~',
  'f#1@3 ~ ~ ~ c#2 ~ ~ ~ e2@2 ~ ~ b1 ~', '~ ~ f#2 ~ ~ a2@3 ~ ~ g#2 ~ e2@2 ~ ~',
  'd2@3 ~ ~ ~ a2 ~ ~ ~ g#2@2 ~ ~ f#2 ~', '~ ~ d2 ~ ~ c#2@3 ~ ~ a1 ~ g#1@2 ~ c2',
]
const BASS_B = [
  'e2@3 ~ ~ ~ b1 ~ ~ ~ d2@2 ~ ~ f#2 ~', '~ ~ e2 ~ ~ g2@3 ~ ~ a2 ~ b1@2 ~ ~',
  'c2@3 ~ ~ ~ g2 ~ ~ ~ f#2@2 ~ ~ b1 ~', '~ ~ c2 ~ ~ e2@3 ~ ~ d2 ~ g1@2 ~ ~',
  'f1@3 ~ ~ ~ c2 ~ ~ ~ e2@2 ~ ~ a1 ~', '~ ~ f2 ~ ~ b1@3 ~ ~ a1 ~ g1@2 ~ ~',
  'g#1@3 ~ ~ ~ d#2 ~ ~ ~ f#2@2 ~ ~ c#2 ~', '~ ~ g#1 ~ ~ b1@3 ~ ~ a#1 ~ g#1@2 ~ c2',
]
const BA = note(bars(...BASS_A))
const BB = note(bars(...BASS_B))
const bassLane = byTL({ SMOKE: BA, PROWL: BA, MUTATE: BA, VOID: BB, CRAWL: BB, AUTOPSY: BA, OUTRO: BA })

$: bassLane.mask(gateOf('upright'))
  .s('triangle')
  .attack(0.006).decay(0.7).sustain(0.3).release(0.12)
  .penv(1.2).pattack(0.001).pdecay(0.07)
  .lpf(low.upright.cut.mul(autoCurve('low.upright.cut'))).lpenv(2.5).lpdecay(0.14).lpsustain(0).lpq(3)
  .fm(1.1).fmh(1).fmdecay(0.12).fmsustain(0)
  .gain(low.upright.vol.mul(tlCurve('upright')))
  .orbit(2)

const ROOT_A = note(m('<c#2 a1 f#1 d2>/2'))
const ROOT_B = note(m('<e2 c2 f1 g#1>/2'))
$: byTL({ PROWL: ROOT_A, MUTATE: ROOT_A, CHASE: ROOT_B, CRAWL: ROOT_B, AUTOPSY: ROOT_A })
  .mask(gateOf('sub'))
  .s('sine')
  .attack(0.02).decay(0.2).sustain(0.9).release(0.15)
  .lpf(low.sub.cut)
  .gain(low.sub.vol.mul(tlCurve('sub')))
  .orbit(2)

const RE_A = note(bars('c#2@10 ~@2 c3@4', 'c#2@16', 'a1@10 ~@2 g#1@4', 'a1@16', 'f#1@10 ~@2 b1@4', 'f#1@16', 'd2@10 ~@2 c#2@4', 'd2@12 ~@4'))
const RE_B = note(bars('e2@10 ~@2 d2@4', 'e2@16', 'c2@10 ~@2 b1@4', 'c2@16', 'f1@10 ~@2 a1@4', 'f1@16', 'g#1@10 ~@2 f#1@4', 'g#1@12 ~@4'))
$: byTL({ CHASE: RE_B, CRAWL: RE_B, AUTOPSY: RE_A })
  .mask(gateOf('reese'))
  .add(note(m('-0.11,0.11')))
  .s('sawtooth')
  .attack(0.03).decay(0.3).sustain(0.9).release(0.12)
  .lpf(low.reese.cut.mul(autoCurve('low.reese.cut'))).lpq(4).hpf(70)
  .phaser(0.25).phaserdepth(0.7)
  .distort(low.reese.drive).distortvol(0.45)
  .gain(low.reese.vol.mul(tlCurve('reese')))
  .orbit(2)

// ------------------------------ sound design ------------------------------
// reversed break fragments that suck into the next bar
const GHOST = bars('~ ~ ~ ~ ~ ~ 3 ~', '~', '~ ~ ~ ~ ~ ~ ~ 11', '~ ~ ~ ~ 6 ~ ~ ~')
$: s('squib').slice(16, byTL({ INTRO: GHOST, MUTATE: GHOST, VOID: GHOST, CHASE: GHOST, AUTOPSY: GHOST, OUTRO: GHOST }))
  .speed(-0.55)
  .mask(gateOf('ghost'))
  .lpf(fx.ghost.cut).hpf(220)
  .attack(0.25).release(0.1)
  .pan(m('<.15 .85>'))
  .gain(fx.ghost.vol.mul(tlCurve('ghost')))
  .delay(0.35).delaytime(BAR * 3 / 16).delayfeedback(0.42)
  .room(verb.mul(0.8)).roomsize(5)
  .orbit(4)

const DEBRIS = arrange(
  [1, silence], [1, s(m('~ ~ space:3 ~')).speed(0.5)], [1, silence], [1, s(m('~ ~ ~ [~ metal:4]')).speed(0.7)],
  [1, silence], [1, s(m('space:7 ~ ~ ~')).speed(-0.6)], [1, silence], [1, s(m('~ metal:2 ~ ~')).speed(0.4)],
)
$: byTL({ INTRO: DEBRIS, MUTATE: DEBRIS, CHASE: DEBRIS, AUTOPSY: DEBRIS, OUTRO: DEBRIS })
  .mask(gateOf('space'))
  .lpf(fx.space.cut).hpf(200)
  .pan(rand)
  .gain(fx.space.vol.mul(tlCurve('space')))
  .delay(0.35).delaytime(BAR * 3 / 16).delayfeedback(0.42)
  .room(verb.mul(0.8)).roomsize(5)
  .orbit(4)

$: s('crackle*4').density(0.04)
  .mask(gateOf('dust'))
  .hpf(900)
  .gain(fx.dust.vol.mul(tlCurve('dust')))
  .orbit(4)
