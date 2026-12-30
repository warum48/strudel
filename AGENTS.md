# Project agent rules

## 🛑 CPU FIRST — nothing may lag (read before writing any voice)

A track must play without dropouts from **bar 1**; the intro is not a free zone.
Standing requirement of Vadim (2026-12-25): "CPU first, не должно ничего тормозить".

- **Every `.worklet()` hit = `new AudioWorkletNode` + `compileKabel(src)` on the
  main thread.** `pat[n]` values are baked into the source → each note is a
  unique program, nothing is cached. Count voices per bar in **every section**
  (`tools/cpu.mjs` only probes cycles 0..8, i.e. the intro — it under-reports).
- **Kabel `qf` is a biquad recomputed every sample**: `BiquadFilter.update` runs
  `Math.sin` + `Math.cos` + `Math.pow` + 5 divisions per sample, with no caching
  even for constant freq/q. One `qf` ≈ 10 oscillators. **The budget is
  biquads, not oscillators**: ≤ 1 `qf` per voice, never 2–3, never on a voice
  that sounds for the whole track.
- **Never put a sustained pad/bass on `.worklet()` with LFO/envelope-driven
  `qf` cutoffs.** It is the floor that never drops. Pad = native
  `s('sawtooth')`/`s('sine')` + `lpf(...)` (pooled native biquads), or Kabel
  with 2 voices and a static filter.
- Hats / percussion firing 8–16× per bar: ≤ 3–4 ugens (1–2 `pulse` + `noise` +
  at most 1 `qf`), or a sample.
- Cost order, cheapest first: **sample** (one native BufferSource, no worklet)
  → native superdough osc + `lpf` → WASM voice (C DSP, still one worklet node
  per note) → Kabel `.worklet()` (JS DSP, compiled per note).
- Before delivering: count voices/biquads per section (probe in
  `~/.workbuddy-ai/skills/strudel-cpu-audit/SKILL.md`) and render the intro.
- Optimization candidates ranked by payoff/risk, plus the safe rollout checklist
  (opt-in flags, A/B render, click metric, one candidate per commit):
  **`docs/OPTIMIZATION.en.md`**.

## WASM plugins & voices — read this first

When the task is a new `.wasm` DSP plugin — an **effect** (SFX, like Clouds /
Monsoon / Glitch Master) or a **synth voice** (`s('<name>')`, like Braids /
Buchla 259) — read **`docs/WASM-PLUGINS.en.md`** before editing. It is the
agent playbook: native C ABI, manifest, build, SFX (`web/wasm-sfx.js`
`EFFECTS`) / voices (`web/strudex-voices.js` `VOICES`), tempo sync, tests and
delivery. Reference implementations: `instruments/wasm/strudex-wasm/`,
`instruments/wasm/glitch-master/`, `instruments/wasm/braids/braids-wasm-100.js`,
`instruments/wasm/buchla/buchla-259-wasm-100.js`. Voices get one WASM instance per
sounding note from a bounded pool (like Kabel `.worklet()`), never a shared
instance + gain-tap stealing. Never create+dispose a WASM instance per note:
Chrome caps a page at ~124 live `WebAssembly.Memory` reservations and frees
them only on GC, so per-note instances OOM after ~124 notes (see
`docs/WASM-PLUGINS.en.md` → Voices).
When shipping a plugin: run its tests/gates, then commit, push and run
`bash tools/deploy-vps.sh` if the user asked to ship.

## Complex instruments (pattern helpers) — read this first

When the task is a new **complex instrument**: a generative lane like
Windchimes / IDM Drummer (auto-drummer, auto-pads, ...) that any track can
insert with **ADD COMPLEX INSTRUMENT**, read
**`docs/COMPLEX-INSTRUMENTS.en.md`** before editing. It covers `web/<name>.js`,
the panel scanner/`HELPER_INSTRUMENTS`, the add-menu block, Node checker wiring
(`tools/panel-helpers.mjs`), help pages and the headless probe.
For an **external** complex instrument module (no repo edit, imported via
☰ → **Instruments** from pasted JS, URL or file), read
**`docs/EXTERNAL-INSTRUMENTS.en.md`** — it has the module contract, copyable
template, `wa` audio hook and a paste-ready FM6 example at
`incoming/fm6-strudel-wasm/fm6-external-instrument.js`.

## Docs & style loading — on demand only

**Never preload the docs tree.** Read a doc only when the current task needs it.

- **A style/genre is named** (e.g. "coldwave", "big beat", "khmer") → open that
  style's docs (`docs/<style>/…`) and, when writing code, `docs/rules.en.md` +
  `docs/pitfalls.en.md`. Do **not** read other styles.
- **No style named / general question** → open only the single file that answers
  it (`llms.txt` and the READMEs are indexes, not reading lists).
