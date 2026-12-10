// ══════════════════════════════════════════════════════════════════
//  EXPERIMENTAL 02 · COMPLEX BASS — SHOWCASE · Strudel · 160 BPM
//
//  A timbre showcase, not a song. The 10 basses from 01-complex-bass play
//  strictly one at a time, 8 bars each, looping:
//
//    WT1 dbass       → FM1 sine
//    WT2 distorted   → FM2 sawtooth
//    WT3 ebass       → FM3 square
//    WT4 raw         → FM4 triangle
//    WT5 bitreduced  → FM5 sine
//
//  The bass line comes from the source track's 12 riffs: the `riff` switch
//  cycles patterns (not timbres). Only one voice sounds inside a section:
//  the rest are gated out and dropped by filter(audible), so the engine never
//  builds their oscillators and the CPU stays light even on a weak machine.
//
//  Transport: LOOP loops WT1, SONG follows TIMELINE, HOLD freezes the section
//  under holdBar (click a timeline section and it loops that voice).
//
//  Kick — same as the source (hardcore kick + sub) with sidechain on orbit 7:
//  it ducks the bass, so the low end is audible against it. Muting the kick
//  via muteKick also removes the ducking — expected.
//
//  Low end: D1/F1/G1/A1/C2/D2.
//  @roots d d d d d d d d
// ══════════════════════════════════════════════════════════════════

const BPM = 160
setcpm(BPM / 4)

// ══════════════════════════════════════════════════════════════════
//  SLIDER WIDTH + SYNC
// ══════════════════════════════════════════════════════════════════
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
  switches: {
    riff: ['acid', 'roll', 'dnb', 'prod', 'off', 'oct', 'stair', 'two', 'pedal', 'stab', 'skip', 'crawl'],
  },
}

// @mutes muteWT,muteFM,muteKick
const play = slider(1, 0, 2, 1) // 0 LOOP · 1 SONG · 2 HOLD
const holdBar = slider(0, 0, 79, 1)
const riff = slider(0, 0, 11, 1)
const muteWT = slider(0, 0, 1, 1)
const muteFM = slider(0, 0, 1, 1)
const muteKick = slider(0, 0, 1, 1)

const sidechain = slider(0.55, 0, 1, 0.01)
const verb = slider(0.3, 0, 1, 0.01)
const verbSize = slider(12, 1, 20, 0.5)

// ══════════════════════════════════════════════════════════════════
//  SAMPLES / INSTRUMENTS
// ══════════════════════════════════════════════════════════════════
if (typeof samples === 'function') {
  samples('bubo:waveforms')
  samples('github:tidalcycles/Dirt-Samples')
}

