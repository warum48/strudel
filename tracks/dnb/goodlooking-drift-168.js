// ATMOSPHERIC JUNGLE 01 · drift · 168 BPM · D minor / modal · native arrange
// Good Looking / LTJ Bukem school: soft rolling two-step, airy synthetic pads,
// sub that follows the kick, sparse landscape melodies. 176 bars, about 4:10.
//   - all melodic and bass parts are synthesized (no winds, no bell FM);
//     only the drums come from sample banks (909 kit + sliced amen)
//   - harmony without a dominant: Dm11 | Bbmaj9#11 | Gm9 | Ebmaj7#11 (A)
//     and Gm9 | Ebmaj7#11 | Cm11 | Bbmaj9#11 (B), two bars per chord
//   - melodies are few long notes on 9ths / 11ths / #11, never a sung tune
//   - instruments keep one level in every section (0/1 in FORM); energy comes
//     from density, filters and the groove modes
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 168
setcpm(BPM / 4) // one cycle = one 4/4 bar
const D3 = (60 / BPM) * 0.75 // dotted-eighth delay time in seconds

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

// ── panel presets ─────────────────────────────────────────────────
const UI = {
  scenes: {
    airy: { 'keys.pad.cut': 3600, 'keys.rhodes.cut': 3400, 'keys.glide.cut': 3600, 'fx.reverb.size': 7 },
    deep: { 'low.sub.vol': 0.95, 'low.tone.vol': 0.3, 'keys.pad.cut': 1500 },
  },
}

// ── global mix ────────────────────────────────────────────────────
const verb = slider(0.4, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.5, 0, 1.2, 0.01),
      cut: slider(1600, 50, 6000, 50),
      decay: slider(0.22, 0.06, 0.6, 0.01),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.48, 0, 1.2, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    ghost: {
      name: 'Ghost snares',
      vol: slider(0.2, 0, 0.8, 0.01),
      cut: slider(4200, 50, 9000, 100),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.15, 0, 0.6, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    oh: {
      name: 'Open hat',
      vol: slider(0.09, 0, 0.4, 0.01),
    },
    ride: {
      name: 'Ride',
      vol: slider(0.13, 0, 0.5, 0.01),
    },
    amen: {
      name: 'Amen slices',
      vol: slider(0.17, 0, 0.6, 0.01),
      cut: slider(7000, 50, 14000, 100),
    },
    crash: {
      name: 'Crash',
      vol: slider(0.2, 0, 0.6, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.75, 0, 1.4, 0.01),
      cut: slider(90, 50, 160, 1),
    },
    tone: {
      name: 'Sub tone',
      vol: slider(0.2, 0, 0.6, 0.01),
      cut: slider(280, 50, 900, 10),
    },
  },
  keys: {
    name: 'Keys',
    rhodes: {
      name: 'Soft keys',
      vol: slider(0.55, 0, 1.2, 0.01),
      cut: slider(2600, 50, 6000, 50),
      att: slider(0.004, 0.001, 0.2, 0.001),
      dec: slider(0.9, 0.1, 2.5, 0.01),
    },
    arp: {
      name: 'Dew pluck',
      vol: slider(0.2, 0, 0.7, 0.01),
      cut: slider(2800, 50, 7000, 50),
    },
    pad: {
      name: 'Pad',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(1300, 50, 4000, 20),
      att: slider(1.3, 0.05, 3, 0.05),
    },
    glide: {
      name: 'Glide lead',
      vol: slider(0.26, 0, 0.8, 0.01),
      cut: slider(1800, 50, 5000, 50),
      att: slider(0.4, 0.01, 2, 0.01),
    },
    shade: {
      name: 'Shade (low echo of the lead)',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(900, 50, 3000, 20),
    },
  },
  atmos: {
    name: 'Atmos',
    air: {
      name: 'Air',
      vol: slider(0.22, 0, 0.6, 0.01),
      cut: slider(2400, 50, 9000, 50),
    },
    rain: {
      name: 'Rain',
      vol: slider(0.07, 0, 0.3, 0.01),
    },
    riser: {
      name: 'Riser',
      vol: slider(0.18, 0, 0.4, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(4.5, 1, 8, 0.1),
    },
  },
}
const { drums, low, keys, atmos, fx } = instruments

