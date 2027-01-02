# Checklist

## Done (recent)
- ✅ Shared module-header switch bar in TONE: generic `.grp-switches` line right
  under the group title (visible even when collapsed), auto-derived from each
  group's knobs — `HARM` (Auto/Lead/Follow/Free), live `ROOT · KEY` readout in
  Auto/Follow/Lead, `STRDL` (WASM/stock Strudel), `ECO` on/off; moved controls
  are removed from the body rows (no duplicates), harmony metadata added for
  Akkord Machine and Minimalist Machine; `tools/header-switches.test.mjs`
  (`npm run test:header`) 7/7, `test:helpers` 322/322, `test:phrase` 29/29.
- ✅ External complex-instrument import: studio menu → **Instruments** tab
  (URL / pasted JS / local file), `web/external-instruments.js` loader with
  localStorage persistence, dynamic registration into ADD COMPLEX INSTRUMENT
  (`HELPER_INSTRUMENTS` + `COMPLEX_INSTRUMENTS` + eval scope), `{ core, mini,
  wa }` factory contract, format guide `docs/EXTERNAL-INSTRUMENTS.en.md`,
  public help page `web/help/external-instruments.html` (linked from the
  Instruments tab and studio-menu help), `llms.txt` + `llms-full.txt` inclusion,
  working copyable template test, paste-ready FM6 WASM example
  (`incoming/fm6-strudel-wasm/fm6-external-instrument.js`), docs and
  `tools/external-instruments.test.mjs`; headless panel probe green. FM6
  clicks fixed: pooled per-note worklet nodes instead of one shared node
  reconnected per trigger, correct release rates and tail-based reclaim
  (probe max sample jump 0.23 → 0.033, 0 clicks).
- ✅ Envelope Filter + Filter Bank SFX (`src/envelope.c` ladder auto-wah,
  `src/filterbank.c` 8-band MuRF-style sequencer, manifest, wasm, tests, help)
  — plan: `plans/done/moog-style-filter-sfx.md`
- ✅ Confirm before destructive deletes: shared `confirmAction()` modal in
  `web/ui-kit.js` (one element, Promise API, Esc/backdrop cancels); wired into
  SFX removal, RIG oscillator / module / pattern / lane / drum pattern / drum
  machine / section / automation lane, complex-instrument group removal and
  section popup removal.
- ✅ SFX chain order: drag & drop + ↑/↓, order remembered per target across
  re-evals and applied before routing; Warps now defaults to input-driven
  (no internal-osc blast), Beads defaults tightened. Plan:
  `plans/done/sfx-chain-order-and-defaults.md`
- ✅ Panel UI: SFX mod row shows the computed min/max next to depth (and a
  `base ± half` tooltip), bigger row font, three shapes (± around · → from the
  value to a target · × multiply) with a bypass checkbox; MOD popover has a
  bypass checkbox too (kept but not applied, works for live and baked) and the
  A / M buttons turn into outlines instead of filled dots when bypassed.
- ✅ Phase + Phase 12 + Chorus SFX (`phaser_core.h`, `phase.c`, `phase12.c`,
  `chorus.c`, manifest, wasm, DSP tests, help pages) —
  plan: `plans/done/phase-chorus-sfx.md`
- ✅ Rainbow + Avalanche SFX (`src/rainbow.c` pitch mesmerizer with magic
  feedback, `src/avalanche.c` stereo delay + FDN reverb, manifest, wasm,
  DSP tests, help pages) — plan: `plans/done/rainbow-avalanche-sfx.md`
- ✅ Granular Trio complex instrument (`web/granular.js`, panel registration,
  demo track, help page) — plan: `plans/done/granular-complex-instrument.md`
- ✅ Superverb character models reverse/tremolo/echo/mod/poly/dyna/auto-inf
  (15 modes, manifest + wasm rebuilt, DSP tests green) —
  plan: `plans/done/superverb-ocean-models.md`
- ✅ Shared popup close button (`web/ui-kit.js`, one `.pop-close` style) and
  phrase/groove editor dock (`web/editor-dock.js`); phrase header
  `notes / drums` mode switch; Close moved to the top-right corner. Docs:
  `docs/PANEL.md`; browser dock probe green.
