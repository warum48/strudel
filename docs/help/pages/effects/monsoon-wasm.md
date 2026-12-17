---
title: STRUDEX · Parasites Monsoon · WASM (SFX)
---

::: lead
`monsoon.wasm` is the full original Parasites Clouds DSP (MIT): granular,
stretch, looping delay, spectral, Oliverb and Resonestor, recording the live
stereo input. It is the "Parasites Monsoon" choice in the SFX menu and the
most faithful Clouds/Monsoon processor in STRUDEX.
:::

## How it works

Like Clouds, Monsoon records its input continuously and re-reads it, but it
runs the original 32 kHz Clouds core with a resampling wrapper at the host
sample rate. That brings the complete Parasites mode set: the classic modes
plus **Oliverb** (shimmering spectral reverb reservoir) and **Resonestor**
(modal resonator bank). `Freeze` stops recording; `Reverse` flips grains.

## Modes

| Mode | Character |
|---|---|
| **granular** | Classic Clouds grain cloud: Position/Size/Density/Texture. |
| **stretch** | Pitch-shifting/time-stretching via WSOLA. |
| **looping delay** | Modulated delay loop with feedback. |
| **spectral** | STFT freeze/smear: glassy, spectral holds. |
| **oliverb** | Shimmering spectral reverb; large, lush, pitched tail. |
| **resonestor** | Modal string/resonator bank: chord-like ringing from the input. |

**Density** has the same Clouds V-shape: at `0.5` no grains are spawned; left
of centre is random/irregular, right is clocked/regular. **Quality** chooses
buffer length and resolution (16-bit stereo 1 s → 8-bit mono 8 s).

## Controls

- **Main**: Mode, Quality, Freeze, Reverse (grains), In gain, Out gain.
- **Grains**: Position, Size, Pitch (semitones), Density, Texture.
- **Blend**: Dry/wet, Spread, Feedback, Reverb.

## Presets and recipes

- **Oliverb pad**: Mode Oliverb, Size 0.7–0.85, Position slowly swept, Dry/wet
  0.6–0.8, Reverb 0.3. Feed it long sustained sounds or chords; sweep Position
  for shifting shimmer.
- **Resonestor harp**: Mode Resonestor, short grains, Pitch 12 or 7, Dry/wet
  0.8 — plucks become ringing modal chords.
- **Frozen spectral freeze**: Mode Spectral, Freeze on, Quality 8-bit mono 8 s,
  Position near the middle of the buffer.
- **Classic granular cloud**: Mode Granular, Density ~0.7 (regular side for
  rhythmic shimmer, ~0.3 random for sparse drops), Texture 0.3–0.6, Size 0.4.
- **Reverse pad**: Reverse = reverse, low Density, Size large, Dry/wet 0.6; pairs
  well with long reverb tails.

Monsoon is ideal on the master SFX insert for a whole-mix wash, or on a single
instrument to turn a dry synth into an ambient layer. Feedback above ~0.6 can
build up; automate it or keep the blend balanced.
