// AMBIENT · ENDLESS FIELD · 56 BPM · D

// One continuous form, no sections and no TIMELINE: a single process that
// thickens from drone to a dense weave and back. Form comes from a SHAPE
// table — per layer 12 density values (0…1) over 12 states of 12 bars:
// 12×12 = 144 bars ≈ 10:18.

// Generative, not just a long loop: the score repeats every 144 bars,
// everything else does not — perlin LFOs at 5/7/11/13/17/19/23 bars
// (mutually non-divisible), density = state × perlin (layers breathe rather
// than switch on), bell pitch picked per event, degradeBy/sometimesBy cut by
// position while iter() rotates the grid. Eno's "1/1" idea: loops of
// different lengths that never recombine the same way.

// Palette: drone holds d2+a2; upper voices are pentatonic (no minor second,
// no tritone, so random notes stay clean when long releases stack).
//   palette 0 dorian — d e g a b · 1 aeolian — d f g a c · 2 quartal — d g a c d.
// Arp and organ ignore palette and hold d/f/g/a/c as common ground.

// Voices: sub sine d1; drone d2+a2 (soft organ partials); quartal organ pad
// d3/a3 → f3/c4 → g3/d4, partials changing each bar; additive arp (16 steps);
// the same arp an octave up, late(0.5), as a canon; 2-op FM bell with
// inharmonic ratios 1.41/2.76/3.5/5.4 (glass and metal, not a zap); 5 ms
// noise click through a bandpass; pink-noise breath; tape crackle.

// Layer level follows the form (0.35…1.0 of vol): flow is the instrument,
// while density is a separate degradeBy (quieter ≠ sparser). No LOOP/SONG/
// HOLD transport — one form, nothing to run bar by bar.

// Cost: no worklet effects — partials are PeriodicWaves, fm is a modulator
// inside the oscillator, filters are pooled biquads. Heaviest: long reverb
// (roomsize 8) and 9 channels; if it chokes — roomsize 5, verb 0.5.

const BPM = 56
setcpm(BPM / 4) // one cycle = one 4/4 bar = 4.29 s

// Slider width + sync
// Default 64px is too coarse for 0.01 steps. Strings here use single
// quotes only: the transpiler wraps double-quoted ones in m().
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
  switches: {
    palette: ['dorian', 'aeolian', 'quartal'],
    figure: ['broken', 'ascending', 'wide'],
  },
}
// @switches palette=dorian,aeolian,quartal figure=broken,ascending,wide
const palette = slider(0, 0, 2, 1) // 0 dorian / 1 aeolian / 2 quartal
const figure = slider(0, 0, 2, 1) // 0 broken / 1 ascending / 2 wide

// Global knobs: space and drift depth.
const verb = slider(0.7, 0, 1, 0.01) // reverb send
const space = slider(0.5, 0, 1, 0.01) // delay send
const drift = slider(1, 0, 1, 0.01) // depth of all slow LFOs
const grit = slider(0.6, 0, 1, 0.01) // click and noise level

// Mixer + timbre
const instruments = {
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.18, 0, 0.5, 0.01),
      cut: slider(70, 40, 160, 1),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.26, 0, 0.6, 0.01),
      cut: slider(300, 50, 1200, 5),
      rel: slider(9, 1, 20, 0.5),
    },
  },
  body: {
    name: 'Body',
    organ: {
      name: 'Organ',
      vol: slider(0.22, 0, 0.55, 0.01),
      cut: slider(850, 50, 4000, 10),
      atk: slider(2.6, 0.2, 8, 0.1),
    },
  },
  voices: {
    name: 'Voices',
    arp: {
      name: 'Arp',
      vol: slider(0.22, 0, 0.45, 0.01),
      cut: slider(1600, 50, 6000, 20),
      dec: slider(0.45, 0.05, 3, 0.01),
    },
    canon: {
      name: 'Canon',
      vol: slider(0.11, 0, 0.4, 0.01),
      cut: slider(2800, 50, 9000, 20),
      dec: slider(0.4, 0.05, 3, 0.01),
    },
    bell: {
      name: 'Bell',
      vol: slider(0.19, 0, 0.4, 0.01),
      cut: slider(6500, 50, 12000, 50),
      dec: slider(2.2, 0.3, 8, 0.1),
      fmi: slider(2.6, 0, 8, 0.05),
    },
  },
  air: {
    name: 'Air',
    click: {
      name: 'Clicks',
      vol: slider(0.14, 0, 0.3, 0.01),
      cut: slider(3600, 50, 9000, 50),
    },
    breath: {
      name: 'Breath',
      vol: slider(0.13, 0, 0.4, 0.01),
      cut: slider(900, 50, 4000, 10),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.045, 0, 0.2, 0.01),
      cut: slider(2400, 50, 8000, 50),
    },
  },
  fx: {
    name: 'FX',
    reverb: {
      name: 'Reverb',
      size: slider(8, 2, 12, 0.5),
    },
    echo: {
      name: 'Echo',
      time: slider(0.75, 0.1, 2, 0.01),
      fb: slider(0.45, 0, 0.85, 0.01),
    },
  },
}
const { low, body, voices, air, fx } = instruments

