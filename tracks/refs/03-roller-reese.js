// ROLLER REESE · 160 BPM · E minor / sus13 · liquid jungle
// Source: https://www.youtube.com/watch?v=B3uipUg5zj4 ("strudel liquid DnB", matt estela)
// Original code: https://tinyurl.com/jungleroller ("roller reese with scrub()")
// Extraction notes: docs/VIDEO-EXTRACTION-2026-12-04.md
//
// The video's 12-bar arrangement is the spine of this track:
//   7 bars riffin scrub / 1 bar amen / 3 bars riffin / 1 bar sesame.
// It is repeated twice with an intro and an outro, so the source move stays
// intact while the result is a playable 32-bar track.
//
// Section changes are explicit in TIMELINE. Small moves (filter openings,
// phaser depth, bass drive) live in AUTOMATION and are anchored to section
// names, not absolute bars. The original `arp(...)` call was reduced to
// explicit chord tones so tools can check the notes; the call is kept below.

const BPM = 160
setcpm(BPM / 4) // one cycle = one 4/4 bar = 1500 ms

// ── slider widget fixes ───────────────────────────────────────────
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
  samples('github:yaxu/clean-breaks')
  samples({ reese: 'https://cdn.freesound.org/previews/236/236932_4212462-lq.mp3' })
  samples({ rhodes: { d3: 'https://cdn.freesound.org/previews/4/4191_7740-lq.mp3' } })
}

const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1)
const holdBar = slider(0, 0, 32, 1)

const instruments = {
  drums: {
    name: 'Drums',
    riffin: { name: 'Riffin', vol: slider(0.55, 0, 0.8, 0.01), cut: slider(5200, 50, 12000, 50) },
    amen: { name: 'Amen', vol: slider(0.5, 0, 0.8, 0.01), cut: slider(4200, 50, 10000, 50) },
    sesame: { name: 'Sesame', vol: slider(0.46, 0, 0.8, 0.01), cut: slider(3400, 50, 9000, 50) },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Reese bass',
      vol: slider(0.62, 0, 1.1, 0.01),
      cut: slider(300, 50, 900, 10),
      drive: slider(0.6, 0, 1, 0.01),
    },
    sub: { name: 'Sub', vol: slider(0.36, 0, 0.7, 0.01) },
  },
  keys: {
    name: 'Keys',
    pads: {
      name: 'Sus13 pads',
      vol: slider(0.42, 0, 0.8, 0.01),
      cut: slider(3200, 50, 8000, 50),
      atk: slider(0.5, 0.01, 1.5, 0.01),
      rel: slider(0.5, 0.05, 2, 0.01),
      phase: slider(0.3, 0, 1, 0.01),
    },
    arp: { name: 'Rhodes arp', vol: slider(0.16, 0, 0.7, 0.01), cut: slider(2600, 50, 7000, 50) },
  },
  atmos: { name: 'Atmos', air: { name: 'Air', vol: slider(0.025, 0, 0.08, 0.001) } },
  fx: { reverb: { name: 'Reverb', size: slider(3, 1, 8, 0.5) } },
}
const { drums, low, keys, atmos, fx } = instruments
const verb = slider(0.5, 0, 1, 0.01)

