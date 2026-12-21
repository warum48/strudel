# Harmony Bus — instrument harmony roles

Goal: one passive harmony bus (like `cv-bus.js`) with typed bar-level state.
No central orchestrator: a leader instrument publishes a normal Strudel
pattern; followers read it by bar. Aether Pads is the usual leader; Jazz Pad
can lead pure-jazz tracks and otherwise follows Aether while forwarding
effective harmony/feel to Jazz Bass / Solo / Drummer.

## Contract

- Bus state per bar:
  `{ bar, key: { root, mode }, scale: { id, root, steps }, chord: { root, quality, pcs, bass, bar } | null, feel?, source, owner, leader }`
- Roles: `Auto`, `Lead`, `Follow`, `Free` (`harmonyRole` helper select).
- Defaults:
  - Aether Pads: `Lead` -> publishes `Harmony`.
  - Jazz Pad: `Auto` -> follows `Harmony` if present, else leads `Jazz`.
  - Jazz Bass / Solo / Drummer: existing `link` follows `Jazz`.
  - Techno Riff / Gabber / Dubstep / Windchimes / Rings / Marbles / Benjolin /
    Morph Table: `Auto` -> follows active `Harmony` (or leading `Jazz`), else
    own composer (host key / manual root/scale).
- `harmonyBus` plain option overrides input bus where relevant.
- Duplicate leaders on one bus: warn in panel/console; no silent overwrite if
  avoidable.
- UI: role select visible in TONE; harmony status line on composer cards
  (`LEAD/FOLLOW/AUTO/FREE`, bus, effective key/scale/chord).

## Steps

- [x] `web/harmony-bus.js`: state helpers, role parsing, publish/read/active
      leader, scale/mode mapping, shared follow helper.
- [x] `web/cv-bus.js`: bus metadata (`publishBus` optional meta, `getBusMeta`,
      clear metadata).
- [x] `web/complex-pads.js`: per-instance host key (no global conflict), extend
      host scale mapping, `harmonyRole` select, publish `Harmony.state` from
      `planPad` (square chord or drift key/scale), optional follow key/scale.
- [x] `web/jazz-shared.js` / `jazz-pad.js`: `harmonyRole` Auto/Lead/Follow/Free,
      read `Harmony` leader, publish effective `Jazz.state` + chord/key/scale,
      preserve legacy `Jazz.*` flat fields.
- [x] `web/jazz-core.js`: accept explicit chord override (`pcs`/scale) in
      `chordAt`/voicing/bass/solo; pure-jazz behavior unchanged.
- [x] `web/jazz-bass.js` / `jazz-solo.js` / `jazz-drummer.js`: consume chord +
      next chord + feel from `Jazz.state`; fallback unchanged.
- [x] Generic composers follow active harmony (key/scale, chord root bias where
      cheap); optional Lead publishes key/scale state.
- [x] `web/panel.js` / `web/index.html`: TONE role selects, harmony status
      lines/badges, live effective key/chord display, conflict hints.
- [x] Docs: `docs/HARMONY.en.md`, `docs/PANEL.md`, help page `Harmony Bus` +
      instrument pages; rebuild help.
- [x] Tests: harmony bus state, Aether per-instance keys, Aether -> Jazz Pad ->
      Bass/Solo chord follow, pure jazz unchanged, generic auto/free/lead,
      bus collision metadata; run helpers tests, verify/arc/gains/cpu/render,
      headless panel probe.
