# Strudel pitfalls (our experience)

> **IMPORTANT. Rule #1 — any mini-notation only through `m(...)`.**
> In real strudel.cc the transpiler wraps **only double** quotes in `m()`.
> Single quotes stay a plain string:
> `n('3 4 5')` → `"3 4 5" is not a number, falling back to 0`;
> `s('bd*4')` → no kick; `struct('x*4')` → no grid; `note('c4 e4')` → silence.
> Our panel calls `miniAllStrings()` before eval and **masks** this bug,
> so a track can work in the panel and fall apart in strudel.cc.
> Rule: notes, `n`, `struct`, `s` with `*`/`<>`/`~`/`[]` — always `m('...')`.
> Plain data strings (UI manifest, sample names) — in single quotes.
> Variables and receivers count too: `const p = '<0 3 2 -1>/2'; p.mul(2)` gives
> `p.mul is not a function`; write `const p = m('<0 3 2 -1>/2')` and
> `n(m('~ 0@6 ~').add(roots))`, not `'~ 0@6 ~'.add(...)`.
> Inside `m` use **single quotes**: `m('...')`, never `m("...")`. The browser
> transpiler wraps double-quoted strings again, leaving a Pattern object inside
> a control: `[query] error: cannot parse as numeral: "object"` repeats while
> the track plays. Node checks do not catch this; scan each file with
> `rg -n 'm\("'`.
> `verify`/`arc` catch many of these at runtime, but a non-evaluated path can
> still slip — `m()` is the rule, not a workaround.

> **Rule #2 — CPU first: a track must not lag, not even in the intro.**
> A Kabel `.worklet()` hit = `new AudioWorkletNode` + `compileKabel(src)` on the
> main thread; `pat[n]` is baked in, so every note is a unique program (no
> cache). And Kabel `qf` is a biquad whose coefficients are **recomputed every
> sample** (`Math.sin`/`Math.cos`/`Math.pow` + 5 divisions, no caching even for
> constant freq/q) — one `qf` ≈ 10 oscillators. Therefore: ≤ 1 `qf` per voice;
> never a sustained pad/bass on `.worklet()` with LFO-driven `qf` cutoffs; hats
> ≤ 3–4 ugens; a pad goes on native `s('sawtooth')` + `lpf(...)` or 2 Kabel
> voices with a static filter. Cost order: sample < native osc+`lpf` < WASM <
> Kabel `.worklet()`. Count voices/biquads **per section** — `tools/cpu.mjs`
> only queries cycles 0..8 (the intro) and will happily report 20 voices/bar
> while the last section runs 69. Full table: `docs/rules.en.md` → CPU FIRST;
> probe: `~/.workbuddy-ai/skills/strudel-cpu-audit/SKILL.md`.

A short list of the gotchas we have already stepped on. Read it before
writing a track. Every item is a real breakage, not theory.

## Mini-notation and sources

- **Mini-notation strings — only through `m(...)`**: `note(m('d3 f3 a3'))`,
  `s(m('bd ~ sd ~'))`. In stock strudel.cc `note('d3 f3')` can go into the
  engine as a literal string — the melody is silent while the drums still sound.
- `m()` is `mini.m`; in the REPL it is global, in node checks it comes from
  `@strudel/mini`. Do not redefine it.
- **Double quotes = mini-notation.** The Strudel transpiler turns any string
  literal starting with `"` into `m("...")` (except `samples(...)` arguments).
  So an object with double quotes in the code breaks transpilation
  (`SyntaxError: Unexpected string`). Data strings — only in single quotes
  (or a tagged template). The UI manifest is a plain JS object with single
  quotes and unquoted keys: `{ switches: { gtr: ['riff','sparse'] } }`.
- `chord()` + `voicing()` live in the tonal package and exist in the browser,
  but are **not in `verify`** (only core+mini there). If you need a green
  `verify` — write explicit notes (`m('<[d3,f3,a3] ...>')`), not chord symbols.

## Event length and rhythm

- `s('white').struct('<x ~ ~ ~ ~ ~ ~ ~>')` does **not** give “one hit every
  8 bars”: `struct` slices on the cycle grid and retriggers every cycle —
  you get a hat. For one long event — `s('white').slow(8)`
  (one hap 8 cycles long) and put attack/sustain/release on it.
