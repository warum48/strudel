// FM SINE 8:19 · 120 BPM · C minor · sound-design study
// Source: https://www.youtube.com/watch?v=jpi5ANCD2VI
// ("How to make STRUDEL jams actually sound good", Iganu music)
// Segment: 8:19-8:32, the "best sound" moment marked by Vadim.
// Extraction notes: docs/VIDEO-EXTRACTION-2026-12-04.md
//
// Recovered at 8:29 (frame f520):
//   n("<0 - -9 7 <8 9>>*8").s("sin").scale("c:minor").transpose(0)
//     .attack(slider(0,0,1)).decay(slider(0.854,0,1))
//     .sustain(slider(0.611,0,1)).release(...)
//     .lpf(600).lpenv(sine.range(-5,5).slow(32))
//     .room(sine.range(0,1.5).slow(17)).rsize(5).delay(1)
//     .fm(slider(2.075,0,5)).fmwave("square").fmattack(0.3)
// The release value is hidden by a fixed panel at the right edge of the
// recording; it is set to 0.5 here and marked as a guess.
//
// Scale degrees are written as explicit notes (C minor: c, d, eb, f, g, ab, bb)
// so node checks see the pitches without the tonal extension. The tutorial's
// changes are section gates; knob moves inside a section are AUTOMATION.
// No acoustic imitation and no vocals: this is a browser FM/sine patch.

const BPM = 120
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2000 ms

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

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1)
const harmony = slider(0, 0, 1, 1)
const hQ = harmony.seg(1 / 8)
const holdBar = slider(0, 0, 32, 1)

const instruments = {
  lead: {
    name: 'Lead',
    sin: {
      name: 'FM sine',
      vol: slider(0.42, 0, 0.9, 0.01),
      cut: slider(600, 50, 3000, 10),
      atk: slider(0, 0, 1, 0.001),
      dec: slider(0.854, 0, 1, 0.001),
      sus: slider(0.611, 0, 1, 0.001),
      rel: slider(0.5, 0, 2, 0.01),
      fm: slider(2.075, 0, 5, 0.01),
      delay: slider(0.6, 0, 1, 0.01),
    },
  },
  low: { name: 'Low', sub: { name: 'Sub', vol: slider(0.32, 0, 0.7, 0.01) } },
  drums: { name: 'Drums', hat: { name: 'Hats', vol: slider(0.07, 0, 0.3, 0.01) } },
  keys: {
    name: 'Keys',
    pad: { name: 'Pad', vol: slider(0.14, 0, 0.4, 0.01), cut: slider(1200, 50, 4000, 50) },
  },
  fx: { reverb: { name: 'Reverb', size: slider(5, 1, 8, 0.5) } },
}
const { lead, low, drums, keys, fx } = instruments
const verb = slider(0.5, 0, 1, 0.01)

// ── form: 32 bars ─────────────────────────────────────────────────
const TIMELINE = [
  { bars: 4, name: 'SEED', values: { voice: 1, sub: 0, hat: 0, pad: 0 } },
  { bars: 4, name: 'ADSR', values: { voice: 1, sub: 1, hat: 0, pad: 1 } },
  { bars: 8, name: 'FILTER', values: { voice: 1, sub: 1, hat: 0, pad: 1 } },
  { bars: 8, name: 'SPACE', values: { voice: 1, sub: 1, hat: 1, pad: 1 } },
  { bars: 4, name: 'FM', values: { voice: 1, sub: 1, hat: 1, pad: 1 } },
  { bars: 4, name: 'OUTRO', values: { voice: 1, sub: 0, hat: 0, pad: 1 } },
]

const AUTOMATION = [
  { path: 'lead.sin.cut', points: [['SEED', 0, 0.5], ['ADSR', 0, 0.8], ['FILTER', 0, 1], ['FILTER', 7, 1.5], ['SPACE', 0, 1.1], ['FM', 0, 1.4], ['OUTRO', 0, 0.5]] },
  { path: 'lead.sin.atk', points: [['SEED', 0, 0.2], ['ADSR', 0, 1], ['FILTER', 0, 0.8], ['SPACE', 0, 1], ['OUTRO', 0, 0.2]] },
  { path: 'lead.sin.dec', points: [['SEED', 0, 0.5], ['ADSR', 0, 1], ['FM', 0, 1.2], ['OUTRO', 0, 0.5]] },
  { path: 'lead.sin.fm', points: [['SEED', 0, 0.3], ['ADSR', 0, 0.6], ['FILTER', 0, 0.8], ['SPACE', 0, 1], ['FM', 0, 1.3], ['OUTRO', 0, 0.3]] },
  { path: 'lead.sin.delay', points: [['SEED', 0, 0], ['ADSR', 0, 0.3], ['SPACE', 0, 1], ['FM', 0, 1], ['OUTRO', 0, 0]] },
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
// @roots c c ab g
const PAD_A = phrase([
  '[c4,eb4,g4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[c4,eb4,g4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[ab3,c4,eb4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[g3,bb3,d4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
const PAD_B = phrase([
  '[c4,f4,bb4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[c4,f4,bb4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[ab3,c4,f4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[g3,c4,f4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
const PAD = hQ.pick([PAD_A, PAD_B])

// C minor degrees 0, -9, 7, 8, 9 -> c4, ab2, c5, d5, eb5.
const NOTE = note(m('<c4 - ab2 c5 <d5 eb5>>*8'))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ── lanes ─────────────────────────────────────────────────────────

// FM SINE — the voice from the video. Cutoff, envelope and FM depth are
// section-relative automation; the note pattern itself never changes.
$: NOTE.s('sine')
  .gain(lead.sin.vol.mul(tlOr('voice')))
  .lpf(lead.sin.cut.mul(autoAt('lead.sin.cut')))
  .lpenv(sine.range(-5, 5).slow(32))
  .attack(lead.sin.atk.mul(autoAt('lead.sin.atk')))
  .decay(lead.sin.dec.mul(autoAt('lead.sin.dec')))
  .sustain(lead.sin.sus).release(lead.sin.rel)
  .room(sine.range(0, 1.5).slow(17)).roomsize(fx.reverb.size)
  .delay(lead.sin.delay.mul(autoAt('lead.sin.delay')))
  .fm(lead.sin.fm.mul(autoAt('lead.sin.fm'))).fmwave('square').fmattack(0.3)
  .orbit(2)
  .mask(gateOf('voice'))
  .filter(audible)
  ._pianoroll()

// SUB — a sine floor under the wide intervals of the tutorial pattern.
$: note(m('<c2 c2 ab1 g1>')).s('sine')
  .gain(low.sub.vol.mul(tlOr('sub')))
  .orbit(2)
  .mask(gateOf('sub'))
  .filter(audible)

// HATS — only where the tutorial's sound becomes busy.
$: s('hh').struct(m('x ~ x ~ x ~ x ~'))
  .gain(drums.hat.vol.mul(tlOr('hat')))
  .hpf(7000)
  .mask(gateOf('hat'))
  .filter(audible)

// PAD — C minor bed, switched on the 8-bar latch.
$: note(PAD).s('sawtooth')
  .gain(keys.pad.vol)
  .attack(0.6).release(1.2)
  .lpf(keys.pad.cut)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .orbit(3)
  .mask(gateOf('pad'))
  .filter(audible)
