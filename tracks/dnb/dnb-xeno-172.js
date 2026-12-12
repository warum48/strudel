// DNB-XENO-172 - experimental drum & bass: formant dubstep growls, robot voices, FM tears
// 172 BPM, E phrygian, 184 bars (about 4:17)
// drums: real drum-machine banks (TR909 / LinnDrum) + amen chops + robot/mouth speech samples
// bass: fully synthesised - sub, body, FORMANT GROWL (vowel filters stepped every 16th),
//       ROBO (square + FM + bit crush), TEAR (sine FM with inharmonic ratios), DUB WOBBLE (half-time triplets)
// voices: whispered noise through vowel filters, monotone robot vocoder line, pad that sings in vowels

setcps(172 / 60 / 4)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.85, 0, 1.5, 0.01),
      click: slider(0.4, 0, 1.5, 0.01),
      len: slider(1.5, 0.4, 6, 0.1),
      cut: slider(5200, 800, 16000, 100),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.7, 0, 1.5, 0.01),
      layer: slider(0.55, 0, 1.5, 0.01),
      bits: slider(10, 3, 16, 1),
      body: slider(200, 60, 600, 5),
      len: slider(2.2, 0.5, 8, 0.1),
      room: slider(0.1, 0, 0.6, 0.01),
    },
    ghost: {
      name: 'Ghost snares',
      vol: slider(0.45, 0, 1.5, 0.01),
      hp: slider(1000, 200, 4000, 50),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.33, 0, 1, 0.01),
      cut: slider(12000, 2000, 16000, 100),
      open: slider(0.7, 0, 1.5, 0.01),
    },
    perc: {
      name: 'Rim / tuned toms',
      vol: slider(0.42, 0, 1, 0.01),
      cut: slider(9000, 1000, 16000, 100),
      tune: slider(1, 0.5, 2, 0.01),
    },
    brk: {
      name: 'Break chops',
      vol: slider(0.3, 0, 1, 0.01),
      rate: slider(1.26, 0.6, 2, 0.01),
      hp: slider(1500, 300, 6000, 50),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.7, 0, 1.2, 0.01),
      cut: slider(130, 60, 400, 1),
      drive: slider(0.12, 0, 0.5, 0.01),
    },
    body: {
      name: 'Body',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(380, 120, 1200, 10),
    },
    growl: {
      name: 'Formant growl',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(1400, 300, 6000, 10),
      res: slider(4, 0, 16, 0.5),
      env: slider(1.6, 0, 4, 0.1),
      atk: slider(0.025, 0.002, 0.2, 0.001),
      scoop: slider(4, 0, 12, 0.5),
      hp: slider(140, 50, 400, 5),
    },
    robo: {
      name: 'Robo FM',
      vol: slider(0.3, 0, 1, 0.01),
      fm: slider(1, 0, 3, 0.05),
      bits: slider(7, 3, 16, 1),
      coarse: slider(3, 1, 16, 1),
      cut: slider(3200, 400, 9000, 50),
    },
    tear: {
      name: 'FM tear',
      vol: slider(0.28, 0, 1, 0.01),
      fm: slider(1, 0, 3, 0.05),
      ratio: slider(1, 0.5, 2, 0.01),
      deep: slider(1.5, 0, 8, 0.1),
      cut: slider(2800, 400, 8000, 50),
    },
    wob: {
      name: 'Dub wobble',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(500, 150, 3000, 10),
      res: slider(6, 0, 18, 0.5),
      env: slider(2.6, 0, 5, 0.1),
    },
  },
  voice: {
    name: 'Voices',
    whisper: {
      name: 'Whisper (noise + vowels)',
      vol: slider(0.9, 0, 3, 0.01),
      cut: slider(4800, 1000, 12000, 100),
    },
    vox: {
      name: 'Robot vocoder',
      vol: slider(0.3, 0, 1, 0.01),
      bits: slider(6, 3, 16, 1),
      cut: slider(5000, 800, 12000, 100),
    },
    smp: {
      name: 'Robot / mouth samples',
      vol: slider(0.5, 0, 1.5, 0.01),
      bits: slider(9, 3, 16, 1),
    },
  },
  mid: {
    name: 'Pad',
    pad: {
      name: 'Choir drone',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(1800, 300, 6000, 10),
    },
  },
  fx: {
    name: 'FX',
    riser: {
      name: 'Riser',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(9000, 2000, 16000, 100),
    },
    hit: {
      name: 'Impacts',
      vol: slider(0.8, 0, 1.5, 0.01),
    },
    rev: {
      name: 'Reverse crash',
      vol: slider(0.5, 0, 1.5, 0.01),
    },
  },
}
const { drums, low, voice, mid, fx } = instruments

// @switches bassmode=all,growl,robo,tear voices=on,off gritlvl=clean,club,filth
const bassmode = slider(0, 0, 3, 1)
const voices = slider(0, 0, 1, 1)
const gritlvl = slider(1, 0, 2, 1)

// @scenes {"club":{"bassmode":0,"voices":0,"gritlvl":1},"growl only":{"bassmode":1},"robo only":{"bassmode":2},"tear only":{"bassmode":3},"no voices":{"voices":1},"filth":{"gritlvl":2},"clean":{"gritlvl":0}}

const growlOn = bassmode.fmap((v) => (Math.round(v) === 0 || Math.round(v) === 1 ? 1 : 0))
const roboOn = bassmode.fmap((v) => (Math.round(v) === 0 || Math.round(v) === 2 ? 1 : 0))
const tearOn = bassmode.fmap((v) => (Math.round(v) === 0 || Math.round(v) === 3 ? 1 : 0))
const voiceOn = voices.fmap((v) => (Math.round(v) === 0 ? 1 : 0))
const gritAmt = gritlvl.fmap((v) => [0.45, 1, 1.7][Math.round(v)])

