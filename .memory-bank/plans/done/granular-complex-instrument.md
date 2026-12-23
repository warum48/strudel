# Granular Trio complex instrument

Status: done (2026-12-24).

## Goal
Turn the standalone Granular Trio (`instruments/strudel/granular/granular-trio.js`)
into a reusable panel complex instrument `granular(...)`, following the
Windchimes / IDM Drummer pattern: switch buttons become select params, scene
buttons become presets.

## Steps
- [x] `web/granular.js` - `GRANULAR_PARAMS`, `GRANULAR_PRESETS` and
  `makeGranular({ core, mini })`: three grain voices from sample banks,
  per voice src/rev/gate selects + vol/n/pos/win/dens/ovl/pitch/scan/jit/soft/
  spread/cut/hp/room/dly; master vol, delay time/feedback and reverb size.
- [x] Panel: dynamic import + eval scope, `HELPER_INSTRUMENTS`
  (`grain.trio` vol row, `grain.g1/g2/g3`, `presetInst: 'trio'`,
  `presets: () => granular.presets`), ADD COMPLEX INSTRUMENT block.
- [x] `tools/panel-helpers.mjs` registration for the Node checkers.
- [x] Demo track `instruments/strudel/granular/granular-trio-helper.js`.
- [x] Help page `docs/help/pages/instruments/granular.md` + `PUBLIC_NAV` +
  `build:help`; reference entry in `docs/COMPLEX-INSTRUMENTS.en.md`.
- [x] Gates on the demo: node --check, verify, arc, gains, cpu; render 8 cycles
  peak -6.9 dBFS, 0 clips.

## Notes
- The old `granular-trio.js` / `granular-trio-animated.js` stay as the
  standalone demos; the helper is the track-facing version.
- Presets are partial on purpose (the old scenes were partial overrides): only
  the listed sliders move, the rest keep their current value.
