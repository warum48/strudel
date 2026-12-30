# strudel: Status

## Current Phase
FM6 built-in instrument plan is complete (P0–P5, spec in
`plans/fm6-full-controls-and-brains.md`, resolution log in
`plans/fm6-remaining-work.md`). Built-in `fm6Synth` loads in the panel,
evaluates in verify/arc (9 notes/bar, 208 sliders), offline renders full
audio for all 10 stock presets and all 5 brains (clip=0, peak ≤ -1 dBFS),
headless UI probe 18/18, helper tests 6/6, `test:helpers` 300/300. Work is
uncommitted on branch `refactor/unified-voices` awaiting ear check / commit.
External complex-instrument import and the FM6 external prototype still work.
Track library is green. Techno 01–18, dnb 01–02, breakcore 01–02, IDM 01,
Khmer 01–04, experimental 01, psytrance 01–03 all verify and play. Big beat
01/02 and techno/18-khmer-dub are done; the current mode is ear-tuning, not new
architecture. Do not rewrite dnb/02, breakcore/01, or idm/01 — new work = new file.

## Key Metrics
- `npm run verify` — 35 tracks load and run, 0 errors.
- `npm run tension` / `npm run live` — green for dnb/01–02, techno/16–18.
- Gates for every track: `verify`, `tension`, `modes`, `latch`, `gains`,
  `doubles`, `cpu`, `live`.
- Detailed per-track numbers and the full done list:
  `reports/status-metrics-archive-2026-12-04.md` (read only when auditing a track).

## Roadmap
### ✅ Done
- FM6 built-in synth: full 154-param patch + 208 grouped sliders, Arp/Riff/Jazz
  Pad/Jazz Solo/Listen/Off brains, Brain/Harmony/Jazz bus publishing, preset
  library (localStorage + JSON), help page, offline render fix, helper tests —
  `plans/fm6-remaining-work.md`.
- Drummer mixer refactor: `drumKit.*` rows hidden from main mixer, single
  generated `maindrum.machine.vol` instrument multiplying every drum lane (stock
  compatible), compact flat vol knobs in the drum phrase grid, fractional-px
  resize with no even-pixel snapping — `plans/done/drummer-mixer-refactor.md`.
- Data Scar v3: exposed internal LFO in the SFX UI (`lfo_rate`, `lfo_shape`
  sine/stepped/ramp/tri, `lfo_depth`, `lfo_steps`) modulating event pitch,
  resonant filters, high-pass tilt and feedback delay; 22 contracts green —
  `plans/done/data-scar-lfo.md`.
- Data Scar v2: `Wave` knob (share of sustained glitch waves) and `Length`
  1 ms..1 s with plateau envelope + slow inharmonic drift; lower default rate
  so it is no longer click-only; 18 contracts + browser probe green —
  `plans/done/digital-absurd-waves.md`.
- Data Scar SFX (`scar` native C WASM: 16 knobs, stochastic clinical events
  + continuous fault bus, Alva Noto / Pan Sonic palette, 15 contracts + worklet
  tests, help, 74x realtime) — `plans/done/digital-absurd-sfx.md`.
- Noise Shredder SFX (`shred` native C WASM: stochastic crackle impulses,
  random read-head tears + decimation + dropouts, short chaotic feedback; modes
  crackle/shred/wall, manifest/worklet/tests/help, 68x realtime) —
  `plans/done/noise-shredder-sfx.md`.
- Envelope Filter + Filter Bank SFX (ladder auto-wah, 8-band rhythmic filter
  bank, manifest, wasm, tests, help) - `plans/done/moog-style-filter-sfx.md`.
- SFX chain order (drag & drop, persistent) + Warps/Beads default fixes -
  `plans/done/sfx-chain-order-and-defaults.md`.
- Phase + Phase 12 + Chorus SFX (shared phaser core, MF-103-spirit 12-stage,
  BBD chorus/vibrato, manifest, wasm, DSP tests, help) -
  `plans/done/phase-chorus-sfx.md`.
- Rainbow + Avalanche SFX (pitch mesmerizer with magic feedback, stereo delay
  + FDN reverb, manifest, wasm, DSP tests, help) -
  `plans/done/rainbow-avalanche-sfx.md`.
- Granular Trio complex instrument (three grain voices, selects + presets,
  demo track, help) - `plans/done/granular-complex-instrument.md`.
- Superverb character models: reverse, tremolo, echo, mod, poly, dyna, auto-inf
  (15 modes, wasm rebuilt, tests) - `plans/done/superverb-ocean-models.md`.
