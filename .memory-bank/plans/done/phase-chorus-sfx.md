# Phase, Phase 12 and Chorus SFX (modulation pack)

Status: done (2026-12-24).

## Goal
Three cheap-CPU but characterful modulation effects as separate WASM SFX:
a classic phaser (`phase`), a long 6/12-stage phaser with drive
(`phase12`, in the spirit of the Moogerfooger MF-103) and a BBD-style
chorus/vibrato (`chorus`).

## Steps
- [x] `src/phaser_core.h` - shared first-order allpass stage, coefficient and
  sine LFO (used by both phasers).
- [x] `src/phase.c` - 4/6/8 stages, feedback, stereo LFO offset, dry/wet.
- [x] `src/phase12.c` - 6/12 stages, feedback, input drive, sine/triangle sweep.
- [x] `src/chorus.c` - two modulated taps per channel, quadrature LFO, input
  low-pass, feedback, chorus/vibrato mode, width.
- [x] Manifest entries (`Phase`, `Phase 12`, `Chorus`) + `node js/build-js.mjs`.
- [x] `EFFECTS` in `web/wasm-sfx.js` includes all three.
- [x] `./build.sh phase phase12 chorus` (13 454 / 13 708 / 12 962 bytes).
- [x] Tests `test/test_phase.py` (both phasers: silence, dry at mix 0, sweep at
  the LFO rate, stereo width, feedback resonance, bounded extremes, 44.1 kHz,
  drive harmonics) and `test/test_chorus.py` (silence, dry, vibrato without dry,
  base-delay echo, stereo decorrelation, feedback, extremes, 44.1 kHz).
- [x] `node test_worklet.mjs` ALL PASS.
- [x] Help pages `phase.md` / `phase12.md` / `chorus.md` + `PUBLIC_NAV` +
  `build:help`; README and `run_all.sh` updated.

## Notes
- Moogerfooger is a series (MF-101 filter, MF-102 ring mod, MF-103 phaser,
  MF-104 delay, MF-105 MuRF, MF-107 FreqBox, MF-108 chorus/flanger, CP-251 …),
  not a single pedal; `phase12` is the MF-103-spirit module.
- No BPM clock: all rates are in Hz.
- CPU is small: a handful of allpasses / two delay reads per sample; memory is
  a few 4k..32k float buffers.
