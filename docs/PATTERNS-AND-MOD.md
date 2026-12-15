# Patterns & modulation — plan

Status: draft. Goal: the *feel* of a modular rack **without cables** for
**any Strudel instrument** — samples, native synths, the Kabel engine, later
the wasm voice. Every parameter has a visible list of modulation sources next
to it (patterns, rhythms, LFOs, steppers, generative sources), one click
assigns, the code stays the score.

**Native-first.** Phases 1–2 target stock Strudel only. The wasm voice is an
optional later destination, not the reason for the feature.

## Principles

- **Code is the score and the source of truth.** No OOP, no JSON note database.
  A `Pattern` is a value; a "patch" is applying it to a control.
- **Sources sit next to destinations** in the panel, not on a cable canvas.
  Assigning writes code (like sliders and MOD do today); un-baking removes it.
- **Stock/native first.** Anything baked as native patterns / Kabel runs in
  stock strudel.cc. The wasm voice is panel-only and comes later (if at all).
- **Reuse is the feature.** The same `grooves.kick`, `MEL` or LFO can feed
  several destinations; the panel shows usages, no duplication.
- **One source of truth: the track code.** The library is a *derived index* of
  existing `const`s, not a copy. Assigning writes `.struct(NAME)` etc.; editing
  a pattern in the UI edits the original `const` (parse → serialize). No
  `SOURCES` object holding pattern data.
- **Inline patterns** can be extracted into a named `const` once (reversible),
  so the library can reference them. That extra `const` is the only definition,
  not a duplicate.
- **Live vs baked** are two states of the same slot, never both: live = panel
  state; bake = readable code; unbake = remove the code and return to the UI.
  On load the panel parses the baked block, so the code wins.
- A future **shared library** (other tracks) is a template store: using a
  pattern *inserts* it as a `const` into the track. The track stays
  self-contained (stock); edits in the track do not silently mutate the shared
  library (explicit export only). No runtime dependency, no second truth.

## Stock vs panel

| Capability | Stock strudel.cc | Panel |
|---|---|---|
| Pattern library, baked into `note`/`struct`/controls | **yes** | picker UI |
| Mod slot on a native control (pattern/LFO/stepper) | **yes** (native signal) | live UI |
| Filter LFO inside a held note (`lpf(sine.slow(4).range(...))`) | **yes** (signal) | live UI |
| Mod slot on the Kabel engine (LFO/seq inside `PLAITS_SRC`) | **yes** (Kabel `.worklet`) | live UI |
| Wasm `Modulations` matrix / worklet CV | **no** | later / optional |
| Rings/Elements audio-in | — | far future, insert architecture |

The picker/live UI is always local; the *baked result* is what decides stock
compatibility.

## Phase 1 — Pattern library (stock-first)

Scope: make existing patterns visible and assignable on **any** instrument
(samples, synths, Kabel), not tied to a specific voice.

- Scan the track for reusable `const` patterns and literals: melodies
  (`m('<...>')`, `phrase([...])`), rhythm/gate objects (`grooves.kick[...]`),
  modulation signals and generative functions (`rand`, `choose`, `sometimesBy`,
  `irand`). Show name, kind and usages.
- Inline patterns can be **extracted** into a named `const` on demand (an
  optional refactor, not required for existing tracks).
- Destinations: `note`, `struct`, `mask`, and any control (`harmonics`,
  `timbre`, `morph`, `cut`, ...). One source → many destinations.
- Filter by kind so the UI cannot write nonsense: rhythm/gate (`x ~`) →
  `struct`/`mask`; melody (`a3 c4`) → `note`/`n`; numeric/signal → controls.
- Assignment writes a small code edit (e.g. `.struct(grooves.kick[mode])`,
  `.note(MEL)`, `.harmonics(lfo)`) and re-evals; un-bake restores the previous
  line. No new engine, no data model.
- Optional later: a curated library (`web/pattern-library.js`) insertable as a
  `const` block; still code, still stock.
- Built-in sources the panel can offer without a track `const`: LFO, stepper,
  euclid, random/`choose`, `sometimesBy` (baked as code).

