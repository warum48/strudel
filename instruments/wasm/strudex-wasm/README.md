# Strudex DSP - WASM effects and voices (Acid 303 W, Clouds, Monsoon, Glitch Master, Noise Shredder, Data Scar, Superverb, Shimmer, Warps, Beads, Braids, Akkord, Buchla 259, Morph Table, Dub Echo)

> **AI agents adding a new `.wasm` effect or voice:** start with
> [`docs/WASM-PLUGINS.en.md`](../../../docs/WASM-PLUGINS.en.md) — the playbook
> covers the ABI, manifest, build, SFX/voice wiring, tempo sync, tests and
> commit/push/deploy.

Real-DSP versions of the three Strudel-only modules, meant to live in the Strudex
panel next to (not inside) Strudel. Each module is a small self-contained `.wasm`
(18-32 KB, no imports) driven by one shared AudioWorklet file.

Not ports of the Mutable Instruments firmware or circuit models of the Buchla:
they are own implementations of the same ideas. What WASM buys over the Strudel
versions:

| | Strudel version | WASM version |
|---|---|---|
| Clouds | grains of a stock sample, events per grain | records real audio input; grains / WSOLA / looping delay / STFT |
| Braids | per-note recipe over stock synths | oscillators computed per sample, Timbre/Color/pitch modulated at audio rate |
| Buchla 259 | tremolo stands in for AM, fold via `distort` | true linear FM, ring-mod AM, 4x oversampled cascaded folder, vactrol LPG |

## Monsoon (Parasites Clouds, faithful original DSP)

