# UI form workflow — plan / design

Status: design agreed 2026-12-22 · implementation NOT started (discussion only)
Area: panel UI on top of Strudel patterns (`web/phrase.js`,
`web/section.js`, a future form/rig module; existing engines stay).

## Goal

A modular-style, no-code workflow for a regular user:

1. add an oscillator (voice) — quickly make a pattern — it sounds;
2. reuse patterns and bind them to any oscillator from the UI;
3. arrange the form through sections: which oscillator plays which pattern
   (or rests) in each section;
4. complex instruments (drummers/generators) also participate in sections,
   with their own per-section settings matrix.

This is a scene/patch-matrix model, not a DAW clip timeline.

## Agreed model

### 1. Oscillators (voices)

- `ADD OSCILLATOR` opens a picker (303, Braids, Plaits, Buchla, sine/sub,
  sampler, …) and creates a voice card.
- The card has a **pattern slot** (`[ P1 · 2 bars ▾ ] [edit]`), TONE knobs,
  M/S/volume.
- A new oscillator arrives with a non-empty starter pattern and is active by
  default, so it sounds immediately.
- One oscillator = one pattern slot at a time (v1). Think of the slot as the
  CV/gate patch point of a monophonic voice: in a section it receives exactly
  one pattern (or rest). Two simultaneous rhythmic/melodic layers = two voice
  cards with their own slots (the same pattern may be bound to both, with
  different transpose/timbre). This keeps the form cell unambiguous (one chip
  or `—`), phase per voice simple, CPU predictable (only active voices run),
  and matches modular patching. It does not forbid polyphonic instruments or
  later multi-slot voices.
- Extensibility: keep the model as `voice { sound, params, polyphony,
  parts/lanes [{ pattern }] }` with one part in v1, so a later "multi-lane
  voice" does not require a new schema. "Duplicate oscillator" (copy the voice
  card with a new pattern slot, optionally shared TONE) covers most layering
  needs now; a true multi-slot voice is a later feature, not a v1 requirement.
- **Polyphony and chords are baked into the model now, UI later (agreed
  2026-12-22).** They are a property of the pattern + voice, not of multi-slot
  voices: one pattern may contain simultaneous notes (chord columns or internal
  layers/tracks), one matrix cell still references that one pattern, and a
  poly-capable voice plays the chord. No splitting chords across several
  voice rows is needed.
  - Voice capability: `mono` (one note at a time — 303-style voice; chords are
    reduced/ignored or rejected with a clear hint) or `poly` (up to N voices;
    each note/instance is allocated; cap N for CPU). Stock synths/samplers and
    per-note WASM voices can be `poly`; mono voices stay mono by default.
  - Pattern schema must be polyphonic from the start (events may overlap /
    have several notes per step; layers per bar). The existing phrase editor
    already models layered bars (active layer + ghost layers, `L` buttons,
    layer-list serialization), so chord editing can grow from that later:
    multi-note columns/chord tool and/or per-layer editing.
  - Chords compile to native Strudel mini-notation/patterns, so they stay
    stock-strudel.cc compatible.
  - Multi-lane voice (several independent pattern slots feeding one sound) is
    separate and later: useful for two independent sequencers on one instrument,
    not required for chords.
- Complex instruments (drummers/generators) are not note-pattern voices; they
  have their own module cards (see 4).

### 2. Patterns (phrase sequencer)

- Patterns are independent, named, reusable per-track objects:
  notes/rests/durations + length in bars + steps per bar.
- A pattern can be bound to any number of oscillators.
- Patterns hold only the musical figure; timbre/transpose/effects live on the
  voice.
- The phrase sequencer opens from the oscillator's pattern slot or a section
  cell — not by scanning variable names/prefixes (`ACID_`, `MEL_`, …).
- Keep what already works for quick sketching: drag-paint, note lengths,
  generators (euclid/walk/acid/chaos) as one-click fill, A/B variants;
  preview/playhead through the bound oscillator; live grid editing with Play.
- UI actions: new / duplicate / rename, pattern library picker.

### 3. Form / sections

