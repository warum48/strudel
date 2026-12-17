---
title: STRUDEX · Clouds · Strudel
---

::: lead
A Clouds-inspired granular processor with a built-in CS-80 voice as its live
source. Each note is rendered by the CS-80, written into a delay-line history
and re-read as windowed grains, then mixed with the dry signal through blend,
feedback, tone and reverb.
:::

## How it works

The chain is: **CS-80 source → history buffer → four grain voices → blend /
feedback → tone → reverb**. Because the source is generated inside the same
Kabel program, a held note gives the granular stage material to read; long
notes (a couple of bars) work much better than short stabs. This is a per-voice
effect: it processes the voice it is attached to, not the whole mix.

## Modes

| Mode | Behaviour |
|---|---|
| **grain** | Free grains fired by a density stream: random cloud. Raise *Texture* for a scattered, smeared cloud or lower it for tighter, more regular grain patterns. |
| **stretch** | Grains fire on a regular grid, evenly spaced in time — coherent, pitched/time-stretched textures. *Size* controls the grain length/slot. |
| **loop** | One repeating window of the history, like a stuck/short loop; *Size* sets loop length, *Position* chooses where it starts. |

`Quality` trades history length for bit depth/stereo: 16-bit stereo has the
shortest buffer (about 1 s), 16-bit mono 2 s, 8-bit stereo 4 s, 8-bit mono 8 s.
More memory buys longer history and a more smeared cloud, at a grainier
resolution.

`Freeze = freeze` loops the window at *Freeze at* instead of reading live
input — useful for pads and drones.

## Controls

- **Clouds**: Pos (read position in history), Size (grain length, ~15 ms to
  0.8 s), Pitch (±2 octaves, 24 = centre), Dens (grain density), Tex (random
  scatter of read position), Blend (dry → wet), Spread (grain pan scatter), Fb
  (wet feedback; keep below runaway), Rev (reverb), Freeze at (window position
  for frozen mode), Fb time (feedback delay time), Cut / Cut live (tone).
- **CS-80 source**: Preset (brass/pad/strings), Root, Detune, PW, Sub, HPF,
  Cut, Res, Fenv, FAtt/FDec, AAtt/ARel, Ring, PWM rate/depth, Vib rate/depth,
  Scoop/Scoop attack, Chorus. These shape what the grains are made of.

## Scenes and things to try

- **cloud**: pad preset, grain mode, medium dens/tex, blend 0.7 — wide ambient
  smears.
- **chamber**: strings preset, stretch mode, dens 0.74, blend 0.88 — almost
  choral time-stretch.
- **wash**: brass preset, loop mode, large size 0.78, high texture — a drifting
  looping wash.
- **frozen**: freeze on, 8-bit stereo, position ~0.4 — sustained frozen texture
  for intros/outros.

To get *rhythmically regular* grains use `stretch` (or low `texture` in grain
mode); to get *random cloud* push `texture` up and play with `dens`. For dense
granular clouds leave `blend` high (0.7–0.9) and add a little `fb` (0.15–0.3);
for subtle broken-chord smears keep `blend` around 0.3–0.5.
