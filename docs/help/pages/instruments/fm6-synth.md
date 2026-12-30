---
title: STRUDEX · FM6 Synth
---

::: lead
A full six-operator FM synth with the real FM6 WASM engine, swappable note
brains (Arp, Riff, Jazz Pad, Jazz Solo, Listen) and a preset library. Every
one of the 154 engine parameters is on a TONE slider, organised into
collapsible groups, so you can start from a stock preset and shape the patch
from scratch.
:::

## How it works

FM6 has three layers that can be changed independently:

1. **Brain** — generates notes. `brain` selects the note planner:
   - **Off** — the voice is silent; play notes from another `s('fm6wasm')` lane.
   - **Arp** (default) — a deterministic 16-step arpeggio in the chosen scale.
   - **Riff** — the Techno Riff planner (seeded, evolving every phrase).
   - **Jazz Pad** — comping chords from the Jazz core (`planKeys`).
   - **Jazz Solo** — a seeded jazz lead line (`planSolo`).
   - **Listen** — re-voices another lane's planned notes from the Brain bus.
2. **Voice** — the FM6 patch: 6 operators × 22 fields, algorithm, feedback,
   pitch envelope, LFO and pitch bend. The patch is the sum of the flat
   sliders, so every value is visible in the code.
3. **FX** — `cut`, `room`, `dly`, `dlytime`, `dlyfb` and the `vol` MIXER row.

## Controls

The TONE card is split into collapsible groups:

- **Global** — algorithm, feedback, oscillator sync, transpose, volume, bend
  range, voices.
- **Fine Tune → Global** — LFO (speed, delay, pitch/amp mod, sync, wave,
  sensitivity) and the pitch envelope (R1–R4, L1–L4).
- **Fine Tune → Operator 1..6** — per-operator output on/off, ratio/fixed
  mode, coarse, fine, detune, level, velocity, amp mod, rate scaling,
  keyboard level scaling and the 4-stage envelope (R1–R4, L1–L4).
- **Macros** — `Atk x`, `Dec x`, `Rel x` multiply the per-operator envelope
  times (0.25–4, default 1 = unchanged); `Sus x` multiplies the sustain level
  (0–2, default 1). `Car Atk/Dec`, `Mod Atk/Dec`, `Bright`, `Spread`,
  `LFO Rate x` and `LFO Depth x` are the remaining performance macros. All
  macros are neutral at `1` / `0`, so the preset sound is unchanged until you
  turn them.
- **Brain** — the brain select plus nested **Arp**, **Riff**, **Jazz** and
  **Listen** sections. Only the active brain's parameters are used.
- **FX** — filter cutoff (min 50), reverb/delay sends and `vol`.

## Presets

The preset select loads a stock or user patch into the sliders; switching a
stock preset also resets the macros to neutral. Stock presets are
**E.Piano**, **Solid Bass**, **Brass**, **Strings**, **Tubular Bell**,
**Marimba**, **Organ**, **Clav**, **Glass Pad** and **Metal Hit**.

Below the select is the preset card:

- **Save** stores the current patch (all 154 params + macros) in this browser's
  library under the name in the text box.
- **Delete** removes the selected user preset.
- **Export JSON** / **Copy JSON** write the whole library to a file or
  clipboard; **Import file** / **Import clipboard** merge a library back in.

A preset is only a starting point: applying it writes absolute values into the
track's sliders, and the code remains the source of truth.

## Brains and the Brain bus

Brains are shared pure planners. The Arp, Riff, Jazz Pad and Jazz Solo brains
publish their planned notes on the **Brain** bus (events `{ slot, midi, dur,
vel }`). Aether Pads publishes its pad notes on the same bus. Set a second FM6
lane to **Listen** and choose the owner (`Auto`, `Aether Pads`, `FM6`, `Arp`,
`Riff`, `Jazz Pad`, `Jazz Solo`) plus an octave shift to re-voice those exact
notes with a different FM6 patch. A Listen lane excludes itself from the bus so
it never feeds back.

Brains that carry harmony (Arp, Riff, Jazz Pad, Jazz Solo) publish key/scale
(and chord for the Jazz brains) on the **Harmony** bus. Set **Follow key** to
`Track key` to follow another leader instead of publishing your own.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** and choose **FM6 Synth** (optionally pick a
stock or user preset in the menu first). The block is a flat list of sliders:

```js
$: fm6Synth({
  label: 'fm6.main',
  vol: slider(0.75, 0, 1.5, 0.01),
  brain: slider(1, 0, 5, 1),
  alg: slider(0, 0, 31, 1),
  cut: slider(9000, 50, 16000, 50),
  // ...
})
```

A second FM6 lane can listen to the first or to Aether Pads:

```js
$: aetherPads({ label: 'aether.pads', vol: slider(0.6, 0, 1.5, 0.01) })

$: fm6Synth({
  label: 'fm6.main',
  vol: slider(0.75, 0, 1.5, 0.01),
  brain: slider(5, 0, 5, 1),        // Listen
  listen_owner: slider(1, 0, 6, 1), // Aether Pads
  cut: slider(9000, 50, 16000, 50),
})
```

## Levels and CPU

- Each sounding FM6 note is one pooled AudioWorklet node + one FM6 WASM
  instance (up to 24 live voices per lane). `tools/cpu.mjs` counts them as
  worklet hits: the default Arp probe is 9 notes/bar at 130 BPM (~5/s).
  Typical brain loads at 130 BPM: Arp 9, Riff 11, Jazz Pad 12 (chords), Jazz
  Solo 4 notes/bar.
- Overlapping notes (chords, Riff tails) are gain-normalised by the local
  voice load (`1 / sqrt(poly)`), so a 4-note Jazz Pad chord does not sum to
  +12 dB. Single notes keep their original gain.
- `Glass Pad` and `Strings` are slow-attack patches: with the default 16th-note
  Arp they stay quiet because each note releases before the attack completes.
  Use **Jazz Pad** or raise `arp_gate` for those presets; at default `vol 0.75`
  they sit around -3 dBFS peak with 0 clipped samples.
- Offline renders schedule the whole range in advance, so FM6 uses a wider
  voice pool (64) and never detaches nodes in an `OfflineAudioContext`.

## Things to try

- Pick **Glass Pad**, switch the brain to **Arp**, lower `arp_dens` and raise
  `arp_gate` for slow plucks; then turn `Rel x` to 2–3 for a longer tail.
- Try **Organ** with **Riff** in a minor mode and `cut` around 2500 for a
  filtered synth riff.
- Load **Solid Bass** on a Listen lane under Aether Pads and play the pad's
  exact voicings as an FM bass.
- Use `fine` and `coarse` on operators 4–6 with a high `fb` and an algorithm
  that routes them as modulators to find metallic or bell-like timbres.
