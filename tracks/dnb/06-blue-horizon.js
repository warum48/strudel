// BLUE HORIZON · 172 BPM · D Dorian · atmospheric drum & bass
// Written from scratch for the relative TIMELINE convention. Not a copy of any
// earlier track in this repo.
//
// Production references used (read before writing):
// - MusicTech, "How to make an atmospheric DnB beat in 10 minutes":
//   https://musictech.com/tutorials/tips/make-an-atmospheric-dnb-beat-in-10-minutes-with-free-plugins/
//   165+ BPM, break chopped on 8ths with kick on 1 and snare on 2; Gm7 pad with
//   doubled low root; 8th-note electric-piano polymeter; sine 808 sub with a
//   short pitch drop; subtle phaser + 3/16 delay on the keys.
// - BeatKey liquid DnB guide: https://beatkey.app/how-to-make-liquid-dnb-music
//   170-174 BPM; melodic sub follows the chords (D-A-F-C in D minor); ghost
//   snares at 2.5 and 4.5; pads high-passed at 200 Hz with 4-6 s hall reverb;
//   Rhodes high-passed at 120 Hz, tremolo 3-5 Hz, dotted-8th delay (436 ms at
//   172 BPM); D Dorian i7-IV7 lift and the LTJ "static chord, walking bass"
//   move D-C-B-A; 16-bar intro / 32-bar verse / breakdown / second drop.
//   The published intro is shortened to 4 bars here so the break is audible
//   from the first play.
// - DNB Academy jungle guide: https://app.dnbacademy.net/learn/how-to-make-jungle
//   chop by transient, keep ghosts low, contrast wet breakdown with dry drop.
//
// Sound plan: soft `amen` edits (no hard kick layer), warm sine sub walking
// D-C-B-A under a held Dm9, two wide pad textures, a tremolo'd FM-Rhodes
// polymeter, and a very quiet vinyl-air bed. `mode` = break density,
// `harmony` = Dorian B / Aeolian Bb in the Rhodes answer. Strong changes are
// TIMELINE gates; the slow filter/delay/reverb moves are AUTOMATION.

const BPM = 172
setcpm(BPM / 4) // one cycle = one 4/4 bar = 1395 ms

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

if (typeof samples === 'function') {
  samples('github:tidalcycles/dirt-samples')
}

// -- console ---------------------------------------------------------------
const instruments = {
  drums: {
    name: 'Drums',
    edit: {
      name: 'Amen edit',
      vol: slider(0.6, 0, 0.8, 0.01),
      cut: slider(8200, 50, 12000, 50),
    },
    ghost: {
      name: 'Ghost snare',
      vol: slider(0.14, 0, 0.3, 0.01),
      cut: slider(5200, 50, 9000, 50),
    },
    roll: {
      name: '16th roll',
      vol: slider(0.08, 0, 0.25, 0.01),
      cut: slider(7000, 50, 11000, 50),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Walking sub',
      vol: slider(0.62, 0, 0.9, 0.01),
      cut: slider(220, 50, 600, 10),
      drop: slider(0.8, 0, 2, 0.05),
      decay: slider(0.18, 0.05, 0.5, 0.01),
    },
  },
  keys: {
    name: 'Keys',
    rhodes: {
      name: 'FM Rhodes',
      vol: slider(0.28, 0, 0.6, 0.01),
      cut: slider(3200, 50, 6000, 50),
      trem: slider(4.2, 0, 8, 0.1),
      echo: slider(0.28, 0, 0.6, 0.01),
      fm: slider(2, 0, 6, 0.1),
    },
  },
  pads: {
    name: 'Pads',
    bed: {
      name: 'Chord bed',
      vol: slider(0.2, 0, 0.5, 0.01),
      cut: slider(1500, 50, 5000, 50),
      chorus: slider(0.4, 0, 1, 0.05),
    },
    bloom: {
      name: 'Filter bloom',
      vol: slider(0.12, 0, 0.35, 0.01),
      cut: slider(1100, 50, 4200, 50),
    },
  },
  atmos: {
    name: 'Atmos',
    air: {
      name: 'Vinyl air',
      vol: slider(0.014, 0, 0.04, 0.001),
      cut: slider(7200, 50, 12000, 50),
    },
  },
  fx: {
    reverb: {
      name: 'Hall',
      size: slider(6, 2, 9, 0.5),
    },
  },
}
const { drums, low, keys, pads, atmos, fx } = instruments
const verb = slider(0.5, 0, 1, 0.01)

