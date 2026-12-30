# Optimization candidates — what is worth trying, and how not to break the engine

Written 2026-12-30 after a review of CPU costs in the browser studio. Every
number below comes from source or a measurement in this repo, not from a guess.
Read the "Facts" section first: it kills several plausible but wrong ideas.

## Priority table

| # | Candidate | Where | Expected win | Risk |
|---|---|---|---|---|
| 1 | Worklet events per second (track-level) | track code | **high** | none |
| 2 | Kabel `qf` + sustained `.worklet()` pads | track code | **high** | none |
| 3 | Cache `compileKabel` / stop baking `pat[n]` into source | `web/vendor/strudel.js` (engine) | high, unmeasured | medium-high |
| 4 | One node + polyphony for WASM voices | `web/strudex-voices.js`, `web/fm6.js` | small (node/instance overhead) | high |
| 5 | Pool sizes, per-voice `MAX_VOICES` | `web/strudex-voices.js` | tiny | low |

## Facts to know before optimizing

- **Cost order (cheapest first):** sample → native superdough osc + `lpf` →
  WASM voice → Kabel `.worklet()`. WASM is *not* the expensive tier.
- **Worklet events per second is the real budget.** `shape`, `crush`, `coarse`,
  `distort`, `ftype('ladder')` and `.worklet()` each build a **new**
  `AudioWorkletNode` on **every event**, never reused (see the header of
  `tools/cpu.mjs`). Budget: up to ~150/s is comfortable, 300+/s starts dropping
  sound on weak machines. Measured: `tracks/techno/10-slowtrap.js` at 136 BPM
  worst mode = 33 worklet/bar = **19/s** (healthy).
  `tools/cpu.mjs` only probes cycles 0..8 (the intro) — it under-reports
  arranged tracks; count every section by hand when in doubt.
- **Kabel `qf` is a per-sample biquad** (`Math.sin` + `Math.cos` + `Math.pow` +
  5 divisions, no caching even for constant freq/q). One `qf` ≈ 10 oscillators.
  ≤ 1 `qf` per voice, never 2–3, never on a voice that sounds for the whole
  track.