Current MVP (shipped in the panel): the studio menu (☰) has a **Patterns**
tab. It scans the track's `const`s, filters by kind, inserts `.struct/.mask/
.note/.lpf(expr)` at the cursor, copies the expression, and for `$:` lanes
offers a direct **Gate** (replace/append `.struct(expr)`). Cmd+Z is undo.
Direct Gate targets **exact chains** (top-level `$:` and inside
`scene()`/helpers) — `s(...)`, `note(...)`, `sound(...)` with their methods — so
a `stack` lane is split into its real instruments. Helper chains that start
with a variable (`pat.s(...)`) are skipped (they would gate every caller).

**Extract inline → const** turns inline `m('...')` (plain string only) into
named `const`s at the top, grouped by identical text, one click; Cmd+Z undoes.
If an identical pattern already exists as a named source (`MEL`, `grooves.kick[0]`),
the inline is replaced with that expression (`reused N, extracted M`) instead
of creating a duplicate. Computed `m(...)` that depends on local variables is
skipped. The source scanner ignores declarations inside comments. Reuse assumes
the named source is defined above the inline (tracks are top-down). Remaining
polish: duplicate lane labels (`drums.perc` twice), a stale list while the menu
is open.

Acceptance: assign `grooves.kick` to two lanes' `struct`; assign `MEL` to a
second instrument; unbake restores; the file still plays in stock strudel.cc.

## Phase 2 — Modulation slots (stock / Kabel)

- Slot model: `{ src: lfo|stepper|env|pattern, dest, rate, depth, shape|steps }`.
- Stock destination: bake a native pattern/signal (or the Kabel source).
- Kabel destination: an LFO/seq node inside `PLAITS_SRC`; the slot config is
  baked as code. This gives **intra-note** movement without leaving stock.
  Constraint: Strudel substitutes the source textually — `pat[N]` becomes a
  **number** and `sFreq`/`sGate` become Kabel **node** strings — so a macro
  (`pat[0..2]`) cannot be turned into a node without rewriting every branch's
  arithmetic. Node-friendly stages (fold, amplitude, a filter's `qf` cutoff)
  are where a Kabel LFO can live.
- Event-rate caveat: dense streams (drums, grainy, 16ths) sample the source on
  every event and sound near-continuous; the problem is long held notes —
  those need the LFO inside the Kabel source (stock) or the worklet (panel).

Acceptance: an LFO is audible within one held Kabel note; a stepper drives a
drum gate; bake/unbake round-trips; stock plays.

Shipped (Kabel intra-note LFO): two voices sliders, `lfoRate` (Hz) and
`lfoDepth` (0 by default). With `lfoDepth > 0` the fold stage becomes
`.fold(sine(rate).mul(depth*1.2).add(1 + fold*4))` — a real Kabel `sine` node
swept inside the graph, so a held note moves. At depth 0 the ternary selects
the original `fold*6` number, so the default patch and all 24 branches are
byte-identical (verified: `verify/arc/gains/cpu/macros` green; offline sweep
renders all 24 models at depth 0.8; windowed RMS shows the sweep).

True `harmonics` LFO — experimental, separate file (reference kept):
`tracks/synthesis/plaits/strudel/plaits-engine-lfo.js` copies the engine and, instead of
rewriting 24 branches to node arithmetic, computes **two harmonics snapshots**
(h ± depth/2) with the unchanged numeric branches and crossfades them with a
`sine` node:
`A·(1−lfo) + B·lfo`. All `pat[0]` uses are text-shifted by a numeric delta, so
table lookups (`Math.floor(pat[0]*16)`) stay valid. `depth = 0` takes the plain
body and is byte-identical to `plaits-engine.js`. Verified offline: depth 0
matches the original RMS for sampled models; all 24 models render at depth 0.8;
windowed RMS on model 1 shows real intra-note movement (mean |Δ| ≈ 0.008 per
0.1 s). Cost: the oscillator graph is evaluated twice only when depth > 0.
`verify/arc/gains/cpu/levels` green; hidden track.

### Sustained notes and audio-rate destinations

A held 4-bar chord is one event, so a **pattern** on a control is sampled once
at the onset. Filters are the exception: `lpf`/`cutoff` accept a **signal**, and
superdough attaches an LFO to the filter node. The sweep runs during the note,
stock-compatible:

```js
note(m('[a2,c3,e3]')).s('sawtooth')
  .slow(4)                              // one chord per 4 bars
  .lpf(sine.slow(4).range(300, 3000))   // one filter pass per 4 bars
  .lpq(2)
