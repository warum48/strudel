---
title: STRUDEX · Plaits · WASM
---

::: lead
The faithful Plaits: all 24 engines from the real Plaits DSP, driven by the
panel's `s('plaits')` source. Unlike the Kabel engine this runs only in the
STRUDEX panel, where the WASM module and worklet are registered.
:::

## How it works

The voice follows the hardware layout: one engine, two macros plus Harmonics,
an internal decay/LPG envelope, and an auxiliary output. The engine list is the
official 24:

`virtual analog VCF` · `phase distortion` · `six-op FM 1` · `six-op FM 2` ·
`six-op FM 3` · `wave terrain` · `string machine` · `chiptune` · `virtual
analog` · `waveshaping` · `FM` · `grain` · `additive` · `wavetable` · `chord` ·
`speech` · `swarm` · `noise` · `particle` · `string` · `modal` · `bass drum` ·
`snare drum` · `hi-hat`

Pitched engines respond to Harmonics, Timbre and Morph exactly as on the
module: Harmonics is usually the brightness/partials axis, Timbre a timbre/
index/balance axis and Morph the ratio/wave/position axis. The drum engines
(bass drum, snare drum, hi-hat) ignore pitch and play their short shapes. Each
note gets its own module instance, so releases overlap naturally.

## Controls

| Control | Role |
|---|---|
| Engine | 24 models in the instrument card |
| Root | Transpose ±24 semitones |
| Harmonics / Timbre / Morph | The three macros (mapping depends on the engine) |
| Decay | Internal envelope decay / LPG decay |
| LPG | Low-pass-gate response (level + brightness follow the envelope) |
| Aux | Auxiliary output: noise, second voice or bypass depending on the engine |
| Cut / Res | Resonant low-pass after the voice |
| Vol / Room / Delay | Level and space |

## Things to try

- **Acid/bass**: engine `virtual analog VCF` or `waveshaping`, short Decay,
  low LPG, Res up; sweep Timbre for bite.
- **Bell/modal**: engine `modal` or `FM`, short Morph changes, long Room.
- **Pad**: engine `wavetable` or `swarm`, long Decay, LPG high, slow Harmonics
  sweeps across bars.
- **Speech**: engine `speech`; Morph scans speech-like formants, Harmonics and
  Timbre shape the consonant/vowel balance.
- **Drums**: the last three engines; use short notes and add Room for space.

Because the macros are engine-dependent, dial in by ear: start with Decay/LPG
so the note length is right, then move Harmonics, Timbre and Morph one at a
time. Keep Res moderate — high resonance plus high Harmonics can get sharp.
