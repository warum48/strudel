# BIA voice — v1 and full-clone plan

Status: **v1 implemented (`instruments/strudel/bia/bia-lite.js`); full clone pending.**
Target: a BIA voice that is good enough to feel like a module, then a full clone,
both **self-contained in the track**.

v1 confirmed in the local panel: all three modes play through the embedded Kabel
worklet (after the first user click, which loads AudioWorklets). Two local
gotchas: (1) the panel runs `miniAllStrings()`, so the Kabel source must be
built from **single-quoted** lines — a template literal gets parsed as
mini-notation; (2) `initAudioOnFirstClick` must run before worklets exist.

## 0. Decision in one line

Implement BIA as a **Kabel DSP program embedded as a string** in the track and
play it with Strudel's native `.worklet(BIA_SRC, ...params)` control:

```js
$: note(melody)
  .worklet(BIA_SRC, bia.pitch, bia.attack, bia.decay, bia.morph, ...)
  .gain(bia.vol)
```

One worklet per event; the six oscillators live **inside** it. No imports, no
external worklet file, no `samples()` sidecar — the track is one file and works
in our panel and (pending the week-1 spike) in stock strudel.cc.

Why this path: the bundled superdough turns `workletSrc` into a
`generic-processor` worklet via `compileKabel()`, and the Kabel library already
ships `zaw`, `sine`, `tri`, `pulse`, `adsr`, `fold`, `lpf`, `impulse`, `lag`,
`mix`, `out`. That is exactly "bake the worklet into the track".

## 1. What BIA is (facts that drive the design)

Noise Engineering **Basimilus Iteritas Alter** — 8 HP, a **single monophonic**
drum/percussion voice, one trigger, one output.

- 6 tonal oscillators + 1 noise oscillator.
- Three **mutually exclusive** modes:
  - **Skin** — additive, six oscillators;
  - **Liquid** — same + pitch envelope;
  - **Metal** — two 3-operator phase-modulated oscillators.
- Controls: Pitch, Attack, Decay, Morph, Fold, Harmonic, Spread, Range (B/A/T),
  Mode (S/L/M), Trigger/Hit.
- The six oscillators sound together *within* a mode, but they are one timbre,
  not independently playable voices. Two BIAs = two instruments, not one
  composite voice.

## 2. Architecture

- `web/voices.js` — author-time library. Each voice:
  - `id`, `name`;
  - `params`: knobs (name, label, min/max/step/default);
  - `trim`: fixed loudness calibration;
  - `kabel`: the DSP source template (string) with `pat[0..n]` placeholders.
- Track manifest:
  ```js
  const UI = {
    voice: {
      id: 'bia',
      active: 'bia',
      common: ['vol', 'pan', 'cut', 'res', 'room', 'delay'],
      params: { bia: ['pitch', 'attack', 'decay', 'morph', 'fold', 'harm', 'spread', 'mode', 'range'] },
    },
  }
  ```
- The panel inlines the chosen voice's `kabel` template and generates its
  sliders + `UI.voice` metadata. The exported track contains only the active
  voice — no dead sliders.
- Common block: `vol, pan, cut, res, room, delay` outside the voice. BIA has its
  own Attack/Decay, so **common ADSR is not applied to BIA** by default (it would
  be a second VCA). Revisit per voice.
- `.worklet()` inputs: `pat[i]` are slider values; `sFreq` / `sGate` are
  substituted by superdough per event.

## 3. Simplified v1 (what we build first)

Goal: a believable BIA *module feel* fast, then replace the DSP.

As built in `instruments/strudel/bia/bia-lite.js`:

- one Kabel source string, `mode` selects the branch with a ternary — only the
  chosen branch is built per event;
- Skin: 6 sine/zaw oscillators, Spread detune, Harmonic on upper gains, Morph as
  a sine↔saw crossfade, Fold, noise;
- Liquid: the same additive stack plus a pitched attack envelope (Penv);
- Metal: a 3+3 additive/FM-ish stack (simplified, not a true 2×3-op PM yet);
- shared ADSR from `sGate`, noise envelope, Fold, level compensation;
- params: `vol, root, attack, decay, morph, fold, harm, spread, noise, penv,
  cut, res, room, delay`;
- top-level switches: `mode` (skin/liquid/metal) and `range` (bass/alto/treble,
  a ±2-octave note offset, like the hardware B/A/T);
- `pat[0..8]` = attack, decay, morph, fold, harm, spread, noise, mode, penv;
- one instrument, one voice; a second BIA is a second instrument.