- Sections are named contiguous spans of bars (length in bars) on the form
  strip; no clips, no DAW timeline.
- The form matrix is **rows = oscillators, columns = sections**:
  - cell = pattern bound to that oscillator in that section, or `—` (rest);
  - click a cell: pick a pattern from the library, create new, or set rest.
- `Add section` copies the previous column; `split` at a bar copies all
  assignments into both halves (then edit only the row(s) that change).
- Phase rule: same oscillator + same pattern in adjacent sections continues
  the pattern phase; after a rest or pattern change the pattern starts from
  bar 1. Optional explicit restart toggle later if needed.
- Levels stay in TONE; continuous shapes stay in AUTOMATION. Section cells do
  not mix gains/switches/phrase selection like the old `TIMELINE.values`.

### 4. Complex instruments in the form

- Same sections, separate rows/kind: presence is `ON` / `—` per section.
- Each module has a **section settings matrix**: rows = params, columns =
  sections.
- Sparse overrides with carry-forward to the right; empty cell = inherited
  from the base knob / previous section. A "capture as section snapshot"
  action may fill all overrides when a full preset is wanted.
- One live helper instance: section curves are fed as patterns. Existing
  complex helpers already accept pattern options through `asPat()` (IDM
  Drummer, Marbles, Rings, Benjolin, Windchimes, DnB Drummer, …), so no
  re-instantiation is required at section boundaries.
- Values switch at the section boundary (step). Structural options that are
  not numeric/discrete (`label`, `bus`, `harmonyBus`, sample/source bank, …)
  stay global on the module card.
- Generators keep their internal deterministic phase (seed + bar) across
  sections; per-module `restart on section` is a later optional flag.
- Two entry points: section popup (tweak what plays here, with effective
  values) and module card (overview matrix `param × section`).

## Precedence and LIVE overrides

Effective parameter value, low → high priority:

1. base knob on the oscillator/module card;
2. section override (sparse matrix, carried forward);
3. `AUTOMATION` lane (modulates the resolved section value; multiplier like
   today, `off` = neutral ×1; discrete switches are overridden by the lane);
4. **LIVE manual override** — when the user moves a knob in LIVE mode while the
   track plays, that parameter ignores section values and AUTOMATION
   (and base) and keeps the live value.

Live override details (agreed 2026-12-22, clarified by the user):

- untouched knobs continue to follow section values + AUTOMATION; only the
  parameter the user actually moved is overridden;
- scope is per parameter; it applies immediately while playing;
- default: **latched** after release until reset (the knob is visibly marked,
  e.g. live marker/colour; reset/double-click "release to automation" returns
  it to the automated/section value, which has kept computing underneath);
- live overrides live in a separate live layer — they do not silently rewrite
  the track's base knobs, section overrides or AUTOMATION points; optional
  explicit actions can bake them ("set as base", "write to section",
  "write automation point");
- preferred default is latch, not momentary: releasing the mouse must not snap
  back under the automation; a momentary mode can be a later option.

## Implementation direction

- The UI owns a small declarative track model (oscillators, patterns, form
  sections + cells, module overrides) instead of trying to infer bindings from
  arbitrary code with regexes and name prefixes.
- That model compiles to native Strudel primitives: phrase/mini-notation
  strings, `arrange`/signals/masks for form and section values, existing
  helper calls for complex modules. Code-first tracks keep working; no forced
  migration of `TIMELINE` tracks.
- The compiler direction is agreed: emit native Strudel (`arrange`, native
  signals/masks, `phrase`/mini-notation); one canonical output shape for new
  tracks. Portability: base output stays valid in stock strudel.cc; complex
  panel helpers and WASM stay panel-only (standalone export can inline helper
  sources later).
