// ==========================================================================
// IRONJAW - dark club dubstep, 140 BPM half-time, G minor (phrygian bite)
// 152 bars = about 4:20.  Strudex format: instruments + TIMELINE + AUTOMATION.
//
// Drums : sample banks (TR-909 / TR-808 / TR-707), layered kick and snare.
// Bass  : fully synthesized. Wobble = one filter envelope PER NOTE, the length
//         of every envelope is read from the event duration (withHap), so any
//         subdivision in a riff ("g2*3", "g2*6", "g2@3") gives a tempo-synced
//         wobble of that exact rate. Sub / wobble / growl (vowel + FM + fold) /
//         reese layers, sidechain from the kick (kick triggers duck on orbit 2).
// Dark  : from the bass and the drums. No diminished pads, no bells, the only
//         "melody" is a slow sparse G - Ab - G - F pedal lead in the breakdown.
//
// Orbits: 1 drums, 2 sub + pad + noise bed (ducked), 3 wobble/growl, 4 fx/sky, 5 screech
// ==========================================================================

setcps(140 / 60 / 4)
const BAR = (60 / 140) * 4 // seconds per bar

// ---------------------------- global knobs --------------------------------
const verb = slider(0.35, 0, 1, 0.01)
const duck = slider(0.7, 0, 1, 0.01)
const grit = slider(1, 0, 2, 0.01)

// ----------------------------- instruments --------------------------------
const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.8, 0, 1.5, 0.01),
      body: slider(0.5, 0, 1.5, 0.01),
      cut: slider(6000, 400, 14000, 100),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.6, 0, 1.5, 0.01),
      clap: slider(0.4, 0, 1.5, 0.01),
      crunch: slider(0.25, 0, 3, 0.05),
      tail: slider(0.4, 0, 1, 0.01),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.33, 0, 1.2, 0.01),
      cut: slider(12000, 2000, 16000, 100),
      open: slider(0.7, 0, 1.5, 0.01),
    },
    perc: {
      name: 'Perc and toms',
      vol: slider(0.45, 0, 1.2, 0.01),
      cut: slider(7000, 800, 16000, 100),
    },
    cym: {
      name: 'Cymbals',
      vol: slider(0.4, 0, 1.2, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.6, 0, 1.2, 0.01),
      cut: slider(120, 50, 300, 1),
      drive: slider(0.1, 0, 1, 0.01),
    },
    wob: {
      name: 'Wobble',
      vol: slider(0.35, 0, 1.2, 0.01),
      cut: slider(150, 60, 600, 1),
      depth: slider(4.2, 0, 7, 0.1),
      res: slider(9, 0, 24, 0.1),
      drive: slider(1.8, 0, 12, 0.1),
      fm: slider(1.2, 0, 8, 0.1),
    },
    growl: {
      name: 'Growl',
      vol: slider(0.3, 0, 1.2, 0.01),
      cut: slider(400, 100, 1500, 10),
      depth: slider(3.2, 0, 6, 0.1),
      res: slider(7, 0, 20, 0.1),
      drive: slider(2, 0, 12, 0.1),
      fm: slider(3, 0, 10, 0.1),
    },
    reese: {
      name: 'Reese',
      vol: slider(0.3, 0, 1.2, 0.01),
      cut: slider(220, 80, 900, 5),
      depth: slider(3, 0, 6, 0.1),
      width: slider(0.3, 0, 0.8, 0.01),
      drive: slider(1.2, 0, 10, 0.1),
    },
  },
  lead: {
    name: 'Lead',
    screech: {
      name: 'Screech',
      vol: slider(0.15, 0, 1, 0.01),
      cut: slider(3500, 800, 9000, 50),
      fm: slider(2.5, 0, 12, 0.1),
    },
    sky: {
      name: 'Sky',
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(1800, 300, 7000, 50),
      width: slider(0.25, 0, 0.8, 0.01),
    },
  },
  atmos: {
    name: 'Atmos',
    pad: {
      name: 'Pad',
      vol: slider(0.25, 0, 1, 0.01),
      cut: slider(650, 150, 3000, 10),
    },
    noise: {
      name: 'Noise bed',
      vol: slider(0.15, 0, 1, 0.01),
      cut: slider(2500, 200, 9000, 50),
    },
    riser: {
      name: 'Risers',
      vol: slider(0.3, 0, 1, 0.01),
    },
    boom: {
      name: 'Impacts',
      vol: slider(0.5, 0, 1.2, 0.01),
    },
  },
}
const { drums, low, lead, atmos } = instruments

