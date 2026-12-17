---
title: STRUDEX · CS-80
---

::: lead
A Yamaha CS-80-inspired polyanalog voice: dual detuned saws, a centre saw, a
PWM pulse, a sub oscillator and ring modulation feed a resonant low-pass with
its own envelope. Vibrato, PWM and a ribbon scoop make held notes move; a
chorus widens the result.
:::

## How it works

Two slightly detuned saws plus a centre saw form the body; a pulse with
sine-driven PWM adds movement, a sub saw adds weight and a ring/AM stage adds
brightness. The signal goes through a high-pass, then a resonant low-pass with
a dedicated filter envelope (Attack/Decay), then the amp envelope. The ribbon
scoop starts flat and rises over its attack — useful for expressive leads.

## Presets and controls

The **Preset** switch balances the pulse/sub mix (brass · pad · strings) and
also scales the filter envelope and attack:

- **brass** — balanced pulse, snappy filter envelope: best for leads and chords.
- **pad** — stronger sub, longer attack/release feel: soft chords.
- **strings** — thinner pulse, airier: gentle bow-like pads.

| Control | Role |
|---|---|
| Detune | Spread of the two saws (cents) |
| PW / PWM rate / PWM depth | Pulse width and its slow modulation |
| Sub / Ring | Low-end weight and ring-mod amount |
| HPF / Cut / Res | Post-HPF resonant low-pass |
| Fenv / FAtt / FDec | Filter envelope depth and timing |
| AAtt / ARel | Amp attack and release |
| Vib rate / Vib depth | LFO vibrato |
| Scoop / Scoop attack | Ribbon pitch rise at note start |
| Chorus | Detuned delay thickening |
| Vol / Room / Delay | Output and space |

## Things to try

- Long `AAtt`/`ARel` + Preset `pad` + low `Cut` gives a warm chord bed.
- Preset `brass` + short filter–envelope decay and moderate `Fenv` gives a
  brass-like swell; modulate `Cut` over bars for an opening pad.
- Add a little pitch scoop (0.02–0.04 with 0.1 s attack) and vibrato depth
  0.05–0.15 for expressive leads.
- Ring modulation is subtle at low values and bell-like at 0.5–1; use it with
  short decay and high Cut for plucks.

The voice is plain Kabel/Strudel compatible, so it also works outside the
STRUDEX panel.
