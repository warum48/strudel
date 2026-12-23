# Superverb: Oceans-style character models

Status: done (2026-12-24).

## Goal
More varied reverbs than hall/plate in the Superverb SFX: the EHX Oceans 11
style character models the user asked for, all in one module.

## Steps
- [x] `superverb.c`: mode 8..14 - reverse (overlapping backward Hann grains),
  tremolo (amplitude LFO), echo (cross-fed stereo echo after the tank), mod
  (heavily modulated tank), poly (+12 / -12 shifted voices), dyna (forced
  ducking), auto-inf (auto freeze after the input stops). CFG / LEVEL tables
  extended to 15; extra static buffers only.
- [x] Manifest `instruments/wasm/strudex-wasm/js/manifest.mjs`: mode options and
  hints; `node js/build-js.mjs` regenerated worklet/loader/manifest.json.
- [x] Rebuilt `dist/superverb.wasm` (29 927 bytes) and synced the source drop
  (`instruments/wasm/strudex-reverbs/`: src, dist, manifest additions,
  INTEGRATION.md).
- [x] `test_superverb.py`: all 15 modes in the level/stability/CPU loops plus
  reverse, tremolo, echo, poly, dyna and auto-inf identity checks. ALL PASS,
  slowest model 49x realtime.
- [x] Help page `docs/help/pages/effects/superverb.md` (model table) +
  `build:help`; README section updated.

## Notes
- CPU per model is unchanged for the old modes: each new model is a branch, the
  inactive code never runs. Cost is memory: the reverse, echo and poly buffers
  add ~1.5 MB to the instance, not to the per-sample work.
- `dyna` is deliberately quiet while the dry signal plays (that is the model);
  its tail returns to normal level after the input stops.
