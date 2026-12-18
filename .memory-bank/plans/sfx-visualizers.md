# SFX visualizers (Glitch Master, Warps, Clouds)

Status: in progress (2026-12-19) - Glitch Master done, Warps and Clouds next.

## Goal
Give the WASM SFX in the panel a live display above their controls, without
touching the audio path.

## Shared approach
- Mount a canvas at the top of the SFX controls host (`buildControls` in
  `web/wasm-sfx.js`), keyed per host, destroyed on re-render.
- WASM internals are not visible to the panel, so displays are
  parameter-driven mirrors of the DSP scheduling, documented as such. No DSP,
  routing or gain changes.

## Steps
- [x] Glitch Master: `web/glitch-viz.js` - 1/32-tick matrix with six glitch
  lanes (repeat / reverse / grain / stutter / tape / crush), kick / snare marks,
  tempo playhead, header/footer. `planGlitch()` exported and unit-tested
  (7 tests). Mounted in the SFX panel; help page updated; headless SFX probe
  shows the canvas and header with no console errors.
- [ ] Warps: transfer-curve / scope display for the seven algorithms.
- [ ] Clouds: grain-cloud display from the granular parameters.

## Notes
- `sfxVizByHost` (WeakMap) owns the mounted instance; detached hosts are
  dropped by the viz loop.
- The Glitch display uses the same probability factors and accent tables as
  `instruments/wasm/glitch-master/src-assembly/index.ts` with a deterministic
  display RNG, so it shows density/character, not exact samples.
