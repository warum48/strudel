// Amon Tobin-style · IRONWOOD · 87 BPM (half-time, 174 feel) · F minor, chromatic thirds · native parts (v3)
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

const UI = {}
const verb = slider(0.4, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', vol: slider(0.46, 0, 1.2, 0.01), cut: slider(2400, 50, 8000, 10) },
    snare: { name: 'Iron Snare', vol: slider(0.31, 0, 1, 0.01), cut: slider(7500, 50, 12000, 50) },
    ghost: { name: 'Ghosts', vol: slider(0.3, 0, 0.8, 0.01), dens: slider(0.8, 0, 1, 0.01), fill: slider(0.18, 0, 1, 0.01), spread: slider(0.5, 0, 1, 0.01), room: slider(0, 0, 1, 0.01) },
    hat: { name: 'Glass Hats', vol: slider(0.95, 0, 2, 0.01), dens: slider(1, 0, 1, 0.01), fill: slider(1, 0, 1, 0.01), spread: slider(0.6, 0, 1, 0.01), room: slider(0, 0, 1, 0.01) },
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
    bed: { name: 'Night Bed', vol: slider(0.2, 0, 0.7, 0.01), cut: slider(2600, 50, 9000, 50), dens: slider(1, 0, 1, 0.01), fill: slider(1, 0, 1, 0.01), spread: slider(1, 0, 1, 0.01), room: slider(0.4, 0, 1, 0.01) },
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
    ghosts: { name: 'Far Voice', vol: slider(0.2, 0, 0.6, 0.01), cut: slider(1600, 50, 6000, 10) },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(5, 1, 9, 0.5) },
  },
}
const { drums, breaks, foley, low, keys, fx } = instruments

// ── percussion manifest: what the Symphony map/inspector reads ───
const PERC = {
  groups: {
    kit: { name: 'Kit', color: '#d4ff3f' },
    breaks: { name: 'Breaks', color: '#7fb0ff' },
    foley: { name: 'Foley', color: '#ffb46a' },
  },
  voices: {
    kick: { name: 'Kick', group: 'kit', inst: 'drums.kick', gate: 'kick', label: 'drums.kick', cycle: 4, role: 'anchor' },
    snare: { name: 'Iron Snare', group: 'kit', inst: 'drums.snare', gate: 'snare', label: 'drums.snare', cycle: 4, role: 'backbeat' },
    ghost: { name: 'Ghosts', group: 'kit', inst: 'drums.ghost', gate: 'ghost', label: 'drums.ghost', engine: 'ghostWood', cycle: 1, role: 'shaker' },
    hat: { name: 'Glass Hats', group: 'kit', inst: 'drums.hat', gate: 'hat', label: 'drums.hat', engine: 'glassHat', cycle: 4, role: 'top' },
    brk: { name: 'Break', group: 'breaks', inst: 'breaks.brk', gate: 'brk', label: 'breaks.brk', cycle: 4, role: 'slice' },
    shred: { name: 'Shred', group: 'breaks', inst: 'breaks.shred', gate: 'shred', label: 'breaks.shred', cycle: 4, role: 'slice' },
    metal: { name: 'Scrap', group: 'foley', inst: 'foley.metal', gate: 'metal', label: 'foley.metal', cycle: 2, role: 'texture' },
    tabla: { name: 'Deep Skin', group: 'foley', inst: 'foley.tabla', gate: 'tabla', label: 'foley.tabla', cycle: 4, role: 'hand' },
    bed: { name: 'Night Bed', group: 'foley', inst: 'foley.bed', gate: 'bed', label: 'foley.bed', engine: 'foleyBed', cycle: 4, role: 'bed' },
  },
}

