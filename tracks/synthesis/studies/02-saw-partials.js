// SYNTHESIS 02 · SAW PARTIALS
// A loop, not a track: no timeline, no sections. Fixed 120 BPM.
// A saw oscillator is rebuilt from N sine partials with random magnitudes and
// phases, then plays random degrees of F minor and gets a fast pitch envelope.
// Every number is a slider in the panel — drag it and listen.

setcpm(120 / 4) // 120 BPM; one cycle = one bar (fixed, not a slider)

const instruments = {
  synth: {
    name: 'Synth',
    saw: {
      name: 'Saw partials',
      // output level, 0..1 (the sketch had no gain, engine default is 0.8)
      vol: slider(0.4, 0, 1, 0.01),
      // events per bar: 16 = sixteenth-note grid
      seg: slider(16, 1, 32, 1),
      // irand(degrees): random scale degree 0..degrees-1 for every event
      degrees: slider(12, 1, 24, 1),
      // semitone shift of the whole F-minor scale; 0 keeps the root at F1
      transpose: slider(0, -24, 24, 1),
      // pitch envelope amount in semitones; positive = starts high and falls
      penv: slider(48, -48, 48, 1),
      // 0 = [note, note+penv], 1 = [note-penv, note]; direction of the slide
      panchor: slider(0, 0, 1, 0.01),
      // pitch envelope decay time in seconds; short = click, long = slow dive
      pdec: slider(0.05, 0.001, 1, 0.001),
      // delay wet level; 0 = dry. Default time = 3/16 cycle, feedback 0.5
      delay: slider(0.25, 0, 1, 0.01),
      // reverb wet level; 0 = dry, 1 = washed out
      room: slider(0.25, 0, 1, 0.01),
      // compressor threshold in dB; lower = more of the signal is squashed
      compThreshold: slider(-20, -60, 0, 1),
      // compressor ratio: how hard it squashes above the threshold
      compRatio: slider(10, 1, 20, 0.5),
      // compressor knee in dB: how soft the squash starts
      compKnee: slider(10, 0, 40, 1),
      // compressor attack in seconds: how fast it reacts
      compAttack: slider(0.005, 0, 0.1, 0.001),
      // compressor release in seconds: how fast it lets go
      compRelease: slider(0.05, 0, 1, 0.01),
      // vibrato rate in Hz; slow (0.3) = gentle wobble
      vib: slider(0.3, 0, 20, 0.1),
      // vibrato depth in semitones (engine default 0.5)
      vibmod: slider(0.5, 0, 2, 0.01),
      // number of random partial magnitudes (harmonics 1..N); min 2 (1 mutes the voice)
      partials: slider(200, 2, 256, 2),
      // number of random partial phases (0..1); reshape, not repitch; min 2
      phases: slider(200, 2, 256, 2),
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
}
const { synth, drums } = instruments

// ── the synth loop ──────────────────────────────────────────────
// saw = bright oscillator; partials/phases below rebuild its spectrum.
$: s('saw')
  // seg: how many events per bar (16 = sixteenth notes).
  .seg(synth.saw.seg)
  // n: irand(degrees) picks a random degree 0..degrees-1 for every event.
  .n(irand(synth.saw.degrees))
  // scale: n is read as a degree of F minor (0 = F1, 1 = G1, 2 = Ab1 …).
  .scale('F1:minor')
  // transpose: move the whole scale in semitones; 0 = leave F1 alone.
  .transpose(synth.saw.transpose)
  // penv: pitch envelope depth in semitones; positive starts high and falls.
  .penv(synth.saw.penv)
  // panchor: 0 → [note, note+penv] (fall); 1 → [note-penv, note] (rise).
  .panchor(synth.saw.panchor)
  // pdec: how fast the pitch envelope falls, in seconds (0.05 = short click).
  .pdec(synth.saw.pdec)
  // delay: echo wet level; 0 = dry. Default time 3/16 cycle, feedback 0.5.
  .delay(synth.saw.delay)
  // room: reverb wet level; 0 = dry, 1 = washed out.
  .room(synth.saw.room)
  // compressor: threshold in dB. Below it the signal gets squashed.
  .compressor(synth.saw.compThreshold)
  // ratio / knee / attack / release: how hard, how soft, how fast, how slow.
  .compressorRatio(synth.saw.compRatio)
  .compressorKnee(synth.saw.compKnee)
  .compressorAttack(synth.saw.compAttack)
  .compressorRelease(synth.saw.compRelease)
  // vib: vibrato rate in Hz; vibmod: depth in semitones.
  .vib(synth.saw.vib)
  .vibmod(synth.saw.vibmod)
  // partials: N random magnitudes (0..1) for harmonics 1..N.
  .partials(randL(synth.saw.partials))
  // phases: N random phases (0..1) — changes the waveform shape, not the pitch.
  .phases(randL(synth.saw.phases))
  // output level
  .gain(synth.saw.vol)
  .label('synth.saw')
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

