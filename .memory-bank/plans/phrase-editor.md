# Phrase editor v2 — plan

Status: active · created 2026-12-11
Area: `web/phrase.js`, `web/index.html` (phrase popup CSS), `docs/PANEL.md`
Feature flag: dev-only (`web/features.js`; hidden on the public host)

## Why

The piano-roll phrase editor is usable for short plain phrases, but it is
effectively closed for most of the library and does not scale to long
melodies. Measurements on the current tree:

- 70 tracks declare `phrase()` / `solos()` constants.
- 561 phrase constants in total: 94 supported, 467 `(unsupported)` before
  P0.1; after P0.1: 266 supported, 295 unsupported, 51 editable tracks.
- The only 16-bar phrases (`techno/08`, `09`, `13` — `ACID`) were unsupported;
  after P0.1 they are editable (256 columns, 9 216 cells each). Measured render
  of `ACID` (16 bars, 9 216 buttons): ~133 ms on the dev Mac — one frame budget
  is already gone before any interaction.
- Longest editable phrase before P0.1: 8 bars (`bigbeat/02–04`; `dnb/07`;
  `_selected/00`); after P0.1: 16 bars (`techno/08`, `09`, `13`).

Root causes:

1. `phBarTokens` rejects any `[...]` (`phrase.js:25,105`), while most tracks
   write bars as `'[a2 …]'`.
2. The step count is only 8/16 and comes from the first bar (`phrase.js:187`);
   phrases with 14/15/17 steps are silently resampled (`phResample`,
   `phrase.js:138`) and Apply rewrites the edited bar at the wrong grid.
3. Every click rebuilds the whole table and all per-cell listeners
   (`phToggleStep` → `phRenderGrid`, `phrase.js:275–390`).
4. The grid is `36 pitches × bars × steps`; 16 bars × 16 steps = 9 216
   buttons and ~18.7k DOM nodes. Cell width floors at 14px (`phrase.js:28`),
   so 16 bars ≈ 3.6k px. The horizontal scrollbar sits below 36 rows.
5. No playhead, zoom/pages, undo, copy/paste, drag paint, preview, dirty
   markers or draft persistence.

## Target

Make the editor safe for long phrases (16 bars) and for note durations /
off-grid starts, without changing the track format.

Backend note (2026-12-11): the editor is independent of `TIMELINE` vs native
`arrange`; only the playhead/auto-follow depends on how the phrase is
instantiated. Finish P2.4 and P3 now; defer the playhead until the arrangement
migration decision or implement an isolated audition.

Keep `phrase([...])` / `solos([...])` string arrays as the source of truth.
`m()` already supports `@` weights, so durations and subdivisions can be
serialized as standard mini-notation inside the existing strings.

## Phases

### P0.1 — accept one outer `[...]` pair ✅ (2026-12-11)

- `phBarTokens`: strip exactly one outer `[ … ]`; inner `[ ]` or other accents
  still mark the phrase unsupported.
- `phApply`: write the edited tokens back with the same wrapper.
- Pure helpers extracted to `web/phrase-parse.js`; covered by
  `npm run test:phrase` (brackets, wrapper preservation, accents, scan,
  resample).
- Update `docs/PANEL.md` phrase section.
- Result: 266 supported / 295 unsupported, 51 editable tracks, all three
  16-bar `ACID` phrases editable.
- Acceptance: open `techno/08-dark-acid` → `ACID` is editable; 16 bars render;
  Apply on an untouched bar writes nothing; editing one cell rewrites only that
  bar and keeps `[ … ]`.

### P0.2 — preserve per-bar step lengths ✅ (2026-12-11)

- Auto grid (default) keeps each bar's own token count; no resample on open.
- Steps select: auto + explicit 4/8/12/16; a numeric choice only re-grids the
  working copy until Apply.
- Rendering supports a different column count per bar (bar head colSpan and
  step cells are per bar).
- Apply resets to auto and clears the phrase's working drafts.
- Tests: `barStepsFor` / `resampleForGrid` (auto 14/15, explicit re-grid,
  empty bar); `npm run test:phrase` 6/6.
- Verified in the browser: `SOLO_A` = 16/16/16/16/16/16/16/15; editing bar 8
  changed only bar 8 and kept 15 steps; re-grid 8 then auto restored the
  original lengths.
- Acceptance: met.

### P1.1 — event delegation + in-place updates ✅ (2026-12-11)

- One delegated click listener on `#phBody`; cells carry
  `data-bar`/`data-step`/`data-midi`.
- Toggling updates only the affected bar+step column (at most 36 buttons) and
  `phWorkingBars`; the table is not rebuilt.
- Full render only on phrase/grid/octave/page change.
- Measured: 500 clicks on an 8-bar grid = 47 ms total (~0.09 ms/click), table
  node identity unchanged; replacing a pitch leaves exactly one `.on` in the
  column; Apply still rewrites only the changed bar.
- Acceptance: met.

### P1.2 — bar window / pages ✅ (2026-12-11)

- The grid renders up to 4 bars at once; `‹ / ›` with a `1–4 / 16` label page
  through longer phrases. Prev/next disable at the ends; the pager hides for
  ≤4 bars. Bar numbers stay global.
- 16 bars → 4 pages × 2 304 cells. Measured open of the 16-bar ACID phrase:
  ~47 ms (was ~133 ms / 9 216 cells), page heads 1–4 → 13–16; editing on page 4
  writes global bar 13 only; Apply resets to page 1.
