// PSYTRANCE 03 · FOREST SPORE · 150 BPM · A phrygian dominant · 192 bars
// Dark forest psytrance, built from scratch — no samples or voices reused from
// the other tracks. One root (A), no chord progression: rolling bass, offbeat
// hats, a dark 303, a phrygian "question–answer" lead, and three synthesized
// forest textures — FM insect chirps, sine water drops and a pink-noise canopy.
// Harmonic color comes from the b2 (Bb) and b7 (G) of phrygian dominant.
// Guide: docs/psytrance/README.en.md. Recipes: docs/psytrance/strudel-recipes.en.md.
const BPM = 150
setcpm(BPM / 4)

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['straight', 'rolling', 'tribal', 'stomp'],
    bassVar: ['root', 'oct'],
    leadVar: ['serpent', 'wind', 'rolling'],
  },
}

// ── switches ─────────────────────────────────────────────────────
const play = slider(1, 0, 2, 1)      // 0 LOOP, 1 SONG, 2 HOLD
const mode = slider(0, 0, 3, 1)      // 4 grooves
const bassVar = slider(0, 0, 1, 1)   // root / oct
const leadVar = slider(0, 0, 2, 1)   // serpent / wind / rolling
const holdBar = slider(0, 0, 191, 1)

// ── globals ──────────────────────────────────────────────────────
const verb = slider(0.35, 0, 1, 0.01)
const duck = slider(0.5, 0, 1, 0.01)
const swing = slider(0.02, 0, 0.08, 0.005)

