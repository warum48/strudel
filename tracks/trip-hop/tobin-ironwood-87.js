// Amon Tobin-style · IRONWOOD · 87 BPM (half-time, 174 feel) · F minor, chromatic thirds
// Foley percussion, chopped breaks, a morphing bass creature, no dominant chords.
// Form (96 bars): DUST 8 · ROOTS 8 · CRAWL 16 · SWARM 8 · GLASS 16 · BEAST 16 · SHATTER 16 · TAIL 8
setcpm(87 / 4)

if (typeof samples === 'function') {
  samples({
    ktick: ['clubkick/1.wav', 'clubkick/3.wav'],
    crack: ['sn/ST0T0S0.wav', 'sn/ST3T0SA.wav'],
    iron: ['industrial/003_04.wav', 'industrial/005_06.wav', 'industrial/012_13.wav', 'industrial/017_18.wav', 'industrial/008_09.wav'],
    plate: ['metal/000_0.wav', 'metal/003_3.wav', 'metal/006_6.wav'],
    tin: ['can/000_1.wav', 'can/009_5.wav', 'can/004_13.wav'],
    glass: ['glasstap/000_0.wav', 'glasstap/001_1.wav', 'bottle/000_1.wav', 'bottle/005_2.wav'],
    wood: ['east/000_nipon_wood_block.wav', 'rm/RIMA.wav'],
    skin: ['tabla/019_lower1_hit.wav', 'tabla/021_lower3_hit.wav', 'tabla/023_lower5_hit.wav'],
    bug: ['insect/000_everglades_conehead.wav', 'insect/001_robust_shieldback.wav'],
    gust: ['wind/000_wind1.wav', 'wind/004_wind4.wav'],
    gravel: ['pebbles/90788__kmoon__pebbles-scrape-drag-foot.wav'],
  }, 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/')
  samples({
    squib: ['sounds/Tower_Of_Power_-_Squib_Cakes%20%5B2019-03-04%20124552%5D.wav'],
    riffin: ['sounds/M.c_Duke_-_I%27m_Riffin_(Smokin%27_Beats_Small_Edit)%20%5B2019-03-04%20124552%5D.wav'],
  }, 'https://cdn.jsdelivr.net/gh/yaxu/clean-breaks@main/')
}

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {},
}
const play = slider(1, 0, 2, 1)     // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 95, 1) // HOLD snapshot bar

const verb = slider(0.4, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', vol: slider(0.46, 0, 1.2, 0.01), cut: slider(2400, 50, 8000, 10) },
    snare: { name: 'Iron Snare', vol: slider(0.31, 0, 1, 0.01), cut: slider(7500, 50, 12000, 50) },
    ghost: { name: 'Ghosts', vol: slider(0.3, 0, 0.8, 0.01) },
    hat: { name: 'Glass Hats', vol: slider(0.95, 0, 2, 0.01) },
  },
  breaks: {
    name: 'Breaks',
    brk: { name: 'Break', vol: slider(0.62, 0, 1.4, 0.01), cut: slider(6500, 50, 12000, 50) },
    shred: { name: 'Shred', vol: slider(0.6, 0, 1.5, 0.01), cut: slider(3200, 50, 9000, 50) },
  },
  foley: {
    name: 'Foley',
    metal: { name: 'Scrap', vol: slider(0.24, 0, 0.8, 0.01) },
    tabla: { name: 'Deep Skin', vol: slider(0.55, 0, 1.2, 0.01) },
    bed: { name: 'Night Bed', vol: slider(0.2, 0, 0.7, 0.01), cut: slider(2600, 50, 9000, 50) },
  },
  low: {
    name: 'Low',
    sub: { name: 'Sub', vol: slider(0.46, 0, 1, 0.01), cut: slider(160, 50, 400, 5) },
    reese: { name: 'Reese', vol: slider(0.34, 0, 0.8, 0.01), cut: slider(420, 50, 2400, 10), drive: slider(1.4, 0, 4, 0.1) },
    beast: { name: 'Beast', vol: slider(0.75, 0, 1.6, 0.01), cut: slider(900, 50, 4000, 10), morph: slider(2.5, 0, 8, 0.1) },
  },
  keys: {
    name: 'Harmony',
    padA: { name: 'Dark Pad', vol: slider(0.21, 0, 0.6, 0.01), cut: slider(1100, 50, 6000, 10) },
    padB: { name: 'Glass Pad', vol: slider(0.2, 0, 0.6, 0.01), cut: slider(1600, 50, 6000, 10) },
    shard: { name: 'Shards', vol: slider(0.2, 0, 0.6, 0.01), cut: slider(2200, 50, 8000, 10) },
    ghosts: { name: 'Far Voice', vol: slider(0.2, 0, 0.6, 0.01) },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(5, 1, 9, 0.5) },
  },
}
const { drums, breaks, foley, low, keys, fx } = instruments