- **Per-note pool is not a bug, it is the trigger contract.** superdough calls
  the trigger per hap and expects `{ node, stop }` to be a *private* node it
  connects into that hap's `gain` / `lpf` / `room` / `delay` chain and
  disconnects when the hap ends. A single shared node has to
  `disconnect`/`connect` on every trigger and cuts ringing voices mid-waveform
  → audible clicks (full case study: `docs/pitfalls.en.md` → "Clicks at note
  boundaries", FM6). Numbers: max jump 0.23 → 0.036, jumps > 0.05: 253 → 0.
- **Never create+dispose a WASM instance per note.** Chrome caps live
  `WebAssembly.Memory` reservations at ~124 per page and frees them only on GC
  (commit `b1ad7b9` — Buchla 259 died after ~124 notes). Pools exist for that.
- **Pool instances are lazy:** `acquireVoice` creates an instance only when no
  idle one is free, so a monophonic line holds 1–2 instances, not 16.
  Worst case: 3 voices × 16 = 48 + a few persistent effects — about half the
  ~124 ceiling.
- **Effects are already one persistent node each** (`clouds`, `monsoon`,
  `glitch`, `shred`, `scar`, `superverb`, `shimmer`, `afterneath`, `rainbow`,
  `avalanche`, `phase`, `phase12`, `chorus`, `envelope`, `filterbank`, `warps`,
  `beads`). Nothing to optimize architecturally there.
- **FM6 engine is already polyphonic** (`incoming/fm6-strudel-wasm/fm6_core.hpp`
  → `Voice v[MAXV]`, last patch param is max voices), but the adapter runs it
  with `max voices = 1`, one pooled node per note, on purpose (see clicks
  case study). `braids`, `buchla259`, `morph` are monophonic by design
  (`static` state in `instruments/wasm/strudex-wasm/src/*.c`).

## Candidate 1 — worklet events per second (start here)

No engine change. Measure a track with `npm run cpu -- <file>`, find the bars
where a lane fires `shape` / `crush` / `coarse` / `distort` / `ftype('ladder')`
/ `.worklet()` on every hit, and replace them with a sample or a native
oscillator + `lpf` where the effect is not the point. A 16th hat with `crush`
is 8–16 worklets per bar for a texture a sample gives for free.

## Candidate 2 — Kabel `qf` and sustained worklets

Also no engine change. On a sustained pad or bass, a `.worklet()` with an
LFO/envelope-driven `qf` is a floor that never drops: rewrite as native
`s('sawtooth')`/`s('sine')` + `lpf(...)` (pooled native biquads), or keep Kabel
with 2 voices and a static filter. Replace `qf` with a static filter and move
the sweep to a native `lpf` automation where possible.

## Candidate 3 — cache `compileKabel` (biggest potential engine win, unmeasured)

`compileKabel(src)` runs on the main thread for every `.worklet()` note, and
`pat[n]` values are baked into the generated source, so each note is a unique
program and nothing is cached (AGENTS.md → CPU FIRST).

Two-step idea:

1. Stop baking per-note numbers into the DSP source — pass them as worklet
   inputs instead (the same mechanism `wrapOscParams` / `rigLive` uses in
   `web/rig-model.js` / `web/hybrid-model.js`). Then the source text is stable
   across notes.
2. Memoize compiled programs by source string (LRU by text, not by note).

Where: `compileKabel` lives in the minified bundle `web/vendor/strudel.js`
(rebuilt by `tools/build-vendor.sh` from pinned npm packages — **do not
hand-edit**, a rebuild wipes it). Preferred route: wrap at our layer (pattern
method / sound registration) before touching the vendor bundle. If a vendor
change is unavoidable, keep it as a documented, separately committed patch and
re-verify stock `strudel.cc` compatibility.

Risk: medium-high — this is the shared DSP path. A/B render is mandatory.

## Candidate 4 — one node + polyphony for WASM voices

Gain is real but small: 1 worklet node + 1 `WebAssembly.Instance` instead of N
(saves per-node/port overhead and memory reservations; the per-sample math is
the same). It does **not** fix worklet-events-per-second or Kabel.

What makes it hard: the trigger contract above. A single shared node works only
if the host can route **per-note audio out of the worklet**. Without changing
superdough this is possible with a splitter tap:

- worklet declares `outputChannelCount: [16]` (8 stereo voices — `AudioNode`
  caps at 32 channels, so this is the maximum per node);
- `ChannelSplitterNode(16)` splits it into per-voice outputs;
- the trigger for a hap returns a private `GainNode` fed from that voice's
  splitter outputs; superdough connects it into the hap's FX chain as usual and
  disconnects it at the end — per-note `lpf/room/delay/gain` and release tails
  survive;
- per-note params must travel as messages with `note_on` (AudioParams are per
  node, so they become instrument-global).

Order of attack: **fm6 first** (its engine is already polyphonic — set max
voices 8, drop the per-note pool), behind an opt-in flag (`opts.poly` or a new
sound name) so the current per-note path stays default. `braids` / `buchla259`
/ `morph` need their `static` state turned into `Voice v[N]` first — only
mutable state must be duplicated; big read-only tables (`wt[...]`,
`sin_tab`, `grid`) stay shared.

Alternative without touching C: keep N module instances inside one worklet
node and sum them. 1 node, 1 port, still N `WebAssembly.Memory` reservations.

## Candidate 5 — cheap knobs

- Lower `MAX_VOICES` per voice name where a track never plays dense chords.
- Do not raise it blindly: 3 voices × 16 = 48 is already half of the ~124 cap.
- Do not add per-note `createModule`/dispose anywhere.

## How not to break the whole engine

1. **One change at a time, opt-in.** New behaviour behind a flag, a new sound
   name or a new helper; the default path stays byte-for-byte what it was.
2. **Do not hand-edit `web/vendor/strudel.js`.** It is generated by
   `tools/build-vendor.sh`; a rebuild overwrites manual edits. Prefer a wrapper
   in our own files (`web/strudex-voices.js`, `web/fm6.js`, templates under
   `instruments/wasm/strudex-wasm/js/`).
3. **Do not touch the shared trigger contract** (`registerSound` / superdough
   per-hap node). Add a parallel path, do not mutate the old one.
4. **Gates before merge**, in this order:
   - `npm run verify -- <file>` (pattern sanity);
   - `npm run render -- <file> <begin> <cycles> /tmp/x.wav` — peak ≤ -1 dBFS,
     0 clipped samples (AGENTS.md → "Distortion drive must be compensated");
   - **click metric** (`docs/pitfalls.en.md` → "How to measure a click"):
     `AnalyserNode` on the master, max `|x[i] - x[i-1]|` and count of jumps
     > 0.05 over a few seconds. Target: 0 jumps;
   - `npm run cpu -- <file>` before/after;
   - `npm run live -- <file>` (real strudel.cc REPL, headless Chromium).
5. **A/B render the same track** before and after; RMS is not enough — the FM6
   click bug had healthy RMS, even slightly higher than after the fix.
6. **Commit each candidate separately** so a regression can be reverted without
   dropping the rest. Rollback = switch the opt-in flag off.
7. **Measure before claiming.** If a change is not visible in `cpu.mjs`, the
   click metric, or an A/B render, it is not an optimization yet.

## Do not do (already tried, breaks)

- One shared node with `disconnect`/`connect` per trigger → clicks on every
  note (`docs/pitfalls.en.md`).
- Per-note `new WebAssembly.Instance` + dispose → OOM after ~124 notes.
- Moving a sustained pad onto Kabel `.worklet()` to "save a sample" → permanent
  CPU floor.
- Editing the vendored bundle by hand → lost on the next `build-vendor.sh`.
