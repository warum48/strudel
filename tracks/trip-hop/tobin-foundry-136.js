// TOBIN - FOUNDRY - 136 BPM - B minor - 4/4 - 128 bars (~3:46)
// A dead factory wakes up: spliced breaks, a kit made of scrap metal, synthesized
// robots (droid talk, servos, hydraulics, data chatter), ambush hits and power cuts.
// No dominant chords: m9, maj7#11, m(maj9) and one phrygian sus.
// BOOT 8 - WALKER 16 - ASSEMBLY 16 - FAILURE 8 - FOUNDRY 24 - SLEEP 16 - OVERRIDE 32 - SHUTDOWN 8
const BPM = 136
setcpm(BPM / 4)

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
  samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/vcsl.json')
}

const UI = {}

const instruments = {
  drums: { name: 'Drums',
    brk:   { name: 'Break',        vol: slider(0.5, 0, 1.2, 0.01), cut: slider(10000, 50, 14000, 50) },
    brk2:  { name: 'Break shards', vol: slider(0.3, 0, 0.9, 0.01),  cut: slider(1800, 50, 8000, 50) },
    kick:  { name: 'Press kick',   vol: slider(0.66, 0, 1.4, 0.01), cut: slider(1400, 50, 5000, 10) },
    snare: { name: 'Snare + slap', vol: slider(0.5, 0, 1.2, 0.01),  cut: slider(9000, 50, 14000, 50) },
    anvil: { name: 'Anvil/brake',  vol: slider(0.2, 0, 0.7, 0.01) },
    gears: { name: 'Gear train',   vol: slider(0.42, 0, 0.9, 0.01) },
  },
  low: { name: 'Low',
    sub:   { name: 'Sub',           vol: slider(0.45, 0, 0.9, 0.01),  cut: slider(220, 50, 600, 5) },
    growl: { name: 'Machine growl', vol: slider(0.28, 0, 0.8, 0.01), cut: slider(900, 50, 4000, 10) },
  },
  robots: { name: 'Robots',
    droid: { name: 'Droid talk',    vol: slider(0.32, 0, 0.7, 0.01), cut: slider(7000, 50, 12000, 50) },
    servo: { name: 'Servos',        vol: slider(0.21, 0, 0.6, 0.01), cut: slider(3200, 50, 9000, 50) },
    data:  { name: 'Data chatter',  vol: slider(0.22, 0, 0.5, 0.01) },
    hiss:  { name: 'Hydraulics',    vol: slider(0.2, 0, 0.6, 0.01) },
    scan:  { name: 'Scanner',       vol: slider(0.12, 0, 0.5, 0.01) },
  },
  keys: { name: 'Keys',
    pad:    { name: 'Cold pad',      vol: slider(0.2, 0, 0.6, 0.01),  cut: slider(1500, 50, 6000, 50) },
    organ:  { name: 'Pipe organ',    vol: slider(0.22, 0, 0.8, 0.01), cut: slider(2400, 50, 8000, 50) },
    theme:  { name: 'Dan tranh',     vol: slider(0.55, 0, 1.2, 0.01), cut: slider(5500, 50, 12000, 50) },
    musbox: { name: 'Broken kalimba',vol: slider(0.35, 0, 1, 0.01),   cut: slider(7000, 50, 12000, 50) },
    stab:   { name: 'Clav cuts',     vol: slider(0.3, 0, 1, 0.01),    cut: slider(2600, 50, 9000, 50) },
  },
  hits: { name: 'Hits',
    boom:  { name: 'Ambush boom',   vol: slider(0.56, 0, 1.2, 0.01) },
    clang: { name: 'Ambush metal',  vol: slider(0.3, 0, 0.9, 0.01) },
    power: { name: 'Power down/up', vol: slider(0.22, 0, 0.7, 0.01) },
  },
  fx: { reverb: { name: 'Reverb', size: slider(6, 1, 9, 0.1) } },
}
const { drums, low, robots, keys, hits, fx } = instruments

// -- helpers ------------------------------------------------------
const bars = (list) => m('<' + list.map((b) => '[' + b + ']').join(' ') + '>')
const BEAT = 60 / BPM

