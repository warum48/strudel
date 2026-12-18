# Warps + Beads WASM SFX

Status: done (2026-12-18).

## Goal
Add Warps and Beads as real-DSP WASM effects in the shared Strudex engine
(`instruments/wasm/strudex-wasm`), wired into the panel SFX menu.

## Steps
- [x] `src/warps.c` - meta-modulator following the MIT Warps DSP algorithms
  (Émilie Gillet): crossfade, wavefold, analog diode ring, digital ring, XOR,
  comparator, Hilbert frequency shifter (17-pole all-pass transform); internal
  carrier oscillator, input mid/side modulator source, drive, dry/wet, out gain.
- [x] `src/beads.c` - granular delay over a 2 s stereo buffer: position, size,
  pitch, density, window shape, spread, feedback, freeze, tap modes
  (even / scatter / reverse), mix, in/out gain.
- [x] `js/manifest.mjs` - `warps` (9 params) and `beads` (12 params) entries.
- [x] `./build.sh warps beads` + `node js/build-js.mjs` (installed `ziglang`).
- [x] `web/wasm-sfx.js` - both keys in `EFFECTS`.
- [x] `test/test_warps.py` and `test/test_beads.py` (wasmtime DSP checks:
  dry path, algorithms, fold centroid, ring sidebands, shifter pitch, freeze,
  pitch shift, tap modes, feedback stability, bounded output, CPU), added to
  `test/run_all.sh`.
- [x] `test/test_worklet.mjs` - ALL PASS; full `run_all.sh` - ALL PASS.
- [x] README + `docs/WASM-PLUGINS.en.md` EFFECTS list updated.
- [x] Headless panel probe: a track with `UI.sfx.master = [warps, beads]`
  evaluates clean, SFX panel and badge show `Warps + Beads`, 16 range
  controls, the SFX menu offers both, no console errors.

## Notes
- Warps is not the full hardware path (no 6x oversampling / SRC, simplified
  oscillator, hard algorithm switching); Beads uses a simplified grain
  scheduler (no 8-tap modes, reverb or quality switching).
- Build deps installed user-level: `pip install --user ziglang wasmtime`.