// ── automation (section-relative, multiplies the knob value) ──────
const AUTOMATION = [
  { path: 'keys.pad.cut', points: [['INTRO', 0, 0.35], ['INTRO', 15, 0.8], ['FLOAT', 0, 0.7], ['FLOAT', 15, 1], ['BUILD', 0, 0.9], ['BUILD', 7, 1.3], ['DROP1', 0, 1], ['DROP1B', 8, 1.2], ['BREAK', 0, 0.55], ['BREAK', 15, 1.4], ['DROP2', 0, 1], ['DROP2B', 0, 1.1], ['BREAK2', 0, 0.5], ['BREAK2', 7, 1.3], ['DROP3', 0, 1.1], ['DROP3B', 8, 1.35], ['OUTRO', 0, 1], ['OUTRO', 15, 0.3]] },
  { path: 'keys.rhodes.cut', points: [['INTRO', 0, 0.6], ['INTRO', 15, 0.9], ['FLOAT', 0, 0.8], ['FLOAT', 15, 1], ['DROP1', 0, 1.1], ['BREAK', 0, 0.7], ['BREAK', 15, 1.2], ['DROP2', 0, 1.1], ['BREAK2', 0, 0.7], ['BREAK2', 7, 1.1], ['DROP3', 0, 1.2], ['OUTRO', 0, 1], ['OUTRO', 15, 0.4]] },
  { path: 'keys.glide.cut', points: [['DROP1B', 0, 0.6], ['DROP1B', 15, 1.1], ['BREAK', 0, 0.7], ['BREAK', 15, 1.3], ['DROP2', 0, 0.9], ['DROP2', 15, 1.3], ['DROP2B', 0, 1], ['BREAK2', 0, 0.7], ['BREAK2', 7, 1.2], ['DROP3', 0, 1], ['DROP3B', 0, 1.1], ['DROP3B', 15, 1.4]] },
  { path: 'keys.arp.cut', points: [['FLOAT', 0, 0.5], ['FLOAT', 15, 1], ['DROP1', 0, 0.8], ['DROP1B', 0, 1], ['BREAK', 0, 0.6], ['BREAK', 15, 1.3], ['DROP2', 0, 1], ['BREAK2', 0, 0.6], ['DROP3', 0, 1.2], ['OUTRO', 0, 0.9], ['OUTRO', 15, 0.3]] },
  { path: 'drums.amen.cut', points: [['BUILD', 0, 0.6], ['BUILD', 7, 1.4], ['DROP1', 0, 1], ['DROP2B', 0, 1.1], ['DROP3', 0, 1.2]] },
  { path: 'atmos.air.cut', points: [['INTRO', 0, 0.5], ['INTRO', 15, 1.3], ['FLOAT', 0, 0.9], ['BREAK', 0, 0.7], ['BREAK', 15, 1.4], ['BREAK2', 0, 0.8], ['OUTRO', 0, 1], ['OUTRO', 15, 0.4]] },
]

const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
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

// ── pattern helpers ───────────────────────────────────────────────
// A bar is 16 slots. "@n" is a weight, so one bar string always adds up to 16.
const slots = (bar) => bar.trim().split(/\s+/).reduce((a, t) => a + (t.includes('@') ? Number(t.split('@')[1]) : 1), 0)
const phrase = (bars) => {
  bars.forEach((b, i) => {
    if (slots(b) !== 16) throw new Error('bar ' + (i + 1) + ' is ' + slots(b) + ' slots: ' + b)
  })
  return m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
}
const L = (...parts) => parts.map(([t, w]) => t + '@' + w).join(' ')

