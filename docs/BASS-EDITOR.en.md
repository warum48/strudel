# Bass Editor / Fat Bass integration plan

Source drop: `incoming/bass_editor/`. Installed so far:

- `web/bass-editor.html` — the new standalone bass editor (replaces the first,
  Russian-language committed version). Self-contained: embeds the compiled
  `fat.wasm` as base64 and a `fat-bass` AudioWorkletProcessor.
- `instruments/wasm/fatbass/fat.c`, `build.sh` — C source and build script
  (`python3 -m ziglang cc -target wasm32-wasi -O3 -mexec-model=reactor -s -o fat.wasm fat.c`).
- `docs/PHRASE-REFACTOR.md` — the phrase-editor refactor plan (5 stages,
  one commit each, stage 1 = UI test).

## What is new in the bass editor

- Notes are draggable; dragging past the last cell of a note changes its length.
- `Ctrl+Z` undo, `Space` play/stop, copy bar 1 → 2, redo, slide toggle.
- **Slide**: smooth glide into a note (WASM engine only).
- **Playhead** synced from the WASM step transport (WASM engine only).
- 4 sound presets (Heavy wob, Growl, Wide reese, Clean table), save/load the
  pattern to a JSON file, drawable LFO shape (WASM only).
- The upper mid layer now mostly bypasses the distortion to remove grit.

Verified by the author in a headless browser: note move, undo, copy, playhead
and starting both engines. **Not** checked by ear: the sound after the grit fix,
and the 4 presets.

## Open question: connecting Fat Bass to Strudel tracks

`fat.c` is currently **one mono instance with its own step transport and OTT
inside**. `AGENTS.md` requires a bounded per-note instance pool from
`web/strudex-voices.js` for voices used in Strudel tracks (Chrome caps live
WASM instances per page at ~124); so the plan recorded at the end of
`docs/PHRASE-REFACTOR.md` §5 was to split the voice `s('fatbass')` from the OTT
effect on the bus.

That split was originally done to avoid clicks. **Vadim is unsure the split is
needed here** — if the single mono instance with its own transport does not
click in practice, keep it as one instrument and revisit only if clicks or the
instance limit show up. Do not split preemptively.

## Sequencing

1. Phrase-editor refactor first (`docs/PHRASE-REFACTOR.md`), stage 1 (UI test)
   before any moves so there is a regression net.
2. Then wire Fat Bass as a phrase/lane mode or complex instrument, deciding the
   voice/OTT split from an actual click + CPU test, not from the doc alone.