const instruments = {
  drums: {
    kick: {
      name: 'Kick',
      vol: slider(0.55, 0, 0.9, 0.01),
      tune: slider(1, 0.8, 1.2, 0.01),
      cut: slider(180, 50, 600, 5),
      shape: slider(0.45, 0, 0.9, 0.01),
      decay: slider(0.10, 0.05, 0.3, 0.005),
    },
    hats: {
      name: 'Closed hats',
      vol: slider(0.10, 0, 0.4, 0.01),
      cut: slider(11000, 50, 16000, 100),
      decay: slider(0.035, 0.01, 0.15, 0.005),
    },
    oh: {
      name: 'Open hat',
      vol: slider(0.09, 0, 0.4, 0.01),
      cut: slider(8000, 50, 14000, 100),
      decay: slider(0.16, 0.04, 0.4, 0.01),
    },
    clap: {
      name: 'Clap',
      vol: slider(0.20, 0, 0.6, 0.01),
      cut: slider(4500, 50, 12000, 50),
      decay: slider(0.12, 0.03, 0.4, 0.01),
    },
    shaker: {
      name: 'Shaker',
      vol: slider(0.08, 0, 0.3, 0.01),
      cut: slider(9000, 50, 16000, 100),
      decay: slider(0.05, 0.01, 0.2, 0.005),
    },
    rim: {
      name: 'Rim',
      vol: slider(0.09, 0, 0.3, 0.01),
      cut: slider(5000, 50, 12000, 50),
      decay: slider(0.05, 0.01, 0.2, 0.005),
      echo: slider(0.15, 0, 0.6, 0.01),
    },
    tom: {
      name: 'Tom',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(600, 50, 3000, 10),
      decay: slider(0.22, 0.05, 0.6, 0.01),
    },
    roll: {
      name: 'Snare roll',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(5000, 50, 12000, 50),
      decay: slider(0.06, 0.02, 0.2, 0.005),
    },
  },
  low: {
    sub: {
      name: 'Sub',
      vol: slider(0.20, 0, 0.8, 0.01),
      cut: slider(40, 35, 90, 1),
      decay: slider(0.08, 0.03, 0.2, 0.005),
    },
    bass: {
      name: 'Rolling bass',
      vol: slider(0.26, 0, 0.8, 0.01),
      cut: slider(410, 50, 2000, 10),
      res: slider(2, 0, 20, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.05, 0.02, 0.2, 0.005),
      drive: slider(1.2, 0, 4, 0.05),
    },
  },
  keys: {
    acid: {
      name: 'Acid 303',
      vol: slider(0.28, 0, 0.7, 0.01),
      cut: slider(120, 50, 1200, 5),
      res: slider(4, 0, 12, 0.5),
      env: slider(4.5, 0, 8, 0.1),
      decay: slider(0.055, 0.02, 0.2, 0.005),
      echo: slider(0.17, 0, 0.8, 0.01),
    },
    lead: {
      name: 'Forest lead',
      vol: slider(0.30, 0, 0.7, 0.01),
      cut: slider(1280, 50, 6000, 10),
      res: slider(2, 0, 16, 0.5),
      env: slider(2, 0, 6, 0.1),
      decay: slider(0.12, 0.03, 0.5, 0.005),
      det: slider(0.08, 0, 0.3, 0.005),
      echo: slider(0.40, 0, 0.9, 0.01),
    },
    chirp: {
      name: 'Insect chirp',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(2400, 50, 12000, 20),
      q: slider(3.5, 0.5, 16, 0.5),
      fm: slider(4, 0, 8, 0.1),
      ratio: slider(2.01, 1, 4, 0.01),
      decay: slider(0.05, 0.02, 0.2, 0.005),
      echo: slider(0.28, 0, 0.8, 0.01),
    },
    drop: {
      name: 'Water drop',
      vol: slider(0.18, 0, 0.5, 0.01),
      cut: slider(1800, 50, 8000, 20),
      decay: slider(0.12, 0.03, 0.5, 0.005),
      echo: slider(0.55, 0, 0.9, 0.01),
    },
    pad: {
      name: 'Air pad',
      vol: slider(0.10, 0, 0.4, 0.01),
      cut: slider(320, 50, 3000, 10),
      atk: slider(2, 0.1, 6, 0.1),
      rel: slider(4, 0.2, 8, 0.1),
      chorus: slider(0.5, 0, 1, 0.01),
    },
  },
  atmos: {
    canopy: {
      name: 'Canopy',
      vol: slider(0.05, 0, 0.2, 0.005),
      cut: slider(2500, 50, 12000, 50),
      lfo: slider(1, 0, 4, 0.05),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.11, 0, 0.5, 0.01),
      cut: slider(115, 50, 1000, 5),
      det: slider(0.03, 0, 0.4, 0.01),
      atk: slider(2, 0.1, 8, 0.1),
      rel: slider(2.3, 0.2, 8, 0.1),
    },
    riser: {
      name: 'Riser',
      vol: slider(0.07, 0, 0.4, 0.01),
      cut: slider(6000, 50, 12000, 20),
      hpf: slider(50, 50, 2000, 10),
    },
  },
  fx: {
    reverb: { size: slider(8, 0, 10, 0.5) },
    delay: {
      time: slider(0.375, 0.125, 0.75, 0.005),
      fb: slider(0.45, 0, 0.8, 0.01),
    },
  },
}
const { drums, low, keys, atmos, fx } = instruments