// ── harmony: two bars per chord, no dominant ──────────────────────
// A: Dm11 | Bbmaj9#11 | Gm9 | Ebmaj7#11     B: Gm9 | Ebmaj7#11 | Cm11 | Bbmaj9#11
const CH = {
  A: ['[f3,a3,c4,e4,g4]', '[f3,a3,c4,d4,e4]', '[bb3,c4,d4,f4,a4]', '[g3,bb3,d4,a4]'],
  B: ['[bb3,c4,d4,f4,a4]', '[g3,bb3,d4,a4]', '[g3,bb3,d4,eb4,f4]', '[f3,a3,c4,d4,e4]'],
}
const ROOT = {
  A: [['d2', 'd3'], ['bb1', 'bb2'], ['g1', 'g2'], ['eb2', 'eb3']],
  B: [['g1', 'g2'], ['eb2', 'eb3'], ['c2', 'c3'], ['bb1', 'bb2']],
}
const TONES = {
  A: [['f4', 'a4', 'c5', 'e5', 'g5'], ['a4', 'c5', 'd5', 'e5', 'f5'], ['bb4', 'c5', 'd5', 'f5', 'a5'], ['g4', 'bb4', 'd5', 'g5', 'a5']],
  B: [['bb4', 'c5', 'd5', 'f5', 'a5'], ['g4', 'bb4', 'd5', 'g5', 'a5'], ['g4', 'bb4', 'd5', 'eb5', 'f5'], ['a4', 'c5', 'd5', 'e5', 'f5']],
}

// soft keys comping: uneven, never on every beat
const COMP = [
  (c) => L([c, 5], ['~', 5], [c, 3], ['~', 3]),
  (c) => L(['~', 3], [c, 6], ['~', 7]),
  (c) => L([c, 4], ['~', 6], [c, 2], ['~', 4]),
  (c) => L(['~', 7], [c, 3], ['~', 2], [c, 4]),
]
const compBars = (chords, order) => order.map((r, i) => COMP[r](chords[Math.floor(i / 2)]))

// sub: root on the kick, answers an octave up now and then
const SUBR = [
  (r) => L([r[0], 7], ['~', 1], [r[0], 3], ['~', 5]),
  (r) => L([r[0], 6], ['~', 2], [r[0], 2], ['~', 2], [r[1], 2], ['~', 2]),
  (r) => L([r[0], 10], ['~', 2], [r[0], 4]),
  (r) => L([r[0], 7], ['~', 1], [r[0], 4], ['~', 2], [r[1], 2]),
]
const subBars = (roots, order) => order.map((r, i) => SUBR[r](roots[Math.floor(i / 2)]))

// dew pluck: dotted figures (3+3+3+3+4) over the chord tones
const ARPT = [
  [0, -1, -1, 2, -1, -1, 4, -1, -1, 3, -1, -1, 1, -1, -1, -1],
  [-1, 1, -1, -1, 3, -1, -1, 4, -1, -1, 2, -1, -1, 0, -1, -1],
]
const arpBars = (tones, order) => order.map((t, i) => ARPT[t].map((k) => (k < 0 ? '~' : tones[Math.floor(i / 2)][k])).join(' '))

const PROGS = {}
for (const k of ['A', 'B']) {
  PROGS[k] = {
    pad: note(m('<' + CH[k].join(' ') + '>').slow(2)),
    comp: note(phrase(compBars(CH[k], k === 'A' ? [0, 1, 0, 2, 0, 3, 1, 2] : [1, 0, 2, 0, 3, 0, 2, 1]))),
    sub: note(phrase(subBars(ROOT[k], k === 'A' ? [0, 1, 0, 3, 2, 1, 0, 3] : [2, 0, 3, 1, 0, 3, 1, 0]))),
    arp: note(phrase(arpBars(TONES[k], k === 'A' ? [0, 1, 1, 0, 1, 0, 0, 1] : [1, 0, 0, 1, 0, 1, 1, 0]))),
  }
}

