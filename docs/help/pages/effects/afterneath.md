---
title: STRUDEX · Afterneath
---

::: lead
An "otherworldly" smear reverb: a short-delay tank inside the feedback loop of
a lo-fi long delay. Add it from the **SFX** menu on the master bus or on an
instrument.
:::

The input is diffused through a chain of allpasses, then smeared by a six-line
short-delay tank whose resonance feeds a long delay with feedback. That is why
it does not sound like a room: repeats dissolve into a pitch-smeared wash
instead of staying discrete echoes.

## Controls

- **Mode** - `free`, `chromatic`, `major`, `minor`, `pentatonic`, `whole tone`,
  `dorian`. In `free` the Length knob is continuous; the other modes quantise
  the smear pitch to the scale, so sweeping Length steps onto notes.
- **Length** - the long delay time, 25 ms to 800 ms (exponential). Short
  lengths are metallic and slapback-like; long lengths are cavernous.
- **Drag** - stretches the short-delay tank. Low = tight room, high = giant
  cave with a long pitch smear. This is the signature control.
- **Diffuse** - input allpass diffusion: low keeps transients, high melts them
  into the wash.
- **Reflect** - feedback around the loop. More Reflect = longer tail.
- **Dampen** - high cut in the loop: darkens the tail as it recirculates.
- **Dry / wet**, **Out gain** - blend and output level.

## Using it in a track

```js
const UI = {
  sfx: {
    master: { effect: 'afterneath', mode: 2, length: 0.5, drag: 0.45, reflect: 0.7, mix: 0.45 },
    'pad.pad': { effect: 'afterneath', length: 0.25, drag: 0.8, mix: 0.6 },
  },
};
```

Automation paths are `sfx.<target>.<param>`; every non-switch control can take
a MOD LFO from the SFX UI.

## Caveats

- This is an own implementation inspired by the Afterneath topology, **not a
  circuit model** of the original pedal: the long delay is a general delay line
  with a bandwidth limit and saturation, not a bit-exact PT2399, and the tap
  network is replaced by a feedback tank.
- **High Reflect + high Drag self-oscillates**, like the pedal. The output
  limiter keeps it bounded, but the wash can stay loud with no input - lower
  Reflect or Mix if that is not the effect you want.
- The wet level depends on Drag, Reflect and Length (resonance), so it is not
  loudness-matched to the dry signal; trim with Mix / Out gain.
- Tuned modes quantise the smear pitch, not the dry signal - it is a tuned
  wash, not a pitch shifter, and the tuning is clearest at shorter Length.
- The stereo tail is decorrelated by different left/right diffusion and tank
  taps; it is not a true stereo image of the source.