// ── TIMELINE: 192 bars, 12 sections, changes on 16-bar boundaries ─
const TIMELINE = [
  { at: 0,   len: 16, name: 'INTRO',    values: { kick: 1, hats: 0, oh: 0, clap: 0, shaker: 0, rim: 0, tom: 0, roll: 0, sub: 1, bass: 1, acid: 0, lead: 0, chirp: 0, drop: 0, pad: 1, drone: 1, canopy: 1, riser: 0, mode: 0, bassVar: 0, leadVar: 0 } },
  { at: 16,  len: 16, name: 'GROOVE',   values: { kick: 1, hats: 1, oh: 0, clap: 1, shaker: 1, rim: 0, tom: 0, roll: 0, sub: 1, bass: 1, acid: 1, lead: 0, chirp: 0, drop: 0, pad: 1, drone: 1, canopy: 1, riser: 0, mode: 0, bassVar: 0, leadVar: 0 } },
  { at: 32,  len: 16, name: 'LIFT',     values: { kick: 1, hats: 1, oh: 1, clap: 1, shaker: 1, rim: 1, tom: 0, roll: 0, sub: 1, bass: 1, acid: 1, lead: 1, chirp: 0, drop: 0, pad: 1, drone: 1, canopy: 1, riser: 0, mode: 1, bassVar: 0, leadVar: 0 } },
  { at: 48,  len: 16, name: 'GROOVE 2', values: { kick: 1, hats: 1, oh: 1, clap: 1, shaker: 1, rim: 1, tom: 0, roll: 0, sub: 1, bass: 1, acid: 1, lead: 0, chirp: 1, drop: 0, pad: 1, drone: 1, canopy: 1, riser: 0, mode: 2, bassVar: 1, leadVar: 0 } },
  { at: 64,  len: 16, name: 'BREAK',    values: { kick: 0, hats: 0, oh: 0, clap: 0, shaker: 0, rim: 0, tom: 0, roll: 0, sub: 0, bass: 0, acid: 0, lead: 1, chirp: 1, drop: 1, pad: 1, drone: 1, canopy: 1, riser: 1, mode: 0, bassVar: 0, leadVar: 1 } },
  { at: 80,  len: 16, name: 'BUILD',    values: { kick: 1, hats: 1, oh: 1, clap: 1, shaker: 1, rim: 1, tom: 1, roll: 1, sub: 1, bass: 1, acid: 1, lead: 1, chirp: 0, drop: 0, pad: 1, drone: 1, canopy: 1, riser: 1, mode: 3, bassVar: 0, leadVar: 0 } },
  { at: 96,  len: 16, name: 'DROP',     values: { kick: 1, hats: 1, oh: 1, clap: 1, shaker: 1, rim: 1, tom: 0, roll: 0, sub: 1, bass: 1, acid: 1, lead: 1, chirp: 1, drop: 1, pad: 1, drone: 0, canopy: 1, riser: 0, mode: 1, bassVar: 0, leadVar: 0 } },
  { at: 112, len: 16, name: 'GROOVE 3', values: { kick: 1, hats: 1, oh: 0, clap: 0, shaker: 1, rim: 0, tom: 0, roll: 0, sub: 1, bass: 1, acid: 1, lead: 0, chirp: 1, drop: 1, pad: 1, drone: 1, canopy: 1, riser: 0, mode: 2, bassVar: 1, leadVar: 0 } },
  { at: 128, len: 16, name: 'PEAK',     values: { kick: 1, hats: 1, oh: 1, clap: 1, shaker: 1, rim: 1, tom: 0, roll: 0, sub: 1, bass: 1, acid: 1, lead: 1, chirp: 1, drop: 1, pad: 1, drone: 0, canopy: 1, riser: 0, mode: 1, bassVar: 0, leadVar: 0 } },
  { at: 144, len: 16, name: 'PEAK 2',   values: { kick: 1, hats: 1, oh: 1, clap: 1, shaker: 1, rim: 1, tom: 1, roll: 0, sub: 1, bass: 1, acid: 1, lead: 1, chirp: 1, drop: 0, pad: 1, drone: 0, canopy: 1, riser: 0, mode: 3, bassVar: 1, leadVar: 0 } },
  { at: 160, len: 16, name: 'BREAK 2',  values: { kick: 0, hats: 0, oh: 0, clap: 0, shaker: 0, rim: 0, tom: 0, roll: 0, sub: 0, bass: 0, acid: 1, lead: 1, chirp: 1, drop: 1, pad: 1, drone: 1, canopy: 1, riser: 1, mode: 0, bassVar: 0, leadVar: 1 } },
  { at: 176, len: 16, name: 'OUTRO',    values: { kick: 0, hats: 0, oh: 0, clap: 0, shaker: 0, rim: 0, tom: 0, roll: 0, sub: 0, bass: 0, acid: 0, lead: 0, chirp: 0, drop: 1, pad: 1, drone: 1, canopy: 1, riser: 0, mode: 0, bassVar: 0, leadVar: 1 } },
]

