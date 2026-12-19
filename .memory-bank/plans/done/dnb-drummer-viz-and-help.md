# DnB Drummer help + visualization

Status: done (2026-12-19).

## Goal
The DnB Drummer helper (written by an external model, integrated by another
agent) shipped without a help page and without a visualizer. Add both, and
re-run its gates locally.

## Steps
- [x] Re-ran the gates on `web/dnb-drummer.js`: `test:dnb` 13/13,
  `test:helpers` 93/93, verify / arc (0) / gains / cpu on a check track,
  `render` peak -3.2 dBFS at defaults.
- [x] Measured the loudest case (`vol = 1.5`, `fat = 1`, gabber): the master
  ceiling is reached (0 dBFS). Left the sound untouched (HEAD stays 0.78) and
  documented the trim in the help page.
- [x] `web/dnb-drummer-viz.js` - five family rows (KCK/SNR/HAT/BRK/PRC) over
  the 32nd grid (layer colour, velocity, ratchets, micro slots, break slice
  notch / reversed), four layer rows, current voice pills, playhead,
  header/footer. Uses the exported pure `planBar()`.
- [x] Added `slice` / `rev` / `brkId` to the plan hit descriptor (extra fields
  only; the event construction is unchanged).
- [x] Panel wiring (import, viz instance list, `dnb` auto-open group, CSS).
- [x] Help page `docs/help/pages/instruments/dnb-drummer.md` (modes, break
  layer, mutes, fat, controls, visualization, things to try) + `PUBLIC_NAV` +
  `build:help`.
- [x] Headless panel probe: 54 TONE knobs, MIXER row, `.dnb-viz` canvas,
  labelled haps, ADD menu + duplicate guard, knob drag, no console errors.

## Notes
- The break slice length assumes `bars: 1` for every loop and a 136 BPM
  native tempo for `amencutup`; documented as the thing to adjust if a loop
  drifts.
- The viz is display-only and shares the helper's planner, so it cannot drift
  from the sound.
