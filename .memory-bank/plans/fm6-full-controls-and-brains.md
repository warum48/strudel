# FM6 full controls, collapsible groups, brains & preset library

Status: agreed spec, not started (2026-12-29).
Prerequisite shipped: external complex-instrument import (`web/external-instruments.js`,
`docs/EXTERNAL-INSTRUMENTS.en.md`) and the paste-ready FM6 prototype
(`incoming/fm6-strudel-wasm/fm6-external-instrument.js`, 15 sliders, click fix).
The external-import test path is enough for experiments; this plan is the
built-in integration.

## Goal

Turn FM6 from a fixed-preset demo into a fully controllable FM synth and split
the reusable note-generation layer ("brain") out of it:

- a user who knows FM synthesis can reach every engine parameter and build a
  patch from scratch;
- brains (Arp, Techno Riff, Jazz Pad, Jazz Solo, other instruments) are
  swappable note generators, so FM6 can be just a voice;
- presets are starting points and can be saved to a user library.

Three layers, kept separate:

`Brain (notes) -> Voice (FM6 patch / any synth) -> FX (cut / room / delay / vol)`

## Fixed decisions (2026-12-29)

1. **Built into the project**, not only an external module. The external
   loader stays as the import path for third-party instruments.
2. **FM6 default brain = Arp** (`brain: 'arp'`). Arp must be switchable off.
3. **Preset = starting point, not a permanent override layer.** In a track all
   patch parameters are absolute literal slider values. In the panel, choosing
   a preset is an action that writes that preset's values into the sliders
   (ADD COMPLEX INSTRUMENT can also pre-fill the block from a stock preset).
   Switching preset resets the ADSR/macro multipliers to neutral `1`.
   This "reset ADSR to 1" rule is specific to the FM synth, not a global rule.
4. **Macros are multipliers over the preset/patch**, not a replacement:
   `atk`, `dec`, `rel` multiply the per-operator ENV seconds before converting
   them to engine rates; default `1.0` = unchanged, range `0.25..4.0` (2.0 =
   twice slower, 0.5 = faster). `sus` multiplies the sustain level (default
   `1.0`, range `0..2`: 0 = no sustain, 1 = preset, 2 = holds louder). All four
   are neutral at `1`, so the sound does not change until turned. This keeps
   the per-operator envelope divergence (carrier vs modulator profiles, e.g.
   `ep` vs `clk`) that makes FM patches alive. Optional `Car/Mod attack/decay`
   macros from the HTML prototype act on carriers or modulators only.
5. **Full parameter access.** Expose all 154 engine params (`set_param`
   0..153) through grouped controls, not only the 15 prototype sliders.
   Engine already accepts them; the work is the parameter table, grouping and
   patch builder.
6. **Collapsible groups in the panel, driven by parameter metadata.**
   Keep the track call flat (`key: slider(...)`); nested objects would not be
   scanned. `.params` entries get group metadata (`group`, optional `parent`),
   and the panel renders collapsible sections like FX/TONE groups. Max 2
   levels. Proposed tree:
   - `Voice` / `Global` — alg, fb, transpose, sync, bend, volume, ...
   - `Fine Tune` (wrapper) → `Global` (pitch EG, LFO, ...) + `Operator 1..6`
   - `Brain` → brain select + `Brain · Arp`, `Brain · Riff`, ...
   - `FX` — cut, room, delay, dlytime, dlyfb, vol
   - Preset card/actions (not a track slider): load stock/user preset, save,
     export/import JSON.
7. **Preset storage.** localStorage first (versioned schema, named presets per
   synth). Also export/import as JSON (file + clipboard) so a user can keep a
   full patch library outside the browser until the desktop app or DB exists.
   A preset is a full snapshot of all patch parameters + macro values
   (absolute), not a reference to the code.
8. **Brains are shared, not duplicated.** A brain is a pure deterministic
   planner (`plan(P, bar, ctx)` -> note events) plus its parameter manifest.
   Existing planners stay the single source of truth and are adapted:
   - `arp` — current FM6 arp (`CHORD_DEGREES`, `ARP`, `hash`, ...);
   - `riff` — `planBar` from `web/techno-riff.js`;
   - `jazzPad` — chord/voicing planning from `web/jazz-core.js` +
     `web/jazz-pad.js`;
   - `jazzSolo` — `planSolo` / swing / weights from `web/jazz-core.js`;
   - `listen` — re-voice another instrument's brain (see Brain bus);
   - `off` — voice only, notes come from a separate `s('fm6wasm')` lane.
   The `brain` select options are `Off`, `Arp`, `Riff`, `Jazz Pad`,
   `Jazz Solo`, `Listen`; default is `Arp`.
   Brain params are prefixed (`arp_*`, `riff_*`, `jazz_*`) and grouped so
   they cannot collide; the active brain reads its own, the others are inert.
   Shared brain code lives in common modules (no copied planners): built-in
   instruments import them, and the single-file external template can import
   `/web/...` or inline the same brain. Brains that have
   `harmonyRole`/`follow` (Riff, Jazz Pad, Jazz Solo) keep publishing to the
   Harmony/Jazz bus as they do now, so bass and other lanes can still follow
   them.
9. **Aether Pads is the same kind of brain.** Its pure `planPad(P, bar)` and
   `harmonyAt(P, bar)` are a note planner + harmony state, already reused by
   its sound and TONE ribbon. It becomes registerable as a brain and can lead
   or follow through the buses below.
