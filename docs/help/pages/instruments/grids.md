---
title: STRUDEX · Grids
---

::: lead
A drum-pattern generator ported from Mutable Instruments Grids: move the X / Y
position through a map of classic drum-machine patterns, add chaos, and set how
often the kick, snare and hat fire. The three parts play stock Strudel drum
samples, so it works in any track without extra samples.
:::

## How it works

**1. The map.** The heart of Grids is a two-dimensional map of drum patterns
taken from classic drum machines. Each point on the map holds a 32-step pattern
for three parts — **BD** (kick), **SD** (snare) and **HH** (hat) — with a level
from 0 to 255 for every step.

**2. X / Y.** The `x` and `y` knobs pick a point on that map. The pattern is
interpolated between the four surrounding map nodes, so moving the knobs slides
smoothly from one groove to another instead of jumping.

**3. Density.** For each part the level of a step is compared with a threshold
built from the density knob (`bd`, `sd`, `hh`): a higher density lowers the
threshold, so more steps fire. Steps above level 192 become **accents** and play
louder.

**4. Chaos.** Once per 32-step pattern (`chaos`) lifts the levels of each part by
a random amount, so the same map position keeps breathing instead of repeating
exactly. `chaos = 0` is fully static; `seed` picks which random lifts you get.

**5. The loop.** Like the hardware, one pattern is 32 steps: two bars of 16th
notes. It runs against the track's bar line, so the second bar is the mirrored
half of the loop.

## Voices

The first version uses the default Strudel drum kit:

- **BD** → `s('bd')` (kick)
- **SD** → `s('sd')` (snare)
- **HH** → `s('hh')` (hat)

Accents raise the level; the density of each part is the level of its hits.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Grids** to
insert a ready lane:

```js
$: grids({
  label: 'grids.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  x: slider(64, 0, 255, 1),
  y: slider(64, 0, 255, 1),
  chaos: slider(0.2, 0, 1, 0.005),
  bd: slider(0.7, 0, 1, 0.005),
  sd: slider(0.55, 0, 1, 0.005),
  hh: slider(0.65, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
})
```

Controls appear under **TONE → Grids** as **Grid Brain** (map, chaos and
densities). The `vol` row joins the MIXER with mute/solo and a level meter. The
helper follows the panel tempo and plays on top of the track's own lanes.

## The visualization

Opening the Grids group shows a live display:

- **Header** — X / Y position, chaos and seed.
- **Step grid** — 32 columns, one row per part (BD / SD / HH). The faint bar is
  the step level, a solid block is a hit, orange is an accent, and the bright
  outline is the step being played.
- **Map** — the 5 × 5 node map with the X / Y crosshair; brighter cells are
  denser areas of the map.
- **Meters** — for the current step: the level of each part, the density
  threshold (the tick), and the chaos lift (`+n`).
- **Footer** — loop number, step, which parts fired, hit counts per part and the
  accent count.

The picture is computed from the same planner the audio uses, so it matches
every knob move immediately.

## Things to try

- Sweep `x` and `y` slowly while the loop plays: Grids is made for finding
  transitions between grooves.
- Raise `chaos` to 0.5–1 for a pattern that shifts every two bars; set it to 0
  for a locked loop.
- Pull `sd` down to 0.2 and push `hh` up for a hat-heavy, half-empty groove;
  reverse it for a snare march.
- Change `seed` to reroll the chaos lifts without moving the map.
- Stack two `grids` lanes at different X / Y positions (with different labels)
  for a polyrhythmic drum bed.