const TIMELINE = [
  { bars: 8,  name: 'INTRO 1',  values: { kick: 0, snare: 0, ghost: 0, hat: 0.4, perc: 0.5, brk: 0, sub: 0, body: 0, growl: 0, robo: 0, tear: 0, wob: 0, whisper: 0.8, vox: 0, smp: 0.6, pad: 0.9, riser: 0, hit: 0, rev: 0 } },
  { bars: 8,  name: 'INTRO 2',  values: { kick: 0.7, snare: 0.5, ghost: 0.4, hat: 0.6, perc: 0.7, brk: 0, sub: 0.5, body: 0, growl: 0, robo: 0, tear: 0.4, wob: 0, whisper: 1, vox: 0.5, smp: 0.8, pad: 1, riser: 0, hit: 0, rev: 0 } },
  { bars: 8,  name: 'GLITCH 1', values: { kick: 0.9, snare: 0.8, ghost: 0.7, hat: 0.8, perc: 0.9, brk: 0.6, sub: 0.8, body: 0.5, growl: 0.4, robo: 0.4, tear: 0.5, wob: 0, whisper: 0.8, vox: 0.8, smp: 1, pad: 0.8, riser: 0, hit: 0, rev: 1 } },
  { bars: 16, name: 'DROP A',   values: { kick: 1, snare: 1, ghost: 0.8, hat: 0.9, perc: 0.8, brk: 0, sub: 1, body: 1, growl: 1, robo: 0.6, tear: 0.5, wob: 0, whisper: 0.3, vox: 0.4, smp: 0.4, pad: 0.5, riser: 0, hit: 1, rev: 0 } },
  { bars: 16, name: 'DROP B',   values: { kick: 1, snare: 1, ghost: 0.9, hat: 1, perc: 0.9, brk: 0.5, sub: 1, body: 1, growl: 0.8, robo: 1, tear: 0.6, wob: 0, whisper: 0.4, vox: 0.6, smp: 0.5, pad: 0.4, riser: 0, hit: 0.6, rev: 0 } },
  { bars: 12, name: 'BREAK',    values: { kick: 0.5, snare: 0.4, ghost: 0.3, hat: 0.5, perc: 0.6, brk: 0, sub: 0.6, body: 0.3, growl: 0.4, robo: 0.4, tear: 0.8, wob: 0, whisper: 1, vox: 1, smp: 1, pad: 1, riser: 0, hit: 1, rev: 1 } },
  { bars: 8,  name: 'BUILD 1',  values: { kick: 0.9, snare: 0.8, ghost: 0.8, hat: 0.9, perc: 1, brk: 0.5, sub: 0.8, body: 0.6, growl: 0.5, robo: 0.5, tear: 0.5, wob: 0, whisper: 0.9, vox: 0.9, smp: 0.9, pad: 0.8, riser: 1, hit: 0, rev: 1 } },
  { bars: 16, name: 'DROP C',   values: { kick: 1, snare: 1, ghost: 1, hat: 1, perc: 1, brk: 0.7, sub: 1, body: 1, growl: 1, robo: 1, tear: 1, wob: 0, whisper: 0.5, vox: 0.7, smp: 0.5, pad: 0.4, riser: 0, hit: 1, rev: 0 } },
  { bars: 16, name: 'DUB',      values: { kick: 0.9, snare: 0.9, ghost: 0.3, hat: 0.6, perc: 0.7, brk: 0, sub: 1, body: 1, growl: 0.3, robo: 0.4, tear: 0.3, wob: 1, whisper: 0.6, vox: 0.5, smp: 0.4, pad: 0.7, riser: 0, hit: 1, rev: 0 } },
  { bars: 8,  name: 'GLITCH 2', values: { kick: 0.6, snare: 0.5, ghost: 0.5, hat: 0.7, perc: 0.9, brk: 1, sub: 0.7, body: 0.3, growl: 0.8, robo: 0.8, tear: 0.8, wob: 0.3, whisper: 0.9, vox: 1, smp: 1, pad: 0.6, riser: 0, hit: 0, rev: 1 } },
  { bars: 8,  name: 'BUILD 2',  values: { kick: 1, snare: 0.9, ghost: 0.9, hat: 1, perc: 1, brk: 0.7, sub: 0.8, body: 0.6, growl: 0.6, robo: 0.6, tear: 0.6, wob: 0, whisper: 1, vox: 1, smp: 1, pad: 0.8, riser: 1, hit: 0, rev: 1 } },
  { bars: 16, name: 'DROP D',   values: { kick: 1, snare: 1, ghost: 1, hat: 1, perc: 1, brk: 0.8, sub: 1, body: 1, growl: 1, robo: 1, tear: 1, wob: 0, whisper: 0.6, vox: 0.8, smp: 0.6, pad: 0.4, riser: 0, hit: 1, rev: 0 } },
  { bars: 16, name: 'DROP E',   values: { kick: 1, snare: 1, ghost: 1, hat: 1, perc: 1, brk: 1, sub: 1, body: 1, growl: 1, robo: 1, tear: 1, wob: 0.4, whisper: 0.7, vox: 1, smp: 0.7, pad: 0.4, riser: 0, hit: 0.6, rev: 0 } },
  { bars: 16, name: 'OUTRO 1',  values: { kick: 1, snare: 0.9, ghost: 0.7, hat: 0.9, perc: 0.8, brk: 0.3, sub: 0.9, body: 0.6, growl: 0.6, robo: 0.3, tear: 0.4, wob: 0, whisper: 0.7, vox: 0.6, smp: 0.6, pad: 0.9, riser: 0, hit: 0, rev: 0 } },
  { bars: 12, name: 'OUTRO 2',  values: { kick: 0.5, snare: 0, ghost: 0, hat: 0.4, perc: 0.4, brk: 0, sub: 0, body: 0, growl: 0, robo: 0, tear: 0, wob: 0, whisper: 1, vox: 0.4, smp: 0.8, pad: 1, riser: 0, hit: 0, rev: 0 } },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}