// ── melodies: a few long notes, wide intervals, 9th / 11th / #11 ──
const LEAD_A = note(phrase([
  L(['~', 3], ['e5', 5], ['~', 2], ['c5', 6]),
  L(['~', 8], ['g4', 4], ['~', 4]),
  L(['~', 2], ['d5', 4], ['e5', 4], ['~', 6]),
  L(['~', 6], ['f5', 3], ['~', 7]),
  L(['~', 4], ['c5', 8], ['~', 4]),
  L(['a4', 5], ['~', 3], ['d5', 6], ['~', 2]),
  L(['~', 2], ['a4', 6], ['~', 2], ['g5', 6]),
  L(['~', 10], ['d5', 6]),
]))
const LEAD_B = note(phrase([
  L(['bb4', 6], ['~', 4], ['d5', 6]),
  L(['~', 6], ['f5', 4], ['~', 6]),
  L(['~', 4], ['a4', 4], ['~', 2], ['d5', 6]),
  L(['g5', 8], ['~', 8]),
  L(['~', 2], ['f5', 6], ['eb5', 4], ['~', 4]),
  L(['~', 8], ['g4', 8]),
  L(['e5', 5], ['~', 3], ['c5', 5], ['~', 3]),
  L(['~', 12], ['d5', 4]),
]))
const LEAD_C = note(phrase([
  L(['g5', 4], ['~', 4], ['e5', 4], ['~', 4]),
  L(['~', 4], ['c5', 6], ['~', 6]),
  L(['~', 6], ['e5', 6], ['d5', 4]),
  L(['f5', 10], ['~', 6]),
  L(['~', 2], ['a5', 6], ['~', 2], ['f5', 6]),
  L(['~', 8], ['d5', 8]),
  L(['g5', 8], ['~', 4], ['a5', 4]),
  L(['~', 4], ['bb4', 4], ['~', 8]),
]))
const LEAD_D = note(phrase([
  L(['d5', 8], ['~', 4], ['f5', 4]),
  L(['~', 6], ['a5', 6], ['~', 4]),
  L(['~', 4], ['g5', 5], ['~', 2], ['a5', 5]),
  L(['~', 12], ['d5', 4]),
  L(['g5', 6], ['~', 2], ['f5', 4], ['~', 4]),
  L(['~', 4], ['eb5', 8], ['~', 4]),
  L(['~', 2], ['e5', 6], ['~', 2], ['c5', 6]),
  L(['a4', 6], ['~', 10]),
]))

// ── drum grooves: 4-bar phrases, three intensity modes ────────────
const grooves = {
  kick: [
    phrase(['x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ x ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~']),
    phrase(['x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~', 'x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ x x ~ ~ ~ ~ ~']),
    phrase(['x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ x', 'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~', 'x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ x ~ ~', 'x ~ ~ ~ ~ x ~ ~ ~ x x ~ ~ ~ x ~']),
  ],
  snare: [
    phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x']),
    phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ x ~']),
    phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x', '~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ x ~ x ~']),
  ],
  ghost: [
    phrase(['~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~', '~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x', '~ ~ x ~ ~ ~ ~ x ~ x ~ ~ ~ x ~ ~']),
    phrase(['~ ~ ~ x ~ ~ ~ x ~ x ~ ~ ~ ~ x ~', '~ ~ ~ ~ ~ x ~ x ~ ~ ~ x ~ ~ ~ x', '~ x ~ ~ ~ ~ ~ x ~ x ~ ~ ~ x ~ ~', '~ ~ ~ x ~ ~ ~ x ~ x ~ x ~ ~ x x']),
    phrase(['~ ~ x ~ ~ ~ ~ x ~ x ~ ~ ~ ~ x ~', '~ x ~ ~ ~ x ~ x ~ ~ ~ x ~ ~ ~ x', '~ ~ ~ x ~ ~ ~ x ~ ~ x ~ ~ x ~ x', '~ x ~ x ~ ~ ~ x ~ x ~ x ~ ~ x x']),
  ],
  hat: [
    phrase(['x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~', 'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~', 'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~', 'x ~ x ~ x ~ x ~ x ~ x ~ x x x ~']),
    phrase(['x x x x x x x x x x x x x x x x', 'x x x x x x x x x x x x x x x x', 'x x x x x x x x x x x x x x x x', 'x x x x x x x x x x x ~ x x x x']),
    phrase(['x x x x x x x x x x x x x x x x', 'x x x x x x x ~ x x x x x x x x', 'x x x x x x x x x x x x x x x x', 'x x x ~ x x x x x x x ~ x x x x']),
  ],
}
const HVEL = m('.6 .22 .42 .24 .55 .22 .46 .26 .6 .22 .42 .24 .55 .22 .5 .3')
const RVEL = m('1 1 .6 .6 1 1 .6 .6 1 1 .6 .6 1 1 .6 .6')

