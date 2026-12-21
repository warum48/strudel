// AMBIENT · ACID HAZE · 60 BPM · A

// One form, no shape matrix: a TIMELINE of 16 sections × 8 bars = 128 bars.
// SONG plays the arc, LOOP holds the full live mix, HOLD freezes the section
// under holdBar. Sections only set density/brightness/gates; voices and
// events stay the same, with perlin LFOs and iter/choose/degrade on top.

// Voices: a saw pad in two unison voices (quartal/quintal a→c→d→e, filter
// and pan drifting independently); a high additive halo shimmer; a pulse
// bass that thickens into a dub bass (sub + saw, ~120 Hz cutoff, wide echo);
// a rare Am7 dub stab; and three acid layers — a dry saw, its darker quieter
// delay twin, and a hollow odd-harmonic voice on its own grid offset.

// 303 style kept tame: shallow filter envelope (~1 octave), low cutoff,
// resonance ~3 — notes speak but do not whistle. The acid arp sits in the
// mid register (a3…e4). Pulses run through pooled biquad filters, no worklet
// effects.

// AUTOMATION curves default to ones (no audible change) — templates for
// editing in the panel. Layer level follows the form (0.35…1.0 of vol) while
// density is a separate degradeBy (quieter ≠ sparser). The pulse bass uses a
// cutoff above 80 — it is an acid push, not the bottom; sub (sine, cut 80)
// and dub bass (cut 120) hold the low end.

// Cost: saw is one or two oscillators per voice, filters are biquads,
// partials are PeriodicWaves, no fm. The acid deliberately drowns notes in
// delay and reverb (three echo times). Heaviest: long reverb (roomsize 6)
// and 12 channels — if it chokes, roomsize 5, verb 0.5.

const BPM = 60
setcpm(BPM / 4) // one cycle = one 4/4 bar = 4.0 s

// Slider width + sync
const SLIDER_PX = 180
if (typeof document !== 'undefined' && !document.getElementById('slider-w')) {
  const st = document.createElement('style')
  st.id = 'slider-w'
  st.textContent = '.cm-slider input { width: ' + SLIDER_PX + 'px !important; }'
  document.head.appendChild(st)
}

// Workaround for the strudel.cc slider widget desync (docs/slider-bug.md).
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

// Switches
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    figure: ['broken', 'rising', 'wide'],
    colour: ['aeolian', 'dorian', 'quartal'],
  },
  switchTargets: {
    colour: 'body.halo',
  },
}
// @switches figure=broken,rising,wide colour=aeolian,dorian,quartal
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 127, 1) // bar at which AUTOMATION is sampled for HOLD
const figure = slider(0, 0, 2, 1) // 0 broken / 1 rising / 2 wide
const colour = slider(0, 0, 2, 1) // 0 aeolian / 1 dorian / 2 quartal

// Global knobs: space, echo time, drift depth.
const verb = slider(0.65, 0, 1, 0.01) // reverb send
const space = slider(0.4, 0, 1, 0.01) // delay send
const dtime = slider(0.75, 0.1, 2, 0.01) // shared delay time (in bars)
const drift = slider(1, 0, 1, 0.01) // depth of all slow LFOs
const grit = slider(0.5, 0, 1, 0.01) // breath and tape