const instruments = {
  wt: {
    name: 'Wavetables',
    wt1: {
      name: 'WT1 dbass',
      vol: slider(0.7, 0, 1, 0.01),
      pos: slider(0.3, 0, 1, 0.01),
      posDepth: slider(0.25, 0, 1, 0.01),
      warp: slider(0.35, 0, 1, 0.01),
      warpDepth: slider(0.2, 0, 1, 0.01),
      cut: slider(700, 50, 6000, 10),
      res: slider(6, 0, 20, 0.5),
      shape: slider(0.35, 0, 1, 0.01),
      decay: slider(0.28, 0.03, 1.2, 0.01),
      pan: slider(0.4, 0, 1, 0.01),
      echo: slider(0.18, 0, 0.8, 0.01),
      room: slider(0.22, 0, 0.9, 0.01),
      slide: slider(0.08, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    wt2: {
      name: 'WT2 distorted',
      vol: slider(0.7, 0, 1, 0.01),
      pos: slider(0.4, 0, 1, 0.01),
      posDepth: slider(0.3, 0, 1, 0.01),
      warp: slider(0.5, 0, 1, 0.01),
      warpDepth: slider(0.25, 0, 1, 0.01),
      cut: slider(4140, 50, 6000, 10),
      res: slider(2.5, 0, 20, 0.5),
      shape: slider(0.5, 0, 1, 0.01),
      decay: slider(1, 0.03, 1.2, 0.01),
      pan: slider(0.6, 0, 1, 0.01),
      echo: slider(0.18, 0, 0.8, 0.01),
      room: slider(0.22, 0, 0.9, 0.01),
      slide: slider(0.08, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    wt3: {
      name: 'WT3 ebass',
      vol: slider(0.7, 0, 1, 0.01),
      pos: slider(0.5, 0, 1, 0.01),
      posDepth: slider(0.2, 0, 1, 0.01),
      warp: slider(0.3, 0, 1, 0.01),
      warpDepth: slider(0.15, 0, 1, 0.01),
      cut: slider(2650, 50, 6000, 10),
      res: slider(7.5, 0, 20, 0.5),
      shape: slider(0.3, 0, 1, 0.01),
      decay: slider(0.35, 0.03, 1.2, 0.01),
      pan: slider(0.35, 0, 1, 0.01),
      echo: slider(0.18, 0, 0.8, 0.01),
      room: slider(0.22, 0, 0.9, 0.01),
      slide: slider(0.08, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    wt4: {
      name: 'WT4 raw',
      vol: slider(0.7, 0, 1, 0.01),
      pos: slider(0.35, 0, 1, 0.01),
      posDepth: slider(0.35, 0, 1, 0.01),
      warp: slider(0.6, 0, 1, 0.01),
      warpDepth: slider(0.3, 0, 1, 0.01),
      cut: slider(1500, 50, 6000, 10),
      res: slider(10, 0, 20, 0.5),
      shape: slider(0.55, 0, 1, 0.01),
      decay: slider(0.16, 0.03, 1.2, 0.01),
      pan: slider(0.65, 0, 1, 0.01),
      echo: slider(0.18, 0, 0.8, 0.01),
      room: slider(0.22, 0, 0.9, 0.01),
      slide: slider(0.08, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    wt5: {
      name: 'WT5 bitreduced',
      vol: slider(0.7, 0, 1, 0.01),
      pos: slider(0.45, 0, 1, 0.01),
      posDepth: slider(0.3, 0, 1, 0.01),
      warp: slider(0.45, 0, 1, 0.01),
      warpDepth: slider(0.25, 0, 1, 0.01),
      cut: slider(1800, 50, 6000, 10),
      res: slider(12, 0, 20, 0.5),
      shape: slider(0.6, 0, 1, 0.01),
      decay: slider(0.22, 0.03, 1.2, 0.01),
      pan: slider(0.5, 0, 1, 0.01),
      echo: slider(0.18, 0, 0.8, 0.01),
      room: slider(0.22, 0, 0.9, 0.01),
      slide: slider(0.08, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
  },
  fm: {
    name: 'FM Complex',
    fm1: {
      name: 'FM1 sine',
      vol: slider(0.6, 0, 1, 0.01),
      ratio: slider(1, 1, 8, 0.01),
      index: slider(2, 0, 20, 0.1),
      indexMod: slider(1.5, 0, 12, 0.1),
      cut: slider(420, 50, 5000, 10),
      res: slider(5, 0, 20, 0.5),
      shape: slider(0.4, 0, 1, 0.01),
      decay: slider(0.22, 0.03, 1.2, 0.01),
      pan: slider(0.5, 0, 1, 0.01),
      echo: slider(0.15, 0, 0.8, 0.01),
      room: slider(0.18, 0, 0.9, 0.01),
      slide: slider(0.08, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    fm2: {
      name: 'FM2 sawtooth',
      vol: slider(0.6, 0, 1, 0.01),
      ratio: slider(2, 1, 8, 0.01),
      index: slider(4, 0, 20, 0.1),
      indexMod: slider(3, 0, 12, 0.1),
      cut: slider(900, 50, 5000, 10),
      res: slider(8, 0, 20, 0.5),
      shape: slider(0.55, 0, 1, 0.01),
      decay: slider(0.16, 0.03, 1.2, 0.01),
      pan: slider(0.4, 0, 1, 0.01),
      echo: slider(0.15, 0, 0.8, 0.01),
      room: slider(0.18, 0, 0.9, 0.01),
      slide: slider(0.12, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    fm3: {
      name: 'FM3 square',
      vol: slider(0.6, 0, 1, 0.01),
      ratio: slider(3, 1, 8, 0.01),
      index: slider(3, 0, 20, 0.1),
      indexMod: slider(2, 0, 12, 0.1),
      cut: slider(700, 50, 5000, 10),
      res: slider(6, 0, 20, 0.5),
      shape: slider(0.35, 0, 1, 0.01),
      decay: slider(0.3, 0.03, 1.2, 0.01),
      pan: slider(0.6, 0, 1, 0.01),
      echo: slider(0.15, 0, 0.8, 0.01),
      room: slider(0.18, 0, 0.9, 0.01),
      slide: slider(0.06, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    fm4: {
      name: 'FM4 triangle',
      vol: slider(0.6, 0, 1, 0.01),
      ratio: slider(1.5, 1, 8, 0.01),
      index: slider(5, 0, 20, 0.1),
      indexMod: slider(4, 0, 12, 0.1),
      cut: slider(1200, 50, 5000, 10),
      res: slider(9, 0, 20, 0.5),
      shape: slider(0.6, 0, 1, 0.01),
      decay: slider(0.14, 0.03, 1.2, 0.01),
      pan: slider(0.35, 0, 1, 0.01),
      echo: slider(0.15, 0, 0.8, 0.01),
      room: slider(0.18, 0, 0.9, 0.01),
      slide: slider(0.15, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
    fm5: {
      name: 'FM5 sine',
      vol: slider(0.6, 0, 1, 0.01),
      ratio: slider(2.5, 1, 8, 0.01),
      index: slider(7, 0, 20, 0.1),
      indexMod: slider(6, 0, 12, 0.1),
      cut: slider(1600, 50, 5000, 10),
      res: slider(11, 0, 20, 0.5),
      shape: slider(0.65, 0, 1, 0.01),
      decay: slider(0.18, 0.03, 1.2, 0.01),
      pan: slider(0.55, 0, 1, 0.01),
      echo: slider(0.15, 0, 0.8, 0.01),
      room: slider(0.18, 0, 0.9, 0.01),
      slide: slider(0.18, 0, 0.3, 0.005),
      oct: slider(0, 0, 4, 1),
      pace: slider(16, 4, 32, 1),
      gate: slider(1, 0, 1, 1),
    },
  },
  lfo: {
    name: 'Pair LFOs',
    lfo1: {
      name: 'LFO1',
      rate: slider(0.18, 0.05, 4, 0.01),
    },
    lfo2: {
      name: 'LFO2',
      rate: slider(0.35, 0.05, 4, 0.01),
    },
    lfo3: {
      name: 'LFO3',
      rate: slider(0.25, 0.05, 4, 0.01),
    },
    lfo4: {
      name: 'LFO4',
      rate: slider(0.5, 0.05, 4, 0.01),
    },
    lfo5: {
      name: 'LFO5',
      rate: slider(0.8, 0.05, 4, 0.01),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Hardcore kick',
      vol: slider(0.5, 0, 0.7, 0.01),
      cut: slider(280, 50, 1200, 5),
      shape: slider(0.9, 0, 0.98, 0.01),
      dist: slider(2.2, 0, 4, 0.1),
      decay: slider(0.5, 0.15, 1.2, 0.01),
      tune: slider(0.75, 0.55, 1.2, 0.01),
      gate: slider(1, 0, 1, 1),
    },
    kickSub: {
      name: 'Kick sub',
      vol: slider(0.4, 0, 0.7, 0.01),
      cut: slider(80, 40, 200, 2),
      decay: slider(0.5, 0.15, 1.5, 0.01),
      tune: slider(0.75, 0.55, 1.2, 0.01),
      gate: slider(1, 0, 1, 1),
    },
  },
  fx: {
    name: 'FX',
    dub: {
      name: 'Dub delay',
      delaySend: slider(0.18, 0, 0.8, 0.01),
      delayTime: slider(0.375, 0.0625, 0.75, 0.0625),
      delayFeedback: slider(0.45, 0, 0.85, 0.01),
    },
  },
}

const { wt, fm, lfo, drums, fx } = instruments
const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
const unmuted = (m) => m.fmap((v) => (v ? 0 : 1))

// ══════════════════════════════════════════════════════════════════
//  TIMELINE / TRANSPORT · LOOP → SONG → HOLD
//  HOLD freezes the section under holdBar and loops it.
// ══════════════════════════════════════════════════════════════════
const TIMELINE = [
  { bars: 8, name: 'WT1', values: { voice: 0 } },
  { bars: 8, name: 'FM1', values: { voice: 1 } },
  { bars: 8, name: 'WT2', values: { voice: 2 } },
  { bars: 8, name: 'FM2', values: { voice: 3 } },
  { bars: 8, name: 'WT3', values: { voice: 4 } },
  { bars: 8, name: 'FM3', values: { voice: 5 } },
  { bars: 8, name: 'WT4', values: { voice: 6 } },
  { bars: 8, name: 'FM4', values: { voice: 7 } },
  { bars: 8, name: 'WT5', values: { voice: 8 } },
  { bars: 8, name: 'FM5', values: { voice: 9 } },
]

const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}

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
const tlOr = (key, loopLevel = pure(1)) => {
  const base = tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}

// LOOP loops WT1; SONG follows TIMELINE; HOLD freezes the holdBar section.
const voiceAuto = tlOr('voice', pure(0))
const solo = (i) => voiceAuto.fmap((v) => (Math.round(v) === i ? 1 : 0))

// ══════════════════════════════════════════════════════════════════
//  PAIRED LFOs — control oscillators, not audio
// ══════════════════════════════════════════════════════════════════
const lfo1 = sine.range(0, 1).fast(lfo.lfo1.rate)
const lfo2 = sine.range(0, 1).fast(lfo.lfo2.rate)
const lfo3 = sine.range(0, 1).fast(lfo.lfo3.rate)
const lfo4 = sine.range(0, 1).fast(lfo.lfo4.rate)
const lfo5 = sine.range(0, 1).fast(lfo.lfo5.rate)

// ══════════════════════════════════════════════════════════════════
//  12 BASS RIFFS — switched by the `riff` button
// ══════════════════════════════════════════════════════════════════
const phrase = (bars) => m('<' + bars.join(' ') + '>')

const R1 = phrase([
  '[d1 d1 ~ d1 ~ f1 d1 ~ g1 ~ f1 ~ c2 ~ d1 ~]',
  '[d1 d1 ~ d1 ~ f1 d1 ~ g1 ~ d1 ~ c2 ~ d1 ~]',
  '[d1 d1 ~ d1 ~ f1 d1 ~ g1 ~ f1 ~ c2 ~ d1 ~]',
  '[d1 ~ d1 f1 ~ d1 d1 ~ g1 ~ f1 ~ c2 ~ d1 ~]',
  '[d1 d1 ~ d1 ~ f1 d1 ~ g1 ~ f1 ~ c2 ~ d1 ~]',
  '[d1 d1 ~ d1 ~ f1 d1 ~ a1 ~ g1 ~ c2 ~ d1 ~]',
  '[d1 ~ d1 f1 ~ d1 d1 ~ g1 ~ f1 ~ c2 ~ d1 ~]',
  '[d1 ~ d1 f1 ~ d1 ~ g1 d1 ~ f1 ~ c2 ~ d1 ~]',
])

const R2 = phrase([
  '[d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ d1 ~ a1 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ d1 ~ a1 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ d1 ~ a1 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ d1 ~ a1 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ d1 ~ a1 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ d1 ~ a1 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ g1 ~ a1 ~ c2 ~ d2 ~ c2 ~]',
  '[d1 ~ d1 ~ f1 ~ g1 ~ a1 ~ c2 ~ d2 ~ c2 ~]',
])

const R3 = phrase([
  '[d1 ~ ~ d1 ~ f1 ~ ~ g1 ~ d1 ~ f1 ~ c2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ g1 ~ d1 ~ f1 ~ c2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ a1 ~ g1 ~ f1 ~ c2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ g1 ~ d1 ~ c2 ~ d2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ g1 ~ d1 ~ f1 ~ c2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ a1 ~ g1 ~ f1 ~ c2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ g1 ~ d1 ~ c2 ~ d2 ~]',
  '[d1 ~ ~ d1 ~ f1 ~ ~ g1 ~ f1 ~ d1 ~ c2 ~]',
])

const R4 = phrase([
  '[d1 d1 ~ f1 d1 ~ d1 g1 d1 ~ f1 ~ d1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 g1 d1 ~ f1 ~ d1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 g1 d1 ~ f1 ~ d1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 a1 d1 ~ g1 ~ f1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 g1 d1 ~ f1 ~ d1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 g1 d1 ~ f1 ~ d1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 a1 d1 ~ g1 ~ f1 c2 ~ d1]',
  '[d1 d1 ~ f1 d1 ~ d1 g1 ~ f1 d1 ~ c2 ~ d1 ~]',
])

const R5 = phrase([
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ f1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ f1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ f1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ a1 ~ g1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ f1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ f1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ a1 ~ g1 ~ c2 ~ d1]',
  '[~ d1 ~ d1 ~ f1 ~ d1 ~ g1 ~ f1 ~ c2 ~ d1]',
])

const R6 = phrase([
  '[d1 ~ d1 d2 ~ d1 f1 ~ g1 ~ d1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ g1 ~ d1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ g1 ~ d1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ a1 ~ g1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ g1 ~ d1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ g1 ~ d1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ a1 ~ g1 d2 ~ c2 ~ d1]',
  '[d1 ~ d1 d2 ~ d1 f1 ~ g1 ~ f1 d2 ~ c2 ~ d1]',
])

const R7 = phrase([
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 g1 ~ d1 f1 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 g1 ~ d1 f1 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 g1 ~ d1 f1 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 a1 ~ d1 f1 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 g1 ~ d1 f1 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 g1 ~ d1 f1 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 a1 ~ d1 c2 d1 ~]',
  '[d1 d1 d1 ~ d1 d1 f1 ~ d1 d1 g1 ~ d1 f1 d1 ~]',
])

const R8 = phrase([
  '[d1 f1 d1 f1 ~ d1 f1 d1 ~ d1 f1 ~ d1 f1 d1 ~]',
  '[d1 f1 d1 f1 ~ d1 f1 d1 ~ d1 f1 ~ d1 f1 d1 ~]',
  '[d1 f1 d1 f1 ~ d1 f1 d1 ~ d1 f1 ~ d1 f1 d1 ~]',
  '[d1 a1 d1 a1 ~ d1 a1 d1 ~ d1 a1 ~ d1 a1 d1 ~]',
  '[d1 f1 d1 f1 ~ d1 f1 d1 ~ d1 f1 ~ d1 f1 d1 ~]',
  '[d1 f1 d1 f1 ~ d1 f1 d1 ~ d1 f1 ~ d1 f1 d1 ~]',
  '[d1 a1 d1 a1 ~ d1 a1 d1 ~ d1 a1 ~ d1 a1 d1 ~]',
  '[d1 f1 d1 f1 ~ d1 f1 d1 ~ d1 f1 ~ d1 f1 d1 ~]',
])

const R9 = phrase([
  '[d1 d1 ~ d1 d1 ~ d1 d1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ d1 d1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ d1 d1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ f1 f1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ d1 d1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ d1 d1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ g1 g1 ~ d1 c2 ~ d1 d1 ~ d1]',
  '[d1 d1 ~ d1 d1 ~ d1 d1 ~ d1 c2 ~ d1 d1 ~ d1]',
])

const R10 = phrase([
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 c2 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 c2 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 c2 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 a1 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 c2 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 c2 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 a1 ~ d1 ~ f1 ~]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 c2 ~ d1 ~ f1 ~]',
])

const R11 = phrase([
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ ~ d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ ~ d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ ~ d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ f1 d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ ~ d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ ~ d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ f1 d1]',
  '[d1 ~ ~ d1 ~ ~ d1 ~ ~ d1 ~ c2 d1 ~ ~ d1]',
])

const R12 = phrase([
  '[d1 ~ d1 ~ d1 ~ f1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ f1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ f1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ a1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ f1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ f1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ a1 ~ d1 ~ d1 ~ c2 ~ d1 ~]',
  '[d1 ~ d1 ~ d1 ~ f1 ~ d1 ~ d1 ~ g1 ~ d1 ~]',
])

const RIFF = riff.pick([R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12])
const ACCENT = m('1 .7 1 .8 1 .6 1 .7 1 .8 1 .6 1 .7')

// ══════════════════════════════════════════════════════════════════
//  KICK — 4/4 as in the source, ducks orbit 7
// ══════════════════════════════════════════════════════════════════
const kickPat = m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~')

// ══════════════════════════════════════════════════════════════════
//  10 OSCILLATORS · ONE PER SECTION
// ══════════════════════════════════════════════════════════════════
const WT1 = note(RIFF).fast(wt.wt1.pace.fmap((p) => p / 16))
  .add(note(wt.wt1.oct.mul(12))).s('wt_dbass')
  .wt(lfo1.mul(wt.wt1.posDepth).add(wt.wt1.pos))
  .warp(lfo1.mul(wt.wt1.warpDepth).add(wt.wt1.warp))
  .gain(wt.wt1.vol.mul(unmuted(muteWT)).mul(wt.wt1.gate).mul(ACCENT).mul(solo(0)))
  .lpf(wt.wt1.cut).lpq(wt.wt1.res).ftype('24db').hpf(30)
  .shape(wt.wt1.shape)
  .slide(wt.wt1.slide)
  .attack(0.01).decay(wt.wt1.decay).sustain(0.6).release(0.12)
  .pan(wt.wt1.pan)
  .delay(wt.wt1.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.5))
  .room(verb.mul(wt.wt1.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.wt1')
  .filter(audible)

const FM1 = note(RIFF).fast(fm.fm1.pace.fmap((p) => p / 16))
  .add(note(fm.fm1.oct.mul(12))).s('sine')
  .fmh(fm.fm1.ratio)
  .fm(fm.fm1.index.add(lfo1.mul(fm.fm1.indexMod)))
  .gain(fm.fm1.vol.mul(unmuted(muteFM)).mul(fm.fm1.gate).mul(ACCENT).mul(solo(1)))
  .lpf(fm.fm1.cut).lpq(fm.fm1.res).ftype('24db').hpf(25)
  .shape(fm.fm1.shape)
  .slide(fm.fm1.slide)
  .attack(0.005).decay(fm.fm1.decay).sustain(0.55).release(0.08)
  .pan(fm.fm1.pan)
  .delay(fm.fm1.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.4))
  .room(verb.mul(fm.fm1.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.fm1')
  .filter(audible)

const WT2 = note(RIFF).fast(wt.wt2.pace.fmap((p) => p / 16))
  .add(note(wt.wt2.oct.mul(12))).s('wt_distorted')
  .wt(lfo2.mul(wt.wt2.posDepth).add(wt.wt2.pos))
  .warp(lfo2.mul(wt.wt2.warpDepth).add(wt.wt2.warp))
  .gain(wt.wt2.vol.mul(unmuted(muteWT)).mul(wt.wt2.gate).mul(ACCENT).mul(solo(2)))
  .lpf(wt.wt2.cut).lpq(wt.wt2.res).ftype('24db').hpf(30)
  .shape(wt.wt2.shape)
  .slide(wt.wt2.slide)
  .attack(0.01).decay(wt.wt2.decay).sustain(0.6).release(0.12)
  .pan(wt.wt2.pan)
  .delay(wt.wt2.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.5))
  .room(verb.mul(wt.wt2.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.wt2')
  .filter(audible)

const FM2 = note(RIFF).fast(fm.fm2.pace.fmap((p) => p / 16))
  .add(note(fm.fm2.oct.mul(12))).s('sawtooth')
  .fmh(fm.fm2.ratio)
  .fm(fm.fm2.index.add(lfo2.mul(fm.fm2.indexMod)))
  .gain(fm.fm2.vol.mul(unmuted(muteFM)).mul(fm.fm2.gate).mul(ACCENT).mul(solo(3)))
  .lpf(fm.fm2.cut).lpq(fm.fm2.res).ftype('24db').hpf(25)
  .shape(fm.fm2.shape)
  .slide(fm.fm2.slide)
  .attack(0.005).decay(fm.fm2.decay).sustain(0.55).release(0.08)
  .pan(fm.fm2.pan)
  .delay(fm.fm2.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.4))
  .room(verb.mul(fm.fm2.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.fm2')
  .filter(audible)

const WT3 = note(RIFF).fast(wt.wt3.pace.fmap((p) => p / 16))
  .add(note(wt.wt3.oct.mul(12))).s('wt_ebass')
  .wt(lfo3.mul(wt.wt3.posDepth).add(wt.wt3.pos))
  .warp(lfo3.mul(wt.wt3.warpDepth).add(wt.wt3.warp))
  .gain(wt.wt3.vol.mul(unmuted(muteWT)).mul(wt.wt3.gate).mul(ACCENT).mul(solo(4)))
  .lpf(wt.wt3.cut).lpq(wt.wt3.res).ftype('24db').hpf(30)
  .shape(wt.wt3.shape)
  .slide(wt.wt3.slide)
  .attack(0.01).decay(wt.wt3.decay).sustain(0.6).release(0.12)
  .pan(wt.wt3.pan)
  .delay(wt.wt3.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.5))
  .room(verb.mul(wt.wt3.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.wt3')
  .filter(audible)

const FM3 = note(RIFF).fast(fm.fm3.pace.fmap((p) => p / 16))
  .add(note(fm.fm3.oct.mul(12))).s('square')
  .fmh(fm.fm3.ratio)
  .fm(fm.fm3.index.add(lfo3.mul(fm.fm3.indexMod)))
  .gain(fm.fm3.vol.mul(unmuted(muteFM)).mul(fm.fm3.gate).mul(ACCENT).mul(solo(5)))
  .lpf(fm.fm3.cut).lpq(fm.fm3.res).ftype('24db').hpf(25)
  .shape(fm.fm3.shape)
  .slide(fm.fm3.slide)
  .attack(0.005).decay(fm.fm3.decay).sustain(0.55).release(0.08)
  .pan(fm.fm3.pan)
  .delay(fm.fm3.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.4))
  .room(verb.mul(fm.fm3.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.fm3')
  .filter(audible)

const WT4 = note(RIFF).fast(wt.wt4.pace.fmap((p) => p / 16))
  .add(note(wt.wt4.oct.mul(12))).s('wt_raw')
  .wt(lfo4.mul(wt.wt4.posDepth).add(wt.wt4.pos))
  .warp(lfo4.mul(wt.wt4.warpDepth).add(wt.wt4.warp))
  .gain(wt.wt4.vol.mul(unmuted(muteWT)).mul(wt.wt4.gate).mul(ACCENT).mul(solo(6)))
  .lpf(wt.wt4.cut).lpq(wt.wt4.res).ftype('24db').hpf(30)
  .shape(wt.wt4.shape)
  .slide(wt.wt4.slide)
  .attack(0.01).decay(wt.wt4.decay).sustain(0.6).release(0.12)
  .pan(wt.wt4.pan)
  .delay(wt.wt4.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.5))
  .room(verb.mul(wt.wt4.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.wt4')
  .filter(audible)

const FM4 = note(RIFF).fast(fm.fm4.pace.fmap((p) => p / 16))
  .add(note(fm.fm4.oct.mul(12))).s('triangle')
  .fmh(fm.fm4.ratio)
  .fm(fm.fm4.index.add(lfo4.mul(fm.fm4.indexMod)))
  .gain(fm.fm4.vol.mul(unmuted(muteFM)).mul(fm.fm4.gate).mul(ACCENT).mul(solo(7)))
  .lpf(fm.fm4.cut).lpq(fm.fm4.res).ftype('24db').hpf(25)
  .shape(fm.fm4.shape)
  .slide(fm.fm4.slide)
  .attack(0.005).decay(fm.fm4.decay).sustain(0.55).release(0.08)
  .pan(fm.fm4.pan)
  .delay(fm.fm4.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.4))
  .room(verb.mul(fm.fm4.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.fm4')
  .filter(audible)

const WT5 = note(RIFF).fast(wt.wt5.pace.fmap((p) => p / 16))
  .add(note(wt.wt5.oct.mul(12))).s('wt_bitreduced')
  .wt(lfo5.mul(wt.wt5.posDepth).add(wt.wt5.pos))
  .warp(lfo5.mul(wt.wt5.warpDepth).add(wt.wt5.warp))
  .gain(wt.wt5.vol.mul(unmuted(muteWT)).mul(wt.wt5.gate).mul(ACCENT).mul(solo(8)))
  .lpf(wt.wt5.cut).lpq(wt.wt5.res).ftype('24db').hpf(30)
  .shape(wt.wt5.shape)
  .slide(wt.wt5.slide)
  .attack(0.01).decay(wt.wt5.decay).sustain(0.6).release(0.12)
  .pan(wt.wt5.pan)
  .delay(wt.wt5.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.5))
  .room(verb.mul(wt.wt5.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.wt5')
  .filter(audible)

const FM5 = note(RIFF).fast(fm.fm5.pace.fmap((p) => p / 16))
  .add(note(12)).add(note(fm.fm5.oct.mul(12))).s('sine')
  .fmh(fm.fm5.ratio)
  .fm(fm.fm5.index.add(lfo5.mul(fm.fm5.indexMod)))
  .gain(fm.fm5.vol.mul(unmuted(muteFM)).mul(fm.fm5.gate).mul(ACCENT).mul(solo(9)))
  .lpf(fm.fm5.cut).lpq(fm.fm5.res).ftype('24db').hpf(25)
  .shape(fm.fm5.shape)
  .slide(fm.fm5.slide)
  .attack(0.005).decay(fm.fm5.decay).sustain(0.55).release(0.08)
  .pan(fm.fm5.pan)
  .delay(fm.fm5.echo.mul(fx.dub.delaySend)).delaytime(fx.dub.delayTime)
  .delayfeedback(fx.dub.delayFeedback.mul(0.4))
  .room(verb.mul(fm.fm5.room)).roomsize(verbSize)
  .orbit(7)
  .label('bass.fm5')
  .filter(audible)

// ══════════════════════════════════════════════════════════════════
//  SHOWCASE · 10 voices, but only the section's voice sounds
// ══════════════════════════════════════════════════════════════════
$: stack(WT1, FM1, WT2, FM2, WT3, FM3, WT4, FM4, WT5, FM5)

// ══════════════════════════════════════════════════════════════════
//  KICK / SUB — play in every section and duck the bass on orbit 7
// ══════════════════════════════════════════════════════════════════
$: s('bd')
  .struct(kickPat)
  .gain(drums.kick.vol.mul(unmuted(muteKick)).mul(drums.kick.gate))
  .duckorbit(7).duckdepth(sidechain).duckattack(0.02)
  .lpf(drums.kick.cut).lpq(1)
  .speed(drums.kick.tune)
  .shape(drums.kick.shape)
  .distort(drums.kick.dist).distortvol(0.7)
  .decay(drums.kick.decay).sustain(0).release(0.08)
  .room(verb.mul(0.05)).roomsize(verbSize)
  .label('drums.kick')
  .filter(audible)

$: s('sub')
  .struct(kickPat)
  .gain(drums.kickSub.vol.mul(unmuted(muteKick)).mul(drums.kickSub.gate))
  .lpf(drums.kickSub.cut).lpq(1)
  .speed(drums.kickSub.tune)
  .shape(0.35)
  .decay(drums.kickSub.decay).sustain(0).release(0.08)
  .label('drums.kickSub')
  .filter(audible)
