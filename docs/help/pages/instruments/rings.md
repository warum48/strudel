---
title: STRUDEX · Rings
---

::: lead
A resonator pluck machine inspired by Mutable Instruments Rings: a short noise
exciter hits a bank of resonant partials, and structure, brightness, damping and
position shape the "physical" tone. It is a pattern-level port built from stock
Strudel voices, not the Rings DSP.
:::

## How it works

**1. The walk.** The instrument plays a 16-step bar. A seeded random walk moves
a scale degree inside `span` steps of the chosen mode; on every beat it snaps
to the nearest chord tone (root, third, fifth, seventh). `seed` and the bar
number decide the walk, so it is deterministic and changes from bar to bar.

**2. The gates.** Each step plucks with probability `dens` (step 1 is always
anchored when `dens > 0`). A second hash marks accents: accented plucks are
louder and excite the resonator a little harder.

**3. The partials.** Every pluck is a stack of sine partials. Their frequency
ratios come from the selected model:

- **Modal** — inharmonic bell/plate ratios (1, 2.76, 5.4, 8.93, 13.34).
- **Sympathetic** — near-harmonic strings with a long decay.
- **String** — harmonic series with a short, woody decay.
- **FM** — clustered inharmonic ratios with a fast decay.

**4. Shaping.** `struct` stretches the partials away from the model ratios
(more inharmonicity), `bright` tilts the energy toward the high partials,
`damp` shortens every partial's decay, and `pos` is the excitation position:
it changes which partials are strong, the way plucking a string at different
points changes its spectrum.

**5. The exciter.** A very short filtered noise click (`cut`, `res`) sits under
each pluck and gives it the attack.

## Voices

All voices are stock Strudel synths: `sine` oscillators for the partials and a
`white` noise click for the exciter. No samples are required.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Rings** to
insert a ready lane:

```js
$: rings({
  label: 'rings.pluck',
  vol: slider(0.7, 0, 1.5, 0.01),
  dens: slider(0.5, 0, 1, 0.005),
  model: slider(0, 0, 3, 1),
  // ...the rest of the controls as slider(...)
})
```

Controls appear under **TONE → Rings** as **Resonator** (walk, model, shaping,
key) and **Exciter** (noise filter). The `vol` row joins the MIXER with
mute/solo and a level meter. The helper follows the panel tempo.

## The visualization

Opening the Rings group shows a live display:

- **Header** — model, key and seed.
- **PLK strip** — one cell per step: a pluck is colored, an accent is orange,
  the current step is outlined.
- **Spectrum** — every partial of every pluck over the bar, placed by frequency
  ratio (horizontal octave lines at 2x, 4x, 8x) and sized by level. This is the
  resonator's picture of the bar.
- **String** — the standing wave of the last pluck, still decaying at the
  current step.
- **Footer** — bar, step, pluck/rest/accent, partial count and the current
  brightness / damping / structure.

The picture is computed from the same planner the audio uses.

## Routing from a CV source

Rings can take an optional CV/gate stream on top of its own sequencer. Marbles
publishes one by default on the bus named **Marbles** (`Marbles.x`,
`Marbles.y`, `Marbles.t`):

```js
$: rings({
  label: 'rings.pluck',
  cvIn: slider(1, 0, 1, 1),          // listen to the Marbles bus
  cvPitch: slider(0.8, 0, 1, 0.005), // 0 = Rings' own pitch, 1 = CV pitch
  cvMod: slider(0.5, 0, 1, 0.005),   // Y -> structure / brightness
  cvGate: slider(0.7, 0, 1, 0.005),  // CV gates add plucks (gain = cvGate)
  cvMode: slider(0, 0, 1, 1),        // 0 = layer on the internal sequencer,
                                    // 1 = replace (play only CV gates; silent
                                    // when no CV source is connected)
  // ...the normal Rings controls
})
```

The five routing controls live in **TONE → Rings → CV Router**. The internal
sequencer keeps running; CV layers on top (pitch blend, extra gates, timbral
modulation) unless `cvMode = 1`, which lets the CV gates replace it.

When a Marbles bus and a Rings lane exist together, the panel also
pre-subscribes `cvPitch`, `cvMod` and `cvGate` through the **A** (MOD → Bus)
popover, so the connections are visible: A is lit on those three knobs and the
Bus tab shows `Marbles.x` / `Marbles.y` / `Marbles.t`. Turn one off with **Off**
to detach it; it stays detached until the track changes.

Custom names: give Marbles another `bus` name and pass the same name as
`cvBus` to Rings (`bus: 'B'`, `cvBus: 'B'`); this is required when more than one
Marbles lane should feed different Rings. You can also pass a pattern directly
with `cv: CV` instead of a bus.

## Controls

**Resonator**

- `dens` — pluck probability per step.
- `model` — 0 Modal, 1 Sympathetic, 2 String, 3 FM.
- `struct` — inharmonic stretch of the partials.
- `bright` — tilt from dark (low partials) to bright.
- `damp` — damping: shortens the decays.
- `pos` — excitation position (spectral weight of each partial).
- `span` — range of the scale walk in degrees.
- `seq` — 1 = the internal sequencer runs, 0 = it is off (CV can still play).
- `mode`, `root`, `oct` — scale, root pitch class and octave.
- `seed` — rerolls the walk and gates.

**Exciter**

- `cut` — noise click cutoff (50–8000 Hz); `res` — its resonance.

**Mixer**

- `vol` — output level (MIXER row).

## Things to try

- Switch `model` while it plays: Modal is a bell, Sympathetic a long harp,
  String a dry pluck, FM a metallic knock.
- `damp = 0` with the Sympathetic model for overlapping, ringing clouds;
  `damp = 1` turns it into short ticks.
- Sweep `pos` from 0 to 1 on the String model: the spectrum goes from hollow
  to bright as the "pluck" moves along the string.
- `struct = 1` breaks the harmonic series into bell-like tones; keep it low
  for string-like sounds.
- Set `dens` low (0.15–0.25) and `span` high for sparse, wandering plucks.

## Harmony Bus

The **harmony role** select in **Resonator** defaults to **Auto**: root/mode
follow the active Harmony leader (or leading Jazz Pad), otherwise the
`root`/`mode` sliders are used. **Lead** publishes key/scale on `Harmony`;
**Free** ignores the bus. See the **Harmony Bus** guide.