- `seg(n)` is **sampling the signal n times per cycle**; on a pattern with
  notes it multiplies the event count by n. `seg(8)` on a 3-note chord =
  24 events per bar, and if each one carries `dist` — that is 24 worklet nodes.
- `slow(n)` stretches an event, `fast(n)` speeds up a pattern. For “rare but
  long” — `slow`, for “more often” — `fast`/`struct`.

## CPU: oscillators and worklets

- `supersaw` is **7 oscillators per voice**. `s('saw,supersaw')` × 3 notes
  × `seg(8)` — already hundreds of oscillators per bar, the sound starts to
  break. Check with a number, not by ear.
- `shape`, `crush`, `coarse`, `distort` and `ftype('ladder')` are an
  **AudioWorklet per event**, the engine does not reuse them. On dense parts
  (16ths, `seg`) these are guaranteed dropouts. If you really need distortion —
  put it on rare long events, not on every step.
- `crush(n)` is **bit depth (1–16)**, not a 0–1 "amount". `crush(0.2)` crushes a
  break into near-silence; use 8–14 for audible grit. Hit this in
  `bigbeat/01-acid-breaks.js`; fixed in `02` (`crush: slider(12, 1, 16, 0.5)`).
- `npm run cpu -- tracks/<...>.js` counts worklets from the actual output.
  Budget: **up to ~150/s** is comfortable; 300+ breaks the sound on weak
  machines.
- `cpu` has a blind spot: it looks at the first 8 bars, so layers that enter
  later (VERSE 3 etc.) must be checked separately — temporarily raise their
  gate in the first section.
- A “heavy instrument” ≠ a loud one. Count events and oscillators first
  (`verify` prints “hits per bar”), then turn the volume.

## Distortion, drive and peaks

- **A high `distort()` drive must be compensated by gain — not by removing the
  distortion.** `distort` is a waveshaper with big make-up: `.distort(3–4)` at an
  untrimmed `distortvol` can raise peaks to +6…+10 dBFS while RMS barely changes
  (so it sounds “balanced” but clips). Keep the drive, lower `distortvol`
  (post-shaper volume) and/or the hit's gain, add a gentle
  `.compressor('-14:6:8:.003:.12')` on the distorted chain if needed, and trim
  the hot sustained mix layers (drone/pad) instead of deleting the effect.
- `shape` is a waveshaper too, with the same (even larger) make-up gain:
  uncompensated, drive 1 measured ≈ **+21 dB RMS** on the amen loop. Compensate
  with `shapevol` — the shape node's own postgain — not `postgain` (that is a
  separate post-node gain). Measure the curve instead of guessing: render the
  same material at drive 0 / 0.5 / 1 and match the RMS.
- Verify on audio: `npm run render -- <file> <begin> <cycles> /tmp/x.wav`. The
  rendered peak must be **≤ -1 dBFS with 0 clipped samples**. The tool's reported
  peak is the mono downmix — a hard-panned/wide layer can hit 0 dBFS on one
  channel while mono looks lower, so check the per-channel peak too.

## Sliders and the panel

- **A playback pause on panel edits or Ctrl+Enter is a synchronous main-thread
  stall, not an audio bug.** All panel actions and Ctrl+Enter go through
  `mirror.evaluate()` → `afterEval` → `buildKnobs` → `renderTimeline` →
  `scheduleMixPreview`. The known culprit: `stepRms()` called `pat.queryArc`
  once per quarter-bar bin (~568 calls, ~5 s on a 142-bar track), and the
  Strudel scheduler (`wh`, latency 100 ms, `skip query: too late`) drops a
  whole query window on any stall > ~150 ms. Fixed by time-slicing the RMS
  preview in 30 ms ticks. If a similar dip returns, profile `evaluate()` with a
  `queryArc` call-stack hook before touching the engine. Full report:
  `docs/panel-eval-pause.en.md`.
- **No negative literals in `slider(...)`**: the widget reads the raw
  literal, and `-2` is a unary minus → the value becomes `NaN`, the panel shows
  `NaN`, and the lane goes silent. Keep `0…N`, apply the sign in code
  (`oct.mul(-12)`).
- **One timbre — one slider.** Do not bind another instrument to someone
  else's `vol`: it cannot be found in the mixer, and it lives “in the shadow”.
- A slider outside the `instruments` tree with `min 0` and `step 1` is treated
  by the panel as a switch. Sliders inside the tree are normal knobs.