const AUTOMATION = [
  { path: 'low.growl.cut', points: [[0, 0.5], [16, 0.5], [24, 1.8], [24, 0.9], [40, 1.2], [56, 0.6], [68, 0.6], [76, 1.9], [76, 1], [92, 0.8], [108, 0.8], [116, 0.7], [124, 2], [124, 1], [140, 1.5], [156, 0.7], [184, 0.4]] },
  { path: 'low.robo.cut', points: [[0, 0.6], [40, 0.6], [56, 1.5], [76, 0.7], [124, 0.7], [140, 1.6], [156, 0.8], [184, 0.6]] },
  { path: 'mid.pad.cut', points: [[0, 0.4], [16, 0.9], [24, 0.6], [56, 1.2], [68, 0.6], [92, 1.4], [108, 0.7], [124, 0.6], [156, 1], [184, 0.35]] },
  { path: 'drums.hat.cut', points: [[0, 0.55], [24, 1], [184, 0.7]] },
  { path: 'voice.whisper.cut', points: [[0, 0.6], [16, 1.2], [24, 0.7], [56, 1.4], [68, 0.8], [124, 0.9], [184, 0.5]] },
]

const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts.at(-1)[1])])
  return arrange(...segs)
}

// ---------- helpers ----------

// optional control: applied only when this build of Strudel knows it, otherwise skipped
const ifx = (p, name, v) => (typeof p[name] === 'function' ? p[name](v) : p)

// one pattern per TIMELINE section name, default (or silence) elsewhere
const sect = (map, dflt) =>
  arrange(...TIMELINE.map((sec) => [sec.bars, map[sec.name] === undefined ? (dflt ?? silence) : map[sec.name]]))

// 7 bars + 1 bar turnaround, twice
const p16 = (a, fa, b, fb) => arrange([7, a], [1, fa], [7, b], [1, fb])

// 16-step lane: x=1  h=0.7  o=0.5  g=0.26  .=rest
const lane = (str, snd) => {
  const t = str.split('')
  return s(mini(t.map((c) => (c === '.' ? '~' : snd)).join(' ')))
    .velocity(mini(t.map((c) => ({ x: 1, h: 0.7, o: 0.5, g: 0.26 }[c] ?? 0)).join(' ')))
}
const stp = (str) => mini(str.split('').map((c) => (c === '.' ? '~' : 'x')).join(' '))

// first / last bar of the named sections gets a single hit
const secStart = (names) =>
  sect(Object.fromEntries(names.map((nm) => [nm, arrange([1, mini('x')], [TIMELINE.find((t) => t.name === nm).bars - 1, silence])])))
const secEnd = (names) =>
  sect(Object.fromEntries(names.map((nm) => [nm, arrange([TIMELINE.find((t) => t.name === nm).bars - 1, silence], [1, mini('x')])])))

// ---------- drum lanes ----------
const KA = lane('x..x......x.....', 'bd')
const KB = lane('x......x..x..x..', 'bd')
const KC = lane('x.....x.....x...', 'bd')
const KD = lane('x..x...x..x.....', 'bd')
const KF = lane('x..x..x...x.x...', 'bd')
const HA = lane('x.........x.....', 'bd')
const HB = lane('x..........x....', 'bd')
const HC = lane('x.....x...x.....', 'bd')

const SA = lane('....x.......x...', 'sd')
const SB = lane('....x.......x..o', 'sd')
const SC = lane('....x....o..x...', 'sd')
const SFa = lane('....x.......x.xx', 'sd')
const SFb = lane('....x..o....xoxx', 'sd')
const SH = lane('........x.......', 'sd')
const SHF = lane('........x.....o.', 'sd')

const GE1 = s(mini('sd(3,16)')).velocity(0.5)
const GE2 = s(mini('sd(5,16,2)')).velocity(0.5)
const GE3 = s(mini('sd(7,16,<0 3>)')).velocity(0.5)

const HS = lane('x.o.x.o.x.o.x.o.', 'hh')
const HP1 = s(mini('hh(<7 9 5 11>,16)')).velocity(mini('1 0.45 0.7'))
const HP2 = lane('xgogxgogxgogxgog', 'hh')
const HP3 = s(mini('hh*12')).velocity(mini('1 0.4 0.6'))
const HP4 = s(mini('hh*<8 16 16 32>')).velocity(mini('0.4 0.8'))
const OH1 = s(mini('oh(<2 3>,8,<1 3>)'))