- Afterneath smear-reverb WASM SFX (smear tank + lo-fi long delay, V2-style
  tuned modes, manifest/EFFECTS wiring, DSP + worklet tests, docs) -
  `plans/done/afterneath-sfx.md`.
- Thai Drummer complex instrument (piphat nathap engine, TONE viz, help,
  `tracks/thai/01-piphat.js`) - `plans/done/thai-drummer.md`.
- Ewe Drummer complex instrument (Ghana bell-phrase ensemble, TONE viz,
  help, `tracks/ewe/01-agbekor.js`) - `plans/done/ewe-drummer.md`.
- Korean Drummer complex instrument (samulnori jangdan engine, TONE viz,
  help, `tracks/korean/01-jangdan.js`) - `plans/done/korean-drummer.md`.
- Khmer Drummer complex instrument (pinpeat ensemble, sampho choan, skor
  thom pair, chhing, kong vong, roneat heterophony, TONE viz, help,
  `tracks/khmer/05-pinpeat-drums.js`) - `plans/done/khmer-drummer.md`.
- Bali Drummer complex instrument (colotomic gamelan ensemble, kendang pair,
  kotekan, TONE viz, help, `tracks/gamelan/01-gilak.js`) -
  `plans/done/bali-drummer.md`.
- LIVE / STATIC layout switch: header switch, three equal TONE stacks with
  per-stack ADD, resizable code overlay, Tensions/Automation checkboxes -
  `plans/done/live-mode.md`.
- Header UI cleanup + timeline pause (theme / CODE in the editor bar, uniform
  compact header buttons, 30-char title cap, scheduler-backed pause) -
  `plans/done/header-ui-pause.md`.
- Jungle Drummer integrated as a separate complex instrument (DNB → JUNGLE
  renames, pattern libraries, break engine, 32-step visualization, help) -
  `plans/done/jungle-drummer-integration.md`.
- DnB Drummer v2: groove-first rewrite (style backbones, density ladder, fewer
  voices, gabber mode, updated help and 16-step visualization) -
  `plans/done/dnb-drummer-v2.md`.
- DnB Drummer help page + TONE visualization (gates re-run; break-length and
  extreme-level caveats documented) — `plans/done/dnb-drummer-viz-and-help.md`.
- SFX visualizers: Glitch Master tick matrix, Warps scope/transfer curve, Clouds
  buffer/grain cloud (also Monsoon) — `plans/done/sfx-visualizers.md`.
- IDM Drummer TONE visualization (shared pure `planBar`, exact sound parity) —
  `plans/done/idm-drummer-viz.md`.
- CV bus routing: `marblesCv` publishes named CV buses, `rings({ cvBus })`
  subscribes per step, TONE knobs can subscribe through the MOD **Bus** tab —
  `plans/done/cv-bus-routing.md`.
- Warps + Beads WASM SFX (meta-modulator + granular delay in the shared engine,
  panel SFX menu, DSP suites) — `plans/done/warps-beads-wasm.md`.
- Marbles complex instrument (random sampler port, stock voices, TONE
  gate/CV visualizer) — `plans/done/marbles-instrument.md`.
- Rings complex instrument (resonator pluck port, stock sine/noise voices,
  TONE spectrum/string visualizer) — `plans/done/rings-instrument.md`.
- Benjolin complex instrument (rungler port, stock synth voices, TONE
  register/DAC/event visualizer) — `plans/done/benjolin-instrument.md`.
- Grids complex instrument (MI Grids port, stock bd/sd/hh, TONE map/step
  visualizer) — `plans/done/grids-instrument.md`.
- techno 01–18 (incl. 16-minimal-dub, 17-halfstep-dub + v2, 18-khmer-dub).
- dnb 01–02 · breakcore 01–02 · idm/01-splinter · experimental/01-complex-bass.
- khmer 01–04 · psytrance 01–03 · bigbeat 01–02.
- Web panel (pads, mutes, timeline) and docs (bigbeat, breakcore, idm, khmer,
  dub-techno; practice atlas; new-tricks).

