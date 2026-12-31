---
title: STRUDEX - Techno Phrase
---

::: lead
A techno and breakbeat line generator built from hand written call-and-answer
riffs, played by **Acid 303 W**, a persistent WASM voice with real slide.
:::

## Structure

Each 8-bar sentence is `A B A C | A B A' T`: theme, answer, theme, contrast,
theme, answer, octave variation, turnaround. The theme holds for 16 bars.

## Engine and loop length

- `engine` 0 hand written riffs, 1 math.
- `bars` loop length, 1 to 16. 0 = auto: riffs play the 8 bar sentence, math
  picks 2, 4 or 8 by seed. The filter keeps moving over its own longer cycle.
- `sync` (math only) moves weight from strong to weak steps.

Math engine: a short seed motif on weighted metric positions, developed by
transposition, inversion and rotation; bar order follows the Thue-Morse
sequence; the best of 48 candidates is picked by a score. Same seed, same line.

## Phrase Brain

- `style` 0 acid, 1 rave, 2 breaks, 3 hypno, 4 dark.
- `seed` picks the material. `follow` takes the root from the track, else `root`.
- `dens` thins or adds ghost notes (0.5 = as written).
- `variation` octave changes and turnaround fills.
- `harm` chance of bass movement instead of a pedal note.
- `slides` glide chance, `push` accents, `gate` note length.
- `move` depth of the filter gesture; `fshape` 0 auto, 1 slow open, 2 swell,
  3 talking steps, 4 closed then snap,
  5 fractal (auto choice of the math engine).

## Acid 303 W

- `cut`, `res`, `env`, `decay`, `accent`, `slide` (glide time).
- `drive` saturates only above the low band, with highs eased into the shaper
  and restored after it. `tone` softens the top of the driven signal.
- `body` keeps bass under resonance, `sub`, `beef`, `width`, `drift`.

The voice is also selectable as **Acid 303 W** in Techno Riff, and as
`s('acid303w')` in a track. It needs the panel; stock strudel.cc and
`npm run render` cannot play it.