// -- harmony: A (8 bars) and B (8 bars) ---------------------------
// @roots b b g g e c eb f#
const A = [
  ['a3', 'c#4', 'd4', 'f#4'],   // Bm9
  ['a3', 'c#4', 'd4', 'f#4'],
  ['f#3', 'b3', 'c#4', 'd4'],   // Gmaj7#11
  ['f#3', 'a3', 'bb3', 'd4'],   // Gm(maj9)
  ['g3', 'b3', 'd4', 'f#4'],    // Em9
  ['e3', 'g3', 'b3', 'f#4'],    // Cmaj7#11
  ['g3', 'a3', 'd4', 'f4'],     // Ebmaj7#11
  ['e3', 'g3', 'b3', 'c#4'],    // F# phrygian sus
]
const A_ROOT = m('<35 35 31 31 40 36 39 30>')
const B = [
  ['f#3', 'g#3', 'a3', 'c#4'],  // Dmaj7#11
  ['f#3', 'g#3', 'a3', 'c#4'],
  ['a3', 'c4', 'c#4', 'f4'],    // Bbm(maj9)
  ['a3', 'c4', 'c#4', 'f4'],
  ['bb3', 'd4', 'f4', 'a4'],    // Gm9
  ['bb3', 'd4', 'f4', 'a4'],
  ['g3', 'a3', 'd4', 'f#4'],    // Em11
  ['e3', 'g3', 'b3', 'c#4'],    // F# phrygian sus
]
const B_ROOT = m('<38 38 34 34 31 31 40 30>')
const chords = (h) => bars(h.map((c) => '[' + c.join(',') + ']'))

// -- breaks: impeach / action = 1 bar each, 8 slices --------------
const CUT_A = ['0 1 2 3 4 5 6 7', '0 1 2 3 4 [1 1] 6 7', '0 1 2 [3 3] 4 5 2 7', '0 ~ 2 3 4 [5 5] [6 6 6] [7 7 7 7]']
const CUT_B = ['0 1 [2 0] 3 ~ 5 [6 2] 7', '4 4 2 [3 1] 0 [~ 6] 6 7', '0 [1 1 1] 2 ~ [4 0] 1 2 [7 6 5 4]', '0 0 ~ 3 [2 2] ~ [4 4 4 4] ~']
const SHARDS = ['~ ~ 3 ~ ~ ~ [6 6] ~', '~ 5 ~ ~ 1 ~ ~ [7 7 7]', '2 ~ ~ ~ ~ [4 4 4 4] ~ ~', '~ ~ ~ 1 ~ ~ 5 [3 ~ 3 3]']

// -- kit: kick on 1 stays, the rest walks -------------------------
const KICK = [
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~ ~',
  'x x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~',
]
const SNARE = [
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~',
  '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x',
  '~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ ~',
  '~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ x ~ x ~',
]

// -- bass: semitone offsets above the root ------------------------
const SUB_A = ['0@6 ~@4 0@2 ~@4', '0@3 ~@3 0@2 ~@2 12 ~ 10 ~@3', '0@8 ~@2 7@3 ~@3', '0@3 ~ 0 ~@5 3@2 5@2 ~@2']
const GROWL_A = [
  '0 ~ ~ 0 ~ ~ 12 ~ ~ ~ 0 ~ 1 ~ ~ ~',
  '~ ~ 0 ~ ~ 0 ~ ~ 7 ~ ~ 6 ~ ~ 3 ~',
  '0 0 ~ ~ 12 ~ 0 ~ ~ ~ 10 ~ ~ 7 ~ ~',
  '0 ~ ~ ~ 0 ~ 13 12 ~ ~ 0 ~ [0 0] ~ 1 ~',
]

