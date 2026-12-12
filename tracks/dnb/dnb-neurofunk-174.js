// DNB-NEUROFUNK-174 - dark neurofunk in the Current Value tradition
// 174 BPM, F phrygian, 192 bars (about 4:25)
// drums: real drum-machine banks (TR909 / TR808 / LinnDrum) + chopped break ghosts
// bass: fully synthesised - sub + detuned reese + FM grind + formant talk layer
// arrangement: INTRO > BUILD > DROP 1 > BREAK > BUILD > DROP 2 > HALF-TIME BRIDGE > BUILD > DROP 3 > OUTRO

setcps(174 / 60 / 4)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.85, 0, 1.5, 0.01),
      click: slider(0.45, 0, 1.5, 0.01),
      len: slider(1.6, 0.4, 6, 0.1),
      cut: slider(5200, 800, 16000, 100),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.7, 0, 1.5, 0.01),
      layer: slider(0.55, 0, 1.5, 0.01),
      body: slider(200, 60, 600, 5),
      len: slider(2.2, 0.5, 8, 0.1),
      room: slider(0.1, 0, 0.6, 0.01),
    },
    ghost: {
      name: 'Ghost snares',
      vol: slider(0.5, 0, 1.5, 0.01),
      hp: slider(1000, 200, 4000, 50),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(12000, 2000, 16000, 100),
      open: slider(0.7, 0, 1.5, 0.01),
    },
    perc: {
      name: 'Perc / toms',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(9000, 1000, 16000, 100),
    },
    brk: {
      name: 'Break chops',
      vol: slider(0.3, 0, 1, 0.01),
      rate: slider(1.28, 0.6, 2, 0.01),
      hp: slider(1600, 300, 6000, 50),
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
    neuro: {
      name: 'Neuro reese',
      vol: slider(0.42, 0, 1, 0.01),
      cut: slider(650, 150, 4000, 10),
      res: slider(7, 0, 20, 0.5),
      env: slider(2.4, 0, 5, 0.1),
      atk: slider(0.015, 0.001, 0.2, 0.001),
      dec: slider(0.16, 0.03, 0.6, 0.01),
      det: slider(0.3, 0.05, 1.2, 0.01),
      hp: slider(105, 40, 300, 5),
    },
    grind: {
      name: 'FM grind',
      vol: slider(0.3, 0, 1, 0.01),
      fm: slider(3.2, 0, 14, 0.1),
      ratio: slider(1, 0.5, 2, 0.01),
      cut: slider(2600, 400, 8000, 50),
    },
    talk: {
      name: 'Formant talk',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(3400, 800, 9000, 50),
    },
  },
  mid: {
    name: 'Mid / space',
    stab: {
      name: 'Dark stab',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(2200, 400, 8000, 50),
      delay: slider(0.35, 0, 0.9, 0.01),
    },
    pad: {
      name: 'Drone pad',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(900, 200, 4000, 10),
    },
    air: {
      name: 'Noise bed',
      vol: slider(0.25, 0, 1, 0.01),
      cut: slider(1400, 300, 6000, 50),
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
  },
}
const { drums, low, mid, fx } = instruments

// @switches bassmode=all,reese,fm gritlvl=clean,club,filth
const bassmode = slider(0, 0, 2, 1)
const gritlvl = slider(1, 0, 2, 1)

// @scenes {"club":{"bassmode":0,"gritlvl":1},"reese only":{"bassmode":1},"fm only":{"bassmode":2},"filth":{"gritlvl":2},"clean":{"gritlvl":0}}

const reeseOn = bassmode.fmap((v) => (Math.round(v) === 2 ? 0 : 1))
const fmOn = bassmode.fmap((v) => (Math.round(v) === 1 ? 0 : 1))
const gritAmt = gritlvl.fmap((v) => [0.45, 1, 1.7][Math.round(v)])

