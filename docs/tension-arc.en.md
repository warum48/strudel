# Tension arc — measure a track's energy/instability, then draw it back

**Status:** analysis is implemented as `tools/arc.mjs` (`npm run arc -- <file>`)
and as the auto-loaded **Tensions strip under the timeline** (`/api/arc` in
`tools/serve.mjs` + `#arcStrip` in the panel), with unified collapsible headers
and the UI-lag fixes from the same session. Baking the curves into the track is
implemented as an explicit **BAKE** action (panel button + CLI, section 9);
silent auto-refresh is still later. Drawing a curve with the mouse is an idea. This file records the original idea, the proposed model,
implementation options and the technical details we do not want to lose.

Relevant tools: `tools/arc.mjs` (A/I analyzer, `--beats`, `--json`),
`tools/arc-lib.mjs` (pure helpers), `tools/verify.mjs` (runs a track through the
real Strudel engine in Node), `tools/levels.mjs` (per-lane energy per bar),
`tools/tension.mjs` (harmonic tritone/minor-second lint), `tools/loud.mjs`
(volume flattening for analysis), `tools/strudel-env.mjs` (`$:` → `P(...)`).

---

## 1. Original idea

> Can we understand a track's tension / release — where it builds, where the
> climax is, where it relaxes — at the resolution of beats?
>
> And the reverse: a human draws those two curves, and Strudel code fills in
> events and places notes according to them.

Two directions of the same mapping:

1. **Track → curves** (analysis): read the arrangement and turn it into a
   time curve.
2. **Curves → track** (generation): turn a drawn curve into patterns.

The second direction is the more interesting product: the curves become a
"conductor" for the code.

---

## 2. Why two axes, not one number

"Loud/dense" and "about to explode" are different things. A single scalar
conflates them and lies in both directions.

| Axis | Question | Sources |
|---|---|---|
| **Activation (A)** | How much is happening right now? | density, gain, brightness, low-end weight, active layers |
| **Instability (I)** | How unstable / unresolved does it feel? | novelty (layer/energy change), riser, opening filter, snare roll, dissonance, suspended harmony, gaps |

Why they must stay separate:

- **Drop / climax** — both high: dense and loud, and abruptly new.
- **Build** — A medium, I rising: the release is still ahead.
- **Breakdown** — A low, I high: quiet but "stretched" (riser, filter, pause).
- **Relax / outro** — both fall.

On a single scale a breakdown and a loud loop score the same "tension", yet they
feel opposite. On a plane `(A, I)` the track's trajectory *is* the arc:
up-right = build, jump right = drop, down-left = release.

Caveat: `I` is a perceptual/anticipatory quantity and is harder to ground than
`A`. Treat `I` as a weighted proxy, not a measurement.

---

## 3. Forward — measuring A and I from a track

### 3.1 Rendering path

Use the same headless path as `tools/verify.mjs` / `tools/levels.mjs`:

- load `@strudel/core`, `@strudel/mini`, `@strudel/tonal`, `tools/viz-stub.mjs`;
- rewrite `$:` lanes to `P(...)` with `wrapLabeled`;
- `slider: (v) => core.signal(() => v)` so every slider is a constant;
- run the code in a `vm` context;
- `p.queryArc(bar, bar + 1)` per lane gives the haps.

Both example tracks bake form into the pattern (`TIMELINE` + `AUTOMATION` →
`tlCurve` / `autoCurve` / `arrange`), so **SONG mode (`play = 1`) already
produces the arranged performance** — no panel emulation needed. Automation
lands in the haps as `cutoff`, gains etc.

Sections come from `parseTimeline` in `tools/arc-lib.mjs`: declarative
`TIMELINE` (`{ bars, name }`), native-arrange `FORM` (`{ name, bars, values }`),
and the old `{ at, len, name }` form. If no section table is found the analyzer
falls back to a 64-bar window (`--bars N` overrides) — a 128-bar track then
reads as if the track ended in its middle.

Known properties to handle:

- `loudVolumes()` raises every `*vol*` slider to `0.8` so lanes are audible and
  section multipliers dominate the shape. This normalizes instrument balance
  away — good for the *arc*, wrong for *mix* analysis. Alternatives: use real
  slider values, a `UI.scenes` preset, or section-max values.
