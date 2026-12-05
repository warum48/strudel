// SYNTHESIS 01 · FM SINE
// A loop, not a track: no timeline, no sections. Fixed 120 BPM.
// Every number in the sound is a slider in the panel — drag it and listen.
//
// FM in one line: one oscillator (operator) modulates the frequency of the
// next. `fm` is how hard it pushes (modulation index → brightness); `fmh` is
// the ratio between them (simple ratios = harmonic, decimals = metallic).

setcpm(120 / 4) // 120 BPM; one cycle = one bar (fixed, not a slider)

const instruments = {
  synth: {
    name: 'Synth',
    fm: {
      name: 'Sine FM',
      // output level, 0..1
      vol: slider(0.6, 0, 1, 0.01),
      // carrier pitch as a MIDI note: 29 = F1, 41 = F2, 53 = F3
      root: slider(29, 12, 60, 1),
      // how many events per bar: 8 = eighths, 16 = sixteenths
      seg: slider(8, 1, 32, 1),
      // FM1 modulation index: 0 = pure sine, 4 = rich, 32 = metallic scream
      fm1: slider(4, 0, 32, 0.1),
      // FM2 index is random 0..1 and multiplied by this
      fm2: slider(4, 0, 16, 0.1),
      // FM3 index is a slow saw LFO multiplied by this
      fm3: slider(8, 0, 16, 0.1),
      // FM3 saw LFO speed: one full sweep every N bars
      fm3slow: slider(8, 1, 32, 1),
      // FM1 ratio: 1 = unison, 2 = octave, 1.06 = slight detune/beating
      fmh1: slider(1.06, 0.01, 16, 0.01),
      // FM2 ratio: 10 = high harmonic → bright and bell-like
      fmh2: slider(10, 0.01, 16, 0.01),
      // FM3 ratio: below 1 = subharmonic → low, rough modulation
      fmh3: slider(0.1, 0, 16, 0.01),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      // kick level in the mix, 0..1
      vol: slider(0.7, 0, 1, 0.01),
    },
    synthkick: {
      name: 'Synth kick',
      // layer level, 0..1; sits under the 909
      vol: slider(0.5, 0, 1, 0.01),
      // penv: how far the pitch starts above G1, in semitones (1..80)
      penv: slider(32, 1, 80, 1),
      // pdec: pitch fall time in seconds; 0.5 = long drop
      pdec: slider(0.5, 0.01, 2, 0.01),
      // pcurve: 0 = linear, 1 = exponential (more clicky)
      pcurve: slider(1, 0, 1, 1),
    },
  },
}
const { synth, drums } = instruments

// ── the synth loop ──────────────────────────────────────────────
// sine = pure carrier: no harmonics of its own, so all colour comes from FM.
$: s('sine')
  // carrier pitch in MIDI: 29 = F1. Slider 12..60.
  .note(synth.fm.root)
  // seg: sample the pattern N times per bar → N notes. 8 = eighth-note grid.
  .seg(synth.fm.seg)
  // fm: FM1 index. Higher = more sidebands = brighter/edgier. 0 = pure sine.
  .fm(synth.fm.fm1)
  // fm2: FM2 index, multiplied by random 0..1 → it wobbles every note.
  .fm2(rand.mul(synth.fm.fm2))
  // fm3: FM3 index follows a saw LFO 0..slider, one sweep every fm3slow bars.
  .fm3(saw.mul(synth.fm.fm3).slow(synth.fm.fm3slow))
  // fmh: FM1 ratio. Whole/simple = musical, decimal = metallic/inharmonic.
  .fmh(synth.fm.fmh1)
  // fmh2: FM2 ratio. 10 is a high harmonic → bright.
  .fmh2(synth.fm.fmh2)
  // fmh3: FM3 ratio. Below 1 is a subharmonic → low rumble.
  .fmh3(synth.fm.fmh3)
  // output level
  .gain(synth.fm.vol)
  .label('synth.fm')
  ._scope()

// ── kick: one hit on every beat ─────────────────────────────────
// s('bd').bank('RolandTR909') = 909 kick. struct('x*4') = 4 hits per bar.
$: s('bd').bank('RolandTR909').struct(m('x*4'))
  .gain(drums.kick.vol)
  .label('drums.kick')
// ── synth kick: sine with a pitch envelope ──────────────────────
// note('g1*4') = G1 on every beat. penv starts the pitch above G1 and pdec
// sets how fast it falls; pcurve 1 = exponential (more click).
$: note(m('g1*4')).s('sine')
  .pdec(drums.synthkick.pdec)
  .penv(drums.synthkick.penv)
  .pcurve(drums.synthkick.pcurve)
  .gain(drums.synthkick.vol)
  .label('drums.synthkick')