const PR1 = s(mini('rim(3,8,<0 2>)')).velocity(0.55)
const PR2 = s(mini('rim(5,16,<0 3 5>)')).velocity(mini('1 0.6'))
const PT = stack(
  s(mini('lt(3,8)')).velocity(0.9),
  s(mini('mt(<2 3>,8,3)')).velocity(0.8),
  s(mini('ht(<3 5>,16,<2 6>)')).velocity(0.7),
).speed(mini('1 1.2 0.85 1.5').mul(drums.perc.tune))
const TF = s(mini('~ ~ ~ ~ ~ ~ ~ ~ lt lt mt mt ht ht ht ht')).velocity(0.8)
const TF2 = s(mini('~ ~ ~ ~ lt ~ lt ~ mt ~ mt ~ ht ht ht ht')).velocity(0.8)

const bk = (pat) => pat.n(irand(32))

// ---------- drum arrangement ----------
const kickP = sect({
  'INTRO 2': arrange([4, silence], [4, cat(KA, KC)]),
  'GLITCH 1': arrange([7, cat(KA, KB)], [1, silence]),
  'DROP A': p16(cat(KA, KB, KA, KC), KF, cat(KB, KA, KD, KA), KF),
  'DROP B': p16(cat(KD, KA, KB, KC), KF, cat(KA, KC, KD, KB), KF),
  'BREAK': arrange([8, silence], [4, cat(HA, HB)]),
  'BUILD 1': arrange([7, cat(KA, KB)], [1, silence]),
  'DROP C': p16(cat(KB, KD, KA, KC), KF, cat(KD, KB, KC, KA), KF),
  'DUB': arrange([16, cat(HA, HB, HA, HC)]),
  'GLITCH 2': arrange([4, silence], [3, cat(KA, KD)], [1, silence]),
  'BUILD 2': arrange([7, cat(KA, KB, KA, KD)], [1, silence]),
  'DROP D': p16(cat(KD, KB, KC, KA), KF, cat(KB, KC, KD, KA), KF),
  'DROP E': p16(cat(KA, KD, KB, KC), KF, cat(KD, KC, KB, KA), KF),
  'OUTRO 1': arrange([16, cat(KA, KB, KA, KC)]),
  'OUTRO 2': arrange([4, KA], [8, silence]),
})

const snareP = sect({
  'INTRO 2': arrange([4, silence], [3, SA], [1, SFa]),
  'GLITCH 1': arrange([7, SA], [1, silence]),
  'DROP A': p16(cat(SA, SA, SA, SB), SFa, cat(SA, SC, SA, SB), SFb),
  'DROP B': p16(cat(SA, SC, SA, SB), SFb, cat(SA, SA, SC, SB), SFa),
  'BREAK': arrange([8, silence], [4, SH]),
  'BUILD 1': arrange([7, SA], [1, silence]),
  'DROP C': p16(cat(SA, SB, SA, SC), SFa, cat(SA, SC, SA, SB), SFb),
  'DUB': arrange([16, cat(SH, SH, SH, SHF)]),
  'GLITCH 2': arrange([4, silence], [3, SA], [1, silence]),
  'BUILD 2': arrange([7, SA], [1, silence]),
  'DROP D': p16(cat(SA, SB, SC, SB), SFb, cat(SA, SC, SA, SB), SFa),
  'DROP E': p16(cat(SA, SC, SB, SC), SFa, cat(SA, SB, SA, SC), SFb),
  'OUTRO 1': arrange([16, cat(SA, SA, SA, SB)]),
})

const ghostP = sect({
  'INTRO 2': arrange([4, silence], [4, GE1]),
  'GLITCH 1': arrange([7, cat(GE1, GE2)], [1, silence]),
  'DROP A': arrange([16, cat(GE2, GE3, GE1, GE3)]),
  'DROP B': arrange([16, cat(GE3, GE2, GE3, GE1)]),
  'BUILD 1': arrange([7, cat(GE1, GE2)], [1, silence]),
  'DROP C': arrange([16, cat(GE3, GE3, GE2, GE1)]),
  'DUB': arrange([8, silence], [8, GE1]),
  'GLITCH 2': arrange([8, cat(GE2, GE3)]),
  'BUILD 2': arrange([7, cat(GE2, GE3)], [1, silence]),
  'DROP D': arrange([16, cat(GE3, GE2, GE3, GE3)]),
  'DROP E': arrange([16, cat(GE3, GE1, GE3, GE2)]),
  'OUTRO 1': arrange([16, cat(GE1, GE2)]),
})

const hatP = sect({
  'INTRO 1': arrange([4, silence], [4, HS]),
  'INTRO 2': arrange([4, HS], [4, HP1]),
  'GLITCH 1': arrange([6, HP1], [1, HP4], [1, silence]),
  'DROP A': p16(cat(HP2, HP1), HP4, cat(HP1, HP2), HP4),
  'DROP B': p16(HP1, HP4, cat(HP2, HP1), HP4),
  'BREAK': arrange([12, cat(HS, HS, HS, HP1)]),
  'BUILD 1': arrange([6, HP1], [1, HP4], [1, silence]),
  'DROP C': p16(cat(HP1, HP2), HP4, HP1, HP4),
  'DUB': arrange([16, cat(HP3, HP3, HP3, HP1)]),
  'GLITCH 2': arrange([8, cat(HP1, HS)]),
  'BUILD 2': arrange([6, HP1], [1, HP4], [1, silence]),
  'DROP D': p16(cat(HP1, HP2), HP4, cat(HP2, HP1), HP4),
  'DROP E': p16(HP1, HP4, cat(HP2, HP1), HP4),
  'OUTRO 1': arrange([16, cat(HP2, HS)]),
  'OUTRO 2': arrange([12, HS]),
})

const ohP = sect({
  'DROP A': arrange([16, OH1]),
  'DROP B': arrange([16, OH1]),
  'DROP C': arrange([16, OH1]),
  'DROP D': arrange([16, OH1]),
  'DROP E': arrange([16, OH1]),
  'OUTRO 1': arrange([16, OH1]),
})