// amen slices: 32 slices = 2 bars of 16ths at 136 BPM; speed() puts them on our grid
const AMEN = [
  m('<[0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15] [16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31]>'),
  m('<[0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15] [16 17 18 19 20 21 22 23 24 25 26 27 28 28 30 31]>'),
  m('<[16 17 18 3 20 21 22 7 24 25 10 11 12 13 14 31] [0 1 2 19 4 5 6 23 8 9 26 27 28 29 30 15]>'),
]
const AMEN_FILL = m('<~ ~ ~ ~ ~ ~ ~ [24 25 26 27 28 28 29 29 30 30 31 31 31 30 31 31]>')

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// soft keys: sine body, quiet triangle, a hint of the octave; no FM, no bells
const softKeys = (pat, g, cut, att, dec) => stack(
  pat.s('sine').gain(g).attack(att).decay(dec).sustain(0.15).release(1.2),
  pat.s('triangle').gain(g.mul(0.22)).attack(att).decay(dec.mul(0.6)).sustain(0.05).release(0.6),
  pat.ctranspose(12).s('sine').gain(g.mul(0.1)).attack(0.002).decay(0.18).sustain(0).release(0.1),
)
  .hpf(120).lpf(cut).lpq(1)
  .chorus(0.45)
  .tremolo(3.4).tremolodepth(0.22)
  .delay(0.3).delaytime(D3).delayfeedback(0.42)

