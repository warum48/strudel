# Moog-style filter SFX: Envelope Filter + Filter Bank

Status: done (2026-12-24).

## Goal
The two logical Moogerfooger gaps: an MF-101-style envelope filter and an
MF-105 MuRF-style rhythmic filter bank, as separate WASM SFX.

## Steps
- [x] `src/envelope.c` - 4-pole ladder low-pass, linked stereo envelope
  follower (attack/release), env amount up to 6 octaves, ladder resonance,
  input drive, dry/wet.
- [x] `src/filterbank.c` - 8 TPT band-pass resonators (110 Hz..1.95 kHz),
  8-step sequencer (sweep / down / pulse / random / chord), smoothed per-band
  gains, depth, Q, dry/wet.
- [x] Manifest entries (`Envelope Filter`, `Filter Bank`) + `build-js.mjs`.
- [x] `EFFECTS` in `web/wasm-sfx.js`.
- [x] `./build.sh envelope filterbank` (3 287 / 11 752 bytes).
- [x] Tests `test_envelope.py` (dry, envelope opening, env amount, extremes,
  44.1 kHz) and `test_filterbank.py` (dry, sweep walks the bands upward, pulse
  at rate x 8, extremes, 44.1 kHz); `run_all.sh` updated; worklet test ALL PASS.
- [x] Help pages `envelope-filter.md` / `filter-bank.md` + `PUBLIC_NAV` +
  `build:help`; README section.

## Notes
- Both are cheap: one ladder / 16 SVFs per sample, no extra voices.
- MuRF is a Moog trademark, so the module is titled `Filter Bank` and the
  reference lives only in the description/docs.
