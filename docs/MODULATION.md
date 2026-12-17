# Parameter modulation (MOD) — design note

Status: **implemented in the local panel (v1).** This page is the spec for the
TONE “modulation” button and for baking that modulation into a track so it plays
in stock strudel.cc.

What shipped: a small **A** (automation) square after every instrument TONE
slider (not `vol`), a popover with two modes — **LFO** (`from` / `to` / `cycle`
seconds / `sine`|`tri`) and **Steps** (2–16 values, tempo-locked) — **OK** for
live preview, **Bake in** for the audio `panelMod` code, **Save anim** for the
inert `panelAnim` object at the bottom of the file, **Bake out** to remove the
audio code but keep it as an editable live modulation, **Off** to stop, a round
**×** in the top-right corner to dismiss, and read-back of both objects on load.
v1 uses **absolute** ranges (see §3). UI readouts round to two decimals; code
generation keeps four.

## 1. Goal

Next to every TONE parameter of an instrument, a small **MOD** button opens a
popover with:

- `from` / `to` — the range the parameter moves through;
- `cycle` — the LFO period (seconds in the UI, stored in Strudel cycles);
- on/off.

Two delivery modes:

1. **Live** — the local panel drives the parameter while the track plays.
2. **Baked** — the modulation is written into the track code as a native Strudel
   signal, so the same file sounds the same in real strudel.cc.

The same file can be re-baked later without stacking modulators.

## 2. Why the panel can modulate at all

Every TONE parameter is a `slider(...)` that the transpiler turns into
`sliderWithID(id, …)`; it returns `core.ref(() => values[id])`
(`web/panel.js:417`). The panel owns `values` and already changes parameters
live through internal `cm-slider` messages — mute/solo and `setKnobLive` do
this (`web/panel.js:1106`, `:2922`). So a panel-side LFO needs **no track
changes**: it only writes `values[id]`.

## 3. Semantics: absolute range (v1)

v1 stores the range the user typed: the parameter swings between `from` and
`to`, and the slider base is irrelevant while the modulation is on. This matches
the UI (“in numbers from … to”) and is what baking writes:

```js
// panel state: { path, from, to, seconds, shape }
instruments.keys.pad.cut = sine.slow(4).range(200, 1400)
```

Trade-off: the base slider no longer contributes while MOD is on. Downstream
modifiers still apply, e.g.
`keys.pad.cut.mul(autoAt('keys.pad.cut')).mul(perlin.slow(16).range(0.8, 1.2))`
(`tracks/_selected/03-cold-rooms.js:413`) still multiply the absolute signal;
only the slider’s own value is dropped. Press **Off** to restore the base.

A **multiplier** mode is the planned next step and is more composable
(`path = path.mul(signal)`), but it needs `lo`/`hi` ratios instead of absolute
numbers, so it is a separate mode rather than the v1 default.

### 3.1 Steps mode

The **Steps** tab is a hold-style step sequencer for one parameter: 2–16
absolute values (default 4). Each cell has a `×` (remove, from the middle too)
and a `+` (insert a new step after it); **+ add step** appends. Values are
clamped to the slider range. The tempo controls are musical, not seconds:

- `rate` **16 / 8 / 4** — steps per cycle (16th / 8th / quarter at one cycle per
  bar);
- `× len` **×1 / ×2 / ×4 / ×8** — each step lasts 1/2/4/8× longer (slower);
- **triplet 3:2** — each step is 2/3 of its straight length (3 steps over 2).

Step length in cycles is `mult / rate · (triplet ? 2/3 : 1)`. Baked code:

```js
'keys.pad.cut': { steps: [200, 400, 800, 1400], rate: 4, mult: 2, triplet: false },
// applied as:
node[keys[keys.length - 1]] = cat(...m.steps).slow(sc); // sc = mult/rate·(triplet?2/3:1)
```

`cat(...)` is one value per cycle and `slow(sc)` sets the step length, so the
pattern is tempo-locked. A stepped pattern keeps its `part` spans under
`pure(1).mul(sig)`, so it does not need the LFO’s `.segment(32)`; steps hold
(staircase) rather than glide. The live preview computes the current step index
from `cps` and the same `mult/rate` formula.

## 4. Live mode (panel-only)

- Per-knob state `{ from, to, seconds, shape, phase0 }` in `modLive`. It lives
  only in the panel; a reload drops it until the modulation is baked.
- A ~30 Hz `requestAnimationFrame` loop while at least one MOD is on computes
  `u = sine/tri(t / seconds)` and `v = from + (to - from) · u`, clamps to the
  slider `min`/`max`, and writes `values['slider_' + anchor]` directly. **Never
  a CodeMirror edit** — that would spam undo and the transpiler.