// ── form: 32 bars ─────────────────────────────────────────────────
// Values are gates (0/1). Energy comes from which break is playing and from
// automation, not from changing instrument volume between sections.
const TIMELINE = [
  { bars: 4, name: 'INTRO', values: { riffin: 0, amen: 0, sesame: 0, bass: 0, sub: 0, pads: 1, arp: 0, air: 1 } },
  { bars: 7, name: 'ROLL A', values: { riffin: 1, amen: 0, sesame: 0, bass: 0, sub: 0, pads: 1, arp: 0, air: 0 } },
  { bars: 1, name: 'AMEN CUT', values: { riffin: 0, amen: 1, sesame: 0, bass: 0, sub: 0, pads: 1, arp: 0, air: 0 } },
  { bars: 3, name: 'ROLL B', values: { riffin: 1, amen: 0, sesame: 0, bass: 1, sub: 1, pads: 1, arp: 0, air: 0 } },
  { bars: 1, name: 'SESAME CUT', values: { riffin: 0, amen: 0, sesame: 1, bass: 0, sub: 0, pads: 1, arp: 0, air: 0 } },
  { bars: 7, name: 'ROLL C', values: { riffin: 1, amen: 0, sesame: 0, bass: 1, sub: 1, pads: 1, arp: 1, air: 0 } },
  { bars: 1, name: 'AMEN CUT 2', values: { riffin: 0, amen: 1, sesame: 0, bass: 1, sub: 1, pads: 1, arp: 0, air: 0 } },
  { bars: 3, name: 'ROLL D', values: { riffin: 1, amen: 0, sesame: 0, bass: 1, sub: 1, pads: 1, arp: 1, air: 0 } },
  { bars: 1, name: 'SESAME CUT 2', values: { riffin: 0, amen: 0, sesame: 1, bass: 1, sub: 1, pads: 1, arp: 0, air: 0 } },
  { bars: 4, name: 'OUTRO', values: { riffin: 0, amen: 0, sesame: 0, bass: 0, sub: 0, pads: 1, arp: 0, air: 1 } },
]

