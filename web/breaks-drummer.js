// BREAKS DRUMMER for the STRUDEX panel.
//
// Breaks only - no 909, no synth drums. The chosen break is cut into 16 slices
// per source bar and those slices are re-ordered by a pattern brain:
//
//   straight / broken / roll / stutter / micro / half / skip / reverse / push
//
// Every slice is tempo-fitted with unit:'c' + speed, so a 4-bar Amen, a 1-bar
// Think and a 2-bar Apache all sit on the host tempo. Density thins the break
// by priority (never by dice), variation swaps the order on phrase bars, chaos
// adds ratchets / skips / reverse, fill runs the last bar of 8. Distortion,
// bit-crush, filter and room are applied per slice.
//
//   $: breaksDrummer({
//     label: 'breaks.drums',
//     vol: slider(0.9, 0, 1.5, 0.01),
//     brk: slider(1, 0, 8, 1),          // 0 apache ... 8 breaks125:0
//     mode: slider(1, 0, 8, 1),         // 0 straight ... 8 push
//     dens: slider(1, 0, 1, 0.005),
//     chaos: slider(0.15, 0, 1, 0.005),
//     // ...see BREAKS_DRUMMER_PARAMS
//   })
//
// Break facts (measured in web/jungle-drummer.js from the real files):
//   apache 2 bars | amen 4 | think 1 | movement 2 | breaks125:1 1 |
//   eeloil 2 | neworleans 2 | squib 2 | breaks125:0 1
// The 9 breaks are exactly the breakSel list of bigbeat/03-acid-breaks-v3.
// planBar(P, bar) is pure and exported so a visualiser can draw the slices.

import { labelParams } from './param-labels.js';

import { clamp, hash5 } from './pure.js'

const GRID = 32 // 32nd-note steps
const HEAD = 0.4 // static headroom; the final peak is checked with `npm run render`

// The shape waveshaper has a big make-up gain: uncompensated, drive=1 was
// ~+16 dB RMS. These points were measured on the amen loop; shapevol trims the
// shaper output so the knob only adds distortion, not loudness.
const DRIVE_COMP = [[0, 1], [0.15, 0.77], [0.3, 0.58], [0.5, 0.4], [0.75, 0.22], [1, 0.052]]
const driveComp = (x) => {
  for (let i = 1; i < DRIVE_COMP.length; i++) {
    const [b, gb] = DRIVE_COMP[i]
    if (x <= b) {
      const [a, ga] = DRIVE_COMP[i - 1]
      return ga + (gb - ga) * ((x - a) / (b - a))
    }
  }
  return DRIVE_COMP[DRIVE_COMP.length - 1][1]
}

// ------------------------------------------------------------ breaks
// `bars` is the loop length; a slice is 1/16 of one source bar.
export const BREAKS = [
  { id: 'apache', s: 'apache', bars: 2, bpm: 115.5 },
  { id: 'amen', s: 'amen', bars: 4, bpm: 137.9 },
  { id: 'think', s: 'think', bars: 1, bpm: 114.4 },
  { id: 'movement', s: 'movement', bars: 2, bpm: 123.1 },
  { id: 'breaks125_1', s: 'breaks125', n: 1, bars: 1, bpm: 123.8 },
  { id: 'eeloil', s: 'eeloil', bars: 2, bpm: 116.8 },
  { id: 'neworleans', s: 'neworleans', bars: 2, bpm: 116.4 },
  { id: 'squib', s: 'squib', bars: 2, bpm: 111.5 },
  { id: 'breaks125_0', s: 'breaks125', n: 0, bars: 1, bpm: 128.3 },
]

// Names a track's UI switch or a hand-written call may use.
export const BREAK_ALIASES = {
  apache: 0,
  amen: 1,
  think: 2,
  movement: 3,
  'b125:1': 4,
  'breaks125:1': 4,
  breaks125_1: 4,
  eeloil: 5,
  'n.orl': 6,
  neworleans: 6,
  squib: 7,
  'b125:0': 8,
  'breaks125:0': 8,
  breaks125_0: 8,
}

