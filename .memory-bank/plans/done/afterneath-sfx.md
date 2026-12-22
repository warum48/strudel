# Afterneath SFX (smear reverb)

## Goal
Port an Afterneath-style "otherworldly" smear reverb into the shared WASM SFX
system as a new stereo effect, with V2-style tuned modes.

## Context
The EQD Afterneath is a lo-fi long delay (PT2399) with a short-delay smear
network and feedback. Drag stretches the network, Length sets the long delay,
Diffuse/Reflect/Dampen shape the wash. V2+ quantises Length to musical scales.

## Plan
1. `src/afterneath.c`: main long delay (10..820 ms) + 6-line Householder smear
   tank inside the feedback loop, input allpass diffusion, PT2399-ish input
   bandwidth, damping, softclip, limiter.
2. Tuned modes: quantise the smear reference pitch (first tap) to a scale and
   derive Length from it, so Length steps onto notes in tuned modes.
3. Manifest entry (8 params), `EFFECTS` in `web/wasm-sfx.js`, `build.sh`,
   `node js/build-js.mjs`.
4. Tests: `test/test_afterneath.py` (dry/wet, tail vs Reflect, Drag smear,
   Dampen, tuning snap vs free, stereo, extremes, 44.1 kHz, CPU) + worklet block.
5. README + WASM playbook EFFECTS list.
6. User help page `docs/help/pages/effects/afterneath.md` + nav entry in
   `tools/build-help.mjs`, generated to `web/help/afterneath.html`.

## Done
- DSP, manifest, wiring, both test suites (`ALL PASS`), docs updated, full
  `test/run_all.sh` green (all 11 suites).
- Deliverable: `instruments/wasm/strudex-wasm/src/afterneath.c`,
  `dist/afterneath.wasm`, `test/test_afterneath.py`, `web/help/afterneath.html`.