const TIMELINE = [
  { bars: 8, name: 'DUST', values: { kick: 0, snare: 0, ghost: 0, hat: 0, brk: 0, shred: 0, metal: 1, tabla: 0, bed: 1, sub: 0, reese: 0, beast: 0, padA: 1, padB: 0, shard: 0, voice: 0 } },
  { bars: 8, name: 'ROOTS', values: { kick: 0, snare: 0, ghost: 1, hat: 0, brk: 0, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 0, beast: 0, padA: 1, padB: 0, shard: 1, voice: 0 } },
  { bars: 16, name: 'CRAWL', values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 1, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 0, padA: 1, padB: 0, shard: 0, voice: 0 } },
  { bars: 8, name: 'SWARM', values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 1, shred: 1, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 1, padA: 1, padB: 0, shard: 1, voice: 0 } },
  { bars: 16, name: 'GLASS', values: { kick: 0, snare: 0, ghost: 1, hat: 0, brk: 0, shred: 1, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 0, beast: 0, padA: 0, padB: 1, shard: 1, voice: 1 } },
  { bars: 16, name: 'BEAST', values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 0, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 1, padA: 1, padB: 0, shard: 0, voice: 0 } },
  { bars: 16, name: 'SHATTER', values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 1, shred: 1, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 1, padA: 1, padB: 0, shard: 1, voice: 1 } },
  { bars: 8, name: 'TAIL', values: { kick: 0, snare: 0, ghost: 1, hat: 0, brk: 0, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 0, beast: 0, padA: 1, padB: 0, shard: 0, voice: 1 } },
]

const AUTOMATION = [
  { path: 'keys.padA.cut', points: [['DUST', 0, 0.3], ['ROOTS', 8, 1], ['SWARM', 0, 1], ['SWARM', 8, 2], ['BEAST', 0, 0.6], ['SHATTER', 16, 1.8], ['TAIL', 8, 0.25]] },
  { path: 'keys.padB.cut', points: [['GLASS', 0, 0.45], ['GLASS', 12, 1.7], ['GLASS', 16, 0.7]] },
  { path: 'breaks.brk.cut', points: [['CRAWL', 0, 0.15], ['CRAWL', 8, 1], ['SHATTER', 0, 0.5], ['SHATTER', 8, 1.4]] },
  { path: 'breaks.shred.cut', points: [['SWARM', 0, 0.3], ['SWARM', 8, 1.8], ['GLASS', 0, 0.4], ['GLASS', 16, 1.5], ['SHATTER', 0, 1], ['SHATTER', 16, 2]] },
  { path: 'low.reese.cut', points: [['CRAWL', 0, 0.35], ['CRAWL', 16, 1], ['SWARM', 8, 1.8], ['BEAST', 0, 0.5], ['BEAST', 16, 1.5], ['SHATTER', 16, 2.4]] },
  { path: 'low.beast.cut', points: [['SWARM', 0, 0.3], ['SWARM', 8, 1.3], ['BEAST', 0, 0.7], ['SHATTER', 8, 1], ['SHATTER', 16, 2.2]] },
  { path: 'foley.bed.cut', points: [['GLASS', 0, 1], ['GLASS', 8, 2.4], ['GLASS', 16, 1]] },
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
const autoPoints = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  return pts.map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}
const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  let at = 0
  for (let i = 0; i < TIMELINE.length; i++) {
    at += TIMELINE[i].bars
    if (bar < at) return i
  }
  return TIMELINE.length - 1
}
const holdIndex = holdBar.fmap((bar) => sectionAt(Math.max(0, Math.round(bar))))
const sectionValue = (key) => holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
// SONG → section value, LOOP → loopLevel, HOLD → section under holdBar.
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)

