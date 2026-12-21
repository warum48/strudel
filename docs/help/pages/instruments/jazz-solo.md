---
title: STRUDEX · Jazz Solo
---

::: lead
A seeded rule-based solo as its own instrument — its own TONE row, mixer row
and SFX button. Separate from **Jazz Pad** and **Jazz Bass**; follows the
Pad's harmony and feel through the **Jazz** control bus.
:::

## How it works

Seeded cells (3-up/1-back, arpeggio, turn, climb, fall, arc) run on the chord's
scale and start on a guide tone (3rd, 7th or 9th); rests are part of the
phrase. `solo` is both the gate level and the chance to play in a bar.

## Solo voices (`solo_voice` select)

- **Rhodes** — `gm_epiano1`
- **Theremin** (default) — sine + triangle + detuned saw with vibrato
- **Moog** — two detuned saws with a low-pass envelope

`cut` filters the solo; `verb` is its room; `solo_oct` transposes by octaves.

## Controls (TONE → Jazz Solo)

**Solo Brain** — `mood`, `dens`, `form`, `spice`, `follow`, `root`, `swing`,
`solo`, `solo_oct`, `half`, `solo_voice`, `link` (select: Free / Follow Pad),
`seed`.

**Solo Tone** (own SFX button) — `cut` (min 50 Hz), `verb`.

**MIXER** — `vol` row for the solo only.

With `link: Follow Pad` (default) it follows the Pad's key/form/spice/mood/
dens/swing/half; `link: Free` makes it standalone. SFX added on Solo Brain or
Solo Tone routes only the solo lane.

## In a track (panel helper)

```js
$: jazzSolo({
  label: 'jazzsolo.solo',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.75, 0, 1, 0.005),
  form: slider(1, 0, 5, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  solo: slider(0.79, 0, 1, 0.005),
  solo_oct: slider(0, -2, 2, 1),
  half: slider(0, 0, 1, 1),
  solo_voice: slider(1, 0, 2, 1),
  cut: slider(3650, 50, 8000, 50),
  verb: slider(0.75, 0, 1, 0.01),
  link: slider(1, 0, 1, 1),
  seed: slider(34, 0, 64, 1),
})
```

## Harmony Bus

With `link: Follow Pad` the solo reads **Jazz.state** (chord scale, guide
tones, feel). If Jazz Pad follows Aether Pads, the solo follows the
Aether-derived chord; without a leader it uses its own form. See the
**Harmony Bus** guide.
