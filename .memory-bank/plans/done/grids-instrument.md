# Grids complex instrument (Mutable Instruments port)

Status: done (2026-12-18).

## Goal
Add Grids as a panel complex instrument: a Mutable Instruments Grids drum
pattern generator driving stock Strudel drum samples, with a live TONE
visualizer modeled on Techno Riff.

## Steps
- [x] `web/grids-data.js` — 25 pattern nodes (3 parts x 32 steps) and the 5 x 5
  node table ported from `grids/resources.cc` (GPL-3.0, `web/grids-NOTICE.txt`).
- [x] `web/grids.js` — `GRIDS_PARAMS`, `readDrumMap` (U8Mix bilinear
  interpolation), `perturbation` (chaos per 32-step loop), `planStep` /
  `planLoop`, `makeGrids` playing `bd` / `sd` / `hh`.
- [x] `web/grids-viz.js` — 32-step x 3-part grid, 5 x 5 map crosshair,
  level/threshold meters, header/footer; shares one rAF loop.
- [x] Panel: import, eval scope, `HELPER_INSTRUMENTS` (`grids.brain`,
  `grids.drums` vol row), ADD COMPLEX INSTRUMENT block, auto-open group, CSS.
- [x] `tools/panel-helpers.mjs` registration for the Node checkers.
- [x] `tools/grids.test.mjs` (10 tests) in `test:helpers`.
- [x] Help page `docs/help/pages/instruments/grids.md` + `PUBLIC_NAV` +
  `build:help`.
- [x] Gates: node --check, test:helpers 22/22, verify/arc/gains/cpu on a check
  track, render peak -2.8 dBFS (worst case -2.2), headless CDP panel probe
  (knobs, MIXER, viz, haps, ADD menu + duplicate guard, knob drag, no console
  errors).

## Notes
- The stock voice is `bd` / `sd` / `hh`; swapping in a custom drum engine later
  only means changing the event object in `slotPattern`.
- `npm run verify` over the whole library still reports pre-existing track
  errors unrelated to this change (the new check track verifies clean).