// Form: 12 states × 12 bars = 144 bars ≈ 10:18
// Each value is layer DENSITY (0 = muted, 1 = everything written plays).
// Not sections: nothing restarts, layers only thicken and thin. Columns:
// seed glimmer grain pulse weave bloom cross dense shiver fracture thin
// dissolve.
const STATE_BARS = 12
const SHAPE = {
  sub: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  drone: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  hiss: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
  breath: [0.9, 0.7, 0.5, 0.5, 0.4, 0.4, 0.5, 0.6, 0.5, 0.6, 0.8, 1],
  bell: [0.35, 0.4, 0.35, 0.35, 0.45, 0.55, 0.7, 0.8, 0.9, 0.5, 0.35, 0.15],
  click: [0, 0, 0.3, 0.2, 0.2, 0.35, 0.5, 0.6, 0.8, 0.9, 0.5, 0],
  arp: [0.3, 0.35, 0.4, 0.45, 0.6, 0.72, 0.85, 1, 0.6, 0.45, 0.2, 0],
  canon: [0, 0, 0, 0, 0.4, 0.6, 0.8, 0.9, 0.5, 0.3, 0, 0],
  organ: [0, 0, 0, 0.3, 0.5, 0.8, 1, 1, 0.7, 0.4, 0, 0],
}
// Overall brightness: cutoffs are multiplied by this. Gives a dark → open →
// dark arc independent of density.
const OPEN = [0.55, 0.62, 0.72, 0.82, 0.95, 1.05, 1.2, 1.35, 1.15, 0.95, 0.7, 0.55]

// Piecewise curve from the table: each value holds for STATE_BARS bars.
const stateCurve = (row) => arrange(...row.map((v) => [STATE_BARS, pure(v)]))
const S = {}
for (const k of Object.keys(SHAPE)) S[k] = stateCurve(SHAPE[k])
const openCurve = stateCurve(OPEN)

// Density → note drop probability. 1 never becomes exactly 0: degradeBy(0)
// eats the first hit of the bar, at 0.03 it is invisible.
const drop = (k) => S[k].fmap((d) => 1 - d * 0.97)
// Gate: a zero layer builds no oscillator.
const live = (k) => S[k].fmap((v) => v > 0.02)
// Level: 0.35…1.0 of vol. A flow, not "quieter in the verse".
const level = (k) => S[k].fmap((v) => 0.35 + 0.65 * v)

// Slow drift around one: 0.4…1.6 at drift = 1, exactly 1 at 0.
const sway = (period) => perlin.slow(period).sub(0.5).mul(drift).mul(1.2).add(1)

// Material
// Spectra for additive voices. First element is the fundamental.
const DRONE_SPEC = [1, 0.28, 0.14, 0.07, 0.04, 0.02]
const ORG_A = [1, 0.55, 0.3, 0.18, 0.1, 0.06, 0.04]
const ORG_B = [1, 0.12, 0.5, 0.06, 0.28, 0.03, 0.14]
const ORG_C = [1, 0.7, 0.5, 0.35, 0.25, 0.18, 0.12, 0.08]
const ARP_SPEC = [1, 0.35, 0.5, 0.15, 0.28, 0.08, 0.12, 0.05, 0.08]
const CANON_SPEC = [1, 0.5, 0.12, 0.3, 0.06, 0.15]

// Quartal pad: no third, so it clashes with no palette.
const PAD = m('<[d3,a3] [f3,c4] [d3,a3] [g3,d4]>')

