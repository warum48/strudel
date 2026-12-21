---
title: STRUDEX · Marbles
---

::: lead
A random sampler inspired by Mutable Instruments Marbles: one random stream
drives gates (T), a second drives a quantized pitch (X), and a third (Y) follows
X or wanders on its own. A deja vu loop repeats fragments of the past so the
chaos keeps some memory. It is a pattern-level port with stock Strudel voices.
:::

## How it works

**1. Three streams.** On every 16th step the instrument draws fresh random
values:

- **T** decides whether a gate fires. `rate` sets how often gates are evaluated
  (a clock division from every step down to every fourth), `bias` sets the gate
  probability.
- **X** is the main CV, a value from -1 to 1. `xBias` skews the distribution
  (low values favor the bottom of the range, high values the top), and
  `xSteps` quantizes it into few or many discrete levels.
- **Y** is a second CV: `yRel = 1` makes it follow X exactly, `yRel = 0` makes it
  completely independent, values in between blend a fresh random with X.

**2. Deja vu.** With probability `dejaVu`, a step does not draw a new X but
pulls one from the last 32 values instead. At 0 the stream is always fresh; at
1 it keeps replaying its own history, which is where Marbles' looping
personality comes from.

**3. Voices.** Each gate plays three stock voices: a hat (`hh`), a resonant
sawtooth lead at the X pitch (its filter opens with X), and a sine bass at the
Y pitch. Pitches are quantized to the selected scale.

**4. The phrase.** The history buffer restarts from `seed` every eight bars, so
the same settings replay the same bar deterministically.

## CV source (no voices)

`marblesCv` is the same random machine without any sound: it emits only
`{ gate, x, y }` per step and publishes the CV bus.

```js
const CV = marblesCv({
  label: 'marbles.cv',
  rate: slider(0.5, 0, 1, 0.005),
  bias: slider(0.5, 0, 1, 0.005),
  xSpread: slider(7, 1, 12, 1),
  xSteps: slider(0.7, 0, 1, 0.005),
  dejaVu: slider(0.3, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
})
```

The bus is called **Marbles** by default (`Marbles.x`, `Marbles.y`,
`Marbles.t`). Pass `bus: 'B'` to rename it, or `bus: ''` to publish nothing.
The full `marbles({...})` helper publishes the same bus while still playing
its voices, so you can keep the default sound and route it at the same time:

```js
$: marbles({ /* the normal Marbles sliders */ })
$: rings({ cvIn: slider(1, 0, 1, 1), cvMode: slider(1, 0, 1, 1), /* ... */ })
```

Subscribers:

- **Another helper** by name, for example `rings({ cvBus: 'A', ... })` (see the
  Rings page).
- **Any TONE knob**: press its **A** button → **Bus** tab → pick `A.x`, `A.y` or
  `A.t`. The knob then follows the bus live. This runs at panel rate, so it is
  smooth for slow CV but not sample-accurate; use the helper-to-helper bus for
  tight per-step routing.

The bus registry is rebuilt on every evaluation, so buses never leak between
tracks.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Marbles** to
insert a ready lane:

```js
$: marbles({
  label: 'marbles.machine',
  vol: slider(0.7, 0, 1.5, 0.01),
  rate: slider(0.5, 0, 1, 0.005),
  bias: slider(0.5, 0, 1, 0.005),
  // ...the rest of the controls as slider(...)
})
```

Controls appear under **TONE → Marbles** as **T Gates** (rate, bias, gate
length), **X / Y** (spread, bias, quantization, coupling),
**Marbles Brain** (deja vu, scale, root, octave, seed). The `vol` row joins the
MIXER with mute/solo and a level meter.

## The visualization

Opening the Marbles group shows a live display:

- **Header** — T rate, X range, deja vu amount and seed.
- **T strip** — one cell per step: a gate is filled, the current step is
  outlined.
- **X / Y curves** — both CVs over the bar on a -1..1 grid. X dots that came
  from the deja vu history are ringed in orange.
- **DEG row** — the quantized pitch of every gated step.
- **DJV row** — how far back each repeated value was taken from (bar height).
- **Footer** — bar, step, gate/rest, X and Y values, degree and repeat distance.

## Controls

**T Gates**

- `rate` — clock division for gate evaluation (1 = every step, 0 = every 4th).
- `bias` — gate probability.
- `gateLen` — decay of the lead and bass voices.

**X / Y**

- `xSpread` — pitch range in scale degrees.
- `xBias` — distribution skew of X.
- `xSteps` — quantization (0 = two extremes, 1 = fine steps).
- `yRel` — how closely Y follows X.

**Marbles Brain**

- `dejaVu` — chance of repeating a past value.
- `mode`, `root`, `oct` — scale, root and octave.
- `seed` — rerolls the stream.

**Mixer**

- `vol` — output level (MIXER row).

## Things to try

- `dejaVu = 0` is pure randomness; push it to 1 and the machine starts looping its own past in a shifting way.
- `yRel = 1` makes X and Y move together (parallel melodies); `0` splits them into independent voices.
- `xSteps` low gives a stark two-note pattern; high gives a glissando-like range.
- `rate` low with `bias` high gives sparse, punchy gates; `rate` 1 with `bias` low is a busy scatter.
- Change `seed` until you like the run, then move `dejaVu` to lock part of it in.

## Harmony Bus

The **harmony role** select in **Marbles Brain** defaults to **Auto**:
root/mode follow the active Harmony leader (or leading Jazz Pad), otherwise
the `root`/`mode` sliders are used. **Lead** publishes key/scale on `Harmony`;
**Free** ignores the bus. See the **Harmony Bus** guide.
