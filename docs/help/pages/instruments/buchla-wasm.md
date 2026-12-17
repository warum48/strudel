---
title: STRUDEX · Buchla 259 · WASM
---

::: lead
The WASM Buchla 259 is the real-DSP complex oscillator: principal + modulation
oscillator, true linear FM and ring modulation, a four-stage cascaded
wavefolder and a vactrol low-pass gate. Each note gets its own instance, so
overlapping tails bloom and decay independently. Requires the STRUDEX panel
(`s('buchla259')`).
:::

## How it works

- **Principal** — sine core tuned by Coarse/Fine, with optional Glide and analog
  Drift (small slow pitch instability).
- **Modulation oscillator** — `ratio` mode tracks the principal (audio-rate
  FM/ring), `free (Hz)` mode spans LFO to audio rate. Mod wave is sine,
  triangle, square or saw.
- **FM index / AM** — linear FM depth and amplitude/ring depth. At AM 1 the
  modulation becomes ring-like; FM + AM together gives the classic metallic
  Buchla vocabulary.
- **Mod out** — adds the modulator itself to the output; **External mod** swaps
  the internal modulator for the audio input.
- **Timbre section** — Timbre folds the waveform; Order adds cascaded folds;
  Symmetry biases the signal before folding (even harmonics); Fold shape morphs
  from sine fold to triangle fold.
- **Low pass gate** — `off (drone)`, `vca`, `low pass`, or `vca + low pass`.
  Attack, Decay and Bright control the vactrol response; the LPG is what turns
  the same tone into a pluck or a woody knock.

## Controls

- **Pitch** — Coarse, Fine, Glide, Drift, Pitch CV depth.
- **Modulation** — Mod range, Mod ratio, Mod freq, Mod wave, FM index, AM, Mod
  out, External mod.
- **Timbre** — Timbre, Order, Symmetry, Fold shape.
- **Low pass gate** — LPG mode, LPG decay, LPG attack, LPG bright.
- **Output** — Level, Release tail, Cut/Res-free channel strip (Rev, Delay,
  Delay time, Delay feedback).

## Scenes and things to try

- **fmbell** — ratio 3.5, high FM index, zero sustain, long LPG decay: inharmonic
  bell tones.
- **foldlead** — ratio 1, moderate FM, Timbre/Order up: a soulful folded lead;
  raise Order for buzz.
- **wobble** — free Hz mode around 5 Hz, AM 0.4: LFO-rate FM/AM movement.
- **metal** — ratio 1.41, square modulator, high FM: metallic ring.
- **lpgpluck** — short LPG decay and attack, low Timbre: woody plucks.
- **drone** — LPG off, slow LPG attack/decay, Octave/Symmetry: a slowly
  evolving drone that ignores note gates.

`Mod range = free` is where LFO and audio-rate modulation meet: low freq for
vibrato/tremolo, high freq for sidebands. For classic Buchla fold sounds keep
AM low and push Timbre + Order; for FM tones start with ratio 1–3 and raise FM
index gradually — the waveform is already folded, so high FM plus high Order
gets bright fast.
