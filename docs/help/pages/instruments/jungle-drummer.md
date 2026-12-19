---
title: STRUDEX · Jungle Drummer
---

::: lead
A groove machine for jungle / drum & bass: a 4-bar phrase assembled from
pattern libraries (kick, snare, ghost, hats, open hat, ride, percussion), a
break engine that can play a real break as a full loop at any tempo or thin it
to a texture, and a gabber kit for breakcore. Sliders pick the patterns and how
much of them plays; randomness is only the small `var` rotation and `human`
velocity.
:::

## How it works

The drummer is a **4-bar phrase** on a 32nd-note grid. Each lane reads a
pattern library entry - 4 bars of 16 characters - where a character means:

- `x` main hit, `h` 0.7, `o` 0.5, `g` 0.26 ghost (percussion adds `r` rim and
  `l` / `m` / `t` toms).

A character has a **priority**: `x` plays first, then `h`, `o`, `g` as the lane
density `eff` rises. So lowering a lane density does not scramble the pattern -
it thins it from the bottom up (priority thinning, no dice). `dens` is a global
multiplier (`0.5` = every lane at its own density), and each family has its own
`*_d`.

The libraries:

- **Kick** (10): two-step, rolling, busy, neuro A/B, jungle amen-kick,
  half-time, four-floor, gabber rolls, sparse.
- **Snare** (9): backbeat, backbeat+push, rush, neuro main/alt, half-time,
  jump-up fills, syncopated, gabber clap.
- **Ghost** (7): off, liquid, soft A/B, busy, neuro alt, ragga.
- **Hats** (7), **open hat** (3), **ride** (3), **perc** (4).

`fill` adds fills at phrase ends, `hat_roll` adds hat rolls, `swing` delays the
off-16ths. `var` decides which bars rotate in the second half of an 8-bar
block, and `human` varies the velocity slightly - those are the only random
elements.

## Modes

- **dnb / jungle kit** (`mode = 0`) - the default breaky kit.
- **gabber / breakcore kit** (`mode = 1`) - hardcore kicks, claps, gabber rolls
  and short tails. Breakcore lives here.

## The break engine

`brk` picks the break and `break_d` sets how much of it plays (`1` = the whole
loop, `0.3` = a skeleton). `brk_edit` selects how the loop is edited,
`brk_var` re-rolls edits between blocks, `break_rate` changes the playback
rate and `break_pitch` transposes it.

Break lengths are measured from the real files, not guessed:

| Break | Length | Break | Length |
|---|---|---|---|
| amen | 4 bars | apache | 2 bars |
| think | 1 bar | breaks125:0 | 1 bar |
| movement | 2 bars | breaks125:1 | 1 bar |
| eeloil | 2 bars | amencutup | 32 onset slices |
| neworleans | 2 bars | squib | 2 bars |

Loops are placed with `unit:'c'` and `speed = (1 / bars) * cps`, exactly like
`loopAt()`, so they fit any tempo (pitch follows tempo, as in jungle).

## Mutes and `fat`

`mute_kick`, `mute_snare`, `mute_ghost`, `mute_hat`, `mute_break`, `mute_perc`.
`muteMode = 0` applies immediately; `muteMode = 1` samples the mute sliders at
the bar boundary, so a flip in the middle of a bar takes effect from the next
bar.

`fat` raises the levels, adds sub / noise layers and pushes the distortion.
At `vol = 1.5` with `fat = 1` the master can reach the ceiling - trim `vol` if
the meter kisses it.

## Presets

`JUNGLE_DRUMMER_PRESETS` (on the helper as `.presets`) has full slider sets:

- **goodlooking_float** - two-step liquid, soft kit, ride wash, thin amen.
- **goodlooking_drop** - the same aesthetic with a bigger kick / snare.
- **neurofunk_drop** - dark rolling neuro kit.
- **neurofunk_halftime** - half-time neuro.
- **jungle_amen_solo** - the amen alone, full loop.
- **jungle_amen_kit** - amen plus the live kit.
- **jungle_two_step** - clean modern jungle two-step with the break as
  shimmer.
- **gabber** - breakcore / gabber.

They are starting points: every slider stays live. Use
`presetValues(name)` (exported) to merge a preset over `PRESET_BASE` - the
defaults the presets were designed on - so a preset keeps its intended sound
even when the default slider positions change.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Jungle
Drummer**:

```js
$: jungleDrummer({
  label: 'jungle.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  kick_pat: slider(1, 0, 9, 1),
  snare_pat: slider(0, 0, 8, 1),
  brk: slider(0, 0, 9, 1),
  break_d: slider(0.4, 0, 1, 0.01),
  // ...the rest of the controls as slider(...)
})
```

Controls appear under **TONE → Jungle Drummer** as **Groove Brain**, **Break
Picker** and **Jungle Kit**; the `vol` row joins the MIXER.

## The visualization

Opening the Jungle Drummer group shows a live 32nd-note display:

- **Family rows (KCK / SNR / HAT / BRK / PRC / CYM)** - hits in the family
  colour, height by velocity; swung hits sit in their quarter.
- **Phrase strip** - the four bars of the phrase, with the current one lit.
- **Voice ids** - the voices of the current step.
- **Header** - density, humanize and seed.
- **Footer** - bar, phrase position, step and voices.

## Things to try

- Walk a single pattern slider (`kick_pat`, `snare_pat`) while the phrase runs:
  the library entry changes the whole 4-bar shape, not one hit.
- Lower one lane density slowly and hear the priority thinning (main hits
  first, ghosts last).
- `break_d` from 1 to 0 turns the break from a full loop into a texture behind
  the kit.
- `muteMode = 1` and flip a mute on the fly: it lands on the next bar.
- Try `jungle_amen_solo` preset values (all kit levels 0, break up) for a pure
  break workout.
- `mode = 1` with `fat` up for the gabber kit.