// ── form: 96 bars ───────────────────────────────────────────────
const FORM = [
  { name: 'DUST', bars: 8, values: { kick: 0, snare: 0, ghost: 0, hat: 0, brk: 0, shred: 0, metal: 1, tabla: 0, bed: 1, sub: 0, reese: 0, beast: 0, padA: 1, padB: 0, shard: 0, voice: 0 }, cells: { sub: null, reese: null, beast: null, padB: null, shard: null, voice: null } },
  { name: 'ROOTS', bars: 8, values: { kick: 0, snare: 0, ghost: 1, hat: 0, brk: 0, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 0, beast: 0, padA: 1, padB: 0, shard: 1, voice: 0 }, cells: { reese: null, beast: null, padB: null, voice: null } },
  { name: 'CRAWL', bars: 16, values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 1, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 0, padA: 1, padB: 0, shard: 0, voice: 0 }, cells: { beast: null, padB: null, shard: null, voice: null } },
  { name: 'SWARM', bars: 8, values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 1, shred: 1, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 1, padA: 1, padB: 0, shard: 1, voice: 0 }, cells: { padB: null, voice: null } },
  { name: 'GLASS', bars: 16, values: { kick: 0, snare: 0, ghost: 1, hat: 0, brk: 0, shred: 1, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 0, beast: 0, padA: 0, padB: 1, shard: 1, voice: 1 }, cells: { sub: 'P_SUB_B', padA: null, reese: null, beast: null, padB: 'P_PAD_B', shard: 'P_SHARD_B', voice: 'P_VOICE_B' } },
  { name: 'BEAST', bars: 16, values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 0, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 1, padA: 1, padB: 0, shard: 0, voice: 0 }, cells: { padB: null, shard: null, voice: null } },
  { name: 'SHATTER', bars: 16, values: { kick: 1, snare: 1, ghost: 1, hat: 1, brk: 1, shred: 1, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 1, beast: 1, padA: 1, padB: 0, shard: 1, voice: 1 }, cells: { padB: null } },
  { name: 'TAIL', bars: 8, values: { kick: 0, snare: 0, ghost: 1, hat: 0, brk: 0, shred: 0, metal: 1, tabla: 1, bed: 1, sub: 1, reese: 0, beast: 0, padA: 1, padB: 0, shard: 0, voice: 1 }, cells: { reese: null, beast: null, padB: null, shard: null } },
]
const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL

const AUTOMATION = [
  { path: 'keys.padA.cut', points: [['DUST', 0, 0.3], ['ROOTS', 8, 1], ['SWARM', 0, 1], ['SWARM', 8, 2], ['BEAST', 0, 0.6], ['SHATTER', 16, 1.8], ['TAIL', 8, 0.25]] },
  { path: 'keys.padB.cut', points: [['GLASS', 0, 0.45], ['GLASS', 12, 1.7], ['GLASS', 16, 0.7]] },
  { path: 'breaks.brk.cut', points: [['CRAWL', 0, 0.15], ['CRAWL', 8, 1], ['SHATTER', 0, 0.5], ['SHATTER', 8, 1.4]] },
  { path: 'breaks.shred.cut', points: [['SWARM', 0, 0.3], ['SWARM', 8, 1.8], ['GLASS', 0, 0.4], ['GLASS', 16, 1.5], ['SHATTER', 0, 1], ['SHATTER', 16, 2]] },
  { path: 'low.reese.cut', points: [['CRAWL', 0, 0.35], ['CRAWL', 16, 1], ['SWARM', 8, 1.8], ['BEAST', 0, 0.5], ['BEAST', 16, 1.5], ['SHATTER', 16, 2.4]] },
  { path: 'low.beast.cut', points: [['SWARM', 0, 0.3], ['SWARM', 8, 1.3], ['BEAST', 0, 0.7], ['SHATTER', 8, 1], ['SHATTER', 16, 2.2]] },
  { path: 'foley.bed.cut', points: [['GLASS', 0, 1], ['GLASS', 8, 2.4], ['GLASS', 16, 1]] },
]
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

