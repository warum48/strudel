---
title: STRUDEX · Morph Table
---

::: lead
A morphing wavetable oscillator built from harmonic spectra: three banks,
each an 8x8 chessboard of waves, with X/Y morphing between them. No samples,
no worklets - the voice is an additive `s('user').partials(...)` waveform. A
seeded arpeggio walks a scale under it so you can hear the morph as music.
:::

## How it works

Every bank is a grid of 64 waves (8 by 8). Each wave is a list of 16 harmonic
amplitudes, generated from a harmonic family - nothing is copied from
hardware.

- **x** and **y** address the grid. The spectrum is interpolated bilinearly
  between the four nearest waves, so moving one slider glides through the
  bank instead of jumping.
- **bank** switches the family: `A · Clean` (tilted saw-like spectra, odd to
  all harmonics), `B · Formant` (a peak that slides up and widens) and
  `C · Metal` (sparse bell partials with a moving comb).
- **tilt** tilts the result brighter or darker after the morph.
- **drift** offsets x/y per note, so a still chord still shimmers.

The voice is one event per onset. A held note keeps its spectrum - the morph
is heard across overlapping notes, which is why the release is long. The
arpeggio walks a scale over a four-bar root cycle (scale degrees 0, 5, 3, 4),
with a seeded octave jump now and then.

## Controls

- **Morph XY**: x, y, bank, tilt, drift.
- **Sequence**: rate (steps between onsets), hold (note length), root, scale
  (minor pentatonic / minor / dorian / phrygian), oct, seed.
- **Voice**: attack, release, cutoff, room.

## In a track (panel helper)

Use **ADD COMPLEX INSTRUMENT -> Morph Table**, or:

```js
setcpm(96 / 4)
$: morphTable({
  label: 'morph.table',
  vol: slider(0.75, 0, 1.5, 0.01),
  x: slider(0.25, 0, 1, 0.005),
  y: slider(0.5, 0, 1, 0.005),
  bank: slider(0, 0, 2, 1),
})
```

Scene and automation paths are `morph.<group>.<key>`, for example
`morph.morph.x` or `morph.voice.cut`.

## Things to try

- Automate `x` from 0 to 1 over 32 bars with a long release: the chord slowly changes colour.
- Bank B with `y` sweeping: a vowel-like pad.
- Bank C, low cutoff and high drift: glassy, slightly unstable bells.
- `rate` 8 and `hold` 1: a staccato pointillist texture where each note is a different spectrum.

## Harmony Bus

The **harmony role** select in **Sequence** defaults to **Auto**: root/scale
follow the active Harmony leader (or leading Jazz Pad), otherwise the
`root`/`scale` sliders are used. **Lead** publishes key/scale on `Harmony`;
**Free** ignores the bus. See the **Harmony Bus** guide.
