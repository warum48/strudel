# Plaits (Mutable Instruments) — long-running import plan

Status: **engine v1 (24 branches); Kabel macros aligned with the original; faithful wasm tier in the panel.** The engine is `tracks/synthesis/plaits/strudel/plaits-engine.js`: one embedded Kabel worklet, a model switch, shared macros/ADSR/fold; branches so far: all 24 models (VA, Additive, Noise, FM, Chord, Swarm, Chiptune, VCF, String, Waveshaping, Kick, Snare, Hat, Wavetable, Grain, Speech, Particle, Modal, Wave Terrain, Phase, Six-Op A/B/C, String Machine). Source: `pichenettes/eurorack`,
`plaits/dsp/engine/*`, MIT (STM32F projects). Keep the copyright notice in any
ported DSP.

## 1. Goal

Bring Plaits' synthesis models into the panel as switchable voices, **one model
at a time**, with the same macros:

- `harmonics` (0..1)
- `timbre` (0..1)
- `morph` (0..1)
- common: `vol`, `root`, `attack`, `decay`, `cut`, `res`, `room`, `delay`

Two fidelity tiers:

1. **Inspired** — native Strudel / Kabel approximation, self-contained, works in
   stock strudel.cc. Fast, useful, not bit-exact.
2. **Ported** — a faithful Kabel/WASM implementation of the C++ DSP. Slower, one
   model at a time.

Never call an inspired model a clone; the plan tracks the tier.

## 2. Source map

- Engines: `plaits/dsp/engine/*.cc`
- Oscillators: `plaits/dsp/oscillator/*.h`
- Voice macros/envelopes: `plaits/dsp/voice.cc`, `engine/engine.h`
- Model order: `plaits/dsp/voice.cc` (`engines_.RegisterInstance`)
- License: MIT (see the header of every `.cc`; README: STM32F = MIT)

Reference clone used for research: `/tmp/eurorack` (not committed).

## 3. Models (24)

| # | Model | Engine | Tier | Status |
|---|---|---|---|---|
| 0 | Virtual Analog VCF | `virtual_analog_vcf_engine` | inspired | **done** |
| 1 | Phase Distortion | `phase_distortion_engine` | inspired | **done** |
| 2 | Six-Op FM A | `six_op_engine` | inspired | **done** |
| 3 | Six-Op FM B | `six_op_engine` | inspired | **done** |
| 4 | Six-Op FM C | `six_op_engine` | inspired | **done** |
| 5 | Wave Terrain | `wave_terrain_engine` | inspired | **done** |
| 6 | String Machine | `string_machine_engine` | inspired | **done** |
| 7 | Chiptune | `chiptune_engine` | inspired | **done** |
| 8 | Virtual Analog | `virtual_analog_engine` | inspired | **done** |
| 9 | Waveshaping | `waveshaping_engine` | inspired | **done** |
| 10 | FM | `fm_engine` | inspired | **done** |
| 11 | Grain | `grain_engine` | inspired | **done** |
| 12 | Additive | `additive_engine` | inspired | **done** |
| 13 | Wavetable | `wavetable_engine` | inspired | **done** |
| 14 | Chord | `chord_engine` | inspired | **done** |
| 15 | Speech | `speech_engine` | inspired | **done** |
| 16 | Swarm | `swarm_engine` | inspired | **done** |
| 17 | Noise | `noise_engine` | inspired | **done** |
| 18 | Particle | `particle_engine` | inspired | **done** |
| 19 | String | `string_engine` | inspired | **done** |
| 20 | Modal | `modal_engine` | inspired | **done** |
| 21 | Bass Drum | `bass_drum_engine` | inspired | **done** |
| 22 | Snare Drum | `snare_drum_engine` | inspired | **done** |
| 23 | Hi-Hat | `hi_hat_engine` | inspired | **done** |

## 4. Architecture

- `web/voices.js` gets `PLAITS_MODELS` (id, name, number, colour, params,
  status) plus one `plaits_*` voice entry per implemented model.
- `tracks/synthesis/plaits/strudel/plaits-lab.js` is the working switchboard: one instrument
  `plaits.voice`, a top-level `model` switch, one masked lane per implemented
  model. The panel's `UI.voice` hides irrelevant model params if any.
- Each lane uses the same common melody/rhythm; model-specific lanes use
  `HARMONICS`, `TIMBRE`, `MORPH` macros.
- Export stays self-contained; inspired lanes use native controls, ported lanes
  embed Kabel (or a WASM loader) directly in the track.

### Faithful integration (panel only)

