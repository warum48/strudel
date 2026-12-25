---
title: STRUDEX · Moog Model D · Kabel
---

::: lead
The classic three-oscillator Model D monosynth with **independent per-oscillator
detune beating** and **glide / portamento**. Three separate Kabel oscillators
run inside one `generic-processor` worklet, then share one real 24 dB transistor
ladder filter (`ftype('ladder')`). No WASM required.
:::

## How it works

`model-d-100.js` (the pure-Strudel edition) sums the three waveforms into one
`s('user')` PeriodicWave. That is cheap and gives one shared ladder, but because
all three oscillators share a single frozen spectrum, they cannot drift against
each other — **independent detune beating is not reproduced**, and there is no
glide.

This edition moves the oscillator bank into one Kabel `.worklet()` program
(`MODELD_SRC`). Three separate oscillator nodes — `saw`, `pulse` (square) and
`tri`, selectable per oscillator — each get their own frequency:

```
osc frequency = sFreq * 2^(octave) * 2^(detuneCents / 1200)
```

A master `detune` spread (`-d / 0 / +d` cents) plus three per-oscillator fine
tunes (`d1 / d2 / d3`) set the offsets. With the default `detune = 8`, osc1 and
osc3 sit at -8 and +9 cents — close enough for the slow analogue phase beating
that makes a Model D feel alive, far from the static additive version.

All three oscillators are summed into **one** worklet output, so superdough's
`ladder-processor` still sees one signal and builds **one** shared 24 dB ladder
(`cutoff / resonance / drive / lpenv / fanchor / lpattack..lprelease`). The
whole voice costs 2 worklets per note — 1 `generic-processor` + 1
`ladder-processor` — the same order as the pure-Strudel edition, not three
separate ladders.

### Glide / portamento

A pure pattern helper `glideSemis` looks up the previous note's pitch for every
onset (looking back up to 2 cycles, so bar boundaries glide too) and emits
`prevNote - curNote` in semitones. The worklet converts that to a frequency
ratio `2^(semis/12)` and ramps all three oscillators exponentially from the
previous pitch to the new one over `glide` seconds, using a gate-driven ADSR
envelope:

```
let ge = sGate.adsr(0.001, glide, 0, 0.001);   // 1 → 0 over glide seconds
let f  = pow(glideRatio, ge).mul(sFreq);        // prev pitch → target pitch
```

The interval is exact for any jump (no fixed ±N semitones), and it is the same
technique as Switch Angel's `glide` (`docs/switchangel-recipes.md` §1). A
per-note worklet cannot hold a persistent `slide` state between notes, so this
pitch-envelope approach is what reproduces the audible slide faithfully on a
monophonic line. Set `glide = 0` for no portamento.

## Controls

| Group | Knobs |
|---|---|
| Oscillators | `o1/o2/o3 wave` (`saw / square / tri`), `o1/o2/o3 oct` (`16' / 8' / 4'`), `o1/o2/o3 lev`, `detune` (master cents spread), `d1 / d2 / d3` (per-osc fine cents), `glide` (seconds), `noise` |
| Ladder VCF | `cut` (50–9000 Hz), `res` (emphasis, ≥ 8 self-oscillates), `env` (contour octaves), `drive` (`exp(drive)`, 0.69 = 2×), `fatt / fdec / fsus / frel`, `fanchor` |
| Loudness | `atk / dec / sus / rel` (amp ADSR inside the worklet) |
| Pitch | `penv` (attack snap in semitones), `pdec`, `vib` (drift rate in Hz), `vibmod` (cents) |
| Space | `rev`, `dly` |

Six top-level switches (`o1/o2/o3 wave` and `o1/o2/o3 oct`) and four scenes
(`classic bass`, `fat lead`, `scream`, `mellow`) are wired to `moog.modeld`. The
`cut` knob carries a 16-bar filter-contour automation curve.

## Tips

- For classic Minimoog bass, keep `detune` around 6–10 cents and `glide` at
  0.03–0.06 s — enough to hear the oscillators beat and the notes connect
  without smearing the line.
- Push `detune` to 20–30 cents and `glide` to 0.1 s for a fat, drifting lead.
- `res` ≥ 8 drives the ladder into self-oscillation; combine with `drive` for
  the screaming 'scream' scene.
- `glide` is ballpark CPU-free: 16 worklets/bar (8/s at 100 BPM), well inside
  the engine's budget.

## CPU / Kabel vs WASM

Both Kabel `.worklet()` and WASM voices create `new AudioWorkletNode` per note
in this engine — `tools/cpu.mjs` counts them identically. Kabel compiles JS
ugens with no `.wasm` load/instantiation per note; WASM compiled C is faster per
sample for heavy DSP. For a 3-oscillator + ladder Model D, Kabel is as light or
lighter than full WASM voices like Braids/Buchla while giving up nothing
tonally. Measure any instrument with `npm run cpu -- <file>`.

## See also

- `Moog Model D · Strudel` (`model-d-100.js`) — pure superdough edition, no
  worklet, no detune beating or glide.
