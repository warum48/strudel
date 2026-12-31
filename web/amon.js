// AMON MACHINE: generative drums, bass and harmony in an 8-scene story.
//   $: amon({ label: 'amon.machine', vol: slider(0.8, 0, 1.3, 0.01) })
// Engine = track amon-machine-v06. planBar() is shared by sound and visualizer.
import { labelParams } from './param-labels.js';

import { readActiveHarmony, stepsForMode } from './harmony-bus.js'

let TEMPO = 92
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
  newday: 'K.K.g.h.g.Kg..hgK.K.S.h.g.Kg..hK',
  riffin: 'S...S.gg.hK.S.hgK...S.hg.hK.S.Kh',
  sport: 'K.K.g.h.h.K.g..K',
  squib: 'K.KKS.hhhhK.S.h.K.gKS.h.hSK.S.h.',
  think: 'K.hhS.hghg.hS.hh',
}
const BPM = { newday: 95.7, action: 100.9, amen: 137.9, apache: 115.5, do: 122.1, eeloil: 116.8, funkydrummer: 103.1, impeach: 95.8, movement: 123.1, neworleans: 116.4, riffin: 112.1, sport: 120.3, squib: 111.5, think: 114.4 }
const DARKPOOL = ['squib', 'impeach', 'newday', 'amen']
const OPENPOOL = ['amen', 'funkydrummer', 'impeach', 'squib']
// audition: brk = 1..N locks one break, 0 = auto from the clean pools
const AUDIT = ['amen', 'funkydrummer', 'impeach', 'squib', 'newday', 'think', 'riffin', 'apache', 'action', 'neworleans', 'sport', 'do', 'eeloil', 'movement']

const h = (...a) => {
  let x = 2166136261
  for (const v of a) { x = Math.imul(x ^ (v | 0), 16777619); x ^= x >>> 13 }
  x = Math.imul(x ^ (x >>> 15), 2246822519)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length]
const clamp = (x) => Math.max(0, Math.min(1, x))

// story: [name, bars, density, aggression add, distorted kick, bass role]
// bass role: 0 intro, 1 groove, 2 hot, 3 breakdown
const SCENES = [
  ['DUST', 8, 0.4, -0.2, 0, 0], ['ROOTS', 8, 0.75, -0.1, 0, 0],
  ['CRAWL', 16, 1, 0, 0, 1], ['SWARM', 8, 1.15, 0.15, 0, 1],
  ['GLASS', 16, 0.45, -0.2, 0, 3], ['BEAST', 16, 1.2, 0.3, 1, 2],
  ['SHATTER', 16, 1.3, 0.2, 0, 2], ['TAIL', 8, 0.35, -0.25, 0, 3],
]
const sceneAt = (P, bar) => {
  if (!P.arc) return { k: 2, pos: bar % 16, len: 16, next: 2, v: ['HOLD', 16, 1, 0, 0, 1] }
  let k = (P.part | 0) - 1, pos
  if (k >= 0) pos = bar % SCENES[k][1]
  else for (k = 0, pos = bar % 96; pos >= SCENES[k][1]; k++) pos -= SCENES[k][1]
  return { k, pos, len: SCENES[k][1], next: (P.part | 0) ? k : (k + 1) % 8, v: SCENES[k] }
}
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
  const pool = P.pool ? AUDIT : P.dark > 0.5 ? DARKPOOL : OPENPOOL
  const lock = AUDIT[(P.brk | 0) - 1]
  const A = lock || pick(pool, h(s, world, 1)), B = lock || pick(pool, h(s, world, 2))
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

// own harmony: low root that drifts by colour steps, never a dominant cadence
function ownHarmony(P, bar) {
  const s = P.seed | 0
  const root = 26 + Math.floor(h(s, 80) * 6)
  const shift = [0, 0, 0, P.dark > 0.8 ? 1 : 3, 0, -2, 0, 0][(bar >> 2) % 8]
  return { root: root + shift, scale: P.dark > 0.8 ? [0, 1, 3, 5, 7, 8, 10] : [0, 2, 3, 5, 7, 9, 10] }
}

