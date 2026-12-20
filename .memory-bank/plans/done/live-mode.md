# LIVE / STATIC layout switch

Status: done (2026-12-20).

## Goal
A header switch between the classic studio layout (STATIC) and a
performance-focused layout (LIVE) that maximizes room for instruments and
knobs, with the code editor as an overlay.

## Steps
- [x] Custom sliding switch `#uiMode` in the header (round knob on a track,
  `role="switch"`, LIVE / STATIC label), persisted in
  `localStorage['strudex:uiMode']`.
- [x] LIVE: `main` becomes `var(--mix-w) + 3 x minmax(var(--tone-w), 1fr)` -
  three equal TONE stacks, each with its own ADD COMPLEX INSTRUMENT button and
  list; the first stack keeps switches/scenes and the flyout bar.
- [x] `stackOfGroup` decides which TONE stack renders a group; adding an
  instrument from stack N assigns its helper group to stack N before the
  re-evaluation, so controls land visually in that stack.
- [x] `#right` becomes a fixed code overlay in LIVE: hidden until the header
  CODE button opens it, width 66vw (100vw on small screens), resizable from
  its left edge (`#codeResize`, persisted in `strudex:codeW`), closed only by
  its × button, with the theme selector and CODE export/import inside.
- [x] Tensions and Automation are hidden by default in LIVE; two checkboxes in
  the timeline summary toggle them (`force-show`), while their own collapse
  (`open`) still works as before. The checkboxes are hidden in STATIC.
- [x] STATIC keeps the classic layout; the CODE section stays in the editor
  bar.
- [x] `docs/PANEL.md` updated.
- [x] Instrument groups are draggable by their summary between the three TONE
  stacks and reorderable inside a stack (HTML5 drag & drop, insertion line,
  `stackOrder` per stack). Switching LIVE -> STATIC keeps the live order and
  puts stacks 2 and 3 after stack 1; switching back restores the saved live
  layout.
- [x] Headless probe at 1440x900: switch flips modes, three TONE stacks are
  equal width, code overlay hidden/shown, left-edge drag widens it, × closes,
  automation checkbox works, an instrument added from stack 2 lands in
  `#tonelist2` and not in stack 1, switching back restores the static layout,
  no console errors.

## Notes
- Stack assignment is per session (not persisted); a re-evaluation keeps it,
  a page reload resets everything to stack 1.
- On screens below 900 px the panel stays a single column (the TONE stacks
  stack vertically) and the code overlay is full width.
