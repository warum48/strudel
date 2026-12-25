# Noise Shredder SFX (hybrid micro-glitch WASM effect)

## Goal
A noise-first micro-chaos effect: thousands of tiny crackles, clicks, dropouts and
buffer tears per second — not beat-quantized macro glitch (Glitch Master).
Free-running (no tempo sync), reusable on master or any instrument orbit.

## Contract-first stages
1. **Interface + contract tests** — manifest entry `shred` (10 params, ids 0..9),
   `test/test_shred.py` (determinism, dry passthrough at mix 0, noise/crackle on
   silence, density/tone/crush behaviour, mode switch, extreme-setting stability,
   44.1 kHz) and `test/test_worklet.mjs` glue block.
2. **DSP implementation** — `instruments/wasm/strudex-wasm/src/shred.c`, native C
   ABI: seeded xorshift RNG, Poisson crackle impulses with 0.1–12 ms bursts,
   stereo ring buffer with random read-head jumps / sample-and-hold / decimation /
   bit crush / dropout gates, Chamberlin resonant bandpass tone tilt, short
   modulated feedback delay, softclip + limiter. Modes: `crackle`, `shred`, `wall`.
3. **Wiring** — `shred` in `EFFECTS` (`web/wasm-sfx.js`), build `dist/shred.wasm`
   + `node js/build-js.mjs`, help page `docs/help/pages/effects/noise-shredder.md`
   + nav entry in `tools/build-help.mjs` + `npm run build:help`, README update.
4. **Gates** — `test_shred.py` ALL PASS, `test_worklet.mjs` ALL PASS,
   `sh test/run_all.sh`, `npm run build:help`, headless panel probe / live listen.

## Decisions
- No tempo metadata: chaos is sample-scale, not beat-clocked.
- Deterministic fixed RNG seed in `init` (reproducible tests).
- `mix = 0` is exact dry passthrough; `mix > 0` intentionally generates its own
  noise bed even on silent input ("straight on noise").
- Peak <= -1 dBFS equivalent (`limiter` bounds output to +-1), no NaN/Inf.