// -- theme: two sparse phrases, one bar per chord -----------------
const TH_1 = [
  '~@2 f#5@3 ~ c#5@2 ~@8',
  '~@10 d5 ~ a4@4',
  '~@2 c#5@4 ~@4 b4@2 ~@4',
  '~@6 bb4@3 ~ a4@6',
  '~@2 b4 ~ f#5@5 ~@7',
  '~@8 e5@3 ~ b4@4',
  '~@3 a4@2 ~ d5@6 ~@4',
  '~@4 c#5@8 ~@4',
]
const TH_2 = [
  '~@2 f#5 ~ a5@2 ~ c#6 ~@4 d5@2 ~@2',
  '~ b5@2 ~@3 f#5 ~ ~ e5 ~@2 a4@4',
  'd6@3 ~ c#6@2 ~@2 f#5 ~ b4@2 ~@4',
  '~@2 bb4 ~ d5 ~ a5@4 ~@2 f#5@2 ~@2',
  'g5@2 ~ f#5 ~@2 d5@2 ~@2 b5@3 ~ ~ e5',
  '~@3 e6@2 ~ b5@2 ~@4 g5 ~ f#5 ~',
  'd6 ~ a5 ~ f5@4 ~@2 g5@2 ~@4',
  'c#6@6 ~@2 b5 ~ g5 ~ e5@4',
]