const percP = sect({
  'INTRO 1': PR1,
  'INTRO 2': PR1,
  'GLITCH 1': arrange([7, PR2], [1, TF]),
  'DROP A': p16(PR1, TF, PR1, TF2),
  'DROP B': p16(stack(PR2, PT), TF, stack(PR2, PT), TF2),
  'BREAK': arrange([10, PT], [2, TF2]),
  'BUILD 1': arrange([7, stack(PR2, PT)], [1, TF]),
  'DROP C': p16(stack(PR2, PT), TF, PR2, TF2),
  'DUB': arrange([16, cat(PR1, PR1, PT, PR1)]),
  'GLITCH 2': arrange([8, stack(PR2, PT)]),
  'BUILD 2': arrange([7, stack(PR2, PT)], [1, TF]),
  'DROP D': p16(stack(PR2, PT), TF2, stack(PR2, PT), TF),
  'DROP E': p16(stack(PR2, PT), TF, stack(PR2, PT), TF2),
  'OUTRO 1': arrange([16, PR1]),
  'OUTRO 2': arrange([12, PR1]),
})

const brkP = sect({
  'GLITCH 1': arrange([4, silence], [4, bk(s(mini('amencutup(3,8)')))]),
  'DROP B': arrange([8, silence], [8, bk(s(mini('amencutup(5,16)'))).ply(mini('<1 1 2 1>'))]),
  'BUILD 1': arrange([8, bk(s(mini('amencutup(<5 7>,16)')))]),
  'DROP C': arrange([16, bk(s(mini('amencutup(<7 9 7 11>,16)'))).ply(mini('<1 2 1 1>'))]),
  'GLITCH 2': arrange([8, bk(s(mini('amencutup(<9 11>,16)'))).ply(mini('<2 1 4 1>'))]),
  'BUILD 2': arrange([8, bk(s(mini('amencutup(<7 9>,16)')))]),
  'DROP D': arrange([16, bk(s(mini('amencutup(<9 7 11 9>,16)'))).ply(mini('<1 1 2 1>'))]),
  'DROP E': arrange([16, bk(s(mini('amencutup(<11 9 13 11>,16)'))).ply(mini('<1 2 1 4>'))]),
  'OUTRO 1': arrange([8, bk(s(mini('amencutup(5,16)')))], [8, silence]),
})

// ---------- bass lines: semitones above the root (E), 16 steps per bar ----------
const G1 = mini('0 _ _ 0 _ 0 ~ 3 _ _ 0 _ ~ ~ 1 0')
const G2 = mini('0 _ ~ ~ 0 0 _ ~ 5 _ _ ~ 3 _ 1 _')
const G3 = mini('0 ~ 0 _ _ ~ 7 _ ~ 0 _ ~ 0 3 _ ~')
const G4 = mini('0 _ _ _ ~ 0 0 ~ 8 _ _ ~ 5 _ 3 1')
const R1 = mini('0 0 12 0 ~ 0 12 0 3 0 ~ 12 0 5 3 0')
const R2 = mini('0 ~ 0 12 0 ~ 1 0 ~ 12 0 0 7 ~ 5 3')
const R3 = mini('0 12 ~ 0 0 12 ~ 0 3 ~ 3 12 0 ~ 5 ~')
const D1 = mini('0 _ _ _ _ _ _ _ ~ ~ ~ ~ 3 _ _ _')
const D2 = mini('0 _ _ _ _ _ _ _ 8 _ _ _ 5 _ 3 _')

const GA = cat(G1, G2, G1, G3)
const GB = cat(G3, G4, G1, G4)
const GC = cat(G2, G4, G3, G1)
const RA = cat(R1, R2, R1, R3)
const RB = cat(R3, R2, R1, R2)
const DA = cat(D1, D2)
// 13 steps against 16: the riff drifts across the bar line every cycle
const BPm = "{0 0 ~ 3 0 ~ 0 5 ~ 0 8 ~ 0}%16"

const bassMap = {
  'INTRO 2': arrange([4, silence], [4, DA]),
  'GLITCH 1': arrange([4, DA], [3, GA], [1, silence]),
  'DROP A': arrange([8, GA], [8, GB]),
  'DROP B': arrange([4, RA], [4, GA], [4, RB], [4, GB]),
  'BREAK': arrange([12, DA]),
  'BUILD 1': arrange([4, DA], [3, RA], [1, silence]),
  'DROP C': arrange([4, GC], [4, RA], [4, GB], [4, RB]),
  'DUB': arrange([16, cat(D1, D2, D1, D2)]),
  'GLITCH 2': arrange([4, G1], [4, BPm]),
  'BUILD 2': arrange([4, DA], [3, GB], [1, silence]),
  'DROP D': arrange([4, RB], [4, GC], [4, BPm], [4, RA]),
  'DROP E': arrange([4, GA], [4, BPm], [4, RB], [4, cat(G4, R3, G2, R1)]),
  'OUTRO 1': arrange([8, GA], [8, DA]),
  'OUTRO 2': arrange([4, DA], [8, silence]),
}
const bassSong = sect(bassMap)

// per-layer bar masks: who plays in which bar (call and response between the voices)
const layer = (masks) =>
  sect(Object.fromEntries(Object.entries(masks).map(([k, m]) => [k, bassMap[k].mask(mini(m))])))

