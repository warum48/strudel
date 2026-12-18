# Rings complex instrument (resonator port)

Status: done (2026-12-18).

## Goal
Add a Rings-inspired resonator pluck machine as a panel complex instrument with
a live TONE visualizer, using stock Strudel synth voices (no samples, no WASM).

## Steps
- [x] `web/rings.js` — `RINGS_PARAMS`, `MODELS`, pure `planBar()` (seeded scale
  walk with beat chord snapping, density gates, accent hashes, per-partial
  ratios/amps/decays from model + structure/brightness/damping/position,
  filtered noise exciter), `makeRings()`.
- [x] `web/rings-viz.js` — pluck strip, partial spectrum over the bar with
  octave grid, decaying standing wave of the last pluck, playhead,
  header/footer; shared rAF loop.
- [x] Panel: import, eval scope, `HELPER_INSTRUMENTS` (`rings.brain`,
  `rings.exciter`, `rings.pluck` vol row), ADD COMPLEX INSTRUMENT block,
  auto-open group, CSS.
- [x] `tools/panel-helpers.mjs` registration for the Node checkers.
- [x] `tools/rings.test.mjs` (8 tests) in `test:helpers` (39 total).
- [x] Help page `docs/help/pages/instruments/rings.md` + `PUBLIC_NAV` +
  `build:help`.
- [x] Gates: node --check, verify/arc/gains/cpu on a check track, render peak
  -7.6 dBFS at defaults and -2.2 dBFS at max settings, headless CDP panel probe
  (14 knobs, MIXER, viz, haps, ADD menu + duplicate guard, knob drag, no
  console errors).

## Notes
- Inspired-by port, not the Rings DSP: partial banks with stock sine voices and
  a noise click; models are labeled by character (Modal / Sympathetic /
  String / FM).
- `struct`, `bright`, `damp` and `pos` are the musical macros of the resonator;
  `cut` / `res` shape only the exciter click.