// ── AUTOMATION: section-level cutoff movement, native (arrange) ──
const AUTOMATION = [
  { path: 'low.bass.cut',   points: [[0, 0.8], [16, 1], [64, 0.9], [80, 1.1], [96, 1], [160, 0.9], [176, 0.8], [192, 0.2]] },
  { path: 'keys.acid.cut',  points: [[16, 0.7], [32, 0.9], [64, 1.1], [80, 1.0], [96, 1.2], [128, 1.4], [160, 1.1], [176, 0.6], [192, 0.2]] },
  { path: 'keys.lead.cut',  points: [[32, 0.7], [64, 0.8], [80, 1.0], [96, 1.2], [128, 1.4], [160, 1.1], [192, 0.2]] },
  { path: 'keys.pad.cut',   points: [[0, 0.6], [64, 0.4], [80, 1], [160, 1.4], [192, 0.2]] },
  { path: 'atmos.canopy.cut', points: [[0, 0.6], [64, 1.2], [80, 0.8], [160, 1.4], [192, 0.3]] },
]

const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))
const autoCurve = (path) => {
  const lane = AUTOMATION.find((a) => a.path === path)
  const pts = lane?.points || []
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
const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (let i = 0; i < TIMELINE.length; i++) {
    const sec = TIMELINE[i]
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    const next = i + 1 < TIMELINE.length ? TIMELINE[i + 1].at : TL_TOTAL
    if (next - sec.at > 0) segs.push([next - sec.at, pure(last)])
  }
  return arrange(...segs)
}
const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  for (let i = 0; i < TIMELINE.length; i++) {
    if (bar < TIMELINE[i].at + TIMELINE[i].len) return i
  }
  return TIMELINE.length - 1
}
const holdIndex = holdBar.fmap((bar) => sectionAt(Math.max(0, Math.round(bar))))
const sectionValue = (key) =>
  holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) => {
  const base = tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeAuto = autoSwitch('mode', mode)
const bassAuto = autoSwitch('bassVar', bassVar)
const leadAuto = autoSwitch('leadVar', leadVar)
const autoValueAt = (path, bar) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  if (!pts.length) return 1
  if (bar < pts[0][0]) return 1
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (bar <= b) return a === b ? vb : va + ((vb - va) * (bar - a)) / (b - a)
  }
  return pts[pts.length - 1][1]
}
const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))
const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
const gateOf = (key, loopLevel = pure(1)) => tlOr(key, loopLevel).fmap((v) => v > 0.001)

// ── MATERIAL (A phrygian dominant: a bb c# d e f g) ──────────────
// Rolling bass: K-b-b-b, 12 notes/bar, three 16ths between kicks.
const bassPat = m('~ x x x ~ x x x ~ x x x ~ x x x')
const subLine = note(m('a1')).struct(bassPat)
// bassVar root = constant A1; oct = a1×3 then a2 (4-bar reset to the octave).
const bassPitch = bassAuto.pick([
  note(m('a1')),
  note(m('<a1 a1 a1 a2>')),
])

// Acid 303: 16th ostinato on A with b2 (Bb) and b7 (G) colors; occasional +oct.
const acidLine = note(m('a2 a2 bb2 a2 a2 g2 a2 bb2 a2 a2 g2 a2 bb2 a2 g2 a2'))
  .sometimesBy(0.12, (x) => x.add(note(12)))