- Existing tracks keep working unchanged while this is built. Later, needed
  tracks can be migrated to the new paradigm (new version files per project
  rule; old files remain playable because `TIMELINE`/helpers are self-contained
  JS) and the legacy panel timeline paths can be retired once production/active
  tracks no longer depend on them.
  Snapshot 2026-12-22: 240 `.js` under `tracks/`; 152 use `const TIMELINE`
  (108 legacy `at/len`, 43 `bars`), 18 use `FORM`; `_selected` (7 tracks) is
  still on `TIMELINE`. Old versions/external/refs need not all be migrated —
  only tracks that should stay editable in the new UI; the rest stay as
  read-only/stock-Strudel-playable archives.

## Implementation progress

### Phase 1 — core oscillator/pattern/form workflow ✅ (2026-12-22)

- `web/rig-model.js` (pure): RIG parse/compile/format, presets (`acid`, `saw`,
  `square`, `sine`, `pluck`, `pad`), model edits (add/remove oscillator,
  default pattern, cell overrides, sections add/split/remove/meta, patterns
  new/duplicate/rename/remove). Compiles to native Strudel: single-quoted
  strings, `setcpm`, `const RIG`, `phrase` constants, generated
  `instruments.rig` sliders (TONE/Mixer), `note(Pn)` chains and `arrange`
  spans (adjacent same pattern merged; rest/change resets phase). Parses TONE
  slider edits and setcpm edits back into the model.
- `web/rig-ui.js`: FORM panel (`#rigPanel`) — `+ OSCILLATOR` preset menu,
  oscillator cards (name/default pattern/edit/remove), shared pattern strip
  (edit/duplicate/rename/delete), section strip + selected-section editor
  (`+ section`, name, bars, split, remove), sections × oscillators matrix
  (default inherit / rest / override / `+ new pattern…`), pencil opens the
  phrase editor at the effective pattern (`openPhraseByName` export in
  `web/phrase.js`).
- `web/features.js`: `formEditor` dev feature (`feat-form`); `web/panel.js`
  init + afterEval refresh; RIG tracks skip the legacy imported-`arrange`
  timeline so the mixer count and read-only state stay correct.
- `tracks/_selected/new-track.js` is now the compiled RIG starter (one Acid
  303 oscillator, P1, sections A/B 8 bars); legacy tracks unaffected.
- Tests: `tools/rig-model.test.mjs` (`npm run test:rig`, 11 tests) covering
  presets, round-trip, evaluation/phase/rest, oscillator add, cell overrides,
  sections, patterns, slider/BPM sync, arrange output, layered/chord bars.
  Browser probe (headless Chrome): add oscillator, rest cell, play, split,
  phrase editor open + edit/Apply refresh, add section, no console errors.
- Docs: `docs/PANEL.md` (Form panel), `docs/help/internal.en.md` contract.

### Phase 2 — complex modules + per-section settings matrix ✅ (2026-12-22)

- Model: `modules[]` in RIG (`id, call, name, label, params, ranges`) + sparse
  `form[].mods[modId][param]` overrides; cells carry module presence booleans.
  Helpers: `addModule`, `removeModule`, `setModulePresence`, `setModuleParam`,
  `setModuleOverride`, `effectiveModuleParam`, `effectiveModulePresence`;
  add/split section copies presence and overrides. Sections-with-overrides
  carry right when resolving. `addModule` fills ON in all sections; removal
  cleans cells/mods. Compiled modules are one helper lane each: base spans use
  `((v) => arrange([...]))(slider(...))` so TONE sliders stay live, all-constant
  params emit `pure(v)`, presence compiles to `.mask(arrange([bars, pure(0|1)], ...))`
  / `.mask(pure(0))`; parse syncs base sliders from the generated helper call
  and preserves overrides/presence.
- UI (`web/rig-ui.js` + `web/panel.js` catalog + `web/index.html`):
  `+ MODULE` menu built from `COMPLEX_INSTRUMENTS` blocks of the simple shape
  (19 helpers; Breaks Drummer/Techno Riff excluded for now), module rows in the
  sections matrix with `ON/—` presence buttons, module card name/remove,
  `params · N` button opening the filterable settings matrix (`base` +
  sections columns, inherited/override styling, × clear). Added `flex: none`
  for form-body children (fixes matrix collapsing when settings opened) and
  avoided global `button.on` styling collisions.