// one bar of bass: { style, root, notes: [step, len, semitones] }
function bassBar(P, bar, chunks, H) {
  const s = P.seed | 0
  const ph = bar >> 3, sec = sceneAt(P, bar).v[5]
  const own = ownHarmony(P, bar)
  const root = H ? 26 + ((H.root % 12) + 10) % 12 : own.root
  const scale = H ? H.scale : own.scale
  const styles = ['pluck', 'pluck', 'reese', 'stabs', 'anchor']
  let style = styles[Math.floor(h(s, ph >> 1, 81) * 5)]
  if (sec === 0 || sec === 3) style = 'anchor'
  if (sec === 2 && P.aggr > 0.35) style = h(s, ph, 82) < 0.6 ? 'reese' : 'stabs'
  // double bass: intro and breakdown, plus some groove phrases; never in the hot part
  if ((P.upbass | 0) === 1 || ((P.upbass | 0) === 0 && (sec === 0 || sec === 3 || (sec === 1 && h(s, ph >> 2, 85) < 0.6))))
    style = 'upright'
  const kicks = []
  for (const [at, len, name, src, f] of chunks)
    if (!f.drop && ATLAS[name][src] === 'K') kicks.push(at)
  // A bars repeat; only bars 4 and 8 of the phrase answer differently
  const v = bar % 4 === 3 ? 1 : 0
  const on = new Set([0])
  if (style !== 'reese') kicks.forEach((k) => on.add(k))
  const extra = style === 'upright' ? 0.3 : style === 'anchor' ? 0.06 : style === 'reese' ? 0.08 : 0.22
  for (let i = 2; i < 16; i++) {
    const weight = i % 4 === 2 || i % 8 === 7 ? 1 : i % 2 ? 0.45 : 0.6
    if (h(s, ph >> 1, i, v, 83) < extra * weight * (0.3 + P.move * 1.6)) on.add(i)
  }
  const at = [...on].sort((a, b) => a - b)
  const end = bar % 8 === 7 ? 12 : 16          // leave room for the fill
  const colour = [0, 0, 0, 12, scale[2], scale[6] || 10, scale[1], 7]
  const notes = []
  at.forEach((step, k) => {
    if (step >= end) return
    let len = (at[k + 1] === undefined ? end : Math.min(at[k + 1], end)) - step
    if (style === 'stabs') len = Math.min(len, 1.5)
    if (style === 'pluck') len = Math.min(len, 3)
    if (style === 'upright') len = Math.min(len, 6)
    const deg = step === 0 || style === 'anchor' ? 0
      : colour[Math.floor(h(s, ph >> 1, step, v, 84) * (2 + P.move * 6))]
    notes.push([step, len, deg])
  })
  return { style, root, notes }
}

