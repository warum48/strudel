# Marbles complex instrument (random sampler port)

Status: done (2026-12-18).

## Goal
Add a Marbles-inspired random sampler as a panel complex instrument with a
live TONE visualizer, using stock Strudel voices (no samples required beyond
the stock hat).

## Steps
- [x] `web/marbles.js` — `MARBLES_PARAMS`, pure `planBar()` (T gate clock
  division + bias, X biased/quantized CV, Y coupled CV, deterministic deja vu
  history rebuilt from `seed` + phrase, 8-bar phrases), `makeMarbles()` playing
  hh / saw lead / sine bass.
- [x] `web/marbles-viz.js` — T gate strip, X/Y curves with deja vu rings,
  quantized degree row, repeat-distance row, playhead, header/footer; shared
  rAF loop.
- [x] Panel: import, eval scope, `HELPER_INSTRUMENTS` (`marbles.brain`,
  `marbles.t`, `marbles.x`, `marbles.machine` vol row), ADD COMPLEX INSTRUMENT
  block, auto-open group, CSS.
- [x] `tools/panel-helpers.mjs` registration for the Node checkers.
- [x] `tools/marbles.test.mjs` (10 tests) in `test:helpers`.
- [x] Help page `docs/help/pages/instruments/marbles.md` + `PUBLIC_NAV` +
  `build:help`.
- [x] Gates: node --check, verify/arc/gains/cpu on a check track, render peak
  -13.8 dBFS at defaults and -4.5 dBFS at max settings, headless CDP panel
  probe (13 knobs, MIXER, viz, haps, ADD menu + duplicate guard, knob drag, no
  console errors).

## Notes
- Inspired-by port, not the Marbles firmware: three streams on the 16th grid
  with a history-based deja vu; distribution shapes are simplified (power skew
  + quantization).
- Y is a blend of X and a fresh random (`yRel`), matching the module's
  "relationship" knob in spirit.
