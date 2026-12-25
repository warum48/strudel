---
title: STRUDEX · Data Scar
---

::: lead
A digital fault engine in the spirit of Alva Noto and Pan Sonic: stochastic
clinical micro-events plus a fault bus over the live input. Cold, minimal,
high dynamic contrast with real silence gaps — free-running, not beat-clocked,
with no melodic bleeps or retro-game character. Add it from the **SFX** menu on
the master bus or on an instrument, alone or chained with Noise Shredder.
:::

Two layers share one deterministic RNG: an event scheduler firing 0.3–3000
micro-events per second from a palette of archetypes (pure sine data dots,
low sub pressure, resonant filter scars, electrical bursts, accelerating
buffer stutters, hard dropouts, staircase bit faults), and a continuous fault
bus (read-head jumps, sample-and-hold decimation, bit reduction, dropout gates,
short modulated feedback, high-pass tilt, fine data dust).

## Controls

- **Palette** - `data` (blips / drops / bit faults), `voltage` (sub pressure /
  bursts, low-passed), `fault` (scars / stutters / drops), `all` (everything).
- **Rate** - events per second, 0.3 to 3000, exponential (slow to fast).
- **Length** - master event duration, 1 ms to 1 s, exponential. Low = needle
  clicks, high = long sound chunks and waves.
- **Wave** - share of events promoted to sustained glitch waves (3–8× longer,
  plateau envelope with fast attack / release and slow inharmonic drift). Raise
  it to get occasional long waves of sound among the clicks instead of pure
  crackle.
- **Scatter** - pitch, timing and pan randomness.
- **Register** - spectral center, 40 Hz to 10 kHz.
- **Amp** - event level and dynamic contrast.
- **Tear** - read-head jumps and accelerating buffer stutter.
- **Decim** - sample-and-hold (1–64 samples) and 8-to-2 bit reduction.
- **Dropouts** - density and length of hard silence windows.
- **Feedback** - short 0.2–25 ms modulated feedback with overload.
- **Drive** - cold saturation / voltage overload.
- **Tone** - high-pass tilt and master wet low-pass: dark sub pressure to
  cold data hiss.
- **Space** - stereo decorrelation and event pan.
- **Dust** - fine continuous data-dust floor.
- **LFO rate** - internal modulation frequency, 0.05 to 200 Hz (exponential).
- **LFO shape** - `sine`, `stepped` (hard staircase jumps), `ramp`, `tri`.
- **LFO depth** - how far the LFO moves event pitch, resonant filters, high-pass
  tilt and feedback delay; 0 disables it.
- **LFO steps** - staircase resolution for `stepped`, 2 to 16 steps per cycle.
- **Dry / wet**, **Out gain** - blend and output trim.

## Using it in a track

```js
const UI = {
  sfx: {
    master: [
      { effect: 'scar', palette: 'all', rate: 0.35, length: 0.55, wave: 0.4,
        dropouts: 0.25, mix: 0.6, out_gain: 0.6 },
      { effect: 'shred', mode: 'crackle', density: 0.3, mix: 0.3, out_gain: 0.5 },
    ],
  },
};
```

Automation paths are `sfx.<target>.<param>`; every non-switch control can take
a MOD LFO from the SFX UI. No tempo metadata: the fault clock is free-running.

## Caveats

- With `mix > 0` the effect **generates its own events even on silent input**;
  `mix = 0` is an exact dry passthrough.
- The `voltage` palette emphasizes sub-bass pressure; on small speakers use
  `data` or `fault`, or raise `tone`.
- **Dropouts cut the wet signal to true zero** with hard edges; at high
  `Dropouts` and `Tear` the result is intentionally jagged, not a smooth
  rhythmic stutter.
- Output is limited to ±1, but dense `all` at high `Rate` / `Amp` is loud — trim
  with `Out gain`. The RNG is seeded deterministically on reset.