// Mixer + timbre
const instruments = {
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.09, 0, 0.5, 0.01),
      cut: slider(80, 40, 200, 1),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(520, 50, 2600, 10),
      rel: slider(9, 1, 20, 0.5),
    },
  },
  body: {
    name: 'Body',
    pad: {
      name: 'Pad',
      vol: slider(0.2, 0, 0.5, 0.01),
      cut: slider(1740, 50, 4200, 10),
      atk: slider(5.3, 0.2, 8, 0.1),
      det: slider(0.24, 0, 0.4, 0.01),
    },
    halo: {
      name: 'Halo',
      vol: slider(0.16, 0, 0.4, 0.01),
      cut: slider(4200, 50, 9000, 20),
      dec: slider(3.5, 0.3, 10, 0.1),
    },
  },
  voices: {
    name: 'Voices',
    acid: {
      name: 'Acid',
      vol: slider(0.12, 0, 0.5, 0.01),
      cut: slider(710, 50, 6000, 20),
      q: slider(3, 0, 12, 0.5),
      env: slider(1.0, 0, 4, 0.1),
      dec: slider(0.16, 0.03, 0.6, 0.01),
    },
    acidTail: {
      name: 'Acid Tail',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(950, 50, 6000, 20),
      dec: slider(2.65, 0.2, 4, 0.05),
    },
    acid2: {
      name: 'Acid II',
      vol: slider(0.15, 0, 0.4, 0.01),
      cut: slider(1030, 50, 7000, 20),
      dec: slider(0.22, 0.03, 0.8, 0.01),
    },
    pulse: {
      name: 'Pulse Bass',
      vol: slider(0.15, 0, 0.5, 0.01),
      cut: slider(180, 50, 1400, 5),
      dec: slider(0.22, 0.05, 0.8, 0.01),
      wah: slider(0.31, 0, 1, 0.01),
    },
    dubBass: {
      name: 'Dub Bass',
      vol: slider(0.1, 0, 0.55, 0.01),
      cut: slider(120, 50, 800, 5),
      wob: slider(0.35, 0, 1, 0.01),
    },
    stab: {
      name: 'Dub Stab',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(1030, 50, 9000, 20),
      dec: slider(0.45, 0.05, 2, 0.01),
      fb: slider(0.85, 0, 0.9, 0.01),
    },
  },
  air: {
    name: 'Air',
    breath: {
      name: 'Breath',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(1200, 50, 4000, 10),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.02, 0, 0.2, 0.01),
      cut: slider(2400, 50, 8000, 50),
    },
  },
  fx: {
    name: 'FX',
    reverb: {
      name: 'Reverb',
      size: slider(6, 2, 12, 0.5),
    },
    echo: {
      name: 'Echo',
      fb: slider(0.6, 0, 0.85, 0.01),
    },
  },
}
const { low, body, voices, air, fx } = instruments

// Timeline: 16 sections × 8 bars = 128 bars
// Values are layer density (0…1) plus open (brightness), wah (pulse-bass wah
// depth) and the dub/stab gates. SONG plays this arc, LOOP ignores it (full
// live mix), HOLD holds the section under holdBar.
const TIMELINE = [
  { bars: 8, name: 'S1',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.85, pad: 0,    halo: 0,    acid: 0.15, pulse: 1, open: 0.55, wah: 0,    dub: 0, stab: 0 } },
  { bars: 8, name: 'S2',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.65, pad: 0,    halo: 0,    acid: 0.3,  pulse: 1, open: 0.62, wah: 0,    dub: 0, stab: 1 } },
  { bars: 8, name: 'S3',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.5,  pad: 0.2,  halo: 0.15, acid: 0.45, pulse: 1, open: 0.7,  wah: 0,    dub: 0, stab: 1 } },
  { bars: 8, name: 'S4',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.42, pad: 0.4,  halo: 0.25, acid: 0.6,  pulse: 1, open: 0.8,  wah: 0.1,  dub: 0, stab: 1 } },
  { bars: 8, name: 'S5',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.4,  pad: 0.6,  halo: 0.4,  acid: 0.75, pulse: 1, open: 0.9,  wah: 0.25, dub: 0, stab: 1 } },
  { bars: 8, name: 'S6',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.5,  pad: 0.85, halo: 0.55, acid: 0.9,  pulse: 1, open: 1.0,  wah: 0.55, dub: 0, stab: 1 } },
  { bars: 8, name: 'S7',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.6,  pad: 1,    halo: 0.7,  acid: 1,    pulse: 1, open: 1.12, wah: 0.9,  dub: 0, stab: 1 } },
  { bars: 8, name: 'S8',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.5,  pad: 1,    halo: 0.8,  acid: 1,    pulse: 1, open: 1.25, wah: 1,    dub: 1, stab: 1 } },
  { bars: 8, name: 'S9',  values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.5,  pad: 1,    halo: 0.7,  acid: 0.9,  pulse: 1, open: 1.3,  wah: 1,    dub: 1, stab: 1 } },
  { bars: 8, name: 'S10', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.62, pad: 0.9,  halo: 0.6,  acid: 0.8,  pulse: 1, open: 1.2,  wah: 0.8,  dub: 0, stab: 1 } },
  { bars: 8, name: 'S11', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.72, pad: 0.75, halo: 0.5,  acid: 0.65, pulse: 1, open: 1.05, wah: 0.6,  dub: 0, stab: 1 } },
  { bars: 8, name: 'S12', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.85, pad: 0.6,  halo: 0.35, acid: 0.5,  pulse: 1, open: 0.95, wah: 0.45, dub: 0, stab: 1 } },
  { bars: 8, name: 'S13', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.92, pad: 0.45, halo: 0.2,  acid: 0.35, pulse: 1, open: 0.8,  wah: 0.3,  dub: 0, stab: 1 } },
  { bars: 8, name: 'S14', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.8,  pad: 0.3,  halo: 0.1,  acid: 0.2,  pulse: 1, open: 0.7,  wah: 0.15, dub: 0, stab: 1 } },
  { bars: 8, name: 'S15', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.6,  pad: 0.15, halo: 0,    acid: 0.1,  pulse: 1, open: 0.6,  wah: 0.05, dub: 0, stab: 1 } },
  { bars: 8, name: 'S16', values: { sub: 1, drone: 1, hiss: 0.45, breath: 0.42, pad: 0,    halo: 0,    acid: 0,    pulse: 1, open: 0.52, wah: 0,    dub: 0, stab: 1 } },
]

