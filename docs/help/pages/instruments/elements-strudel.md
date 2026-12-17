---
title: STRUDEX · Elements
---

::: lead
An Elements-inspired physical-modelling voice: three exciters (strike, bow,
blow) feed either an eight-mode modal resonator or a fed-back string. It is an
inspired model, not a sample-accurate copy of the firmware.
:::

## How it works

- **Strike** — a short noisy/excited impulse, best for plucked and mallet-like
  attacks.
- **Bow** — a sustained noise excitation with slower onset, good for friction
  tones and evolving strings.
- **Blow** — airy noise excitation for breathy flutes and whistles.
- The excitation passes through a **modal bank** (eight resonant bands tuned
  geometrically) or a **string** (delay + low-pass feedback). **Geometry**
  stretches the mode spacing, **Brightness** opens the upper modes,
  **Damping** shortens the ring, and **Position** sets the pickup point (comb
  colour).

## Controls

| Group | Controls |
|---|---|
| Switches | Model (`modal` / `string`) |
| Resonator | Geometry, Brightness, Damping, Position |
| Exciters | Strike, Bow, Blow; Strike tone, Bow tone, Blow tone |
| Envelope | Decay, Strength |
| Output | Vol, Cut live, Room, Delay |

## Presets and things to try

- **Plucked modal**: Strike high, Bow/Blow 0, Decay short, Damping medium —
  marimba, woodblock or kalimba-like tones. Lower Position for a rounder strike.
- **Bowed string**: Model `string`, Bow high, Strike low, slow Decay — cello or
  drone-like bowed sustain; raise Brightness for a brighter bow.
- **Breathy pipe**: Blow high, Strike low, Damping medium, Geometry high —
  flutes and pan-pipes; add Delay for echo.
- **Mallets**: Strike + Bow low amounts, short Decay, low Damping: soft felt
  mallets; sweep Cut live to shape the air.

The three exciters mix additively, so a blend of a little Strike and mostly Bow
adds a pluck transient to an otherwise sustained tone. Lower Damping and higher
Brightness push the modal bank toward glass/metal; lower Brightness and higher
Damping make it wooden.
