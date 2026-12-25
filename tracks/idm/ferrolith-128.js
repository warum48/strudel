// FERROLITH — late-Autechre style, 12-TET, 4/4, 128 BPM, 104 bars (3:15).
// Every voice is synthesized in Kabel (.worklet). No samples.
// Harmony A (2 bars each): C#m11  Amaj7#11  Fmaj9  G13sus
// Harmony B:               F#m9   Dmaj7#11  Bbm9   Em11
const BPM = 128
setcpm(BPM / 4)

const UI = {}

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', vol: slider(0.244, 0, 1.2, 0.01), drive: slider(5, 0.3, 12, 0.1), dec: slider(0.32, 0.08, 0.7, 0.01), punch: slider(5, 1, 10, 0.1) },
    snare: { name: 'Snare / clap', vol: slider(0.177, 0, 1.2, 0.01), drive: slider(5.5, 0.3, 12, 0.1), dec: slider(0.23, 0.05, 0.6, 0.01), snap: slider(1, 0, 2, 0.01) },
    hat: { name: 'Metal hats', vol: slider(0.139, 0, 1, 0.01), drive: slider(4.5, 0.3, 12, 0.1), tone: slider(7800, 50, 12000, 50), metal: slider(0.65, 0, 1, 0.01) },
    zap: { name: 'Zaps / anvils', vol: slider(0.079, 0, 1, 0.01), drive: slider(4, 0.3, 12, 0.1), index: slider(0.7, 0, 2, 0.01) },
  },
  synths: {
    name: 'Synths',
    bass: { name: 'Fold bass', vol: slider(0.145, 0, 1, 0.01), cut: slider(1100, 50, 5000, 10), drive: slider(2.2, 0.3, 10, 0.1), fold: slider(0.35, 0, 1, 0.01) },
    pad: { name: 'Phase pad', vol: slider(0.033, 0, 0.5, 0.005), cut: slider(2600, 50, 9000, 50), motion: slider(0.6, 0, 1, 0.01) },
    shard: { name: 'Glass shards', vol: slider(0.086, 0, 0.8, 0.01), cut: slider(5200, 50, 10000, 50), index: slider(0.55, 0, 2, 0.01) },
    acid: { name: 'Wire line', vol: slider(0.1, 0, 0.8, 0.01), cut: slider(1900, 50, 6000, 50), res: slider(7, 0.7, 14, 0.1) },
  },
}
const { drums, synths } = instruments

// ── voices ─────────────────────────────────────────────────────────
// Per-hit values come first in pat[], knobs are appended by .worklet().
// sat(): bounded soft clipper, normalised, so more drive = denser, not louder.

// 0 var, 1 decay | 2 knobDec, 3 punch, 4 drive
const KICK = [
  '(() => {',
  '  let d = pat[2] * pat[1]',
  '  let e = sGate.adsr(0.0004, d, 0, 0.02)',
  '  let pe = sGate.adsr(0, 0.11, 0, 0.02).pow(5)',
  '  let f = pe.mul(sFreq * pat[3]).add(sFreq)',
  '  let body = sine(f, 0, sine(f.mul(1.5)).mul(pe).mul(0.12 + pat[0] * 0.35)).mul(e.pow(1.15))',
  '  let click = noise().qf(2, 3600, 1.2).mul(sGate.adsr(0, 0.007, 0, 0.007).pow(2)).mul(1.4)',
  '  let k = pat[4]',
  '  let x = body.add(click).mul(k)',
  '  return x.div(x.abs().add(1)).mul((1 + k) / k).mul(0.9 / (1 + k * 0.035)).out()',
  '})()',
].join('\n')

// 0 var (0 snare .. 1 clap), 1 decay | 2 knobDec, 3 snap, 4 drive
const SNARE = [
  '(() => {',
  '  let v = pat[0]',
  '  let d = pat[2] * pat[1]',
  '  let e = sGate.adsr(0.0003, d, 0, d)',
  '  let s = sGate.adsr(0, 0.05, 0, 0.05).pow(3)',
  '  let tone = sine(s.mul(160).add(sFreq)).add(sine(s.mul(90).add(sFreq * 1.74)).mul(0.6)).mul(e.pow(4)).mul(1 - v * 0.8)',
  '  let burst = pulse(86, 0.5).mul(-0.5).add(0.5).mul(sGate.adsr(0, 0.035, 0, 0.035).bool()).mul(v)',
  '  let body = noise().qf(2, 1900 + v * 500, 0.9).mul(e.pow(2.4)).mul(1.5)',
  '  let air = noise().qf(1, 6500, 0.8).mul(e.pow(1.7)).mul(0.55 * pat[3])',
  '  let crack = noise().qf(1, 2500, 0.7).mul(s).mul(0.8 * pat[3])',
  '  let k = pat[4]',
  '  let x = tone.add(body).add(air).add(crack).add(body.mul(burst).mul(1.5)).mul(k)',
  '  return x.div(x.abs().add(1)).mul((1 + k) / k).mul(0.82 / (1 + k * 0.035)).out()',
  '})()',
].join('\n')