const TIMELINE = [
  { bars: 8,  name: 'INTRO 1', values: { kick: 0, snare: 0, ghost: 0, hat: 0.5, perc: 0.6, brk: 0, sub: 0, neuro: 0, grind: 0, talk: 0, stab: 0, pad: 0.9, air: 1, riser: 0, hit: 0 } },
  { bars: 8,  name: 'INTRO 2', values: { kick: 0.8, snare: 0.6, ghost: 0.5, hat: 0.7, perc: 0.7, brk: 0, sub: 0.6, neuro: 0, grind: 0, talk: 0, stab: 0.5, pad: 1, air: 0.8, riser: 0, hit: 0 } },
  { bars: 8,  name: 'BUILD 1', values: { kick: 0.9, snare: 0.8, ghost: 0.6, hat: 0.8, perc: 0.8, brk: 0, sub: 0.8, neuro: 0.5, grind: 0, talk: 0.4, stab: 0.8, pad: 0.9, air: 0.6, riser: 1, hit: 0 } },
  { bars: 16, name: 'DROP 1A', values: { kick: 1, snare: 1, ghost: 0.8, hat: 0.9, perc: 0.8, brk: 0, sub: 1, neuro: 1, grind: 0.5, talk: 0, stab: 0.6, pad: 0.6, air: 0.3, riser: 0, hit: 1 } },
  { bars: 16, name: 'DROP 1B', values: { kick: 1, snare: 1, ghost: 0.9, hat: 0.9, perc: 0.9, brk: 0.4, sub: 1, neuro: 1, grind: 0.8, talk: 0.6, stab: 0.8, pad: 0.5, air: 0.2, riser: 0, hit: 0.6 } },
  { bars: 16, name: 'BREAK',   values: { kick: 0.6, snare: 0.5, ghost: 0.3, hat: 0.5, perc: 0.6, brk: 0, sub: 0.7, neuro: 0.6, grind: 0.5, talk: 0.5, stab: 0.9, pad: 1, air: 1, riser: 0, hit: 1 } },
  { bars: 8,  name: 'BUILD 2', values: { kick: 0.9, snare: 0.8, ghost: 0.7, hat: 0.9, perc: 0.9, brk: 0.3, sub: 0.8, neuro: 0.6, grind: 0.3, talk: 0.5, stab: 0.9, pad: 0.8, air: 0.5, riser: 1, hit: 0 } },
  { bars: 16, name: 'DROP 2A', values: { kick: 1, snare: 1, ghost: 0.9, hat: 1, perc: 0.9, brk: 0.5, sub: 1, neuro: 1, grind: 0.7, talk: 0.5, stab: 0.7, pad: 0.5, air: 0.2, riser: 0, hit: 1 } },
  { bars: 16, name: 'DROP 2B', values: { kick: 1, snare: 1, ghost: 1, hat: 1, perc: 1, brk: 0.8, sub: 1, neuro: 1, grind: 1, talk: 0.8, stab: 1, pad: 0.4, air: 0.1, riser: 0, hit: 0.6 } },
  { bars: 16, name: 'BRIDGE',  values: { kick: 0.9, snare: 0.9, ghost: 0.4, hat: 0.6, perc: 0.7, brk: 0, sub: 1, neuro: 0.9, grind: 0.7, talk: 0.4, stab: 0.6, pad: 0.8, air: 0.6, riser: 0, hit: 1 } },
  { bars: 8,  name: 'BUILD 3', values: { kick: 1, snare: 0.9, ghost: 0.8, hat: 1, perc: 1, brk: 0.5, sub: 0.9, neuro: 0.7, grind: 0.5, talk: 0.7, stab: 1, pad: 0.9, air: 0.6, riser: 1, hit: 0 } },
  { bars: 16, name: 'DROP 3A', values: { kick: 1, snare: 1, ghost: 1, hat: 1, perc: 1, brk: 0.8, sub: 1, neuro: 1, grind: 1, talk: 0.9, stab: 0.9, pad: 0.6, air: 0.2, riser: 0, hit: 1 } },
  { bars: 16, name: 'DROP 3B', values: { kick: 1, snare: 1, ghost: 1, hat: 1, perc: 1, brk: 1, sub: 1, neuro: 1, grind: 1, talk: 1, stab: 1, pad: 0.5, air: 0.1, riser: 0, hit: 0.6 } },
  { bars: 16, name: 'OUTRO 1', values: { kick: 1, snare: 0.9, ghost: 0.7, hat: 0.9, perc: 0.8, brk: 0.3, sub: 0.9, neuro: 0.6, grind: 0.3, talk: 0, stab: 0.4, pad: 0.9, air: 0.5, riser: 0, hit: 0 } },
  { bars: 8,  name: 'OUTRO 2', values: { kick: 0.5, snare: 0, ghost: 0, hat: 0.5, perc: 0.4, brk: 0, sub: 0, neuro: 0, grind: 0, talk: 0, stab: 0, pad: 1, air: 1, riser: 0, hit: 0 } },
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
  { path: 'low.neuro.cut', points: [[0, 0.45], [16, 0.45], [24, 1.9], [24, 0.9], [40, 0.9], [56, 1.5], [56, 0.5], [72, 0.5], [80, 1.9], [80, 1], [96, 1.1], [112, 1.6], [112, 0.55], [128, 0.55], [136, 2], [136, 1.1], [152, 1.4], [168, 2], [168, 0.8], [184, 0.4], [192, 0.4]] },
  { path: 'mid.pad.cut', points: [[0, 0.45], [8, 0.8], [16, 1.1], [24, 0.7], [56, 1], [72, 0.5], [80, 0.8], [112, 1.4], [128, 0.6], [136, 0.8], [168, 1.2], [184, 0.5], [192, 0.35]] },
  { path: 'mid.stab.cut', points: [[0, 0.6], [24, 0.6], [40, 1], [56, 1.6], [72, 0.7], [96, 1.2], [112, 1.8], [128, 0.7], [152, 1.5], [168, 1.9], [184, 0.8], [192, 0.8]] },
  { path: 'drums.hat.cut', points: [[0, 0.55], [16, 0.8], [24, 1], [56, 1], [72, 0.8], [80, 1], [128, 0.8], [136, 1.1], [192, 0.7]] },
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

// section-aware pattern: one pattern per TIMELINE section name, silence elsewhere
const sect = (map) =>
  arrange(...TIMELINE.map((sec) => [sec.bars, map[sec.name] === undefined ? silence : map[sec.name]]))

// 7 bars + 1 bar turnaround, twice
const p16 = (a, fa, b, fb) => arrange([7, a], [1, fa], [7, b], [1, fb])

// 16-step lane: x=1  h=0.7  o=0.5  g=0.26  .=rest
const lane = (str, snd) => {
  const t = str.split('')
  return s(mini(t.map((c) => (c === '.' ? '~' : snd)).join(' ')))
    .velocity(mini(t.map((c) => ({ x: 1, h: 0.7, o: 0.5, g: 0.26 }[c] ?? 0)).join(' ')))
}
const stp = (str) => mini(str.split('').map((c) => (c === '.' ? '~' : 'x')).join(' '))

// degrees of F phrygian (0=F1 1=Gb 2=Ab 3=Bb 4=C 5=Db 6=Eb 7=F2)
const deg = (p) => n(p).scale('F1:phrygian')

// first bar of the named sections gets a single hit
const secStart = (names) =>
  sect(
    Object.fromEntries(
      names.map((nm) => [nm, arrange([1, mini('x')], [TIMELINE.find((t) => t.name === nm).bars - 1, silence])]),
    ),
  )

// ---------- drum lanes ----------
// kick
const K1 = lane('x.........x.....', 'bd')
const K2 = lane('x.....x...x.....', 'bd')
const K3 = lane('x......x..x.....', 'bd')
const K4 = lane('x........x....x.', 'bd')
const K5 = lane('x.....x...x...x.', 'bd')
const K6 = lane('x..x......x.x...', 'bd')
const HK1 = lane('x.....x.........', 'bd')
const HK2 = lane('x.........x.....', 'bd')
const HK3 = lane('x.......x.x.....', 'bd')
// snare
const S1 = lane('....x.......x...', 'sd')
const S2 = lane('....x.......x..o', 'sd')
const S3 = lane('....x.......x.o.', 'sd')
const SF1 = lane('....x.......x.xx', 'sd')
const SF2 = lane('....x...o.o.x.xx', 'sd')
const SH = lane('........x.......', 'sd')
const SHF = lane('........x.....x.', 'sd')
// ghost snares
const G1 = lane('......g.g....g.o', 'sd')
const G2 = lane('..g.......g..g.o', 'sd')
const G3 = lane('.g...g...g.g..go', 'sd')
// hats
const H1 = lane('xgogxgogxgogxgog', 'hh')
const H2 = lane('xgoxxgogxgoxxgog', 'hh')
const H3 = lane('x.o.x.o.x.o.x.o.', 'hh')
const H4 = lane('xoxoxoxoxoxoxoxo', 'hh')
const H5 = lane('x.ogx.ogx.og.xog', 'hh')
const OH1 = lane('..x.......x.....', 'oh')
const OH2 = lane('..x...x...x...x.', 'oh')
// ride
const RD = lane('x.h.x.h.x.h.x.h.', 'rd')
// rim / toms
const PR1 = s(mini('rim(3,8,<0 2>)')).velocity(0.55)
const PR2 = s(mini('rim(5,16,<0 3 5>)')).velocity(mini('1 0.6'))
const TF = s(mini('~ ~ ~ ~ ~ ~ ~ ~ lt lt mt mt ht ht ht ht')).velocity(0.8)
const TF2 = s(mini('~ ~ ~ ~ lt ~ lt ~ mt ~ mt ~ ht ht ht ht')).velocity(0.8)

// ---------- drum arrangement ----------
const kickMain = cat(K1, K2, K1, K3)
const kickAlt = cat(K2, K1, K3, K4)
const kickP = sect({
  'INTRO 2': arrange([7, cat(K1, K2)], [1, K5]),
  'BUILD 1': arrange([7, cat(K1, K2)], [1, silence]),
  'DROP 1A': p16(kickMain, K5, kickAlt, K5),
  'DROP 1B': p16(kickAlt, K5, kickMain, K6),
  'BREAK': arrange([12, silence], [4, cat(HK1, HK2)]),
  'BUILD 2': arrange([7, cat(K1, K2)], [1, silence]),
  'DROP 2A': p16(kickMain, K5, kickAlt, K5),
  'DROP 2B': p16(kickAlt, K6, kickMain, K5),
  'BRIDGE': arrange([16, cat(HK1, HK2, HK1, HK3)]),
  'BUILD 3': arrange([7, cat(K1, K2, K1, K3)], [1, silence]),
  'DROP 3A': p16(kickAlt, K5, kickMain, K6),
  'DROP 3B': p16(kickMain, K6, kickAlt, K5),
  'OUTRO 1': arrange([16, kickMain]),
  'OUTRO 2': arrange([4, K1], [4, silence]),
})

const snareMain = cat(S1, S1, S1, S2)
const snareAlt = cat(S1, S3, S1, S2)
const snareP = sect({
  'INTRO 2': arrange([4, silence], [3, S1], [1, SF1]),
  'BUILD 1': arrange([7, S1], [1, silence]),
  'DROP 1A': p16(snareMain, SF1, snareAlt, SF2),
  'DROP 1B': p16(snareAlt, SF1, snareMain, SF2),
  'BREAK': arrange([12, silence], [4, SH]),
  'BUILD 2': arrange([7, S1], [1, silence]),
  'DROP 2A': p16(snareMain, SF1, snareAlt, SF2),
  'DROP 2B': p16(snareAlt, SF2, snareMain, SF1),
  'BRIDGE': arrange([16, cat(SH, SH, SH, SHF)]),
  'BUILD 3': arrange([7, S1], [1, silence]),
  'DROP 3A': p16(snareAlt, SF1, snareMain, SF2),
  'DROP 3B': p16(snareMain, SF2, snareAlt, SF1),
  'OUTRO 1': arrange([16, snareMain]),
})

const ghostMain = cat(G1, G2, G3, G1)
const ghostP = sect({
  'INTRO 2': arrange([4, silence], [4, G1]),
  'BUILD 1': arrange([7, cat(G1, G2)], [1, silence]),
  'DROP 1A': arrange([16, ghostMain]),
  'DROP 1B': arrange([16, cat(G2, G3, G1, G3)]),
  'BUILD 2': arrange([7, cat(G1, G2)], [1, silence]),
  'DROP 2A': arrange([16, cat(G3, G1, G2, G1)]),
  'DROP 2B': arrange([16, cat(G2, G3, G3, G1)]),
  'BRIDGE': arrange([8, silence], [8, cat(G1, silence)]),
  'BUILD 3': arrange([7, cat(G1, G2, G3)], [1, silence]),
  'DROP 3A': arrange([16, cat(G3, G2, G1, G3)]),
  'DROP 3B': arrange([16, cat(G1, G3, G2, G3)]),
  'OUTRO 1': arrange([16, cat(G1, G2)]),
})

const hatP = sect({
  'INTRO 1': arrange([4, silence], [4, H3]),
  'INTRO 2': arrange([4, H3], [4, H1]),
  'BUILD 1': arrange([6, H1], [1, H4], [1, silence]),
  'DROP 1A': p16(cat(H1, H2), H4, cat(H1, H5), H4),
  'DROP 1B': p16(cat(H2, H1), H4, cat(H2, H5), H4),
  'BREAK': arrange([16, cat(H3, H3, H3, H1)]),
  'BUILD 2': arrange([6, H1], [1, H4], [1, silence]),
  'DROP 2A': p16(cat(H1, H5), H4, cat(H2, H1), H4),
  'DROP 2B': p16(cat(H5, H2), H4, cat(H5, H1), H4),
  'BRIDGE': arrange([16, cat(H3, H3, H3, H1)]),
  'BUILD 3': arrange([6, H2], [1, H4], [1, silence]),
  'DROP 3A': p16(cat(H2, H5), H4, cat(H1, H5), H4),
  'DROP 3B': p16(cat(H5, H2), H4, cat(H2, H5), H4),
  'OUTRO 1': arrange([16, cat(H1, H3)]),
  'OUTRO 2': arrange([8, H3]),
})

const ohP = sect({
  'DROP 1A': arrange([16, cat(OH1, OH1, OH1, OH2)]),
  'DROP 1B': arrange([16, cat(OH1, OH2)]),
  'DROP 2A': arrange([16, cat(OH1, OH2)]),
  'DROP 2B': arrange([16, cat(OH2, OH1, OH2, OH2)]),
  'DROP 3A': arrange([16, cat(OH2, OH1)]),
  'DROP 3B': arrange([16, cat(OH2, OH2, OH1, OH2)]),
  'OUTRO 1': arrange([16, OH1]),
})

const percP = sect({
  'INTRO 1': PR1,
  'INTRO 2': PR1,
  'BUILD 1': arrange([7, PR2], [1, TF]),
  'DROP 1A': p16(PR1, TF, PR1, TF2),
  'DROP 1B': p16(stack(PR2, RD), TF, stack(PR2, RD), TF2),
  'BREAK': arrange([14, PR1], [2, TF2]),
  'BUILD 2': arrange([7, PR2], [1, TF]),
  'DROP 2A': p16(PR1, TF2, PR2, TF),
  'DROP 2B': p16(stack(PR2, RD), TF, stack(PR2, RD), TF2),
  'BRIDGE': arrange([16, cat(PR1, PR1, PR1, TF2)]),
  'BUILD 3': arrange([7, stack(PR2, RD)], [1, TF]),
  'DROP 3A': p16(stack(PR2, RD), TF, stack(PR2, RD), TF2),
  'DROP 3B': p16(stack(PR2, RD), TF2, stack(PR2, RD), TF),
  'OUTRO 1': arrange([16, PR1]),
  'OUTRO 2': arrange([8, PR1]),
})

const bk = (pat) => pat.n(irand(32))
const brkP = sect({
  'DROP 1B': arrange([8, silence], [8, bk(s(mini('amencutup(5,16)')))]),
  'BUILD 2': arrange([4, silence], [4, bk(s(mini('amencutup(3,8)')))]),
  'DROP 2A': arrange([8, bk(s(mini('amencutup(5,16,3)')))], [8, bk(s(mini('amencutup(7,16)')))]),
  'DROP 2B': arrange([16, bk(s(mini('amencutup(<7 9 7 11>,16)')))]),
  'BUILD 3': arrange([8, bk(s(mini('amencutup(<5 7>,16)')))]),
  'DROP 3A': arrange([16, bk(s(mini('amencutup(<9 7 11 9>,16)')))]),
  'DROP 3B': arrange([16, bk(s(mini('amencutup(<11 9 13 11>,16)')))]),
  'OUTRO 1': arrange([8, bk(s(mini('amencutup(5,16)')))], [8, silence]),
})

// ---------- bass lines (degree patterns, 16 steps per bar) ----------
const RA1 = mini('0 _ _ 0 _ _ 0 _ ~ ~ 0 _ ~ 1 0 _')
const RA2 = mini('0 _ _ _ ~ ~ 0 ~ 0 _ 2 _ ~ ~ 4 _')
const RA3 = mini('0 _ ~ 0 ~ ~ 0 _ _ ~ ~ 0 _ 1 _ ~')
const RA4 = mini('0 _ _ _ _ _ ~ ~ 6 _ ~ ~ 4 _ 0 _')
const RB1 = mini('0 0 ~ 0 0 ~ 1 0 ~ 0 0 ~ 2 1 0 ~')
const RB2 = mini('0 ~ 0 0 _ ~ 0 ~ 4 _ ~ 0 1 _ 0 ~')
const RB3 = mini('0 0 0 ~ 2 _ ~ 0 0 ~ 4 _ _ ~ 1 0')
const RB4 = mini('0 _ ~ ~ 1 _ ~ 0 ~ ~ 0 0 6 _ 4 _')
const RH1 = mini('0 _ _ _ _ _ _ _ ~ ~ ~ ~ 1 _ 0 _')
const RH2 = mini('0 _ _ _ _ _ ~ ~ 4 _ _ _ 2 _ 1 _')

const BH = cat(RH1, RH2)
const BA1 = cat(RA1, RA2, RA1, RA3)
const BA2 = cat(RA3, RA4, RA1, RA4)
const BB1 = cat(RB1, RB2, RB3, RB4)
const BB2 = cat(RB3, RB2, RB1, RB4)
const BB3 = cat(RB4, RB1, RB2, RA4)
// 13 steps against 16: the riff drifts across the bar line every cycle
const BP = "{0 0 ~ 1 0 ~ 0 2 ~ 0 4 ~ 0}%16"

const bassSong = sect({
  'INTRO 2': arrange([4, silence], [4, BH]),
  'BUILD 1': arrange([4, BH], [3, BA1], [1, silence]),
  'DROP 1A': arrange([8, BA1], [8, BA2]),
  'DROP 1B': arrange([8, BB1], [8, BB3]),
  'BREAK': arrange([16, BH]),
  'BUILD 2': arrange([4, BH], [3, cat(RA1, RA2, RA3)], [1, silence]),
  'DROP 2A': arrange([8, cat(RB1, RA2, RB3, RA4)], [8, BB2]),
  'DROP 2B': arrange([8, BB3], [4, BA1], [4, BB2]),
  'BRIDGE': arrange([8, BH], [8, cat(RH2, RH1)]),
  'BUILD 3': arrange([4, BH], [3, BB1], [1, silence]),
  'DROP 3A': arrange([8, BB2], [8, BP]),
  'DROP 3B': arrange([8, BB1], [4, BP], [4, BB3]),
  'OUTRO 1': arrange([8, BA1], [8, BH]),
  'OUTRO 2': arrange([4, BH], [4, silence]),
})

// ---------- stab rhythm ----------
const SA = stp('..x.....x.....x.')
const SB = stp('.x..x..x.x..x...')
const SC = stp('..x...x...x...x.')
const stabSeq = sect({
  'INTRO 2': arrange([4, silence], [4, SA]),
  'BUILD 1': arrange([7, SA], [1, silence]),
  'DROP 1A': arrange([8, silence], [8, SA]),
  'DROP 1B': arrange([8, SA], [8, SB]),
  'BREAK': arrange([8, SA], [8, SC]),
  'BUILD 2': arrange([7, SC], [1, silence]),
  'DROP 2A': arrange([8, SA], [8, SB]),
  'DROP 2B': arrange([8, SB], [8, SC]),
  'BRIDGE': arrange([8, silence], [8, SA]),
  'BUILD 3': arrange([7, SB], [1, silence]),
  'DROP 3A': arrange([16, cat(SB, SC)]),
  'DROP 3B': arrange([16, cat(SC, SB, SB, SA)]),
  'OUTRO 1': arrange([8, SA], [8, silence]),
})

// ---------- fx ----------
const hitP = secStart(['DROP 1A', 'BREAK', 'DROP 2A', 'BRIDGE', 'DROP 3A'])
const riserSteps = sect({
  'BUILD 1': mini('x*<2 2 4 4 8 8 16 32>'),
  'BUILD 2': mini('x*<2 4 4 8 8 16 16 32>'),
  'BUILD 3': mini('x*<4 4 8 8 16 16 32 32>'),
})

// ================= DRUMS =================
// kick: 909 body + rim click
$: kickP.s('bd').bank('RolandTR909').clip(drums.kick.len).hpf(34).lpf(drums.kick.cut)
  .gain(drums.kick.vol.mul(tlCurve('kick'))).orbit(1)

$: kickP.s(mini('rim')).bank('RolandTR909').hpf(2800).speed(1.5).clip(0.5)
  .gain(drums.kick.vol.mul(drums.kick.click).mul(tlCurve('kick'))).orbit(1)

// snare: 909 + LinnDrum + clap
$: snareP.s('sd').bank('RolandTR909').hpf(drums.snare.body).clip(drums.snare.len)
  .room(drums.snare.room).size(1.4)
  .gain(drums.snare.vol.mul(tlCurve('snare'))).orbit(1)

$: snareP.s('sd').bank('LinnDrum').speed(0.94).hpf(drums.snare.body).clip(drums.snare.len)
  .gain(drums.snare.vol.mul(drums.snare.layer).mul(tlCurve('snare'))).orbit(1)

$: snareP.s('cp').bank('RolandTR909').hpf(900).clip(1.4)
  .gain(drums.snare.vol.mul(drums.snare.layer).mul(0.6).mul(tlCurve('snare'))).orbit(1)

// ghost snares
$: ghostP.s('sd').bank('RolandTR909').speed(1.22).hpf(drums.ghost.hp).clip(1.2)
  .pan(rand.range(0.35, 0.65))
  .gain(drums.ghost.vol.mul(tlCurve('ghost'))).orbit(1)

// hats
$: hatP.s('hh').bank('RolandTR909').hpf(6500)
  .lpf(drums.hat.cut.mul(autoCurve('drums.hat.cut')))
  .pan(rand.range(0.4, 0.6))
  .gain(drums.hat.vol.mul(tlCurve('hat'))).orbit(1)

$: ohP.s('oh').bank('RolandTR909').hpf(5000).clip(2)
  .gain(drums.hat.vol.mul(drums.hat.open).mul(tlCurve('hat'))).orbit(1)

// perc / toms / ride
$: percP.bank('RolandTR909').hpf(300).lpf(drums.perc.cut)
  .gain(drums.perc.vol.mul(tlCurve('perc'))).orbit(1)

// break ghost chops (amen slices), filtered thin so they only add shimmer
$: brkP.speed(drums.brk.rate).hpf(drums.brk.hp).clip(1).pan(rand.range(0.3, 0.7))
  .gain(drums.brk.vol.mul(tlCurve('brk'))).orbit(1)

// ================= LOW =================
// sub: clean sine with a touch of shape for small speakers
$: deg(bassSong).s('sine').attack(0.004).sustain(1).release(0.04).clip(0.96)
  .lpf(low.sub.cut).shape(low.sub.drive)
  .gain(low.sub.vol.mul(tlCurve('sub'))).orbit(2)

// neuro reese: detuned saws, resonant filter, per-note filter envelope, drifting cutoff
$: deg(bassSong).s('supersaw').unison(3).detune(low.neuro.det).spread(0.55)
  .attack(0.003).decay(0.22).sustain(0.55).release(0.05).clip(0.95)
  .hpf(low.neuro.hp)
  .lpf(low.neuro.cut.mul(autoCurve('low.neuro.cut')).mul(perlin.range(0.7, 1.3).fast(3)))
  .lpq(low.neuro.res).lpenv(low.neuro.env).lpa(low.neuro.atk).lpd(low.neuro.dec).lps(0.2)
  .shape(gritAmt.mul(0.14))
  .gain(low.neuro.vol.mul(tlCurve('neuro')).mul(reeseOn)).orbit(2)

// FM grind: sine carrier an octave up, inharmonic modulator ratios (1.5, 3) for metal edge
$: deg(bassSong.add(7)).s('sine').fm(low.grind.fm)
  .fmh("1 1 1.5 2 1 1 3 1".mul(low.grind.ratio))
  .fmdecay(0.14).fmsustain(0.3)
  .attack(0.003).decay(0.2).sustain(0.6).release(0.05).clip(0.92)
  .hpf(110).lpf(low.grind.cut)
  .shape(gritAmt.mul(0.1))
  .gain(low.grind.vol.mul(tlCurve('grind')).mul(fmOn)).orbit(2)

// formant talk: saw two octaves up through vowel filters, stepping every 8th
$: deg(bassSong.add(14)).s('sawtooth').vowel("a o e [i u] a e o u")
  .mask("<1 1 1 0 1 1 0 1>")
  .attack(0.003).decay(0.12).sustain(0.4).release(0.04).clip(0.8)
  .hpf(250).lpf(low.talk.cut).lpq(4).lpenv(2).lpd(0.1).lps(0.1)
  .pan(sine.range(0.35, 0.65).slow(4))
  .gain(low.talk.vol.mul(tlCurve('talk')).mul(reeseOn)).orbit(2)

// ================= MID =================
// dark stab: root-fifth-b7 / bII chords, dotted-eighth echo
$: n("<[0,4,6] [1,5,7]>/2".add(14)).scale('F1:phrygian').struct(stabSeq)
  .s('supersaw').unison(2).detune(0.2).spread(0.6)
  .attack(0.002).decay(0.15).sustain(0.2).release(0.1)
  .hpf(260).lpf(mid.stab.cut.mul(autoCurve('mid.stab.cut')))
  .lpq(6).lpenv(2.5).lpd(0.14).lps(0)
  .delay(mid.stab.delay).delaytime(3 / 16 * 240 / 174).delayfeedback(0.52)
  .room(0.25).size(2.5)
  .gain(mid.stab.vol.mul(tlCurve('stab'))).orbit(3)

// drone pad: open fifths, slow breathing, no tense intervals
$: n("<[0,4,6] [1,5,7] [0,4,6] [-1,3,5]>/4".add(7)).scale('F1:phrygian')
  .s('supersaw').unison(3).detune(0.28).spread(0.9)
  .attack(1.6).sustain(1).release(1.8).clip(1)
  .lpf(mid.pad.cut.mul(autoCurve('mid.pad.cut')))
  .phaser(0.25).phaserdepth(0.35)
  .room(0.5).size(4)
  .gain(mid.pad.vol.mul(tlCurve('pad'))).orbit(3)

// noise bed breathing once per bar
$: s('pink').clip(1).attack(0.5).sustain(1).release(0.8)
  .hpf(250).bpf(mid.air.cut).bpq(1.2)
  .pan(sine.range(0.25, 0.75).slow(8))
  .room(0.6).size(3)
  .gain(mid.air.vol.mul(tlCurve('air'))).orbit(3)

// ================= FX =================
// riser: noise gated at accelerating rate (2 > 4 > 8 > 16 > 32 per bar), highpass opening
$: s('white').struct(riserSteps)
  .hpf(saw.range(0.05, 1).slow(8).mul(fx.riser.cut)).lpf(15000)
  .clip(0.5).pan(rand)
  .gain(fx.riser.vol.mul(tlCurve('riser')).mul(saw.range(0.25, 1).slow(8))).orbit(4)

// impacts: crash + sub boom on drop / break entries
$: s('cr').struct(hitP).bank('RolandTR909').clip(1).room(0.3).size(3)
  .gain(fx.hit.vol.mul(0.7).mul(tlCurve('hit'))).orbit(4)

$: deg("0").s('sine').struct(hitP).attack(0.005).sustain(1).release(1.4).clip(1).lpf(160)
  .gain(fx.hit.vol.mul(tlCurve('hit'))).orbit(2)