- Tests: `tools/rig-model.test.mjs` 14/14 — module add/compile/eval (real
  `idmDrummer` helper in harness), presence mask silence/play, carry-forward
  overrides, curve expression, slider/BPM sync (base slider inside arrow IIFE),
  all-constant `pure`, section add/split override copies, remove cleanup.
- Browser probe (headless Chrome, screenshots reviewed): add IDM Drummer (100
  params; TONE shows Brain/Kicks/Snares/Clicks groups; 102 range controls),
  override `dens` in B -> `arrange([8, v], [8, pure(0.9)])` + TONE knob remains,
  presence off in A -> `.mask(arrange([8, pure(0)], [8, pure(1)]))`, base `vol`
  edit, filter, remove module — no console errors; layout screenshot checked.
- Docs: `docs/PANEL.md` Form panel updated.

### Phase 3 — AUTOMATION + LIVE override precedence ✅ (2026-12-22)

- Model: `automation[]` in RIG (`target` = `oscId.param` / `modId.param`,
  `points: [[bar, multiplier]]`, `step`, `off`) with `addAutomation`,
  `removeAutomation`, `setAutomationPoints`, `setAutomationFlag`,
  `rigParamTargets`; removing an oscillator/module drops its lanes.
  Compiler emits `const RIG_AUTO` curves (×1 before first point, linear
  `saw.range(...).slow(dur)` or step `pure`, held after last, looping via
  `arrange`) and wraps every oscillator/module param in
  `rigLive('target', value)`; automated targets use
  `base.mul(RIG_AUTO['target'])` so precedence is base/section → automation →
  live.
- UI: Automation block in FORM panel (`#rigAutoBox`): target select + `+ LANE`,
  per-lane point editor (bar, × multiplier, add/remove point), lin/step and
  on/off toggles, remove lane; no-lane empty state; auto-hidden with no
  targets. `forms` defaults aligned to slider min/step grid (cutoff step 10,
  attack min 0 etc.) after browser probe showed range snapping 900→910.
- Panel LIVE overrides: `rigTargetForKnob` maps TONE knobs to RIG targets;
  in `uiMode === 'live'` moving a RIG knob writes `window.__rigLive[target]`
  instead of editing code (`setRigLiveOverride`), shows `LIVE` badge/warning
  colour, double-click releases (restores base knob display); STATIC mode or
  track change releases all; rebuilding knobs restores live visuals. Generated
  `rigLive` wrapper is stock-safe (undefined map = passthrough).
- Tests: `test:rig` 16/16 — lane add/duplicate/unknown rejection, compile
  RIG_AUTO/RIG literal roundtrip, linear/step/off semantics with actual cutoff
  query (900 → ramp → 1800 at bar 8), live wrapper override/reset via vm
  context, automation cleanup on remove.
- Browser probe: add lane `osc1.cut` (default midpoint curve), edit value/step/
  off/lin, add IDM Drummer lane `mod1.dens`, add TONE rows; LIVE mode cut
  override -> `__rigLive.osc1.cut`, code slider untouched, badge shown;
  double-click reset restores 900 and removes badge; module `mod1.dens` live
  override works; STATIC releases all; remove lane updates code — no console
  errors; screenshots checked.

### Phase 4 — polyphony metadata + chord UI / phrase editor pass ✅ (2026-12-22)

- Model/compiler: oscillator fields `polyphony: 'mono'|'poly'`, `voices` cap
  (RIG literals + parse roundtrip; presets: acid mono/1, pad poly/8, others
  poly/4; setters `setOscPolyphony` / `setOscVoices`; `mono` forces voices 1;
  poly 1–16). `limitChordLayers` / `barsForVoice` / `oscVoiceLimit` truncate
  comma-layer chord bars for playback; compile emits `const P1__osc1 =
  rigPhrase([...])` limited copies (ignored by the phrase editor) only when
  needed, lines reference them; original pattern constants stay intact.
  Tests: `test:rig` 19/19 (defaults/setters/clamp/roundtrip, layer limiting
  cases incl. nested wrappers, compile limited copy/use + parse deepEqual,
  real engine note counts mono=1 / poly cap=2).
