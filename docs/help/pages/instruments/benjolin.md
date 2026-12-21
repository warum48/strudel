---
title: STRUDEX · Benjolin
---

::: lead
A chaotic self-playing machine inspired by Rob Hordijk's Benjolin: two
oscillators feed an 8-bit rungler, and the rungler value is fed back into their
rates while its bits drive a handful of synth voices. It is a pattern-rate port
of the idea with stock Strudel sounds, not an analog circuit emulation.
:::

## How it works

**1. Two oscillators.** `rateA` and `rateB` set the speed of oscillator A and
B (in cycles per 16th-note step). Each one is a simple square wave.

**2. The rungler.** Every time oscillator A completes a cycle, the XOR of the
two square waves is shifted into an 8-bit register. The register keeps the last
eight bits, so it remembers a short history of the relationship between the two
oscillators.

**3. Feedback.** The register is read as a number from 0 to 255 and turned into
a DAC voltage. That voltage is fed back into both oscillator rates
(`feedback`): A speeds up when the DAC is high, B when it is low. This mutual
pull is what makes the machine chaotic instead of a simple loop.

**4. Voices.** The register bits drive four voices:

- **lead** (sawtooth) fires on every rungler clock; its pitch comes from the
  low bits and its level from the DAC. High DAC or a double clock makes an
  accent.
- **pulse** (square) fires when oscillator B completes a cycle, an octave up.
- **sub** (sine) plays on every fourth step, a low root colored by the DAC.
- **noise** (filtered white) bursts when the low four bits are all ones.

**5. The phrase.** The register and both phases restart from `seed` every eight
bars, so the machine is deterministic: the same settings and seed always replay
the same chaos. Change `seed` for a different run.

## Voices

All voices are stock Strudel synth sources — `sawtooth`, `square`, `sine` and
`white` noise — shaped by the `cut` / `res` filter and the `dec` decay. No
samples are required.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Benjolin** to
insert a ready lane:

```js
$: benjolin({
  label: 'benjolin.machine',
  vol: slider(0.75, 0, 1.5, 0.01),
  rateA: slider(0.55, 0.05, 4, 0.01),
  rateB: slider(0.37, 0.05, 4, 0.01),
  feedback: slider(0.65, 0, 1, 0.005),
  // ...the rest of the controls as slider(...)
})
```

Controls appear under **TONE → Benjolin** as **Rungler** (rates, feedback, key,
seed) and **Voice** (filter, resonance, decay). The `vol` row joins the MIXER
with mute/solo and a level meter. The helper follows the panel tempo.

## The visualization

Opening the Benjolin group shows a live display:

- **Header** — both oscillator rates, feedback amount and seed.
- **Oscillator rows (A / B)** — the square state of each oscillator per step.
- **REG** — the eight register bits, one row per bit, newest on the left.
- **DAC** — the register value as a curve; the dot is the current step.
- **Voice rows** — LEAD, PULSE, SUB and NOISE marks for every step that fires.
- **Footer** — bar, step, register as binary and decimal, DAC value, clock
  counts and the voices of the current step.

The picture is computed from the same planner the audio uses, so it follows
every knob move.

## Controls

**Rungler**

- `rateA` / `rateB` — oscillator A / B speed in cycles per step.
- `feedback` — how strongly the DAC pulls the oscillator rates; 0 makes a plain
  repeating cross-rhythm, high values turn it chaotic.
- `mode`, `root`, `oct` — the scale and register the voices are quantized to.
- `seed` — rerolls the initial register and phases of each 8-bar phrase.

**Voice**

- `cut` — low-pass cutoff (50–8000 Hz); `res` — resonance.
- `dec` — decay of the lead voice.

**Mixer**

- `vol` — output level (MIXER row).

## Things to try

- Start with `feedback = 0`: the two square oscillators make a stiff, robotic
  cross-rhythm. Raise it slowly and the pattern starts to breathe and mutate.
- Set `rateA` and `rateB` to nearly the same value for long, slow rungler
  cycles; pull them apart for busy bleeps.
- Lower `cut` to 300–500 with high `res` for a dark, resonant machine; open it
  for glassy noise bursts.
- Change `mode` between Phrygian, minor pentatonic and Locrian to shift the
  melodic color while the rhythm stays the same.
- Roll `seed` until you find a run you like, then nudge `feedback` by a few
  hundredths to explore its neighborhood.

## Harmony Bus

The **harmony role** select in **Rungler** defaults to **Auto**: root/mode
follow the active Harmony leader (or leading Jazz Pad), otherwise the
`root`/`mode` sliders are used. **Lead** publishes key/scale on `Harmony`;
**Free** ignores the bus. See the **Harmony Bus** guide.