function bassVoice(P, B, note, bar) {
  const [step, len, deg] = note
  const n = B.root + deg, clip = len * 8 * 0.92, out = []
  const g = P.bass * P.vol, dk = clamp(P.dark)
  const base = { orbit: 3, clip, release: 0.04 }
  if (B.style === 'upright') {
    // real samples carry the note; a quiet sine only adds weight
    const pitch = n < 28 ? n + 12 : n
    out.push({ ...base, s: 'gm_acoustic_bass', note: pitch, release: 0.09, cutoff: 3200 - dk * 1400, room: 0.05 + P.space * 0.08, gain: 0.85 * g * (step % 4 ? 0.8 : 1) })
    out.push({ ...base, s: 'sine', note: n, attack: 0.015, decay: 0.25, sustain: 0.4, gain: 0.16 * g })
    return out
  }
  out.push({ ...base, s: 'sine', note: n, attack: 0.012, decay: 0.3, sustain: B.style === 'stabs' ? 0.3 : 0.85, gain: 0.42 * g })
  if (B.style === 'pluck')
    out.push({ ...base, s: 'sawtooth', note: n + 12, cutoff: 260 + (1 - dk) * 300, lpenv: 2.6, lpa: 0.002, lpd: 0.13, lps: 0, resonance: 6, attack: 0.003, decay: 0.22, sustain: 0.15, gain: 0.2 * g })
  if (B.style === 'reese') {
    const open = 0.5 + 0.5 * Math.sin((bar + step / 16) * 0.8)
    for (const d of [-0.11, 0.13])
      out.push({ ...base, s: 'sawtooth', note: n + 12 + d, cutoff: 220 + open * (250 + P.aggr * 650), resonance: 4, attack: 0.02, sustain: 1, hcutoff: 70, shape: P.aggr * 0.35, shapevol: 1 - P.aggr * 0.45, pan: d < 0 ? 0.38 : 0.62, gain: 0.1 * g })
  }
  if (B.style === 'stabs')
    out.push({ ...base, s: 'square', note: n + 12, cutoff: 480 + P.aggr * 700, resonance: 8, attack: 0.003, decay: 0.09, sustain: 0.2, shape: P.aggr * 0.4, shapevol: 1 - P.aggr * 0.5, gain: 0.13 * g })
  return out
}

// ---- harmony ----------------------------------------------------------
// open voicings above the bar root; notes outside the scale are snapped down,
// anything a semitone or tritone away from a kept note is dropped
const SHAPES = [[3, 10, 14], [0, 7, 14], [5, 10, 15], [7, 14, 17], [10, 15, 19], [0, 5, 10]]
// what plays in each scene: DUST ROOTS CRAWL SWARM GLASS BEAST SHATTER TAIL
const LAYER = ['dark', 'dark', 'stab', 'dark', 'glass', 'stab', 'dark', 'glass']

function chordFor(P, bar, H) {
  const s = P.seed | 0
  const own = ownHarmony(P, bar)
  const root = H ? 26 + ((H.root % 12) + 10) % 12 : own.root
  const scale = H ? H.scale : own.scale
  const shape = SHAPES[Math.floor(h(s, bar >> 2, 110) * SHAPES.length)]
  const notes = []
  for (let iv of shape) {
    while (!scale.includes(iv % 12) && iv > 0) iv--
    let n = root + 24 + iv
    while (n > 72) n -= 12
    if (!notes.some((m) => [0, 1, 6, 11].includes(Math.abs(m - n) % 12))) notes.push(n)
  }
  return notes.sort((a, b) => a - b)
}

function harmonyStep(P, bar, i, H, S) {
  if (!P.harm) return []
  const s = P.seed | 0, out = []
  const layer = P.arc ? LAYER[S.k] : 'dark'
  const g = P.harm * P.vol, dk = clamp(P.dark)
  const base = { orbit: 5, room: 0.2 + P.space * 0.3, roomsize: 4 }
  if (layer !== 'stab' && bar % 4 === 0 && i === 0) {
    // one pad chord per 4 bars, released before the next one arrives
    const notes = chordFor(P, bar, H)
    notes.forEach((n, k) => {
      const tone = layer === 'glass'
        ? { s: 'triangle', cutoff: 3200 - dk * 1200, gain: 0.085 * g }
        : { s: 'supersaw', unison: 3, detune: 0.14, spread: 0.7, cutoff: 1500 - dk * 750 + P.aggr * 300, resonance: 2, gain: 0.07 * g }
      out.push({ ...base, ...tone, note: n, clip: 8 * 62, attack: 1.1, decay: 0.5, sustain: 0.8, release: 0.45, hcutoff: 220, pan: 0.3 + k * 0.2 })
    })
  }
  if (layer === 'glass' && bar % 4 >= 2 && h(s, bar >> 3, 111) < 0.75) {
    // sparse vibraphone arpeggio, up and back, a single note at a time
    const notes = chordFor(P, bar, H)
    const at = [0, 3, 6, 10, 13].indexOf(i)
    if (at >= 0 && notes.length) {
      const order = [0, 1, 2, 1, 0]
      out.push({ ...base, s: 'gm_vibraphone', note: notes[order[at] % notes.length] + 12, clip: 8 * 2.6, release: 0.2, gain: 0.3 * g * (at ? 0.8 : 1) })
    }
  }
  if (layer === 'stab') {
    // short electric piano chords, at most three a bar, rhythm repeats by phrase
    const hits = [[3, 11], [6], [2, 7, 14], [10], [3, 14]][Math.floor(h(s, bar >> 3, bar % 2, 112) * 5)]
    if (hits.includes(i)) chordFor(P, bar, H).forEach((n, k) =>
      out.push({ ...base, s: 'gm_epiano1', note: n, clip: 8 * 1.3, release: 0.12, cutoff: 2600 - dk * 1200, hcutoff: 200, pan: 0.38 + k * 0.12, gain: 0.32 * g * (i === hits[0] ? 1 : 0.7) }))
  }
  return out
}