- Rig UI: oscillator card has `mono/poly` select + `voices` number input
  (disabled on mono); phrase editor opened from card/cell receives voice
  context (`openPhraseByName(name, { voice })`), shows badge, enforces layer
  cap, dims over-cap ghosts.
- Phrase editor review/tune:
  - fixed layer tool order bug (sorting by content made L labels jump while
    editing); layers now logical order, active L1 highlighted, ghosts colored
    by layer (2 blue, 3 orange, 4+ purple);
  - `+ layer` adds a new empty layer as active (painting starts immediately;
    old layers stay ghosts), `− layer` removes active layer and returns to the
    previous one; layer switching is per active bar, not phrase-wide;
  - compact 16px row height independent from column width (~20 rows visible
    instead of ~7 on wide popups); scroll centering uses row height;
  - voice badge (`MONO · Acid`, `POLY 2 · Acid`, over-cap warning), add button
    disabled at cap/mono, mono overlay audio warning;
  - Escape closes the popup (dirty confirm still applies); status messages
    clarified; caption `layers`.
  - ✅ chord mode / Shift-click direct chord toggling in the phrase editor:
    adds a note to a free/new layer (up to the voice cap), removes/prunes on
    the same pitch, blocks mono, chord checkbox in the header; fixed
    `phPointerDown` validity guard lost in the edit. Browser probe: chord
    checkbox enabled for poly 2, add e4 -> L2 ghost, cap error on third note,
    remove e4 prunes L2 and returns clean, Shift-click adds g4, Apply writes
    layered P1, mono disables chord box and refuses Shift-click — no errors;
    screenshots reviewed.
- Browser probe: mono card/voice badge/layer disabled, poly mode + voices 2,
  add layer + paint note + Apply -> layered P1, mono compile creates
  `P1__osc1` limited copy + `note(P1__osc1)`, poly 2 returns to full P1, L2
  layer switch works, no console errors; screenshots reviewed after row-height
  fix. `docs/PANEL.md` updated.

### Phase 5 — multi-lane voices, voice groups, prod flags, Tobin v2 ✅ (2026-12-22)

- Multi-lane voices: oscillator `lanes: [{ id, defaultPattern }]` (lane 1 is
  the main lane; cells use `osc` / `osc:lN`; poly up to 8 lanes, mono only lane
  1). `addLane` copies the base pattern into a new pattern and opens the phrase
  editor; `removeLane` cleans all section cells; `setLaneDefaultPattern` /
  `setLaneCell` / `effectivePattern(model,sec,osc,lane)`; compiler emits one
  `$:` lane per oscillator lane with the same voice params; parseRig accepts
  legacy oscillators without `lanes` (synthesizes `l1`) and round-trips lanes.
- Voice groups: oscillator `link` to a same-preset unlinked owner. One
  instrument card per group; linked voice chains use `rig.<owner>.<param>`,
  labels `rig.<owner>`, and automation/LIVE targets only owner params;
  `toneOwnerOf`, `setOscToneLink` (re-points existing followers, copies owner
  params; unlink keeps current params), `removeOscillator` promotes linked
  voices; matrix still has separate rows/lanes/cells per voice. UI card adds
  `tone` select listing compatible owners.
- `PROD_FEATURES`: `phraseEditor`, `formEditor` enabled in prod; docs/PANEL
  updated. Prod-host vm check: `panelFeature` true for both, false for
  sectionDetails/drumEditor/player.
- Tests: `test:rig` 21/21 (lane add/remove/cell key/compile/roundtrip, tone
  link compile/labels/slider sharing/unlink/remove owner), `test:phrase` 19/19.