// ------------------------------ timeline ----------------------------------
// bars: INTRO 0-8, GROOVE 8-16, BUILD1 16-24, DROP1 24-40, BREAK 40-56,
// BUILD2 56-64, DROP2 64-80, DROP2B 80-96, BRIDGE 96-104, BUILD3 104-112,
// DROP3 112-128, OUTRO1 128-136, OUTRO2 136-144, OUTRO3 144-152
const TIMELINE = [
  { bars: 8,  name: 'INTRO',  values: { kick: 0, snare: 0, hat: 0.35, perc: 0.5, cym: 0, sub: 0, wob: 0, growl: 0, reese: 0, screech: 0, sky: 0.6, pad: 1, noise: 1, riser: 0, boom: 0 } },
  { bars: 8,  name: 'GROOVE', values: { kick: 1, snare: 1, hat: 0.8, perc: 0.8, cym: 1, sub: 0.7, wob: 0.45, growl: 0, reese: 0, screech: 0, sky: 0.4, pad: 1, noise: 0.6, riser: 0, boom: 0 } },
  { bars: 8,  name: 'BUILD1', values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 0, wob: 0.8, growl: 0, reese: 0, screech: 0, sky: 0.6, pad: 0.8, noise: 0.4, riser: 1, boom: 0 } },
  { bars: 16, name: 'DROP1',  values: { kick: 1, snare: 1, hat: 1, perc: 0.8, cym: 1, sub: 1, wob: 1, growl: 0.35, reese: 0, screech: 0, sky: 0, pad: 0.5, noise: 0, riser: 0, boom: 1 } },
  { bars: 16, name: 'BREAK',  values: { kick: 0, snare: 0, hat: 0.35, perc: 0.6, cym: 0.6, sub: 0.7, wob: 0, growl: 0, reese: 0, screech: 0, sky: 1, pad: 1, noise: 1, riser: 0.6, boom: 0.6 } },
  { bars: 8,  name: 'BUILD2', values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 0, wob: 1, growl: 0.6, reese: 0, screech: 0, sky: 0.7, pad: 0.8, noise: 0.5, riser: 1, boom: 0 } },
  { bars: 16, name: 'DROP2',  values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 1, wob: 1, growl: 1, reese: 0.4, screech: 0.5, sky: 0, pad: 0.5, noise: 0, riser: 0, boom: 1 } },
  { bars: 16, name: 'DROP2B', values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 1, wob: 0.9, growl: 1, reese: 1, screech: 1, sky: 0, pad: 0.4, noise: 0, riser: 0, boom: 0.7 } },
  { bars: 8,  name: 'BRIDGE', values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 0.6, wob: 0, growl: 0, reese: 0, screech: 0, sky: 0.5, pad: 0.6, noise: 0.4, riser: 0, boom: 0.4 } },
  { bars: 8,  name: 'BUILD3', values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 0, wob: 1, growl: 1, reese: 0, screech: 0, sky: 0.8, pad: 0.8, noise: 0.5, riser: 1, boom: 0 } },
  { bars: 16, name: 'DROP3',  values: { kick: 1, snare: 1, hat: 1, perc: 1, cym: 1, sub: 1, wob: 1, growl: 1, reese: 1, screech: 1, sky: 0, pad: 0.4, noise: 0, riser: 0, boom: 1 } },
  { bars: 8,  name: 'OUTRO1', values: { kick: 1, snare: 1, hat: 1, perc: 0.8, cym: 0.6, sub: 0.8, wob: 0.7, growl: 0, reese: 0, screech: 0, sky: 0, pad: 0.8, noise: 0.4, riser: 0, boom: 0.5 } },
  { bars: 8,  name: 'OUTRO2', values: { kick: 1, snare: 1, hat: 0.8, perc: 0.6, cym: 0.3, sub: 0.5, wob: 0, growl: 0, reese: 0, screech: 0, sky: 0.6, pad: 1, noise: 0.7, riser: 0, boom: 0 } },
  { bars: 8,  name: 'OUTRO3', values: { kick: 0, snare: 0, hat: 0.3, perc: 0.3, cym: 0, sub: 0, wob: 0, growl: 0, reese: 0, screech: 0, sky: 0.8, pad: 1, noise: 1, riser: 0, boom: 0 } },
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