- ✅ Afterneath smear-reverb WASM SFX (C DSP, manifest, `EFFECTS`, python +
  worklet tests, README/playbook docs) — plan: `plans/done/afterneath-sfx.md`
- ✅ Harmony Bus: passive bar-level harmony registry with roles Auto/Lead/
  Follow/Free; Aether Pads leads `Harmony`, Jazz Pad auto-follows and forwards
  `Jazz` to Bass/Solo/Drummer, generic composers follow key/scale; TONE role
  selects, status badges/lines, docs + help guide, tests (`test:harmony`) —
  plan: `plans/harmony-bus.md`
- ✅ Thai Drummer complex instrument (piphat helper + TONE viz + panel + help +
  demo track) — plan: `plans/done/thai-drummer.md`
- ✅ Ewe Drummer complex instrument (Ewe helper + TONE viz + panel + help +
  demo track) — plan: `plans/done/ewe-drummer.md`
- ✅ Korean Drummer complex instrument (samulnori helper + TONE viz + panel +
  help + demo track) — plan: `plans/done/korean-drummer.md`
- ✅ Khmer Drummer complex instrument (pinpeat helper + TONE viz + panel +
  help + demo track) — plan: `plans/done/khmer-drummer.md`
- ✅ Bali Drummer complex instrument (helper + TONE viz + panel + help + demo
  track) — plan: `plans/done/bali-drummer.md`
- ✅ LIVE / STATIC layout switch (3 equal TONE stacks, resizable code overlay,
  tensions/automation checkboxes) — plan: `plans/done/live-mode.md`
- ✅ Header UI cleanup + timeline pause (theme/CODE moved to the code bar,
  uniform 22px header controls, 30-char title cap, working PAUSE) — plan:
  `plans/done/header-ui-pause.md`
- ✅ Jungle Drummer integrated as a separate complex instrument (DNB → JUNGLE
  renames, 64-param pattern-library machine, 32-step viz, help) — plan:
  `plans/done/jungle-drummer-integration.md`
- ✅ DnB Drummer v2: groove-first rewrite (explicit style backbones, density
  ladder, 17 voices, 39 params, gabber mode, help + 16-step viz) — plan:
  `plans/done/dnb-drummer-v2.md`
- ✅ DnB Drummer help page + TONE visualizer (gates re-run, extreme-level
  caveat documented) — plan: `plans/done/dnb-drummer-viz-and-help.md`
- ✅ SFX visualizers: Glitch Master matrix, Warps scope/transfer curve, Clouds
  buffer/grain cloud (Monsoon too) — plan: `plans/done/sfx-visualizers.md`
- ✅ IDM Drummer visualization (shared `planBar`, sound parity exact, TONE
  step/layer view) — plan: `plans/done/idm-drummer-viz.md`
- ✅ CV bus routing (`marblesCv` -> `rings({ cvBus })` + MOD **Bus** tab) —
  plan: `plans/done/cv-bus-routing.md`
- ✅ Warps + Beads WASM SFX (DSP, manifest, build, panel wiring, tests) —
  plan: `plans/done/warps-beads-wasm.md`
- ✅ Marbles complex instrument (random sampler helper + visualizer + panel
  TONE/MIXER + help) — plan: `plans/done/marbles-instrument.md`
- ✅ Rings complex instrument (resonator helper + visualizer + panel
  TONE/MIXER + help) — plan: `plans/done/rings-instrument.md`
- ✅ Benjolin complex instrument (rungler helper + visualizer + panel
  TONE/MIXER + help) — plan: `plans/done/benjolin-instrument.md`
- ✅ Grids complex instrument (helper + visualizer + panel TONE/MIXER + help) —
  plan: `plans/done/grids-instrument.md`

- ✅ Track Harmony (`const HARMONY` object + analyzer + `npm run harmony`,
  Aether default Auto, follow-depth table, `_selected` scanned, scan hand-off
  doc) — plan: `plans/track-harmony.md`

