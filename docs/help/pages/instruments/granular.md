---
title: STRUDEX · Granular Trio
---

::: lead
Three independent grain clouds cut from sample banks. Each voice sets where the
grain window sits in the sample, how many grains fire, how long they overlap,
their pitch, drift, jitter, fades and stereo spread, plus its own filter,
reverb and delay. The source bank, reverse mode and rhythmic gate are selects;
the five ready-made scenes are presets.
:::

## How it works

Every voice plays one sample bank as a stream of short grains:

- **pos** picks where the grain window sits in the sample; **win** sets its
  width (squared, so the small end is very fine); **dens** is the number of
  grains per cycle as `2^dens` (0 = one grain, 8 = 256).
- **ovl** is the grain length against its time slot: below 1 leaves gaps, 1
  loops seamlessly, above 1 builds an overlapping cloud.
- **pitch** is playback speed in semitones, **scan** drifts the window slowly
  over the sample (negative = backwards), **jit** scatters each grain's
  position, **soft** shapes the grain fades, **spread** places grains randomly
  in the stereo field.
- **src** chooses the sample bank, **rev** plays forward, backward or
  alternating, **gate** masks the stream with a rhythm.

The three voices are tuned for different jobs: voice 1 is a pad, voice 2 is a
rhythm, voice 3 is a texture. They all run through one master volume, one delay
(time + feedback) and one reverb size.

## Presets

The preset select in the Trio card loads a starting point; every slider stays
live afterwards:

- **cloud** - dense overlapping grains on voice 1;
- **microloop** - a tiny seamless loop on voice 2;
- **buzz** - an even smaller window at high density;
- **reverse wash** - backward grains with a long, soft tail;
- **scatter** - sparse gates and heavy jitter on all three voices.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Granular
Trio**: a ready block with every option wrapped in `slider(...)` is inserted.
The voices then appear under **TONE → Voice 1 · pad / Voice 2 · rhythm /
Voice 3 · texture**, the master row joins the MIXER with mute/solo and a level
meter, and the preset select sits in the Trio card.

```js
$: granular({
  label: 'grain.trio',
  vol: slider(0.8, 0, 1.5, 0.01),
  g1_src: slider(0, 0, 7, 1),
  g1_dens: slider(6, 0, 8, 0.25),
  g1_ovl: slider(4, 0.2, 8, 0.1),
  g1_jit: slider(0.35, 0, 1, 0.005),
})
```

## Things to try

- Micro-loop: set scan 0, jit 0, ovl 1, a small window and low softness.
- Cloud: density 5-7, overlap 3-6, jitter 0.2-0.6, softness above 0.5.
- Move a voice's `src` select while it plays - the bank changes on the next
  grain without stopping the lane.
