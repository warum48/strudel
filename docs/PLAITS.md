# Plaits (Mutable Instruments) — long-running import plan

Status: **engine v1 (24 branches) + all 24 models inspired; faithful ports/tuning next.** The engine is `tracks/synthesis/plaits-engine.js`: one embedded Kabel worklet, a model switch, shared macros/ADSR/fold; branches so far: all 24 models (VA, Additive, Noise, FM, Chord, Swarm, Pulse, VCF, String, Waveshaping, Kick, Snare, Hat, Wavetable, Grain, Speech, Particle, Modal, Wave Terrain, Phase, Six-Op A/B/C, String Machine). Source: `pichenettes/eurorack`,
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
- `tracks/synthesis/plaits-lab.js` is the working switchboard: one instrument
  `plaits.voice`, a top-level `model` switch, one masked lane per implemented
  model. The panel's `UI.voice` hides irrelevant model params if any.
- Each lane uses the same common melody/rhythm; model-specific lanes use
  `HARMONICS`, `TIMBRE`, `MORPH` macros.
- Export stays self-contained; inspired lanes use native controls, ported lanes
  embed Kabel (or a WASM loader) directly in the track.

### Inserting the engine (contract)

Copy the block from `tracks/synthesis/plaits-engine.js`; `plaits-template.js` is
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

Both starter files are hidden from the intro (see `web/hidden-tracks.js`).

### Macro mapping convention

| Macro | Inspired use |
|---|---|
| `harmonics` | partial count / detune / sub level |
| `timbre` | brightness / FM index / pulse width |
| `morph` | waveform crossfade / model character |

## 5. Workflow (one model at a time)

1. Read the engine `.cc` + its oscillator headers; note the actual mapping of
   `harmonics/timbre/morph`.
2. Add a lane to `plaits-lab.js` + label to `UI.switches.model` + `UI.voice`
   lists.
3. Add/update the `PLAITS_MODELS` and `plaits_*` entry in `web/voices.js`.
4. `npm run verify -- tracks/synthesis/plaits-lab.js` and `node --check`.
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
- [ ] Wavetable/Speech/Six-Op/Wave Terrain (WASM investigation)
- [ ] A/B listening notes per model
- [x] Add `plaits-lab` to the intro after the first stable batch

## 8. Open decisions

- Exact place for the original MIT notice in the generated track.
- Whether ported models ship as Kabel source strings (preferred for
  self-containment) or as a WASM asset with a loader.
- How much of the Plaits output/aux pair to expose: one lane per output or a
  `pan`/`aux` macro.
