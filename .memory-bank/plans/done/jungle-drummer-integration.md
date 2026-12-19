# Jungle Drummer integration (web/jungle-drummer.js)

Status: done (2026-12-20).

## Goal
Integrate the external Jungle Drummer helper (`incoming/jungle_drummer/`)
as a separate complex instrument next to the existing DnB Drummer, renaming
its DNB identifiers to JUNGLE so the two never collide.

## Steps
- [x] `web/jungle-drummer.js` from the incoming file with DNB → JUNGLE:
  `JUNGLE_DRUMMER_PARAMS`, `JUNGLE_DRUMMER_PRESETS`, `makeJungleDrummer`,
  `jungleDrummer`, label `jungle.drums`, preset `jungle_two_step`.
- [x] `tools/jungle-drummer.test.mjs` (18 tests) and `test:jungle`; added to
  `test:helpers`.
- [x] Panel: helper factory, `evalScope`, `HELPER_INSTRUMENTS.jungleDrummer`
  (`jungle.drums` MIXER row; Groove Brain / Break Picker / Jungle Kit TONE
  groups), ADD COMPLEX INSTRUMENT entry `jungledrummer`, `jungle` auto-open.
- [x] `tools/panel-helpers.mjs` registration.
- [x] `web/jungle-drummer-viz.js`: 32-step display with KCK / SNR / HAT / BRK /
  PRC / CYM rows, 4-bar phrase strip, current voice ids, playhead,
  header/footer. Mounted in TONE with CSS.
- [x] Help page `docs/help/pages/instruments/jungle-drummer.md` (patterns,
  priority thinning, modes, break engine with measured loop lengths, mutes,
  fat, presets, controls, visualization) + `PUBLIC_NAV` + `build:help`.
- [x] Gates: verify / arc 0 / gains / cpu; render peak -2.2 dBFS at defaults
  (`CHROME` pointed at a headless wrapper because full Chrome cannot open a
  window in this session); the max case clips and is documented as trim-vol;
  `test:helpers` 135/135; headless panel probe green (64 knobs, MIXER row,
  `.jungle-viz` canvas, labelled haps, ADD menu + duplicate guard, knob drag,
  no console errors).

## Notes
- The incoming file is kept in `incoming/` (gitignored).
- The two drummers are independent: `dnbDrummer` (our groove-first v2) and
  `jungleDrummer` (this pattern-library machine).