`dist/monsoon.wasm` (116 KB) is the original MIT C++ DSP of Mutable
Instruments Clouds **as patched by Parasites** (Olivier Gillet's Clouds +
Matthias Puech's OLIVERB / RESONESTOR), compiled to WASI. Sources are vendored
unchanged under `src/monsoon/clouds` and `src/monsoon/stmlib` (see
`src/monsoon/NOTICE.md`); `src/monsoon/monsoon_wrap.cc` adds the float ABI,
the 15 controls and a 48 kHz host ↔ 32 kHz core resampler. Modes: granular,
stretch, looping delay, spectral, oliverb, resonestor. Controls: mode, quality
(16/8-bit, stereo/mono + 1/2/4/8 s buffers), freeze, reverse, position, size,
pitch, density, texture, dry/wet, stereo spread, feedback, reverb, in/out gain.
It is the "Parasites Monsoon" choice in the SFX menu; `clouds.wasm` above stays
as the small in-house effect.

## Glitch Master (AssemblyScript bus breaker)

`dist/glitch.wasm` is copied from `instruments/wasm/glitch-master/glitch.wasm`
built from `instruments/wasm/glitch-master/src-assembly/index.ts`. It records
the live stereo input and layers beat repeat, reverse, tape stop / pitch, grain
cloud, stutter gate, crush and chaos at once, with optional synthetic broken
kick / snare mixed in. Controls: amount, bpm (1/32 clock), repeat, reverse,
grain, stutter, tape, crush, chaos, dry/wet, kick/tone/decay/drive,
snare/tone/decay, drum glitch/level, out gain. It is "Glitch Master" in the SFX
menu; the worklet's legacy branch handles its static buffers, `setParam` and
`process(n, sampleRate)` ABI.

## Superverb and Shimmer (reverbs)

`src/reverb_core.h` is the shared FDN / allpass / early-reflection / dual-tap
pitch-shifter core used by both reverbs (from `instruments/wasm/strudex-reverbs/`).

- **Superverb** (effect): 15 models - hall, room, chamber, cathedral, plate
  (Dattorro), spring (dispersive allpass lines), gated, swell, reverse
  (backwards grains), tremolo, echo, mod, poly, dyna, auto-inf. Controls: mode,
  decay (T60 0.1..60 s), size, predelay, diffusion, damping, bass x, mod
  depth/rate, early, character (gated hold / swell ramp / spring drive / reverse
  grain / echo feedback / poly window), freeze, duck, low/high cut, width,
  dry/wet, out gain.
- **Shimmer** (effect): 6 models - classic (octave cascade in the loop), dual
  voices, pre-shift, post-shift, granular cloud, swell. Controls: mode, decay,
  size, predelay, diffusion, damping, mod depth, shimmer amount, pitch, pitch 2,
  detune, window, spread, loop tone, loop low cut, freeze, duck, width,
  dry/wet, out gain.
- Limits: the shifter is a dual-tap delay-line type (grainy on sustained single
  tones, fine in a tail), not a phase vocoder; spring is a dispersive-allpass
  model, not a physical one; wet level is calibrated on noise (~0.6-0.7 x input
  at mix 1), not loudness-matched to the dry signal.

Both are in the SFX menu (`EFFECTS` in `web/wasm-sfx.js`); tests are
`test/test_superverb.py` and `test/test_shimmer.py`.

## Rainbow and Avalanche (pitch + delay)

- **Rainbow** (effect): polyphonic pitch mesmerizer - two dual-tap shifters with
  independent interval/level and a feedback ("magic") path. Controls: pitch 1,
  pitch 2, primary, secondary, tracking (window), tone, magic, dry/wet, out gain.
- **Avalanche** (effect): stereo cross-fed delay into a 4-line FDN reverb.
  Controls: time, repeats, tone, delay mix, reverb, decay (T60), mod depth/rate,
  width, dry/wet, out gain.

Tests: `test/test_rainbow.py`, `test/test_avalanche.py`.

## Phase, Phase 12 and Chorus (modulation)

- **Phase** (effect): 4 / 6 / 8 allpass stages, sine LFO, feedback resonance,
  stereo LFO offset. Controls: rate, depth, feedback, stages, width, dry/wet,
  out gain.
- **Phase 12** (effect): 6 / 12 stages with drive, feedback and sine/triangle
  sweep. Controls: rate, mode, depth, feedback, shape, drive, dry/wet, out gain.
- **Chorus** (effect): two modulated BBD-style taps per channel, quadrature
  stereo LFO, warm input filter, optional feedback, chorus/vibrato. Controls:
  rate, depth, delay, feedback, mode, width, dry/wet, out gain.

Tests: `test/test_phase.py` (Phase + Phase 12), `test/test_chorus.py`.

## Envelope Filter and Filter Bank (filter effects)

- **Envelope Filter** (effect): 4-pole ladder low-pass driven by the input
  envelope (auto-wah) with resonance, drive and attack/release. Controls:
  cutoff, env amount, resonance, drive, attack, release, dry/wet, out gain.
- **Filter Bank** (effect): eight resonant band-passes opened by an 8-step
  sequencer (sweep / down / pulse / random / chord). Controls: rate, mode,
  depth, resonance, dry/wet, out gain.

Tests: `test/test_envelope.py`, `test/test_filterbank.py`.

## Afterneath (smear reverb)

- **Afterneath** (effect): own implementation inspired by the EQD Afterneath
  topology - a 6-line short-delay smear tank inside the feedback loop of a
  lo-fi (PT2399-ish) long delay. Controls: mode (free plus chromatic, major,
  minor, pentatonic, whole tone, dorian tuning), length (25 ms..800 ms long
  delay), drag (stretches the short tank: tight room -> giant cave), diffuse
  (input allpass diffusion), reflect (feedback), dampen, dry/wet, out gain.
  V2-style tuned modes quantise the smear pitch to the scale, so Length steps
  onto notes. Limits: topology-inspired, not a circuit model of the PT2399 or
  the original tap network; high Reflect + Drag self-oscillates (bounded by the
  output limiter) like the pedal. Test: `test/test_afterneath.py`.

## Warps and Beads (modulation and grains)

- **Warps** (effect): meta-modulator after the MIT Warps cross-modulation
  algorithms (see the header of `src/warps.c`). Algorithms: crossfade,
  wavefold, analog (diode) ring, digital ring, XOR, comparator and a Hilbert
  frequency shifter. An internal carrier oscillator (sine / triangle / saw /
  square, `pitch` relative to A3) can replace or blend into the carrier, and the
  modulator is the oscillator, the input mid or the input side. Controls: algo,
  mod source, osc wave, pitch, timbre, osc blend, drive, dry/wet, out gain.
  Limits: no 6x oversampling / SRC, simplified oscillator (no polyBLEP), hard
  algorithm switching.
- **Beads** (effect): granular delay over a 2 s stereo buffer. Grain clouds with
  position, size (20..500 ms), pitch (+-24 st), density, Hann-to-triangle window,
  stereo spread, feedback, freeze, three tap modes (even / scatter / reverse),
  dry/wet, in/out gain. Limits: simplified scheduler (no 8-tap modes, reverb or
  quality switching).

Both are in the SFX menu; tests are `test/test_warps.py` and
`test/test_beads.py`.

## Noise Shredder (noise-first micro-glitch)

`dist/shred.wasm` is a free-running (not tempo-locked) crackle / tear / feedback
engine for sample-scale chaos on a noise floor, unlike the beat-clocked Glitch
Master. Poisson impulse bursts (0.1–12 ms), random read-head jumps in a live
0.34 s stereo ring (tearing live input mixed with internal noise fuel) with
sample-and-hold decimation and dropout gates, a resonant bandpass tilt, and a
short 0.5–20 ms modulated feedback loop. Modes: `crackle` (sparse clicks),
`shred` (torn static with body), `wall` (dense feedback roar). Controls: mode, density, grain, chaos, tone, crush,
feedback, drive, dry/wet, out gain. It generates its own noise on silent input
and uses a deterministic RNG seed on reset. Test: `test/test_shred.py`.

## Data Scar (digital fault engine)

`dist/scar.wasm` is a free-running Alva Noto / Pan Sonic style fault engine:
stochastic clinical micro-events (0.3–3000/s: sine data dots, sub pressure,
resonant scars, electrical bursts, accelerating buffer stutters, hard dropouts,
staircase bit faults) plus a continuous fault bus (read-head jumps, decimation,
dropouts, short modulated feedback, high-pass tilt, fine data dust). `Length`
scales events from 1 ms to 1 s and `Wave` promotes a share of them to sustained
glitch waves with a plateau envelope and slow inharmonic drift, so the effect
can move from pure clicks to long sound chunks. Palettes: `data`, `voltage`,
`fault`, `all`. An internal LFO (0.05–200 Hz, sine / stepped / ramp / tri,
2–16 staircase steps, depth) modulates event pitch, resonant filters, high-pass
tilt and feedback delay. Deterministic RNG on reset, cold dynamic contrast with
true zero gaps, no melodic/chiptune bleeps. Test: `test/test_scar.py`.

## Acid 303 W, Akkord (voices) and Dub Echo (effect)

`dist/acid303.wasm` is a persistent monophonic acid voice: slide carried across
notes, stacking accent capacitor, 4x oversampled zero-delay ladder and
split-band drive (lows stay clean). Registered as `s('acid303w')` through the
persistent-voice wrapper `web/acid-voice.js` (one module per context + orbit,
taps into the superdough chain so gain/room/delay/SFX keep working), as a voice
kit (`web/voice-kits/acid303w.js`) and as the sound of the Techno Phrase
generator (`web/techno-phrase.js`). Test: `test/test_acid303.mjs`.

`dist/akkord.wasm` is a dub chord voice: one note plays a chord
(min / m7 / m9 / 7sus4 / maj7 / m11 / 5th), moving harmonics via a modulated
short delay and an envelope echo ladder on the filter. Registered as
`s('akkord')` in `web/strudex-voices.js`; template
`instruments/wasm/akkord/akkord-wasm-100.js`, pure Strudel version
`instruments/strudel/akkord/akkord-100.js`.

`dist/dubecho.wasm` is a tempo-synced stereo echo with HP/LP and saturation in
the feedback loop (straight / ping-pong, wobble). It is `dubecho` in the SFX
menu with tempo sync (`tempo` switch + `bpm`). Tests: `test/test_worklet.mjs`
blocks `akkord:` and `dubecho:`.

## Files

    dist/acid303.wasm  clouds.wasm  monsoon.wasm  glitch.wasm  shred.wasm  scar.wasm  superverb.wasm  shimmer.wasm  afterneath.wasm  warps.wasm  beads.wasm  braids.wasm  akkord.wasm  buchla259.wasm  morph.wasm  dubecho.wasm  the DSP
    dist/strudex-dsp-worklet.js                       AudioWorklet (registers strudex-acid303 / -clouds / -monsoon / -glitch / -shred / -scar / -superverb / -shimmer / -afterneath / -warps / -beads / -braids / -akkord / -dubecho / -buchla259 / -morph)
    dist/strudex-dsp.js                               main-thread loader: createModule(ctx, name)
    dist/manifest.json                                parameter schema (build the panel sliders from this)
    demo.html                                         Braids / Buchla 259 -> Clouds playground
    src/*.c, src/monsoon/*, js/*                      sources;  build.sh builds wasm (monsoon = C++), js/build-js.mjs builds the js
    test/                                             python + node test suites

Serve the folder over http (ES modules + fetch do not work from file://):

    python3 -m http.server 8000      # then open http://localhost:8000/demo.html

## Using a module

    import { createModule } from './dist/strudex-dsp.js';
    const ctx = new AudioContext();
    const braids = await createModule(ctx, 'braids');     // 'clouds' | 'monsoon' | 'glitch' | 'superverb' | 'shimmer' | 'afterneath' | 'warps' | 'beads' | 'braids' | 'buchla259' | 'morph'
    const clouds = await createModule(ctx, 'clouds');
    braids.connect(clouds.node);  clouds.connect(ctx.destination);

    braids.set('model', 8);                    // every parameter is a real AudioParam
    braids.set('timbre', 0.7, ctx.currentTime + 1);          // optional time -> setValueAtTime
    lfo.connect(braids.param('cv_timbre'));    // audio-rate modulation: any node into a CV param
    braids.noteOn(60, 1, ctx.currentTime + 0.1);   // (note, velocity, when)  - sample accurate
    braids.noteOff(ctx.currentTime + 0.6);
    clouds.trigger();                          // force a grain
    clouds.load({ mode: 3, freeze: 1 });       // apply a preset object

`clouds.node` takes any stereo/mono audio input. To put Clouds on the Strudel
output, connect whatever node carries Strudel's audio to `clouds.node` instead of
the destination (this needs a tap on Strudel's master bus in the panel).

`SCHEMA` / `dist/manifest.json` describe each module: `params[]` with `name, label,
group, min, max, default, step, unit, scale ('log' for time/frequency knobs),
type ('knob' | 'switch' | 'cv'), options (switches), hint`. The panel can generate
sliders, switches and groups from it; nothing is hard coded in the worklet.

## Parameters

### Clouds (effect)
mode (granular / pitch-stretch / looping delay / spectral), quality (16/8 bit,
stereo/mono, 1-8 s buffer), freeze, in_gain, position, size, pitch (+-24 st),
density, texture, stretch, pitch_quant, dry/wet, spread, feedback, reverb, out_gain.
Density: 0.5 = no grains, below = random firing, above = regular.
Per mode: granular (position = how far back, size = grain length, texture = window
shape then scatter), pitch/stretch (WSOLA: size = window, density = overlap,
texture = alignment search, stretch = analysis speed, freeze + stretch scans the frozen
buffer), looping delay (size = delay time, position = L/R offset, density = tape
wobble, texture = damping in the loop, pitch = pitch-shifted repeats), spectral
(pitch = phase-vocoder shift, size = temporal smear, position = spectral gate, density =
phase randomisation, texture = bin dropout, freeze = spectral freeze).

### Braids (mono synth)
model (21): csaw, morph, saw+square, sine/tri fold, buzz, sync, triple saw, saw swarm,
fm, feedback fm, vowel, wavetable, additive, pluck (Karplus-Strong), noise, kick, hat,
snare, dust, bells, toy. timbre, color, coarse, fine, fm depth (for cv_pitch),
vibrato + rate, glide, level, VCA (drone / envelope), ADSR, env>timbre, env>color,
env>pitch, bits, rate reduce, drive. CV: cv_timbre, cv_color, cv_pitch.

### Buchla 259 (mono synth)
coarse, fine, glide, drift, mod range (free Hz / ratio), mod ratio, mod freq, mod wave
(sine/triangle/square/saw), fm index, am (0..1, 1 = ring mod), mod out, external mod (audio
input replaces the mod oscillator), timbre, order (1-4 cascaded folds), symmetry, fold
shape (sine <-> triangle), LPG mode (off / vca / low pass / both), lpg decay, attack,
bright, level, pitch cv depth. CV: cv_timbre, cv_fm, cv_pitch.

### Warps (effect)
algo (crossfade / wavefold / ring mod / digital ring / xor / comparator / freq shifter),
mod source (oscillator / input mid / input side), osc wave (sine/triangle/saw/square),
pitch (-36..36 st around A3), timbre (fold / ring depth / comparator window / shifter
blend), osc blend, drive, dry/wet, out gain.

### Beads (effect)
position, size (grain length), pitch, density, window, spread, feedback, freeze, tap mode
(even / scatter / reverse), dry/wet, out gain, in gain.

### Shred (effect)
mode (crackle / shred / wall), density, grain, chaos, tone, crush, feedback, drive,
dry/wet, out gain.

### Scar (effect)
palette (data / voltage / fault / all), rate, length (1 ms..1 s), wave (share of
sustained waves), scatter, register, amp, tear, decim, dropouts, feedback,
drive, tone, space, dust, lfo_rate, lfo_shape (sine / stepped / ramp / tri),
lfo_depth, lfo_steps, dry/wet, out gain.

## What was verified (and what was not)

Run: `cd test && sh run_all.sh` (clouds, monsoon, braids, buchla, morph, superverb, shimmer, afterneath, warps, beads, shred, scar, worklet glue)
(needs `pip install wasmtime numpy`). The suites render audio through the real `.wasm`
and measure it: pitch accuracy by spectrum / autocorrelation (grains, WSOLA, spectral
shift, all 14 pitched Braids models), FM sidebands against Bessel functions, ring-mod
sum/difference tones, fold harmonics (odd only / even with symmetry), alias energy,
echo timing, freeze behaviour, envelope timing, glide, bounded output at extreme
settings, and the worklet glue (sample-accurate note events, a-rate CV, mono/stereo input) in
Node with a mocked AudioWorkletGlobalScope.

Not done: nothing was run in a real browser or listened to. CPU figures are from
wasmtime (Clouds worst case ~28x realtime, Braids >=37x, Buchla ~25x, one instance each).
Known limits: Braids oscillators are PolyBLEP, about -28 dB alias energy at C7 (naive
saw is -13 dB); the FM / fold models are not oversampled in Braids; Clouds spectral mode adds
about 21 ms of latency; AudioParams are control rate except the CV inputs.