// ── native arrange: one scene per section ─────────────────────────
const SCENE_DEFAULTS = {
  mode: 0, prog: 0, lead: 0,
  kick: 0, snare: 0, ghost: 0, hat: 0, oh: 0, ride: 0, amen: 0, fill: 0, crash: 0,
  sub: 0, tone: 0, rhodes: 0, arp: 0, pad: 0, glide: 0, shade: 0,
  air: 0, rain: 0, riser: 0,
}

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0. Shift the global automation curve
  // back by the section start so local cycle 0 reads the real global value.
  const autoAt = (path) => autoCurve(path).early(start)
  const mode = v.mode ?? 0
  const P = PROGS[v.prog ? 'B' : 'A']
  const LEAD = v.prog ? (v.lead ? LEAD_D : LEAD_B) : (v.lead ? LEAD_C : LEAD_A)
  return stack(
    // KICK - 909, muffled and round. It breathes the pads, it does not pump the bass.
    s('bd').bank('RolandTR909').struct(grooves.kick[mode])
      .gain(drums.kick.vol.mul(v.kick))
      .lpf(drums.kick.cut).lpq(1)
      .decay(drums.kick.decay).sustain(0).release(0.06)
      .duckorbit(3).duckdepth(0.3).duckattack(0.15),

    // SNARE - crisp 909 on 2 and 4 with a short room.
    s('sd').bank('RolandTR909').struct(grooves.snare[mode])
      .gain(drums.snare.vol.mul(v.snare))
      .hpf(200).lpf(drums.snare.cut)
      .room(verb.mul(0.2)).roomsize(fx.reverb.size),

    // GHOST SNARES - quiet shuffle around the backbeat.
    s('sd').bank('RolandTR909').struct(grooves.ghost[mode])
      .velocity(0.3)
      .gain(drums.ghost.vol.mul(v.ghost))
      .hpf(260).lpf(drums.ghost.cut)
      .pan(rand.range(0.4, 0.6))
      .room(verb.mul(0.3)).roomsize(fx.reverb.size),

    // HATS - 8ths in FLOAT, 16ths with accents later.
    s('hh').bank('RolandTR909').struct(grooves.hat[mode])
      .velocity(HVEL)
      .gain(drums.hat.vol.mul(v.hat))
      .hpf(5500).lpf(drums.hat.cut)
      .pan(sine.slow(7).range(0.4, 0.6)),

    s('oh').bank('RolandTR909')
      .struct(m('<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~] ~ [~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] ~>'))
      .gain(drums.oh.vol.mul(v.oh))
      .hpf(4500)
      .room(verb.mul(0.25)).roomsize(fx.reverb.size),

    // RIDE - the long soft wash on the 8ths.
    s('rd').bank('RolandTR909').struct(m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'))
      .velocity(RVEL)
      .gain(drums.ride.vol.mul(v.ride))
      .hpf(3000),

    // AMEN SLICES - sparse, low-passed, the classic break only as a texture.
    s('amencutup').n(AMEN[mode]).speed(BPM / 136).degradeBy(0.4)
      .gain(drums.amen.vol.mul(v.amen))
      .hpf(220).lpf(drums.amen.cut.mul(autoAt('drums.amen.cut')))
      .room(verb.mul(0.2)).roomsize(fx.reverb.size),

    // AMEN FILL - last bar of every 8.
    s('amencutup').n(AMEN_FILL).speed(BPM / 136).degradeBy(0.08)
      .gain(drums.amen.vol.mul(v.fill))
      .hpf(180).lpf(drums.amen.cut.mul(autoAt('drums.amen.cut')))
      .room(verb.mul(0.25)).roomsize(fx.reverb.size),

    // CRASH - on the first bar of every 8.
    s('cr').bank('RolandTR909').struct(m('<x ~ ~ ~ ~ ~ ~ ~>'))
      .gain(drums.crash.vol.mul(v.crash))
      .hpf(500).lpf(9000)
      .room(verb.mul(0.4)).roomsize(fx.reverb.size),

    // SUB - pure sine following the kick, dry and centred.
    P.sub.s('sine')
      .gain(low.sub.vol.mul(v.sub))
      .attack(0.01).release(0.25)
      .lpf(low.sub.cut)
      .pan(0.5)
      .orbit(2),

    // SUB TONE - triangle an octave up so the line survives small speakers.
    P.sub.ctranspose(12).s('triangle')
      .gain(low.tone.vol.mul(v.tone))
      .attack(0.01).release(0.2)
      .hpf(60).lpf(low.tone.cut)
      .pan(0.5)
      .orbit(2),

    // SOFT KEYS - uneven chord comping with chorus, slow tremolo and a dotted delay.
    softKeys(P.comp, keys.rhodes.vol.mul(v.rhodes), keys.rhodes.cut.mul(autoAt('keys.rhodes.cut')), keys.rhodes.att, keys.rhodes.dec)
      .room(verb.mul(0.8)).roomsize(fx.reverb.size)
      .pan(sine.slow(8).range(0.38, 0.62))
      .orbit(3),

    // DEW PLUCK - dotted figures over the chord tones, filtered saw, long echo.
    P.arp.s('sawtooth')
      .gain(keys.arp.vol.mul(v.arp))
      .attack(0.002).decay(0.22).sustain(0).release(0.1)
      .hpf(300).lpf(keys.arp.cut.mul(autoAt('keys.arp.cut'))).lpq(1)
      .lpenv(2).lpa(0.001).lpd(0.16).lps(0)
      .delay(0.4).delaytime(D3).delayfeedback(0.5)
      .pan(rand.range(0.25, 0.75))
      .room(verb.mul(0.7)).roomsize(fx.reverb.size)
      .orbit(3),

    // PAD - rootless chords, slow attack, filter opens through each section.
    P.pad.s('supersaw').detune(0.38)
      .gain(keys.pad.vol.mul(v.pad))
      .attack(keys.pad.att).decay(0.6).sustain(0.85).release(2.8)
      .hpf(160).lpf(keys.pad.cut.mul(autoAt('keys.pad.cut'))).lpq(1)
      .chorus(0.3)
      .pan(sine.slow(16).range(0.3, 0.7))
      .room(verb.mul(0.9)).roomsize(fx.reverb.size)
      .orbit(3),

    // GLIDE LEAD - a few long notes, the filter blooms after each attack.
    LEAD.s('supersaw').detune(0.3)
      .gain(keys.glide.vol.mul(v.glide))
      .attack(keys.glide.att).decay(0.5).sustain(0.75).release(2.4)
      .hpf(260).lpf(keys.glide.cut.mul(autoAt('keys.glide.cut'))).lpq(2)
      .lpenv(1.2).lpa(0.5).lpd(1.2).lps(0.5)
      .delay(0.38).delaytime(D3).delayfeedback(0.52)
      .pan(sine.slow(11).range(0.3, 0.7))
      .room(verb).roomsize(fx.reverb.size)
      .orbit(3),

    // SHADE - the same line an octave down, dark and slow, only in the peaks.
    LEAD.ctranspose(-12).s('sawtooth')
      .gain(keys.shade.vol.mul(v.shade))
      .attack(0.6).decay(0.6).sustain(0.7).release(2.4)
      .hpf(120).lpf(keys.shade.cut).lpq(1)
      .pan(0.62)
      .room(verb.mul(0.9)).roomsize(fx.reverb.size)
      .orbit(3),

    // AIR - slow pink-noise swells.
    s('pink').slow(4)
      .gain(atmos.air.vol.mul(v.air))
      .attack(2).release(2.5).sustain(0.8)
      .hpf(400).lpf(atmos.air.cut.mul(autoAt('atmos.air.cut')))
      .pan(sine.slow(9).range(0.2, 0.8)),

    // RAIN - fine crackle on top.
    s('crackle').density(0.5)
      .gain(atmos.rain.vol.mul(v.rain))
      .hpf(3000),

    // RISER - one long noise sweep across the BUILD.
    s('white').slow(8)
      .gain(atmos.riser.vol.mul(v.riser).mul(saw.range(0.3, 1).slow(8)))
      .lpf(saw.range(350, 8000).slow(8)).hpf(300),
  ).filter(audible)
}