// 0 var, 1 decay | 2 tone Hz, 3 metal, 4 drive
const HAT = [
  '(() => {',
  '  let d = pat[1]',
  '  let e = sGate.adsr(0.0002, d, 0, d).pow(2.6)',
  '  let b = sFreq * (1 + pat[0] * 0.21)',
  '  let sq = [1, 1.483, 1.932, 2.546, 2.63, 3.897].map(r => pulse(b * r, 0.5)).reduce((p, q) => p.add(q)).mul(0.11)',
  '  let ring = sine(b * 11.3, 0, sine(b * 7.79).mul(0.9)).mul(0.55)',
  '  let m = pat[3]',
  '  let src = sq.add(ring).mul(m).add(noise().mul(1.2 - m * 0.7))',
  '  let y = src.qf(1, pat[2], 0.9).add(src.qf(2, pat[2] * 1.35, 3).mul(0.5))',
  '  let k = pat[4]',
  '  let x = y.mul(e).mul(k)',
  '  return x.div(x.abs().add(1)).mul((1 + k) / k).mul(0.8 / (1 + k * 0.05)).out()',
  '})()',
].join('\n')

// 0 ratio, 1 decay, 2 bend | 3 index, 4 drive
const ZAP = [
  '(() => {',
  '  let d = pat[1]',
  '  let e = sGate.adsr(0.0003, d, 0, d)',
  '  let pe = sGate.adsr(0, d, 0, d).pow(6)',
  '  let f = pe.mul(sFreq * pat[2]).add(sFreq)',
  '  let mod = sine(f.mul(pat[0])).mul(e.pow(3)).mul(pat[3])',
  '  let car = sine(f, 0, mod).add(sine(f.mul(pat[0] * 1.414), 0, mod).mul(0.35))',
  '  let k = pat[4]',
  '  let x = car.mul(e.pow(2.2)).mul(k)',
  '  return x.div(x.abs().add(1)).mul((1 + k) / k).mul(0.75 / (1 + k * 0.05)).fold(1.15).qf(1, 180, 0.7).out()',
  '})()',
].join('\n')

// 0 pm, 1 decay | 2 cut, 3 drive, 4 fold
const BASS = [
  '(() => {',
  '  let e = sGate.adsr(0.002, pat[1], 0.45, 0.05)',
  '  let pm = sGate.adsr(0, pat[1] * 0.8, 0, 0.05).pow(3)',
  '  let car = sine(sFreq, 0, sine(sFreq * 2).mul(pm).mul(pat[0]))',
  '  let grit = saw(sFreq * 1.004).qf(0, pm.mul(pat[2]).add(180), 3).mul(0.55)',
  '  let k = pat[3]',
  '  let x = car.add(grit).fold(1 + pat[4] * 2.2).mul(k)',
  '  let sat = x.div(x.abs().add(1)).mul((1 + k) / k).qf(0, pm.mul(pat[2]).add(pat[2]), 0.8)',
  '  return sat.mul(0.55).add(sine(sFreq).mul(0.55)).mul(e).mul(0.85 / (1 + k * 0.04)).out()',
  '})()',
].join('\n')

// 0 phase seed | 1 cut, 2 motion
const PAD = [
  '(() => {',
  '  let e = sGate.adsr(0.35, 0.8, 0.8, 1.1)',
  '  let m = pat[2]',
  '  let lfo = sine(0.23 + pat[0] * 0.17).mul(0.5).add(0.5)',
  '  let a = saw(sFreq * 0.9962)',
  '  let b = saw(sFreq * 1.0041)',
  '  let pm = sine(sFreq, 0, sine(sFreq * 3.0015).mul(lfo).mul(0.45 * m))',
  '  let p = pulse(sFreq * 0.5, lfo.mul(0.35).add(0.12)).mul(0.22)',
  '  let x = a.add(b).mul(0.3).add(pm.mul(0.7)).add(p)',
  '  let y = x.qf(0, lfo.mul(pat[1] * 0.7 * m).add(pat[1] * 0.45), 1.1)',
  '  return y.add(y.qf(2, lfo.mul(1700).add(700), 6).mul(0.5 * m)).qf(1, 190, 0.7).mul(e).mul(0.55).out()',
  '})()',
].join('\n')

