---
title: STRUDEX · Phase
---

::: lead
A classic analog-style phaser: a chain of allpass stages swept by a sine LFO,
with feedback for resonance and a stereo offset between the channels. Add it
from the **SFX** menu on the master bus or an instrument.
:::

## How it works

Each allpass stage shifts the phase by up to 180 degrees, and where the shifted
signal meets the dry signal the phase cancels into notches. The LFO moves those
notches up and down the spectrum, which is the whooshing phaser sound. More
stages = more notches = a deeper, more liquid sweep.

**Feedback** routes the chain output back into its input, sharpening the notches
into resonances. **Width** offsets the right-channel LFO from the left, so the
sweep moves across the stereo field.

## Controls

| control | what it does |
|---|---|
| Rate / Depth | LFO speed and sweep range |
| Feedback | resonance of the allpass chain |
| Stages | 4 / 6 / 8 allpass stages |
| Width | stereo offset of the two LFOs |
| Dry / wet, Out gain | output stage |

## Things to try

- 4 stages, slow rate, feedback 0.3: the classic one-speed swirl.
- 8 stages, fast rate: a watery, almost flanger-like motion.
- Width 1 with headphones: the sweep walks from side to side.
