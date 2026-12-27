# Backlog

## Ideas

### I-009 — Native DAW plugin (AUv2 / VST3 / CLAP): generative composer, lower CPU ceiling [HIGH, IDEA, 2026-12-27]

**Why:** two real pains from Vadim — (1) long-running tracks **degrade over time**
("со временем начинает тормозить"), (2) the browser engine is not taken
seriously as an instrument in a DAW. Goal: raise the performance ceiling and
become a first-class, automatable generator inside GarageBand / Ableton /
Bitwig / Waveform. **Not** a playable MIDI synth: the essence is a *generative
composer* that emits events and plays fully composed AI-made tracks; reducing
it to MIDI misses the point. No code written yet — full discussion record in
`.workbuddy-ai/memory/2026-12-27.md`.

**Desired UX:** pick/check tracks & instruments inside the plugin's own UI;
"export to DAW" style toggle exposes that generator's named parameters for
DAW automation (Vadim draws yellow automation curves with points in GarageBand).

**Verified facts (engine — read from source, do not re-guess):**
- Audio runtime is 100% browser Web Audio. Boot `web/panel.js:8771`,
  `wa.superdough` at `:5336`; superdough lives only in the minified
  `web/vendor/strudel.js`, no source in repo. No native audio host / JUCE /
  CoreAudio / Electron anywhere (only Swift is `tools/video-probes/ocr.swift`).
- `new Function("time","nodes",...,this.src)` → `genSample` is **Kabel only**
  (`generic-processor`, JIT per note, NO pool — `Qs()` in superdough `Bd` when
  `workletSrc !== undefined`). `compileKabel` bakes `pat[n]`/`sFreq`/`sGate`
  into a unique `src` per note → nothing to cache.
- Native superdough ALSO creates `new AudioWorkletNode` (supersaw, wavetable,
  ladder, phase-vocoder, transient, crush, distort…) but **pools them** via
  `Xd`/`hy` WeakRef pool + `$ne` (`currentTime < end + 0.45`). Its `Function(...)`
  calls are the transpiler/REPL at evaluate time, not per-note DSP.
- Per-note WASM voices (`web/strudex-voices.js:69`, braids/buchla259/morph)
  allocate a fresh `AudioWorkletNode` + `WebAssembly.Instance` per note, no pool.
- So the growth culprits = Kabel `generic-processor` + WASM per-note; native
  superdough is already pooled. **Measure before porting** (count live
  AudioWorkletNode / graph nodes over 10–15 min of playback).

**Reusable IP:**
- `instruments/wasm/strudex-wasm/src/` ≈ 17 kLOC freestanding C/C++, 20 modules,
  ABI `in_ptr/out_ptr/mod_ptr/process(n)` in `common.h:54-59`, built for
  wasm32-wasi by `build.sh` (Zig clang) → retarget native with flag changes,
  no WASM VM needed.
- `@strudel/core` pure JS patterns → embed in **QuickJS** (cross-platform; avoids
  Apple-only JavaScriptCore). One JS engine for macOS + Windows.
- Native superdough ≈ 15 primitive controls (osc, biquad lpf/hpf/bpf+q, ADSR,
  gain/pan, unison/detune/spread, fmi/fmh/partials, shape/distort/crush,
  delay/room, sample bank) → **one fixed C++ voice renderer + voice pool**;
  all 21 native presets become a parameter table, not per-preset code.
- Kabel = 3 rig presets (`web/rig-model.js:260,292,318`: acid303, BIA, Moog D)
  and 4 tracks (`tracks/idm/ferrolith-128*.js`,
  `tracks/ambient/fennesz-hecker-60-v4.js`, `dub-trio-demo.js`). Defer.