const autoCurve = (path) => {
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const autoValueAt = (path, bar) => {
  const pts = autoPoints(path)
  if (!pts.length) return 1
  if (bar < pts[0][0]) return 1
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (bar <= b) return a === b ? vb : va + ((vb - va) * (bar - a)) / (b - a)
  }
  return pts[pts.length - 1][1]
}
// AUTOMATION: SONG → curve, LOOP → ×1, HOLD → snapshot at holdBar.
const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

// ── harmony: 2 bars per chord, chromatic thirds, common tones held ──
// A: Fm9 → Dbmaj7#11 → Amaj9 → Gbmaj7#11 · B (GLASS): Bbm11 → Emaj7#11 → Cm11 → Dbm9
const CHORDS_A = note(m('<[ab3,c4,eb4,g4] [ab3,c4,f4,g4] [g#3,b3,c#4,e4] [bb3,db4,f4,c5]>')).slow(2)
const CHORDS_B = note(m('<[db4,eb4,f4,ab4] [ab3,b3,eb4,bb4] [bb3,d4,eb4,f4] [e3,ab3,b3,eb4]>')).slow(2)

const SUB_A = m('<[f1@7 ~ f1 ~@2 f1 ~@4] [f1@6 c2@2 ~@2 eb1@2 ~@4] [db2@7 ~ db2 ~@2 db2 ~@4] [db2@6 ab1@2 ~@2 g1@2 ~@4] [a1@7 ~ a1 ~@2 a1 ~@4] [a1@6 e2@2 ~@2 g#1@2 ~@4] [gb1@7 ~ gb1 ~@2 gb1 ~@4] [gb1@6 db2@2 ~@2 f1@2 e1@2 ~@2]>')
const SUB_B = m('<bb1 bb1 e1 e1 c2 c2 db2 db2>')
const REESE = m('<[f1@12 ~@4] [f1@6 ~@2 eb2@3 c2@5] [db2@12 ~@4] [db2@6 ~@2 c2@3 ab1@5] [a1@12 ~@4] [a1@6 ~@2 b1@3 e2@5] [gb1@12 ~@4] [gb1@4 ~@2 bb1@3 c2@3 f2@2 e2@2]>')
// the creature answers only in the gaps
const BEAST = m('<~ [~@10 f2 f2 ~ c2 eb2 f1] ~ [~@8 db2 ~ ab2 c2 ~ g2 db2 ~] ~ [~@10 a2 ~ e2 g#2 b1 a1] [~@12 gb2 db2 ~ f2] [~@6 gb2 ~ c2 f2 ~ bb1 f2 gb1 ~ db2]>')

// ── drums ───────────────────────────────────────────────────────
const KICK = m('<[x@1 ~@6 x ~@2 x ~@5] [x ~@2 x ~@6 x ~ x ~@3] [x ~@6 x ~@2 x ~@5] [x ~@5 x x ~@2 x ~ x ~ x]>')
const SNARE = m('<[~@8 x ~@7] [~@8 x ~@5 x ~] [~@8 x ~@7] [~@8 x ~@2 x ~ x x x]>')