const AUTOMATION = [
  { path: 'drums.riffin.cut', points: [['INTRO', 0, 0.45], ['ROLL A', 0, 0.8], ['ROLL A', 6, 1.1], ['AMEN CUT', 0, 0.5], ['ROLL B', 0, 0.9], ['SESAME CUT', 0, 0.5], ['ROLL C', 0, 1], ['ROLL C', 6, 1.25], ['OUTRO', 0, 0.45]] },
  { path: 'low.bass.cut', points: [['INTRO', 0, 0.6], ['ROLL B', 0, 0.85], ['ROLL C', 0, 1], ['ROLL C', 6, 1.15], ['OUTRO', 0, 0.6]] },
  { path: 'low.bass.drive', points: [['INTRO', 0, 0.5], ['ROLL B', 0, 0.8], ['ROLL C', 0, 1], ['OUTRO', 0, 0.5]] },
  { path: 'keys.pads.cut', points: [['INTRO', 0, 0.6], ['ROLL A', 0, 0.8], ['ROLL C', 0, 1], ['OUTRO', 0, 0.6]] },
  { path: 'keys.pads.phase', points: [['INTRO', 0, 0.4], ['ROLL A', 0, 0.7], ['ROLL C', 0, 1], ['OUTRO', 0, 0.4]] },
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
// @roots e a c g
const PAD = phrase([
  '[e3,a3,b3,d4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[a3,d4,e4,g4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[c4,f4,g4,bb4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[g3,c4,d4,f4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
const BASS_A = phrase([
  'e1 ~ ~ ~ e1 ~ ~ ~ b1 ~ ~ ~ c#2 ~ ~ ~',
  'a1 ~ ~ ~ a1 ~ ~ ~ e1 ~ ~ ~ g1 ~ ~ ~',
  'c2 ~ ~ ~ c2 ~ ~ ~ g1 ~ ~ ~ bb1 ~ ~ ~',
  'g1 ~ ~ ~ g1 ~ ~ ~ d2 ~ ~ ~ e1 ~ ~ ~',
])
const ARP_A = phrase([
  'e4 a4 b4 d5 e5 d5 b4 a4 e4 a4 b4 d5 e5 d5 b4 a4',
  'a3 d4 e4 g4 a4 g4 e4 d4 a3 d4 e4 g4 a4 g4 e4 d4',
  'c4 f4 g4 bb4 c5 bb4 g4 f4 c4 f4 g4 bb4 c5 bb4 g4 f4',
  'g3 c4 d4 f4 g4 f4 d4 c4 g3 c4 d4 f4 g4 f4 d4 c4',
])

// Original scrub patterns from the video:
// let seq1 = "<4@3 4@5 4@3 4@1 3@2 6@2>*8"
// let seq2 = "<0@3 <0 3>@5 2@3 2@3 4@2>*8"
const SEQ_A = m('<4@3 4@5 4@3 4@1 3@2 6@2>*8')
const SEQ_B = m('<0@3 <0 3>@5 2@3 2@3 4@2>*8')

// Original arp call, replaced by ARP_A for checkable, explicit notes:
// chord(thechords).voicing().arp("<[0 1 2 3 [2 5]] [~ ~ ~] [[1 2] 0 [3 5] 6] [~ ~ ~]>*2")
//   .transpose("<0 0 7 7 0 0>")

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ── lanes ─────────────────────────────────────────────────────────

// RIFFIN — the main scrubbed break from the source arrangement.
$: s(m('riffin:0/2')).fit().scrub(SEQ_A.div(8))
  .gain(drums.riffin.vol.mul(tlOr('riffin')))
  .hpf(80).lpf(drums.riffin.cut.mul(autoAt('drums.riffin.cut')))
  .mask(gateOf('riffin'))
  .filter(audible)

// AMEN — one-bar cut, exactly as in the source: same scrub, different break.
$: s(m('amen:0/4')).fit().scrub(SEQ_A.div(8))
  .gain(drums.amen.vol.mul(tlOr('amen')))
  .hpf(90).lpf(drums.amen.cut)
  .mask(gateOf('amen'))
  .filter(audible)

// SESAME — the other one-bar cut; it uses the alternate slice sequence.
$: s(m('sesame:0/1')).fit().scrub(SEQ_B.div(8))
  .gain(drums.sesame.vol.mul(tlOr('sesame')))
  .hpf(110).lpf(drums.sesame.cut)
  .mask(gateOf('sesame'))
  .filter(audible)

// SUB — sine under the reese; keeps the low end present without a second bass timbre.
$: note(BASS_A).s('sine').ctranspose(-12)
  .gain(low.sub.vol.mul(tlOr('sub')))
  .orbit(2)
  .mask(gateOf('sub'))
  .filter(audible)

// REESE BASS — original tune transposed down an octave, filtered at 300 Hz.
$: note(BASS_A).s('reese').ctranspose(-12)
  .gain(low.bass.vol.mul(tlOr('bass')))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut'))).lpq(2)
  .clip(1).vib(m('3:.4')).distort(low.bass.drive.mul(autoAt('low.bass.drive')))
  .hpf(35).postgain(0.6).orbit(2)
  .mask(gateOf('bass'))
  .filter(audible)
  ._pianoroll()

// PADS — the four sus13 chords, slow attack, wide and behind the breaks.
$: note(PAD).s('supersaw')
  .gain(keys.pads.vol.mul(tlOr('pads')))
  .lpf(keys.pads.cut.mul(autoAt('keys.pads.cut')))
  .attack(keys.pads.atk).release(keys.pads.rel)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .phaser(1).phaserdepth(keys.pads.phase.mul(autoAt('keys.pads.phase')))
  .early(0.1).postgain(0.2).orbit(3)
  .mask(gateOf('pads'))
  .filter(audible)

// RHODES ARP — chord tones from the video's arp, played as explicit notes.
$: note(ARP_A).s('rhodes')
  .gain(keys.arp.vol.mul(tlOr('arp')))
  .lpf(keys.arp.cut)
  .release(0.5).room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .postgain(0.1).jux(rev).orbit(3)
  .mask(gateOf('arp'))
  .filter(audible)

// AIR — barely there, only at the edges of the form.
$: s('white').slow(8).hpf(6000)
  .gain(atmos.air.vol.mul(tlOr('air')))
  .mask(gateOf('air'))
  .filter(audible)