- Acceptance: met.

### P2 — workflow (in progress)

- ✅ Drag-to-paint (draw from empty, erase from filled), bar selection,
  clear/copy/paste/dup, in-memory undo/redo with buttons + Ctrl/Cmd+Z.
  Verified in the browser: drag across 3 cells paints them, undo/redo restores,
  clear/undo restores the bar, keyboard undo works.
- ✅ Draft persistence in `localStorage` (`strudex:phraseDrafts` keyed by
  track + phrase, invalidated by the phrase source), dirty-bar dots +
  `N changed` counter, `draft restored` on reopen, and a close confirmation.
  Verified: toggle → draft stored; reload → `ab4` restored, 1 bar dirty;
  Apply → draft removed and 0 dirty.
- ✅ Note preview: a `preview` checkbox (localStorage preference) plays a short
  triangle reference tone on placement/drag, using the studio AudioContext or a
  lazy local one.
- ⬜ Playhead highlight and auto-follow across bar pages.
- ⬜ Top horizontal scrollbar / minimap; zoom/fit (cell 6–24px).
- ⬜ Revert bar/phrase action (dirty markers exist).
- ✅ Unsupported reason: `bar N: mini-notation accents` or
  `bar N: non-note token "x"` in the select tooltip and the popup message.
- ✅ Select filter + bar count in option labels + bar/step/reason tooltip.
  Grouping is still prefix-based (`Other` for R1..R12 etc.).
- ⬜ Infer groups from lanes / sort or search "Other".

### P3 — durations, short notes and micro-grid (P3a done; P3b → backlog I-004)

P3a (2026-12-11): whole-step durations are implemented. `barTokens` expands
`note@n` / `~@n` into per-step tokens (`-` = sustain), the grid renders the
hold block, `len` sets 1–8 steps on placement, clicking a hold clears the whole
note, and Apply serializes back to `@n` while preserving the outer `[ ]`.
Round-trip tests cover parse/serialize; resampling drops sustains instead of
turning them into notes.

P3b is moved to backlog **I-004** (short notes <1 step + micro-grid offsets).
Design notes:
This phase covers three related but separate things:

1. **Note lengths** — a note lasting several steps.
2. **Short notes** — a note shorter than one grid step (e.g. a 1/32 on a
   16-step bar, staccato). Options: fractional `@` weights such as
   `c3@0.5`, or a finer resolution (32/96). Fractional weights are valid
   Strudel but the editor parser rejects them today; the editor needs
   sub-step rendering and snapping rules.
3. **Micro-grid offsets** — a start between the selected grid steps (swing,
   2/3 of a beat, microtiming). Use rational resolutions (48/96) or fractional
   rests (`~@0.5`); truly arbitrary float offsets are a separate structured
   event model with `.late()`/nudge, also deferred.

Goal: notes that last several steps and start off the current step grid.

**Format.** Extend the internal bar model to events:

```
{ start: tick, len: ticks, note: 'c3' }   // ticks per bar = resolution
```

Parse/serialize the existing string via a constrained mini-notation subset:

- rest: `~`, note: `c3`, weight: `note@n` / `~@n`;
- one outer `[ … ]` wrapper;
- reject `* / , < >` and nested groups until the parser supports them.

A bar is serialized compactly by run-length: rests as `~@n`, notes as
`note@len` when `len > 1`, e.g. `~@2 c3@3 ~@1 …`. This stays valid Strudel
mini-notation and plays identically in stock strudel.cc.

**Grid.** Resolution per bar in steps: 16 (16ths), 32 (32nds), 48 (triplets),
96 (fine/off-grid). "Second half of a beat" is already on a 16-step bar
(beat = 4 steps); 32/48/96 cover 32nds, triplets and swing. For finer than
the chosen grid, snap or reject.

**UI.** Notes become blocks spanning columns (`grid-column: span len`).
Click empty cell = add with the last length; drag right edge = length; drag
body = start; double-click = delete. Keep the grid monophonic for now.

**Complexity.** Medium: parser/serializer + block rendering + resize. Do it
after P0/P1 (the window/virtualization is a prerequisite for 48/96 grids).
True non-quantized microtiming (arbitrary float offsets) is a separate,
larger model (structured events + `.late()`); not planned now.

**Acceptance.** Round-trip a phrase with `@` weights; edit length/start;
Apply; verify `verify`/`arc` and playback; no loss on untouched bars.
Short notes and micro-grid offsets get their own acceptance once the
resolution/sub-step UX is decided.

## Test plan

- Pure round-trip tests for bar parse/serialize (brackets, rests, `@`,
  resolutions) once the parser is extracted.
- A synthetic 16-bar plain phrase fixture for render/perf checks.
- Browser: `techno/08-dark-acid` ACID (16 bars), `bigbeat/04` SOLO_D (17
  steps), `_selected/00` (8 bars), `bigbeat/05` (4 bars).
- Gates after code changes: `npm run verify` / `npm run arc` for touched
  tracks are unaffected (editor-only), but keep `node --check` clean.

## Non-goals

- Polyphony/chords in the piano roll (phrases are monophonic).
- Rewriting the phrase string format or migrating tracks.
- Shipping the editor to prod before P0/P1 are done (feature flag stays off).
