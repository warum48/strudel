// AMON MACHINE v0.1 - drum brain. Chopped breaks by atlas + one-shots + machine layer.
const TEMPO = 92
setcpm(TEMPO / 4)

if (typeof samples === 'function') {
samples({
    am_kick: ['clubkick/1.wav', 'clubkick/3.wav'],
    am_crack: ['sn/ST0T0S0.wav', 'sn/ST3T0SA.wav'],
    am_iron: ['industrial/003_04.wav', 'industrial/005_06.wav', 'industrial/012_13.wav', 'industrial/017_18.wav', 'industrial/008_09.wav'],
    am_plate: ['metal/000_0.wav', 'metal/003_3.wav', 'metal/006_6.wav'],
    am_tin: ['can/000_1.wav', 'can/009_5.wav', 'can/004_13.wav'],
    am_glass: ['glasstap/000_0.wav', 'glasstap/001_1.wav', 'bottle/000_1.wav', 'bottle/005_2.wav'],
    am_wood: ['east/000_nipon_wood_block.wav', 'rm/RIMA.wav'],
    am_skin: ['tabla/019_lower1_hit.wav', 'tabla/021_lower3_hit.wav', 'tabla/023_lower5_hit.wav'],
    am_bug: ['insect/000_everglades_conehead.wav', 'insect/001_robust_shieldback.wav'],
    am_gust: ['wind/000_wind1.wav', 'wind/004_wind4.wav'],
    am_gravel: ['pebbles/90788__kmoon__pebbles-scrape-drag-foot.wav'],
}, 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/')
samples({
    am_action: ['sounds/Orange_Krush_-_Action%20%5B2019-03-04%20124551%5D.wav'],
    am_amen: ['sounds/The_Winstons_-_Amen_Brother%20%5B2019-03-04%20124550%5D.wav'],
    am_apache: ['sounds/Michael_Viner%27s_Incredible_Bongo_Band_-_Apache_(1)(Fixed-End)%20%5B2019-03-04%20124550%5D.wav'],
    am_do: ['sounds/Bobby_Byrd_Feat._The_J.B%27s_-_Doin%27_The_Do%20%5B2019-03-04%20124553%5D.wav'],
    am_eeloil: ['sounds/The_Bamboos_-_Eel_Oil%20%5B2019-03-04%20124549%5D.wav'],
    am_funkydrummer: ['sounds/James_Brown_-_Funky_Drummer_(2)%20%5B2019-03-04%20124553%5D.wav'],
    am_impeach: ['sounds/The_Honeydrippers_-_Impeach_The_President%20%5B2019-03-04%20124550%5D.wav'],
    am_movement: ['sounds/SL_Troopers_-_Movement_(2)%20%5B2019-03-04%20124549%5D.wav'],
    am_neworleans: ['sounds/Nat_Adderley_-_New_Orleans%20%5B2019-03-04%20124550%5D.wav'],
    am_riffin: ['sounds/M.c_Duke_-_I%27m_Riffin_(Smokin%27_Beats_Small_Edit)%20%5B2019-03-04%20124552%5D.wav'],
    am_sport: ['sounds/Lightnin%27_Rod_-_Sport%20%5B2019-03-04%20124552%5D.wav'],
    am_squib: ['sounds/Tower_Of_Power_-_Squib_Cakes%20%5B2019-03-04%20124552%5D.wav'],
    am_think: ['sounds/Lyn_Collins_-_Think_(4)%20%5B2019-03-04%20124551%5D.wav'],
}, 'https://cdn.jsdelivr.net/gh/yaxu/clean-breaks@main/')
}

// atlas: one char per 16th. K kick, S snare, g ghost, h hat/tail, . quiet
const ATLAS = {
  action: 'K.hhSh.S.hK.Sh..',
  amen: 'K.K.S.hghgKKh.hhK.K.S.hg.gggh.hhS.g.g.hghgS.g.S.hgKKh.hghgKhhhS.',
  apache: 'K...S..hhgK.g..gK.K.S..hhSK.Shgg',
  do: 'K.hhS.hhhgKgSK.hK.hhS.hhhSKgS.hg',
  eeloil: 'K.K.S..gKS.KS.hgK.K.S..gKS.KS.hS',
  funkydrummer: 'K.K.S.hg.SK.SK.SK.S.S.gSK.SK.SKg',
  impeach: 'K.h.S.hKK.K.S.K.',
  movement: 'K.h.S.gSK.K.SKgSKSh.ShgSKSK.SKKS',
  neworleans: 'K.h.S...hhK.S.hhh.K.S...hhK.gS.h',
  riffin: 'S...S.gg.hK.S.hgK...S.hg.hK.S.Kh',
  sport: 'K.K.g.h.h.K.g..K',
  squib: 'K.KKS.hhhhK.S.h.K.gKS.h.hSK.S.h.',
  think: 'K.hhS.hghg.hS.hh',
}
const BPM = { action: 100.9, amen: 137.9, apache: 115.5, do: 122.1, eeloil: 116.8, funkydrummer: 103.1, impeach: 95.8, movement: 123.1, neworleans: 116.4, riffin: 112.1, sport: 120.3, squib: 111.5, think: 114.4 }
const DARKPOOL = ['squib', 'riffin', 'think', 'impeach', 'neworleans', 'action', 'sport']
const OPENPOOL = ['amen', 'think', 'funkydrummer', 'apache', 'eeloil', 'do', 'movement']

// ---- controls (changes apply within one 16th) -------------------------
const seed  = slider(7, 0, 999, 1)
const dark  = slider(0.6, 0, 1, 0.01)
const aggr  = slider(0.4, 0, 1, 0.01)
const live  = slider(0.5, 0, 1, 0.01)
const chop  = slider(0.45, 0, 1, 0.01)
const dens  = slider(0.6, 0, 1, 0.01)
const mech  = slider(0.45, 0, 1, 0.01)
const odd   = slider(0.35, 0, 1, 0.01)
const space = slider(0.35, 0, 1, 0.01)
const arc   = slider(1, 0, 1, 1)      // 1 = 32-bar form, 0 = hold one scene
const vol   = slider(0.8, 0, 1.3, 0.01)

const h = (...a) => {
  let x = 2166136261
  for (const v of a) { x = Math.imul(x ^ (v | 0), 16777619); x ^= x >>> 13 }
  x = Math.imul(x ^ (x >>> 15), 2246822519)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length]
const clamp = (x) => Math.max(0, Math.min(1, x))

// 32-bar form: [density, aggression add, distorted-kick section]
const FORM = [[0.6, -0.15, 0], [1, 0, 0], [1.2, 0.3, 1], [0.45, -0.2, 0]]
// target skeletons: what MUST sit on which 16th
const SKEL = [
  { 0: 'K', 4: 'S', 10: 'K', 12: 'S' },
  { 0: 'K', 4: 'S', 7: 'K', 10: 'K', 12: 'S' },
  { 0: 'K', 3: 'K', 8: 'S', 11: 'K' },          // half-time
  { 0: 'K', 2: 'K', 4: 'S', 11: 'K', 12: 'S' },
  { 0: 'K', 6: 'K', 8: 'S', 13: 'K' },
]

// one bar of chopped break: a list of chunks [step, len, breakName, srcSlice, flags]
function breakBar(P, bar) {
  const s = P.seed | 0
  const ph = Math.floor(bar / 8), pos = bar % 8
  const world = Math.floor(ph / 4)              // break choice lives 32 bars
  const pool = P.dark > 0.5 ? DARKPOOL : OPENPOOL
  const A = pick(pool, h(s, world, 1)), B = pick(pool, h(s, world, 2))
  const skel = SKEL[Math.floor(h(s, world, 3, ph >> 1) * SKEL.length)]
  // phrase memory: A A' A B / A A' A fill
  const variant = [0, 1, 0, 2, 0, 1, 0, 3][pos]
  const out = []
  let i = 0, src = 0
  while (i < 16) {
    const name = variant === 2 ? B : A
    const map = ATLAS[name]
    // motif hash ignores the bar number, so bar A repeats exactly
    const r = (k) => h(s, ph >> 1, i, k, variant)
    const m = (k) => h(s, ph >> 1, i, k, 0)
    const chopped = m(4) < P.chop
    let len = chopped ? pick([1, 2, 2, 3], m(5)) : pick([2, 4, 4], m(5))
    const next = Object.keys(skel).map(Number).find((k) => k > i)
    len = Math.min(len, (next === undefined ? 16 : next) - i)
    const want = skel[i]
    const fit = (c) => [...[...map].keys()].filter((j) => map[j] === c)
    if (want) {
      const c = fit(want)
      if (c.length) src = c[Math.floor(m(6) * Math.min(c.length, 2 + P.chop * 6))]
    } else if (chopped) {
      const c = fit(m(7) < 0.55 ? 'g' : 'h')
      if (c.length) src = c[Math.floor(m(8) * c.length)]
    } else src = (src + 2) % map.length
    // variations only touch steps the skeleton does not own
    const v = variant && !want && r(9) < 0.25 + P.chop * 0.4
    if (v) src = Math.floor(r(10) * map.length)
    const flags = {
      rat: (v || variant === 3) && r(11) < P.chop * 0.55 + (variant === 3 ? 0.2 : 0) ? pick([2, 3, 4], r(12)) : 1,
      rev: v && r(13) < P.chop * P.odd,
      gate: chopped && r(14) < P.chop * 0.6,
      drop: !want && r(15) < (1 - P.dens) * 0.45,
      down: variant === 3 && i >= 12 && h(s, ph, 16) < 0.5,
    }
    out.push([i, len, name, src % map.length, flags])
    src += len
    i += len
  }
  return out
}

// all sounds starting on step i of this bar: [sub(0..7), controls]
function step(P, bar, i) {
  const s = P.seed | 0
  const sec = P.arc ? FORM[Math.floor(bar / 8) % 4] : [1, 0, 0]
  const Q = { ...P, dens: clamp(P.dens * sec[0]), aggr: clamp(P.aggr + sec[1]) }
  const chunks = breakBar(Q, bar)
  const ev = []
  // human timing: odd 16ths late, everything a little loose (in 1/8 steps)
  const loose = Math.floor(h(s, bar, i, 20) * Q.live * 1.8)
  const late = (i % 2 ? Math.round(Q.live * 2.4) : 0) + (i % 4 ? loose : 0)
  const vel = (k) => 1 - Q.live * 0.3 * h(s, bar, i, k)
  const room = 0.03 + Q.space * 0.22
  const add = (sub, o, g) => ev.push([Math.min(7, sub), { ...o, gain: g * P.vol, clip: o.clip || 8 }])

  for (const [at, len, name, src, f] of chunks) {
    if (i < at || i >= at + len || f.drop) continue
    const lag = (at % 2 ? Math.round(Q.live * 2.4) : 0)
    const n = ATLAS[name].length
    const b = src / n, e = Math.min(1, b + (len / f.rat) / n)
    for (let k = 0; k < f.rat; k++) {
      const sp = (TEMPO / BPM[name]) * (f.down ? 1 - k * 0.12 - (at - 12) * 0.05 : 1)
      const sub = lag + Math.floor((k * len * 8) / f.rat) - (i - at) * 8
      const o = {
        s: 'am_' + name, begin: f.rev ? 1 - e : b, end: f.rev ? 1 - b : e,
        speed: f.rev ? -sp : sp, clip: (len * 8 / f.rat) * (f.gate ? 0.55 : 1.05),
        release: 0.012, cutoff: 14000 - Q.dark * 8500, hcutoff: 30, room, roomsize: 2,
        shape: Q.aggr * 0.28, shapevol: 1 - Q.aggr * 0.38,
      }
      if (sub >= 0 && sub < 8) ev.push([sub, { ...o, gain: 0.62 * vel(21 + k) * P.vol }])
    }
  }

  // reinforcement: kick and snare one-shots follow the skeleton
  const own = chunks.find((c) => c[0] === i && !c[4].drop)
  const cls = own ? ATLAS[own[2]][own[3]] : '.'
  if (cls === 'K') {
    add(late, { s: 'am_kick', n: 0, cutoff: 2400 }, 0.42 * (0.6 + Q.dens * 0.5))
    add(late, { s: 'sine', note: 29, clip: 14, attack: 0.004, decay: 0.22, sustain: 0, release: 0.05 }, 0.38)
    // distorted kick: only in its own section, never all the time
    if (sec[2] && Q.aggr > 0.45 && i < 8)
      add(late, { s: 'am_kick', n: 1, shape: 0.6, shapevol: 0.35, cutoff: 1800 }, 0.3)
  }
  if (cls === 'S' && Q.dens > 0.3)
    add(late, { s: 'am_crack', n: h(s, bar >> 3, 30) < 0.5 ? 0 : 1, cutoff: 7500, room, pan: 0.52 }, 0.24 * vel(31))
  // ghosts
  if (cls !== 'K' && cls !== 'S' && h(s, bar % 2, i, 32) < Q.live * Q.dens * 0.3)
    add(late + 1, { s: 'am_crack', n: 1, speed: 1.3, clip: 5, hcutoff: 600, pan: 0.42 }, 0.07 + h(s, bar, i, 33) * 0.06)

  // the machine: three interlocking euclid-like voices, new parts every 8 bars
  const VOICES = [['am_wood', 0.3, 2], ['am_glass', 0.16, 4], ['am_tin', 0.2, 2], ['am_iron', 0.14, 5]]
  for (let v = 0; v < 3; v++) {
    const ph = bar >> 3
    const vi = (v + Math.floor(h(s, ph, 40) * 4)) % 4
    const [name, g, num] = VOICES[vi]
    const hits = 3 + Math.floor(h(s, ph, v, 41) * 5)
    const len = pick([16, 12, 10, 14], h(s, ph, v, 42))   // polymeter
    const t = (bar * 16 + i + Math.floor(h(s, ph, v, 43) * len)) % len
    if ((t * hits) % len < hits && h(s, ph, v, t, 44) < Q.mech * (0.35 + Q.dens * 0.65)) {
      const sp = pick([0.5, 0.75, 1, 1.5], h(s, ph, v, t, 45)) * (1 - Q.dark * 0.3)
      add(v === 1 ? late : 0, { s: name, n: Math.floor(h(s, ph, v, 46) * num), speed: sp, clip: 6 + Q.space * 10,
        pan: [0.2, 0.8, 0.65][v], room: Q.space * 0.35, hcutoff: 250 }, g * vel(47 + v))
    }
  }

  // attention budget: at most ONE special event per 4 bars
  const q = bar >> 2
  if (bar % 4 === 3 && h(s, q, 50) < 0.3 + Q.odd * 0.7) {
    const kind = Math.floor(h(s, q, 51) * 4)
    if (kind === 0 && i === 10) add(0, { s: 'am_gravel', speed: -0.7, begin: 0.6, end: 0.9, clip: 48, attack: 0.25, pan: 0.3, room: 0.3 }, 0.3)
    if (kind === 1 && i >= 12) for (let k = 0; k < 4; k++)
      add(k * 2, { s: 'am_tin', n: 1, speed: 0.6 + (i - 12 + k / 4) * 0.4, clip: 3, pan: (i - 12) / 3 }, 0.1 + (i - 12) * 0.04)
    if (kind === 2 && i === 14) add(0, { s: 'am_plate', n: Math.floor(h(s, q, 52) * 3), speed: 0.35, clip: 56, room: 0.6, roomsize: 6, cutoff: 5000 - Q.dark * 3000 }, 0.32)
    if (kind === 3 && i === 8) add(0, { s: 'am_gust', speed: -0.4, clip: 64, attack: 0.7, room: 0.5 }, 0.22 + Q.odd * 0.1)
  }
  return ev
}

// ---- engine -----------------------------------------------------------
const KEYS = { seed, dark, aggr, live, chop, dens, mech, odd, space, arc, vol }
let acc = signal(() => ({}))
for (const k of Object.keys(KEYS)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(KEYS[k])
const grid = m('1*16').withHap((hap) => {
  const b = hap.whole.begin.valueOf()
  const bar = Math.floor(b + 1e-9)
  return hap.withValue(() => ({ bar, i: Math.round((b - bar) * 16) }))
})

$: grid.fmap(({ bar, i }) => (P) => {
  const ev = step(P, bar, i)
  if (!ev.length) return silence
  return stack(...ev.map(([sub, o]) => fastcat(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k === sub ? pure(o) : silence)))))
}).appLeft(acc).squeezeJoin()
