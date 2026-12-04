// HEARTBEAT CHOPS · 150 BPM · F# minor · chopped vocal breakbeat
// Source: https://www.youtube.com/watch?v=W24pteoigXk
// DJ_Dave, "My process making my track Hard Refresh"
// Segment used: 0:00-1:24. Chapters: setup/patterns, drums+bass, vocal
// samples, live performance. Extraction notes: docs/VIDEO-EXTRACTION-2026-12-04.md
//
// Recovered patch (0:21-0:53):
//   setCps(150/60/4)
//   samples('github:algorave-dave/samples')
//   samples('github:tidalcycles/dirt-samples')
//   DRUMS: stack(
//     s('tech:5').postgain(5).pcurve(2).pdec(1).struct(pick(Structures, beat)),
//     s('~ cp').bank('KorgDDM110').fast(2).postgain(0.15).lpf(3000),
//     s('hh').struct('[x!3 ~!2 x!10 ~]').bank('RolandTR808').jux(rev),
//     s('~ <breaks165>').gain(0.4).loopAt(1).chop(16).fit(),
//     s('psr:[2|12|24|25]').struct('x!7 ~ x!3 ~ x!3 ~').hpf(1000).gain(0.2),
//   )
//   BASSLINE: note('f#3@8 c#3@3 d3@5 a3@8 ...').sound(['square','sawtooth'])
//     .decay(0.075).gain(0.75).hpf(150).lpf(mouseX.segment(4).range(350,2000))
//   _VOXCHOP1: s('heartbeat:0'.slow(2)).note('g#1')
//     .slice(8, '<5 6>'.fast(2)).chop(32).cut(1).loopAt(4)
//     .gain('<0.6 1.6>'.slow(2)).lpf(slider(600,600,4000))
//   _VOXCHOP2: s('heartbeat:<1 0>'.slow(2))
//     .striate('<2 4>'.slow(2)).ply('[4|8]'.fast(8)).note('a1')
//     .phaser(8).room(2).cut(1).clip(1).lpf(slider(5000,600,5000)).postgain(1.75)
//
// The original `heartbeat` sample is not in either public sample map. It is
// replaced by DJ_Dave's own `failsafe/CHOPS.wav` and `BG_VOX.wav`; the slice,
// chop, striate, ply and phaser treatment is kept. `mouseX` becomes a cutoff
// slider. `pick(Structures, beat)` becomes the three-position `mode` switch.
// Strong changes (drums, hats, each vocal chop) are TIMELINE section gates;
// the live knob moves are section-anchored AUTOMATION.

const BPM = 150
setcpm(BPM / 4) // one cycle = one 4/4 bar = 1600 ms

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
  samples({
    chops: 'https://raw.githubusercontent.com/algorave-dave/samples/main/failsafe/CHOPS.wav',
    bgvox: 'https://raw.githubusercontent.com/algorave-dave/samples/main/failsafe/BG_VOX.wav',
  })
}

const instruments = {
  drums: {
    name: 'Drums',
    break: {
      name: 'Break',
      vol: slider(0.46, 0, 0.8, 0.01),
      cut: slider(7200, 50, 12000, 50),
      post: slider(0.7, 0, 1, 0.01),
    },
    tech: {
      name: 'Tech kit',
      vol: slider(0.26, 0, 0.5, 0.01),
      cut: slider(3000, 50, 6000, 50),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.12, 0, 0.3, 0.01),
      cut: slider(6500, 50, 11000, 50),
    },
    psr: {
      name: 'PSR glitch',
      vol: slider(0.12, 0, 0.35, 0.01),
      cut: slider(1000, 50, 4000, 50),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'F# bass',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(900, 50, 4000, 50),
      decay: slider(0.075, 0.01, 0.3, 0.005),
    },
  },
  vox: {
    name: 'Vox',
    chop1: {
      name: 'Chop A',
      vol: slider(0.38, 0, 0.8, 0.01),
      cut: slider(1800, 50, 4000, 50),
      gain: slider(1, 0, 1.6, 0.01),
    },
    chop2: {
      name: 'Chop B',
      vol: slider(0.3, 0, 0.7, 0.01),
      cut: slider(4200, 50, 6000, 50),
      phase: slider(4, 0, 8, 0.5),
    },
  },
  keys: {
    name: 'Keys',
    pad: {
      name: 'F# pad',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(1200, 50, 4000, 50),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(5, 1, 9, 0.5),
    },
  },
}
const { drums, low, vox, keys, fx } = instruments
const verb = slider(0.45, 0, 1, 0.01)

