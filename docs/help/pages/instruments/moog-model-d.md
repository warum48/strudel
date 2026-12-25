---
title: STRUDEX · Moog Model D · Strudel
---

::: lead
A classic three-oscillator Monimoog-style monosynth built from stock Strudel /
superdough controls: three waveforms summed into one PeriodicWave, then one
shared 24 dB transistor ladder filter with emphasis, contour and drive. No
custom worklet or WASM required.
:::

## How it works

The Model D's defining signal flow is `OSC1 + OSC2 + OSC3 (+ noise) → MIXER →
24 dB ladder VCF → VCA → out`. That shared filter is what makes a Model D sound
like a Model D, so this recipe does **not** stack three separate `$:` lanes
(each lane would get its own per-hap ladder instance).

Instead, `oscWave(P)` adds the three oscillators as harmonic series into one
`s('user')` PeriodicWave:

| Wave | Harmonic amplitude |
|---|---|
| **saw** | `1/n` |
| **square** | `1/n` on odd harmonics |
| **triangle** | `1/n²` on odd harmonics |

Each oscillator has its own waveform, octave (`16' / 8' / 4'`) and mixer level.
The PeriodicWave's base note is set one octave below the played note so the
16' oscillator's fundamental is representable; 8' doubles harmonic indices and
4' quadruples them. The summed spectrum is normalised by the oscillator level
sum so the mix level does not jump when levels change.

That single oscillator node then feeds superdough's real `ladder-processor`
(`ftype('ladder')`, the 4-pole transistor ladder with `frequency`, `q`, `drive`
and resonance feedback) plus `lpenv` / `fanchor` / `lpattack..lprelease` for
the filter contour and `attack..release` for the loudness contour.

The noise mixer is a separate masked `s('pink')` lane through the same ladder
settings. It is deliberately not superdough's `noise` control: that control's
`Wne` teardown double-disconnects the pink BufferSource and throws
`InvalidAccessError` on note end.

## Controls

| Group | Knobs |
|---|---|
| Oscillators | `o1/o2/o3 wave` (`saw / square / tri`), `o1/o2/o3 oct` (`16' / 8' / 4'`), `o1/o2/o3 lev`, `noise` |
| Ladder VCF | `cut` (50–9000 Hz), `res` (emphasis, ≥ 8 self-oscillates), `env` (contour octaves), `drive` (`exp(drive)`, 0.69 = 2×), `fatt / fdec / fsus / frel`, `fanchor` |
| Loudness | `atk / dec / sus / rel` |
| Pitch | `penv / pdec` (attack pitch snap), `vib / vibmod` (analogue drift in Hz / cents) |
| Space | `rev`, `dly` |

All controls are plain sliders, so TONE knobs, AUTOMATION, LIVE overrides and
scenes work through the panel's normal machinery. Four scenes are included:
`classic bass`, `fat lead`, `scream`, `mellow`.

## Things to try

- **Classic bass**: o1/o2 saw at 8', o3 saw at 4', Cut ~900, Emphasis ~3,
  Contour ~3, short Decay, low Sustain — the punchy Minimoog low end.
- **Fat lead**: two saws + square, open Cut ~2600, longer Decay, Sustain ~0.6,
  a little `vib` for analogue drift.
- **Scream**: raise Emphasis past 8 for ladder self-oscillation, drive ~1.1,
  Contour ~5, and sweep Cut with the `moog.modeld.cut` automation lane.
- **Mellow**: triangle-heavy mix, Cut ~600, Emphasis 1, slow Decay.

## Limits (pure Strudel)

Because the three oscillators share a single PeriodicWave, **independent
per-oscillator detune beating is not reproduced** — that would need three
separate oscillator nodes (and therefore three separate ladder instances on
per-hap superdough). Glide / portamento is also not a native superdough
control (`Kabel .slide()` only). For true discrete-oscillator detune and glide,
the voice would need to be a Kabel `.worklet()` or a WASM plugin.