The accurate Plaits is a **separate, panel-only instrument** — the real 24-engine
DSP, not an imitation:

- `web/plaits.wasm` — Plaits DSP compiled from the MIT Rust port
  (`sourcebox/mi-plaits-dsp-rs`, based on Émilie Gillet's MIT firmware); see
  `web/plaits-NOTICE.txt`.
- `web/plaits-worklet.js` — AudioWorklet processor; one persistent wasm instance
  (a Plaits module is monophonic) with an audio-clock gate.
- `web/plaits.js` — `setupPlaits({ core, wa })` registers the
  `engine/harmonics/timbre/morph/lpg/aux` controls, the worklet URL and the
  `s('plaits')` superdough source.
- `web/panel.js` calls `setupPlaits({ core, wa })` with the vendored Strudel
  instance (so the registration lands in the editor's core/superdough).
- `tracks/synthesis/plaits/wasm/plaits-faithful.js` — the demo; hidden from the intro.

Track usage:

```js
note(MEL).s('plaits')
  .engine(0)            // 0..23, hardware order
  .harmonics(.5).timbre(.5).morph(.5)
  .decay(.5).lpg(.5).aux(0)
  .lpf(6000).lpq(1).room(.2).delay(.1).gain(.6)
```

One wasm voice is shared by all events; each event gets its own gain tap so
superdough applies `gain/lpf/room/delay` per note. That is cheap and matches the
monophonic hardware. Do not create one worklet per note — the wasm instance
memory runs out (this bit us).

This source is **not** available in stock strudel.cc; the Kabel engine remains
the stock-compatible voice. To rebuild the wasm, use the MIT Rust crate (or the
`noodlerack-dsp-build` Emscripten wrappers) and keep the NOTICE.

### Modulation matrix and CV (wasm)

The DSP already has the module matrix. In the C++ reference
(`/tmp/eurorack/plaits/dsp/voice.h`, `voice.cc`):

- `Patch` carries `frequency_modulation_amount`, `timbre_modulation_amount`,
  `morph_modulation_amount`;
- `Modulations` carries `engine/note/frequency/harmonics/timbre/morph/trigger/
  level` plus `frequency_patched/timbre_patched/morph_patched/trigger_patched/
  level_patched`;
- `Voice::Render` reads them **once per block** — real block-rate CV, not per
  event. Note: `harmonics` is added unconditionally (`p.harmonics = patch.harmonics
  + modulations.harmonics`), so it has **no** `harmonics_patched` flag.

The wasm exposes this through `plaits_set_param(id, value)`. Our
`web/plaits.js` currently sends only `ENGINE/NOTE/HARMONICS/TIMBRE/MORPH/DECAY/
LPG_COLOUR` plus `MOD_TRIGGER=22`, `MOD_LEVEL=23`, `TRIGGER_PATCHED=35`,
`LEVEL_PATCHED=36`. The other destinations (`MOD_ENGINE=16`, `MOD_NOTE=17`,
`MOD_FREQUENCY=18`, `MOD_HARMONICS=19`, `MOD_TIMBRE=20`, `MOD_MORPH=21`,
`*_PATCHED=32..36`) live in the Rust wrapper's param map, not in this file:
add them to `PARAM` and verify the IDs against the Rust source before use.

To drive the matrix: send the base patch as today, enable the matching
`*_PATCHED` flag, and feed the `MOD_*` input from a block-rate source (a worklet
LFO/stepper config, not a Strudel pattern). Fractional `MOD_ENGINE` is the
wrapper's engine crossfade (`engine_quantizer`); the current JS clamps `engine`
to an integer, so crossfade needs a JS change too.

This is **panel-only**: the faithful wasm path gets the matrix almost for free,
but the Kabel/stock-compatible engine (`plaits-engine.js`) would need the same
LFO/stepper implemented in Kabel. One wasm voice is monophonic; per-note CV or
polyphony needs a voice pool, not one worklet per note.

### Inserting the engine (contract)

Copy the block from `tracks/synthesis/plaits/strudel/plaits-engine.js`; `plaits-template.js` is
the minimal starter, `plaits-demo.js` puts the same voice in a short piece. The
track stays self-contained: the Kabel source is a single-quoted string array
compiled by Strudel's native `.worklet()` control (no imports).

Worklet inputs — the order in `.worklet(...)` maps to `pat[i]`:

| i | input | range |
|---|---|---|
| 0 | `harmonics` | 0..1 |
| 1 | `timbre` | 0..1 |
| 2 | `morph` | 0..1 |
| 3 | `model` | 0..23 |
| 4 | `decay` | 0.01..1.5 |
| 5 | `fold` | 0..1 |

`model` is a 0..23 `slider` driven by `UI.switches.model`. The engine's switch
order is `PLAITS_ENGINE_MODELS` in `web/voices.js`; it is deliberately **not**
the hardware order of `PLAITS_MODELS`.

The final `.mul([…][pat[3]])` is the per-model gain table. Recalibrate it with
`npm run rms -- <track>` after changing a branch; the reference is ≈ −18.5 dB RMS
per model at 110 Hz with peaks < 1. `TRIM` (0.7) is the track-level gain on top.

```js
$: note(m('a2 c3 e3 a3').add(v.root))
  .worklet(PLAITS_SRC, v.harmonics, v.timbre, v.morph, model, v.decay, v.fold)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM))
  .label('plaits.voice')
```

The template and demo also contain the **native speech lane** and the two
`model.eq(15)` masks (worklet off for speech, speech lane off for the rest);
copy both lanes when inserting. Both starter files are hidden from the intro
(see `web/hidden-tracks.js`).

**Filter units inside the worklet.** `.lpf`/`.hpf`/`.bpf` are Kabel's two-pole
filters: their cutoff is **normalized 0..1** (clamped), not Hz. Passing
`200 + pat[1]*6000` left every filter wide open. Use `qf(input, type, Hz, QdB)`
instead: `0` LP, `1` HP, `2` BP, `3` notch; Q is in dB. Example:

```js
qf(saw, 2, 800, 18)          // band-pass at 800 Hz, Q ≈ 8
qf(saw, 0, 200 + pat[1]*6000, 1 + pat[2]*18)
```

`qf` reads the worklet global `sampleRate`; the offline tools set
`globalThis.sampleRate = 48000`.

### Macro map (engine branches, `pat[0..2]`)

| # | Model | harmonics | timbre | morph |
|---|---|---|---|---|
| 0 | VA | saw detune | sine↔saw | sub |
| 1 | Additive | bumps level | centroid | slope |
| 2 | Noise | filter offset | clock rate | Q |
| 3 | FM | ratio | index | feedback |
| 4 | Chord | chord color | saw layer | octave layer |
| 5 | Swarm | detune width | outer voices | extra detune |
| 6 | Chiptune | chord | arpeggio/inversion | shape (duty) |
| 7 | VCF | resonance | cutoff | waveform |
| 8 | String | dispersion | brightness | resonance |
| 9 | Wave | folded layer | fold amount | pulse mix |
| 10 | Kick | drive/fold | pitch env | click |
| 11 | Snare | HPF | noise band | body + Q |
| 12 | Hat | HPF | resonance | metallic pitch |
| 13 | Wavetable | odd partials | lower partials | upper partials |
| 14 | Grain | carrier ratio | density | 2nd layer |
| 15 | Speech | saw partials (native lane) | HPF (native lane) | vowel (native lane) |
| 16 | Particle | band center | density | Q |
| 17 | Modal | mode 1 | mode 2 | Q |
| 18 | Terrain | terrain scale | FM index | 2nd index |
| 19 | Phase | waveform mix | PD amount | pulse width |
| 20–22 | Six-Op A/B/C | index | index depth | ratio |
| 23 | String Machine | detune | cutoff | upper octaves |

Speech is **not a worklet branch**. Model 15 masks the worklet lane and plays a
second, native lane: `s('sawtooth').vowel(VOWEL)` using Strudel's own 5-band
formant filter (15 vowels: `a e i o u ae aa oe ue y uh un en an on`). `morph`
picks the vowel via `morph.mul(14).round().pick(VOWELS)`, `harmonics` sets the saw
partial count, `timbre` opens an HPF. This is stock-compatible and sounds much
closer to a voice than sine formants; it is still a fixed formant bank (no LPC /
prosody), because Kabel has no all-pole vocal-tract filter. The worklet's branch
15 is a cheap macro-responsive saw fallback for copying the block alone.

Every branch must answer all three macros; add a branch only when it does.

## 5. Workflow (one model at a time)

1. Read the engine `.cc` + its oscillator headers; note the actual mapping of
   `harmonics/timbre/morph`.
2. Add a lane to `plaits-lab.js` + label to `UI.switches.model` + `UI.voice`
   lists.
3. Add/update the `PLAITS_MODELS` and `plaits_*` entry in `web/voices.js`.
4. `npm run verify -- tracks/synthesis/plaits/strudel/plaits-lab.js` and `node --check`.
5. Browser check: model switch, macros, sound, no eval error.
6. `npm run cpu` if the lane is heavy; note the result here.
7. `npm run rms -- <track>` — per-branch loudness; recalibrate the gain LUT if a
   branch drifts by more than ~3 dB.
8. Update the status table (inspired/ported/planned).

### QA: CPU and loudness

- `.worklet()` builds one AudioWorkletNode per event, like `shape`. The `cpu`
  tool now counts it (`workletSrc`): the engine is **8 worklet/bar = 4/s** at
  120 BPM, far under the ~150/s budget.
- `npm run rms` renders every model branch offline through
  `@kabelsalat/lib`'s AudioGraph (same code as the browser worklet) and prints
  RMS/peak at a fixed 110 Hz note. The per-model gain LUT in `PLAITS_SRC`
  flattens all 24 branches to ≈ −18.5 dB RMS with peaks < 1.
- `npm run macros` renders each branch at H/T/M 0.5 vs 1 and compares samples:
  every worklet branch shows a clear difference (no dead knobs). Model 15 there
  is the fallback saw; the real speech lane is native and outside this probe.
  The first run exposed the filter-unit bug above and the speech mis-mapping —
  both fixed.
- Stock strudel.cc smoke test: the engine's `.worklet` + `qf` + `Math` + array
  tables compile and play there (the panel is not required).

## 6. Porting notes

- **Native-friendly first:** VA, FM, Additive, Noise, Chord, Swarm.
- **Kabel next:** Bass/Snare/Hi-Hat (envelopes + noise), Modal/String
  (resonators), Waveshaping (fold), Grain/Particle (buffers).
- **WASM last:** Six-Op FM, Wave Terrain, Wavetable, Speech — the C++ DSP is
  compact but the STM32/stmlib dependencies must be stubbed. Keep the original
  MIT notice.
- **CPU:** a model lane must not exceed the existing budget; use one worklet or
  one native `s()` layer per event, never a stack of 24 sines per hit unless it
  is a pad.

## 7. Checklist

- [x] Plan + source map + license note
- [x] `PLAITS_MODELS` catalogue in `web/voices.js`
- [x] `plaits-lab.js` scaffold (VA, FM, Additive, Noise)
- [x] Additive: `s('sawtooth').partials/randL` inspired lane
- [x] FM: `s('sine').fmi/.fmh` inspired lane
- [x] Noise: filtered `white`/`pink` inspired lane
- [x] VA: `supersaw` + sub/pulse inspired lane
- [x] Chord (inspired)
- [x] Waveshaping (inspired)
- [x] Swarm (inspired)
- [x] Bass Drum, Snare, Hi-Hat (inspired)
- [x] New 0-7 inspired batch (except Wave Terrain)
- [x] `plaits-new.js` lab in intro
- [x] **Engine v1** (`plaits-engine.js`): Kabel worklet, model ternary, all 24 models covered (24 branches)
- [x] Kabel ports: Noise/Bass Drum/Snare/Hat in the engine
- [x] Wave Terrain
- [x] CPU budget check (`npm run cpu`: 4 worklet/s) and per-model loudness calibration (`npm run rms`)
- [x] Packaging: insert template, demo track, engine voice entry (`web/voices.js`)
- [x] Faithful Plaits (panel): `s('plaits')` via wasm/worklet, all 24 engines
- [x] Speech: native Strudel `vowel` lane (model 15 masks the worklet; morph = vowel)
- [x] Macro pass: all 24 branches answer H/T/M (offline probe)
- [x] Filter units fixed inside the worklet (`qf` with Hz), levels re-calibrated
- [ ] Expose the wasm modulation matrix (`MOD_FREQUENCY/TIMBRE/MORPH` +
  `*_PATCHED`; `harmonics` is additive, no patched flag)
- [ ] Worklet LFO/stepper CV slots (panel live + baked), Plaits first
- [ ] Verify fractional `MOD_ENGINE` crossfade; add a voice pool before
  per-note CV / polyphony
- [ ] Wavetable/Speech/Six-Op/Wave Terrain (WASM investigation)
- [ ] A/B listening notes per model
- [x] Add `plaits-lab` to the intro after the first stable batch

## 8. Open decisions

- Exact place for the original MIT notice in the generated track.
- Whether ported models ship as Kabel source strings (preferred for
  self-containment) or as a WASM asset with a loader.
- How much of the Plaits output/aux pair to expose: one lane per output or a
  `pan`/`aux` macro.
- CV slot format (`{src, dest, rate, depth, shape|steps}`) and whether the
  source or the worklet owns it; one wasm voice is monophonic, so a voice pool
  is a prerequisite for per-note CV / polyphony.