$: s('ktick').n(0).struct(KICK)
  .lpf(drums.kick.cut).shape(0.2)
  .gain(drums.kick.vol.mul(tlOr('kick'))).mask(gateOf('kick'))
  .label('drums.kick')

// synthetic body under the sample: fast pitch drop
$: note(m('f1')).s('sine').struct(KICK)
  .penv(24).pdecay(0.05).panchor(0).decay(0.3).sustain(0)
  .gain(drums.kick.vol.mul(0.9).mul(tlOr('kick'))).mask(gateOf('kick'))
  .label('drums.kick')

$: s('crack').n(m('<0 1>')).struct(SNARE)
  .hpf(160).lpf(drums.snare.cut)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .gain(drums.snare.vol.mul(tlOr('snare'))).mask(gateOf('snare'))
  .label('drums.snare')

$: s('iron').n(m('<0 2 1 3>')).struct(SNARE).late(0.004)
  .speed(m('<0.8 0.72 0.9 0.65>')).lpf(drums.snare.cut)
  .room(verb.mul(0.55)).roomsize(fx.reverb.size)
  .gain(drums.snare.vol.mul(0.8).mul(tlOr('snare'))).mask(gateOf('snare'))
  .label('drums.snare')

$: s('wood').n(m('0 1 1 0 1')).struct(m('x(5,16,3)'))
  .speed(perlin.range(0.8, 1.7).fast(3)).degradeBy(0.2)
  .sometimesBy(0.18, (p) => p.ply(3))
  .pan(sine.range(0.25, 0.75).slow(3))
  .velocity(perlin.range(0.35, 1).fast(8))
  .gain(drums.ghost.vol.mul(tlOr('ghost'))).mask(gateOf('ghost'))
  .label('drums.ghost')

$: s('glass').n(m('<0 2 1 3 2>*16'))
  .struct(m('<[x ~ x x ~ x x ~ x ~ x x ~ x x x] [x x ~ x x ~ x ~ x x ~ x [x x] ~ x ~]>'))
  .speed(m('2.4 1.9 3.1 2.2 2.7')).clip(0.6)
  .velocity(m('1 0.4 0.65 0.35 0.8 0.45 0.55'))
  .lastOf(4, (p) => p.ply(m('1 1 2 4')))
  .hpf(2500).pan(rand.range(0.2, 0.8))
  .gain(drums.hat.vol.mul(tlOr('hat'))).mask(gateOf('hat'))
  .label('drums.hat')

// ── breaks: two bars of break squeezed into one bar ─────────────
$: s('squib')
  .splice(16, m('<[0 1 2 3 4 5 2 3 8 9 10 11 12 13 14 15] [0 1 8 9 4 4 6 7 2 3 10 11 12 14 14 15] [0 1 2 3 12 13 2 3 8 8 8 11 4 5 6 7] [8 9 10 11 0 1 4 4 12 13 14 15 6 [6 6] 14 [15 15 15 15]]>'))
  .hpf(120).lpf(breaks.brk.cut.mul(autoAt('breaks.brk.cut')))
  .cut(1)
  .gain(breaks.brk.vol.mul(tlOr('brk'))).mask(gateOf('brk'))
  .label('breaks.brk')

$: s('riffin')
  .splice(16, m('<[~ ~ ~ 7 ~ ~ 3 3 ~ ~ 12 ~ ~ 5 5 5] [~ 9 ~ ~ 1 ~ ~ ~ 14 14 ~ ~ 2 ~ [11 11 11] ~] [4 ~ ~ 4 ~ ~ 10 ~ ~ ~ 6 6 ~ ~ 13 ~] [~ ~ 8 8 8 8 ~ ~ [15 15] ~ 3 ~ [7 7 7 7] ~ 1 0]>'))
  .sometimesBy(0.25, (p) => p.speed(-1))
  .sometimesBy(0.2, (p) => p.ply(3))
  .bpf(breaks.shred.cut.mul(autoAt('breaks.shred.cut'))).bpq(2.5)
  .pan(perlin.range(0.1, 0.9).fast(4)).cut(2)
  .delay(0.25).delaytime(0.259).delayfeedback(0.4).orbit(2)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .gain(breaks.shred.vol.mul(tlOr('shred'))).mask(gateOf('shred'))
  .label('breaks.shred')