## Done (recent)
- ✅ Drummer mixer refactor (hide `drumKit.*` from main mixer, code-level
  `maindrum.machine.vol` instrument row, drum editor mini-mixer flat knobs, fractional-px
  grid resize) — plan: `plans/done/drummer-mixer-refactor.md`
- ✅ Data Scar v3 exposed LFO (`lfo_rate` 0.05..200 Hz, `lfo_shape`
  sine/stepped/ramp/tri, `lfo_depth`, `lfo_steps` 2..16; routed to event pitch,
  filters, tilt and feedback; 22 contracts + browser probe green) — plan:
  `plans/done/data-scar-lfo.md`
- ✅ Data Scar v2 sustained waves (`Wave` knob + 1 ms..1 s `Length`, slower
  default rate, plateau envelope + slow inharmonic drift, 18 contracts green) —
  plan: `plans/done/digital-absurd-waves.md`
- ✅ Data Scar SFX (`src/scar.c` + `dist/scar.wasm`, 16-param manifest `scar`,
  stochastic clinical micro-events + fault bus, Alva Noto / Pan Sonic aesthetic,
  `EFFECTS` wiring, help page, README, 15 contract + worklet tests, headless
  probe green, 74x realtime) — plan: `plans/done/digital-absurd-sfx.md`
- ✅ Noise Shredder SFX (`src/shred.c` + `dist/shred.wasm`, manifest `shred`,
  `EFFECTS` wiring, help page, README, contract + worklet tests, headless panel
  probe green, 68x realtime; modes rebalanced after ear check) — plan:
  `plans/done/noise-shredder-sfx.md`

## Active
- ✅ FM6 full controls, collapsible groups, brains & preset library —
  plan: `plans/fm6-full-controls-and-brains.md` (agreed 2026-12-29);
  handoff + resolution log: `plans/fm6-remaining-work.md` (2026-12-30)
  - ✅ P0 grouped param metadata (`group`/`parent`) + collapsible panel groups
  - ✅ P1 FM6 full 154-param patch, flat track block, grouped Global / Fine Tune
    (Global + Operator 1..6) / FX, macros atk/dec/rel/sus default 1
  - ✅ P2 brain layer: Arp default, Riff/Jazz Pad/Jazz Solo adapters, Off
  - ✅ P3 Brain bus: Aether Pads + others publish notes, FM6 `listen` re-voices
  - ✅ P4 preset library: localStorage + JSON export/import; stock preset resets
    macros to 1; headless panel probe 18/18 (208 sliders, groups, Save/Delete/
    Export/Copy/Import, invalid JSON path, ADD COMPLEX prefill)
  - ✅ P5 docs/help/llms + gates + offline render fix (no detach in
    OfflineAudioContext, pool 64), polyphony-aware gain norm, per-lane Brain
    bus owner, `jazz_follow` scale map, slider-safe bus publishing, chord pcs;
    `tools/fm6-helper.test.mjs` 6/6; CPU 9 worklet/bar = 5/s; render 10 presets
    + 5 brains clip=0, peak ≤ -1 dBFS; `Strings` preset vol 2.2 → 1.7
- 🔄 panel:fx native FX rack prototype — plan: `plans/panel-fx-rack.md`
  - ✅ region parse/write, phaser catalog, +FX / remove UI, lane `.apply` opt-in
  - ✅ generated region runs in the real engine (verify/arc)
  - ⬜ browser probe (buttons, knob write, re-eval)
  - ⬜ KFX backend blocked: `.worklet()` is a voice source, not an insert
- 🔄 Arrange migration — plan: `plans/arrange-migration.md` (backlog I-005)
  - ✅ merge feature/tension-arc → main, branch `arrange-migration`
  - ✅ decisions: pure `arrange`, per-control AUTOMATION lanes, lane `off`,
    live section knobs dropped, HOLD deferred
  - ✅ AUTOMATION lane `off` flag + panel toggle (neutral 1)
  - ✅ step/hold point interpolation + panel button
  - ✅ pilot sources: `bigbeat/04-acid-breaks-v5.js` + `dubstep_140-v2.js`
    (helpers honor off/step; originals untouched)
  - ✅ migration guide `docs/ARRANGE-MIGRATION.en.md` (v1 at/len + v2 bars)
  - ✅ structural arrange rewrite: bigbeat v5 (single FORM, derived
    SECTION_START/TL_TOTAL, section-relative automation; verify/arc 0)
  - ⬜ A/B listen bigbeat v5 vs v4
  - ⬜ structural arrange rewrite: dubstep v2 (nested `sec` content)
  - ⬜ A/B sound + verify/arc/cpu/gains/levels; no TIMELINE left

