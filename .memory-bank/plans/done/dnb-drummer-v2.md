# DnB Drummer v2 (groove-first rewrite)

Status: done (2026-12-19).

## Goal
The first DnB Drummer felt like an IDM brain with DnB samples: too many random
micro-events, too many voices, no clear main line. Rewrite it as a real DnB
groove engine.

## Steps
- [x] Rewrote `web/dnb-drummer.js` in place (v1 stays in git history) with the
  same export names: `DNB_DRUMMER_PARAMS`, `makeDnbDrummer`, pure `planBar`,
  `applyMuteMode`, `BREAKS`, and the new `STYLES`.
- [x] Explicit 16th-note backbone per style: two-step, roller, amen, half-time,
  jungle + a separate gabber backbone. No per-step hash decides the main beat.
- [x] `dens` is a layer ladder (backbone -> hats 8ths -> ghosts -> 16ths/rolls
  -> percussion/ride -> extra kicks -> break), not a random probability.
- [x] Voice set cut to 17 small characterful voices (2 kicks, 2 snares, ghost,
  2 hats + open/ride/crash, 3 perc) + break slices; params cut from 54 to 39.
- [x] Break layer kept from v1 (sliced, `unit:'c'`, per-break bars assumption)
  with `vary` controlling alternate cuts.
- [x] Fills on the last quarter of every 8th bar, mutes with `muteMode`
  bar-boundary sampling, `fat` macro.
- [x] Updated `tools/dnb-drummer.test.mjs` for v2 (14 tests) and the panel
  `instFor` mapping.
- [x] `web/dnb-drummer-viz.js`: 16-step grid (was 32), same five family rows,
  layer rows, break slice notch, voice pills.
- [x] Help page rewritten for v2 (styles table, density ladder, fewer voices,
  controls, viz, gabber).
- [x] Gates: `test:dnb` 14/14, `test:helpers` 94/94, verify / arc 0 / gains /
  cpu on a check track, render peak -5.4 dBFS at defaults, -3.0 dBFS in gabber,
  -2.3 dBFS with fat, -0.5 dBFS at vol max; the full extreme (vol 1.5 + fat +
  gabber) still reaches the ceiling and is documented as "trim vol".
- [x] Headless panel probe: 39 TONE knobs, MIXER row, `.dnb-viz` canvas,
  labelled haps, ADD menu + duplicate guard, knob drag, no console errors.

## Notes
- The break `bars: 1` assumption and the 136 BPM `amencutup` tempo are still
  guesses; documented as the numbers to adjust if a loop drifts.
- The help page recommends the extreme-setting trim instead of a hidden gain
  change, so the sound is not altered.
