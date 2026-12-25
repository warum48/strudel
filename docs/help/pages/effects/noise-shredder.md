---
title: STRUDEX · Noise Shredder
---

::: lead
A noise-first micro-glitch effect: thousands of tiny crackles, clicks, dropouts
and buffer tears per second, with a short chaotic feedback loop. Unlike Glitch
Master it is not clocked to the beat grid — it works at sample scale, so the
chaos sits directly on the noise floor. Add it from the **SFX** menu on the
master bus or on an instrument.
:::

The effect combines three generators: Poisson-distributed impulse bursts
(0.1–12 ms of decaying noise), a live stereo ring buffer whose read head jumps
to random offsets with sample-and-hold decimation and dropout gates, and a
0.5–20 ms feedback loop with random delay modulation. A resonant bandpass
shapes the resulting static before soft clipping and the output limiter.

## Controls

- **Mode** - `crackle` = impulse static over a faint noise bed; `shred` =
  torn buffer + clicks; `wall` = dense impulses, tearing and strong short
  feedback for a harsh noise wall.
- **Density** - clicks per second, roughly 15 to 5000 (exponential).
- **Grain** - length of each burst, 0.1 to 12 ms. Short = needle clicks, long =
  crackle with body.
- **Chaos** - read-head jump rate and dropout frequency; also opens the
  bandpass resonance.
- **Tone** - bandpass center, 220 Hz to 10 kHz (default 0.35 ≈ 1.2 kHz). Lower
  for heavy static, higher for hiss and needle sparkle.
- **Crush** - sample-and-hold (1–64 samples) plus 8-to-4 bit decimation.
- **Feedback** - amount of the short modulated feedback loop.
- **Drive** - saturation after the noise generators (compensated, so it mostly
  changes grit rather than level).
- **Dry / wet**, **Out gain** - blend and output trim.

## Using it in a track

```js
const UI = {
  sfx: {
    master: { effect: 'shred', mode: 1, density: 0.65, chaos: 0.6, mix: 0.5, out_gain: 0.6 },
    'bass.acid': { effect: 'shred', mode: 0, density: 0.4, tone: 0.3, mix: 0.35 },
  },
};
```

Automation paths are `sfx.<target>.<param>`; every non-switch control can take
a MOD LFO from the SFX UI. The generator is free-running (no tempo metadata),
so it behaves the same at any BPM.

## Caveats

- With `mix > 0` the effect **generates its own noise even on silent input** —
  that is the point. Set `mix` to 0 for an exact dry passthrough.
- The default tone is bright; on a full mix use moderate `mix` / `out_gain`
  and lower `tone` if it masks the bass. The output is limited to ±1, but a
  dense `wall` still raises perceived loudness.
- `crackle` and `shred` use a deterministic random seed on reset, so tests and
  renders reproduce exactly.
