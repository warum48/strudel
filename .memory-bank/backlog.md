# Backlog

## Ideas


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

## Architectural Decisions (ADR)

## Rejected Ideas