// Forest lead: short question–answer motifs, phrygian b2 (Bb) is the color.
const leadLine = leadAuto.pick([
  note(m('<[a4 ~ bb4 ~ a4 ~ ~ ~ c#5 ~ ~ ~ ~ ~ ~ ~] [e5 ~ f5 ~ e5 ~ bb4 a4 ~ ~ ~ ~ ~ ~ ~]>')),
  note(m('<[a4 ~ ~ ~ bb4 ~ ~ ~ a4 ~ ~ ~ ~ ~ ~ ~] [c#5 ~ ~ ~ bb4 ~ ~ ~ a4 ~ ~ ~ ~ ~ ~ ~]>')),
  note(m('<[a4 bb4 a4 ~ g4 a4 bb4 a4 g4 a4 bb4 a4 g4 a4 ~ ~] [c#5 bb4 a4 ~ g4 a4 bb4 a4 g4 c#5 bb4 a4 g4 ~ ~ ~]>')),
])

// Insect chirp: sparse high FM blips, semi-random fifth up.
const chirpLine = note(m('a5 ~ ~ ~ bb5 ~ ~ ~ ~ c#6 ~ ~ ~ ~ ~ ~ ~'))
  .sometimesBy(0.35, (x) => x.add(note(7)))

// Water drop: a slow drip, one note per bar, pitch cycling a→e→c#→e.
const dropLine = note(m('<a4 e4 c#5 e4>'))

// Air pad: bare fifth (A + E), no third — dark and clash-free.
const padLine = note(m('[a2,e3]'))

// ── groove grids (mode 0..3) ─────────────────────────────────────
const grooves = {
  hats: [
    m('x*16'),
    m('x ~ x x ~ x x ~ x ~ x x ~ x x ~'),
    m('x ~ ~ x ~ x ~ ~ x ~ ~ x ~ x ~ x'),
    m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  ],
  clap: [
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x'),
    m('~ ~ x ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~'),
    m('~ ~ ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ ~ ~'),
  ],
  shaker: [
    m('x*16'),
    m('~ x ~ x ~ x ~ x ~ x ~ x ~ x ~ x'),
    m('x ~ x x ~ x x ~ x ~ x x ~ x x ~'),
    m('x*8'),
  ],
  rim: [
    m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
    m('~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~'),
    m('~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ x ~ x'),
    m('~ ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x'),
  ],
}
const groove = (part) => modeAuto.pick(grooves[part])

// ── LAYERS ───────────────────────────────────────────────────────

// Kick — 4-on-floor, short, tuned, ducked by the bass via orbit 2.
$: s('bd').struct(m('x*4'))
  .speed(drums.kick.tune)
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .shape(drums.kick.shape).lpf(drums.kick.cut).lpq(1)
  .decay(drums.kick.decay).sustain(0).release(0.01)
  .duckorbit(2).duckdepth(duck).duckattack(0.01)
  .mask(gateOf('kick')).filter(audible)

// Closed hats — 16ths, mode changes the grid, accents carry the drive.
$: s('hh').struct(groove('hats'))
  .gain(drums.hats.vol.mul(tlOr('hats')).mul(m('[.8 .35 .55 .3]*4')))
  .lpf(drums.hats.cut).hpf(900)
  .decay(drums.hats.decay).sustain(0)
  .swingBy(swing, 8)
  .mask(gateOf('hats')).filter(audible)

// Open hat — offbeat (third 16th of each quarter).
$: s('oh').struct(m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~'))
  .gain(drums.oh.vol.mul(tlOr('oh')))
  .lpf(drums.oh.cut).hpf(400)
  .decay(drums.oh.decay).sustain(0)
  .room(verb.mul(0.35)).roomsize(fx.reverb.size)
  .mask(gateOf('oh')).filter(audible)

// Clap — on 2 and 4; modes add syncopation.
$: s('cp').struct(groove('clap'))
  .gain(drums.clap.vol.mul(tlOr('clap')))
  .lpf(drums.clap.cut).hpf(300).lpq(2)
  .decay(drums.clap.decay).sustain(0)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('clap')).filter(audible)

// Shaker — mode-dependent grid.
$: s('sh').struct(groove('shaker'))
  .gain(drums.shaker.vol.mul(tlOr('shaker')).mul(m('[.6 .3 .5 .25]*4')))
  .lpf(drums.shaker.cut).hpf(1200)
  .decay(drums.shaker.decay).sustain(0)
  .mask(gateOf('shaker')).filter(audible)