// all sounds starting on step i of this bar: [sub(0..7), controls]
function step(P, bar, i) {
  const s = P.seed | 0
  const S = sceneAt(P, bar), sec = [S.v[2], S.v[3], S.v[4]]
  const lastBar = S.pos === S.len - 1
  // before a drop the drums cut out; before a breakdown the tape slows down
  const cut = lastBar && i >= 12 && (S.next === 5 || S.next === 6 || S.next === 2)
  const stop = lastBar && i >= 12 && (S.next === 4 || S.next === 7)
  const Q = { ...P, dens: clamp(P.dens * sec[0]), aggr: clamp(P.aggr + sec[1]) }
  const chunks = breakBar(Q, bar)
  const ev = []
  const B = bassBar(Q, bar, chunks, P.harmony)
  const bn = P.bass > 0 ? B.notes.find((x) => x[0] === i) : null
  // human timing: odd 16ths late, everything a little loose (in 1/8 steps)
  const loose = Math.floor(h(s, bar, i, 20) * Q.live * 1.8)
  const late = (i % 2 ? Math.round(Q.live * 2.4) : 0) + (i % 4 ? loose : 0)
  const vel = (k) => 1 - Q.live * 0.3 * h(s, bar, i, k)
  const room = 0.03 + Q.space * 0.22
  const dk = clamp(Q.dark), deep = clamp(Q.dark - 1)
  const tune = 1 - deep * 0.2
  const add = (sub, o, g) => ev.push([Math.min(7, sub),
    { ...o, ...(o.roomsize >= 5 ? { orbit: 4, roomsize: 7 } : {}), gain: g * P.vol, clip: o.clip || 8 }])

  for (const [at, len, name, src, f] of cut ? [] : chunks) {
    if (i < at || i >= at + len || f.drop) continue
    const lag = (at % 2 ? Math.round(Q.live * 2.4) : 0)
    const n = ATLAS[name].length
    const b = src / n, e = Math.min(1, b + ((len / f.rat) * tune) / n)
    for (let k = 0; k < f.rat; k++) {
      const sp = (TEMPO / BPM[name]) * tune * (f.down ? 1 - k * 0.12 - (at - 12) * 0.05 : 1) * (stop ? 1 - (i - 11) * 0.13 : 1)
      const sub = lag + Math.floor((k * len * 8) / f.rat) - (i - at) * 8
      const o = {
        s: 'am_' + name, begin: f.rev ? 1 - e : b, end: f.rev ? 1 - b : e,
        speed: f.rev ? -sp : sp, clip: (len * 8 / f.rat) * (f.gate ? 0.55 : 1.05),
        release: 0.012, cutoff: 14000 - dk * 8500 - deep * 2300, hcutoff: P.bass > 0 ? 75 : 30, room, roomsize: 2,
        shape: Q.aggr * 0.28, shapevol: 1 - Q.aggr * 0.38,
      }
      if (sub >= 0 && sub < 8) ev.push([sub, { ...o, gain: 0.62 * vel(21 + k) * P.vol }])
    }
  }

  // reinforcement: kick and snare one-shots follow the skeleton
  const own = chunks.find((c) => c[0] === i && !c[4].drop)
  const cls = own && !cut ? ATLAS[own[2]][own[3]] : '.'
  if (cls === 'K') {
    add(late, { s: 'am_kick', n: 0, cutoff: 2400 }, 0.42 * (0.6 + Q.dens * 0.5))
    if (!bn) add(late, { s: 'sine', note: B.root, clip: 14, attack: 0.004, decay: 0.22, sustain: 0, release: 0.05 }, 0.38)
    // distorted kick: only in its own section, never all the time
    if (sec[2] && Q.aggr > 0.45 && i < 8)
      add(late, { s: 'am_kick', n: 1, shape: 0.6, shapevol: 0.35, cutoff: 1800 }, 0.37)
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
      const sp = pick([0.5, 0.75, 1, 1.5], h(s, ph, v, t, 45)) * (1 - dk * 0.3 - deep * 0.2)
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
    if (kind === 2 && i === 14) add(0, { s: 'am_plate', n: Math.floor(h(s, q, 52) * 3), speed: 0.35, clip: 56, room: 0.6, roomsize: 6, cutoff: 5000 - dk * 3000 - deep * 800 }, 0.32)
    if (kind === 3 && i === 8) add(0, { s: 'am_gust', speed: -0.4, clip: 64, attack: 0.7, room: 0.5 }, 0.22 + Q.odd * 0.1)
  }
  // bass goes last in time order; sine and body share one start
  if (bn) for (const o of bassVoice(Q, B, bn, bar)) ev.push([0, o])

  for (const o of harmonyStep(Q, bar, i, P.harmony, S)) ev.push([0, o])

  // ---- story: transitions and depth -----------------------------------
  // suck-in: a reversed tail that swells into the next scene
  if (lastBar && i === 10)
    add(0, { s: S.next >= 4 ? 'am_plate' : 'am_gravel', n: 0, speed: -0.6 * tune, clip: 48, attack: 0.55, release: 0.03, room: 0.25 }, 0.26)
  if (S.pos === 0 && i === 0 && bar > 0)
    add(0, { s: 'am_plate', n: 2, speed: 0.45 * tune, clip: 48, room: 0.55, roomsize: 7, cutoff: 4500 - dk * 1800 }, S.k === 5 || S.k === 6 ? 0.34 : 0.18)
  // grain cloud: crumbs of the current break, repitched and scattered
  if ((S.k === 0 || S.k === 4 || S.k === 7) && h(s, bar, i, 90) < 0.16 + Q.odd * 0.3) {
    const name = chunks[0][2], n = ATLAS[name].length
    const at = Math.floor(h(s, bar >> 2, 91) * n) / n     // one source per 4 bars
    const sp = pick([0.5, 0.75, 1, 1.5, 2], h(s, bar, i, 92)) * tune
    for (let k = 0; k < 3; k++)
      add(k * 2 + 1, { s: 'am_' + name, begin: at, end: at + 0.18 / n, speed: (h(s, i, k, 93) < 0.3 ? -sp : sp), clip: 2, attack: 0.004, release: 0.03, hcutoff: 500, pan: h(s, bar, i, k, 94), room: 0.5, roomsize: 7 }, 0.2)
  }
  // far field: quiet muffled objects a long way off
  if (h(s, bar, i, 95) < Q.space * 0.07)
    add(Math.floor(h(s, bar, i, 96) * 8), {
      ...pick([{ s: 'am_iron', n: 3, speed: 0.4 }, { s: 'am_wood', n: 1, speed: 0.5 }, { s: 'am_glass', n: 2, speed: 0.7 }, { s: 'am_tin', n: 0, speed: -0.45 }], h(s, bar, i, 97)),
      clip: 20, cutoff: 1300 + Q.space * 800, hcutoff: 200, pan: h(s, bar, i, 98), room: 0.8, roomsize: 7 }, 0.12)
  // stutter: the machine jams on one slice, pitch climbing
  if ((S.k === 5 || S.k === 6) && bar % 4 === 1 && i === 14 && h(s, bar, 99) < Q.chop * 0.8) {
    const name = chunks[0][2], n = ATLAS[name].length
    for (let k = 0; k < 6; k++)
      add(k, { s: 'am_' + name, begin: 4 / n, end: 5 / n, speed: (TEMPO / BPM[name]) * (1 + k * 0.09), clip: 1.4, release: 0.008, pan: k % 2 ? 0.3 : 0.7 }, 0.34)
  }

  // ---- fills: last bar of every 8, three kinds -----------------------
  if (bar % 8 === 7 && i >= 8) {
    const kind = Math.floor(h(s, bar, 60) * 3), x = (i - 8) / 8
    if (kind === 0 && h(s, bar, i, 61) < 0.35 + Q.dens * 0.5)   // tom run falling
      add(late, { s: 'am_toms', n: Math.floor(x * 3.99), speed: (1.1 - x * 0.45) * tune, clip: 10, pan: 0.25 + x * 0.5, room }, 0.2 + x * 0.14)
    if (kind === 1 && (i * 5) % 16 < 5 + Q.aggr * 4)            // rim machine
      add(0, { s: 'am_rim', speed: (0.8 + x * 0.9) * tune, clip: 4, pan: i % 4 ? 0.7 : 0.3 }, 0.22)
    if (kind === 2 && i >= 12)                                  // glitch burst
      for (let k = 0; k < 4; k++) add(k * 2, { s: 'am_bit', n: Math.floor(h(s, bar, i, k) * 5), speed: (h(s, bar, k, 62) < 0.3 ? -1 : 1) * tune, clip: 2, pan: h(s, i, k, 63) }, 0.17)
  }
  // off-grid accent: one odd hit somewhere in two bars
  const two = bar >> 1
  if ((bar & 1) === Math.floor(h(s, two, 64) * 2) && i === [3, 6, 7, 11, 14, 15][Math.floor(h(s, two, 65) * 6)] && h(s, two, 66) < Q.odd * 0.9)
    add(2, pick([{ s: 'am_iron', n: 2, speed: 1.6 * tune, clip: 4 }, { s: 'am_rim', speed: 0.45, clip: 14, room: 0.4 }, { s: 'am_tin', n: 2, speed: -0.8, clip: 8 }], h(s, two, 67)), 0.24)

  // ---- dark layer ----------------------------------------------------
  const ph = bar >> 3
  // crumbs: tiny broken electronics
  if (h(s, ph, i, 70) < (dk - 0.4) * Q.mech * 0.45 && cls !== 'S')
    add(late + 3, { s: 'am_bit', n: Math.floor(h(s, bar % 4, i, 71) * 5), speed: pick([-1, 0.5, 1, 2], h(s, bar % 4, i, 72)) * tune, clip: 2.5, hcutoff: 900, pan: h(s, bar, i, 73) }, 0.11)
  // noise pipes: narrow tuned noise, a gear rhythm
  if (dk > 0.6 && (((bar % 2) * 16 + i) * 3) % 16 < 3 && h(s, ph, 74) < 0.55)
    add(0, { s: 'white', bandf: pick([520, 780, 1170, 1560], h(s, ph, i, 75)), bandq: 14, attack: 0.003, decay: 0.09, sustain: 0, release: 0.04, clip: 10, pan: i % 2 ? 0.15 : 0.85, room: Q.space * 0.3 }, 0.55 * dk)
  // press: hydraulic low impact at the head of a phrase
  if (bar % 4 === 0 && i === 0 && dk > 0.5) {
    add(0, { s: 'sine', note: B.root, penv: 22, pdecay: 0.3, panchor: 0, attack: 0.002, decay: 0.9, sustain: 0, release: 0.1, clip: 64 }, 0.2 + deep * 0.16)
    add(0, { s: 'am_slab', n: Math.floor(h(s, bar, 76) * 3), speed: 0.55 * tune, clip: 48, cutoff: 2600, room: 0.45, roomsize: 6 }, 0.14 + deep * 0.14)
  }
  // ambush: boom + metal where nobody waits for it
  if (dk > 0.7 && h(s, bar, 77) < Q.odd * 0.2 && i === 5 + Math.floor(h(s, bar, 78) * 9)) {
    add(0, { s: 'sine', note: 23, penv: 30, pdecay: 0.12, panchor: 0, decay: 0.7, sustain: 0, clip: 32 }, 0.34)
    add(0, { s: 'am_plate', n: 1, speed: 0.5 * tune, clip: 24, room: 0.6, roomsize: 7, pan: 0.6 }, 0.26)
  }
  // power-down and swarm live in the basement
  if (deep > 0 && bar % 8 === 3 && i === 12 && h(s, ph, 79) < 0.6)
    add(0, { s: 'sawtooth', note: 47, penv: -24, pattack: 1.2, panchor: 0, attack: 0.02, sustain: 0.8, release: 0.2, clip: 40, cutoff: 1500, room: 0.5 }, 0.1 * deep)
  if (deep > 0 && bar % 4 === 2 && i % 8 === 0)
    add(0, { s: 'am_bug', n: (i >> 3) % 2, speed: 0.5, clip: 56, attack: 0.3, release: 0.4, pan: i ? 0.9 : 0.1 }, 0.1 * deep)
  // heavy kick: quiet, downbeats only, every other bar of the hot section
  if (sec[2] && dk > 0.8 && Q.aggr > 0.55 && bar % 2 === 0 && (i === 0 || i === 10))
    add(late, { s: 'am_hard', cutoff: 3000, clip: 12 }, 0.245)
  return ev
}