// Source `beat` 0/1/2 picked one of three Structures/PG entries.
const mode = slider(2, 0, 2, 1)
const holdBar = slider(0, 0, 32, 1)
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
}
const play = slider(1, 0, 2, 1)

// ── form: 32 bars, all relative ───────────────────────────────────
const TIMELINE = [
  { bars: 4, name: 'INTRO', values: { break: 1, tech: 1, hat: 0, psr: 0, bass: 1, chop1: 0, chop2: 0, pad: 1 } },
  { bars: 8, name: 'DRUMS', values: { break: 1, tech: 1, hat: 1, psr: 0, bass: 1, chop1: 0, chop2: 0, pad: 1 } },
  { bars: 8, name: 'VOX A', values: { break: 1, tech: 1, hat: 1, psr: 0, bass: 1, chop1: 1, chop2: 0, pad: 1 } },
  { bars: 8, name: 'VOX B', values: { break: 1, tech: 1, hat: 1, psr: 1, bass: 1, chop1: 1, chop2: 1, pad: 1 } },
  { bars: 2, name: 'PEAK', values: { break: 1, tech: 1, hat: 1, psr: 1, bass: 1, chop1: 1, chop2: 1, pad: 1 } },
  { bars: 2, name: 'OUTRO', values: { break: 0, tech: 0, hat: 0, psr: 0, bass: 1, chop1: 0, chop2: 1, pad: 1 } },
]

