# Header UI cleanup + timeline pause

Status: done (2026-12-20).

## Goal
Polish the top UI: move the theme selector and the CODE inspector into the code
panel header, flatten every header control to one compact height, cap the track
title, and add a working pause to the timeline transport.

## Steps
- [x] `web/index.html`: `#theme` and `#tools` (CODE export/import + file input)
  moved from `header` into `#right .bar`.
- [x] Header controls unified at 22 px (`header button, header a.help,
  header select`), hamburger / help / player / arrows flattened; `.menu-btn`
  and arrow paddings adjusted. Code-bar theme select aligned with the bar.
- [x] `#title` is always capped at 30 characters + `…` in `setHeaderTitle()`
  (`web/panel.js`, used by track info, player and shared-track paths); the CSS
  ellipsis still handles narrow widths.
- [x] Timeline gets `#pause` next to play: `scheduler.pause()` freezes the
  clock; PLAY resumes with `scheduler.start()` instead of re-evaluating. Stop
  clears the paused state.
- [x] `docs/PANEL.md` updated (editor-bar tools, PLAY / PAUSE / STOP).
- [x] Headless probe: theme and tools live in the code bar (not the header),
  all visible header buttons are 22 px, the long title renders as 30 chars +
  `…`, pause sets `scheduler.started = false` and status `paused`, play resumes
  it, no console errors.

## Notes
- Pause uses the Strudel cyclist clock, so the pattern and playhead position are
  kept; a later Ctrl+Enter still re-evaluates and restarts as before.
