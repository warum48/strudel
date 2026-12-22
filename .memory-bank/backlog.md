# Backlog

## Ideas

### I-006 — Phrase editor grid performance (DOM cells vs canvas) [MED, IDEA, 2026-12-22]

**Why:** the phrase roll builds one `<button>` per (bar × step × pitch row).
Measured on a 1-step phrase: 144 buttons, full re-render 37.6 ms, undo 32.4 ms
(headless Chrome). A 16-step phrase is ~2300 buttons and was not measured yet
(the environment kept restarting). Full renders happen on layer switch, Apply,
load, undo and re-grid; ordinary note edits are already targeted.

**Current facts (do not regress):**
- listeners are delegated: 2 on `#phBody` (click, pointerdown) plus temporary
  pointermove/pointerup during a drag; not one per cell;
- edits repaint only the affected columns (`phPaintColumn`);
- the playhead is one rAF loop that touches the DOM only when the step changes
  (4 updates in 2 s measured) - it is not the cost.

**Options, in order:**
1. **Measure first** (project rule): instrument `phRenderGrid` (cell count,
   ms), test 1/8/16-step phrases and 1/4 bars. No optimization without numbers.
2. **Reuse the matrix between renders** and update cells/classes in place
   instead of `innerHTML = ''` + rebuild, and paint only the cells whose state
   changed. Smallest change, keeps a11y/focus. (The cell count per render is
   fixed by the window, so the nodes can be allocated once.)
2b. **Page by a step budget, not by 4 bars**: the pager currently shows up to
   four bars, so four 32-step bars are 4608 cells. If a page holds ~32 columns
   total (regardless of bar count), the hard maximum is 32 × 36 = **1152
   cells** - the number the user expects - and the rest is paging.
3. **Hybrid canvas**: draw the pitch/step background grid on a canvas, keep DOM
   buttons only where notes exist (plus an overlay). Cuts nodes by ~10-30x,
   keeps keyboard access for real notes.
4. **Canvas-only**: cheapest paint, but needs manual hit-testing, hover and
   focus/ARIA - not recommended while the grid must stay keyboard-usable.
5. **Virtualize rows**: limited gain, the view is already 3 octaves (36 rows).

**Answer to "is canvas definitely cheaper?":** no. Canvas is cheaper to paint
but moves hit-testing, focus and accessibility into our code. The certain win
is (2) if the numbers say the rebuild dominates; decide after (1).

**DoD:** numbers recorded in the plan; a 16-step, 4-bar phrase renders without
a visible hitch (target < 16 ms for a full render); layer switch, undo and
playhead still correct; no a11y regression.

### I-005 — Arrange migration — make native `arrange` the arrangement [HIGH, PROPOSED, 2026-12-11]

**Why:** `TIMELINE` is a value/gate layer, not an arrangement; it duplicates
the form, keeps phrase phase global and evaluates all lanes. Full analysis:
`notes/2026-12-11_arrange-vs-timeline.md`.

**Target:** native `arrange` as the single structure. No `TIMELINE`/values
table in migrated tracks; section levels become per-control `AUTOMATION` lanes
(absolute or step) or baked gains. Lanes get `off: true`; the panel toggle
writes it and re-evaluates. HOLD/seek/section editor for `arrange` deferred.
Plan: `plans/arrange-migration.md`.

**Open questions:** step/hold interpolation for discrete section levels,
`AUTOMATION` section anchors, HOLD seek-loop, Tensions/BAKE with arrange.

### I-004 — Phrase editor P3b: short notes + micro-grid [MED, BACKLOG, 2026-12-11]

**Why:** P3a (whole-step durations, `@n`, hold blocks) is done. Remaining:
notes shorter than one step (<1 grid step) and starts between grid steps
(swing, triplets, micro-grid). Backend-independent (works on phrase strings).

**Scope:** finer per-phrase editor resolution (2×/3×/4×), parse/serialize
fractional `@` weights (e.g. `c3@0.5`), render short notes and off-grid starts,
adaptive page size for the finer grid, tests for round-trip and resampling.

**DoD:** place a note on a half-step; Apply writes and reopens it losslessly;
no regression for whole-step phrases; browser check on a 16-bar phrase.


### I-001 — Floating windows — drag + resize for panel popups [MED, NEW, 2026-11-28]

**Why:** the phrase and section popups use auto placement and a computed size;
a dragged/resized window (especially the pattern grid) would let the user keep
one hand position and see more bars at once.

**Deferred scope (not scheduled):**

- [ ] `web/window.js` — `makeFloating(el, { handle, minW, minH, storeKey })`:
      pointer drag on the header, one corner grip for resize, viewport clamp,
      double-click reset, `localStorage` `{ x, y, w, h }`.