// 0 ratio, 1 decay | 2 cut, 3 index
const SHARD = [
  '(() => {',
  '  let d = pat[1]',
  '  let e = sGate.adsr(0.001, d, 0, d)',
  '  let mod = sine(sFreq * pat[0]).mul(e.pow(4)).mul(pat[3])',
  '  let a = sine(sFreq * 0.998, 0, mod)',
  '  let b = sine(sFreq * 2.003, 0, mod.mul(0.6)).mul(e.pow(3)).mul(0.4)',
  '  let y = a.add(b).mul(1.8)',
  '  return y.div(y.abs().add(1)).qf(0, e.mul(pat[2]).add(600), 0.8).mul(e.pow(2.4)).out()',
  '})()',
].join('\n')

// 0 accent, 1 decay | 2 cut, 3 res
const WIRE = [
  '(() => {',
  '  let d = pat[1]',
  '  let e = sGate.adsr(0.001, d, 0, d)',
  '  let x = saw(sFreq).add(pulse(sFreq * 1.006, 0.31).mul(0.5))',
  '  let y = x.qf(0, e.pow(3).mul(pat[2] * (1 + pat[0])).add(220), pat[3]).mul(1.6)',
  '  return y.div(y.abs().add(1)).qf(1, 240, 0.8).mul(e.pow(1.5)).out()',
  '})()',
].join('\n')

// ── material ───────────────────────────────────────────────────────
const CHORDS_A = [
  { root: 'c#2', pad: ['e3', 'b3', 'd#4', 'f#4'], tones: ['c#5', 'd#5', 'e5', 'f#5', 'g#5', 'b5'], walk: ['c#2', 'g#2', 'b1', 'f#2'] },
  { root: 'a1', pad: ['g#3', 'c#4', 'd#4', 'e4'], tones: ['c#5', 'd#5', 'e5', 'g#5', 'a5', 'b5'], walk: ['a1', 'e2', 'g#2', 'd#2'] },
  { root: 'f1', pad: ['a3', 'c4', 'e4', 'g4'], tones: ['c5', 'e5', 'g5', 'a5', 'b5', 'd6'], walk: ['f1', 'c2', 'e2', 'a1'] },
  { root: 'g1', pad: ['f3', 'a3', 'c4', 'e4'], tones: ['c5', 'd5', 'e5', 'f5', 'a5', 'c6'], walk: ['g1', 'd2', 'f2', 'c2'] },
]
const CHORDS_B = [
  { root: 'f#1', pad: ['a3', 'c#4', 'e4', 'g#4'], tones: ['c#5', 'e5', 'f#5', 'g#5', 'a5', 'b5'], walk: ['f#1', 'c#2', 'e2', 'b1'] },
  { root: 'd2', pad: ['f#3', 'c#4', 'e4', 'g#4'], tones: ['c#5', 'e5', 'f#5', 'g#5', 'a5', 'c#6'], walk: ['d2', 'a2', 'c#2', 'g#1'] },
  { root: 'bb1', pad: ['ab3', 'c4', 'db4', 'f4'], tones: ['c5', 'db5', 'eb5', 'f5', 'ab5', 'c6'], walk: ['bb1', 'f2', 'ab1', 'eb2'] },
  { root: 'e2', pad: ['g3', 'd4', 'f#4', 'a4'], tones: ['b4', 'd5', 'e5', 'f#5', 'a5', 'b5'], walk: ['e2', 'b1', 'd2', 'a1'] },
]

