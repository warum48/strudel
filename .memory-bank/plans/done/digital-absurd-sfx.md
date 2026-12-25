# Data Scar SFX (Alva Noto / Pan Sonic digital fault engine)

## Goal
One new native C WASM effect with many controls and a wide fast<->slow range:
stochastic clinical micro-events (data blips, sub pressure, resonant scars,
buffer stutters, dropouts, staircase bit faults, electrical bursts) plus a
continuous fault bus over the live input. Stylistically Alva Noto / Pan Sonic:
cold, minimal, high dynamic contrast with real silence gaps, hard envelopes,
no melodic/chiptune/arcade bleeps, no playful pitch bends.

## Contract-first stages
1. **Interface + contract tests** — manifest `scar` (16 params, ids 0..15),
   `test/test_scar.py` (determinism, dry passthrough, silence in -> events out,
   rate/length/palette/decim/drop/tone/feedback behaviour, extreme stability,
   44.1 kHz) and `test/test_worklet.mjs` glue block.
2. **DSP implementation** — `instruments/wasm/strudex-wasm/src/scar.c`, native C
   ABI: seeded xorshift RNG, stochastic micro-event scheduler with 6 clinical
   archetypes, live stereo ring with head jumps / accelerating stutter /
   sample-and-hold / bit reduction, dropout gate, short modulated feedback,
   high-pass tilt, softclip + limiter. Palette: `data`, `voltage`, `fault`, `all`.
3. **Wiring** — `scar` in `EFFECTS` (`web/wasm-sfx.js`), build `dist/scar.wasm`
   + `node js/build-js.mjs`, help page `docs/help/pages/effects/data-scar.md`
   + nav entry in `tools/build-help.mjs` + `npm run build:help`, README update.
4. **Gates** — `test_scar.py`, full `sh test/run_all.sh`, headless browser probe
   (menu, palette switch, removal), level/CPU check.

## Decisions
- Free-running (no tempo metadata): faults are not beat-quantized.
- Deterministic fixed RNG seed on `init` for reproducible tests/renders.
- `mix = 0` is exact dry passthrough; `mix > 0` generates its own signal even
  on silent input.
- No pitched melody, arpeggios, vibrato or warm retro saturation: sine blips
  are micro data points, low pressure hits are sub-focused, saturation is cold.
- Output bounded to +-1 by `limiter`, no NaN/Inf at extremes.
