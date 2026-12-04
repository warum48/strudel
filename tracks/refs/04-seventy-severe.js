// 170 SEVERE · 170 BPM · G phrygian · severe DnB sketch
// Source: https://www.youtube.com/watch?v=Z2_oFD9DMd0
// Switch Angel, "Coding Drum and Bass music like It's the year 3000"
// Segment: 2:50-7:00, chapter "Building the drum and bass".
// Extraction notes: docs/VIDEO-EXTRACTION-2026-12-04.md
//
// Recovered at 2:50:
//   setCpm(170/4); setScale("g:phrygian")
//   n("<0 1 7 0 1 15 0 1 7 1>*8").sub(14).sc()
//     .s("supersaw").unison(4).detune(rand).wt(.5)
//     .dist("2.5:.6").acidenv(slider(.415)).lpq(6).lpd(.6).room(0).o(3)
//   // .crush(4), .fm(1).fmh(2.02) stayed commented in the stream
// A kick enters around 3:50: s("dbd").beat("0,10",16); by 4:20 it has
// .duck(3), and the bass gets .rib(0,1/4) with acidenv ~0.3.
//
// Section changes are the appearance of kick/hats. Acid env, bass cutoff and
// duck depth are section-anchored automation: they are knob moves, not form.
// Scale degrees are written as explicit notes for the node checks. Unknown
// local helpers `sc`, `rib` and the `dbd` sample are noted, not faked.

const BPM = 170
setcpm(BPM / 4) // one cycle = one 4/4 bar = 1412 ms

const SLIDER_PX = 180
if (typeof document !== 'undefined' && !document.getElementById('slider-w')) {
  const st = document.createElement('style')
  st.id = 'slider-w'
  st.textContent = '.cm-slider input { width: ' + SLIDER_PX + 'px !important; }'
  document.head.appendChild(st)
}

if (typeof document !== 'undefined' && !window.__sliderSync) {
  const syncSliders = () => {
    const m = window.strudelMirror
    if (!m || !m.editor) return
    const doc = m.editor.state.doc
    for (const el of document.querySelectorAll('.cm-slider input')) {
      if (typeof el.from !== 'number') continue
      const t = doc.sliceString(el.from, el.from + 24).match(/^-?\d+(?:\.\d+)?/)
      if (!t) continue
      if (el.originalValue !== t[0]) el.originalValue = t[0]
      if (Number(el.value) !== Number(t[0])) el.value = t[0]
    }
  }
  window.__sliderSync = setInterval(syncSliders, 200)
  document.addEventListener('scroll', () => requestAnimationFrame(syncSliders), true)
  document.addEventListener('pointerdown', syncSliders, true)
}

// Switch Angel's acidenv, inline: env depth 0..1 becomes a usable 303 sweep.
register('acidenv', (x, pat) => pat.lpf(100).lpenv(x * 9).lps(0.2).lpd(0.12).lpq(2))

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1)
const holdBar = slider(0, 0, 48, 1)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.4, 0, 0.5, 0.01),
      cut: slider(260, 50, 900, 10),
      duck: slider(0.55, 0, 1, 0.01),
    },
    hat: { name: 'Hats', vol: slider(0.1, 0, 0.35, 0.01) },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Severe bass',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(900, 50, 4000, 50),
      acid: slider(0.3, 0, 1, 0.001),
      drive: slider(0.6, 0, 1, 0.01),
    },
  },
  keys: {
    name: 'Keys',
    pad: { name: 'Phrygian pad', vol: slider(0.22, 0, 0.6, 0.01), cut: slider(1400, 50, 5000, 50) },
  },
  fx: { reverb: { name: 'Reverb', size: slider(4, 1, 8, 0.5) } },
}
const { drums, low, keys, fx } = instruments
const verb = slider(0.4, 0, 1, 0.01)

// ── form: 48 bars ─────────────────────────────────────────────────
const TIMELINE = [
  { bars: 8, name: 'BASS ONLY', values: { bass: 1, kick: 0, hat: 0, pad: 1 } },
  { bars: 8, name: 'KICK IN', values: { bass: 1, kick: 1, hat: 0, pad: 1 } },
  { bars: 8, name: 'ACID MOVE', values: { bass: 1, kick: 1, hat: 0, pad: 1 } },
  { bars: 8, name: 'DUCK', values: { bass: 1, kick: 1, hat: 1, pad: 1 } },
  { bars: 8, name: 'ROLL', values: { bass: 1, kick: 1, hat: 1, pad: 1 } },
  { bars: 8, name: 'OUTRO', values: { bass: 1, kick: 0, hat: 0, pad: 1 } },
]