export const PARTS = ['AUTO (story)', 'DUST - intro', 'ROOTS', 'CRAWL - groove', 'SWARM', 'GLASS - break', 'BEAST - heavy', 'SHATTER - peak', 'TAIL - outro', 'HOLD groove']
export const LANES = ['kick', 'dist', 'snare', 'brk', 'perc', 'fx', 'bass', 'pad', 'piano', 'vibe']
const P_ = (key, def, min = 0, max = 1, step = 0.01, options, label) => ({ key, def, min, max, step, ...(options ? { options } : {}), ...(label ? { label } : {}) })
const V = (lane, label) => P_(lane + '_vol', 1, 0, 2, 0.01, null, label)
export const AMON_PARAMS = labelParams([
  P_('vol', 0.8, 0, 1.3),
  P_('part', 0, 0, 9, 1, PARTS, 'scene'), P_('seed', 7, 0, 999, 1),
  P_('dark', 1.2, 0, 2), P_('aggr', 0.4), P_('live', 0.5), P_('chop', 0.45), P_('dens', 0.6),
  P_('mech', 0.45), P_('odd', 0.35), P_('space', 0.35), P_('move', 0.5, 0, 1, 0.01, null, 'bass move'),
  P_('upbass', 0, 0, 2, 1, ['Auto', 'Double bass only', 'Synth only'], 'bass type'),
  P_('pool', 0, 0, 1, 1, ['Clean drums', 'All breaks'], 'break pool'),
  P_('brk', 0, 0, 14, 1, ['Auto', ...AUDIT], 'break lock'),
  V('kick', 'kick'), V('dist', 'dist kick'), V('snare', 'snare'), V('brk', 'breaks'), V('perc', 'machine perc'),
  V('fx', 'fx'), V('bass', 'bass'), V('pad', 'pad'), V('piano', 'e-piano'), V('vibe', 'vibraphone'),
])
const DEFAULTS = Object.fromEntries(AMON_PARAMS.map((p) => [p.key, p.def]))

