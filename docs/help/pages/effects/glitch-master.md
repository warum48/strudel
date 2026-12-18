---
title: STRUDEX · Glitch Master
---

::: lead
An IDM bus breaker: records the live stereo input and layers beat repeat,
reverse, tape stop/pitch, grain cloud, stutter gate, crush and chaos at once,
plus optional synthetic broken kick and snare. Available in the **SFX** menu
on the master bus or an instrument; its clock follows the track tempo
automatically (Tempo: `track` / `live`).
:::

A full guide is being written.

## The visualization

The SFX panel draws a live 1/32-note matrix above the Glitch Master controls:

- six glitch lanes (**REP** repeat, **REV** reverse, **GRN** grain cloud,
  **STU** stutter gate, **TAP** tape, **CRS** crush) over one bar,
- the synthetic **KCK** / **SNR** marks,
- a playhead locked to the track tempo.

The Glitch DSP runs inside a WASM module, so the panel only sees its
parameters: the display follows the same scheduling rules and probabilities as
the DSP with a deterministic display RNG. It shows the character and density
of the glitch, not the exact sample-level state.