const growlSong = layer({
  'GLITCH 1': '<0 0 0 0 1 1 1 1>',
  'DROP A': '1',
  'DROP B': '<0 0 1 1>',
  'BREAK': '<0 0 0 0 0 0 0 0 1 1 1 1>',
  'BUILD 1': '<0 0 0 0 1 1 1 1>',
  'DROP C': '<1 1 0 0>',
  'GLITCH 2': '<1 1 1 1 0 0 0 0>',
  'BUILD 2': '<0 0 0 0 1 1 1 1>',
  'DROP D': '1',
  'DROP E': '1',
  'OUTRO 1': '<1 1 1 1 1 1 1 1 0 0 0 0 0 0 0 0>',
})
const roboSong = layer({
  'GLITCH 1': '<1 1 1 1 0 0 0 0>',
  'DROP A': '<0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1>',
  'DROP B': '<1 1 0 0>',
  'BREAK': '<0 0 0 0 0 0 0 0 1 1 1 1>',
  'BUILD 1': '<1 1 1 1 0 0 0 0>',
  'DROP C': '<0 0 1 1>',
  'GLITCH 2': '<1 1 0 0>',
  'BUILD 2': '<1 1 1 1 0 0 0 0>',
  'DROP D': '<0 0 0 0 1 1 1 1>',
  'DROP E': '1',
  'OUTRO 1': '<0 0 0 0 1 1 1 1 0 0 0 0 0 0 0 0>',
})
const tearSong = layer({
  'INTRO 2': '<0 0 0 0 1 1 1 1>',
  'GLITCH 1': '<0 0 1 1>',
  'DROP A': '<0 0 0 1>',
  'DROP B': '<0 0 0 1>',
  'BREAK': '1',
  'BUILD 1': '<0 1>',
  'DROP C': '<0 0 0 1>',
  'GLITCH 2': '1',
  'BUILD 2': '<0 1>',
  'DROP D': '1',
  'DROP E': '<1 1 1 0>',
  'OUTRO 1': '<0 0 1 1>',
})

// vowel sequences for the growl: slow in sparse parts, one vowel per 16th when it gets busy
const V4 = mini('a o e i')
const V8 = mini('<[a o e i u ae oe y] [y oe ae u i e o a]>')
const V16 = mini('<[a o e i u ae oe y a e o u i y oe ae] [o u a e y i ae oe o a u e ue i y a]>')
const growlVow = sect(
  { 'GLITCH 1': V4, 'BREAK': V4, 'DROP C': V16, 'GLITCH 2': V16, 'BUILD 2': V16, 'DROP D': V16, 'DROP E': V16 },
  V8,
)

// dub wobble: triplet retrigger, active only in the half-time bridge and two teasers
const wobSteps = sect({
  'DUB': mini('x*12'),
  'GLITCH 2': arrange([4, silence], [4, mini('x*6')]),
  'DROP E': arrange([12, silence], [4, mini('x*12')]),
})

// ---------- voices ----------
const WH = (steps) => s('white').struct(mini(steps))
const whispP = sect({
  'INTRO 1': WH('x(3,8)'),
  'INTRO 2': WH('x(<3 5>,16)'),
  'GLITCH 1': WH('x(<5 7>,16,<0 2>)'),
  'DROP A': WH('x(<3 3 5 3>,16,<0 3>)'),
  'DROP B': WH('x(<5 3 7 3>,16,<1 4>)'),
  'BREAK': WH('x(<9 11 7 13>,16)'),
  'BUILD 1': WH('x*<2 4 4 8 8 16 16 32>'),
  'DROP C': WH('x(<5 7 3 9>,16,<0 2 5>)'),
  'DUB': WH('x(<3 5>,12,<0 4>)'),
  'GLITCH 2': WH('x(<11 13 9 7>,16)'),
  'BUILD 2': WH('x*<3 3 6 6 12 12 24 48>'),
  'DROP D': WH('x(<7 9 5 11>,16,<0 3>)'),
  'DROP E': WH('x(<9 7 11 13>,16,<2 5>)'),
  'OUTRO 1': WH('x(<3 5>,16)'),
  'OUTRO 2': WH('x(3,8)'),
})
const whVow = mini('<[a o e i u ae oe y] [y u ue i e o a ae]>')

const VA = stp('x.xx.x..x..xx.x.')
const VB = stp('.x.x.xx...x.x..x')
const VC = stp('x..x..x..x..x.x.')
const voxSeq = sect({
  'INTRO 2': arrange([4, silence], [4, VA]),
  'GLITCH 1': arrange([4, silence], [4, VB]),
  'DROP A': arrange([8, silence], [8, cat(VA, silence)]),
  'DROP B': arrange([16, cat(VB, silence, VC, silence)]),
  'BREAK': arrange([12, cat(VA, VB, VC, VB)]),
  'BUILD 1': arrange([8, cat(VA, VC)]),
  'DROP C': arrange([16, cat(silence, VA, silence, VC)]),
  'DUB': arrange([8, silence], [8, cat(VB, silence)]),
  'GLITCH 2': arrange([8, cat(VC, VA)]),
  'BUILD 2': arrange([8, cat(VB, VC, VA, VC)]),
  'DROP D': arrange([16, cat(VA, VC, VB, silence)]),
  'DROP E': arrange([16, cat(VC, VB, VA, VB)]),
  'OUTRO 1': arrange([8, cat(VA, VB)], [8, silence]),
  'OUTRO 2': arrange([4, VA], [8, silence]),
})