const AUTOMATION = [
  { path: 'drums.break.cut', points: [['INTRO', 0, 0.45], ['DRUMS', 0, 0.8], ['VOX A', 0, 0.9], ['VOX B', 0, 1], ['PEAK', 0, 1.1], ['OUTRO', 0, 0.5]] },
  { path: 'low.bass.cut', points: [['INTRO', 0, 0.45], ['DRUMS', 0, 0.7], ['VOX A', 4, 0.85], ['VOX B', 0, 1], ['PEAK', 0, 1.15], ['OUTRO', 0, 0.5]] },
  { path: 'vox.chop1.cut', points: [['VOX A', 0, 0.4], ['VOX A', 6, 0.75], ['VOX B', 0, 0.85], ['PEAK', 0, 1]] },
  { path: 'vox.chop2.cut', points: [['VOX B', 0, 0.65], ['VOX B', 6, 0.85], ['PEAK', 0, 1]] },
  { path: 'vox.chop2.phase', points: [['VOX B', 0, 0.5], ['PEAK', 0, 1], ['OUTRO', 0, 0.6]] },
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

// ── material ──────────────────────────────────────────────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
// @roots f# c# d a
const PAD = phrase([
  '[f#3,a3,c#4] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[c#3,e3,g#3] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[d3,f#3,a3] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '[a2,c#3,e3] ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
])
const BASS = phrase([
  'f#2 ~ c#3 ~ d3 ~ a2 ~ f#2 ~ c#3 ~ d3 ~',
  'f#2 ~ c#3 ~ d3 ~ a2 ~ f#2 ~ c#3 ~ d3 ~',
  'd2 ~ a2 ~ d3 ~ f#2 ~ c#3 ~ d3 ~ a2 ~',
  'f#2 ~ c#3 ~ d3 ~ a2 ~ f#2 ~ c#3 ~ d3 ~',
])
const TECH_PATTERNS = [
  m('x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~'),
  m('x ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ x'),
  m('x x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~'),
]
const m0 = mode.fmap((v) => (Math.round(v) === 0 ? 1 : 0))
const m1 = mode.fmap((v) => (Math.round(v) === 1 ? 1 : 0))
const m2 = mode.fmap((v) => (Math.round(v) === 2 ? 1 : 0))
const modePost = mode.fmap((v) => [1, 0.75, 0.5][Math.round(v)] || 1)

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ── lanes ─────────────────────────────────────────────────────────

// BREAK — `s('~ breaks165').loopAt(1).chop(16).fit()` in the source.
// One cut group per looping lane, as our engine requires.
$: s(m('breaks165')).fit().loopAt(1).chop(16).cut(1)
  .gain(drums.break.vol.mul(tlOr('break')).mul(modePost))
  .lpf(drums.break.cut.mul(autoAt('drums.break.cut')))
  .postgain(drums.break.post)
  .mask(gateOf('break'))
  .filter(audible)

// TECH KIT — original `tech:5`, with the three Structures as a mode switch.
// `pick()` is not available locally, so the three patterns are gated lanes.
$: s(m('tech:5')).struct(TECH_PATTERNS[0])
  .gain(drums.tech.vol.mul(tlOr('tech')).mul(m0))
  .lpf(drums.tech.cut)
  .decay(0.09).sustain(0).release(0.04)
  .mask(gateOf('tech'))
  .filter(audible)
$: s(m('tech:5')).struct(TECH_PATTERNS[1])
  .gain(drums.tech.vol.mul(tlOr('tech')).mul(m1))
  .lpf(drums.tech.cut)
  .decay(0.09).sustain(0).release(0.04)
  .mask(gateOf('tech'))
  .filter(audible)
$: s(m('tech:5')).struct(TECH_PATTERNS[2])
  .gain(drums.tech.vol.mul(tlOr('tech')).mul(m2))
  .lpf(drums.tech.cut)
  .decay(0.09).sustain(0).release(0.04)
  .mask(gateOf('tech'))
  .filter(audible)

// HATS — two RolandTR808 roles from the source, folded into one lane.
$: s(m('hh')).bank('RolandTR808')
  .struct(m('x ~ x ~ ~ x x ~ x ~ x ~ ~ x x ~'))
  .gain(drums.hat.vol.mul(tlOr('hat')))
  .hpf(drums.hat.cut)
  .jux(rev)
  .mask(gateOf('hat'))
  .filter(audible)

// PSR GLITCH — the source's psr:[2|12|24|25] pick reduced to one voice.
$: s(m('psr:12')).chop(16).fit()
  .struct(m('x ~ ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~'))
  .gain(drums.psr.vol.mul(tlOr('psr')))
  .hpf(drums.psr.cut)
  .mask(gateOf('psr'))
  .filter(audible)

// BASS — the source's f# / c# / d / a line as a square+saw stack, one octave
// down. `mouseX.segment(4).range(350,2000)` becomes bass.cut.
$: note(BASS).s(m('sawtooth')).ctranspose(-12)
  .gain(low.bass.vol.mul(tlOr('bass')))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut')))
  .decay(low.bass.decay).sustain(0.3).release(0.16)
  .hpf(150).clip(0.85)
  .mask(gateOf('bass'))
  .filter(audible)

$: note(BASS).s(m('square')).ctranspose(-24)
  .gain(low.bass.vol.mul(tlOr('bass')).mul(0.55))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut')).mul(0.6))
  .decay(low.bass.decay).sustain(0.4).release(0.2)
  .hpf(40)
  .mask(gateOf('bass'))
  .filter(audible)

// VOX CHOP A — heartbeat:0 slice 5/6, chop 32, loopAt 4, slow 2.
// Replaced source sample: DJ_Dave's failsafe/CHOPS.wav.
$: s(m('chops')).slice(8, m('<5 6>*2')).chop(32).cut(1).loopAt(4).slow(2)
  .gain(vox.chop1.vol.mul(tlOr('chop1')).mul(vox.chop1.gain))
  .lpf(vox.chop1.cut.mul(autoAt('vox.chop1.cut')))
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('chop1'))
  .filter(audible)

// VOX CHOP B — heartbeat:<1 0> striate 2/4, ply 4/8, phaser 8.
// Replaced source sample: DJ_Dave's failsafe/BG_VOX.wav.
$: s(m('bgvox')).striate(m('<2 4>*2')).ply(4).cut(1).clip(0.85).slow(2)
  .gain(vox.chop2.vol.mul(tlOr('chop2')).mul(1.75))
  .lpf(vox.chop2.cut.mul(autoAt('vox.chop2.cut')))
  .phaser(vox.chop2.phase.mul(autoAt('vox.chop2.phase')))
  .room(verb).roomsize(fx.reverb.size)
  .mask(gateOf('chop2'))
  .filter(audible)

// PAD — a quiet F#-minor bed under the chopped vocal.
$: note(PAD).s(m('sawtooth'))
  .gain(keys.pad.vol.mul(tlOr('pad')))
  .lpf(keys.pad.cut)
  .attack(0.6).release(1.4)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('pad'))
  .filter(audible)