- Tobin trip-hop native-arrange v2 copies (originals untouched):
  `tobin-carousel-118-v2.js` (9 FORM sections / 176 bars),
  `tobin-ironwood-87-v2.js` (8 / 96), `tobin-nightshift-96-v2.js` (9 / 104);
  clockwork & lowtide were already native FORM/scenes. Converted TIMELINE /
  tlCurve / tlOr / gateOf / hold to FORM + SCENES + `arrange`, materialized
  effective section values, section-relative AUTOMATION with canonical
  autoDef/autoPoints/autoCurve, and scene `.early(start)` where nested arrange
  would otherwise reset global phase (carousel/ironwood). Verified full-length
  event parity against originals (times/samples/notes/controls/gain): 0
  mismatched bars across all three. Fixed `arrange-parse.findArrange` to pick
  the FORM-driven top-level arrange over helper top-level `arrange(...)`
  declarations (`const FILL = arrange`, arrow `arc`), so nightshift v2 and
  lowtide parse their FORM timelines; test added (`test:arrange` 6/6).
  verify/arc/gains/levels/cpu pass; docs/PANEL + docs/ARRANGE-MIGRATION updated.
  Validation per track: `verify`/`arc` exit 0, FORM parser output matches
  section names/lengths, doc phase note added.

### Next phases (not started)

- Retire legacy timeline paths later (originals remain playable).
- Optional: standalone export for complex module helpers; restart-on-section
  flag for generators.

## Deferred / open implementation details

- Section cells only + split vs per-bar gates inside a section (agreed v1:
  cells + split).
- Whether a new oscillator is inserted into all sections (default) or only
  the active one — default: all sections.
- Pattern library is per track (no cross-track library in v1).
- Micro-grid/short notes (backlog I-004) are independent of this plan.
- Sub-step automation / transition ramps for section changes: later; step by
  default.


### Phase 6 — hybrid native + parts + overlay + complex presets ✅ (2026-12-23)

- `web/hybrid-model.js` (pure): parse/write native `FORM + PARTS + SOUNDS`
  tracks and the panel-managed RIG overlay region; `FORM[].cells`/`mods`
  section editing, native part cells/default/sound setters, section
  add/split/move/rename/remove with native AUTOMATION anchor cleanup and
  overlay bar-automation shifting; overlay compiler for RIG oscillators
  (including worklet sources and panel-only WASM presets), modules and
  automation; no-overlay tracks fall back cleanly and removing all overlay
  content strips the region. Tests `test:hybrid` 6/6.