// deterministic noise: same bar always gives the same notes
const rnd = (bar, i) => {
  const x = Math.sin(bar * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}
// hit: [position in 32nds, length in 32nds, event]
const lane = (hits) => hits.length
  ? stack(...hits.map(([p, l, v]) => pure({ s: 'sine', ...v }).compress(p / 32, Math.min(32, p + l) / 32)))
  : silence
// bouncing-ball ratchet: n hits inside `len`, each gap r times the previous one
const bounce = (from, len, n, r) => {
  const total = (1 - Math.pow(r, n)) / (1 - r)
  return Array.from({ length: n }, (_, i) => [
    from + len * (1 - Math.pow(r, i)) / (1 - r) / total,
    len * Math.pow(r, i) / total,
  ])
}

const KICKS = [
  [0, 3, 14, 19, 22],
  [0, 7, 11, 20, 29],
  [0, 3, 10, 13, 22, 27],
  [0, 6, 19, 22, 25, 30],
]

// kit: 1 sparse, 2 full, 3 peak, 4 fractured
const kickBar = (bar, kit) => {
  let pos = KICKS[[0, 1, 0, 2, 0, 1, 3, 2][bar % 8]]
  if (kit === 1) pos = pos.filter((_, i) => i % 2 === 0)
  if (kit === 4) pos = pos.map((p, i) => (p + (i * (bar % 5 + 1))) % 32)
  // each kick is choked by the next one, so low end never piles up
  const end = kit >= 3 && bar % 4 === 3 ? 26 : 32
  pos = [...new Set(pos)].sort((a, b) => a - b).filter((p) => p < end)
  const hits = pos.map((p, i) => [p, Math.min(5, (pos[i + 1] ?? end) - p), { note: 'f1', gain: p === 0 ? 1 : 0.82, workletInputs: [rnd(bar, i) * 0.6, p % 8 === 0 ? 1 : 0.65], release: 0.02 }])
  if (kit >= 3 && bar % 4 === 3) {
    bounce(26, 6, 6, 0.78).forEach(([p, l], i) => hits.push([p, l, { note: 'g1', gain: 0.45 + i * 0.08, workletInputs: [0.9, 0.3], release: 0.08 }]))
  }
  return hits
}

const snareBar = (bar, kit) => {
  const hit = (p, v, dec, g, note) => [p, 3, { note: note || 'f#3', gain: g, workletInputs: [v, dec], release: 0.2 * dec, pan: 0.5 }]
  if (kit === 1) return [hit(24, 1, 0.8, 0.7)]
  const hits = [hit(8, 0, 1, 1), hit(bar % 8 === 5 ? 23 : 24, bar % 2, 1.15, 1)]
  if (bar % 2 === 1) hits.push(hit(15, 0.2, 0.35, 0.4), hit(29, 0, 0.3, 0.35, 'a3'))
  if (kit >= 3) hits.push(hit(5 + (bar % 3) * 6, 0.6, 0.3, 0.32, 'c#4'))
  if (bar % 8 === 7 || (kit === 4 && bar % 2 === 0)) {
    bounce(24 + (bar % 2) * 2, 6, 8, 0.82).forEach(([p, l], i) => hits.push([p, l, { note: ['f#3', 'a3', 'c#4', 'e4'][i % 4], gain: 0.25 + i * 0.07, workletInputs: [0.1, 0.25], release: 0.04, pan: 0.3 + i * 0.06 }]))
  }
  return hits
}

const hatBar = (bar, kit) => {
  const hits = []
  if (kit === 0) {
    // no beat here: a ratchet that gets denser and louder towards the drop
    const k = bar % 8
    if (k < 2) return []
    return bounce(32 - k * 4, k * 4, 3 + k * 2, 0.86).map(([p, l], i) => [p, l, { note: i % 2 ? 'g4' : 'e4', gain: 0.2 + k * 0.08, workletInputs: [(i % 5) / 5, 0.03], release: 0.03, pan: i % 2 ? 0.15 : 0.85 }])
  }
  const step = kit === 1 ? 4 : 2
  for (let p = 0; p < 32; p += step) {
    const r = rnd(bar, p + 40)
    if (kit >= 2 && r < 0.14) continue
    const open = (p + bar * 6) % 22 === 10
    const acc = (p * 3 + bar) % 8 < 3
    const ev = (g, dec, note) => ({ note: note || 'e4', gain: g, workletInputs: [(p % 6) / 6, dec], release: dec, pan: 0.5 + (((p / 2) % 4) - 1.5) * 0.28 })
    if (kit >= 2 && r > (kit === 4 ? 0.7 : 0.88)) {
      bounce(p, 2, r > 0.95 ? 5 : 3, r > 0.92 ? 0.75 : 1.001).forEach(([q, l], i) => hits.push([q, l, ev(0.45 + i * 0.1, 0.028, i % 2 ? 'g4' : 'e4')]))
    } else {
      hits.push([p, open ? 4 : 1.5, ev(open ? 0.75 : acc ? 0.9 : 0.5, open ? 0.24 : acc ? 0.065 : 0.035)])
    }
  }
  return hits
}

const zapBar = (bar, kit) => {
  if (kit === 0) return []
  const n = [0, 3, 4, 6, 8][kit]
  return Array.from({ length: n }, (_, i) => {
    const p = (bar * 5 + i * 13 + (i % 2) * 3) % 32
    const r = rnd(bar, i + 90)
    return [p, 2, {
      note: ['c#4', 'g#4', 'b4', 'd#5', 'f#5', 'e3'][Math.floor(r * 6)],
      gain: 0.5 + r * 0.5,
      workletInputs: [[1.41, 2.76, 3.53, 0.71, 5.19][(bar + i) % 5], 0.05 + r * r * 0.2, (i % 3) * 1.6],
      release: 0.1, pan: (i * 0.37 + bar * 0.11) % 1,
    }]
  })
}

const chordAt = (set, bar) => set[Math.floor(bar / 2) % 4]
const bassBar = (bar, set, kit) => {
  const c = chordAt(set, bar)
  const cells = bar % 2 === 0
    ? [[0, 5, 0], [6, 3, 0], [11, 2, 1], [14, 5, 0], [22, 3, 2], [27, 4, 3]]
    : [[0, 3, 0], [3, 3, 2], [10, 6, 0], [19, 2, 1], [22, 2, 0], [26, 3, 3], [30, 2, 1]]
  return cells.filter((_, i) => kit > 1 || i % 2 === 0).map(([p, l, w], i) => [p, l, {
    note: c.walk[w], gain: 1,
    workletInputs: [0.12 + rnd(bar, i + 7) * 0.45, 0.09 + l * 0.035], release: 0.05,
  }])
}

const padBar = (bar, set) => {
  if (bar % 2) return null
  const c = chordAt(set, bar)
  return stack(...c.pad.map((n, i) => pure({ s: 'sine', note: n, workletInputs: [i / 4], release: 1.1, pan: [0.05, 0.8, 0.22, 0.95][i] }))).slow(2)
}

const shardBar = (bar, set, dens) => {
  const c = chordAt(set, bar)
  const pos = [[2, 9, 17, 28], [5, 12, 13, 21, 30], [0, 7, 18, 19, 25], [3, 4, 15, 23, 26, 29]][bar % 4]
  return pos.filter((_, i) => dens > 1 || i % 2 === 0).map((p, i) => [p, 3, {
    note: c.tones[(bar * 2 + i * [1, 5, 1, 5][bar % 4]) % 6],
    gain: 0.6 + rnd(bar, i + 130) * 0.4,
    workletInputs: [[2.0, 3.0, 1.5, 3.5][(bar + i) % 4], 0.22 + rnd(bar, i + 150) * 0.5], release: 0.4,
    pan: 0.15 + ((i * 0.41 + bar * 0.23) % 0.7),
  }])
}

const wireBar = (bar, set) => {
  const c = chordAt(set, bar)
  const hits = []
  // 3-against-4: a note every 3/32, pitches rotate over a 5-note cell
  for (let i = bar % 3; i < 32; i += 3) {
    if (rnd(bar, i + 200) < 0.3) continue
    const n = c.tones[(Math.floor(i / 3) * 2 + bar) % 5]
    hits.push([i, 2, { note: n, gain: (i % 4 === 0) ? 1 : 0.65, transpose: -12, workletInputs: [i % 4 === 0 ? 0.9 : 0, i % 9 === 0 ? 0.24 : 0.1], release: 0.1, pan: i % 2 ? 0.25 : 0.75 }])
  }
  return hits
}

// ── automation (section relative) ──────────────────────────────────
const AUTOMATION = [
  { path: 'synths.pad.cut', points: [['BOOT', 0, 0.3], ['BOOT', 7, 1], ['BREAK', 0, 0.6], ['BREAK', 7, 1.6], ['SURGE', 0, 1], ['OUT', 0, 1], ['OUT', 7, 0.3]] },
  { path: 'synths.bass.cut', points: [['CAST', 0, 0.55], ['CAST', 15, 1], ['FLUX', 0, 1], ['FLUX', 15, 1.5], ['ALLOY', 0, 1], ['SURGE', 0, 1.2], ['SURGE', 15, 2], ['FRACTURE', 0, 1.3], ['FRACTURE', 15, 2.3], ['OUT', 0, 0.7]] },
  { path: 'drums.zap.index', points: [['FLUX', 0, 0.7], ['FLUX', 15, 1.4], ['ALLOY', 0, 1], ['FRACTURE', 0, 1.2], ['FRACTURE', 15, 2], ['OUT', 0, 0.8]] },
]

// ── form: 104 bars ─────────────────────────────────────────────────
const FORM = [
  { name: 'BOOT', bars: 8, set: 'A', kit: 1, pad: 1, shard: 1 },
  { name: 'CAST', bars: 16, set: 'A', kit: 2, pad: 1, shard: 1, bass: 1 },
  { name: 'FLUX', bars: 16, set: 'A', kit: 3, pad: 1, shard: 2, bass: 1, wire: 1 },
  { name: 'BREAK', bars: 8, set: 'B', kit: 0, pad: 1, shard: 2, wire: 1 },
  { name: 'ALLOY', bars: 16, set: 'B', kit: 2, pad: 1, shard: 1, bass: 1 },
  { name: 'SURGE', bars: 16, set: 'B', kit: 3, pad: 1, shard: 2, bass: 1, wire: 1 },
  { name: 'FRACTURE', bars: 16, set: 'A', kit: 4, pad: 1, shard: 2, bass: 1, wire: 1 },
  { name: 'OUT', bars: 8, set: 'A', kit: 1, pad: 1, shard: 1, bass: 1 },
]
const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at

const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoCurve = (path) => {
  const def = AUTOMATION.find((a) => a.path === path)
  if (!def || def.off === true) return pure(1)
  const pts = def.points.map((p) => p.length >= 3 ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])] : [Number(p[0]), Number(p[1])])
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