- **The user asks for a fresh take** — internet research, the agent's own
  knowledge, or explicitly "don't lean on our templates/docs" → **skip our genre
  docs and style recipes** and use the requested source. The hard rules below
  still apply (mini-notation via `m(...)`, slider `cut` min 50, no acoustic
  imitation, stock-strudel.cc compatibility).
- Do not open `docs/theory.*`, `docs/practice-atlas.*`, `docs/references.*` or a
  second genre "for completeness".

## Slider lower bounds — cutoff must reach 50

**Every cutoff slider's lower bound (`min`) is 50, never higher.**
`cut: slider(160, 50, 400, 5)` — good; `slider(160, 60, …)`,
`slider(1200, 200, …)`, `slider(6500, 800, …)` — wrong: the filter cannot be
closed and the user cannot tame the layer. `min` below 50 (e.g. bass `40`) is
fine. This is a standing request, not a per-track nicety — apply it when writing
any track without being asked. Details: `docs/rules.en.md` → “Slider ranges”.

## Distortion drive must be compensated by gain — never by removing the effect

**AI tends to set `.distort(3–4)` and leave `distortvol` too high: the track clips
hard (`+6…+10 dBFS` peaks) while its RMS barely changes. Keep the distortion
amount and compensate it with volume** — lower `distortvol` / the hit gain, add a
gentle `.compressor('threshold:ratio:knee:attack:release')` if needed, and trim
the hot sustained layers (drone/pad) rather than deleting the effect.

**Inside event objects use the raw engine controls**: `cutoff` / `hcutoff` (not
`lpf` / `hpf` — those are pattern methods that write these controls), and
`shapevol` (shape postgain) / `distortvol` (distort postgain) rather than a bare
`postgain`. A `lpf:` key in `pure({...})` is silently ignored. `shape` has a big
make-up gain too: compensate with `shapevol` and verify with a render. A delivered
track's rendered peak must stay **≤ -1 dBFS with 0 clipped samples**: check with
`npm run render -- <file> <begin> <cycles> /tmp/x.wav`. Details:
`docs/rules.en.md` → “LEVELS AND ENERGY”, `docs/pitfalls.en.md` → “Distortion,
drive and peaks”.

## 303 cutoff automation — an ornament, not a law

**Cutoff automation on a 303 is a recommendation, not a standing requirement.**
Many tracks should open already acid from bar 1, or start the knob around 100.
A low sweep from ~80 upward belongs only to a genuine acid moment and only for a
short stretch — at most ~4 bars. Never let the track (or half of it) spend many
bars climbing out of a closed filter: that reads as a mute, not as a filter
move. A static `cut` knob is fine when the phrasing itself carries the acid.
The slider `min` still stays 50 (hard rule above). Details:
`docs/rules.en.md` → “303 cutoff automation”.

## "Dark" is low and weighty, not high horror

When the user asks for dark / darker, do **not** reach for high-register
tritones, squeaky resonant leads, b2 clusters in the top octave or "horror
movie" motifs. Dark = weight and shadow, not a scream.

- Keep exposed leads in the low/mid register (≈A3–A4), not A5 whistles.
- Prefer minor/modal harmony that stays consonant where the melody is exposed.
- Tame highs: LPF the lead, modest Q, no self-oscillating resonance.
- Use b2 / tritone sparingly, in low/mid voices, never as the lead hook.
- If you remove a dissonance, replace it with weight (low stab, sub, darker
  pad), not with more high notes.

## Activity lamps — label shared-sample lanes

**Add `.label('group.inst')` to any `$:` lane whose sample is shared with
another lane** — two melodic lanes on `sawtooth`, siren and riser both on
`white`, helper-built lanes (`rhodes`, `upright`, …). The panel matches haps by
label first; without it the fallback (sample → orbit → gain) can light the wrong
instrument once a section multiplier scales the gain. Do not label a combined
stack (snare + clap): a label lights every instrument in that lane, while their
distinct samples already separate them.

## Looping samples — one `cut` group per lane

**A `$:` lane built on a long looping sample (`s('amen').loopAt(4)`) gets
`.cut(n)` with a unique n.** A retrigger — including after a seek — then stops
the previous instance instead of layering the old tail under the new one. Use
the same group only when one voice is meant to interrupt another (open/closed
hat). Short one-shots and drum stacks with distinct samples do not need it.

## Theory page upkeep

The **running Strudel theory notebook** exists in two files:

- `docs/theory.en.html` — English, the primary notebook;
- `docs/theory.html` — Russian original, kept as reference and allowed to lag.

Both use the same dark style, code examples and table of contents.

- Whenever the user asks a **theoretical / "how does it work" question about
  Strudel** (mini-notation, `note`/`s`/`sound`, chords vs arpeggios, sliders,
  filters/cutoff, `stack`/`$:`, structure, `arrange`/`TIMELINE`, granular,
  effects, sample loading, etc.) — answer the question **and** add/update the
  matching section in `docs/theory.en.html` automatically. The user keeps this
  as a conspectus, so do not wait for a separate request. Update the Russian
  `theory.html` too only when it is cheap; it is an archive.