### 🔄 In Progress
- UI form workflow (`plans/form-workflow.md`): phases 1–5 shipped 2026-12-22 —
  pure `web/rig-model.js` + `web/rig-ui.js` FORM panel (oscillator presets,
  shared patterns/phrase editor open, sections × oscillators matrix, complex
  module rows with ON/— presence + per-section settings matrix, automation
  lanes, LIVE overrides with precedence live > automation > section > base,
  mono/poly + voices cap with chord layer limiting, multi-lane voices,
  same-preset voice groups sharing TONE), RIG starter `new-track.js`, phrase
  editor pass (chord mode, layers, voice badge/cap, compact rows), prod flags
  `phraseEditor` + `formEditor` enabled, `test:rig` 21/21, `test:phrase` 19/19,
  browser probes reviewed. Tobin trip-hop legacy tracks migrated to native
  arrange `*-v2.js` copies (carousel/ironwood/nightshift; originals untouched,
  event parity 0 diffs); `arrange-parse` fixed for FORM vs helper arranges.
  Follow-up 2026-12-23: hybrid native+parts (`web/hybrid-model.js`, `test:hybrid`
  6/6), Ironwood v3 reference (parity v2: 5642 events, 0 diffs), expanded
  grouped RIG presets (native Plaits-inspired/Supersaw, Kabel worklets
  acid303/bia, panel-only WASM plaits/braids/buchla259/morph; `test:rig`
  22/22), TONE Voices strip + grouped picker + hybrid sound-template select,
  hybrid Form matrix + Timeline-click section popup with sync selection;
  headless browser probes green. Follow-up: auto `🔒 code` rows from FORM values,
  `inherit/override` labels, `SOUND_PARAMS` manifest rewriting TONE knobs on
  sound swap, overlay-only mode for legacy TIMELINE/arrange tracks (152/244
  tracks; native code untouched). Drum machine phase 8: `+ DRUMS` in RIG/
  hybrid/overlay tracks with `drumPhrase` step patterns, phrase-editor drum
  grid (click/shift-click/drag, 1–8 bars, bar tools/undo/apply), kit TONE cards
  with sample/bank selects, native sample lanes; `test:drums` 7/7, `test:hybrid`
  20/20, `test:rig` 23/23; headless probes on v3, acid-breaks overlay and
  new-track green. PERC/Symphony phase 9: `PERC` manifest, static canvas
  Symphony map + phase view under Timeline (no rAF loop), voice inspector with
  M/S/gates/live sliders/open-code; pattern-instruments `glassHat` /
  `ghostWood` / `foleyBed` with `plan*` + params in `web/perc-patterns.js`;
  Ironwood v3 migrated ghost/hat/bed with exact 24-bar percussion parity;
  `test:perc` 4/4; headless probes green. Phase 10 refactor on branch
  `refactor/unified-voices`: unified `VOICES = { groups, voices }` (replaces
  PARTS+PERC) and merged `SOUNDS = { params, render }` (replaces SOUNDS+
  SOUND_PARAMS); all 16 v3 voices in Symphony with group filter; parity/gates
  green.
- Arrange migration (I-005, `plans/arrange-migration.md`) on branch
  `arrange-migration`. Pilots: `bigbeat/04-acid-breaks-v5.js` and
  `tracks/dubstep/dubstep_140-v2.js` (originals untouched). Decisions: pure `arrange`, per-control
  AUTOMATION lanes (acid vol), lane `off` → neutral 1, live section knobs
  dropped, HOLD/seek deferred. Lane off/step and panel toggles are done; pilot
  sources exist. `bigbeat/04-acid-breaks-v5.js` is structurally migrated to
  `scene(values)` + `arrange` with a single `FORM` source; starts/total and
  automation resolve from FORM (verify/arc 0; 15 sections; acid baked).
  Next: A/B listen, then dubstep v2 (nested `sec` content). Phrase editor is paused; P3b is backlog I-004.

### 📋 Next
- Tune by ear: breakcore/02 kick + pad, techno/17-v2 growl/Moog, idm/01 grain/bass/acid,
  khmer 01–04 mixes and decay/cut, techno/18 percussion gains/echo/verb,
  experimental/01 WT/FM/shape.
- Decide whether to replace khmer/02 VSCO/Dirt samples with local Khmer recordings.

### 🔮 Horizon
- New characters only as new files: a third dnb (halftime/autonomic), a second
  IDM (8-bit/micro-edit), a third Khmer (mahori/arak/boxing).
- Record local Khmer one-shots and swap the 02 sample map (`docs/khmer/05-samples.md`).

## Gates
A new track is done only when all pass:
`verify`, `tension`, `modes`, `latch`, `gains`, `doubles`, `cpu`, `live`.

## Known Constraints
- Samples lazy-load from GitHub; the first hit after raising a fader may wait.
- Node checks have no `samples()`; guard sample-map calls with `typeof samples === 'function'`.
- khmer/01 is synth-only (`s("pink")`/`s("white")` are built-in noise).
- khmer/02 uses Dirt-Samples + a custom VSCO 2 CE map (VSCO loads lazily).
- Khmer tuning is approximated in 12-TET; 4/4 and the sub are modern adaptations.
- Khmer 02 rule: scenes change rhythm only; all instruments stay present; mutes in `// @mutes`.
- Do not rewrite dnb/02. New work = new file.
