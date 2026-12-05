// SYNTHESIS 03 · SAW PARTIALS · HOUSE / HARD TECHNO
// House loop with a hard-techno kit on top: 2/4 snare, 8th ride, 4-bar crash
// and 16th hats. The clap stays in the mixer but is muted (vol 0) by default.
// One short Fm9 stab per bar with a big room + delay. A/B defaults come from
// dumps/02-saw-partials_doubled.js.

setcpm(120 / 4) // 120 BPM; one cycle = one bar (fixed, not a slider)

const instruments = {
  synth: {
    name: 'Synth',
    sawA: {
      name: 'Saw A',
      // output level; two voices at 0.32 ≈ the old single 0.4
      vol: slider(0.34, 0, 1, 0.01),
      // events per bar: 16 = sixteenth-note grid
      seg: slider(16, 1, 32, 1),
      // irand(degrees): random scale degree 0..degrees-1 for every event
      degrees: slider(12, 1, 24, 1),
      // semitone shift of the whole F-minor scale; 0 keeps the root at F1
      transpose: slider(7, -24, 24, 1),
      // pitch envelope amount in semitones; positive = starts high and falls
      penv: slider(-48, -48, 48, 1),
      // 0 = [note, note+penv], 1 = [note-penv, note]; direction of the slide
      panchor: slider(0, 0, 1, 0.25),
      // pitch envelope decay time in seconds; short = click, long = slow dive
      pdec: slider(0.001, 0.001, 1, 0.001),
      // delay wet level; 0 = dry
      delay: slider(0.25, 0, 1, 0.01),
      // reverb wet level; 0 = dry, 1 = washed out
      room: slider(0.25, 0, 1, 0.01),
      // compressor threshold in dB
      compThreshold: slider(-20, -60, 0, 1),
      // compressor ratio
      compRatio: slider(10, 1, 20, 0.5),
      // compressor knee in dB
      compKnee: slider(10, 0, 40, 1),
      // compressor attack in seconds
      compAttack: slider(0.005, 0, 0.1, 0.001),
      // compressor release in seconds
      compRelease: slider(0.05, 0, 1, 0.01),
      // vibrato rate in Hz
      vib: slider(0.5, 0, 20, 0.1),
      // vibrato depth in semitones
      vibmod: slider(0.5, 0, 2, 0.01),
      // random partial magnitudes (harmonics 1..N); min 2, values below mute
      partials: slider(2, 2, 256, 2),
      // random partial phases (0..1); min 2
      phases: slider(126, 2, 256, 2),
      // stereo position: 0 = left, 0.5 = centre, 1 = right; A 0.2 / B 0.8
      pan: slider(0.5, 0, 1, 0.01),
      // random seed: A 0 / B 1; different seeds pick different irand notes
      seed: slider(0, 0, 100, 1),
    },
    sawB: {
      name: 'Saw B',
      // output level; two voices at 0.32 ≈ the old single 0.4
      vol: slider(0.34, 0, 1, 0.01),
      // events per bar: 16 = sixteenth-note grid
      seg: slider(16, 1, 32, 1),
      // irand(degrees): random scale degree 0..degrees-1 for every event
      degrees: slider(12, 1, 24, 1),
      // semitone shift of the whole F-minor scale; 0 keeps the root at F1
      transpose: slider(0, -24, 24, 1),
      // pitch envelope amount in semitones; positive = starts high and falls
      penv: slider(0, -48, 48, 1),
      // 0 = [note, note+penv], 1 = [note-penv, note]; direction of the slide
      panchor: slider(0, 0, 1, 0.25),
      // pitch envelope decay time in seconds; short = click, long = slow dive
      pdec: slider(0.05, 0.001, 1, 0.001),
      // delay wet level; 0 = dry
      delay: slider(0.25, 0, 1, 0.01),
      // reverb wet level; 0 = dry, 1 = washed out
      room: slider(0.25, 0, 1, 0.01),
      // compressor threshold in dB
      compThreshold: slider(-20, -60, 0, 1),
      // compressor ratio
      compRatio: slider(10, 1, 20, 0.5),
      // compressor knee in dB
      compKnee: slider(10, 0, 40, 1),
      // compressor attack in seconds
      compAttack: slider(0.005, 0, 0.1, 0.001),
      // compressor release in seconds
      compRelease: slider(0.05, 0, 1, 0.01),
      // vibrato rate in Hz
      vib: slider(0.3, 0, 20, 0.1),
      // vibrato depth in semitones
      vibmod: slider(0.5, 0, 2, 0.01),
      // random partial magnitudes (harmonics 1..N); min 2, values below mute
      partials: slider(8, 2, 256, 2),
      // random partial phases (0..1); min 2
      phases: slider(200, 2, 256, 2),
      // stereo position: 0 = left, 0.5 = centre, 1 = right; A 0.2 / B 0.8
      pan: slider(0.51, 0, 1, 0.01),
      // random seed: A 0 / B 1; different seeds pick different irand notes
      seed: slider(0, 0, 100, 1),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      // kick level in the mix, 0..1
      vol: slider(0.8, 0, 1, 0.01),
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
  rhythm: {
    name: 'Rhythm',
    hat: {
      name: 'Hat',
      // closed 909 hat level
      vol: slider(0.16, 0, 1, 0.01),
      // hat brightness
      cut: slider(9000, 50, 16000, 100),
    },
    clap: {
      name: 'Clap',
      // 909 clap level on beats 2 and 4
      vol: slider(0, 0, 1, 0.01),
    },
  },
  hard: {
    name: 'Hard techno',
    snare: {
      name: 'Snare',
      // 909 snare level on beats 2 and 4
      vol: slider(0.4, 0, 1, 0.01),
      // snare brightness
      cut: slider(7000, 50, 14000, 100),
    },
    ride: {
      name: 'Ride',
      // 909 ride level, 8th-note drive
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    crash: {
      name: 'Crash',
      // 909 crash every 4 bars
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
    hatHard: {
      name: 'Hard hat',
      // aggressive 16th closed hat
      vol: slider(0.18, 0, 1, 0.01),
      cut: slider(11000, 50, 16000, 100),
    },
  },
  harmony: {
    name: 'Harmony',
    stab: {
      name: 'Fm9 stab',
      // short house stab level
      vol: slider(0.32, 0, 1, 0.01),
      // stab low-pass cutoff
      cut: slider(2400, 50, 8000, 50),
      // envelope decay in seconds
      decay: slider(0.18, 0.02, 1, 0.01),
      // reverb wet / size
      room: slider(0.8, 0, 1, 0.01),
      size: slider(0.9, 0, 2, 0.01),
      // delay wet / time / feedback
      delay: slider(0.55, 0, 1, 0.01),
      delaytime: slider(0.375, 0.0625, 1, 0.0625),
      delayfeedback: slider(0.5, 0, 0.95, 0.01),
    },
  },
}
const { synth, drums, rhythm, hard, harmony } = instruments

// ── voice A ──────────────────────────────────────────────────
$: s('saw')
  .seg(synth.sawA.seg)
  .n(irand(synth.sawA.degrees))
  .scale('F1:minor')
  .transpose(synth.sawA.transpose)
  .penv(synth.sawA.penv)
  .panchor(synth.sawA.panchor)
  .pdec(synth.sawA.pdec)
  .delay(synth.sawA.delay)
  .room(synth.sawA.room)
  .compressor(synth.sawA.compThreshold)
  .compressorRatio(synth.sawA.compRatio)
  .compressorKnee(synth.sawA.compKnee)
  .compressorAttack(synth.sawA.compAttack)
  .compressorRelease(synth.sawA.compRelease)
  .vib(synth.sawA.vib)
  .vibmod(synth.sawA.vibmod)
  .partials(randL(synth.sawA.partials))
  .phases(randL(synth.sawA.phases))
  .pan(synth.sawA.pan)
  .seed(synth.sawA.seed)
  .gain(synth.sawA.vol)
  .label('synth.sawA')
  ._pianoroll()

// ── voice B ──────────────────────────────────────────────────
$: s('saw')
  .seg(synth.sawB.seg)
  .n(irand(synth.sawB.degrees))
  .scale('F1:minor')
  .transpose(synth.sawB.transpose)
  .penv(synth.sawB.penv)
  .panchor(synth.sawB.panchor)
  .pdec(synth.sawB.pdec)
  .delay(synth.sawB.delay)
  .room(synth.sawB.room)
  .compressor(synth.sawB.compThreshold)
  .compressorRatio(synth.sawB.compRatio)
  .compressorKnee(synth.sawB.compKnee)
  .compressorAttack(synth.sawB.compAttack)
  .compressorRelease(synth.sawB.compRelease)
  .vib(synth.sawB.vib)
  .vibmod(synth.sawB.vibmod)
  .partials(randL(synth.sawB.partials))
  .phases(randL(synth.sawB.phases))
  .pan(synth.sawB.pan)
  .seed(synth.sawB.seed)
  .gain(synth.sawB.vol)
  .label('synth.sawB')
  ._pianoroll()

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

// ── hats: offbeat 8ths, one closed 909 hat ──────────────────────
$: s('hh').bank('RolandTR909').struct(m('~ x ~ x ~ x ~ x'))
  .gain(rhythm.hat.vol)
  .lpf(rhythm.hat.cut)
  .label('rhythm.hat')

// ── clap: beats 2 and 4 ─────────────────────────────────────────
$: s('cp').bank('RolandTR909').struct(m('~ x ~ x'))
  .gain(rhythm.clap.vol)
  .mask(rhythm.clap.vol.fmap((v) => v > 0.001))
  .label('rhythm.clap')

// ── house stab: short Fm9 once per bar, big room + delay ────────
$: note(m('~ [f4,ab4,c5,eb5,g5] ~ ~')).s('sawtooth')
  .lpf(harmony.stab.cut).lpq(2)
  .attack(0.005).decay(harmony.stab.decay).sustain(0).release(0.22)
  .room(harmony.stab.room).size(harmony.stab.size)
  .delay(harmony.stab.delay).delaytime(harmony.stab.delaytime).delayfeedback(harmony.stab.delayfeedback)
  .gain(harmony.stab.vol)
  .label('harmony.stab')
  ._pianoroll()

// ── hard techno kit ─────────────────────────────────────────────
// Snare on 2 and 4, driving ride, crash every 4 bars, 16th hats.
$: s('sd').bank('RolandTR909').struct(m('~ x ~ x'))
  .gain(hard.snare.vol)
  .lpf(hard.snare.cut)
  .label('hard.snare')

$: s('rd').bank('RolandTR909').struct(m('x*8'))
  .gain(hard.ride.vol)
  .lpf(hard.ride.cut)
  .label('hard.ride')

$: s('cr').bank('RolandTR909').struct(m('x ~ ~ ~')).slow(4)
  .gain(hard.crash.vol)
  .lpf(hard.crash.cut)
  .label('hard.crash')

$: s('hh').bank('RolandTR909').struct(m('x*16'))
  .gain(hard.hatHard.vol)
  .lpf(hard.hatHard.cut)
  .label('hard.hatHard')