- Random controls (`degradeBy`, `sometimesBy`, `choose`) need a fixed seed or
  averaging over runs; otherwise `draw → render` is not reproducible.

### 3.2 Resolution

- **1/16 grid** — exact onsets; good for density, groove heat maps, fills.
- **beat (1/4)** — shows accents; the arc is *not* visible here, only the groove.
- **bar (1 cycle)** — the natural unit for the arc.
- **4–8 bars** — where build/drop/release actually read; apply a moving average
  or EMA before detecting phases.

So the intended output is two layers: a 1/16 heat map and a smoothed bar-level
arc.

### 3.3 Features per event / window

For each onset hap: `value.gain`, `value.cutoff` (or `hcutoff`/`cut`),
`value.note`, `value.s`, `value.unison`, and the lane index/label.

| Feature | Formula (per beat/bar) | Cue |
|---|---|---|
| density | onsets where `gain > ε` | how busy |
| energy | `Σ gain` (optionally × `unison`) | loudness proxy |
| low | `Σ gain` for `bd/sub/bass/upright/baritone/drone` or MIDI < 52 | weight |
| brightness | `Σ gain · log2(cutoff / 50)` over events with a cutoff | air / filter opening |
| layers | count of distinct active lanes | orchestration |
| novelty | `Δ(active lane set) + |E − E_prev|` | abrupt change |
| harmony | count/weight of tritones and minor seconds between simultaneous notes (logic from `tension.mjs`) | dissonance, unresolved |
| motion | slope of `cutoff` / gain over the window | sweep, riser |

Aggregation: sum or weighted mean per window, then normalize per track
(`x / max`) so A and I live in `[0, 1]`.

### 3.4 Composite and phase detection

Sketch, weights are tunable and should be calibrated by ear:

```
A = 0.30·energy + 0.20·density + 0.16·brightness
  + 0.14·low + 0.10·layers + 0.10·novelty      // activation
I = 0.40·novelty + 0.25·harmony
  + 0.20·motion + 0.15·(riser/build lanes)     // instability
```

- **build**: smoothed A or I rises over ≥2–4 bars;
- **drop**: energy jump + novelty spike at a phrase boundary;
- **relax**: falling A and I, low novelty;
- use a hysteresis/deadband so bars do not flicker between states;
- always report A and I separately; the scalar is only for a sparkline.

### 3.5 Evidence from the prototype

A throwaway prototype (removed afterward) ran both tracks through the engine
with flattened volumes and the feature set above. Section-average composite:

- **Neon Requiem v3 (152 bars)** — INTRO 0.12 → PREVERSE 0.20 → VERSE 0.47 →
  VERSE B 0.60 → PRE 0.77 → **CHORUS 0.87** → INTERLUDE 0.48 → VERSE 2 0.73 →
  **CHORUS 2 0.90** → OUTRO 0.67 → CHORUS 3 0.78 → PREOUTRO 2 0.35 → OUTRO 2 0.16.
- **Night Cartel v4 (64 bars)** — SMOKE 0.28 → BASS 0.40 → BRUSH 0.68 →
  BARITONE 0.71 → BREAK 0.45 (high novelty = the break) → **NIGHT 0.89** (climax)
  → LAST CALL 0.45.

The computed arc reproduced the intended form. Neon is stepwise (sections are
0/1 gates); Night Cartel is smooth (sections are level multipliers). Per-beat
detail showed groove accents (`█▄▃▃`), confirming that the arc needs bar-level
smoothing.

Treat the prototype as *feasibility evidence*, not a metric: the weights and the
flattened volumes were chosen for shape, not truth.

### 3.6 Caveats

- Symbolic analysis cannot see reverb tails, compression, or how loud a sample
  really is; it sees controls, not audio.
- A and I are perceptual proxies; weights must be tuned per style or by ear.
- In-track `AUTOMATION` is already visible (`cutoff` in haps); anything applied
  only by the panel (live knob moves) is not.