## Paused
- Phrase editor v2 — `plans/phrase-editor.md`: P0–P2 except playhead/zoom and
  P3a done; P3b in backlog I-004.

## Deferred / Backlog
- 🔄 UI form workflow — plan: `plans/form-workflow.md`
  - ✅ phase 1 (2026-12-22): `web/rig-model.js` + `web/rig-ui.js` FORM panel,
    oscillators/presets, shared patterns + phrase editor opening, sections ×
    oscillators matrix, compiler to native `arrange`/`phrase`, `new-track.js`
    is the RIG starter, `npm run test:rig` 11/11, browser probe green.
  - ✅ phase 2 (2026-12-22): complex modules — `+ MODULE` catalog, ON/— presence
    per section, filterable param × section settings matrix with sparse
    carry-forward overrides, one live helper lane with live base slider refs,
    compile/parse/eval round-trip; `npm run test:rig` 14/14; browser probe green.
  - ✅ phase 3 (2026-12-22): RIG automation lanes (points/lin-step/off, RIG_AUTO
    multiplier curves) + LIVE override layer (`__rigLive` final override per
    param, badge, double-click/STATIC release); `test:rig` 16/16; browser probe
    green.
  - ✅ phase 4 (2026-12-22): polyphony metadata (mono/poly + voices cap),
    chord layer limiting with voice-specific copies, oscillator card controls;
    phrase editor pass (layer order bug, per-bar layers, active new layer,
    ghost colors, voice badge/cap, 16px row height, Escape), chord mode /
    Shift-click direct chord toggling with cap/prune; `test:rig` 19/19;
    browser probe green.
  - ✅ phase 5 (2026-12-22): multi-lane voices (`lanes[]`, one pattern slot
    per lane, per-lane default/cell keys `osc:lN`, max 8, mono lane 1; UI
    `+ lane` copies base pattern & opens editor, `×` removes) and voice groups
    (same-preset `link` shares owner TONE/mixer, compiler emits one instrument
    entry, routes sliders, labels owner, automation/live target owner only;
    unlinking restores own params; removing owner promotes followers). `test:rig`
    21/21, `test:phrase` 19/19; docs/PANEL updated.
  - ✅ prod `PROD_FEATURES` = `phraseEditor` + `formEditor` (dev-only remains
    sectionDetails/drumEditor/player); prod-host feature check passed.
  - ✅ Tobin trip-hop migration to native arrange `*-v2.js`:
    `tobin-carousel-118-v2.js`, `tobin-ironwood-87-v2.js`,
    `tobin-nightshift-96-v2.js` (originals untouched; clockwork/lowtide were
    already native FORM/scenes). FORM + SCENES + `arrange`, section-relative
    AUTOMATION, phase-preserving `.early(start)` where needed; event-level
    parity vs originals over full length: 0 mismatched bars/events/gains.
    `arrange-parse` now prefers FORM-driven arrange over helper top-level
    arranges (`+` test, `test:arrange` 6/6). verify/arc/gains/levels/cpu pass.
  - ✅ phase 6 (2026-12-23): hybrid native + parts (`web/hybrid-model.js`,
    `test:hybrid` 6/6) and Ironwood v3 reference (event/gain parity with v2:
    5642 events, 0 diffs); expanded grouped RIG presets (native Plaits-inspired/
    Supersaw, Kabel worklets acid303/bia, panel-only WASM plaits/braids/
    buchla259/morph with select params; `test:rig` 22/22); TONE Voices strip +
    grouped picker + native sound-template select; hybrid Form matrix with
    native parts/patterns; Timeline-click `#hybridSectionPop` section editor
    and shared Timeline/Form selection; headless browser probes green.
  - ✅ phase 7 (2026-12-23): auto `🔒 code` rows from `FORM.values` (no flags),
    `inherit / override` labels, `SOUND_PARAMS` manifest rewrites instrument
    leaf sliders on sound swap (v3 knobs change; parity preserved), overlay-only
    mode for legacy `TIMELINE`/`arrange` tracks (derived sections, cells/mods in
    RIG_OVERLAY, native untouched; 152/244 tracks; `test:hybrid` 10/10; headless
    probes green).
  - ✅ phase 8 (2026-12-23): editable drum machine inside the phrase editor —
    `web/drum-model.js` (kit/patterns/native lanes), `+ DRUMS` for RIG/hybrid/
    overlay-only tracks, drum row in Form matrix + Timeline popup + Voices strip,
    TONE kit cards with sample/bank selects, drumPhrase constants `DP*`,
    `RIG_OVERLAY.drums` / `RIG.drums`; grid mode click/shift-click/drag, 1–8
    bars, bar tools/undo/apply; `test:drums` 7/7, `test:hybrid` 20/20,
    `test:rig` 23/23; headless probes green (v3, acid-breaks overlay, new-track).
  - ✅ phase 9 (2026-12-23): PERC manifest + Symphony panel (static canvas map
    & phase view under Timeline, grouped voice inspector with M/S, gates, live
    sliders, open-code) and pattern-instruments `glassHat` / `ghostWood` /
    `foleyBed` (`web/perc-patterns.js` + `plan*` + params + ADD COMPLEX menu);
    Ironwood v3 migrated ghost/hat/bed with exact percussion parity (24 bars);
    `test:perc` 4/4; headless probe green; no animation loop.
  - ✅ phase 10 (2026-12-23): unified `VOICES = { groups, voices }` manifest
    (replaces PARTS + PERC; defaults for group/label/gate/name), merged
    `SOUNDS = { params, render }` (replaces SOUNDS + SOUND_PARAMS); all 16 v3
    voices in Symphony with group filter; parity/gates green; branch
    `refactor/unified-voices`.
  - ⬜ retire legacy timeline paths (long-term; originals remain playable).
