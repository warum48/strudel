---
title: STRUDEX · Gabber Machine
---

::: lead
A dark WASM gabber engine and a seeded 16-step sequencer in one instrument:
one persistent stereo engine (voices, buses, OTT-style master wall), with kick
kits, rumble, snare/hats, IDM glitch cuts, a riff synth and a dark drone. Same
knobs replay the same track.
:::

## How it works

`gabbermachine({...})` plans 16 steps per bar from a seeded hash and posts each
event to a single `gabm-engine` AudioWorkletProcessor (one per AudioContext, not
one per note). The kick samples load from Dirt Samples in the background; a
synthesised kick covers the gap until they arrive. Everything is inside the
panel tempo — 180 BPM in the demo (`setcpm(180 / 4)`).

## Scenes and form

`scene` selects a section: 0 Manual, 1 Intro, 2 Grind, 3 Gabber, 4 Glitch,
5 Void, 6 Build, 7 Peak, 8 Outro, 9 Auto (default). In Auto the 11-section
`AUTO_FORM` runs across the whole track (each section 8–32 bars), so the same
track has an intro, grind, peak and outro without automation. Pick 1–8 to loop
one section while you dial in the sound.

`seed` (0–64) picks the variation; `key` (0–11, 0 = A) sets the root; `kit`
(0–6) picks the kick kit (Amon Hard, Rotterdam, Zaag, Terror, Doom, ...).

## Knobs

- **Volume** — master level. At 0 the whole machine is silent.
- **Kick group**: `Kick`, `Kick tune`, `Kick kit`, `Kick drive`, `Kick tail`,
  `Rumble` (ducked sub cloud under the kick).
- **Percussion**: `Perc` (snare and hats), `IDM` (micro percussion, broken
  kicks, buffer cuts).
- **Synth group**: `Riff` voice (Reese / Metal / Pluck / Reese + Metal),
  `Synth` level, `Drone` (dark bed), `Bass dist` (Reese and rumble distortion).
- **Master / space**: `Bus drive`, `Dark` (closes filters), `Space` (room),
  `Duck` (kick pushes everything else down), `Wall` (glue compression, higher =
  denser), `Width` (stereo width, 0 = mono).

Structural knobs (`scene`, `seed`, `key`, `kit`, `riff`) are read on the next
bar. The visualization shows the Auto form strip and the current bar's 16-step
event grid coloured by voice.

## CPU / voices

One WASM instance per AudioContext, so adding this machine does not multiply
worklets per note. It is heavier than a native oscillator but stays flat across
dense sections.

## Adding it

Insert via **ADD COMPLEX INSTRUMENT → machine → + Gabber Machine**, or load the
standalone `gabber-machine-v03.js` through **☰ → Instruments** (it exports
`INSTRUMENT` and works as an external instrument too).