// ------------------------------------------------------------ order maps
const ID16 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
export const MODES = [
  { id: 'straight', map: ID16 },
  { id: 'broken', map: [0, 2, 3, 1, 5, 7, 6, 4, 8, 10, 11, 9, 12, 14, 15, 13] },
  { id: 'roll', map: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 12, 13] },
  { id: 'stutter', map: [0, 0, 2, 2, 3, 3, 5, 5, 6, 6, 8, 8, 9, 9, 11, 11] },
  { id: 'micro', map: ID16, micro: true },
  { id: 'half', map: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7] },
  { id: 'skip', map: [0, -1, 2, 3, 4, -1, 6, 7, 8, -1, 10, 3, 12, 13, 14, 15] },
  { id: 'reverse', map: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] },
  { id: 'push', map: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 6, 7, 12, 13, 14, 15] },
]
export const MODE_ALIASES = Object.fromEntries(MODES.map((m, i) => [m.id, i]))

// thinning order: which of the 16 slices survive first at low density
const BRK_ORDER = [0, 4, 12, 8, 10, 2, 6, 14, 11, 13, 9, 5, 7, 15, 1, 3]
const BRK_RANK = (() => { const r = new Array(16); BRK_ORDER.forEach((st, k) => { r[st] = k }); return r })()

