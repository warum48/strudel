---
title: STRUDEX · Clouds · WASM (SFX)
---

::: lead
The in-house Clouds effect (`clouds.wasm`) is a live stereo SFX processor: it
records whatever is routed through it and replays it as granular texture, a
pitch-shifter/time-stretcher, a looping delay or a spectral smearing effect.
Add it from the **SFX** menu on the master bus or on a single instrument.
:::

## How it works

The module continuously records its stereo input into a ring buffer. In
granular mode it triggers overlapping windowed grains that read from that
buffer; in pitch/stretch mode it runs a WSOLA-style analysis that changes speed
without changing pitch; in looping-delay mode a delay line with feedback
repeats and smears the input; spectral mode works on an STFT of the buffer.
`Freeze` stops recording so the buffer behaves like an infinite pad.

## Modes and the Density knob

- **granular** — classic grain cloud. **Density** is a V-shaped control:
  `0.5` = no grains (only the dry/buffer behaviour), moving **left** (below
  0.5) fires random grains, moving **right** (above 0.5) fires regular,
  clocked grains. So low density = sparse random droplets; high density =
  tight rhythmic grain shimmer. `Texture` adds random read-position scatter
  within grains.
- **pitch / stretch** — granular pitch-shifter / time-stretcher: `Pitch`
  transposes ±24 semitones (`Pitch quantise` snaps to semitones), `Stretch`
  changes analysis speed (`1` = real time, `2` = slow), `Size` and `Position`
  choose the grain window.
- **looping delay** — a modulated delay loop: `Size`/`Position` set loop length
  and read point, `Feedback` controls repeats.
- **spectral** — STFT smearing/resynthesis: good for blurred pads and metallic
  smears; `Size`/`Texture` act on the spectral frames.

`Quality` chooses buffer memory and resolution: 16-bit stereo (1 s), 16-bit
mono (2 s), 8-bit stereo (4 s), 8-bit mono (8 s). Longer buffers preserve more
history; 8-bit gives a grittier, lo-fi cloud.

## Controls

| Group | Controls |
|---|---|
| Main | Mode, Quality, Freeze, In gain, Out gain |
| Grains | Position, Size, Pitch, Density, Texture, Stretch, Pitch quantise |
| Blend | Dry/wet, Spread, Feedback, Reverb |

## Presets and recipes

- **Shimmer cloud**: granular, Density ~0.75, Texture 0.4, Size 0.45, Pitch +12,
  Dry/wet 0.7, Reverb 0.3.
- **Frozen pad**: Freeze on, Quality 8-bit stereo (4 s), Density below 0.5 for
  slow drifting grains, Spread high.
- **Rhythmic grain repeat**: Density ~0.8–0.9 (regular side), Texture low,
  short Size 0.2, Dry/wet 0.6 — time-locked shimmer.
- **Spectral smear**: spectral mode, Size high, Texture 0.7, Dry/wet 0.5; add
  Feedback slightly for long tails.
- **Pitch drop**: pitch/stretch mode, Pitch −12, Stretch 0.7 — slow, detuned
  stretch of the last few seconds.

Use the **SFX** menu on an instrument when only that voice should be processed;
use **SFX** on the master bus for a full-mix wash. `Trigger` (in the SFX panel)
forces a grain in granular mode.