const smpA = s(mini('robot(3,8,<0 2>)'))
const smpB = s(mini('mouth(5,16,<0 3>)'))
const smpC = s(mini('robot(<5 7>,16)'))
const smpP = sect({
  'INTRO 1': smpA,
  'INTRO 2': stack(smpA, smpB),
  'GLITCH 1': stack(smpA, smpB),
  'DROP A': arrange([8, silence], [8, smpB]),
  'DROP B': arrange([16, cat(smpC, silence)]),
  'BREAK': stack(smpA, smpC),
  'BUILD 1': stack(smpB, smpC),
  'DROP C': arrange([16, cat(silence, smpB)]),
  'DUB': smpA,
  'GLITCH 2': stack(smpB, smpC),
  'BUILD 2': stack(smpA, smpB, smpC),
  'DROP D': arrange([8, smpB], [8, silence]),
  'DROP E': arrange([16, cat(smpC, smpB)]),
  'OUTRO 1': arrange([8, smpA], [8, silence]),
  'OUTRO 2': smpA,
})

// ---------- fx ----------
const hitP = secStart(['DROP A', 'DROP B', 'BREAK', 'DROP C', 'DUB', 'DROP D', 'DROP E'])
const revP = secEnd(['GLITCH 1', 'BREAK', 'BUILD 1', 'GLITCH 2', 'BUILD 2'])
const riserOf = (steps) =>
  s('white').struct(mini(steps))
    .hpf(saw.range(0.05, 1).slow(8).mul(fx.riser.cut))
    .velocity(saw.range(0.25, 1).slow(8))
const riserP = sect({
  'BUILD 1': riserOf('x*<2 2 4 4 8 8 16 32>'),
  'BUILD 2': riserOf('x*<3 3 6 6 12 12 24 48>'),
})

// ================= DRUMS =================
$: kickP.s('bd').bank('RolandTR909').clip(drums.kick.len).hpf(34).lpf(drums.kick.cut)
  .gain(drums.kick.vol.mul(tlCurve('kick'))).orbit(1)

$: kickP.s('rim').bank('RolandTR909').hpf(2800).speed(1.5).clip(0.5)
  .gain(drums.kick.vol.mul(drums.kick.click).mul(tlCurve('kick'))).orbit(1)

$: snareP.s('sd').bank('RolandTR909').hpf(drums.snare.body).clip(drums.snare.len)
  .room(drums.snare.room).size(1.4)
  .gain(drums.snare.vol.mul(tlCurve('snare'))).orbit(1)

$: snareP.s('sd').bank('LinnDrum').speed(0.92).hpf(drums.snare.body).clip(drums.snare.len)
  .crush(drums.snare.bits)
  .gain(drums.snare.vol.mul(drums.snare.layer).mul(tlCurve('snare'))).orbit(1)

$: snareP.s('cp').bank('RolandTR909').hpf(900).clip(1.4)
  .gain(drums.snare.vol.mul(drums.snare.layer).mul(0.6).mul(tlCurve('snare'))).orbit(1)

$: ghostP.s('sd').bank('RolandTR909').speed(mini('1.22 1.4 1.1')).hpf(drums.ghost.hp).clip(1.2)
  .pan(rand.range(0.35, 0.65))
  .gain(drums.ghost.vol.mul(tlCurve('ghost'))).orbit(1)

$: hatP.s('hh').bank('RolandTR909').hpf(6500)
  .lpf(drums.hat.cut.mul(autoCurve('drums.hat.cut')))
  .pan(rand.range(0.4, 0.6))
  .gain(drums.hat.vol.mul(tlCurve('hat'))).orbit(1)

$: ohP.s('oh').bank('RolandTR909').hpf(5000).clip(2)
  .gain(drums.hat.vol.mul(drums.hat.open).mul(tlCurve('hat'))).orbit(1)

$: percP.bank('RolandTR909').hpf(300).lpf(drums.perc.cut)
  .gain(drums.perc.vol.mul(tlCurve('perc'))).orbit(1)

$: brkP.speed(drums.brk.rate).hpf(drums.brk.hp).clip(1).pan(rand.range(0.3, 0.7))
  .gain(drums.brk.vol.mul(tlCurve('brk'))).orbit(1)

// ================= LOW =================
// sub: clean sine, a touch of shape for small speakers
$: note(bassSong.add(28)).s('sine').attack(0.004).sustain(1).release(0.04).clip(0.96)
  .lpf(low.sub.cut).shape(low.sub.drive)
  .gain(low.sub.vol.mul(tlCurve('sub'))).orbit(2)

// body: low-passed saw one octave up, keeps the mid-bass fat without mud
$: note(bassSong.add(40)).s('sawtooth').attack(0.005).decay(0.2).sustain(0.7).release(0.04).clip(0.95)
  .hpf(60).lpf(low.body.cut)
  .gain(low.body.vol.mul(tlCurve('body'))).orbit(2)

// formant growl: saw through vowel filters (one vowel per note), pitch scoop up into every note
$: note(growlSong.add(40)).s('supersaw').unison(2).detune(0.22).spread(0.4)
  .vowel(growlVow)
  .penv(low.growl.scoop.mul(-1)).pdecay(0.07).psustain(0)
  .attack(0.003).decay(0.2).sustain(0.6).release(0.05).clip(0.93)
  .hpf(low.growl.hp)
  .lpf(low.growl.cut.mul(autoCurve('low.growl.cut')).mul(perlin.range(0.75, 1.25).fast(3)))
  .lpq(low.growl.res).lpenv(low.growl.env).lpa(low.growl.atk).lpd(0.14).lps(0.3)
  .shape(gritAmt.mul(0.12))
  .gain(low.growl.vol.mul(tlCurve('growl')).mul(growlOn)).orbit(2)

