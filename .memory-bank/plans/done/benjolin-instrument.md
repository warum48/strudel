# Benjolin complex instrument (rungler port)

Status: done (2026-12-18).

## Goal
Add a Benjolin-inspired rungler machine as a panel complex instrument with a
live TONE visualizer modeled on Techno Riff / Grids, using stock Strudel synth
voices (no samples, no WASM).

## Steps
- [x] `web/benjolin.js` — `BENJOLIN_PARAMS`, pure `planBar()` (two square
  oscillators with 8 sub-samples per step, XOR shift register clocked by A,
  DAC feedback into both rates, 8-bar seeded phrases), `regBits`, and
  `makeBenjolin()` playing saw lead / square pulse / sine sub / white noise.
- [x] `web/benjolin-viz.js` — oscillator A/B rows, 8-bit register grid, DAC
  curve, voice event rows, playhead, header/footer; shared rAF loop.
- [x] Panel: import, eval scope, `HELPER_INSTRUMENTS` (`benjolin.brain`,
  `benjolin.voice`, `benjolin.machine` vol row), ADD COMPLEX INSTRUMENT block,
  auto-open group, CSS.
- [x] `tools/panel-helpers.mjs` registration for the Node checkers.
- [x] `tools/benjolin.test.mjs` (9 tests) in `test:helpers` (31 total).
- [x] Help page `docs/help/pages/instruments/benjolin.md` + `PUBLIC_NAV` +
  `build:help`.
- [x] Gates: node --check, verify/arc/gains/cpu on a check track, render peak
  -8.6 dBFS at defaults and -2.0 dBFS at max settings, headless CDP panel probe
  (knobs, MIXER, viz, haps, ADD menu + duplicate guard, knob drag, no console
  errors).

## Notes
- Pattern-rate port, not an analog emulation: the rungler runs on the 16th grid
  with 8 sub-samples per step and the voices are stock synths.
- Deviation from the hardware is documented in `web/benjolin.js`: state is
  rebuilt from `seed` + phrase number every 8 bars (deterministic, no hidden
  state) instead of free-running analog chaos.