- **OK** starts or updates the preview; **Off** restores the base value; `vol`
  is skipped (the mixer owns it).

### Control-rate caveat

Strudel reads controls **per event**, so the live LFO is a stepped, control-rate
modulation: it moves when the next hap is scheduled, not continuously inside one
long held note. Excellent for drums and sequenced material; a single long pad
note will not sweep within the note. A truly continuous LFO would need an
audio-rate node on the instrument, which the panel cannot reach per parameter.

## 5. Baked mode

### 5.1 Format — real code, `panelMod`

Bake writes a real object and a small apply loop, placed after the instrument
tree / destructure and **before the first `$:` block**. Only the start/end lines
are markers; the data is code:

```js
// panel:mod:start — generated, edit in the A popover
const panelMod = {
  'keys.pad.cut': { from: 200, to: 1400, cycles: 4, shape: 'sine' },
};
for (const [path, m] of Object.entries(panelMod)) {
  const keys = path.split('.');
  let node = instruments;
  for (const key of keys.slice(0, -1)) node = node[key];
  const wave = m.shape === 'tri' ? tri : sine;
  node[keys[keys.length - 1]] = wave.slow(m.cycles).range(m.from, m.to).segment(32);
}
// panel:mod:end
```

The loop covers every consumer at once (`instruments` is the tree the panel
reads; destructuring `keys` shares the same object). `sine`, `tri`, `.slow`,
`.range`, `.segment` are native to stock strudel.cc. `cycles = seconds × cps` at
bake time, so an 8-second cycle becomes `cycles: 4` at cps 0.5.

**Why `.segment(32)`.** A plain signal multiplied by a per-cycle pattern —
`dir.mul(pitch)` where `dir` is `pure(1)` (`instruments/strudel/granular/granular-trio.js`)
— collapses to one value per cycle: the multiplication takes the signal at the
cycle start and holds it. That is heard as a 3-step LFO (−24 / 0 / +24 for a
±24 pitch range). Segmenting the signal into 32 haps per cycle preserves the
movement through that multiplication. The live preview never had this problem
because it re-reads the ref on every scheduler query.

### 5.2 Round-trip rules

The code is the **source of truth**.

- **Read back on load.** Parse the `panelMod` object into
  `{ path, from, to, seconds, shape }` and populate the MOD UI. Hand-editing the
  object in code becomes the new state on the next bake.
- **Re-bake = replace the whole region.** Regenerate the object and the apply
  loop, replacing everything between the `panel:mod` markers. Idempotent: no
  stacking, no duplicate signals, stable ordering.
- **Bake out = remove `panelMod`, keep it live.** The code returns to plain
  `slider()` values, and the same `{from,to,seconds,shape}` immediately becomes
  an editable live preview, so you can retune it and bake again.
- **Off = stop.** Removes the path from `panelMod` and `panelAnim`, and stops the
  live preview, restoring the slider base.
- **One entry per path.** Merge, never duplicate.

### 5.3 Source-of-truth: live vs baked

Never run both at once — that is double modulation.

| Track state | Behaviour |
|---|---|
| no `panelMod` / `panelAnim` | panel live LFO drives the parameter |
| `panelMod` present (audio) | code is authoritative; the panel LFO is off; edits rewrite the object and re-eval |
| `panelAnim` present (visual) | panel drives the sliders from the object; no parameter is rewritten |

### 5.4 Cycle units

The UI shows **seconds**; both `panelMod` and `panelAnim` store **Strudel
cycles** (`cycles = seconds × cps`), so the panel and `signal.slow(n)` agree even
if the tempo changes. Shapes shipped: `sine`, `tri` (`perlin` is a possible
later addition).

### 5.5 Visual animation mode (panel-only)

**Save anim** writes a real `panelAnim` object at the very bottom of the file,
so it is easy to find and delete:

```js
// panel:anim:start — generated, edit in the A popover; delete to stop
globalThis.panelAnim = {
  'grain.g1.pitch': { from: -24, to: 24, cycles: 4, shape: 'sine' },
};
// panel:anim:end
```

The panel reads it in `buildKnobs` and hydrates the live loop, so the slider
keeps moving after reload and after re-eval. Stock strudel.cc treats it as inert
data (nothing is applied; use **Bake in** for audible modulation there). **Off**
removes it, and **Bake in** removes it for that path when an audio bake takes
over.

It must be an **assignment**, not `const panelAnim = …`: the panel transpiler
rejects a top-level `const` after a `$:` lane (“unexpected ast format without
body expression”), while an assignment expression evaluates. The reader still
accepts both forms; only the generated form uses `globalThis`.

### 5.6 Worklet CV (block-rate) — the middle ground

Everything above is **event-rate**: the panel writes `values[slider]` and the
scheduler reads the ref when it schedules an event, so an LFO is sampled at the
note onset. That is fine for drums and dense event streams; a long held pad will
not sweep inside the note.