- An **audio** variant is possible via offline rendering (`renderPatternAudio`
  in the engine / `wav-render` in the panel): RMS, spectral centroid, spectral
  flux, simple short-term loudness. More faithful, much heavier, needs samples
  and an AudioContext. Good as a spot-check, not as the primary loop.

---

## 4. Reverse — drawing curves and generating the track

### 4.1 Two modes

1. **Conductor (safe, musical).** The curves modulate an existing track. No new
   note placement; A/I change density, filtering, layer gates, probability,
   effects. Human still owns harmony/melody.
2. **Generator (ambitious).** Curves + a style template (scale, tempo,
   instrumentation, groove) generate the arrangement and place notes. Needs
   harmony/voice-leading rules and phrase structure or it turns to mush.

Recommendation: ship **Conductor** first; it is useful on day one and reuses the
existing `AUTOMATION` / `autoCurve` machinery.

### 4.2 Mapping table (curve → code)

| Curve | Parameter | Strudel mechanism |
|---|---|---|
| A | layer on/off | `mask` / pattern gate from `gateOf` |
| A | event density | `degradeBy(1 − A)`, `struct`/Euclidean mask |
| A | level / weight | `gain`, `velocity` (when supported) |
| A | brightness | base `cut` scaled by A |
| A + I | register | octave/scale-degree offset |
| I | passing/chromatic notes | `sometimesBy(I, x => x.add(1))`, choose from scale edge |
| I | riser / roll | lane gain + faster `struct` subdivision near phrase end |
| I | filter motion | `autoCurve` slope added to `cut` |
| I | space | `room`/`delay` wet up with I |
| I | harmonic suspension | prefer unresolved chord tones over the tonic |

Rules to keep it musical: quantize to the grid, clamp to the scale/chord,
phrase in 4/8 bars, reserve randomness for `I` only, and require an explicit
resolution point when `I` peaks.

### 4.3 Determinism

Drawn curve → code → sound must be reproducible: fix the seed, or use
probability-free masks (`struct`, `mask`) for density and reserve
`degradeBy`/`sometimesBy` for instability where a little variation is wanted.

### 4.4 Closed loop

The same analyzer reads the generated pattern and draws the **realized** A/I on
top of the drawn curves. Divergence is actionable: a gate bug, an automation
that never applies, or a curve segment with no musical material behind it.
This is also an arrangement lint: compare the *intent* curve from
`TIMELINE`/`AUTOMATION` with the *realized* curve from haps.

---

## 5. Implementation possibilities

### 5.1 CLI analyzer

Implemented in `tools/arc.mjs` (pure math in `tools/arc-lib.mjs`, unit tests in
`tools/arc-lib.test.mjs`), reusing the `verify` loader:

```
npm run arc -- tracks/darkwave/02-neon-requiem-v3.js
npm run arc -- tracks/... --beats --json
npm run arc -- tracks/... --from 32 --to 56 --every 2
npm run arc -- tracks/... --svg /tmp/arc.svg
```

- default: per-bar table (`ev/E/low/br/harm/nov`, `A`, `I`, two sparklines),
  section averages and a heuristic `BUILD / DROP / RELAX` list;
- `--beats`: four quarter-note buckets per bar (density / energy / brightness);
- `--json`: `{ file, lanes, bars, sections, weights, rows, phases }` for the
  panel or notebooks;
- `--svg [path|-]`: self-contained dark SVG (section bands, A/I lines, phase
  markers on the curves); default path is `$TMPDIR/arc-<track>.svg`, `-` prints
  to stdout for piping;
- `--bake [--write]`: build the `CONDUCT` block from the baseline analysis.
  Without `--write` it prints the stable helpers + block; with `--write` it
  inserts/replaces them in the file. Requires a `TIMELINE`;
- `--raw-vols`: use the track's real slider volumes instead of `loudVolumes`;
- `--from/--to`: bar range; `--every N`: thin the table; `--smooth N`: phase
  smoothing window.

Note: `A` (activation) and `I` (instability) are separate columns; `T` exists
only in the JSON/section summary as a convenience scalar.

### 5.2 Panel

