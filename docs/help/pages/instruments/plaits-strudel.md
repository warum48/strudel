---
title: STRUDEX · Plaits · Strudel
---

::: lead
A Plaits-inspired macro voice: choose one of 24 models, then shape it with
Harmonics, Timbre and Morph. Every branch answers all three macros, so the same
physical gesture works across very different synthesis methods.
:::

## How it works

One Kabel program contains a branch for each model. The note frequency comes
from the sequencer; Harmonics, Timbre and Morph are the three macro controls
(modelled loosely on Mutable Instruments' colour/timbre/morph layout). The
filter (`Cut`/`Res`) and space (`Room`/`Delay`) sit after the voice. The
**Speech** model is special: it mutes the worklet and uses Strudel's native
five-band vowel filter, with Morph selecting the vowel from a 15-entry table.

## Models

`va` · `additive` · `noise` · `fm` · `chord` · `swarm` · `chiptune` · `vcf` ·
`string` · `wave` · `kick` · `snare` · `hat` · `wavetable` · `grain` ·
`speech` · `particle` · `modal` · `terrain` · `phase` · `sixA` · `sixB` ·
`sixC` · `stringmachine`

The first ten are pitched instruments; `kick`, `snare` and `hat` are percussion
(they shape a short note regardless of sustain); `speech` uses the formant
path; `grain`, `particle`, `modal`, `terrain` and the `six`/string-machine
branches explore noise, physical models, wavefields and FM stacks.

## Controls

- **Model** — 24 branches in the instrument card.
- **Root** — transpose ±24 semitones.
- **Harmonics / Timbre / Morph** — the three macros; their exact mapping changes
  per model (brightness vs. balance vs. ratio / wave shape / pitch).
- **Decay** — amp envelope decay (with a short fixed attack/release).
- **Fold** — post-oscillator wavefold amount.
- **LFO rate / depth** — slow modulation of the fold amount inside a held note;
  depth 0 leaves the sound static. Great for evolving pads and drones.
- **Cut / Res** — resonant low-pass after the voice.
- **Vol / Room / Delay** — level and space.

## Scenes and things to try

No fixed scenes: the model switch is the sound. Useful starting points:

- **Pad**: `swarm` or `chord`, slow LFO depth 0.2–0.4, low Cut, long notes.
- **Pluck**: `vcf` or `string`, short Decay, low Harmonics, moderate Timbre.
- **Percussion**: `kick` / `snare` / `hat` with short notes; raise Fold for bite.
- **Speech**: model `speech`, sweep Morph across a–e–i–o–u while Harmonics opens
  the saw and Timbre thins it.
- **Noise/ambience**: `grain` or `particle`, low Cut, high Room, small Morph
  changes between notes.

For a classic subtractive feel stay on `va`/`vcf` and use Fold + Cut; for the
signature Plaits "macro sweep" hold one note and modulate Harmonics, Timbre and
Morph over several bars. See the Plaits notes in `docs/PLAITS.md` for the full
modulation matrix.