// ------------------------------------------------------------ params
export const BREAKS_DRUMMER_PARAMS = labelParams([
  { key: 'vol', def: 0.9, min: 0, max: 1.5, step: 0.01 },
  { key: 'brk', def: 1, min: 0, max: BREAKS.length - 1, step: 1 },
  { key: 'mode', def: 1, min: 0, max: MODES.length - 1, step: 1 },
  { key: 'dens', def: 1, min: 0, max: 1, step: 0.005 },
  { key: 'chaos', def: 0.15, min: 0, max: 1, step: 0.005 },
  { key: 'var', def: 0.3, min: 0, max: 1, step: 0.005 },
  { key: 'fill', def: 0.35, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'micro', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'rate', def: 1, min: 0.5, max: 2, step: 0.01 },
  { key: 'pitch', def: 0, min: -12, max: 12, step: 0.5 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'lpf', def: 16000, min: 50, max: 20000, step: 10 },
  { key: 'hpf', def: 70, min: 50, max: 4000, step: 10 },
  { key: 'drive', def: 0.15, min: 0, max: 1, step: 0.005 },
  { key: 'crush', def: 16, min: 1, max: 16, step: 0.5 },
  { key: 'rev', def: 0.06, min: 0, max: 1, step: 0.005 },
  { key: 'gate', def: 1, min: 0.25, max: 3, step: 0.01 },
  { key: 'room', def: 0.1, min: 0, max: 1, step: 0.01 },
  { key: 'rev_size', def: 2, min: 1, max: 8, step: 0.5 },
  { key: 'width', def: 0.4, min: 0, max: 1, step: 0.005 },
])
export const DEFAULTS = Object.fromEntries(BREAKS_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

// Slider presets offered by the Slice Brain select. `mid` is the default
// balance; `start` is the sparse, micro-heavy, filtered-down starting point.
export const BREAKS_DRUMMER_PRESETS = {
  mid: { ...DEFAULTS },
  start: {
    vol: 0.9,
    brk: 0,
    mode: 4,
    dens: 1,
    chaos: 0,
    var: 0,
    fill: 0.115,
    swing: 0.245,
    micro: 0.2,
    rate: 1,
    pitch: 0,
    seed: 7,
    lpf: 50,
    hpf: 50,
    drive: 0.15,
    crush: 16,
    rev: 0.06,
    gate: 1,
    room: 0.1,
    rev_size: 2,
    width: 0.4,
  },
}

// ------------------------------------------------------------ planner
// One entry per 32nd step: hits = [{ kind, id, vel, slot, subs, dur, ratchet,
// events: layersPerSub }]. The whole break comes from one sample.
export function planBar(Pin, bar, v = {}, salt = 0, stepS = 240 / 172 / GRID) {
  const P = { ...DEFAULTS, ...Pin }
  const brk = clamp(Math.round(P.brk), 0, BREAKS.length - 1)
  const br = BREAKS[brk]
  const mode = clamp(Math.round(P.mode), 0, MODES.length - 1)
  const dens = clamp(P.dens, 0, 1)
  const chaos = clamp(P.chaos, 0, 1)
  const cps = 1 / (stepS * GRID)
  const bpm = cps * 240
  const pb = ((bar % 4) + 4) % 4
  const b8 = ((bar % 8) + 8) % 8
  const phrase = Math.floor(bar / 8)
  const bi = ((bar % br.bars) + br.bars) % br.bars
  const rate = P.rate * 2 ** (P.pitch / 12)
  const speed = (1 / br.bars) * cps * rate
  const silent = !(P.vol > 0.0005) || (v.b ?? 1) <= 0.001 || dens <= 0.001

  // order: the mode map, rotated / reversed on phrase bars
  const base = MODES[mode].map
  let order = base
  const variation = (pb === 3 && P.var >= 0.15) || (pb === 1 && P.var >= 0.5) || (b8 === 7 && P.var >= 0.15)
  if (variation) {
    const shift = [4, 8, 12][Math.floor(hash5(P.seed, salt, 31, phrase, 0) * 3)]
    order = base.map((_, k) => base[(k + shift) % 16])
    if (hash5(P.seed, salt, 32, phrase, 0) < 0.35) order = order.slice().reverse()
  }
  const keep = Math.round(dens * 16)

  const span = 16 * br.bars
  const mkSlice = (pos, width, rev, vel, len, dur) => {
    const p = clamp(pos, 0, span - width)
    let begin = p / span
    let end = (p + width) / span
    begin = clamp(begin, 0, 1)
    end = clamp(end, 0, 1)
    if (rev) [begin, end] = [1 - end, 1 - begin]
    const o = {
      s: br.s,
      begin,
      end,
      unit: 'c',
      speed: (rev ? -1 : 1) * speed,
      clip: Math.max(0.05, (len + 0.01) / dur),
      gain: P.vol * clamp(vel, 0.05, 1.3) * HEAD,
      // event controls are the raw engine params: lpf() writes `cutoff`,
      // hpf() writes `hcutoff`; a bare `lpf`/`hpf` key would be ignored.
      cutoff: P.lpf < 19999 ? P.lpf : undefined,
      hcutoff: P.hpf > 50 ? P.hpf : undefined,
      room: P.room > 0.001 ? P.room : undefined,
      pan: clamp(0.5 + (hash5(P.seed, salt, 53, bar, Math.round(p * 16)) - 0.5) * P.width * 0.5, 0, 1),
    }
    if (br.n !== undefined) o.n = br.n
    const sh = clamp(P.drive, 0, 0.95)
    if (sh > 0.01) { o.shape = sh; o.shapevol = driveComp(sh) }
    if (P.crush < 15.5) o.crush = P.crush
    for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]
    return o
  }

  const steps = []
  for (let i = 0; i < GRID; i++) {
    const st = i >> 1
    const h = i & 1
    const hits = []
    if (!silent) {
      const rr = (k) => hash5(P.seed + k, salt, 17, bar, i)
      const src = order[st]
      let pos = bi * 16 + Math.max(0, src) // slice position in 16ths of the break
      let width = 1
      let rev = rr(1) < P.rev + chaos * 0.18
      let vel = 0.85 + 0.15 * (st % 4 === 0 ? 1 : 0)
      let play = false
      let ratchet = 1
      let fill = false

      // fill: last half-bar of every 8th bar runs 12..15 as a rising break rush
      if (b8 === 7 && st >= 12 && P.fill > 0.01) {
        const on = P.fill >= 0.75 || rr(2) < P.fill * 0.9
        if (on) {
          fill = true
          play = true
          pos = bi * 16 + 12 + (st - 12)
          if (h) { pos += 0.5; width = 0.5 }
          vel = 0.55 + (st - 12) * 0.09 + h * 0.05
          rev = P.fill > 0.6 && h === 1
        }
      }

      if (!fill) {
        if (h === 0) {
          const keeps = BRK_RANK[st] < keep
          const skipped = src < 0 || (!keeps && rr(3) >= chaos * 0.5)
          if (!skipped && rr(4) >= chaos * 0.22) {
            play = true
            if (rr(5) < chaos * 0.3) ratchet = 2 + Math.floor(rr(6) * 3)
          }
        } else {
          // micro: second half of the 16th slice
          const mic = (MODES[mode].micro ? 1 : P.micro) * (0.35 + 0.65 * chaos)
          if (rr(7) < mic) {
            play = true
            pos += 0.5
            width = 0.5
            vel *= 0.7
          }
        }
      }

      if (play) {
        const slot = h === 0 && (st & 1) ? Math.round(P.swing * 3) : 0
        const dur = stepS / (ratchet > 1 ? ratchet : slot > 0 ? 4 : 1)
        const len = stepS * (h ? 1 : 2) * P.gate
        const events = []
        for (let k = 0; k < ratchet; k++) {
          events.push([mkSlice(pos + k * 0.5, ratchet > 1 ? 0.5 : width, rev && k % 2 === 0, vel * (1 - k * 0.12), ratchet > 1 ? len / ratchet : len, dur)])
        }
        hits.push({
          kind: 'break',
          id: br.id,
          vel,
          slot,
          subs: ratchet > 1 ? ratchet : slot > 0 ? 4 : 1,
          dur,
          ratchet,
          events,
          slice: Math.round(pos),
          rev,
          brk,
        })
      }
    }
    steps.push({ step: i, hits })
  }
  return { bar, brk, breakId: br.id, mode, modeId: MODES[mode].id, bpm, steps }
}