- The panel must not know track names, and metadata must not live in
  comments (they get erased). Declare roles and variants **in code** —
  `const UI = { ... }` — a plain JS object (strings in single quotes):
  `transport: { name, labels }`, `holdBar: '...'`, `switches: { name: [...] }`,
  `scenes: { name: { path: value } }`, `pads: [...]`, `mutes: [...]`,
  `defaultMutes: true`. The panel parses the literal itself (without eval).
  **Deprecated:** the comment markers `// @switches`, `// @scenes`, `// @pads`,
  `// @mutes`, `// @defaultMutes` are legacy fallbacks for old tracks only —
  never use them in new tracks. For tracks without a manifest the panel also
  falls back to the names `song`/`holdBar`.
- **A disabled layer must not play.** `gain(0)` still builds an
  oscillator/sample per event. Mute at the pattern level:
  `.mask(tlOr(key).fmap(v => v > 0.001))` (we have `gateOf(key)`), otherwise in
  INTRO/OUTRO the engine counts all disabled drums and strings for nothing.
  `node tools/levels.mjs <file> <bar>` now complains about events with zero
  volume.
- **One source per noise.** Do not keep two identical `s('white')` for a
  riser and “air”: brown/crackle/white are different timbres, but check that
  white noise is not duplicated.
- **Levels are constant across sections.** Do not do “quieter in the verse,
  louder in the chorus”: energy is density, filter, decay. Percussion is the
  exception. Balance check: `node tools/levels.mjs <file> <bar>`; the lead must
  not be 2× quieter than the pad.
- **A switch is drawn only if there is something to choose from.** The number
  of variants is the length of the array in `UI.switches` (legacy `@switches`
  labels are a deprecated fallback): ≥2 — a button group, one — not a switch. A
  single rhythm/variant is not exposed.
- Not every rhythm has to live in `grooves`: those are only the slots that
  `mode` switches. A single rhythm stays in the lane as is; one-off patterns
  (rim, toms with `sometimesBy`) are not exposed either. Need a switch — that is
  a separate switch (`autoSwitch`) and a key in the sections, not someone else's
  group.
- The panel mirrors the structure `instruments = { group: { instrument: { name, ...slider } } }`.
  Group = first level, instrument = second.
- `slider()` also works in stock strudel.cc (it is a signal), but our panel
  transpiles it into `sliderWithID` — do not rely on that in musical logic.

## Filters and automation

- `lpf` and `cutoff` are **the same control**; if you call both, the last one
  wins. Do not “stack” cutoff with them.
- **Event objects use the raw engine control names.** `lpf`/`hpf` are pattern
  methods: `.lpf(x)` writes `cutoff`, `.hpf(x)` writes `hcutoff`. A helper that
  returns `pure({ s, lpf: 500 })` is silently ignored — write `cutoff: 500` and
  `hcutoff: 500`. Same family: `shapevol` (shape postgain) vs `postgain` (post
  node), `distortvol` (distort postgain). If a knob does nothing, check the
  control param map before blaming the slider.
- `lpenv` is the filter envelope depth **in octaves** (can be < 0), while
  `lpa`/`lpd`/`lpr` are seconds. It is not an LFO.
- LFO on cutoff, if you need it slow: `sine.slow(n)` (n — bars per cycle),
  not `sine.fast`. Controls are sampled at event onset — on sparse notes you
  get stepped movement, on 16ths — almost smooth.
- `AUTOMATION` must be **native**: `autoCurve` builds `arrange` from
  `pure`/`saw.range`. The panel only draws points. In stock strudel.cc it
  must sound without the panel.
- The `autoCurve` prefix before the first point is `pure(1)`, otherwise the
  layer sounds dull from the very start.
- `tlCurve` **carries the last value forward**: if a new key appears in only
  one section, it stays on in all subsequent ones until you explicitly set `0`.
- Switches declared via `autoSwitch` are interactive **only in LOOP**.
  In SONG/HOLD their value comes from TIMELINE, the buttons change nothing —
  the panel hides them. If you need a switch that always works, do not tie it
  to `autoSwitch`/sections.
- `AUTOMATION` is only for SONG. In LOOP it must not change the sound:
  `autoAt = autoCurve*songGate + loopGate + snapshot*holdGate` (in LOOP → ×1,
  in HOLD → the value at `holdBar`). Otherwise the track “drifts” in filters
  during the loop.