// Rim — wood knock, syncopated, short echo.
$: s('rim').struct(groove('rim'))
  .gain(drums.rim.vol.mul(tlOr('rim')))
  .lpf(drums.rim.cut).hpf(800).lpq(2)
  .decay(drums.rim.decay).sustain(0)
  .delay(drums.rim.echo).delaytime(fx.delay.time).delayfeedback(fx.delay.fb.mul(0.6))
  .mask(gateOf('rim')).filter(audible)

// Tom — sparse phrase-end fill, not every bar.
$: s('lt').struct(m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~'))
  .sometimesBy(0.4, (x) => x.struct(m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x x ~')))
  .gain(drums.tom.vol.mul(tlOr('tom')))
  .lpf(drums.tom.cut).lpq(2)
  .decay(drums.tom.decay).sustain(0)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('tom')).filter(audible)

// Snare roll — BUILD only; in LOOP it stays off.
$: s('sd').struct(m('x*16'))
  .gain(drums.roll.vol.mul(tlOr('roll', pure(0))).mul(m('[.3 .45 .6 .75]*4')))
  .lpf(drums.roll.cut).hpf(180)
  .decay(drums.roll.decay).sustain(0)
  .room(verb.mul(0.25)).roomsize(fx.reverb.size)
  .mask(gateOf('roll', pure(0))).filter(audible)

// Sub — pure sine root, ducked with the kick.
$: subLine.s('sine').label('low.sub')
  .gain(low.sub.vol.mul(tlOr('sub')))
  .lpf(low.sub.cut).lpq(1)
  .attack(0.002).decay(low.sub.decay).sustain(0).release(0.02)
  .orbit(2)
  .mask(gateOf('sub')).filter(audible)

// Rolling bass — saw, 24 dB filter, short notes, light saturation.
$: bassPitch.struct(bassPat).s('sawtooth').label('low.bass')
  .gain(low.bass.vol.mul(tlOr('bass')))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut'))).lpq(low.bass.res).ftype('24db')
  .lpenv(low.bass.env).lpa(0.002).lpd(low.bass.decay).lpsustain(0)
  .decay(low.bass.decay).sustain(0).release(0.02)
  .distort(low.bass.drive)
  .clip(0.9)
  .orbit(2)
  .mask(gateOf('bass')).filter(audible)

// Acid 303 — low base, deep envelope, ladder filter, clean (no distortion).
$: acidLine.s('sawtooth').label('keys.acid')
  .gain(keys.acid.vol.mul(tlOr('acid')))
  .lpf(keys.acid.cut.mul(autoAt('keys.acid.cut'))).lpq(keys.acid.res).ftype('ladder')
  .lpenv(keys.acid.env).lpa(0.002).lpd(keys.acid.decay).lpsustain(0.05)
  .decay(keys.acid.decay).sustain(0.1).release(0.03)
  .delay(keys.acid.echo).delaytime(fx.delay.time).delayfeedback(fx.delay.fb.mul(0.7))
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('acid')).filter(audible)

// Forest lead — saw + detune, slow filter movement, delay/reverb.
$: leadLine.s('sawtooth').unison(2).detune(keys.lead.det).label('keys.lead')
  .gain(keys.lead.vol.mul(tlOr('lead')))
  .lpf(keys.lead.cut.mul(autoAt('keys.lead.cut')).mul(perlin.slow(8).range(0.8, 1.2))).lpq(keys.lead.res)
  .lpenv(keys.lead.env).lpa(0.003).lpd(keys.lead.decay).lpsustain(0.1)
  .decay(keys.lead.decay).sustain(0.25).release(0.15)
  .delay(keys.lead.echo).delaytime(fx.delay.time).delayfeedback(fx.delay.fb.mul(0.8))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.4, 0.6))
  .mask(gateOf('lead')).filter(audible)