// Three arp figures. All d/f/g/a/c, no 6th: only the bells colour the
// harmony, so switching palette never breaks the line.
const ARP_FIGURES = [
  m('d4 ~ a4 ~ f4 ~ d5 ~ a4 ~ g4 ~ c5 ~ ~ ~'), // broken
  m('d4 f4 g4 a4 c5 d5 e5 d5 c5 a4 g4 f4 ~ ~ ~ ~'), // ascending
  m('d4 ~ ~ a4 ~ ~ f5 ~ ~ d5 ~ ~ c5 ~ ~ g4'), // wide
]
const ARP = figure.pick(ARP_FIGURES)

// Pentatonic: no minor second, no tritone in the set, so overlapping bell
// releases stay clean.
const BELL_POOL = palette.pick([
  choose('d5', 'e5', 'g5', 'a5', 'b5'), // dorian
  choose('d5', 'f5', 'g5', 'a5', 'c6'), // aeolian
  choose('d5', 'g5', 'a5', 'c6', 'd6'), // quartal
])

// Inharmonic FM ratios: 1.41 (√2), 2.76, 3.5, 5.4. Integers are harmonic
// and sound like an organ; fractions like glass and metal.
const BELL_RATIO = chooseCycles(1.41, 2.76, 3.5, 5.4, 7.13)

// Rhythm grids. Ragged, no Euclidean symmetry: a bell should not read as a
// groove.
const BELL_GRID = m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~')
const CLICK_GRID = m('~ x ~ ~ x ~ ~ ~ x ~ x ~ ~ ~ x ~')

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// Lanes

// SUB — d1, one note per 12 bars. Not melody, weight.
$: note('d1').s('sine')
  .gain(low.sub.vol.mul(level('sub')))
  .lpf(low.sub.cut)
  .attack(6).decay(0.1).sustain(1).release(10).clip(1)
  .orbit(2)
  .label('low.sub')
  .mask(live('sub')).filter(audible)

// DRONE — d2 and its fifth a2. Fixed spectrum: it is the ground and must
// not move, or the upper voices lose their footing.
$: stack(
  note('d2').s('sine').partials(DRONE_SPEC).gain(low.drone.vol.mul(level('drone'))),
  note('a2').s('triangle').gain(low.drone.vol.mul(level('drone')).mul(0.3)),
  )
  .slow(12)
  .lpf(low.drone.cut.mul(openCurve).mul(sway(23)))
  .attack(7).decay(0.1).sustain(1).release(low.drone.rel).clip(1)
  .detune(perlin.slow(19).sub(0.5).mul(drift).mul(10))
  .room(verb.mul(0.55)).roomsize(fx.reverb.size).roomlp(3800)
  .orbit(2)
  .label('low.drone')
  .mask(live('drone')).filter(audible)

// ORGAN — quartal pad. Partials change every bar, so the same chord keeps
// changing colour: mutation without new notes.
$: note(PAD).s('sine')
  .partials(chooseCycles(ORG_A, ORG_B, ORG_C))
  .slow(2)
  .gain(body.organ.vol.mul(level('organ')))
  .lpf(body.organ.cut.mul(openCurve).mul(sway(13)))
  .lpq(0.6)
  .attack(body.organ.atk).decay(1.2).sustain(0.75).release(3.5).clip(1)
  .pan(perlin.slow(17).sub(0.5).mul(drift).mul(0.5).add(0.5))
  .room(verb.mul(0.85)).roomsize(fx.reverb.size).roomlp(5200)
  .orbit(3)
  .label('body.organ')
  .mask(live('organ')).filter(audible)

// ARP — additive voice. iter(4) rotates the grid a step per bar, chunk(4,
// fast 2) sometimes doubles a quarter, sometimesBy throws an octave up. Same
// notes, different figure.
$: note(ARP).s('sine')
  .partials(ARP_SPEC)
  .iter(4)
  .sometimesBy(perlin.slow(7).range(0.04, 0.22), (x) => x.chunk(4, (y) => y.fast(2)))
  .sometimesBy(perlin.slow(11).range(0.05, 0.3), (x) => x.add(note(12)))
  .degradeBy(drop('arp'))
  .gain(voices.arp.vol.mul(level('arp')))
  .lpf(voices.arp.cut.mul(openCurve).mul(sway(7)))
  .lpq(1.2)
  .attack(0.01).decay(voices.arp.dec).sustain(0.05).release(1.6)
  .nudge(rand.range(0, 0.012))
  .delay(space.mul(0.35)).delaytime(fx.echo.time).delayfeedback(fx.echo.fb)
  .pan(perlin.slow(11).sub(0.5).mul(drift).mul(0.6).add(0.5))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size).roomlp(6000)
  .orbit(3)
  .label('voices.arp')
  ._pianoroll()
  .mask(live('arp')).filter(audible)