- [ ] Phrase popup pilot: after the first manual drag/resize, stop `phPlace()`
      / `phSize()` from overriding the geometry; auto layout stays the default
      until then. The grid body already scrolls, so resize works naturally.
- [ ] Section popup rollout with the same helper.
- [ ] Mobile (`max-width: 900px`): keep auto/full-width, hide the grip.

**DoD:** a custom size survives re-render (phrase/step change, Apply/evaluate)
and a page reload; the window is clamped to the viewport; double-click on the
header returns to auto layout.

**Notes:** ~80–120 JS lines + CSS. Drag itself is trivial; the real integration
risk is the existing auto-placement (`phPlace` / `phSize`), which must yield once
the user takes control.

### I-002 — Tension arc — measure A/I curves, then draw → generate [MED, IDEA, 2026-12-08]

**Why:** see the form at a glance (build / climax / release per beat/bar), and
the reverse: a human draws the two curves and Strudel code fills events/notes
from them. Full design, formulas, prototype evidence and risks:
`docs/tension-arc.en.md`.

**Deferred scope (not scheduled):**

- [x] `tools/arc.mjs` + `tools/arc-lib.mjs` + `tools/arc-lib.test.mjs` — reuse
      the `verify` loader; per-bar A/I table + sparkline; `--beats`, `--json`,
      `--from/--to/--every`, `--raw-vols`; heuristic `BUILD / DROP / RELAX`.
- [x] Panel: auto-loaded Tensions strip under `#timeline`; collapsible headers;
      compact SVG; `/api/arc` (mtime cache).
- [x] Perf: inline visualizers only while playing; adaptive draw loop; stale
      loops cancelled; visualizations checkbox stops loops.
- [x] Bake: explicit BAKE button + CLI writes stable helpers + a marked
      `// @conduct` block (`CONDUCT`, `arc`, `arcMul`), idempotent replace,
      baseline analysis (strip data before computing), TIMELINE tracks only.
- [ ] Later: silent auto-refresh only for an untouched generated block
      (hash + file + TIMELINE); otherwise show "out of date".
- [ ] Optional: merge AUTOMATION + arc into one lane with simplification; the
      default remains stack (`base × autoAt × arcMul`).
- [ ] Optional canvas curve editor; closed loop (realized vs drawn).

**DoD:** the computed arc reproduces the intended form on Neon Requiem v3 and
Night Cartel v4; drawn curves generate a reproducible pattern; realized vs drawn
divergence is visible.

**Notes:** two axes (Activation, Instability), not one scalar. Symbolic analysis
sees controls, not audio; effects need the optional offline-render route. Bake
decisions and the session record are in `docs/tension-arc.en.md` §9–10: explicit
Bake first, baseline analysis, markers/hash, no silent injection; runtime A/I
signal is not part of the default path.

### I-003 — Hybrid deploy: keep rsync for quick iteration, add a git/tag release path [MED, NEW, 2026-12-10]

**Why:** `tools/deploy-vps.sh` rsyncs the **working tree**, so uncommitted
experiments go live and there is no exact “what is deployed” record. Git-based
deploy gives reproducibility and rollback, while rsync stays useful for fast
content-only iterations. Full deploy notes: `docs/DEPLOY.md`.

**Deferred scope (not scheduled):**

- [ ] `tools/deploy-git.sh`: SSH to the VPS, ensure `/opt/strudel` is a clean
      checkout of `origin/main` (or a tag), `git fetch --prune`,
      `git reset --hard <ref>`, `docker compose up -d --build`, health check.
      Refuse when the VPS tree is dirty or the ref is missing; support `--tag`.
- [ ] VPS access: deploy key / SSH alias; keep `backup/`, `refs/`, `dumps/`,
      `node_modules/` out of git and off the image; do not add secrets.
- [ ] Keep `deploy-vps.sh` for `--sync-only` / quick content edits; document
      the two lanes and when to use which.
- [ ] Optional CI: GitHub Actions on a `deploy` tag or `main` push → run the
      git deploy over SSH (secrets in the repo settings, not in code).
- [ ] Rollback recipe: previous tag/commit + `deploy-git.sh --tag <old>`; note
      that public hosts still serve only `tracks/_selected/`.

**DoD:** deploying a tag reproduces exactly that commit on the VPS; rollback to
the previous tag works; no uncommitted files reach production in the git lane;
health check passes; `docs/DEPLOY.md` describes both modes.

**Notes:** the panel runs in Docker on the VPS with no host Node; content dirs
are bind-mounted. The current rsync lane is intentionally simple — don't remove
it, add the release lane beside it.

## Architectural Decisions (ADR)

## Rejected Ideas
