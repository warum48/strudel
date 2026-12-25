# Playback pause on panel edits / Ctrl+Enter (RMS mix preview)

Diagnosed and fixed 2026-12-26. Reproduction track: `tracks/_selected/01-mekong-sunrise.js`
(45.9 KB, 38 TONE groups, 117 knobs, 142 bars) loaded in headless Chromium over CDP.
This is a **panel** performance bug, not a Strudel bug and not a track bug.

## Symptoms (reported by Vadim)

> «когда я добавляю фильтры, меняю фильтры, добавляю драмку, меняю ноту в драмке
> и жму эплай — при всех этих действиях есть пауза в проигрывания».
> Then: «контрл-энтер в кодмиррор тоже дает просадку — наверное у нас тяжелый просто УИ».

The second sentence is the key clue: **Ctrl+Enter dips too**. So it is not specific
to panel actions — every full `evaluate()` stalls.

## Root cause — where to look first

All panel edits converge on `mirror.evaluate()` → `repl.evaluate()` (the exact same
path as Ctrl+Enter in `@strudel/codemirror`):

| Action | Call site |
|---|---|
| FX add / remove | `web/panel.js` `commitPanelFx(..., delay: 0)` → `mirror.evaluate()` |
| FX slider | `commitPanelFx(next)` (350 ms debounce) → `mirror.evaluate()` |
| +DRUMS / FORM edit | `web/rig-ui.js:112` `commit()` → full `editor.dispatch` → `mirror.evaluate()` |
| Drum grid Apply | `web/drums.js` `dgApplyChanges()` → `getMirror().evaluate()` |
| Timeline / automation | `web/panel.js:4815` `commitAutomationChange()`, `applyTimeline()` |

`mirror.evaluate()` calls `beforeEval`, `xt && q()` (resets `.p()` registry),
transpiles, `scheduler.setPattern`, then `afterEval`
(`web/panel.js:8631`) → `buildKnobs()` → `renderTimeline()` (`4376`) →
**`scheduleMixPreview()` (`4323`)**.

**The culprit was `scheduleMixPreview()` + `stepRms()` (`web/panel.js:4258`).**
It draws the RMS histogram in the timeline (`.tl-mix`). For each section it did
`n = Math.round(sec.length * 4)` quarter-bar bins, and called
`pat.queryArc(c0, c1)` **once per bin** — all bins of a section synchronously in
one `step()` loop. On a long track that is ~320–568 full-pattern `queryArc` calls,
each ~15 ms on this heavy pattern = **~5 s of main-thread work on every single eval**.

Why that becomes an audible pause: the Strudel scheduler `wh`
(`web/vendor/strudel.js`, `class wh`, ~line 473000) runs on `setInterval` with
latency 100 ms and literally does:

```js
if (u < f) { console.log("skip query: too late"); return }
```

Any main-thread stall longer than ~150 ms makes the scheduler drop a whole query
window → those haps never fire → audible gap.

## How it was measured (reusable procedure)

Fresh headless Chromium profile, `Network.setCacheDisabled`, CDP `Runtime.evaluate`
+ `Profiler` + a hook on `Pattern.prototype.queryArc`. Trap: enabling
`Runtime.consoleAPICalled` while `skip query: too late` floods the console
**inflates the numbers** — do not capture console during timing. Also append
`\n// probe tail\nsilence\n` to this track's source before eval so the transpiler's
last-expression check passes (`unexpected ast format without body expression`).

Three-phase split of one `evaluate()` (before fix):

| Phase | ms |
|---|---|
| `beforeEval` + transpile + pattern build | ~7163 |
| `setPattern` | 0 |
| `afterEval` (UI rebuild) | ~680 |

Transpiler `dW` alone = 12 ms; generated-code `Qq` = 2 ms. Hooking `queryArc`
attributed **~95% of evaluate time (343 calls, ~21 ms each)** to pattern queries.
By stack: 320 calls from `stepRms`/`scheduleMixPreview`/`renderTimeline`/`buildKnobs`
→ ~5.2 s of 7.4 s. So the "heavy UI" was **one decorative RMS histogram**, not
knobs, not FORM, not the transpiler, not the audio engine.

## The fix (in `web/panel.js`)

`scheduleMixPreview()` still uses `stepRms()` unchanged, but:
- flatten all sections into a `bins[]` list of `{ env, k, c0, c1 }`;
- process a few bins per `setTimeout(step, 0)` tick within a **30 ms budget**
  (`while (bi < bins.length && (bi === 0 || performance.now() - start < 30))`);
- keep the existing `token !== mixPreviewToken` cancellation so a new eval aborts
  an in-flight preview.

Result on the 142-bar track: `evaluate()` 7.4 s → ~0.8–3 s; no single main-thread
block from the preview (one `queryArc` ~15–56 ms, longtasks capped ~50–130 ms);
0 console errors; histogram still paints all bars (576/576).

### Tried and reverted (do not repeat)

- **One big `queryArc(S, E)` per section + local bin distribution**: ~500–1000 ms
  *per call* on this pattern — same total work, worse single blocking chunk.
- **`sig` guard + 150 ms start delay** to avoid token cancellation from repaints:
  broke repaint in probes; unnecessary because `timelineTick()` does not call
  `renderTimeline()` every tick.

## Checklist for future AI — "there is a pause when editing / on Ctrl+Enter"

1. **Do not blame the audio engine or the transpiler first.** Measure. In this
   codebase `dW` (transpile) was 12 ms; the pause was synchronous `queryArc` in
   the panel's `afterEval`.
2. Profile `mirror.evaluate()` with a `queryArc` hook grouped by call stack —
   that immediately names the offending panel feature.
3. Beware **any panel work that calls `pat.queryArc` over the whole arrangement**
   synchronously inside `afterEval` / `buildKnobs` / `renderTimeline`. The RMS
   mix preview (`scheduleMixPreview`/`stepRms`) is the known one; the Symphony
   map (`web/perc-ui.js`, `web/perc-model.js`) also uses `queryArc` once per
   section, cached by source/version — check it too if a similar stall returns.
4. Keep the Strudel scheduler's 100 ms latency in mind: **no synchronous main-thread
   chunk > ~30–50 ms** during eval. Time-slice with `setTimeout(step, 0)` and a
   `performance.now()` budget, and cancel via a token on new eval.
5. CDP gotchas: fresh profile, cache disabled, never capture console while timing
   (`skip query: too late` flood), always `proc.kill('SIGKILL')` in `finally` and
   close all browser tabs (Vadim explicitly asks for this).

Related: `docs/pitfalls.en.md` (Rule #2 CPU first), `docs/PANEL.md` → "Known panel gotchas".
