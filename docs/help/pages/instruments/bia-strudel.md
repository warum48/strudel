---
title: STRUDEX · BIA · Strudel
---

::: lead
A compact Basimilus Iteritas Alter-inspired voice: six additive partials, a
folding stage and noise, with three synthesis modes — Skin, Liquid and Metal —
and three pitch ranges. It is built as a self-contained Kabel voice.
:::

## How it works

Six partials are arranged above the note frequency. **Morph** shifts the
partial spacing and balance (at one end a harmonic series, at the other a
detuned/bell-like spread). A **Fold** stage adds harmonics via wavefolding, and
a noise path adds breath/percussive grit. An exponential pitch envelope (`penv`)
gives the voice its percussive attack.

The three modes interpret this core differently:

| Mode | Behaviour | Best for |
|---|---|---|
| **skin** | Additive partials + saw layer; fold follows the envelope | Percussive basses, metallic blips, plucks |
| **liquid** | Two additive layers, second modulated by an ADSR on pitch | Viscous synth tones, liquid growls |
| **metal** | Three inharmonic sine groups with cross-frequency modulation | Clangy metal, industrial percussion |

The **Range** switch transposes the whole voice by two octaves per step around
the root slider: `bass`, `alto`, `treble`.

## Controls

- **Mode** — skin / liquid / metal; **Range** — bass / alto / treble.
- **Root** — base MIDI-like pitch (the sequencer adds its own pattern).
- **Attack / Decay** — amp envelope; short decay makes it percussive, longer
  decay lets the fold and partial motion speak.
- **Morph** — partial ratio and balance; the primary tone shaper.
- **Fold** — wavefolder amount (0 is clean, 0.6+ is aggressive).
- **Harm** — partial amplitude balance / harmonic emphasis.
- **Spread** — detune / spread of the partials.
- **Noise** — noise layer level; tiny amounts add air to mallets, high amounts
  turn it into an industrial hit.
- **Penv** — pitch-envelope depth; the snap at the note start.
- **Cut / Res** — resonant low-pass; keep Cut low for a dark, rubbery hit.
- **Vol / Room / Delay** — level and space.

## Things to try

- **Rubber techno bass**: `skin`, range bass, Decay ~0.25 s, Morph 0.4, Fold
  0.45, Noise 0.05, Cut around 2 kHz.
- **Metallic rim/perc**: `metal`, short Decay, Morph 0.75, Harm 0.7, Noise 0.2,
  Room 0.25.
- **Liquid growl**: `liquid`, Morph 0.65, Penv 0.7, Fold 0.3, longer Decay,
  open Cut; modulate Fold over bars for movement.
- **Clean mallet**: `skin`, Fold 0, Noise 0, short Decay, low Spread, high Cut.
  Raise Fold gently to add bite rather than distortion.