const scene = (sec) => {
  const start = SECTION_START[sec.name]
  const set = sec.set === 'B' ? CHORDS_B : CHORDS_A
  const autoAt = (path) => autoCurve(path).early(start)
  const bars = (fn) => slowcat(...Array.from({ length: sec.bars }, (_, i) => fn(start + i, i)))
  const { kick, snare, hat, zap } = drums
  const { bass, pad, shard, acid } = synths
  const layers = []

  if (!sec.kit) {
    layers.push(bars((b) => lane(hatBar(b, 0))).worklet(HAT, hat.tone, hat.metal, hat.drive)
      .gain(hat.vol).room(0.2).roomsize(2).orbit(1))
  }
  if (sec.kit) {
    layers.push(
      bars((b) => lane(kickBar(b, sec.kit))).worklet(KICK, kick.dec, kick.punch, kick.drive)
        .gain(kick.vol).orbit(1),
      bars((b) => lane(snareBar(b, sec.kit))).worklet(SNARE, snare.dec, snare.snap, snare.drive)
        .gain(snare.vol).room(0.09).roomsize(2).orbit(1),
      bars((b) => lane(hatBar(b, sec.kit))).worklet(HAT, hat.tone, hat.metal, hat.drive)
        .gain(hat.vol).orbit(1),
      bars((b) => lane(zapBar(b, sec.kit))).worklet(ZAP, zap.index.mul(autoAt('drums.zap.index')), zap.drive)
        .gain(zap.vol).delay(0.22).delaytime(60 / BPM * 0.75).delayfeedback(0.34).orbit(3),
    )
  }
  if (sec.bass) {
    layers.push(bars((b) => lane(bassBar(b, set, sec.kit))).worklet(BASS, bass.cut.mul(autoAt('synths.bass.cut')), bass.drive, bass.fold)
      .gain(bass.vol).orbit(1))
  }
  if (sec.pad) {
    // pads last two bars: build one item per chord
    const chords = Array.from({ length: sec.bars / 2 }, (_, i) => padBar(i * 2, set))
    layers.push(slowcat(...chords.map((c) => c.fast(2))).slow(2)
      .worklet(PAD, pad.cut.mul(autoAt('synths.pad.cut')), pad.motion)
      .gain(pad.vol).room(0.55).roomsize(7).orbit(2))
  }
  if (sec.shard) {
    layers.push(bars((b) => lane(shardBar(b, set, sec.shard))).worklet(SHARD, shard.cut, shard.index)
      .gain(shard.vol).delay(0.34).delaytime(60 / BPM * 0.75).delayfeedback(0.34).room(0.3).roomsize(7).orbit(3))
  }
  if (sec.wire) {
    layers.push(bars((b) => lane(wireBar(b, set))).worklet(WIRE, acid.cut, acid.res)
      .gain(acid.vol).delay(0.18).delaytime(60 / BPM * 0.75).delayfeedback(0.34).orbit(3))
  }
  return stack(...layers)
}

const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec)

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
