# IDM Drummer visualization

Status: done (2026-12-19).

## Goal
Give the IDM Drummer complex instrument a live TONE display without changing
its sound.

## Steps
- [x] Refactor `web/idm-drummer.js`: moved `mk` / `pe` / the 26-voice tables to
  module level and extracted a pure `planBar(P, bar, v, salt, stepS)` returning
  per-step hit descriptors (family, layer, voice id, velocity, ratchet, slot,
  events). `slotPattern` is now a thin wrapper over the plan.
- [x] Sound parity checked exactly: the same 3 parameter variants x 4 bars
  produce byte-identical haps before and after (114 / 275 / 42 events).
- [x] `web/idm-drummer-viz.js`: family rows over 32 steps (layer colour,
  velocity height, ratchet subdivisions, micro slots), four layer rows, current
  voice-id pills, playhead, header/footer.
- [x] Panel wiring (import, viz instance list, `idm` auto-open group, CSS).
- [x] `tools/idm-drummer.test.mjs` (8 tests) in `test:helpers` (59 total).
- [x] Help page "The visualization" section + `build:help`.
- [x] Headless panel probe: 100 TONE knobs, MIXER row, `.idm-viz` canvas,
  labelled haps, ADD menu + duplicate guard, knob drag, no console errors.

## Notes
- Viz only: no DSP, voice, gain or timing change (proved by the parity dump).
- The plan is the same code the helper consumes, so the picture cannot drift
  from the sound.