// Insect chirp — FM sine blips, bandpass, random pan, short echo.
$: chirpLine.s('sine').fmi(keys.chirp.fm).fmh(keys.chirp.ratio).label('keys.chirp')
  .gain(keys.chirp.vol.mul(tlOr('chirp')))
  .bpf(keys.chirp.cut.mul(rand.range(0.6, 1.4))).bpq(keys.chirp.q)
  .attack(0.001).decay(keys.chirp.decay).sustain(0).release(0.02)
  .delay(keys.chirp.echo).delaytime(fx.delay.time).delayfeedback(fx.delay.fb.mul(0.6))
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .pan(rand.range(0.2, 0.8))
  .mask(gateOf('chirp')).filter(audible)

// Water drop — resonant sine pings with long echo, the forest drip.
$: dropLine.s('sine').label('keys.drop')
  .gain(keys.drop.vol.mul(tlOr('drop')))
  .lpf(keys.drop.cut.mul(sine.slow(8).range(0.6, 1.4))).lpq(4)
  .attack(0.001).decay(keys.drop.decay).sustain(0).release(0.02)
  .delay(keys.drop.echo).delaytime(fx.delay.time).delayfeedback(fx.delay.fb.mul(0.8))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .pan(rand.range(0.3, 0.7))
  .mask(gateOf('drop')).filter(audible)

// Air pad — bare fifth drone, slow attack, wide reverb.
$: padLine.slow(2).s('sawtooth').unison(3).detune(0.2).label('keys.pad')
  .gain(keys.pad.vol.mul(tlOr('pad')))
  .lpf(keys.pad.cut.mul(autoAt('keys.pad.cut')).mul(perlin.slow(16).range(0.6, 1.4))).lpq(2)
  .attack(keys.pad.atk).decay(2).sustain(0.8).release(keys.pad.rel)
  .chorus(keys.pad.chorus)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .mask(gateOf('pad')).filter(audible)

// Drone — static A pedal, slight detune, dark lowpass.
$: note(m('a1')).slow(4).s('sawtooth').unison(2).detune(atmos.drone.det).label('atmos.drone')
  .gain(atmos.drone.vol.mul(tlOr('drone')))
  .lpf(atmos.drone.cut).lpq(2)
  .attack(atmos.drone.atk).decay(2).sustain(0.9).release(atmos.drone.rel)
  .room(verb.mul(0.8)).roomsize(fx.reverb.size)
  .mask(gateOf('drone')).filter(audible)

// Canopy — pink noise, slow moving band, the forest air.
$: s('pink').struct(m('x*2'))
  .gain(atmos.canopy.vol.mul(tlOr('canopy')).mul(perlin.slow(atmos.canopy.lfo).range(0.2, 1)))
  .hpf(sine.slow(16).range(300, 5000)).lpf(atmos.canopy.cut.mul(autoAt('atmos.canopy.cut')))
  .room(verb.mul(1)).roomsize(fx.reverb.size)
  .mask(gateOf('canopy')).filter(audible)

// Riser — one long noise sweep; in LOOP it stays off.
$: s('white').slow(4)
  .gain(atmos.riser.vol.mul(tlOr('riser', pure(0))))
  .hpf(atmos.riser.hpf).lpf(atmos.riser.cut)
  .lpenv(2).lpa(6).lpd(2).lpsustain(0.2)
  .attack(2).decay(2).sustain(0.7).release(1.2)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('riser', pure(0))).filter(audible)

// ──────────────────────────────────────────────────────────────────
//  Form: INTRO 16 (kick+bass+drone+canopy) → GROOVE → LIFT → GROOVE 2 →
//  BREAK 16 (forest only: lead/chirp/drop/riser) → BUILD 16 (roll+toms) →
//  DROP → GROOVE 3 → PEAK → PEAK 2 → BREAK 2 → OUTRO (no drums, the forest
//  remains, cutoffs fade dark). One root A, phrygian dominant; the b2 (Bb)
//  and b7 (G) carry the darkness. Bass sub ≤40, top ~410, all in orbit 2.