Clean end: `fold 0` is a true bypass — the source pre-scales by 0.2 and the knob
maps to 0..8 internally, so the wavefolder is not applied at the minimum
(measured high-frequency share: fold 0 < 0.35 < 1). `noise`, `spread`, `harm`,
`morph`, `penv`, `res`, `room`, `delay` at 0 are dry/clean. The cutoff floor
(min 50) is intentionally dark; open `cut` for brightness.

Not in v1: exact Infinifold, variable sample rate / hardware aliasing, exact
wavetable morph, per-oscillator envelope curves, exact B/A/T calibration.

Deliverable (done): the track plays all three modes in the panel. CPU report and
A/B tuning are still week-1/2 work.

## 4. Full clone — four weeks

### Week 1 — spike, core, benchmark

Status: panel spike done — `.worklet(KABEL_SRC, ...)` with `pat[i]`, `sFreq`,
`sGate` plays all three modes. Remaining: stock strudel.cc playthrough, CPU
bench, parameter smoothing.

- Verify `.worklet(KABEL_SRC, ...)` end-to-end in the panel **and** in stock
  strudel.cc (source string, `pat[i]`, `sFreq`, `sGate`).
- Build the Kabel voice skeleton: 6 oscillators, per-oscillator ADSR, noise,
  shared pitch/range; parameter smoothing; level compensation.
- Benchmark: 8 / 16 / 32 simultaneous voices; glitch test; document CPU.
- Exit criteria: audible 6-osc voice, self-contained track, CPU numbers.

### Week 2 — Skin / Liquid, morph, Harmonic, Spread, Fold

- Wavetable-style Morph (sine → tri → saw → square) per oscillator.
- Harmonic: per-oscillator decay/loudness and how many modes are audible.
- Spread: harmonic → inharmonic frequency ratios (prime-ish spacing).
- Infinifold: threshold reflection, dynamic stages, impulse at extrema, level
  compensation.
- Liquid pitch envelope.
- A/B against BIA reference recordings; note differences.
- Exit: Skin/Liquid close enough to demo; no CPU regression.

### Week 3 — Metal, Range, aliasing, optimization

- Metal: two 3-operator PM oscillators, ratio/spread and aliasing character.
- Range calibration (B/A/T is already exposed as a ±2-octave note offset).
- Optimize: precompute wavetables, avoid per-sample allocation, k-rate params,
  voice cap; oversampling or variable-rate approximation if needed.
- Exit: all three modes, full param set, desktop 8 voices comfortably, mobile
  target met or documented.

### Week 4 — integration, UI, export, QA

- `web/voices.js` entry, common block, voice picker, `UI.voice` grouping.
- Bake/export: Kabel source + sliders + `UI.voice` into the track; verify in
  stock strudel.cc.
- Demo track, docs, CPU checks on desktop/mobile, regression notes.
- Prepare the generic interface for Plaits.
- Exit: shippable full BIA voice + demo + docs; `npm run cpu` / `arc` pass.

## 5. CPU / benchmarking

- Model: one `generic-processor` worklet per event, 6 oscillators inside. This
  is far cheaper than six native `s()` layers per hit.
- Desktop targets: 8 voices < ~10–15% of one core; 16 voices < ~25%; 32 voices
  stress-only.
- Mobile: 8 voices < ~30%; cap if needed.
- Method: offline render wall-time + real-time glitch test + subjective A/B.
  A dedicated bench script (`tools/bia-bench.mjs`) should be added in week 1.

## 6. Risks / open questions

- `.worklet()` / Kabel is the critical dependency: verify in the week-1 spike;
  it is browser-only (the Node postinstall stubs `@kabelsalat/web`, so
  `npm run verify` cannot execute Kabel).
- Fidelity: exact Infinifold and hardware aliasing are the hardest; without
  hardware A/B we tune by ear/reference recordings.
- Common ADSR for BIA: default is off; decide whether a post-VCA envelope is
  useful.
- Track size: the Kabel source string is embedded; acceptable, but keep it
  minified/readable and versioned.
- Stock strudel.cc support depends on the deployed Strudel version; the spike
  must confirm.

## 7. Plaits (future)

Plaits is a macro-oscillator with many models. Use the same voice interface:

- `web/voices.js` entry per model/voice;
- Kabel/worklet source with `pat[i]` params;
- common block + `UI.voice` + export;
- start with 3–4 models, not all.

The BIA work establishes the pattern: one worklet voice, inlined source,
self-contained track, shared common block, CPU budget.