// AUTOMATION: defaults — all ones, so no audible change. Edited in the
// panel; autoCurve computes the same values natively.
const AUTOMATION = [
  { path: 'voices.acid.cut',   points: [['S1', 0, 1], ['S16', 0, 1]] },
  { path: 'voices.acid.q',     points: [['S1', 0, 1], ['S16', 0, 1]] },
  { path: 'voices.acid.vol',   points: [['S1', 0, 1], ['S16', 0, 1]] },
  { path: 'body.pad.cut',      points: [['S1', 0, 1], ['S16', 0, 1]] },
  { path: 'voices.pulse.wah',  points: [['S1', 0, 1], ['S16', 0, 1]] },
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
const pstate = play.fmap((v) => Math.round(v))
const songGate = pstate.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = pstate.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = pstate.fmap((v) => (v === 2 ? 1 : 0))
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
// SONG → TIMELINE, LOOP → loopLevel, HOLD → section value.
const tlOr = (key, loopLevel = pure(1)) => {
  const base = tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}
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

// Density → note drop probability. 1 never becomes exactly 0: degradeBy(0)
// eats the first hit of the bar, at 0.03 it is invisible.
const dens = (k) => tlOr(k, pure(1))
const drop = (k) => dens(k).fmap((d) => 1 - d * 0.97)
const live = (k) => dens(k).fmap((v) => v > 0.02)
const level = (k) => dens(k).fmap((v) => 0.35 + 0.65 * v)
const openCurve = tlOr('open', pure(1))

// Slow drift around one: 0.4…1.6 at drift = 1, exactly 1 at 0.
const sway = (period) => perlin.slow(period).sub(0.5).mul(drift).mul(1.2).add(1)

// Wah on the pulse bass: LFO ~1.25 Hz (not a multiple of the pulse, else
// events always hit one phase); depth follows the form — quiet = 0, active =
// the filter opens and closes. The wah knob lives on the bass and in
// AUTOMATION.
const wahAmt = tlOr('wah', pure(0.6))
const wah = sine.fast(5).range(0.55, 2.3).sub(1)
  .mul(wahAmt).mul(voices.pulse.wah.mul(autoAt('voices.pulse.wah'))).add(1)

// Material
const DRONE_SPEC = [1, 0.3, 0.16, 0.08, 0.05, 0.03]
const HALO_SPEC = [1, 0.4, 0.2, 0.1, 0.05, 0.03, 0.02]

// Floating pad: quartal/quintal voicings from a c d e g only — no thirds, so
// it clashes with neither the arp nor the drone.
const PAD = m('<[a2,e3,a3] [c3,g3,c4] [d3,a3,d4] [e3,a3,e4]>')

// Three acid figures, all from a c d e g, with rests — acid lives on
// phrasing, not density. iter(4) rotates them bar by bar.
const ACID_FIGURES = [
  m('a3 ~ c4 a3 ~ e4 d4 ~ a3 c4 ~ g3 ~ e4 ~ d4'), // broken
  m('a3 c4 e4 c4 a3 ~ g3 a3 ~ d4 c4 a3 ~ e4 d4 ~'), // rising
  m('a3 ~ ~ c4 a3 ~ e4 ~ d4 ~ c4 ~ a3 g3 ~ e4'), // wide
]
const ACID = figure.pick(ACID_FIGURES)

// Pentatonic for the shimmer: no minor second, no tritone in the set, so
// sparse long notes stay clean on release.
const HALO_POOL = colour.pick([
  choose('a4', 'c5', 'd5', 'e5', 'g5'), // aeolian
  choose('a4', 'b4', 'd5', 'e5', 'g5'), // dorian
  choose('a4', 'd5', 'e5', 'g5'), // quartal
])

// Second acid voice: odd harmonics only — hollow, clarinet-like. It
// complements the saw with a different colour instead of doubling it.
const ACID2_SPEC = [1, 0, 0.55, 0, 0.32, 0, 0.18, 0, 0.1, 0, 0.06]

// Dub stab — a very rare Am7 chord in a wide echo. One hit per 24 bars: a
// hint of dub without turning the track into dub.
const STAB = m('[a3,c4,e4,g4]')

// Pulse-bass rhythm by form (durations sum to 128 bars). Quiet parts = 2 per
// bar, active = 4 on the beat, broken in between.
const PULSE_RHYTHM = arrange(
  [24, m('a1 ~ ~ ~ a1 ~ ~ ~')],   // quiet: 2 per bar
  [16, m('a1 ~ a1 ~ ~ a1 ~ ~')],  // rise: broken 3
  [16, m('a1 a1 c2 a1')],         // active: 4 on the beat
  [16, m('a1 ~ ~ ~ a1 ~ ~ ~')],   // dub window: pulse thins
  [16, m('a1 ~ a1 ~ ~ c2 ~ ~')],  // after the peak: broken
  [16, m('a1 a1 e2 a1')],         // 4 on the beat again
  [24, m('a1 ~ ~ ~ a1 ~ ~ ~')],   // quiet: 2 per bar
)

// Gates from TIMELINE: dub only in the two peak sections; stab does not enter
// at the very start. In LOOP dub = 0 (live mix without it), stab = 1; in
// HOLD, the section values under holdBar.
const dubGate = tlOr('dub', pure(0)).fmap((v) => v > 0.5)
const stabGate = tlOr('stab', pure(1)).fmap((v) => v > 0.5)

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// Lanes

// SUB — a1, one note per 12 bars. Not melody, weight.
$: note('a1').s('sine')
  .gain(low.sub.vol.mul(level('sub')))
  .lpf(low.sub.cut)
  .attack(6).decay(0.1).sustain(1).release(10).clip(1)
  .orbit(2)
  .label('low.sub')
  .mask(live('sub')).filter(audible)

// DRONE — a2 and its fifth e3. Fixed spectrum: the ground does not move.
$: stack(
  note('a2').s('sine').partials(DRONE_SPEC).gain(low.drone.vol.mul(level('drone'))),
  note('e3').s('triangle').gain(low.drone.vol.mul(level('drone')).mul(0.3)),
  )
  .slow(12)
  .lpf(low.drone.cut.mul(openCurve).mul(sway(23)))
  .attack(7).decay(0.1).sustain(1).release(low.drone.rel).clip(1)
  .detune(perlin.slow(19).sub(0.5).mul(drift).mul(8))
  .room(verb.mul(0.5)).roomsize(fx.reverb.size).roomlp(3800)
  .orbit(2)
  .label('low.drone')
  .mask(live('drone')).filter(audible)

// PAD — saw in two voices. The a→c→d→e voicings hold the harmony; filter
// and pan drift independently, so one chord is never the same twice.
$: note(PAD).s('sawtooth').unison(2).detune(body.pad.det)
  .slow(2)
  .gain(body.pad.vol.mul(level('pad')))
  .lpf(body.pad.cut.mul(openCurve).mul(sway(13)).mul(autoAt('body.pad.cut')))
  .lpq(0.7)
  .attack(body.pad.atk).decay(1.0).sustain(0.7).release(2.0).clip(1)
  .pan(perlin.slow(17).sub(0.5).mul(drift).mul(0.5).add(0.5))
  .room(verb.mul(0.9)).roomsize(fx.reverb.size).roomlp(5000)
  .orbit(3)
  .label('body.pad')
  .mask(live('pad')).filter(audible)

// HALO — high additive shimmer, one note per two bars. Not a bell but air
// above the arp: long attacks, pentatonic pitch.
$: note(HALO_POOL).s('sine').partials(HALO_SPEC)
  .struct(m('x'))
  .slow(2)
  .degradeBy(drop('halo'))
  .gain(body.halo.vol.mul(level('halo')))
  .lpf(body.halo.cut.mul(openCurve).mul(sway(11)))
  .attack(3).decay(1.2).sustain(0.6).release(body.halo.dec)
  .pan(perlin.slow(7).sub(0.5).mul(drift).mul(0.6).add(0.5))
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(6500)
  .orbit(4)
  .label('body.halo')
  .mask(live('halo')).filter(audible)

// ACID — the main line. Saw through a resonant cutoff and a shallow filter
// envelope: every note speaks but does not whistle. iter(4) moves the grid,
// sometimesBy occasionally doubles a quarter and lifts a note an octave.
// Notes are short drops, not phrases: delay and reverb below give them
// length and tail.
$: note(ACID).s('sawtooth')
  .iter(4)
  .sometimesBy(perlin.slow(7).range(0.03, 0.16), (x) => x.chunk(4, (y) => y.fast(2)))
  .sometimesBy(perlin.slow(11).range(0.03, 0.18), (x) => x.add(note(12)))
  .degradeBy(drop('acid'))
  .gain(voices.acid.vol.mul(level('acid')).mul(autoAt('voices.acid.vol')))
  .lpf(voices.acid.cut.mul(openCurve).mul(sway(7)).mul(autoAt('voices.acid.cut')))
  .lpq(voices.acid.q.mul(autoAt('voices.acid.q')))
  .lpenv(voices.acid.env)
  .lpa(0.004).lpd(voices.acid.dec).lpsustain(0)
  .attack(0.005).decay(0.18).sustain(0.08).release(0.4)
  .nudge(rand.range(0, 0.01))
  .delay(space.mul(0.5).add(0.4)).delaytime(dtime).delayfeedback(fx.echo.fb)
  .pan(perlin.slow(11).sub(0.5).mul(drift).mul(0.5).add(0.5))
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(5000)
  .orbit(3)
  .label('voices.acid')
  .mask(live('acid')).filter(audible)

// ACID TAIL — the same figure as a second, darker, quieter layer. Its own
// shorter delay and higher feedback: the main line's long tail and this
// layer's frequent drops do not line up, so the echo reads as a cloud, not a
// single repeat. It sits behind, in counter-phase pan.
$: note(ACID).s('sawtooth')
  .iter(4)
  .late(0.25)
  .degradeBy(drop('acid'))
  .gain(voices.acidTail.vol.mul(level('acid')).mul(0.7))
  .lpf(voices.acidTail.cut.mul(openCurve).mul(sway(19)))
  .lpq(2)
  .attack(0.01).decay(voices.acidTail.dec).sustain(0).release(1.0)
  .delay(space.mul(0.4).add(0.45))
  .delaytime(dtime.mul(0.5))
  .delayfeedback(fx.echo.fb.mul(0.85))
  .pan(perlin.slow(19).sub(0.5).mul(drift).mul(0.85).add(0.5))
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(6500)
  .orbit(4)
  .label('voices.acidTail')
  .mask(live('acid')).filter(audible)

// ACID II — a second acid voice: the same figure but a hollow additive
// timbre (odd harmonics only), quieter and shifted half a bar. iter(2)
// rotates its grid differently from the saw, so the voices interlock instead
// of running in unison.
$: note(ACID).s('sine').partials(ACID2_SPEC)
  .iter(2)
  .late(0.25)
  .degradeBy(drop('acid'))
  .gain(voices.acid2.vol.mul(level('acid')))
  .lpf(voices.acid2.cut.mul(openCurve).mul(sway(17)))
  .lpq(1.5)
  .attack(0.008).decay(voices.acid2.dec).sustain(0.05).release(0.6)
  .delay(space.mul(0.25).add(0.15)).delaytime(dtime.mul(0.5)).delayfeedback(fx.echo.fb.mul(0.85))
  .pan(perlin.slow(23).sub(0.5).mul(drift).mul(0.7).add(0.5))
  .room(verb.mul(0.7)).roomsize(fx.reverb.size).roomlp(6500)
  .orbit(4)
  .label('voices.acid2')
  .mask(live('acid')).filter(audible)

// PULSE — pulse bass that runs through the whole track. PULSE_RHYTHM sets the
// rhythm: 2 per bar when quiet, broken 3 on the rise, 4 on the beat when
// active. Low cutoff (~180 Hz) and a short decay: you hear a deep push, not a
// note; the sub below holds the bottom. On active parts the cutoff also
// swings (wah, see above) and a short echo gives the bass a second life.
$: note(PULSE_RHYTHM).s('sawtooth')
  .gain(voices.pulse.vol.mul(level('pulse')))
  .lpf(voices.pulse.cut.mul(sway(5).mul(0.3).add(0.85)).mul(wah))
  .lpq(2.5)
  .lpenv(0.6).lpa(0.003).lpd(0.2).lpsustain(0)
  .attack(0.003).decay(voices.pulse.dec).sustain(0.06).release(0.08)
  .nudge(rand.range(0, 0.006))
  .delay(space.mul(0.6).add(0.1))
  .delaytime(dtime.mul(0.5)).delayfeedback(fx.echo.fb.mul(0.8))
  .room(verb.mul(0.22)).roomsize(fx.reverb.size)
  .orbit(2)
  .label('voices.pulse')
  .mask(live('pulse')).filter(audible)

// DUB BASS — in the most active stretch the pulse goes deep: sub + saw in a
// wide echo, cutoff even lower (~120 Hz). Resonance and lpdepth give a gutty,
// slightly wobbling overtone; just enough dubstep for the bass to breathe,
// not to growl.
$: stack(
  note('a1').s('sine').gain(voices.dubBass.vol.mul(0.5)),
  note('a1').s('sawtooth').gain(voices.dubBass.vol.mul(0.8)),
  )
  .lpf(voices.dubBass.cut)
  .lpq(4)
  .lpdepth(voices.dubBass.wob.mul(1.2)).lpsync(0.25).lpdc(0)
  .attack(0.008).decay(1.0).sustain(0.4).release(1.8).clip(1)
  .delay(0.4).delaytime(dtime).delayfeedback(fx.echo.fb)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size).roomlp(5000)
  .orbit(3)
  .label('voices.dubBass')
  .mask(dubGate)