- **Only what was asked.** Do not add adjacent theory, background, or "for
  completeness" material. No overdose: short section, minimal code, no extra
  examples. If the question is narrow, the note is narrow.
- If the topic already exists, **extend that section** instead of duplicating.
- Keep the page's table of contents in sync when adding a new section.
- The pages are opened directly at `/docs/theory.en.html` and
  `/docs/theory.html`; intentionally **no link in the UI**. Do not add one
  unless asked.

## Track authoring hard rule

**Any mini-notation string must go through `m(...)`** — `note(m('c4 e4'))`,
`n(m('3 4 5'))`, `struct(m('x*4'))`, `s(m('bd*4'))`. In real strudel.cc the
transpiler auto-wraps only **double-quoted** strings; single quotes stay plain
strings and fail (`"3 4 5" is not a number`, missing kick/perc). The local panel
calls `miniAllStrings()` and hides this, so always verify the track in
strudel.cc too. Details: `docs/pitfalls.en.md` → Rule #1.

### AI delivery gate (track code)

Before saying a track is done:

1. **No bare mini strings**, including variables and receivers:
   - bad: `const p = '<0 3 2 -1>/2'; p.mul(2)` → `p.mul is not a function`
   - bad: `n('~ 0@6 ~'.add(roots))`
   - good: `const p = m('<0 3 2 -1>/2')`, `n(m('~ 0@6 ~').add(roots))`
   A string used as a pattern (or with `.mul/.add/.struct/.fast/...`) must be
   `m(...)`; plain data strings stay plain single-quoted strings.
   Inside `m` use **single quotes**: `m('...')`, never `m("...")`. The browser
   transpiler auto-wraps double-quoted strings again, which can leave a Pattern
   object inside a control and spam `[query] error: cannot parse as numeral:
   "object"`. Static guard: `rg -n 'm\("' <file>` must be empty.
2. **Run both gates** on the file and fix until exit 0:
   ```bash
   npm run verify -- tracks/<style>/<file>.js
   npm run arc    -- tracks/<style>/<file>.js
   ```
   `arc` evaluates the track in Node; a runtime error (e.g. `X.mul is not a
   function`) means no Tensions analysis and is a delivery blocker.
3. Run the usual `gains`, `cpu`, `levels`; open stock strudel.cc once and play.
4. Do not trust an external/AI-generated track: audit it with the same gate.
   The browser transpiler is more forgiving than the Node checks; “plays in the
   panel” is not enough.

Typical eval errors: `X.mul is not a function` (bare string variable),
`"..." is not a number` (bare single-quoted notes), empty `s`/`struct` grid
(bare mini string), `missing ) after argument list` (broken lane/chain).


## Production tracks (`tracks/_selected/`)

- `tracks/_selected/` is the public production set. Non-local hosts serve only
  these files; everything else under `tracks/` stays local.
- Production files use curated, user-facing titles/headers (e.g. `ACID JAZZ ·
  jazzy breaks` rather than the internal working name).
- Comments in production files must be official and useful to every user: no
  dev notes, version history, tooling commands, audition leftovers or
  "removed from the final track" notes.
- Keep the **code** of a production file in sync with its source track. When
  editing the source, port the same code change to its `_selected` copy;
  comments may stay curated. Current mapping (also in `docs/TRACKS.md`):
  - `00-jazzy-breaks` ← `bigbeat/04-acid-breaks-v4`
  - `01-mekong-sunrise` ← `techno/18-khmer-dub-v5`
  - `02-bodhi` ← `techno/17-halfstep-dub-v3`
  - `03-cold-rooms` ← `coldwave/03-cold-rooms-v3`
  - `04-ein-fest` ← `darkwave/01-static-confession`
  - `05-bright-road` ← `psytrance/02-acid-euphoria`
  - `new-track` is the starter, no source copy.

## Docs language

English is the default documentation language. New docs and updates go to the
English files (`README.md`, `docs/TRACKS.md`, `docs/PANEL.md`, `docs/CHECKS.md`,
`*.en.md`). Russian files (`README.ru.md`, the Russian `*.md` originals) are
archives: keep them, but let them lag unless a correction is cheap and factual.

## No legacy — simplify and refactor freely

This is a single-user project with no external consumers. Everything is ours to
change; there is no compatibility contract to keep.

- Do not build guards, special cases or tests for exotic edge cases — e.g. the
  natural-language word "minor" appearing in a comment. Keep parsing/simple
  logic simple.
- **No compatibility ifs for deprecated shapes.** When a track, helper or tool
  is chaotic or grows `if` branches for old formats/old code, refactor or
  rewrite it, update its callers and delete dead paths. Old files/formats do
  not need to be preserved "just in case".
- Prefer removing a legacy layer over adding another condition, alternate
  branch or migration shim. The current code is the source of truth; migrate
  existing files instead of living with both versions.
