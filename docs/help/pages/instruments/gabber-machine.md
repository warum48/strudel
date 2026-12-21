---
title: STRUDEX · Hakken Machine
---

::: lead
A gabber machine: kick, clap, hats, breaks, FX, a riff synth, off-beat bass and a
dark pad, all from one seeded plan. Nine layers follow a scene arrangement -
manual, eight sections or a full auto track - with an energy curve and an open
filter ramp over each eight-bar phrase.
:::

## How it works

The machine runs on a 16th-note grid, one bar per cycle, inside the panel tempo
(180 BPM in the demo). Every scene is a set of layer multipliers (kick, clap,
hats, breaks, lead, bass, pad, FX) plus a filter-opening range. A plan of the bar
then picks:

- **kick** positions from the pattern (`kick_pat`) and the scene: straight,
  push, gallop, half-time, or broken/build/peak variants;
- **clap** on 2 and 4 when the energy is high enough, **hats** from the energy,
  sliced **breaks** from the scene, and scene FX (crash, rave stab, riser);
- **a riff** from one of six rhythms, in an A A B A / A A B C phrase with a
  moving root and a motif that changes every two phrases;
- **off-beat bass** between the kicks and a **pad** on even bars.

Slider changes land on the next bar. Everything is a seeded hash: the same knobs
replay the same track.

## Scenes

| Value | Scene | What it does |
|---|---|---|
| 0 | Manual | layer knobs only, 8-bar loop |
| 1 | Intro | pad + soft hats, filter opens slowly |
| 2 | Build | kick enters, riser, no snare rolls |
| 3 | Groove | drums + bass |
| 4 | Gabber | full drums, riff and bass |
| 5 | Stop | one kick, rave stab, one bar |
| 6 | Break | broken kicks, breaks forward |
| 7 | Relax | pad and hats only |
| 8 | Peak | everything, extra hats and breaks |
| 9 | Auto | the whole form: intro → build → groove → gabber → stop → gabber → break → relax → build → stop → peak → groove → intro |

## Layers

- **Kick** - seven kits: dirt samples (`Hardcore bass`, `Gabba`, `Gabba
  louder`, `Hardkick dist`) or synth (`Synth 909 drive`, `Synth zaag`,
  `Layered`). `kick_tune` transposes, `kick_len` stretches into the gap before
  the next kick, `kick_drive` folds it (the make-up is compensated).
- **Riff Synth** - two voices `osc_a` / `osc_b` blended by `mix_b`:
  Hoover, Screech, Rave stab, Zaag lead, Acid, Dark pluck. `riff` picks the
  rhythm, `notes` how much the motif moves, `open`/`res` the filter, `bend` the
  pitch scoop, `detune` the width, `drive` the fold.
- **Bass + Pad** - an off-beat saw bass (`rbass_cut`) and a supersaw pad
  (`pad_cut`); the kick ducks them (`duck`).
- **Arrange** - scene, energy, chaos, seed, key, scale, stop.
- **Drums + FX** - clap / hat / break / FX levels.

## The visualization

Opening the Hakken Machine group shows a live 16th-note display of the bar:

- **KICK / DRM / SYN / FX** - one row per layer. A block's height is the event
  gain, and its horizontal nudge is the micro-offset the plan already uses.
- **PHR** - the eight-bar phrase strip; the current bar is lit.
- **Header** - scene name, energy and seed; **footer** - bar, step and scene.

The picture is computed from the same `planBar()` the audio uses, so it follows
every knob move and scene change.

## In a track (panel helper)

Use **ADD COMPLEX INSTRUMENT -> Hakken Machine**, or:

```js
setcpm(180 / 4)
if (typeof samples === 'function') samples('github:tidalcycles/dirt-samples')
$: gabber({
  label: 'gab.machine',
  vol: slider(0.7, 0, 1.5, 0.01),
  scene: slider(9, 0, 9, 1),
  energy: slider(0.7, 0, 1, 0.01),
  kick_kit: slider(0, 0, 6, 1),
  osc_a: slider(0, 0, 5, 1),
})
```

Scene and automation paths are `gab.<group>.<key>`, for example
`gab.arrange.scene` or `gab.synth.open`.

## Things to try

- Scene 9 (Auto) and ride `energy` from 0.3 to 1.
- `kick_pat` Gallop with `kick_len` 1.4: a wall of kick.
- Hoover + Screech with `mix_b` 0.8 and `bend` 1.
- Scene 5 (Stop) on the last bar before a drop, then back to 4.

## Harmony Bus

The **harmony role** select in **Arrange** defaults to **Auto**: key/scale
follow the active Harmony leader (or leading Jazz Pad), otherwise the
`key`/`scale` sliders are used. **Lead** publishes key/scale on `Harmony`;
**Free** ignores the bus. See the **Harmony Bus** guide.