// CANON — the same figure an octave up, shifted half a bar. Echo
// counterpoint without a second composition.
$: note(ARP).add(note(12)).s('sine')
  .partials(CANON_SPEC)
  .iter(4)
  .late(0.5)
  .degradeBy(drop('canon'))
  .gain(voices.canon.vol.mul(level('canon')))
  .lpf(voices.canon.cut.mul(openCurve).mul(sway(5)))
  .attack(0.02).decay(voices.canon.dec).sustain(0.04).release(2.2)
  .nudge(rand.range(0, 0.016))
  .delay(space.mul(0.5)).delaytime(fx.echo.time).delayfeedback(fx.echo.fb.mul(0.85))
  .pan(perlin.slow(19).sub(0.5).mul(drift).mul(0.7).add(0.5))
  .room(verb.mul(0.8)).roomsize(fx.reverb.size).roomlp(7000)
  .orbit(4)
  .label('voices.canon')
  .mask(live('canon')).filter(audible)

// BELL — 2-op FM. fmh walks the inharmonic ratios once per bar, the
// modulation index breathes on perlin: every hit sounds like a different
// instrument.
$: note(BELL_POOL).struct(BELL_GRID)
  .s('sine')
  .fm(voices.bell.fmi.mul(perlin.slow(9).range(0.35, 1.5)))
  .fmh(BELL_RATIO)
  .degradeBy(drop('bell'))
  .gain(voices.bell.vol.mul(level('bell')))
  .lpf(voices.bell.cut.mul(openCurve))
  .attack(0.005).decay(voices.bell.dec).sustain(0).release(4)
  .juxBy(0.85, (x) => x.rev())
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(8000)
  .orbit(4)
  .label('voices.bell')
  ._pianoroll()
  .mask(live('bell')).filter(audible)

// CLICKS — 5 ms click through a drifting bandpass. Random pitch but always
// above 1.2 kHz: a spark, not percussion.
$: s('white').struct(CLICK_GRID)
  .degradeBy(drop('click'))
  .gain(air.click.vol.mul(level('click')).mul(grit))
  .bpf(air.click.cut.mul(perlin.slow(5).range(0.6, 2.2))).bpq(5)
  .hpf(900)
  .clip(0.005)
  .pan(rand.range(0.1, 0.9))
  .room(verb.mul(0.5)).roomsize(fx.reverb.size).roomlp(9000)
  .orbit(4)
  .label('air.click')
  .mask(live('click')).filter(audible)

// BREATH — pink noise through a slowly drifting bandpass. A narrow band and
// long attacks; releases overlap neighbouring events, so it is a breath, not
// a scheduled in-out.
$: s('pink')
  .slow(2)
  .gain(air.breath.vol.mul(level('breath')).mul(grit))
  .bpf(air.breath.cut.mul(openCurve).mul(sway(11))).bpq(2.5)
  .hpf(200)
  .attack(3.5).decay(1).sustain(0.6).release(5).clip(1)
  .pan(perlin.slow(13).sub(0.5).mul(drift).mul(0.8).add(0.5))
  .room(verb.mul(0.9)).roomsize(fx.reverb.size).roomlp(4000)
  .orbit(2)
  .label('air.breath')
  .mask(live('breath')).filter(audible)

// HISS — tape under everything. The only layer that never mutes: it is this
// track's silence.
$: s('crackle')
  .gain(air.hiss.vol.mul(level('hiss')).mul(grit))
  .hpf(air.hiss.cut)
  .room(verb.mul(0.25)).roomsize(fx.reverb.size)
  .orbit(2)
  .label('air.hiss')
  .mask(live('hiss')).filter(audible)

// Cheat sheet
//  form:    12 states × 12 bars = 144 bars ≈ 10:18; the score repeats,
//           the LFOs and randomness do not
//  palette: palette 0 dorian / 1 aeolian / 2 quartal (bells only)
//  figure:  figure 0 broken / 1 ascending / 2 wide (arp + canon)
//  drift:   drift — depth of all perlin LFOs; 0 = static
//  noise:   grit — clicks and breath; hiss lives separately
//  space:   verb (reverb), space (delay), a single fx.reverb.size
//  open:    OPEN — global cutoff multiplier per state