// ── harmony & phrases (editable in the piano roll) ──────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
// A: Fm9 → Dbmaj7#11 → Amaj9 → Gbmaj7#11 · B (GLASS): Bbm11 → Emaj7#11 → Cm11 → Dbm9
const P_PAD_A = phrase([
  'ab3,c4,eb4,g4', 'ab3,c4,f4,g4', 'g#3,b3,c#4,e4', 'bb3,db4,f4,c5',
]).slow(2)
const P_PAD_B = phrase([
  'db4,eb4,f4,ab4', 'ab3,b3,eb4,bb4', 'bb3,d4,eb4,f4', 'e3,ab3,b3,eb4',
]).slow(2)
const P_SUB_A = phrase([
  'f1@7 ~ f1 ~@2 f1 ~@4',
  'f1@6 c2@2 ~@2 eb1@2 ~@4',
  'db2@7 ~ db2 ~@2 db2 ~@4',
  'db2@6 ab1@2 ~@2 g1@2 ~@4',
  'a1@7 ~ a1 ~@2 a1 ~@4',
  'a1@6 e2@2 ~@2 g#1@2 ~@4',
  'gb1@7 ~ gb1 ~@2 gb1 ~@4',
  'gb1@6 db2@2 ~@2 f1@2 e1@2 ~@2',
])
const P_SUB_B = phrase(['bb1', 'bb1', 'e1', 'e1', 'c2', 'c2', 'db2', 'db2'])
const P_REESE = phrase([
  'f1@12 ~@4',
  'f1@6 ~@2 eb2@3 c2@5',
  'db2@12 ~@4',
  'db2@6 ~@2 c2@3 ab1@5',
  'a1@12 ~@4',
  'a1@6 ~@2 b1@3 e2@5',
  'gb1@12 ~@4',
  'gb1@4 ~@2 bb1@3 c2@3 f2@2 e2@2',
])
// the creature answers only in the gaps
const P_BEAST = phrase([
  '~',
  '~@10 f2 f2 ~ c2 eb2 f1',
  '~',
  '~@8 db2 ~ ab2 c2 ~ g2 db2 ~',
  '~',
  '~@10 a2 ~ e2 g#2 b1 a1',
  '~@12 gb2 db2 ~ f2',
  '~@6 gb2 ~ c2 f2 ~ bb1 f2 gb1 ~ db2',
])

// ── drums ───────────────────────────────────────────────────────
const KICK = m('<[x@1 ~@6 x ~@2 x ~@5] [x ~@2 x ~@6 x ~ x ~@3] [x ~@6 x ~@2 x ~@5] [x ~@5 x x ~@2 x ~ x ~ x]>')
const SNARE = m('<[~@8 x ~@7] [~@8 x ~@5 x ~] [~@8 x ~@7] [~@8 x ~@2 x ~ x x x]>')

// ── lanes ───────────────────────────────────────────────────────
// chord tones in groups of five against sixteen: the figure never lands twice
const P_SHARD_A = phrase([
  '{c5 g5 eb5 ab4 eb5}%16', '{c5 g5 eb5 ab4 eb5}%16',
  '{c5 g5 f5 ab4 f5}%16', '{c5 g5 f5 ab4 f5}%16',
  '{b4 e5 c#5 g#4 e5}%16', '{b4 e5 c#5 g#4 e5}%16',
  '{bb4 f5 c5 db5 f5}%16', '{bb4 f5 c5 db5 f5}%16',
])
const P_SHARD_B = phrase([
  '{f5 db5 ab4 eb5 ab4}%16', '{f5 db5 ab4 eb5 ab4}%16',
  '{eb5 b4 bb4 ab4 b4}%16', '{eb5 b4 bb4 ab4 b4}%16',
  '{eb5 bb4 d5 f4 d5}%16', '{eb5 bb4 d5 f4 d5}%16',
  '{eb5 b4 ab4 e4 b4}%16', '{eb5 b4 ab4 e4 b4}%16',
])
// long, sparse far voice
const P_VOICE_A = phrase(['c5', '~', 'f5', '~', 'e5', '~', 'f5', '~'])
const P_VOICE_B = phrase(['f5', '~', 'eb5', '~', 'd5', '~', 'eb5', '~'])

const SCENE_DEFAULTS = { kick: 0, snare: 0, ghost: 0, hat: 0, brk: 0, shred: 0, metal: 0, tabla: 0, bed: 0, sub: 0, reese: 0, beast: 0, padA: 0, padB: 0, shard: 0, voice: 0 }
const audible = (hap) => (hap.value?.gain ?? 1) > 0.001