- Implemented: a collapsible **Tensions** strip under `#timeline` **and above
  `#automation`** (same `<details>` arrow behavior as its neighbours), showing A
  and I as two lines with section bands and phase markers. It is
  auto-loaded on track load via `/api/arc` (local Node server) and hidden in
  LOOP or when the endpoint is absent (static host). `--svg` is the same
  geometry; the strip uses a compact, **graphics-only** variant: fixed 128 px
  height, width 100 %, `preserveAspectRatio="none"`, no in-SVG text (section
  names and the bar ruler are in the timeline above; the A/I legend is HTML in
  the Tensions header).
- Timeline / Tensions / Automation share one header row: 10 px uppercase caps,
  same letter-spacing, padding and arrow gap.
- A canvas editor: draw points per bar (or a 2D `(A, I)` path), snap to the
  section grid, serialize to a `CONDUCT` block or to `AUTOMATION` lanes.
- Overlay realized curves after evaluate.

### 5.3 Code generation

Prefer a small runtime over generated spaghetti:

```js
const CONDUCT = {
  activation:   [[0, 0.1], [8, 0.3], [24, 0.6], [40, 0.95], [56, 0.2]],
  instability:  [[0, 0.2], [30, 0.3], [39, 0.9], [40, 0.2], [56, 0.1]],
}
const curveAt = (name, bar) => /* linear/smooth interpolation, 0..1 */
const density = (bar) => 0.15 + 0.85 * curveAt('activation', bar)
const instab  = (bar) => curveAt('instability', bar)
```

Then lanes use `density` / `instab` directly, or an `AUTOMATION`-style lane is
written back into the document for editability.

---

## 6. Technical details / integration points

- Loader: `tools/verify.mjs` (`run` / `wrapLabels` / `loudVolumes`), `vm` context.
- Lane labels: `tools/strudel-env.mjs` (`wrapLabeled` → `{ code, labels }`).
- Hap access: `hap.hasOnset()`, `hap.whole.begin`, `hap.value.{gain,cutoff,note,s,label}`.
- Signal sampling inside a hap: if a control is a signal, query it at the onset
  like `levels.mjs` does for `gain`/`unison`.
- Existing form model: `TIMELINE`, `AUTOMATION`, `tlCurve`, `autoCurve`,
  `autoValueAt`, `tlOr`, `gateOf` in the tracks; `AUTOMATION` points can be
  `[bar, value]` or `['SECTION', offset, value]`.
- Panel transport: `web/panel.js` (`playState`, `holdBar`, timeline rendering);
  the arc strip would live in the same coordinate space as `renderTimeline`.
- Normalization and smoothing are per track; store the raw features in JSON so
  weights can be re-tuned without re-rendering.

---

## 7. Open questions

1. Does `I` earn its keep, or does `A + novelty` suffice for the styles we write?
2. Flattened volumes vs real/scene values for the analyzer — which is the
   default, and how do we expose the choice?
3. Beat resolution: store 1/16, 1/4 and bar aggregates, or derive on demand?
4. Where do drawn curves live — `CONDUCT` object, `AUTOMATION` lanes, or both?
5. Should the generator be style-aware from the start, or only a conductor?
6. Do we need sample-accurate audio analysis, or is symbolic + spot-check enough?
7. How to handle random controls deterministically across browser and Node?

## 8. Non-goals

- Auto-mixing or LUFS mastering.
- Replacing the composer: the curves are macro controls, not a song generator
  on their own.
- Imitating acoustic instruments / vocals (project-wide rule).

---

## 9. Baking the curves into the track — decisions (2026-12)

Implemented as an **explicit Bake** (panel BAKE button + `npm run arc -- --bake`).
It writes a generated, portable block into the track; copy-paste / export then
works in stock strudel.cc. Auto-update remains a later, guarded step.

The stable helpers live outside the generated data block. Removing only the
`@conduct` block leaves `arc()` = 0.5 and `arcMul()` = 1, so filters keep their
default values and nothing throws.

Decisions:

1. **Explicit Bake first** (button + CLI). No silent injection on load.
2. **Analyze the baseline** — strip the generated block before computing, so
   `cut *= A` cannot feed back into the next analysis. If stripping proves hard,
   fall back to deriving the arc from `TIMELINE`/`AUTOMATION` only. A `srcHash`
   is only an optimization gate, not the correctness fix.