// ── foley ───────────────────────────────────────────────────────
$: stack(
    s('plate').n(m('<0 1 2>')).struct(m('x(3,16,5)')).speed(m('<0.5 0.75 0.4 1.5 0.6>')),
    s('tin').n(m('0 1 2 1')).struct(m('x(7,32)')).speed(perlin.range(0.6, 1.4)).degradeBy(0.35),
  )
  .pan(sine.range(0.1, 0.9).slow(5))
  .delay(0.35).delaytime(0.259).delayfeedback(0.4).orbit(2)
  .room(verb).roomsize(fx.reverb.size)
  .gain(foley.metal.vol.mul(tlOr('metal'))).mask(gateOf('metal'))
  .label('foley.metal')

$: s('skin').n(m('<0 1 0 2>'))
  .struct(m('<[x ~@10 x ~@4] [~@6 x ~@5 x ~ x ~] [x ~@8 x ~ x ~@4] [~@12 x x ~ x]>'))
  .speed(m('<0.75 0.67 0.75 0.56>')).clip(1.6).release(0.3)
  .room(verb.mul(0.45)).roomsize(fx.reverb.size)
  .gain(foley.tabla.vol.mul(tlOr('tabla'))).mask(gateOf('tabla'))
  .label('foley.tabla')

$: stack(
    s('gravel').slow(4).begin(m('<0.05 0.42 0.23 0.71>').slow(4)).end(m('<0.17 0.54 0.35 0.83>').slow(4)).speed(0.45).attack(0.8).release(1.5),
    s('gust').n(m('<0 1>')).speed(0.35).slow(2).attack(0.9).release(1.4),
    s('bug').n(m('<0 1>')).struct(m('x(5,16,2)')).speed(m('<1 0.5 1.5>')).velocity(0.45).pan(rand),
  )
  .lpf(foley.bed.cut.mul(autoAt('foley.bed.cut')))
  .room(verb).roomsize(fx.reverb.size)
  .gain(foley.bed.vol.mul(tlOr('bed'))).mask(gateOf('bed'))
  .label('foley.bed')

// ── low end ─────────────────────────────────────────────────────
$: stack(
    note(SUB_A).mask(gateOf('padA')),
    note(SUB_B).mask(gateOf('padB')),
  )
  .s('sine').attack(0.012).decay(0.3).sustain(0.85).release(0.08)
  .lpf(low.sub.cut)
  .gain(low.sub.vol.mul(tlOr('sub'))).mask(gateOf('sub'))
  .label('low.sub')

$: note(REESE).s('supersaw').unison(3).detune(0.22).spread(0.5)
  .attack(0.03).decay(0.5).sustain(0.8).release(0.12)
  .lpf(low.reese.cut.mul(autoAt('low.reese.cut'))).lpq(7)
  .lpenv(m('<1.5 -1 2 0.5 -1.5>')).lpa(0.5).lpd(0.6)
  .hpf(75).distort(low.reese.drive).postgain(0.6)
  .orbit(3)
  .gain(low.reese.vol.mul(tlOr('reese'))).mask(gateOf('reese'))
  .label('low.reese')