// ------------------------------------------------------------ helper
export function makeBreaksDrummer({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const slotPattern = (info, P, v, salt, stepS) => {
    const { hits } = planBar(P, info.bar, v, salt, stepS).steps[info.i]
    const parts = []
    for (const hit of hits) {
      const hs = hit.events.map((evs) => stack(...evs.map((o) => pure(o))))
      let inner
      if (hit.ratchet > 1) inner = fastcat(...hs)
      else if (hit.slot > 0) inner = fastcat(...[0, 1, 2, 3].map((k) => (k === hit.slot ? hs[0] : silence)))
      else inner = hs[0]
      parts.push(inner)
    }
    return parts.length ? stack(...parts) : silence
  }

  const breaksDrummer = (opts = {}) => {
    const o = { ...opts }
    if (o.vol === undefined && o.master !== undefined) o.vol = o.master
    if (typeof o.brk === 'string') o.brk = BREAK_ALIASES[o.brk] ?? 0
    if (typeof o.mode === 'string') o.mode = MODE_ALIASES[o.mode] ?? 0
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 172)
    const stepS = 240 / bpm / GRID
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const v = { b: 1 }
    const salt = Number(o.salt) || 0
    const GRIDT = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return GRIDT.fmap((info) => (P) => slotPattern(info, P, v, salt, stepS)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', DEFAULTS.rev_size))
      .label(String(o.label || 'breaks.drums'))
  }
  breaksDrummer.defaults = DEFAULTS
  breaksDrummer.params = BREAKS_DRUMMER_PARAMS
  breaksDrummer.presets = BREAKS_DRUMMER_PRESETS
  return breaksDrummer
}
