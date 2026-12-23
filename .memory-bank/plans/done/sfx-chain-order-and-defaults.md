# SFX chain order + effect defaults

Status: done (2026-12-24).

## Goal
Make the SFX stack order editable and persistent, and fix the two confusing
defaults (Warps blasting its internal oscillator, Beads sounding muddy).

## Steps
- [x] `web/wasm-sfx.js`: `chainOrder` map keeps a manual per-target order across
  re-evals; `applyChainOrder()` runs in `applyTrackSpecs` before routing;
  `moveSlotTo()` renumbers orders and remembers them; ↑/↓ reuse it.
- [x] Drag & drop: each SFX summary is draggable inside its target, dropping
  moves the slot to that position (the same order that drives routing).
- [x] `web/index.html`: dragging / drop-target styles.
- [x] Warps defaults now process the input: `mod_src` = input (mid),
  `osc_mix` = 0, `drive` 0.25, `mix` 0.5 (C + manifest, wasm rebuilt).
- [x] Beads defaults tightened: position 0.2, size 0.35, spread 0.3,
  feedback 0.15, mix 0.4 (C + manifest, wasm rebuilt).
- [x] Gates: `node --check`, `test_warps.py`, `test_beads.py`, `test_worklet.mjs`
  all pass.

## Notes
- Routing already respected `order` (`routeTarget` walks `slotsOfTarget`), the
  missing piece was a stable, visible way to change it.
- Beads is a granular delay by nature (wet = smeared past audio); the new
  defaults are tighter and less wet, not a different engine.