// Break density: 0 = straight edit, 1 = ghosts at 2.5/4.5, 2 = added 16ths.
const mode = slider(1, 0, 2, 1)
// Rhodes answer: 0 = Aeolian Bb, 1 = Dorian B (the Good Looking lift).
const harmony = slider(1, 0, 1, 1)
const hQ = harmony.seg(1 / 8)

const play = slider(1, 0, 2, 1)
const holdBar = slider(0, 0, 144, 1)
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
// @switches mode=straight,ghost,roll harmony=aeolian,dorian

// -- form: 144 bars, all section lengths relative ---------------------------
// The edit is on from bar 1: a 16-bar pad-only intro hid the drums for ~22 s.
const TIMELINE = [
  { bars: 4, name: 'HORIZON', values: { bed: 1, bloom: 1, air: 1, edit: 1, ghost: 0, roll: 0, rhodes: 0, sub: 1 } },
  { bars: 12, name: 'FIRST LIGHT', values: { bed: 1, bloom: 1, air: 1, edit: 1, ghost: 0, roll: 0, rhodes: 1, sub: 1 } },
  { bars: 32, name: 'DRIVE', values: { bed: 1, bloom: 1, air: 1, edit: 1, ghost: 1, roll: 0, rhodes: 1, sub: 1 } },
  { bars: 16, name: 'OPEN SKY', values: { bed: 1, bloom: 1, air: 1, edit: 0, ghost: 0, roll: 0, rhodes: 1, sub: 1 } },
  { bars: 32, name: 'SECOND DRIVE', values: { bed: 1, bloom: 1, air: 1, edit: 1, ghost: 1, roll: 1, rhodes: 1, sub: 1 } },
  { bars: 16, name: 'AFTERGLOW', values: { bed: 1, bloom: 1, air: 1, edit: 0, ghost: 0, roll: 0, rhodes: 1, sub: 0 } },
  { bars: 16, name: 'DISTANT', values: { bed: 1, bloom: 1, air: 1, edit: 1, ghost: 0, roll: 0, rhodes: 0, sub: 1 } },
  { bars: 16, name: 'FADE', values: { bed: 1, bloom: 0, air: 1, edit: 0, ghost: 0, roll: 0, rhodes: 0, sub: 0 } },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const AUTOMATION = [
  { path: 'drums.edit.cut', points: [
    ['FIRST LIGHT', 0, 0.55], ['DRIVE', 0, 0.8], ['DRIVE', 24, 1],
    ['OPEN SKY', 0, 0.6], ['SECOND DRIVE', 0, 1], ['SECOND DRIVE', 24, 1.12],
    ['AFTERGLOW', 0, 0.55], ['DISTANT', 0, 0.7], ['FADE', 0, 0.4],
  ] },
  { path: 'pads.bloom.cut', points: [
    ['HORIZON', 0, 0.55], ['FIRST LIGHT', 0, 0.8], ['DRIVE', 0, 0.95],
    ['OPEN SKY', 0, 1.2], ['SECOND DRIVE', 0, 1], ['AFTERGLOW', 8, 1.3],
    ['DISTANT', 0, 0.8], ['FADE', 0, 0.5],
  ] },
  { path: 'keys.rhodes.echo', points: [
    ['HORIZON', 0, 0.2], ['FIRST LIGHT', 0, 0.4], ['DRIVE', 16, 0.65],
    ['OPEN SKY', 0, 1.1], ['SECOND DRIVE', 0, 0.7], ['AFTERGLOW', 0, 1.2],
    ['FADE', 0, 0.4],
  ] },
  { path: 'fx.reverb.size', points: [
    ['HORIZON', 0, 0.75], ['FIRST LIGHT', 0, 0.9], ['DRIVE', 0, 1],
    ['OPEN SKY', 0, 1.35], ['SECOND DRIVE', 0, 1], ['AFTERGLOW', 0, 1.3],
    ['DISTANT', 0, 1.1], ['FADE', 0, 1.4],
  ] },
]

// -- timeline machinery, written for the { bars } convention ---------------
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
  const parts = []
  let at = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > at) parts.push([a - at, pure(1)])
    parts.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    at = b
  }
  if (at < TL_TOTAL) parts.push([TL_TOTAL - at, pure(pts[pts.length - 1][1])])
  return arrange(...parts)
}
const tlCurve = (key) => {
  let last = 0
  const parts = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    parts.push([sec.bars, pure(last)])
  }
  return arrange(...parts)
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

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
const m0 = mode.fmap((v) => (Math.round(v) === 0 ? 1 : 0))
const m1 = mode.fmap((v) => (Math.round(v) === 1 ? 1 : 0))
const m2 = mode.fmap((v) => (Math.round(v) === 2 ? 1 : 0))
const hDor = hQ.fmap((v) => (v > 0.5 ? 1 : 0))
const hMin = hQ.fmap((v) => (v > 0.5 ? 0 : 1))