// parameter automation (multipliers on the slider values)
const AUTOMATION = [
  { path: 'low.wob.cut', points: [[0, 0.8], [24, 0.8], [24, 0.7], [40, 1.4], [40, 1], [56, 1], [56, 0.7], [64, 0.7], [80, 1.5], [80, 1], [104, 1], [104, 0.7], [112, 0.7], [128, 1.6], [128, 1]] },
  { path: 'low.growl.cut', points: [[0, 0.6], [64, 0.6], [80, 1.4], [80, 0.8], [96, 1.6], [96, 1], [112, 0.7], [128, 1.8], [128, 1]] },
  { path: 'atmos.pad.cut', points: [[0, 0.5], [16, 1], [24, 0.5], [56, 0.4], [64, 1.8], [64, 0.6], [96, 0.6], [104, 1.5], [104, 0.6], [128, 0.6], [152, 1.2]] },
  { path: 'lead.sky.cut', points: [[40, 0.5], [56, 1.8], [56, 1], [96, 0.6], [104, 1.5], [104, 1]] },
  { path: 'drums.hat.cut', points: [[0, 0.3], [16, 1]] },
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

// pick a different pattern per timeline section (missing section = silence)
const byTL = (map) => arrange(...TIMELINE.map((s) => [s.bars, reify(map[s.name] || silence)]))

// ------------------------------- drums ------------------------------------
const KA = 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'
const KB = 'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~'
const KC = 'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'
const KD = 'x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~'
const Q4 = 'x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'
const E8 = 'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'
const ONE = 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
const NIL = '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'

const kickDrop = cat(KA, KB, KA, KD, KA, KB, KC, KD)
const kickGrv = cat(KA, KA, KB, KA)
const kickBuild = cat(KA, KA, KB, KA, Q4, Q4, E8, ONE)
const kickBridge = cat(KC, KD, KC, KD, KC, KD, KC, KD)
const kickD3 = cat(KC, KB, KC, KD, KC, KB, KD, KD)
const kickLane = byTL({
  GROOVE: kickGrv, BUILD1: kickBuild, DROP1: kickDrop, BUILD2: kickBuild,
  DROP2: kickDrop, DROP2B: kickD3, BRIDGE: kickBridge, BUILD3: kickBuild,
  DROP3: kickD3, OUTRO1: kickGrv, OUTRO2: kickGrv,
})

const SN = '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'
const SNP = '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~ x'
const snDrop = cat(SN, SN, SN, SN, SN, SN, SN, SNP)
const snBuild = cat(SN, SN, SN, SN, SN, SN, SNP, NIL)
const snGrv = cat(SN, SN, SN, SNP)
const snareLane = byTL({
  GROOVE: snGrv, BUILD1: snBuild, DROP1: snDrop, BUILD2: snBuild,
  DROP2: snDrop, DROP2B: snDrop, BRIDGE: snDrop, BUILD3: snBuild,
  DROP3: snDrop, OUTRO1: snGrv, OUTRO2: snGrv,
})

const H8 = 'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'
const H16 = 'x x x x x x x x x x x x x x x x'
const H16b = 'x x x x x x x ~ x x x x x x ~ x'
const hatDrop = cat(H16, H16, H16, H16b)
const hatLane = byTL({
  INTRO: H8, GROOVE: cat(H8, H8, H8, H16b),
  BUILD1: cat(H8, H8, H8, H8, H16, H16, H16, NIL),
  DROP1: hatDrop, BREAK: H8,
  BUILD2: cat(H8, H8, H8, H16, H16, H16, H16, NIL),
  DROP2: hatDrop, DROP2B: hatDrop, BRIDGE: hatDrop,
  BUILD3: cat(H16, H16, H16, H16, H16, H16, H16, NIL),
  DROP3: hatDrop, OUTRO1: hatDrop, OUTRO2: H8, OUTRO3: H8,
})

const OH = '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~'
const OH2 = '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~'
const ohLane = byTL({
  GROOVE: OH2, DROP1: OH, DROP2: OH, DROP2B: OH, BRIDGE: OH, DROP3: OH, OUTRO1: OH2,
})

// ghost snares and rim ticks
const RIM = '~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~'
const GH = '~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~'
const rimBuild = cat(RIM, RIM, RIM, RIM, RIM, RIM, RIM, NIL)
const rimLane = byTL({
  INTRO: RIM, GROOVE: RIM, BUILD1: rimBuild, DROP1: RIM, BREAK: RIM,
  BUILD2: rimBuild, DROP2: RIM, DROP2B: RIM, BRIDGE: RIM, BUILD3: rimBuild,
  DROP3: RIM, OUTRO1: RIM, OUTRO2: RIM, OUTRO3: RIM,
})
const ghostLane = byTL({
  GROOVE: GH, DROP1: GH, DROP2: GH, DROP2B: GH, BRIDGE: GH, DROP3: GH, OUTRO1: GH,
})

// toms: fills at the end of 8-bar phrases, spaced hits in builds (no rolls)
const TF1 = 'lt ~ [mt lt] ~ [ht mt] ~ ht [lt mt]'
const TB4 = 'lt ~ ~ ~ ~ ~ mt ~'
const TB5 = 'lt ~ lt ~ mt ~ mt ht'
const TB6 = 'lt mt ht lt mt ht ht ht'
const tomDrop = cat(silence, silence, silence, silence, silence, silence, silence, s(TF1))
const tomGrv = cat(silence, silence, silence, s(TB4))
const tomBuild = cat(silence, silence, silence, silence, s(TB4), s(TB5), s(TB6), silence)
const tomLane = byTL({
  GROOVE: tomGrv, BUILD1: tomBuild, DROP1: tomDrop, BUILD2: tomBuild,
  DROP2: tomDrop, DROP2B: tomDrop, BRIDGE: tomDrop, BUILD3: tomBuild,
  DROP3: tomDrop, OUTRO1: tomDrop,
})

// crashes at section starts, ride in the hardest drops
const crashP = cat(s('cr'), silence, silence, silence, silence, silence, silence, silence)
const crashLane = byTL({
  GROOVE: crashP, DROP1: crashP, BREAK: crashP, DROP2: crashP, DROP2B: crashP,
  BRIDGE: crashP, DROP3: crashP, OUTRO1: crashP,
})
const rideLane = byTL({ DROP2B: H8, BRIDGE: H8, DROP3: H8 })

$: s('bd').bank('RolandTR909').struct(kickLane)
  .lpf(drums.kick.cut)
  .gain(drums.kick.vol.mul(tlCurve('kick')))
  .duckorbit(2).duckattack(0.16).duckdepth(duck)
  .orbit(1)

$: s('bd').bank('RolandTR808').struct(kickLane)
  .lpf(220)
  .gain(drums.kick.vol.mul(drums.kick.body).mul(tlCurve('kick')))
  .orbit(1)

$: s('sd').bank('RolandTR909').struct(snareLane)
  .distort(drums.snare.crunch)
  .room(drums.snare.tail).roomsize(3)
  .gain(drums.snare.vol.mul(tlCurve('snare')))
  .orbit(1)

$: s('sd').bank('RolandTR808').struct(snareLane)
  .speed(0.85).lpf(5000)
  .gain(drums.snare.vol.mul(0.6).mul(tlCurve('snare')))
  .orbit(1)

$: s('cp').bank('RolandTR909').struct(snareLane)
  .hpf(700)
  .room(drums.snare.tail).roomsize(3)
  .gain(drums.snare.clap.mul(tlCurve('snare')))
  .orbit(1)

$: s('hh').bank('RolandTR909').struct(hatLane)
  .degradeBy(0.08)
  .velocity('[1 .3 .6 .3]*4')
  .lpf(drums.hat.cut.mul(autoCurve('drums.hat.cut')))
  .hpf(500)
  .gain(drums.hat.vol.mul(tlCurve('hat')))
  .orbit(1)

$: s('oh').bank('RolandTR909').struct(ohLane)
  .lpf(drums.hat.cut)
  .hpf(600)
  .gain(drums.hat.vol.mul(drums.hat.open).mul(tlCurve('hat')))
  .orbit(1)

$: s('rim').bank('RolandTR909').struct(rimLane)
  .lpf(drums.perc.cut)
  .gain(drums.perc.vol.mul(tlCurve('perc')))
  .orbit(1)

$: s('sd').bank('RolandTR707').struct(ghostLane)
  .velocity(0.35).hpf(900).lpf(drums.perc.cut)
  .gain(drums.perc.vol.mul(tlCurve('perc')))
  .orbit(1)

$: tomLane.bank('RolandTR808')
  .lpf(drums.perc.cut)
  .room(0.2).roomsize(2)
  .gain(drums.perc.vol.mul(tlCurve('perc')))
  .orbit(1)

$: crashLane.bank('RolandTR909')
  .gain(drums.cym.vol.mul(tlCurve('cym')))
  .orbit(1)

$: s('rd').bank('RolandTR909').struct(rideLane)
  .velocity('[1 .5 .7 .5]*2')
  .gain(drums.cym.vol.mul(0.6).mul(tlCurve('cym')))
  .orbit(1)

// -------------------------------- bass ------------------------------------
// riff library, one bar each: [mid wobble, sub]. Top-level steps are beats.
// "g2*3" = three wobbles in that beat, "g2@3" = one slow wobble over 3 beats.
const RF = [
  ['g2*2 g2*2 ~ g2*3', 'g1@2 ~ g1'],
  ['g2 g2 ~ [g2*2 ~]', 'g1@2 ~ [g1 ~]'],
  ['g2*2 [g2 bb2] ~ [ab2*2 g2*2]', 'g1 [g1 bb1] ~ [ab1 g1]'],
  ['g2@3 [g2*2 g2*2]', 'g1@3 g1'],
  ['[g2*2 g2*2] [g2*2 g2*2] ~ ~', 'g1@2 ~@2'],
  ['g2*3 g2*3 ~ [g2*6]', 'g1@2 ~ g1'],
  ['g2 [~ g2] ~ [g3*2 g2*2]', 'g1 [~ g1] ~ [g1 g1]'],
  ['[g2*4] [g2*4] [ab2*4] [g2*6]', 'g1 g1 ab1 g1'],
  ['g2@4', 'g1@4'],
  ['f2*2 f2*2 ~ g2*3', 'f1@2 ~ g1'],
  ['g2*4 ~ g2*4 ~', 'g1 ~ g1 ~'],
  ['~ g2*2 g2*2 g2*4', '~ g1@3'],
]
const PH = {
  groove: [0, 1, 0, 1, 0, 1, 2, 3],
  d1: [0, 0, 1, 0, 0, 0, 2, 3, 0, 0, 1, 0, 9, 0, 6, 7],
  d2: [8, 8, 0, 3, 5, 5, 6, 7, 0, 1, 0, 2, 10, 5, 6, 7],
  d2b: [10, 5, 10, 5, 4, 5, 6, 7, 10, 5, 10, 2, 11, 5, 6, 7],
  d3: [0, 5, 0, 3, 10, 5, 6, 7, 8, 0, 5, 2, 10, 5, 11, 7],
  bridge: [4, 4, 0, 4, 4, 0, 4, 7],
  out: [0, 0, 1, 0, 0, 0, 2, 3],
  brk: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
}
// shift every note name in a riff string by k octaves
const up = (str, k) => str.replace(/([a-g][b#]?)(\d)/g, (m, n, o) => n + (parseInt(o, 10) + k))
const riff = (idx, part, oct = 0) => cat(...idx.map((i) => note(up(RF[i][part], oct))))

// wobble speed-up for builds: one wobble per bar, then 2, 4, 8, 16 per bar
const ramp = (n) => cat(silence, silence, note(n), note(n + '*2'), note(n + '*4'), note(n + '*8'), note(n + '*16'), silence)

// every event gets a filter (and FM) envelope that rises then falls over its own length
const wobEnv = (p, shape) =>
  p.withHap((h) => {
    const sec = h.whole ? h.whole.end.sub(h.whole.begin).valueOf() * BAR : 0.2
    const a = Math.max(0.004, sec * shape)
    const d = Math.max(0.004, sec * (1 - shape))
    return h.withValue((v) => ({
      ...v,
      lpattack: a, lpdecay: d, lpsustain: 0, lprelease: 0.02,
      fmattack: a, fmdecay: d, fmsustain: 0,
    }))
  })

const subLane = byTL({
  GROOVE: riff(PH.groove, 1), DROP1: riff(PH.d1, 1), BREAK: riff(PH.brk, 1),
  DROP2: riff(PH.d2, 1), DROP2B: riff(PH.d2b, 1), BRIDGE: riff(PH.bridge, 1),
  DROP3: riff(PH.d3, 1), OUTRO1: riff(PH.out, 1), OUTRO2: riff(PH.out, 1),
})
const wobLane = byTL({
  GROOVE: riff(PH.groove, 0), BUILD1: ramp('g2'), DROP1: riff(PH.d1, 0),
  BUILD2: ramp('g2'), DROP2: riff(PH.d2, 0), DROP2B: riff(PH.d2b, 0),
  BUILD3: ramp('g3'), DROP3: riff(PH.d3, 0), OUTRO1: riff(PH.out, 0),
})
const growlLane = byTL({
  DROP1: riff(PH.d1, 0, 1), BUILD2: ramp('g3'), DROP2: riff(PH.d2, 0, 1),
  DROP2B: riff(PH.d2b, 0, 1), BUILD3: ramp('g3'), DROP3: riff(PH.d3, 0, 1),
})
const reeseLane = byTL({
  DROP2: riff(PH.d2, 1, 1), DROP2B: riff(PH.d2b, 1, 1), DROP3: riff(PH.d3, 1, 1),
})

// sparse high zaps, a two-note g / ab motif at the end of phrases
const ZAP = note('~@8 g4@2 ~@2 ab4@2 g4@2')
const screechPh = cat(silence, silence, silence, silence, silence, silence, silence, ZAP)
const screechLane = byTL({ DROP2: screechPh, DROP2B: screechPh, DROP3: screechPh })

$: subLane.s('sine')
  .lpf(low.sub.cut)
  .shape(low.sub.drive)
  .attack(0.004).decay(0.05).sustain(1).release(0.1)
  .legato(0.95)
  .gain(low.sub.vol.mul(tlCurve('sub')))
  .orbit(2)

$: wobEnv(wobLane, 0.5)
  .s('sawtooth')
  .fm(low.wob.fm).fmh(1)
  .lpf(low.wob.cut.mul(autoCurve('low.wob.cut')))
  .lpenv(low.wob.depth)
  .lpq(low.wob.res)
  .hpf(65)
  .distort(low.wob.drive.mul(grit)).distorttype('fold').distortvol(0.6)
  .attack(0.003).decay(0.05).sustain(1).release(0.02)
  .legato(0.94)
  .gain(low.wob.vol.mul(tlCurve('wob')))
  .orbit(3)

$: wobEnv(growlLane, 0.3)
  .s('sawtooth')
  .fm(low.growl.fm).fmh(2)
  .vowel('a o u e a e o u')
  .lpf(low.growl.cut.mul(autoCurve('low.growl.cut')))
  .lpenv(low.growl.depth)
  .lpq(low.growl.res)
  .hpf(140)
  .distort(low.growl.drive.mul(grit)).distorttype('fold').distortvol(0.6)
  .attack(0.003).decay(0.05).sustain(1).release(0.02)
  .legato(0.9)
  .gain(low.growl.vol.mul(tlCurve('growl')))
  .orbit(3)

$: wobEnv(reeseLane, 0.7)
  .s('supersaw').unison(3).detune(low.reese.width).spread(0.6)
  .lpf(low.reese.cut)
  .lpenv(low.reese.depth)
  .lpq(5)
  .hpf(70)
  .distort(low.reese.drive.mul(grit)).distortvol(0.6)
  .attack(0.01).decay(0.1).sustain(1).release(0.08)
  .legato(0.97)
  .gain(low.reese.vol.mul(tlCurve('reese')))
  .orbit(3)

$: screechLane.s('sawtooth')
  .fm(lead.screech.fm).fmh(2)
  .penv(5).pattack(0.001).pdecay(0.22)
  .lpf(lead.screech.cut).lpq(2)
  .hpf(500)
  .distort(1.2).distortvol(0.5)
  .delay(0.18).delaytime(0.321).delayfeedback(0.28)
  .attack(0.004).decay(0.1).sustain(0.8).release(0.08)
  .gain(lead.screech.vol.mul(tlCurve('screech')))
  .orbit(5)

// -------------------------------- atmos -----------------------------------
// pad: open fifths only (no thirds, no dissonance), G G G F
const padP = note('<[g2,d3,g3,d4] [g2,d3,g3,d4] [g2,d3,g3,d4] [f2,c3,f3,c4]>').slow(4)
const padLane = byTL({
  INTRO: padP, GROOVE: padP, BUILD1: padP, DROP1: padP, BREAK: padP,
  BUILD2: padP, DROP2: padP, DROP2B: padP, BRIDGE: padP, BUILD3: padP,
  DROP3: padP, OUTRO1: padP, OUTRO2: padP, OUTRO3: padP,
})

// sky: slow, sparse pedal lead (root, minor second, root, minor seventh)
const sky16 = note('g4@3 ~@1 ab4@2 g4@2 ~@2 f4@3 g4@3').slow(16)
const sky8 = note('g4@4 ab4@2 g4@2').slow(8)
const skyPed = note('g4@8').slow(8)
const skyLane = byTL({
  INTRO: sky8, GROOVE: sky8, BUILD1: skyPed, BREAK: sky16, BUILD2: skyPed,
  BRIDGE: sky8, BUILD3: skyPed, OUTRO2: sky8, OUTRO3: sky8,
})

const bedLane = byTL({
  INTRO: s('pink').slow(8), GROOVE: s('pink').slow(8), BUILD1: s('pink').slow(8),
  BREAK: s('pink').slow(16), BUILD2: s('pink').slow(8), BRIDGE: s('pink').slow(8),
  BUILD3: s('pink').slow(8), OUTRO1: s('pink').slow(8), OUTRO2: s('pink').slow(8),
  OUTRO3: s('pink').slow(8),
})

// noise risers: one 8-bar filter sweep, ends exactly on the drop (cut = vacuum)
const riseWhite = s('white').slow(8)
const riseLane = byTL({
  BUILD1: riseWhite, BUILD2: riseWhite, BUILD3: riseWhite,
  BREAK: arrange([8, silence], [8, riseWhite]),
})

// sub boom at the start of big sections
const boomOne = note('g1').slow(16)
const boomLane = byTL({
  DROP1: boomOne, BREAK: boomOne, DROP2: boomOne, DROP2B: boomOne,
  BRIDGE: boomOne, DROP3: boomOne, OUTRO1: boomOne,
})

$: padLane.s('supersaw').unison(3).detune(0.12).spread(0.7)
  .lpf(atmos.pad.cut.mul(autoCurve('atmos.pad.cut')))
  .lpq(2)
  .attack(BAR * 1.5).decay(0.5).sustain(1).release(BAR * 1.5)
  .legato(1)
  .room(verb).roomsize(5)
  .gain(atmos.pad.vol.mul(tlCurve('pad')))
  .orbit(2)

$: skyLane.s('supersaw').unison(5).detune(lead.sky.width).spread(0.8)
  .lpf(lead.sky.cut.mul(autoCurve('lead.sky.cut')))
  .lpq(3)
  .attack(BAR * 0.9).decay(0.3).sustain(0.8).release(BAR * 1.5)
  .delay(0.4).delaytime(0.321).delayfeedback(0.5)
  .gain(lead.sky.vol.mul(tlCurve('sky')))
  .orbit(4)

$: bedLane
  .hpf(300).lpf(atmos.noise.cut)
  .attack(BAR * 2).sustain(1).release(BAR * 2)
  .gain(atmos.noise.vol.mul(tlCurve('noise')))
  .orbit(2)

$: riseLane
  .lpf(250).lpenv(5.5)
  .lpattack(BAR * 8).lpdecay(0.05).lpsustain(0).lprelease(0.05)
  .hpf(250).lpq(2)
  .attack(BAR * 6).sustain(1).release(0.04)
  .gain(atmos.riser.vol.mul(tlCurve('riser')))
  .orbit(4)

$: boomLane.s('sine')
  .penv(24).pattack(0.002).pdecay(0.35)
  .attack(0.001).decay(1.4).sustain(0).release(0.1)
  .gain(atmos.boom.vol.mul(tlCurve('boom')))
  .orbit(4)
