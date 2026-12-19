---
title: STRUDEX · DnB Drummer
---

::: lead
A groove-first drum & bass drummer for the panel: explicit backbone patterns
(two-step, roller, amen, half-time, jungle), a small set of 909/808 and
synthesised voices, and a sliced break layer. One switch turns it into a
gabber / breakcore machine. Density adds musical layers instead of random
micro-events.
:::

## How it works

The drummer runs on a 16th-note grid inside the panel tempo (172 BPM default
when the track has none). The groove comes from the selected style backbone:

| Style | Kick | Snare | Character |
|---|---|---|---|
| **Two-step** | 1, and of 3 | 2 and 4 | the classic DnB skeleton |
| **Roller** | 1, 3, and of 3 | 2 and 4 | liquid rolling, extra ghost snares |
| **Amen** | 1, and of 2, and of 3 | 2 and 4 | the Amen shape with extra snares |
| **Half-time** | 1, and of 3 | 3 | autonomic / halftime feel |
| **Jungle** | syncopated 5-hit kick | 2 and 4 | choppy jungle |

`dens` is a layering control, not a random generator:

- always: the kick / snare backbone;
- `0.2`: eighth-note hats;
- `0.35`: ghost snares (`ghost` sets how many);
- `0.5`: 16th hats, hat rolls (`hat_roll`) and open hats (`hat_open`);
- `0.65`: ride / crash and percussion;
- `0.8`: extra kicks from the style;
- `0.4`: the break layer joins (its own `break_d` sets how loud / how often).

Each family has its own density (`kick_d`, `snare_d`, `hat_d`, `break_d`,
`perc_d`) and level (`*_vol`). Fills land on the last quarter of every eighth
bar (`fill`), and `vary` decides how often the break uses an alternate cut.
`seed` changes the break variation and voice picks.

## Modes

- **dnb** (default) - the five styles above.
- **gabber** (`mode = 1`, or pass `'gabber'` / `'core'` / `'hard'`) - hardcore
  gabber: 4/4 kick, off-beat and 16th kick rolls at high density, distorted
  kicks, claps, fast hats and short tails. This is the mode breakcore uses.

## The break layer

The break planner slices a loop per 16th: each break has four cut templates
(two bars of variations plus two alternates). `brk` picks the loop, `vary`
chooses the alternate cuts, `rev` reverses a slice (mirrored begin/end) and
`pitch` transposes it.

Palette: `amen`, `think`, `apache`, `movement`, `eeloil`, `neworleans`,
`squib`, `breaks125:0`, `breaks125:1`, `amencutup`.

The slice length assumes every break is one bar (`bars: 1` in the `BREAKS`
table) and `amencutup` assumes a 136 BPM native tempo. If a loop drifts against
the grid, that number is the one to adjust.

## Part mutes

`mute_kick`, `mute_snare`, `mute_hat`, `mute_break`, `mute_perc` each mute one
family. `muteMode = 0` applies a mute immediately; `muteMode = 1` samples the
mute sliders at the bar boundary, so flipping one in the middle of a bar only
takes effect from the next bar.

## `fat`

`fat` raises the voice gains, adds a sub layer to the kick and a noise layer to
the snare, and increases the distortion and tail lengths. The static headroom
keeps the default mix healthy; at `vol = 1.5` with `fat = 1` and gabber mode the
master can reach the ceiling, so trim `vol` if the meter kisses it.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **DnB Drummer**:

```js
$: dnbDrummer({
  label: 'dnb.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  mode: slider(0, 0, 1, 1),
  style: slider(0, 0, 4, 1),
  dens: slider(0.6, 0, 1, 0.005),
  // ...the rest of the controls as slider(...)
})
```

Controls appear under **TONE → DnB Drummer** as **Drum Brain** and
**DnB Kit**; the `vol` row joins the MIXER with mute/solo and a level meter.

## The visualization

Opening the DnB Drummer group shows a live 16th-note display:

- **Family rows (KCK / SNR / HAT / BRK / PRC)** - one cell per step. Hits are
  drawn in the family colour with height by velocity; ratchets split the cell,
  swung hits sit in their quarter, and break hits carry a slice notch
  (inverted when the slice is reversed).
- **LAY** - the four layers (backbone / hats / ghosts / extras), showing which
  one fired per step.
- **Voice ids** - the voices of the current step (`d1`, `a1`, `h1`, `amen:5`,
  `p1` ...).
- **Header** - mode, density, fat and seed.
- **Footer** - bar, step and voices.

## Controls

**Drum Brain**

- `mode` - 0 DnB, 1 gabber.
- `style` - 0 two-step, 1 roller, 2 amen, 3 half-time, 4 jungle.
- `dens` plus per-family densities `kick_d`, `snare_d`, `hat_d`, `break_d`,
  `perc_d`.
- `ghost`, `fill`, `vary`, `swing`, `hat_open`, `hat_roll`.
- `brk`, `rev`, `pitch`, `seed`.

**DnB Kit**

- `mute_kick`, `mute_snare`, `mute_hat`, `mute_break`, `mute_perc`,
  `muteMode`.
- `fat`, `drive`, `tail`, `room`, `width`.
- `kick_vol`, `snare_vol`, `hat_vol`, `break_vol`, `perc_vol`.
- `kick_tune`, `kick_dec`, `kick_lpf`, `break_lpf`.

**Mixer**

- `vol` - output level.

## Things to try

- Switch `style` while it runs: the same density gives a completely different
  groove (two-step -> jungle is the biggest jump).
- `dens` from 0.1 to 1 slowly: you hear the arrangement build (hats -> ghosts ->
  16ths -> percussion -> extra kicks) instead of noise piling up.
- `mute_break = 1` for a drums-only pass, then unmute with `muteMode = 1` to
  bring it back exactly on the next bar.
- `mode = 1` with `dens` high and `fat` up for gabber; pull `vol` down if the
  meter kisses the ceiling.
- `style = 2` (amen) with `brk` on amen and `rev` up is the classic jungle
  layering.