$: note(BEAST).s('sawtooth')
  .fm(low.beast.morph.mul(perlin.range(0.3, 1.6).fast(5))).fmh(m('<0.5 1.5 0.5 2.01 1>*3'))
  .vowel(m('<o a u e o i a>*5'))
  .attack(0.008).decay(0.22).sustain(0.6).release(0.06)
  .lpf(low.beast.cut.mul(autoAt('low.beast.cut'))).lpq(6)
  .shape(0.45).postgain(0.9)
  .sometimesBy(0.2, (p) => p.ply(2))
  .pan(sine.range(0.35, 0.65).fast(2))
  .orbit(3)
  .gain(low.beast.vol.mul(tlOr('beast'))).mask(gateOf('beast'))
  .label('low.beast')

// ── harmony ─────────────────────────────────────────────────────
$: CHORDS_A.s('supersaw').unison(3).detune(0.14).spread(0.8)
  .attack(1.1).decay(1.5).sustain(0.75).release(2.2)
  .lpf(keys.padA.cut.mul(autoAt('keys.padA.cut'))).lpq(2).hpf(180)
  .room(verb.mul(1.2)).roomsize(fx.reverb.size).orbit(4)
  .gain(keys.padA.vol.mul(tlOr('padA'))).mask(gateOf('padA'))
  .label('keys.padA')

$: CHORDS_B.s('triangle')
  .fm(0.6).fmh(2.003).vib(3.5).vibmod(0.09)
  .attack(1.4).decay(2).sustain(0.8).release(2.5)
  .lpf(keys.padB.cut.mul(autoAt('keys.padB.cut'))).hpf(150)
  .room(verb.mul(1.6)).roomsize(fx.reverb.size).orbit(4)
  .gain(keys.padB.vol.mul(tlOr('padB'))).mask(gateOf('padB'))
  .label('keys.padB')

// chord tones in groups of five against sixteen: the figure never lands twice
const SHARD_A = m('<{c5 g5 eb5 ab4 eb5}%16 {c5 g5 eb5 ab4 eb5}%16 {c5 g5 f5 ab4 f5}%16 {c5 g5 f5 ab4 f5}%16 {b4 e5 c#5 g#4 e5}%16 {b4 e5 c#5 g#4 e5}%16 {bb4 f5 c5 db5 f5}%16 {bb4 f5 c5 db5 f5}%16>')
const SHARD_B = m('<{f5 db5 ab4 eb5 ab4}%16 {f5 db5 ab4 eb5 ab4}%16 {eb5 b4 bb4 ab4 b4}%16 {eb5 b4 bb4 ab4 b4}%16 {eb5 bb4 d5 f4 d5}%16 {eb5 bb4 d5 f4 d5}%16 {eb5 b4 ab4 e4 b4}%16 {eb5 b4 ab4 e4 b4}%16>')
$: stack(
    note(SHARD_A).mask(gateOf('padA')),
    note(SHARD_B).mask(gateOf('padB')),
  )
  .s('square').decay(0.07).sustain(0).release(0.04)
  .degradeBy(0.45)
  .lpf(keys.shard.cut).bpf(perlin.range(900, 3800).fast(2)).bpq(3)
  .pan(rand.range(0.15, 0.85))
  .delay(0.45).delaytime(0.259).delayfeedback(0.4).orbit(2)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .gain(keys.shard.vol.mul(tlOr('shard'))).mask(gateOf('shard'))
  .label('keys.shard')

// long, sparse line far behind everything
$: stack(
    note(m('<c5 ~ f5 ~ e5 ~ f5 ~>')).slow(1).mask(gateOf('padA')),
    note(m('<f5 ~ eb5 ~ d5 ~ eb5 ~>')).mask(gateOf('padB')),
  )
  .s('sine').vib(4.2).vibmod(0.16).clip(1.8)
  .attack(0.9).decay(1).sustain(0.7).release(2.5)
  .delay(0.5).delaytime(0.259).delayfeedback(0.4).orbit(2)
  .room(verb.mul(1.8)).roomsize(fx.reverb.size)
  .gain(keys.ghosts.vol.mul(tlOr('voice'))).mask(gateOf('voice'))
  .label('keys.ghosts')