// -- material --------------------------------------------------------------
// LTJ's "static chord, walking bass": the pad holds Dm9 while the sub walks
// D -> C -> B -> A. B natural is the Dorian lift.
// @roots d c g bb
const PAD = phrase([
  '[d3,f3,a3,e4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[c3,e3,g3,b3] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[g2,b2,d3,f#3] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[bb2,d3,f3,c4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
// The bass walks D-C-B-Bb under the held colour: a passing B, not a new root.
const WALK = phrase([
  'd2 ~ d2 ~ a2 ~ d2 ~ c2 ~ c2 ~ g1 ~ c2 ~',
  'c2 ~ c2 ~ g1 ~ c2 ~ b1 ~ b1 ~ f#1 ~ b1 ~',
  'b1 ~ b1 ~ f#1 ~ b1 ~ a1 ~ a1 ~ e1 ~ a1 ~',
  'bb1 ~ bb1 ~ f1 ~ bb1 ~ a1 ~ a1 ~ d1 ~ a1 ~',
])
// Five-note 8th polymeter, as in the MusicTech recipe; the Dorian answer
// swaps Bb for B in the top answer note.
const ARP_DOR = phrase([
  'd3 a3 e4 c4 a3 d3 f3 c4',
  'c3 g3 e4 b3 d4 c3 g3 e4',
  'g2 d3 b3 d4 f#3 b3 g2 d3',
  'bb2 f3 c4 a3 d4 c4 bb2 f3',
])
const ARP_MIN = phrase([
  'd3 a3 e4 c4 a3 d3 f3 c4',
  'c3 g3 d4 g3 d4 c3 g3 d4',
  'g2 d3 d4 f#3 d4 d3 g2 d3',
  'bb2 f3 c4 a3 d4 c4 bb2 f3',
])
// Amen: main edit keeps kick on 1 and snare on 2; ghosts sit on 2.5 / 4.5.
const EDIT = m('0 2 4 6 8 10 12 14')
const GHOSTS = m('6 14')
const ROLL = m('3 6 11 14')

// -- lanes -----------------------------------------------------------------

// PAD BED — sustained, wide, high-passed at 200 Hz so it never eats the sub.
$: note(PAD).s(m('sawtooth'))
  .gain(pads.bed.vol.mul(tlOr('bed')))
  .lpf(pads.bed.cut)
  .hpf(200)
  .attack(1.8).release(3.2)
  .chorus(pads.bed.chorus)
  .room(verb.mul(0.6)).roomsize(fx.reverb.size.mul(autoAt('fx.reverb.size')))
  .mask(gateOf('bed'))
  .filter(audible)

// PAD BLOOM — a second, slower texture; its cutoff drifts with the sections.
$: note(PAD).s(m('triangle')).ctranspose(12)
  .gain(pads.bloom.vol.mul(tlOr('bloom')))
  .lpf(pads.bloom.cut.mul(autoAt('pads.bloom.cut')))
  .hpf(200)
  .attack(2.6).release(4)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size.mul(autoAt('fx.reverb.size')))
  .mask(gateOf('bloom'))
  .filter(audible)

// SINE WALK — the whole low end. Short pitch drop gives the 808-style thud
// without any distortion: the guide's "clean, melodic sub", not a neuro bass.
$: note(WALK).s(m('sine'))
  .gain(low.sub.vol.mul(tlOr('sub')))
  .lpf(low.sub.cut)
  .penv(low.sub.drop).panchor(0).pdecay(0.12).psustain(0)
  .decay(low.sub.decay).sustain(0.6).release(0.28)
  .hpf(35)
  .mask(gateOf('sub'))
  .filter(audible)

// FM RHODES — sine carrier + sine FM, tremolo at ~4 Hz, dotted-8th delay
// (436 ms at 172 BPM). Two gated lanes are the harmony switch.
$: note(ARP_DOR).s(m('sine'))
  .fm(keys.rhodes.fm).fmwave(m('sine')).fmdecay(0.12)
  .gain(keys.rhodes.vol.mul(tlOr('rhodes')).mul(hDor))
  .lpf(keys.rhodes.cut)
  .hpf(120)
  .tremolo(keys.rhodes.trem).tremolodepth(0.22)
  .chorus(0.28)
  .delay(keys.rhodes.echo.mul(autoAt('keys.rhodes.echo')))
  .delaytime(0.436).delayfeedback(0.3)
  .mask(gateOf('rhodes'))
  .filter(audible)

$: note(ARP_MIN).s(m('sine'))
  .fm(keys.rhodes.fm).fmwave(m('sine')).fmdecay(0.12)
  .gain(keys.rhodes.vol.mul(tlOr('rhodes')).mul(hMin))
  .lpf(keys.rhodes.cut)
  .hpf(120)
  .tremolo(keys.rhodes.trem).tremolodepth(0.22)
  .chorus(0.28)
  .delay(keys.rhodes.echo.mul(autoAt('keys.rhodes.echo')))
  .delaytime(0.436).delayfeedback(0.3)
  .mask(gateOf('rhodes'))
  .filter(audible)

// AMEN EDIT — eight slices per bar, cut group 1 so seeks do not stack tails.
$: s(m('amen:0/4')).fit().slice(16, EDIT).cut(1)
  .gain(drums.edit.vol.mul(tlOr('edit')))
  .lpf(drums.edit.cut.mul(autoAt('drums.edit.cut')))
  .hpf(80)
  .room(0.15).roomsize(0.4)
  .mask(gateOf('edit'))
  .filter(audible)

// GHOST SNARES — 2.5 and 4.5, cut group 2. mode 1/2 only.
$: s(m('amen:1/4')).fit().slice(16, GHOSTS).cut(2)
  .gain(drums.ghost.vol.mul(tlOr('ghost')).mul(m1.add(m2)))
  .lpf(drums.ghost.cut)
  .hpf(140)
  .mask(gateOf('ghost'))
  .filter(audible)

// 16TH ROLL — a light top layer for the second drive, cut group 3.
$: s(m('amen:2/4')).fit().slice(16, ROLL).cut(3)
  .gain(drums.roll.vol.mul(tlOr('roll')).mul(m2))
  .lpf(drums.roll.cut)
  .hpf(180)
  .mask(gateOf('roll'))
  .filter(audible)

// VINYL AIR — kept far below the music; this is distance, not a layer.
$: s(m('white')).gain(atmos.air.vol.mul(tlOr('air')))
  .hpf(atmos.air.cut)
  .room(verb.mul(0.2)).roomsize(fx.reverb.size)
  .mask(gateOf('air'))
  .filter(audible)