const laneOf = (o) => {
  if (o.orbit === 3) return 'bass'
  if (o.orbit === 5) return o.s === 'gm_vibraphone' ? 'vibe' : o.s === 'gm_epiano1' ? 'piano' : 'pad'
  if (o.s === 'am_hard' || (o.s === 'am_kick' && o.shape)) return 'dist'
  if (o.s === 'am_kick' || (o.s === 'sine' && !o.penv)) return 'kick'
  if (o.s === 'am_crack') return 'snare'
  if (/^am_(wood|glass|tin|iron|bit|rim|toms)$/.test(o.s)) return 'perc'
  if (BPM[String(o.s).slice(3)]) return 'brk'
  return 'fx'
}

export function planBar(Pin = {}, bar = 0, harmony = null, bpm = 92) {
  const C = { ...DEFAULTS, ...Pin }
  const part = Math.round(C.part)
  const P = { ...C, seed: Math.round(C.seed), brk: Math.round(C.brk), pool: Math.round(C.pool), upbass: Math.round(C.upbass),
    arc: part === 9 ? 0 : 1, part: part === 9 ? 0 : part, harm: 1, bass: C.bass_vol, harmony }
  TEMPO = bpm
  const steps = []
  for (let i = 0; i < 16; i++) {
    const evs = []
    for (const [sub, o] of step(P, bar, i)) {
      const lane = laneOf(o)
      const gain = lane === 'bass' ? o.gain : o.gain * C[lane + '_vol']
      if (gain > 0.0005) evs.push({ sub, lane, o: { ...o, gain } })
    }
    steps.push(evs)
  }
  const S = sceneAt(P, bar)
  return { steps, scene: { k: S.k, pos: S.pos, len: S.len, next: S.next, name: S.v[0] }, hold: part === 9, loop: part > 0 && part < 9, brk: breakBar(P, bar)[0]?.[2] }
}