const AUTOMATION = [
  { path: 'low.bass.acid', points: [['BASS ONLY', 0, 0.45], ['KICK IN', 0, 0.4], ['ACID MOVE', 0, 0.3], ['ACID MOVE', 7, 0.55], ['DUCK', 0, 0.3], ['ROLL', 0, 0.42], ['OUTRO', 0, 0.25]] },
  { path: 'low.bass.cut', points: [['BASS ONLY', 0, 0.7], ['KICK IN', 0, 0.85], ['ACID MOVE', 0, 1], ['DUCK', 0, 0.9], ['ROLL', 0, 1.1], ['OUTRO', 0, 0.7]] },
  { path: 'low.bass.drive', points: [['BASS ONLY', 0, 0.6], ['ACID MOVE', 0, 0.85], ['ROLL', 0, 1], ['OUTRO', 0, 0.6]] },
  { path: 'drums.kick.duck', points: [['KICK IN', 0, 0.3], ['DUCK', 0, 0.9], ['ROLL', 0, 1], ['OUTRO', 0, 0.3]] },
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
const sectionValue = (key) =>
  holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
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
const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))

// ── material ──────────────────────────────────────────────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
// @roots g ab g ab
const PAD = phrase([
  '[g3,bb3,f4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[ab3,c4,eb4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[g3,bb3,f4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[ab3,c4,eb4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
const BASS = phrase([
  'g1 ab1 g1 ~ g1 ab1 g1 ~ ab1 g1 ab1 ~ g1 ~ ab1 ~',
  'g1 ab1 g1 ~ g1 ab1 g1 ~ ab1 g1 ab1 ~ g1 ~ ab1 ~',
  'g1 ab1 g1 ~ g1 ab1 g1 ~ ab1 g1 ab1 ~ g1 ~ ab1 ~',
  'g1 ab1 g1 ~ g1 ab1 g1 ~ ab1 g1 ab1 ~ g1 ~ ab1 ~',
])

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ── lanes ─────────────────────────────────────────────────────────

// SEVERE BASS — the stream's n(...) degrees written as G-phrygian notes.
// `sc()` / `rib(0,1/4)` are not available locally; their role (shortening and
// ribbon articulation) is carried by the clip and the written rests.
$: note(BASS).s('supersaw').unison(2)
  .gain(low.bass.vol.mul(tlOr('bass')))
  .detune(rand).wt(0.5)
  .distort(m('2.5:.6'))
  .acidenv(low.bass.acid.mul(autoAt('low.bass.acid')))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut')))
  .lpq(6).lpd(0.6).clip(0.85)
  .distort(low.bass.drive.mul(autoAt('low.bass.drive')))
  .hpf(35).orbit(3)
  .mask(gateOf('bass'))
  .filter(audible)
  ._pianoroll()

// KICK — `s("dbd").beat("0,10",16)` translated to hits on steps 0 and 10.
// The sample `dbd` is not in our bundle; a muffled 909 bd carries the part.
$: s('bd').bank('RolandTR909')
  .struct(m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~'))
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .lpf(drums.kick.cut)
  .decay(0.14).sustain(0).release(0.04)
  .duckorbit(3).duckdepth(drums.kick.duck.mul(autoAt('drums.kick.duck')))
  .mask(gateOf('kick'))
  .filter(audible)

// HATS — sparse top layer for the later sections, absent from the early sketch.
$: s('hh').bank('RolandTR909').struct(m('x ~ x ~ ~ x x ~ x ~ x ~ ~ x x ~'))
  .gain(drums.hat.vol.mul(tlOr('hat')))
  .hpf(6500)
  .mask(gateOf('hat'))
  .filter(audible)

// PAD — a quiet phrygian bed so the one-note bass is not floating in a void.
$: note(PAD).s('sawtooth')
  .gain(keys.pad.vol.mul(tlOr('pad')))
  .lpf(keys.pad.cut)
  .attack(0.5).release(1.2)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .orbit(3)
  .mask(gateOf('pad'))
  .filter(audible)