- ⬜ Lazy-load complex instruments / viz (low priority, revisit near ~2 MB compressed JS).
  Measured 2026-12-23 cold load: 87 `/web/*.js` modules, ~3.76 MB decoded / ~0.90 MB
  transfer (br/gzip); vendor `strudel.js` 2.18 MB decoded / 462 KB transfer;
  app JS ~1.58 MB decoded; 26 helper modules are imported eagerly and sequentially
  at startup (~387 KB decoded), 16 `*-viz.js` statically (~137 KB decoded).
  User decision: не критично, до ~2 МБ можно не париться — eager-загрузка даёт
  быструю/полную инициализацию. Если перевалим за бюджет: pre-scan источника
  трека на вызовы helper'ов (грузить только нужные, остальное по menu open),
  `Promise.all` параллельно вместо цепочки `await import`, ленивые viz по группе
  в `renderTone`.
- ⬜ Phrase editor P3b — short notes (<1 step) + micro-grid offsets; see backlog I-004.
- ⬜ Panel perf P2 — measure first, then optimize. Add a tiny overlay:
  `PerformanceObserver(longtask)` + timing around `activityTick` / `timelineTick`;
  play a dense track. Only if `activityTick` is hot: feed lamps from the
  scheduler trigger callback instead of a second `queryArc`. Merge
  activity+timeline into one tick only on evidence. Cheap/situational: pause
  inline visualizers when the panel is collapsed.
  Context: the original local perf note was deleted after
  shipping; already shipped —
  reverb per-orbit `roomlp` fix, timeline tick early-out, event-driven slider paint.
- ⬜ Audio fallback if dropouts return: drop the 4th orbit (move Dub Stab to
  orbit 4) or `Reverb size → 5`; 4 orbits × `roomsize 6` is the remaining
  realtime cost in `06-acid-haze`.

## Done (archived)
- Full completed history → `reports/checklist-done-archive-2026-12-04.md`.
- Earlier detail → `progress.md` (append-only) and `reports/status-metrics-archive-2026-12-04.md`.