const PARTS = {
  sub: { name: 'Sub', inst: 'low.sub', sound: 'sub_sine', pattern: 'P_SUB_A' },
  reese: { name: 'Reese', inst: 'low.reese', sound: 'reese_supersaw', pattern: 'P_REESE' },
  beast: { name: 'Beast', inst: 'low.beast', sound: 'beast_fm', pattern: 'P_BEAST' },
  padA: { name: 'Dark Pad', inst: 'keys.padA', sound: 'pad_dark', pattern: 'P_PAD_A' },
  padB: { name: 'Glass Pad', inst: 'keys.padB', sound: 'pad_glass', pattern: 'P_PAD_B' },
  shard: { name: 'Shards', inst: 'keys.shard', sound: 'shard_glass', pattern: 'P_SHARD_A' },
  voice: { name: 'Far Voice', inst: 'keys.ghosts', sound: 'voice_far', pattern: 'P_VOICE_A' },
}

const SOUND_PARAMS = {
  sub_sine: { vol: [0.46, 0, 1, 0.01], cut: [160, 50, 400, 5] },
  reese_supersaw: { vol: [0.34, 0, 0.8, 0.01], cut: [420, 50, 2400, 10], drive: [1.4, 0, 4, 0.1] },
  beast_fm: { vol: [0.75, 0, 1.6, 0.01], cut: [900, 50, 4000, 10], morph: [2.5, 0, 8, 0.1] },
  pad_dark: { vol: [0.21, 0, 0.6, 0.01], cut: [1100, 50, 6000, 10] },
  pad_glass: { vol: [0.2, 0, 0.6, 0.01], cut: [1600, 50, 6000, 10] },
  shard_glass: { vol: [0.2, 0, 0.6, 0.01], cut: [2200, 50, 8000, 10] },
  voice_far: { vol: [0.2, 0, 0.6, 0.01], cut: [1600, 50, 6000, 10] },
  acid303_native: { vol: [0.5, 0, 1, 0.01], cut: [900, 50, 6000, 10], drive: [0.8, 0, 4, 0.1] },
  supersaw_pad: { vol: [0.24, 0, 0.8, 0.01], cut: [1800, 50, 8000, 10], detune: [0.18, 0, 0.6, 0.01] },
  fm_bell: { vol: [0.24, 0, 0.8, 0.01], cut: [1800, 50, 8000, 10], morph: [2.4, 0.5, 8, 0.1] },
}

const SOUNDS = {
  sub_sine: (pat, p, cut) => pat.s('sine')
    .attack(0.012).decay(0.3).sustain(0.85).release(0.08)
    .lpf(cut),
  reese_supersaw: (pat, p, cut) => pat.s('supersaw').unison(3).detune(0.22).spread(0.5)
    .attack(0.03).decay(0.5).sustain(0.8).release(0.12)
    .lpf(cut).lpq(7)
    .lpenv(m('<1.5 -1 2 0.5 -1.5>')).lpa(0.5).lpd(0.6)
    .hpf(75).distort(p.drive || pure(1.4)).postgain(0.6),
  beast_fm: (pat, p, cut) => {
    const morph = p.morph || pure(2.5)
    return pat.s('sawtooth')
      .fm(morph.mul(perlin.range(0.3, 1.6).fast(5))).fmh(m('<0.5 1.5 0.5 2.01 1>*3'))
      .vowel(m('<o a u e o i a>*5'))
      .attack(0.008).decay(0.22).sustain(0.6).release(0.06)
      .lpf(cut).lpq(6)
      .shape(0.45).postgain(0.9)
  },
  pad_dark: (pat, p, cut) => pat.s('supersaw').unison(3).detune(0.14).spread(0.8)
    .attack(1.1).decay(1.5).sustain(0.75).release(2.2)
    .lpf(cut).lpq(2).hpf(180),
  pad_glass: (pat, p, cut) => pat.s('triangle')
    .fm(0.6).fmh(2.003).vib(3.5).vibmod(0.09)
    .attack(1.4).decay(2).sustain(0.8).release(2.5)
    .lpf(cut).hpf(150),
  shard_glass: (pat, p, cut) => pat.s('square').decay(0.07).sustain(0).release(0.04)
    .degradeBy(0.45)
    .lpf(cut).bpf(perlin.range(900, 3800).fast(2)).bpq(3),
  voice_far: (pat, p, cut) => pat.s('sine').vib(4.2).vibmod(0.16).clip(1.8)
    .attack(0.9).decay(1).sustain(0.7).release(2.5),
  // richer native swaps for weak defaults
  acid303_native: (pat, p, cut) => pat.s('sawtooth').distort(p.drive || pure(0.8))
    .lpf(cut).lpq(8).lpenv(2.4).attack(0.003).decay(0.18).sustain(0.05).release(0.05),
  supersaw_pad: (pat, p, cut) => pat.s('supersaw').unison(4).detune(p.detune || pure(0.18)).spread(0.8)
    .attack(0.4).decay(0.8).sustain(0.7).release(1.6)
    .lpf(cut).lpq(2).hpf(160),
  fm_bell: (pat, p, cut) => pat.s('sine').fmi(2.4).fmh(p.morph || pure(2.4)).vib(2.5).vibmod(0.1)
    .attack(0.004).decay(1.2).sustain(0.05).release(1.4)
    .lpf(cut),
}