export function makeAmon({ core, mini }) {
  const { pure, stack, silence, signal } = core
  const m = mini.m || mini.mini
  const asPat = (o, k) => {
    const v = o[k]
    if (v == null) return pure(DEFAULTS[k])
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  const hostBpm = (o) => {
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    return Number(o.bpm) || (cps ? cps * 240 : 92)
  }
  const harmonyAt = (bar) => {
    const st = readActiveHarmony(bar)
    if (!st || !st.key) return null
    const root = st.chord ? st.chord.root : st.key.root
    return { root, scale: stepsForMode(st.key.mode).map((x) => (x + st.key.root - root + 24) % 12).sort((a, b) => a - b) }
  }
  const amon = (opts = {}) => {
    const keys = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, asPat(opts, k)]))
    const at = (k, t) => {
      const x = Number(keys[k].queryArc(t, t + 1e-4)[0]?.value)
      return Number.isFinite(x) ? x : DEFAULTS[k]
    }
    // one plan per bar: knob changes land on the next bar
    let cacheBar = NaN, plan = null
    const planAt = (bar) => {
      if (bar !== cacheBar) {
        const P = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, at(k, bar)]))
        plan = planBar(P, bar, harmonyAt(bar), hostBpm(opts))
        cacheBar = bar
      }
      return plan
    }
    const grid = m('1*16').withHap((hap) => {
      const b = hap.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return hap.withValue(() => ({ bar, i: Math.round((b - bar) * 16) }))
    })
    const slot = ({ bar, i }) => {
      const evs = planAt(bar).steps[i].map(({ sub, o }) => pure(o).compress(sub / 8, (sub + 1) / 8))
      return evs.length ? stack(...evs) : silence
    }
    return grid.fmap(slot).squeezeJoin().label(String(opts.label || 'amon.machine'))
  }
  amon.params = AMON_PARAMS
  return amon
}
