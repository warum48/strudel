# CV bus routing (Marbles CV -> Rings / TONE knobs)

Status: done (2026-12-18).

## Goal
Let helpers "dispatch into the air" and let other helpers or TONE knobs
subscribe, instead of passing pattern variables around.

## Steps
- [x] `web/cv-bus.js` - named bus registry (`publishBus`, `getBus`,
  `listBuses`, `readBus`, `clearBuses`); cleared in the panel `beforeEval`.
- [x] `marblesCv` in `web/marbles.js` - silent CV/gate source
  (`MARBLES_CV_PARAMS`) that publishes `<bus>.x`, `<bus>.y`, `<bus>.t`. The full
  `marbles` helper accepts the same `bus` option and publishes while keeping
  its voices.
- [x] `rings` accepts `cv` (explicit pattern) or `cvBus` (named bus) plus
  optional `cvPitch` / `cvMod` / `cvGate` / `cvMode` router amounts; CV pitch
  blends with the internal walk, Y modulates structure/brightness, CV gates add
  plucks, and `cvMode = 1` replaces the internal gates with the CV gates.
- [x] Panel registration: `marblesCv` in eval scope and
  `HELPER_INSTRUMENTS` (group `marbles`, inst `cv`).
- [x] UI-first wiring: both Marbles helpers publish the bus named `Marbles`
  by default (`bus: 'B'` renames, `bus: ''` disables); Rings has `cvIn` and
  `cvPitch` / `cvMod` / `cvGate` / `cvMode` as real sliders in the
  `rings.router` TONE group, so the whole patch can be made from the panel.
- [x] MOD popover: new **Bus** tab; a TONE knob can subscribe to any published
  bus (`modValue` reads the bus at scheduler time). Bake is hidden/disabled for
  bus modulation.
- [x] `tools/panel-helpers.mjs` registration.
- [x] Docs: Rings / Marbles help sections, `COMPLEX-INSTRUMENTS.en.md` CV bus
  section.
- [x] Gates: check track with `const CV = marblesCv({ bus: 'A', ... })` +
  `rings({ cvBus: 'A', ... })` - verify, arc 0, gains, cpu, render peak
  -6.3 dBFS; headless probe - 17 Rings knobs + 8 Marbles CV knobs, Rings MIXER
  row, viz, labelled haps, MOD Bus tab lists A.t/A.x/A.y, knob follows the live
  bus, no console errors.

## Notes
- Pattern-level bus is per-step and deterministic; the TONE-knob bus is driven
  by rAF at panel rate (good for slow CV, not sample-accurate).
- The bus registry is rebuilt on every evaluation, so it never leaks between
  tracks.