10. **Never duplicate a brain two times.** Harmony Bus is the existing
    harmony-sharing contract (key/scale/chord). Exact-note sharing needs a
    Brain bus (next section); it is a separate, additive layer.

## Aether Pads / "listen to another instrument's brain"

Current state (checked in code):

- `web/complex-pads.js` exports `planPad(P, bar)` (events with `v, midi, bar,
  slot, dur, endBar`) and `harmonyAt(P, bar)` (key/scale/chord), and
  `makeAetherPads` publishes `Harmony.state` (bar-level key/scale/chord, source
  `aether`). Mode 4 (`Riff Chords`) already calls `riffPlanBar`.
- `web/harmony-bus.js` lets followers read the active leader's
  key/scale/chord (`readActiveHarmony`, `followRootScale`,
  `readHarmonyState`): Aether/Jazz/Windchimes/Rings/Marbles/Benjolin/Morph
  follow key (or chord/feel for some), Techno Riff/Gabber/Dubstep follow root.
  Techno Riff reads the bus root/scale, not Aether's exact notes.
- So today another lane can already follow Aether's **harmony** (same
  key/scale/chord), but there is no way to hear Aether's **exact notes** in
  another instrument.

Plan — **Brain bus** on top of `web/cv-bus.js`:

- A brain can publish its planned note events per bar/slot under a named bus
  (`<Bus>.events` / brain state), with metadata `{ kind: 'brain', source,
  owner, leader }`.
- Event payload: `{ bar, slot, midi, dur, vel }` (plus optional `voice`/`pan`;
  unresolved fields optional).
- Any instrument with a swappable brain can select `listen`/follow with a bus
  or source filter, re-voice those events through its own voice (e.g. Aether
  Pads plays a pad, FM6 re-voices the same notes on top with its own patch)
  without re-running the generator.
- Roles like Harmony Bus: Auto / Lead / Follow / Free or explicit
  `brainBus` + `listenSource`; avoid two leaders overwriting each other.
- Aether Pads publishes its `planPad` events; Arp/Riff/Jazz brains publish
  theirs. Harmony Bus stays unchanged for harmony-only consumers.

## Tests / verification

- Group metadata contract tests: flat block builder unchanged, grouped
  `.params` rendered as nested `<details>`, depth cap, external template stays
  in sync (`tools/external-instruments.test.mjs`).
- FM6 patch tests: every engine param id 0..153 is set by `makePatch`,
  presets snapshot, macros default `1` are a no-op, switching preset resets
  macros, all 10 stock presets audible.
- Brain tests: deterministic plan, `off` silent, arp default, adapters match
  riff/jazz planners, Brain bus events round-trip, no duplicate generation.
- Preset library tests: save/load/delete, export/import JSON, schema version,
  invalid/old data ignored.
- Headless: click probe (no discontinuities), all presets/brain modes RMS,
  CPU per section; pool limit/voice count for pads.

## Phases

- [ ] **P0 — grouped param metadata + collapsible panel groups.** Extend the
      `.params` contract with `group` (and optional `parent`/`order`), render
      nested `<details>` sections in the FM6/helper TONE card, keep the track
      call flat. Tests + docs (`docs/COMPLEX-INSTRUMENTS.en.md` /
      `docs/PANEL.md`).
- [ ] **P1 — FM6 full patch.** Built-in FM6 complex instrument (`web/fm6-*`),
      parameter table for all 154 engine params grouped (Global, Fine Tune ->
      Global + Operator 1..6, FX, Brain), absolute patch builder, presets as
      default snapshots, `atk/dec/rel/sus` multipliers default `1` before
      rate conversion, Car/Mod macros, `VOICES=1` per pooled node.
- [ ] **P2 — Brain layer.** Pure brain contract + registry; extract Arp into
      a brain, default `arp`, `off`; adapters for Riff (`planBar`), Jazz Pad
      and Jazz Solo (`jazz-core` pure planners); prefixed grouped params;
      voice-only lane support.
- [ ] **P3 — Brain bus / listen.** Publish planned events (Aether Pads, Arp,
      Riff, Jazz), `listen` mode with bus/owner selection, roles, tests,
      layering probe (Aether -> FM6 same notes).
- [ ] **P4 — Preset library.** localStorage named patches with versioned
      schema, save/delete/export/import JSON (file + clipboard), stock
      presets in ADD COMPLEX, applying a preset writes absolute sliders and
      resets macros to `1`; tests.
- [ ] **P5 — Docs/help/llms + verification.** Update user help, external
      template (if kept as a demo), llms-full, run all gates + headless probes.

## Open questions / risks

- Voice pool 16 may be too small for pads/chords with long release: raise to
  24–32 and measure memory/CPU (each WASM instance ~1.1 MB; Chrome ~124 live
  WASM memories per page).
- Which engine params are meaningful once the brain is external (`mono`,
  `porta`, internal arp) — expose but mark clearly / keep inert.
- Preset reset semantics for non-ADSR params: decision says preset = absolute
  start point, so applying a preset overwrites the whole patch; macros reset
  to `1` only.
- Exact `group`/`parent` metadata shape should be shared with built-in helper
  cards, not FM6-only.
- Brain bus payload needs a stable "owner" identity so a track can listen to
  a specific lane when several brains publish.
