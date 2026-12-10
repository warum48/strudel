# Checklist

## Active
- 🔄 Phrase editor v2 — plan: `plans/phrase-editor.md`
  - ✅ P0.1 accept one outer `[...]` + wrapper-preserving Apply + parser tests
  - ✅ P0.2 preserve per-bar step lengths; auto grid + explicit re-grid
  - ✅ P1.1 event delegation + in-place cell updates
  - ✅ P1.2 bar window/pages (4 bars, prev/next)
  - ✅ P2.1 drag-paint, bar select, clear/copy/paste/dup, in-memory undo/redo
  - ✅ P2.2 dirty-bar markers, "N changed", localStorage drafts, close warning
  - ✅ P2.3a note preview (short reference tone, toggle persisted)
  - ⬜ P2.3b playhead + auto-follow, top scroll/minimap, zoom
  - ✅ P2.4a unsupported reason in select tooltip + popup
  - ✅ P2.4b select filter, bar counts, tooltip with steps/reason
  - ⬜ P2.4c group "Other" inference/sorting
  - ✅ P3a whole-step durations (`@n` parse/serialize, hold blocks, `len`)
  - ⬜ P3b short notes (<1 step) and micro-grid offsets (deferred until after
    P0–P2; recorded in the plan)

## Deferred / Backlog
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