// DUB STAB — a rare Am7 chord: one hit per 12 bars, all in delay and reverb.
// Feedback is higher than usual (up to 0.9), so the stab smoulders and fills
// the gap between hits without turning the track into dub.
$: note(STAB).s('sawtooth')
  .struct(m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'))
  .slow(12)
  .gain(voices.stab.vol)
  .lpf(voices.stab.cut.mul(openCurve))
  .lpq(1.5)
  .attack(0.005).decay(voices.stab.dec).sustain(0).release(0.8)
  .delay(0.65).delaytime(dtime.mul(0.5)).delayfeedback(voices.stab.fb)
  .room(verb.mul(1.1)).roomsize(fx.reverb.size).roomlp(4200)
  .orbit(5)
  .label('voices.stab')
  .mask(stabGate).filter(audible)

// BREATH — pink noise through a slowly drifting bandpass. Breath, not a riser.
$: s('pink')
  .slow(2)
  .gain(air.breath.vol.mul(level('breath')).mul(grit))
  .bpf(air.breath.cut.mul(openCurve).mul(sway(11))).bpq(2.2)
  .hpf(180)
  .attack(3.2).decay(1).sustain(0.6).release(5).clip(1)
  .pan(perlin.slow(13).sub(0.5).mul(drift).mul(0.7).add(0.5))
  .room(verb.mul(0.85)).roomsize(fx.reverb.size).roomlp(3800)
  .orbit(2)
  .label('air.breath')
  .mask(live('breath')).filter(audible)

// HISS — tape under everything. The only layer that never mutes.
$: s('crackle')
  .gain(air.hiss.vol.mul(level('hiss')).mul(grit))
  .hpf(air.hiss.cut)
  .room(verb.mul(0.2)).roomsize(fx.reverb.size)
  .orbit(2)
  .label('air.hiss')
  .mask(live('hiss')).filter(audible)

// Cheat sheet
//  form:    TIMELINE, 16 sections × 8 bars = 128 bars; SONG = arc,
//           LOOP = full live mix, HOLD = section under holdBar
//  sections: values are layer density + open/wah + dub/stab gates
//  automation: AUTOMATION (ones by default) → autoAt in acid/pad/pulse
//  key:     A minor pentatonic (a c d e g)
//  figure:  figure 0 broken / 1 rising / 2 wide (acid)
//  colour:  colour 0 aeolian / 1 dorian / 2 quartal (halo)
//  drift:   drift — depth of all perlin LFOs; 0 = static
//  bass:    PULSE_RHYTHM — 2/bar quiet → broken → 4/beat; dub bass in
//           sections S8–S9; dub stab every 12 bars, long tail
//  wah:     wah on the pulse bass — by form (wah key in TIMELINE)
//  echo:    dtime (shared delay time), Echo.fb (feedback), space (send)
//  space:   verb (reverb), a single fx.reverb.size
//  open:    open — cutoff multiplier per TIMELINE section