// ── form: 176 bars ────────────────────────────────────────────────
const FORM = [
  { name: 'INTRO', bars: 16, values: { rhodes: 1, pad: 1, air: 1, rain: 1 } },
  { name: 'FLOAT', bars: 16, values: { mode: 0, ghost: 1, hat: 1, ride: 1, sub: 1, rhodes: 1, arp: 1, pad: 1, air: 1 } },
  { name: 'BUILD', bars: 8, values: { mode: 1, kick: 1, snare: 1, ghost: 1, hat: 1, amen: 1, fill: 1, crash: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, riser: 1 } },
  { name: 'DROP1', bars: 16, values: { mode: 1, kick: 1, snare: 1, ghost: 1, hat: 1, oh: 1, ride: 1, amen: 1, fill: 1, crash: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, air: 1 } },
  { name: 'DROP1B', bars: 16, values: { mode: 1, kick: 1, snare: 1, ghost: 1, hat: 1, oh: 1, ride: 1, amen: 1, fill: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, air: 1 } },
  { name: 'BREAK', bars: 16, values: { mode: 0, prog: 1, ghost: 1, hat: 1, ride: 1, crash: 1, sub: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, air: 1, rain: 1 } },
  { name: 'DROP2', bars: 16, values: { mode: 1, prog: 1, kick: 1, snare: 1, ghost: 1, hat: 1, oh: 1, ride: 1, amen: 1, fill: 1, crash: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, air: 1 } },
  { name: 'DROP2B', bars: 16, values: { mode: 2, kick: 1, snare: 1, ghost: 1, hat: 1, oh: 1, ride: 1, amen: 1, fill: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, lead: 1, air: 1 } },
  { name: 'BREAK2', bars: 8, values: { mode: 0, prog: 1, lead: 1, ghost: 1, hat: 1, crash: 1, sub: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, shade: 1, air: 1, rain: 1 } },
  { name: 'DROP3', bars: 16, values: { mode: 2, lead: 1, kick: 1, snare: 1, ghost: 1, hat: 1, oh: 1, ride: 1, amen: 1, fill: 1, crash: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, shade: 1, air: 1 } },
  { name: 'DROP3B', bars: 16, values: { mode: 2, prog: 1, kick: 1, snare: 1, ghost: 1, hat: 1, oh: 1, ride: 1, amen: 1, fill: 1, sub: 1, tone: 1, rhodes: 1, arp: 1, pad: 1, glide: 1, shade: 1, air: 1 } },
  { name: 'OUTRO', bars: 16, values: { mode: 0, ghost: 1, ride: 1, sub: 1, rhodes: 1, arp: 1, pad: 1, air: 1, rain: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