const PART_PATTERNS = {
  P_SUB_A, P_SUB_B, P_REESE, P_BEAST, P_PAD_A, P_PAD_B,
  P_SHARD_A, P_SHARD_B, P_VOICE_A, P_VOICE_B,
}
const partPattern = (section, id) => {
  const part = PARTS[id]
  if (!part) return null
  const cells = section.cells || {}
  const pid = Object.prototype.hasOwnProperty.call(cells, id) ? cells[id] : part.pattern
  return pid ? (PART_PATTERNS[pid] || null) : null
}

const scene = (section, start) => {
  const v = { ...SCENE_DEFAULTS, ...(section.values || {}) }
  const autoAt = (path) => autoCurve(path)
  const lane = (id, inst, cut) => {
    const part = PARTS[id]
    const fn = SOUNDS[part?.sound] || SOUNDS.sub_sine
    const pat = partPattern(section, id)
    return pat ? fn(note(pat), inst, cut) : silence
  }
  return stack(
    s('ktick').n(0).struct(KICK)
      .lpf(drums.kick.cut).shape(0.2)
      .gain(drums.kick.vol.mul(v.kick))
      .label('drums.kick'),
    note(m('f1')).s('sine').struct(KICK)
      .penv(24).pdecay(0.05).panchor(0).decay(0.3).sustain(0)
      .gain(drums.kick.vol.mul(0.9).mul(v.kick))
      .label('drums.kick'),
    s('crack').n(m('<0 1>')).struct(SNARE)
      .hpf(160).lpf(drums.snare.cut)
      .room(verb.mul(0.3)).roomsize(fx.reverb.size)
      .gain(drums.snare.vol.mul(v.snare))
      .label('drums.snare'),
    s('iron').n(m('<0 2 1 3>')).struct(SNARE).late(0.004)
      .speed(m('<0.8 0.72 0.9 0.65>')).lpf(drums.snare.cut)
      .room(verb.mul(0.55)).roomsize(fx.reverb.size)
      .gain(drums.snare.vol.mul(0.8).mul(v.snare))
      .label('drums.snare'),
    ghostWood({
      label: 'drums.ghost',
      gate: v.ghost,
      vol: drums.ghost.vol,
      dens: drums.ghost.dens,
      fill: drums.ghost.fill,
      spread: drums.ghost.spread,
      room: drums.ghost.room,
    }),
    glassHat({
      label: 'drums.hat',
      gate: v.hat,
      vol: drums.hat.vol,
      dens: drums.hat.dens,
      fill: drums.hat.fill,
      spread: drums.hat.spread,
      room: drums.hat.room,
    }),
    s('squib')
      .splice(16, m('<[0 1 2 3 4 5 2 3 8 9 10 11 12 13 14 15] [0 1 8 9 4 4 6 7 2 3 10 11 12 14 14 15] [0 1 2 3 12 13 2 3 8 8 8 11 4 5 6 7] [8 9 10 11 0 1 4 4 12 13 14 15 6 [6 6] 14 [15 15 15 15]]>'))
      .hpf(120).lpf(breaks.brk.cut.mul(autoAt('breaks.brk.cut')))
      .cut(1)
      .gain(breaks.brk.vol.mul(v.brk))
      .label('breaks.brk'),
    s('riffin')
      .splice(16, m('<[~ ~ ~ 7 ~ ~ 3 3 ~ ~ 12 ~ ~ 5 5 5] [~ 9 ~ ~ 1 ~ ~ ~ 14 14 ~ ~ 2 ~ [11 11 11] ~] [4 ~ ~ 4 ~ ~ 10 ~ ~ ~ 6 6 ~ ~ 13 ~] [~ ~ 8 8 8 8 ~ ~ [15 15] ~ 3 ~ [7 7 7 7] ~ 1 0]>'))
      .sometimesBy(0.25, (p) => p.speed(-1))
      .sometimesBy(0.2, (p) => p.ply(3))
      .bpf(breaks.shred.cut.mul(autoAt('breaks.shred.cut'))).bpq(2.5)
      .pan(perlin.range(0.1, 0.9).fast(4)).cut(2)
      .delay(0.25).delaytime(0.259).delayfeedback(0.4).orbit(2)
      .room(verb.mul(0.4)).roomsize(fx.reverb.size)
      .gain(breaks.shred.vol.mul(v.shred))
      .label('breaks.shred'),
    stack(
        s('plate').n(m('<0 1 2>')).struct(m('x(3,16,5)')).speed(m('<0.5 0.75 0.4 1.5 0.6>')),
        s('tin').n(m('0 1 2 1')).struct(m('x(7,32)')).speed(perlin.range(0.6, 1.4)).degradeBy(0.35),
      )
      .pan(sine.range(0.1, 0.9).slow(5))
      .delay(0.35).delaytime(0.259).delayfeedback(0.4).orbit(2)
      .room(verb).roomsize(fx.reverb.size)
      .gain(foley.metal.vol.mul(v.metal))
      .label('foley.metal'),
    s('skin').n(m('<0 1 0 2>'))
      .struct(m('<[x ~@10 x ~@4] [~@6 x ~@5 x ~ x ~] [x ~@8 x ~ x ~@4] [~@12 x x ~ x]>'))
      .speed(m('<0.75 0.67 0.75 0.56>')).clip(1.6).release(0.3)
      .room(verb.mul(0.45)).roomsize(fx.reverb.size)
      .gain(foley.tabla.vol.mul(v.tabla))
      .label('foley.tabla'),
    foleyBed({
      label: 'foley.bed',
      gate: v.bed,
      vol: foley.bed.vol,
      cut: foley.bed.cut.mul(autoAt('foley.bed.cut')),
      dens: foley.bed.dens,
      fill: foley.bed.fill,
      spread: foley.bed.spread,
      room: foley.bed.room,
      roomSize: fx.reverb.size,
    }),
    lane('sub', low.sub, low.sub.cut)
      .gain(low.sub.vol)
      .label('low.sub'),
    lane('reese', low.reese, low.reese.cut.mul(autoAt('low.reese.cut')))
      .orbit(3)
      .gain(low.reese.vol)
      .label('low.reese'),
    lane('beast', low.beast, low.beast.cut.mul(autoAt('low.beast.cut')))
      .sometimesBy(0.2, (p) => p.ply(2))
      .pan(sine.range(0.35, 0.65).fast(2))
      .orbit(3)
      .gain(low.beast.vol)
      .label('low.beast'),
    lane('padA', keys.padA, keys.padA.cut.mul(autoAt('keys.padA.cut')))
      .room(verb.mul(1.2)).roomsize(fx.reverb.size).orbit(4)
      .gain(keys.padA.vol)
      .label('keys.padA'),
    lane('padB', keys.padB, keys.padB.cut.mul(autoAt('keys.padB.cut')))
      .room(verb.mul(1.6)).roomsize(fx.reverb.size).orbit(4)
      .gain(keys.padB.vol)
      .label('keys.padB'),
    lane('shard', keys.shard, keys.shard.cut)
      .pan(rand.range(0.15, 0.85))
      .delay(0.45).delaytime(0.259).delayfeedback(0.4).orbit(2)
      .room(verb.mul(0.7)).roomsize(fx.reverb.size)
      .gain(keys.shard.vol)
      .label('keys.shard'),
    lane('voice', keys.ghosts, keys.ghosts.cut || 1600)
      .delay(0.5).delaytime(0.259).delayfeedback(0.4).orbit(2)
      .room(verb.mul(1.8)).roomsize(fx.reverb.size)
      .gain(keys.ghosts.vol)
      .label('keys.ghosts'),
  ).early(start).filter(audible)
}

const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