// robo: square carrier, FM index jumping every 8th, bit-crushed and sample-rate-reduced
$: note(roboSong.add(40)).s('square')
  .fm(mini('2 7 3 11 5 2 9 4').mul(low.robo.fm))
  .fmh(mini('2 1 3 1.5 2 5 1 3'))
  .fmdecay(0.07).fmsustain(0.3)
  .crush(low.robo.bits).coarse(low.robo.coarse)
  .attack(0.003).decay(0.1).sustain(0.55).release(0.04).clip(0.8)
  .hpf(120).lpf(low.robo.cut.mul(autoCurve('low.robo.cut')))
  .shape(gritAmt.mul(0.1))
  .gain(low.robo.vol.mul(tlCurve('robo')).mul(roboOn)).orbit(2)

// tear: sine FM with inharmonic modulator ratios (1.41, 2.76), optional second operator on top
$: ifx(ifx(
    note(tearSong.add(40)).s('sine')
      .fm(mini('3 9 5 14 2 7 11 4').mul(low.tear.fm))
      .fmh(mini('1 1.41 2 2.76 1 3 1.5 4').mul(low.tear.ratio))
      .fmdecay(0.11).fmsustain(0.2),
    'fmi2', low.tear.deep),
  'fmh2', mini('2 3 1.5 5'))
  .attack(0.003).decay(0.2).sustain(0.55).release(0.05).clip(0.9)
  .hpf(110).lpf(low.tear.cut)
  .gain(low.tear.vol.mul(tlCurve('tear')).mul(tearOn)).orbit(2)

// dub wobble: half-time triplets, every retrigger has its own vowel and filter sweep
$: note(bassSong.add(40)).struct(wobSteps)
  .s('supersaw').unison(2).detune(0.25)
  .vowel(mini('a o u o e i a o u e i o'))
  .penv(-3).pdecay(0.04).psustain(0)
  .attack(0.003).decay(0.09).sustain(0.5).release(0.03).clip(0.9)
  .hpf(110).lpf(low.wob.cut).lpq(low.wob.res).lpenv(low.wob.env).lpa(0.012).lpd(0.07).lps(0.1)
  .shape(gritAmt.mul(0.12))
  .gain(low.wob.vol.mul(tlCurve('wob'))).orbit(2)

// ================= VOICES =================
// whisper: noise through vowel filters, rhythm from euclid sets
$: whispP.vowel(whVow).hpf(200).lpf(voice.whisper.cut.mul(autoCurve('voice.whisper.cut')))
  .decay(0.08).sustain(0).release(0.04).clip(0.8)
  .pan(rand.range(0.2, 0.8)).room(0.25).size(2)
  .gain(voice.whisper.vol.mul(tlCurve('whisper')).mul(voiceOn)).orbit(3)

// robot vocoder: monotone saw on E / B (and D, G now and then), vowel changes every 8th
$: note(mini('<52 52 59 52 50 52 59 55>')).struct(voxSeq).s('sawtooth')
  .vowel(mini('a e o u i ae oe y'))
  .crush(voice.vox.bits).coarse(2)
  .attack(0.003).decay(0.09).sustain(0.3).release(0.05).clip(0.8)
  .hpf(250).lpf(voice.vox.cut)
  .delay(0.35).delaytime(3 / 16 * 240 / 172).delayfeedback(0.5)
  .room(0.3).size(2.5)
  .gain(voice.vox.vol.mul(tlCurve('vox')).mul(voiceOn)).orbit(3)

// speech samples, chopped, crushed, pitched up / down / backwards
$: smpP.n(irand(8)).speed(mini('1 0.5 1.5 2 -1 0.75'))
  .crush(voice.smp.bits).hpf(300).pan(rand)
  .room(0.3).size(2.5)
  .gain(voice.smp.vol.mul(tlCurve('smp')).mul(voiceOn)).orbit(3)

// ================= PAD =================
// choir drone: open fifths and a Dmaj-ish lift, vowels morph slowly
$: note(mini('<[0,7,12] [1,8,12] [0,7,12] [-2,5,10]>/4').add(40))
  .s('supersaw').unison(3).detune(0.28).spread(0.9)
  .vowel(mini('<a o u e>/2'))
  .attack(1.6).sustain(1).release(1.8).clip(1)
  .lpf(mid.pad.cut.mul(autoCurve('mid.pad.cut')))
  .phaser(0.25).phaserdepth(0.35)
  .room(0.5).size(4)
  .gain(mid.pad.vol.mul(tlCurve('pad'))).orbit(3)

// ================= FX =================
// riser: noise gated at accelerating rate (triplet-based in BUILD 2)
$: riserP.lpf(15000).clip(0.5).pan(rand)
  .gain(fx.riser.vol.mul(tlCurve('riser'))).orbit(4)

// impacts: crash + sub boom on drop / break entries
$: s('cr').struct(hitP).bank('RolandTR909').clip(1).room(0.3).size(3)
  .gain(fx.hit.vol.mul(0.7).mul(tlCurve('hit'))).orbit(4)

$: note(28).s('sine').struct(hitP).attack(0.005).sustain(1).release(1.4).clip(1).lpf(160)
  .gain(fx.hit.vol.mul(tlCurve('hit'))).orbit(2)

// reverse crash into the last bar of builds and breaks
$: s('cr').struct(revP).bank('RolandTR909').speed(-1.8).clip(1).room(0.2)
  .gain(fx.rev.vol.mul(tlCurve('rev'))).orbit(4)
