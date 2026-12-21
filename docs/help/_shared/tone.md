## Tone and sound panels

The middle column holds the sound controls, grouped by instrument. Click a
group or instrument name to collapse it. The Tone header has three switches:

- **round knobs** — draw parameters as circular knobs. Drag vertically, hold
  `Shift` for fine control, use the wheel to step.
- **viz** — animate sample-slicing lanes, or turn the extra canvases off.
- **slider theme** — recolour the sliders: lime, herb green, monochrome, or
  colourful (one hue per parameter kind, ordered as a gradient).

Composer instruments show a **harmony role** select and a group badge
(`LEAD`, `AUTO`, `FOLLOW`, `FREE`); the harmony card's status line shows the
active leader and effective key/chord. See the **Harmony Bus** guide in the
help navigation for how Aether Pads, Jazz Pad, Bass/Solo/Drummer and the other
composers follow each other.

Complex instruments show **M** and **S** buttons on their group header and on
every sub-instrument card. Mute silences that layer and solo isolates it;
sub-instrument mute/solo changes only its own gain sliders — the track code
keeps the original values. Control-only cards without separate audio follow the
parent instrument.

The **SFX** button on an instrument (or master) opens the WASM effects menu. If
the chosen effect already exists somewhere else, a small popup asks whether to
**connect this instrument to the existing instance** (one DSP node, no extra
CPU) or **create a second copy**. A shared instance shows its controls on the
owner and appears as `shared with …` in the SFX panel; `×` disconnects the link.

Lanes that slice a sample show a compact waveform panel: the played window,
slice grid, live grain heads and a short trail. Lanes using `slice` or breakbeat
labels show the played slice order instead. These panels only draw while the
tab is visible and playback is running.