**Track library inventory (257 files):** 250 use `slider(`, 175 `setcpm`,
104 `.bank()`, 90 remote `github:`/CDN samples, 52 have `document.`/`window.`
blocks ALL guarded by `typeof document !== 'undefined'` (silently skipped
native). Local `backup/samples/` = 8818 WAV / 550 MB (Dirt-Samples,
clean-breaks, uzu-drumkit, tidal-drum-machines, Dough-Waveforms) — enough to
map most remote refs offline. Complex generators already expose named params:
`web/gabber.js:101-115` `GABBER_PARAMS` (~40 sliders, def/min/max/step/options),
`web/panel.js:9501` emits `slider()` per param; `tobin-ironwood-87-v3.js` 18
sliders, `02-stems-hardcore.js` 81 → map directly to AU/VST3
`parameterDescriptors`.

**Format / DAW matrix (web-verified 2026-12-27):**
| DAW | AUv2 | VST3 | CLAP | automation |
|---|---|---|---|---|
| GarageBand | yes | no | no | via Smart Controls, yellow curves |
| Logic | yes | yes | no | all params directly |
| Ableton Live | yes | yes | no | all params directly |
| Bitwig | **no** | yes | yes | all params + modulation |
| Waveform 13/14 | yes | yes | no | all params directly |

- **VST3 is mandatory** (Bitwig does not support AU at all), AUv2 for
  GarageBand/Logic, optional CLAP — all from **one JUCE C++ core**
  (`juce_add_plugin(... FORMATS AU VST3 CLAP)`). Windows = VST3 target.
- **AU/VST3 declare their parameter list at instance creation and the DAW
  caches it.** A "check a box mid-project → new automation param appears
  instantly" does NOT work. Solution: declare the full superset up front and
  let the checkbox control visibility / Smart Control pinning; or reload the
  plugin instance to re-scan. In GarageBand the plugin cannot itself push a
  param onto a Smart Control (that mapping lives in the GB project); Ableton /
  Bitwig / Waveform show every declared param directly.
- Free test hosts: GarageBand (free), Waveform Free 14.1 (free, unlimited
  tracks, VST/VST3/AU), Ableton Live 12 Suite 30-day full trial (save+export).

**Scope, in order (do not build the whole 550 MB zoo up front):**
- [ ] Step 0 — measure the live degradation: count AudioWorkletNode / graph
      nodes over 10–15 min on a problematic track; confirm what accumulates.
- [ ] Step 1 — minimal C++ note renderer (osc + biquad + ADSR + gain, fixed
      voice pool, cached coeffs) + JUCE AUv2/VST3 instrument skeleton + one
      native C module (e.g. `braids.c`). Verify load + automation in GarageBand
      / Waveform Free with a handful of declared params.
- [ ] Step 2 — @strudel/core in QuickJS + host transport clock instead of
      `setInterval`/`SharedWorker`; replace `onTrigger` with the C++ renderer;
      map `slider()` → AU/VST3 params; WebView UI (WKWebView / WebView2) for
      the track/instrument catalog with checkboxes.
- [ ] Step 3 — offline sample layer from `backup/samples/` + `samples()`/`bank()`
      interception; then native WASM modules; then the 4 Kabel tracks last.

**Open questions:** score/harmony of "generator as plugin" vs standalone `.app`;
how the plugin UI catalog syncs with the web panel; whether `setcpm` in tracks
is overridden by host tempo (recommended: host is master).

**DoD:** a plugin loaded in GarageBand + Ableton (or Waveform Free) plays a
generated track in sync with host transport, exposes named params as
automation lanes, and CPU / node count stays flat over a long session (no
"со временем тормозит").

**Notes:** earlier framing "AUv2 alone covers all three DAWs" was retracted
because of Bitwig; "MIDI synth library" framing was rejected by Vadim because
it discards the generative-composer essence. Cross-platform glue (JUCE + QuickJS
+ WebView2) is ~10% extra on top of the macOS C++ DSP port.

### I-008 — WAV export: bake SFX parameter automation into the offline render [LOW, IDEA, 2026-12-25]

**Why:** WAV export now includes WASM SFX (master + per-instrument) with their
static knob values and LFO mods, but timeline `AUTOMATION` paths `sfx.*` are
still applied only in the live loop (`applySfxAutomationAt(pos)` called from
`panel.js` timeline tick). An export made while SFX params are automated renders
the base value instead of the moving curve.

**Deferred on purpose:** automation is a morphing node and may be reworked, so
bake it after the automation model settles. Do not duplicate curve math now.