- `tracks/trip-hop/tobin-ironwood-87-v3.js`: reference hybrid conversion —
  melody voices `sub`, `reese`, `beast`, `padA`, `padB`, `shard`, `voice`
  moved to `PARTS`/`SOUNDS` with `phrase` constants (`P_*`) and `FORM[].cells`;
  native drum/break/foley lanes untouched. Full-length event/gain parity with
  v2: 5642 events, 0 mismatches. (Extra `cut` slider on Far Voice lets swapped
  sound templates use the part's cutoff.)
- RIG presets expanded in `web/rig-model.js`: grouped presets with badges
  (`native` stock, Kabel worklets `acid303`/`bia` with embedded source
  constants + select params, panel-only WASM `plaits`/`braids`/`buchla259`/
  `morph` with select engine/model params and mono/poly defaults) plus 14
  native `Supersaw`/Plaits-inspired presets. `test:rig` 22/22.
- UI (`web/rig-ui.js`, `web/panel.js`, `web/index.html`, `web/phrase-parse.js`):
  hybrid Form matrix (native part rows + overlay rows, native/overlay patterns
  strip), grouped preset picker in TONE Voices strip (chips for native parts +
  overlay oscillators/modules, `+` add), TONE sound-template select injected on
  native part cards (even vol-only cards), select params rendered as `<select>`,
  Timeline/Form shared selection, Timeline click opens `#hybridSectionPop`
  (section meta/order/split/+after/remove + per-section pattern cells +
  native values), matrix column header sync; `rigOverlayPhrase` added to phrase
  scanner. Headless browser probes: v3 loads with hybrid rows/voices/sound
  selects; timeline popup edits section/cells; add overlay oscillator via TONE
  `+` edits code; sound swap works; section add/rename/split/remove syncs
  Timeline + Form; pure RIG `new-track.js` still works with acid303/plaits
  presets and select params; no console errors.
- Next: docs/help updated; commit/push/deploy pending.


### Phase 7 — auto code-only rows, dynamic sound knobs, labels, overlay-only ✅ (2026-12-23)

- Form matrix auto-locks code-only native keys from `FORM[].values` that are
  not in `PARTS`/overlay (`codeOnlyRows`, gray `🔒 code` rows with no selects;
  no AI/user flags needed). Cell labels clarified to `inherit · P_X` /
  `override · P_X` (lime border) / `— rest` in matrix and section popup.
- `SOUND_PARAMS` manifest (`{ sound: { param: [def,min,max,step] } }`):
  `setPartSound` rewrites the native instrument leaf in `writeHybrid` so TONE
  knobs change with the template (e.g. reese drive disappears / detune appears,
  morph appears for beast_fm); `vol` preserved, others reset to defaults;
  templates without manifest keep old params. Ironwood v3 templates updated
  (acid303_native uses drive, supersaw_pad uses detune, fm_bell uses morph) with
  full v2 parity preserved (5642 events, gain sum 2627.414).
- Overlay-only mode (`parseHybrid` without FORM): derives read-only sections
  from literal `TIMELINE` or plain `arrange` via `parseArrangeTrack`; Form
  panel shows overlay rows + locked native keys; overlay cells/mods persist in
  `RIG_OVERLAY.cells`/`mods` keyed by section name; only the managed region is
  appended/replaced, native code untouched; no FORM added; popup disabled.
  152/244 tracks parsed overlay-only (only computed-helper carousel TIMELINE
  unsupported), 20 hybrid-normal. Tests `test:hybrid` 10/10.
- Headless probes: v3 shows 9 code-only rows (`kick..bed`), inherit/override
  labels, sound swap changes TONE labels (`drive` → `detune` after reese →
  supersaw_pad); old `bigbeat/01-acid-breaks.js` overlay-only adds saw overlay,
  sets rest cell, no console errors. No lingering probe Chrome.


### Phase 8 — editable drum machine in the phrase sequencer ✅ (2026-12-23)

- Pure `web/drum-model.js`: `defaultDrumKit()` (kick/snare/hat/clap/tom/perc,
  RolandTR909 samples, sliders vol/cut(min 50)/decay/pan), token grammar
  `~ x X o`, `scanDrumPhrases` for `const DP1 = drumPhrase({ inst: ['…'] })`,
  `formatDrumPhrase`, pattern/kit normalization, source kit-slider sync
  (`syncKitParamsFromSource`), model ops (`addDrums`, `removeDrums`,
  `setDrumCell`, `setDrumsDefaultPattern`, `addDrumPattern`,
  `duplicateDrumPattern`, `removeDrumPattern`, `setDrumInstrumentSound/Bank`)
  and native lane compiler (`compileDrumLanes`: sample+bank+`.struct(drumHits)+
  .velocity(drumVelocity)+.lpf/.release/.pan/.gain`, `arrange` spans for
  rest/override sections, silent kit rows skipped).
- Hybrid/overlay integration: `RIG_OVERLAY.drums`, `DP*` constants, helpers
  `drumPhrase`/`drumHits`/`drumVelocity`, `drumKit` group in
  `rigOverlayInstruments`, slider values re-read on parse; same cell key
  `drums` in `FORM`/`RIG_OVERLAY.cells`; overlay-only legacy tracks get drums
  without FORM and restore byte-for-byte when removed. Pure RIG integration:
  `RIG.drums`, generated constants/kit group/lanes, round-trip parse.
- UI: `+ DRUMS` button (Form toolbar), drum row in matrix (name/default select,
  per-section inherit/rest/override + `+ new pattern…`, `▦` edit), pattern
  chips (`DP* · drums · Nb`, duplicate/delete), Timeline popup drum row,
  Voices strip chip, TONE cards `drumKit.<inst>` with slider knobs +
  injected `sample`/`bank` selects.
- Phrase editor drum mode: `#phrasePop.drum-mode` step grid (kit rows × steps),
  click toggles hit, shift-click cycles accent/ghost, drag paints/erases,
  bars input 1–8, bar clear/copy/paste/dup/undo/redo, playhead, draft and
  Apply (rewrites `drumPhrase` constant via `formatDrumPhrase` after rescan).
- Tests: `test:drums` 7/7, `test:hybrid` 20/20 (incl. hybrid/overlay drum
  tests), `test:rig` 23/23, `test:phrase` 20/20. Headless probes: v3 add
  drums/grid 6×16/toggle+apply/TONE sample swap; `bigbeat/01-acid-breaks.js`
  overlay-only add/apply/note-switch/remove restores; `new-track.js` pure RIG
  add, 2-bar apply, note/drum mode switch, undo; no console errors.


### Phase 9 — PERC manifest, pattern-instruments & Symphony map ✅ (2026-12-23)

- Modular additions: `web/perc-patterns.js` (`glassHat`, `ghostWood`,
  `foleyBed` + `plan*` + params + `makePercPatterns`, registered in panel
  evalScope, `panel-helpers.mjs`, `COMPLEX_INSTRUMENTS`/`HELPER_INSTRUMENTS`),
  `web/perc-model.js` (PERC manifest parser, activity collector, phase section
  picker, voice knob/code helpers), `web/perc-ui.js` (static canvas map +
  phase view + inspector, ResizeObserver single rAF, no animation loop).
- Ironwood v3 declares `const PERC` (3 groups, 9 voices with gates/labels/
  engines/cycles), adds macro sliders `dens/fill/spread/room` to ghost/hat/bed
  instrument cards and replaces those 3 lane bodies with helper calls inside
  `scene()`. Defaults preserve percussion counts/gains exactly over 24 bars
  (bed uses per-layer density/fill so time-0 gravel/gust events stay intact).
- Symphony panel under Timeline: one static canvas (map of all voices × bars
  from actual `queryArc` events per section, phase ticks for peak section),
  grouped voice chips, inspector with M/S (existing mute/solo state + mixer
  sync), gate chips, live sliders (`queueKnob`), open-code jump. Headless probe:
  9 voices, 96 bars/4489 hits, canvas 1172×360, paint count stable after idle,
  selection/phase click repaints once, M/S syncs mixer, slider writes code,
  add-complex insertion of Ghost Wood works; no console errors. Tests:
  `test:perc` 4/4, `test:rig` 23/23, `test:hybrid` 20/20, `test:phrase` 20/20,
  `test:arrange` 6/6; v3 verify/arc/gains/cpu exit 0.


### Phase 10 — unified VOICES + merged SOUNDS ✅ (2026-12-23)

- `web/voice-manifest.js`: parses `const VOICES = { groups, voices }` with
  defaults (group from inst prefix, label=inst, gate=id, name from labels),
  source formatter (`formatVoices`), validation (`validateVoicesManifest`).
- Ironwood v3 migrated: one VOICES manifest lists all 16 voices (Kit/Breaks/
  Foley/Low/Harmony), PARTS/PERC removed; `SOUNDS` entries now own `params`
  and `render`; `SOUND_PARAMS` removed. Scene lane calls `SOUNDS[...].render`;
  defaults preserve exact percussion parity.
- `hybrid-model.js`: derives editable `parts` from VOICES entries with
  sound/pattern; writes VOICES via `formatVoices`; sound swap uses
  `SOUNDS[name].params`; voices expose all 16 for validation; overlay/drum
  machine/RIG untouched.
- Symphony (`web/perc-ui.js` + `perc-model.js`): reads VOICES, shows all 16
  voices with group filter (`all/Kit/Breaks/Foley/Low/Harmony`), labels from
  panel instrument names; phase selector/timeline sync kept; tonal voices show
  sound/pattern info in inspector. Headless probe: 16 voices, filter Low (3)/
  Harmony (4), canvas height adapts, Form still 7 parts/9 code rows, sound
  swap rewrites VOICES + instrument leaf (`detune`), evalError null.
- Tests: `test:perc` 4/4, `test:hybrid` 20/20, v3 verify/arc/gains/cpu exit 0.