// -- form ---------------------------------------------------------
const FORM = [
  { name: 'BOOT',     bars: 8,  values: { gears: 0.7, data: 0.8, hiss: 1, scan: 1, pad: 1, musbox: 1, power: 1 } },
  { name: 'WALKER',   bars: 16, values: { brk: 0.8, kick: 1, anvil: 0.8, gears: 1, sub: 1, droid: 0.8, servo: 1, hiss: 0.8, pad: 1, theme: 1, boom: 0.7, clang: 0.7 } },
  { name: 'ASSEMBLY', bars: 16, values: { brk: 1, brk2: 0.7, kick: 1, snare: 1, anvil: 1, gears: 1, sub: 1, growl: 0.8, droid: 1, servo: 0.8, data: 0.7, pad: 0.8, stab: 1, theme: 1, boom: 1, clang: 1 } },
  { name: 'FAILURE',  bars: 8,  values: { part: 1, gears: 0.6, droid: 1.6, servo: 1.5, hiss: 1.3, organ: 1.5, musbox: 1.3, scan: 0.8, boom: 1, clang: 1, power: 1 } },
  { name: 'FOUNDRY',  bars: 24, values: { brk: 1, brk2: 1, cut: 1, kick: 1, snare: 1, anvil: 1, gears: 0.8, sub: 1, growl: 1, droid: 0.9, servo: 1, data: 1, pad: 1, theme: 2, stab: 1, boom: 1, clang: 1 } },
  { name: 'SLEEP',    bars: 16, values: { part: 1, snare: 0.4, gears: 0.5, sub: 0.7, data: 0.5, hiss: 0.7, scan: 1, pad: 1, organ: 1, theme: 1, musbox: 1 } },
  { name: 'OVERRIDE', bars: 32, values: { brk: 1, brk2: 1, cut: 1, kick: 1, snare: 1, anvil: 1, gears: 1, sub: 1, growl: 1.15, droid: 1, servo: 1, data: 1, hiss: 0.6, pad: 1, organ: 0.6, theme: 2, musbox: 0.6, stab: 1, boom: 1, clang: 1, power: 0.7 } },
  { name: 'SHUTDOWN', bars: 8,  values: { gears: 0.6, data: 0.5, hiss: 1, scan: 0.8, pad: 1, organ: 0.8, musbox: 1, boom: 0.7, power: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at

// filter arcs: [bar, multiplier]
const arc = (pts) => arrange(...pts.slice(1).map(([b, v], i) => [b - pts[i][0], saw.range(pts[i][1], v).slow(b - pts[i][0])]))
const S = SECTION_START
const BRK_ARC = arc([[0, 0.2], [S.WALKER, 0.12], [S.ASSEMBLY, 0.6], [S.ASSEMBLY + 8, 1], [S.FOUNDRY, 0.9], [S.OVERRIDE, 0.5], [S.OVERRIDE + 8, 1.3], [TL_TOTAL, 0.8]])
const GRW_ARC = arc([[0, 0.3], [S.ASSEMBLY, 0.35], [S.FAILURE, 1], [S.FOUNDRY, 0.6], [S.SLEEP, 1.6], [S.OVERRIDE, 0.8], [S.OVERRIDE + 24, 2.2], [TL_TOTAL, 0.4]])

const DEFAULTS = { part: 0, cut: 0, brk: 0, brk2: 0, kick: 0, snare: 0, anvil: 0, gears: 0, sub: 0, growl: 0, droid: 0, servo: 0, data: 0, hiss: 0, scan: 0, pad: 0, organ: 0, theme: 0, musbox: 0, stab: 0, boom: 0, clang: 0, power: 0 }
const audible = (h) => (h.value.gain ?? 1) > 0.001

const scene = (overrides, start) => {
  const v = { ...DEFAULTS, ...overrides }
  const on = (x) => (x ? 1 : 0)
  const brkArc = BRK_ARC.early(start)
  const grwArc = GRW_ARC.early(start)
  const harm = v.part ? B : A
  const roots = v.part ? B_ROOT : A_ROOT
  // every 8th bar the machines jam: drums stop on the last beat
  const jam = m('<1 1 1 1 1 1 1 [1 1 1 0]>')

  return stack(
    s('impeach').splice(8, bars(v.cut ? [...CUT_A.slice(0, 2), ...CUT_B] : CUT_A))
      .gain(drums.brk.vol.mul(v.brk).mul(jam)).hpf(45).lpf(drums.brk.cut.mul(brkArc)),
    // second break: only shards, crushed, thrown across the stereo field
    s('action').splice(8, bars(SHARDS))
      .gain(drums.brk2.vol.mul(v.brk2).mul(jam)).hpf(drums.brk2.cut)
      .crush(m('<8 6 10 5>')).pan(m('0.15 0.85 0.3 0.7')),

    // PRESS KICK: orchestral bass drum + a falling sine under it
    s('bassdrum2').n(m('<4 4 6 4>')).struct(bars(KICK))
      .gain(drums.kick.vol.mul(v.kick).mul(jam)).lpf(drums.kick.cut).clip(1).release(0.2),
    note('b1').struct(bars(KICK)).s('sine').penv(19).pdecay(0.05).panchor(0)
      .gain(drums.kick.vol.mul(v.kick).mul(jam).mul(0.55)).decay(0.19).sustain(0),
    s('snare_modern').n(m('<8 11 8 14>')).struct(bars(SNARE))
      .gain(drums.snare.vol.mul(v.snare).mul(jam)).hpf(140).lpf(drums.snare.cut)
      .clip(1).release(0.12).room(0.15).roomsize(2),
    s('slapstick').n(m('<0 2 1 3>')).struct(m('~ x ~ x'))
      .gain(drums.snare.vol.mul(v.snare).mul(0.3).mul(jam)).hpf(900).clip(0.5),
    s('anvil').n(m('<1 4 2 7 5>*3')).struct(m('x(5,16,3)'))
      .gain(drums.anvil.vol.mul(v.anvil).mul(m('1 0.4 0.6'))).hpf(700).clip(0.5).release(0.08)
      .speed(m('<1 1 0.75 1.5>')).pan(sine.range(0.2, 0.8).slow(3)),
    s('brakedrum').n(m('<3 6 1>*5')).struct(m('x(3,8,<0 2 5>)'))
      .gain(drums.anvil.vol.mul(v.anvil).mul(0.7)).hpf(500).clip(0.35).release(0.06)
      .delay(0.25).delaytime(BEAT * 0.75).delayfeedback(0.35).orbit(3),
    // GEAR TRAIN: three wheels with different tooth counts
    s('woodblock').n(m('0 3 6')).struct(m('x(7,16)'))
      .gain(drums.gears.vol.mul(v.gears).mul(0.5)).speed(1.7).clip(0.25).hpf(1200).pan(0.2),
    s('slitdrum').n(m('1 4 2 5 0')).struct(m('x(5,16,1)'))
      .gain(drums.gears.vol.mul(v.gears)).speed(m('<0.5 0.66>')).clip(0.5).release(0.05).pan(0.75),
    s('ratchet').n(m('<0 3 5 2>')).struct(m('<~ ~ ~ [~ x] ~ x ~ [~ ~ x x]>'))
      .gain(drums.gears.vol.mul(v.gears).mul(0.8)).clip(0.6).hpf(500).pan(sine.range(0.1, 0.9).fast(2)),

    // SUB
    note(bars(SUB_A).add(roots)).s('sine')
      .gain(low.sub.vol.mul(v.sub)).lpf(low.sub.cut).attack(0.006).release(0.08),
    // MACHINE GROWL: inharmonic FM saw chewing vowels
    note(bars(GROWL_A).add(roots).add(12)).s('sawtooth')
      .fm(m('<2 3.5 1.5 5>*4')).fmh(m('<0.5 1.01 0.5 2.01>'))
      .vowel(m('<[o a] [u e o] [a o] [e u a o]>'))
      .gain(low.growl.vol.mul(v.growl)).hpf(90).lpf(low.growl.cut.mul(grwArc))
      .distort(1.4).distortvol(0.45).attack(0.004).decay(0.18).sustain(0.5).release(0.05).clip(0.85),

    // DROID TALK: short square syllables, pitch and vowel never line up
    note(m('<[b4 ~ f#5 d5 ~ ~ c#6 ~] [~ ~ a5 a5 e5 ~ b4 ~] ~ [f5 c#5 ~ g5 ~ d6 ~ ~]>'))
      .s('square').fm(4).fmh(1.41).vowel(m('a i o e u'))
      .penv(m('<5 -7 12 -3>*8')).pattack(0.07)
      .ply(m('<1 1 2 1 3 1 1 4>*8'))
      .gain(robots.droid.vol.mul(v.droid)).lpf(robots.droid.cut).hpf(350)
      .attack(0.003).decay(0.09).sustain(0.3).release(0.02).clip(0.7)
      .pan(m('0.25 0.75 0.6 0.35')).room(0.18).roomsize(2),
    // SERVOS: a motor spins up, holds, spins down
    note(m('<[~ b2] ~ [~ ~ f#3 ~] [e3 ~]>')).s('sawtooth')
      .penv(m('<24 -19 17 -24>')).pattack(0.35).panchor(0)
      .vib(38).vibmod(0.35)
      .lpf(robots.servo.cut).lpq(11).hpf(400).phaser(3)
      .gain(robots.servo.vol.mul(v.servo)).attack(0.02).release(0.04).clip(0.55)
      .pan(saw.range(0.1, 0.9).slow(2)),
    // DATA CHATTER
    n(m('0 7 3 12 5 10 2 9').fast(2)).add(note(83)).s('square')
      .struct(m('<x(11,16) x(7,16,3) x(13,16) x(5,16,2)>')).degradeBy(0.35)
      .coarse(m('<6 12 3 16>')).hpf(2500)
      .gain(robots.data.vol.mul(v.data)).decay(0.025).sustain(0)
      .pan(rand).delay(0.2).delaytime(BEAT * 0.5).delayfeedback(0.25).orbit(3),
    // HYDRAULICS: a piston exhales
    s('white').struct(m('<~ [~ ~ ~ x] [~ x] ~ ~ [~ ~ x ~] ~ [x ~ ~ ~]>'))
      .gain(robots.hiss.vol.mul(v.hiss)).hpf(sine.range(1500, 6000).slow(3)).lpf(9000)
      .attack(0.01).decay(0.45).sustain(0).room(0.4).roomsize(fx.reverb.size).orbit(2),
    // SCANNER: a thin beam sweeping the hall
    note(m('<f#6 c#6 b5 e6>')).s('sine').fm(1.2).fmh(3.01)
      .vib(0.5).vibmod(2).struct(m('<~ x ~ ~>'))
      .gain(robots.scan.vol.mul(v.scan)).attack(0.6).release(0.6).clip(1)
      .pan(sine.slow(3)).room(0.7).roomsize(fx.reverb.size).orbit(2),

    note(chords(harm)).s('supersaw')
      .gain(keys.pad.vol.mul(v.pad)).attack(0.6).release(1.2).clip(1)
      .lpf(sine.range(0.6, 1.3).slow(11).mul(keys.pad.cut)).hpf(220)
      .room(0.55).roomsize(fx.reverb.size).orbit(2),
    note(chords(harm)).s('pipeorgan_quiet')
      .gain(keys.organ.vol.mul(v.organ)).attack(0.3).release(0.9).clip(1)
      .lpf(keys.organ.cut).room(0.6).roomsize(fx.reverb.size).orbit(2),
    note(bars(v.theme === 2 ? TH_2 : TH_1)).s('dantranh')
      .gain(keys.theme.vol.mul(on(v.theme))).lpf(keys.theme.cut).hpf(250).clip(1).release(0.9)
      .delay(0.3).delaytime(BEAT * 0.75).delayfeedback(0.4)
      .room(0.3).roomsize(fx.reverb.size).orbit(4),
    // BROKEN KALIMBA: chord tones, a wheel of 5 against 16, sometimes reversed speed
    note(chords(harm).arp(m('0 2 1 3 2'))).add(note(12)).s('kalimba5')
      .struct(m('x(5,16,2)')).degradeBy(0.2)
      .gain(keys.musbox.vol.mul(v.musbox)).speed(m('<1 1 1.006 0.994>*4'))
      .lpf(keys.musbox.cut).clip(1).release(0.4).pan(m('0.2 0.8 0.5'))
      .room(0.45).roomsize(fx.reverb.size).orbit(2),
    note(chords(harm)).s('clavisynth')
      .struct(bars(['~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x x ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~', '~ x x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~']))
      .gain(keys.stab.vol.mul(v.stab)).lpf(keys.stab.cut).hpf(200).clip(0.6).release(0.04),

    // AMBUSH: 16-bar map, never on the same beat twice
    s('timpani').n(m('3')).struct(m('<~ ~ ~ [~ ~ ~ ~ ~ x ~ ~] ~ ~ ~ ~ ~ [~ x] ~ ~ ~ ~ ~ [~ ~ ~ ~ ~ ~ ~ x]>'))
      .gain(hits.boom.vol.mul(v.boom)).speed(0.7).clip(1).release(0.6)
      .room(0.5).roomsize(fx.reverb.size).orbit(2),
    note('b0').struct(m('<x ~ ~ [~ ~ ~ ~ ~ x ~ ~] ~ ~ ~ ~ x [~ x] ~ ~ ~ ~ ~ [~ ~ ~ ~ ~ ~ ~ x]>'))
      .s('sine').penv(30).pdecay(0.12).panchor(0)
      .gain(hits.boom.vol.mul(v.boom)).decay(1.1).sustain(0),
    s('clash').n(m('<0 3 5 1>')).struct(m('<~ ~ ~ [~ ~ ~ ~ ~ x ~ ~] ~ ~ ~ [~ ~ ~ x ~ ~ ~ ~] ~ [~ x] ~ ~ ~ ~ ~ [~ ~ ~ ~ ~ ~ ~ x]>'))
      .gain(hits.clang.vol.mul(v.clang)).speed(m('<0.6 0.8 0.5>')).clip(1).release(0.3)
      .room(0.6).roomsize(fx.reverb.size).orbit(2),
    // the inhale before a hit
    s('pink').struct(m('<~ ~ x ~ ~ ~ x ~ x ~ ~ ~ ~ ~ x ~>'))
      .gain(hits.clang.vol.mul(v.clang).mul(0.7)).attack(1.6).clip(1).release(0.01).hpf(1200),
    // POWER: the last bar of each 8 the current dips, then comes back
    note(m('<~ ~ ~ ~ ~ ~ ~ [b3,f#4]>')).s('sawtooth')
      .penv(-24).pattack(1.4).panchor(0).lpf(1800)
      .gain(hits.power.vol.mul(v.power)).attack(0.02).release(0.05).clip(1)
      .room(0.3).roomsize(fx.reverb.size).orbit(2),
  ).filter(audible)
}

const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