**Sketch (when revisited):**
- [ ] Offline pass: for each `sfx.*` automation lane, sample `autoValueLocal(points, cycle)` at the same checkpoints as `getExportCheckpoints` and schedule `AudioParam` ramps on the offline context (e.g. `linearRampToValueAtTime` per chunk) instead of the live `applySfxAutomationAt` `cancelScheduledValues`/0.16 s approach.
- [ ] Reuse the single source of truth for the automation curve once the morphing-node redesign lands; don't copy the live timer logic into `wav-render.js`.
- [ ] Verify: export a track with an `sfx.<target>.<param>` lane and confirm the WAV matches live playback (spectrum/RMS at start vs end of the section).

**Notes:** static SFX values, bypass, chain order, per-instrument orbit routing and
LFO mods already work offline (`web/wasm-sfx.js` `prepareWasmSfxOffline`,
`web/wav-render.js` hooks, `web/panel.js` `buildOfflineChain` /
`transformOfflineHap`).

### I-007 — Live keys: MIDI in, velocity, note-off, piano, REC → pattern [MED, IDEA, 2026-12-23]

**Why:** the panel can play tracks but cannot be played from a keyboard. Stock
Strudel has WebMIDI helpers, the vendored engine already ships GM soundfonts,
and the missing part is panel wiring + a live voice path. Research so far is in
`docs/theory.en.html` §16 (live keys / recording keys → pattern).

**Verified facts:**
- Stock Strudel (`@strudel/midi`): `midikeys(device)` returns a function;
  calling it with a duration gives the latest notes + velocities;
  `midin(device)` exposes CC values (`cc(64)` = sustain pedal);
  `.midi('device')` sends MIDI out.
- Velocity is a normal control: 0–1, multiplies `gain` (MIDI 1–127 → 0–1), and
  can drive other params with `withValue`.
- Piano = polyphonic soundfont: `gm_piano`, `gm_epiano1/2`; `sustainpedal`,
  `clip`/`legato` and `release` shape note length.
- `midikeys` notes have a fixed duration: a pattern is queried ahead of time
  (~0.1 s lookahead) and an event is scheduled with a span; note-off arrives
  after that and cannot shorten it.
- Our panel: no `requestMIDIAccess` anywhere in `web/*.js`; live input is only
  the momentary pads (`// @pads a,b,c`, keys 1–4 hold). `web/vendor/strudel.js`
  exports `soundfonts` (`loadSoundfont`, `getFontBufferSource`,
  `soundfontList`) and core has `velocity`, `clip`, `release`, `sustainpedal`,
  `keyDown`/`whenKey`; the high-level `midin`/`midikeys` helpers are **not** in
  the panel's eval scope.

**Scope, in order:**
- [ ] MIDI access in the panel (`navigator.requestMIDIAccess`), device select,
      graceful no-device state; route CC to existing sliders/pads first.
- [ ] Live voice manager: one voice per note (soundfont source → gain →
      destination), velocity → gain, note-off → release + stop, CC64 pedal
      (defer releases), polyphony cap + voice stealing. Fits the per-note voice
      architecture of the WASM instruments.
- [ ] REC: timestamp note-on/off (stack open notes per pitch), pair into notes,
      quantize (1/16 or exact), emit
      `stack(note().s().velocity().late().clip()).slow(totalCycles)` or
      `arrange` per bar; insert into the editor.
- [ ] Optional: a `midikeys`-like pattern source so live input also feeds the
      normal scheduler/visualizers.

**Open questions:** which audio-context handle the soundfont sources should
use; sample vs soundfont piano; where REC state lives (panel vs track);
retrigger stack pairing; how much is `// @pads` vs a new live bus.

**DoD:** plug a MIDI keyboard → velocity-sensitive polyphonic piano, correct
hold/release and pedal; REC produces code that plays the take back (within the
chosen quantization); with no MIDI device the panel behaves exactly as today.

**Notes:** the live path needs no engine change beyond exposing the soundfont
loader; true note-off lives outside the pattern scheduler by design.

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
