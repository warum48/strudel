---
title: STRUDEX · Jazz Bass
---

::: lead
Walking acoustic bass as its own instrument, separate from **Jazz Pad** and
**Jazz Solo** — its own TONE row, mixer row and SFX button. Follows the Pad's
harmony through the **Jazz** control bus.
:::

## How it works

Beat 1 is the chord root, beat 4 an approach note to the next root (mostly
chromatic, sometimes diatonic or double-chromatic); beats 2 and 3 are the
nearest chord tone and scale passing tone. Some bars split beat 4 into an
eighth-note enclosure; the contour alternates up and down every two bars.
Sound: `gm_acoustic_bass` with a touch of room.

## Controls (TONE → Jazz Bass)

**Bass Brain** — `form`, `spice`, `follow`, `root`, `swing`, `half`, `link`
(select: Free / Follow Pad), `seed`.

**MIXER** — `vol` row for the bass only.

With `link: Follow Pad` (default) the bass reads the Pad's key/form/spice/
swing/half at every bar, so changing harmony or half-time on the Pad moves the
bass too. `link: Free` makes it standalone. Add SFX to the Bass Brain row; it
routes only this lane.

## In a track (panel helper)

```js
$: jazzBass({
  label: 'jazzbass.bass',
  vol: slider(0.8, 0, 1.5, 0.01),
  form: slider(1, 0, 5, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  half: slider(0, 0, 1, 1),
  link: slider(1, 0, 1, 1),
  seed: slider(34, 0, 64, 1),
})
```

## Harmony Bus

With `link: Follow Pad` the bass reads **Jazz.state** (chord, key, feel). If
Jazz Pad is following Aether Pads, the bass automatically walks the
Aether-derived chord; in a pure jazz track it follows Jazz Pad's own form.
See the **Harmony Bus** guide.