For CV *inside* the note, the generator must live in the DSP and advance per
block. The faithful Plaits wasm already does this: `Voice::Render` reads its
`Modulations` once per block (128 frames ≈ 375 Hz at 48 kHz; 32-frame
sub-blocks ≈ 1.5 kHz if the worklet renders them). The Kabel engine can do the
same with `impulse`/`seq`/`hold` inside the source.

Model it as a **slot**, not a Strudel signal:

```js
// live: panel → worklet message; baked: this readable config.
// Place before the first `$:` like panelMod (or use globalThis.panelCV at the
// bottom, as panelAnim does).
const panelCV = {
  'plaits.voice': { src: 'lfo', dest: 'morph', shape: 'sine', rate: 0.25, depth: 0.4 },
};
```

- **live** — the panel holds the slot and posts it to the voice
  (`set_param`/message bus); the code has nothing.
- **baked** — write the slot object (same live/baked split, but the target is the
  voice config, not an `instruments` property).
- **unbake** — parse the block back into the UI.

This is a **sibling** of `panelMod`/`panelAnim`, not the same apply loop: those
assign native *patterns* to instrument properties; a worklet CV is a *config*
read by the source/worklet. The two can coexist (e.g. a baked LFO on `cut` plus a
worklet CV on `morph`). The prerequisite is a destination in the DSP: Plaits has
frequency/timbre/morph mod inputs; a plain slider-only instrument needs a
worklet that reads the slot.

## 6. Composition with existing systems

- **AUTOMATION / `autoAt(path)`** — applied by the track downstream, so
  `mod × auto` composes even with the absolute v1 signal. The panel never writes
  AUTOMATION values itself.
- **`tlOr(...)` section gains, mixer mute/solo** — unaffected: they multiply the
  gain path independently.
- **HOLD / SONG timeline** — the baked signal runs continuously; if a freeze is
  required, the live mode already only drives while playing.

## 7. Implementation sketch

Shipped in `web/panel.js` (search “MOD: an LFO”):

1. **State** — `modLive` (preview), `modBaked` (`panelMod`, audio) and
   `modVisual` (`panelAnim`, slider animation). Both code maps are parsed in
   every `buildKnobs`; a new track clears `modLive`, and a `panelMod` path drops
   its live entry.
2. **UI** — `makeRow` adds the 18×18 `.mod-btn` (“A”) for `path.length >= 3` and
   `name !== 'vol'`; `#modPop` holds the fields and OK / Bake in / Save anim /
   Bake out / Off / Close.
3. **Live loop** — `modTick` (one shared rAF, ~30 fps) writes `values[...]` and
   the row’s widgets directly; it skips `panelMod` paths.
4. **Bake** — `panelModRegion` builds the object + apply loop; `writePanelMod`
   replaces the `panel:mod` region or inserts before the first `$:`. `panelAnim`
   is written at the bottom by `writePanelAnim`. `evalMod` re-evaluates after an
   audio change.
5. **Read-back** — `parsePanelObject` reads `panelMod` / `panelAnim` (and the
   legacy `@modulation` / `@visual-modulation` comments) in `buildKnobs`.

Clamp every value to the slider `min`/`max`. Keep the cutoff floor rule: a
cutoff slider’s `min` is 50, never higher.

## 8. Edge cases

- Param copied into a primitive (`const c = keys.pad.cut` before `panelMod`) —
  the property override will not reach it; warn instead of silently misfiring.
- Tracks that rebuild a separate instrument object — fall back to usage-site
  rewriting, or refuse to bake that path.
- `vol` is owned by the mixer; do not bake LFO on it by default.
- The `panelMod` region must stay after the instruments definition and before
  patterns; `panelAnim` stays at the bottom.
- A track that writes `dir.mul(param)` with a per-cycle `dir` (e.g. `pure(1)`)
  freezes a plain signal to one value per cycle. Baked signals therefore carry
  `.segment(32)`; keep it, or swap the track to `param.mul(dir)`.

## 9. Effort

v1 landed at roughly the estimate: ~200 lines in `web/panel.js` (state, live
loop, popover, codegen) plus ~50 lines of CSS in `web/index.html`. No
sound-engine changes.

## 10. Open decisions

- Add a **multiplier** mode (`path = path.mul(signal)`) so the slider base
  survives; needs `lo`/`hi` ratio fields and a mode switch.
- Persist live (unbaked) modulation per track in localStorage, or leave it
  session-only so baking is the only durable state?
- Add `perlin` as a third shape.
- Cycle unit: keep seconds, or offer bars/cycles too?
- Steps: optional glide/smooth between values (v1 is hold) and swing.
- Steps: paste/clear a whole row at once.