3. **TIMELINE tracks only** by default. Loop tracks / the 64-bar window are
   opt-in, never baked silently.
4. **Marked block, idempotent replace**:
   `// @conduct begin (generated v1, src=<hash>)` … `// @conduct end`.
   `CONDUCT` and the small `arc()` helper live inside the block so replacements
   stay localized.
5. **Explicit Bake is a normal edit** (undo and autosave are fine). Any later
   auto-refresh must be silent: no undo entry, no dirty/autosave flip, and only
   when the block is marked generated, its hash is unchanged, the track is
   file-backed and it has a `TIMELINE`.
6. If the block was edited by hand — show **out of date** and offer Refresh;
   never overwrite it automatically.
7. **Rejected now:** auto-injection on every load; baking loop tracks;
   TIMELINE-only analysis as the main path; hash-only drift fix; live `ARC` as
   the default; overwriting hand-edited blocks.
8. **Later:** smooth segments via `saw.range(v1, v2).slow(bars)` instead of
   per-bar steps.

Block sketch:

```js
// @conduct begin (generated v1, src=<hash>)
const CONDUCT = {
  activation:  [[8, .10], [16, .30], [16, .80], [8, .40], [8, .20]], // [bars, value]
  instability: [[8, .20], [24, .40], [8, .90], [16, .30], [8, .10]],
}
const arc = (name) => arrange(...CONDUCT[name].map(([bars, v]) => [bars, pure(v)]))
// @conduct end
```

Mapping example (a multiplier, not an absolute value):

```js
$: s('saw').cut(pure(1200).mul(arcMul('activation', 0.25)))
// or, with a slider base:
$: s('saw').cut(keys.lead.cut.mul(arcMul('activation', 0.5)))
```

`arcMul` is the multiplier form; do not chain `.mul()` after a control
(`.cut(1200).mul(...)` warns “Can't do arithmetic on control pattern”). Put the
multiplier inside the control argument.

Why this shape:

- **Pros:** portable to stock strudel.cc; editable/diffable; no runtime
  dependency; the strip and the music can share one `CONDUCT` block; removing
  the data block is safe (neutral multipliers).
- **Cons:** generated code noise; needs marker discipline; the curve freezes at
  bake time; in LOOP the baked curve still walks the whole form unless gated by
  `songGate`; baking is only meaningful for tracks with a real form.

**Conflict with AUTOMATION:** default is **stack**, not merge —
`base × autoAt(path) × arcMul(name, depth)`, clamped. Keep `AUTOMATION` sparse
and the arc separate. Merging `AUTOMATION` + arc into one lane is opt-in, with
curve simplification (≈16–32 points) and a saved result; runtime-only merging is
not portable and is not part of this path.

## 10. Session record (2026-12)

Shipped in this session:

- `tools/arc.mjs`, `tools/arc-lib.mjs`, `tools/arc-lib.test.mjs`: per-bar A/I,
  features, phase heuristics; `--beats`, `--json`, `--svg`, `--raw-vols`,
  `--from/--to/--every`, `--smooth`.
- full and compact SVG; `/api/arc` in `tools/serve.mjs` (mtime cache);
  auto-loaded strip; collapsible **Tensions**; unified header row.
- UI performance: inline visualizers only run while playing; stale draw loops
  are cancelled on load/stop; `Pattern.draw` is adaptive (cost-based back-off);
  `_scope`/`_spectrum` draw on a cheap pattern (analyser stays live); only
  painter widgets use the editor drawer; the visualizations checkbox stops the
  loops, not just the canvases. Idle CPU went from ~97 % busy to ~97 % idle and
  the Tensions toggle from ~400+ ms to ~25–85 ms in the headless profile.
- Runtime A/I variable: **none**. The curves are static analysis (SVG/JSON).
- Bake (explicit): `POST /api/arc/bake` + panel BAKE button + `--bake [--write]`.
  It strips the `@conduct` block before analysis (baseline), hashes only the
  musical source, and inserts stable helpers + `CONDUCT` (idempotent; second
  Bake says “already up to date”). Removing the data block leaves neutral
  multipliers.
- A panel-injected live `ARC` signal remains an optional experiment.
