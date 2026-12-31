# Phrase editor

`web/phrase.js` is the facade: `initPhraseEditor`, `openPhraseByName`, `scanPhrases`.
`panel.js` / `rig-ui.js` only use those three. The facade is also the only
place that binds the editor to the generator brain (`/web/gen/`).

## State and wiring

- `state.js` — one shared mutable `S`, `PH_*` constants, `phGridKey`, `phBarCount`,
  `phEdits`, `phLastByKind`, `phScanDoc`.
- `bind.js` — at load time `Object.assign(S.fn, ...allModules)` registers the
  cross-module function table. Every module imports only `./state.js` plus
  `/web/*`, so the local import graph is a DAG (0 cycles).

## Module map

| File | Role |
| --- | --- |
| `popup.js` | window markup, button bindings, open/close, playhead |
| `geometry.js` | load/save window geometry, drag, place, fit, center scroll |
| `load.js` | `phLoad`, `phRebuildSelect`, `phSetMode`, `phSyncModes`, `phTick` |
| `drafts.js` | working bars, drafts in `localStorage`, dirty-bar checks |
| `history.js` | undo / redo stacks |
| `bars.js` | clear / copy / paste / dup bar, pager |
| `modes.js` | `MODES`, `modeFor`, `curMode` |
| `mode-notes.js` | notes mode object |
| `mode-drums.js` | drums mode object |
| `grid.js` | shared step-grid header (`buildGridHead`, `visibleBars`) |
| `notes-view.js` | note grid render, voice badge, layer tools |
| `notes-pointer.js` | pointer drag / stretch / preview |
| `notes-model.js` | pure note placement, layers, chords |
| `drums-view.js` | drum grid render, drag, velocity |
| `drum-picker.js` | drum kit variant picker (rig / hybrid) |
| `apply.js` | `phApply` dispatcher, `phApplyNotes`, `phApplyDrums`, `phWriteDrumsToEditor` |

## Mode interface

`modes.js` picks a mode from the selected phrase (`kind === 'drums'` → drums,
else notes). Both `mode-notes.js` and `mode-drums.js` expose the same shape:

```
id, title, isDrumGrid, lanes, matches(phrase)
meta(p), barCount(), sourceKey()
saveWorking(), isLocked(i), canApply(), dirtyBars()
readDraft(draft), draftPayload(), snapshot(), restore(snap, label)
pasteAvailable(), ensureWorking(), load(name, prevName)
clearBar(i), copyBar(i), pasteBar(i), dupBar(i)
defaultHeight(h), renderVoiceBadge(), renderLayerTools()
setGrid(value), setBarCount(n), apply(), random
```

`notes.lanes` is an empty `[]` slot reserved for upcoming bass lanes; bass
lanes are not implemented yet. Shell modules delegate mode-specific branches
to `S.fn.curMode()`; `phIsDrums` is gone.

## Generator brain

`web/gen/note-gen.js` (pure melodic bar generators, `rhythmMask` instead of
Euclidean), `web/gen/drum-gen.js` (BPM-driven drum grooves, `phBpmFromSource`),
`web/gen/gen-panel.js` (settings panel + A/B pair + random). The brain imports
nothing from `web/phrase/`; the facade gives it exactly `getContext()` and
`insertBars(items, status, err)`. Locked (multi-layer) bars and bars shorter
than 4 steps are skipped.

## Tests

- `npm run test:phrase` — `phrase-parse`, `phrase-gen`, and the headless
  `phrase-ui` test (Playwright + Chrome; skips cleanly without Playwright).
- `npm run test:drums` — drum model + extracted drum generator.