```

So the source picker must mark destinations as **audio-rate capable** (filters:
`lpf`/`cutoff`; check `pan`/`gain` later) and write a signal source there (LFO,
stepper as `signal(t => ...)`, `sine.slow(n)`), not a per-event pattern. For the
rest (Kabel H/T/M, most native controls) the value is event-rate; intra-note
movement needs an LFO inside the Kabel source, or the worklet CV later.

Acceptance: a 4-bar chord sweeps with `lpf(sine.slow(4).range(...))`; the slot
bakes/unbakes and still plays in stock.

Shipped (Phase 2, first increment): the Patterns tab has **+ LFO / + LFO Hz /
+ Step / + Step Hz** templates. They insert a `const` (`sine.slow(4).range(…)`
or `signal((t) => steps[…]).range(…)`) at the top; the library lists it as a
signal and Insert offers `+ lpf` / `+ gain`. Filters are audio-rate, so
`.lpf(lfoCut1)` moves **inside** a held chord (stock). Unit sources feed
`.gain`/`.harmonics`-style controls; Hz sources feed filters.

Shipped (Phase 2, second increment): a **live source editor** on every signal
row. LFO rows get `rate / low / high`; step rows get `steps / clock / low /
high`. Editing a field rewrites the `const` line in place and re-evals
(`sine.slow(2).range(300, 3000)`,
`signal((t) => [0, 1, 0.5][Math.floor(t * 3) % 3]).range(…, …)`); the row is
rebuilt with the new values. Verified in the panel for both shapes. Only
top-level `const`s are parsed; other signal shapes leave the row read-only
(no editor), so nothing is clobbered.

Shipped (Phase 2, third increment): a **destination picker** — each signal row
has a lane `select` plus `.lpf|.gain` and `→ param`, applying
`.<param>(expr)` to that lane's exact chain (replaces the existing arg, else
appends). Applying is a **bake**: the code is the source of truth and still
plays in stock. The un-bake recipe is persisted **in the track** as a single
`// @mods [{"lane","method","expr","prev"}]` comment — portable (travels with
the file), survives reload, ignored by eval, and fits the repo's `@switches` /
`@mutes` marker convention. A **Baked modulations** list is derived from that
marker; **unbake** restores the old arg, removes the method when there was
none, and rewrites the marker atomically. Verified round-trips: `.lpf(1200)` →
`.lpf(lfoCut1)` → `.lpf(1200)`, and `s("square")` → `s("square").lpf(lfoCut1)` →
`s("square")`, including two lanes sharing one source. Next: Kabel intra-note
LFO (below).

## Phase 3 — Optional later: Wasm Modulations + CV (panel-only)

Do not start before Phases 1–2 settle. This is a destination for the faithful
wasm voice, not the core of the feature.

- Wire the missing IDs in `web/plaits.js` against the Rust wrapper:
  `7..9` amounts, `16..21` mod inputs, `32..34` flags (`35/36` already wired).
  Note: **harmonics has no `*_patched`** (added unconditionally); `engine` is
  **quantized**, not crossfaded; `decay`/`lpg_colour` are patch-only; `aux` is
  already mixed by the worklet.
- Event-rate first: expose mod inputs as controls (patterns → per-event values).
- CV: worklet-side LFO/stepper at block rate (`plaits_new(128)` ≈ 375 Hz);
  32-sample sub-blocks (≈1.5 kHz) require a worklet render-loop change — later.
- `panelCV` is a **sibling** of `panelMod`/`panelAnim`, not the same cycle:
  live = config messages to the voice; bake = a readable `panelCV` object;
  unbake = back to the UI.
- Polyphony = a voice pool with per-note gain taps, not one worklet per note
  (wasm memory). One voice is monophonic, like the module.

Acceptance: patterns drive `modPitch/H/T/M`; an LFO on `morph` moves within a
held note; A/B against stock Kabel (which cannot do this).

## Phase 4 — Rings / Elements (later)

New ports; same wrapper pattern. Rings needs an audio input, so it cannot be a
per-event `s()` source: it needs a persistent node + input buffer / insert.
Do not start before Phases 1–3 settle.

## No migration

- Existing tracks are **not rewritten**. The scanner reads their `const`/
lane patterns as they are; assigning writes a small code edit; unbake restores
it. Old tracks keep playing in stock.
- A new `SOURCES` manifest is **not required**. If we add one later, it is
  optional metadata; the fallback is the current scan.
- Only optional refactor: extract an inline pattern into a named `const` so it
  becomes reusable in the library (one click, reversible).

## Open decisions

- Global pattern library vs only the track's `const`s (start with the track).
- Destination UI: per-parameter source picker (preferred) vs a source list with
  "assign to…".
- Kabel LFO syntax (code block shape) for clean bake/unbake.
- Whether the panel-only wasm CV is worth shipping before a voice pool.

## Non-goals

- Cable patch-bay UI.
- OOP / JSON score (patterns are the score).
- Audio-rate CV (except module audio inputs, later).
- Brand/hardware mimicry.
