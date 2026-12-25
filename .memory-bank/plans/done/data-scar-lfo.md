# Data Scar v3 — exposed internal LFO with stepped shape

## Goal
Make the internal modulation explicit and controllable from the SFX UI:
frequency (0.05..200 Hz), wave shape (sine / stepped / ramp / tri), depth, and
staircase step count (2..16). `stepped` gives hard, abrupt step changes instead
of a smooth sine.

## Contract-first stages
1. **Tests first** — `test/test_scar.py`: rate changes modulation frequency,
   stepped differs from sine with hard staircase jumps, `lfo_steps` changes
   resolution, `lfo_depth = 0` disables modulation, plus all 18 v2 contracts.
   Manifest adds ids 17..20 (`lfo_rate`, `lfo_shape`, `lfo_depth`, `lfo_steps`).
2. **DSP** — `src/scar.c`: phase accumulator + shape generator, routed to event
   pitch/filter, bus high-pass tilt and feedback delay with `lfo_depth`.
3. **Refresh & gates** — rebuild `scar.wasm` + `build-js.mjs`, help/README,
   `sh test/run_all.sh`, browser probe.

## Decisions
- `lfo_shape` default `stepped`, `lfo_depth` default 0.25, `lfo_rate` default
  ~2 Hz: audible but still cold/clinical, no retro vibrato.
- Continuous phase, deterministic RNG untouched; `lfo_depth = 0` is exactly
  equivalent to no LFO.