- **One reverb config per orbit, not per lane.** `superdough` keeps one
  `ConvolverNode` per orbit and **regenerates its impulse response** whenever
  `roomsize`, `roomfade`, `roomlp`, `roomdim` or `ir` differs from the last
  value it saw on that orbit (`Cc(t,e) => t !== undefined && t !== e` →
  `reverbNode.generate(...)`). Lanes that share an orbit but pass different
  `roomlp` (e.g. 5000 / 7000 / 1500) make it rebuild the IR on **nearly every
  event** — an 8 s IR recreated several times a second. That, not the
  oscillators, is what drops the sound. Keep **one `roomsize` and one `roomlp`
  per orbit**; get “darker/brighter tail” from `room(...)` send or the dry
  filter, not from per-lane `roomlp`. If a lane truly needs a different tail,
  give it its own orbit (costs one more convolver) — but prefer unifying.
  Checked in `06-acid-haze`; unifying `roomlp` per orbit fixed the dropouts.
- `gain` before `stut()`/`echo()` is useless: they overwrite `gain`
  (`pow(feedback, i)`), the first copy goes out at 1.0 past the knob. Use
  `echoWith`/`withValue` or put the volume after.
- Volume after effects is `postgain`, but `npm run gains` looks at
  `gain` and complains “sounds at zero”. If a layer must be muted — put
  `gain` after `dist`/the filter, not only `postgain`.

## Pitch envelope (risers)

- `penv` is a pitch envelope in **semitones**, anchored by `panchor` (`0` =
  `[note, note+penv]`), shaped by `pattack` / `pdecay` / `psustain` /
  `prelease` **in seconds**. It moves *inside* one event, so a rising siren is
  one long note: `pattack` ≈ the event length. A `saw.range()` added to
  `note()` does **not** glide — a discrete event samples its value once at
  onset.
- Timeline values carry over: `tlCurve` keeps the previous section's value for
  any key a section omits, so a new layer must be listed in **every** section
  (`siren: 0`), or it stays on into the next part.

## Panning

- **`pan` is `0..1`, center is `0.5`**, not `-1..1`. So `.pan(-0.5)` clamps to
  `0` — hard left; `.pan(0.1)` is still left (`-0.8`). For “slightly left /
  slightly right” use `0.4` / `0.6`.
- **`<a b>` alternates per cycle, not per event.** With 8 slices and
  `.pan(m('<-0.1 0.1>'))` all 8 slices share one pan for the whole bar. For
  per-slice movement the pattern must list every slice:
  `.pan(m('0.4 0.6 0.4 0.6 0.4 0.6 0.4 0.6'))`.

## Samples and noise

- `s('white')`, `s('pink')`, `s('brown')` are generators with a looped buffer;
  a long event stretches as needed, but `brown` is noise, not a tone.
  If you need a “tonal drone” — a resonant filter (`bpf`/`lpf` + `q`)
  at the note frequency, not just noise.
- `hpf` above the fundamental kills the body: on low notes either lower `hpf`,
  or raise the register.
- `struct('<x ~ ...>')` on a sample is the same per-cycle retrigger; for “one
  time every N bars” you need `slow(N)` and a gate from the timeline.

## Checks and file structure

- `npm run verify -- tracks/...` is the single source of truth about whether
  patterns parse and what actually lands on the 1/16 grid. It must exit 0.
- `gains` catches “sounds at zero volume” (usually `stut`/`echo`).
- `tension` (if there is a `// @roots ...` marker) is a random-dirt detector,
  not a judge: deliberate dissonance can stay.
- `verify` wraps every `$:` block in `P(...)`. Therefore **continuation lines
  of a block must start with two spaces**, and closing brackets of nested
  `stack(...)` must also be indented, otherwise the check fails
  with “missing )”.
- Move helper constructs into `const` before the block, and leave one line in
  `$:` (`$: stack(a, b, c)`) — so both the check and the panel read the file
  the same way.
- **Never sample a pattern with `queryArc(t, t + 1e-6)`**: Strudel's cycle
  splitter takes a ~1 ms pathological slow path on a 1e-6 span (vs ~0.013 ms
  for `1e-4`). Use `t + 1e-4` (still far below a 16th step) and sample
  bar-level params once per bar, not once per 16th slot — repeating it per
  step multiplies the cost into seconds per bar and drops the sound.
