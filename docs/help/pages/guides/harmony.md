---
title: STRUDEX · Harmony Bus
---

::: lead
Several instruments in STRUDEX can compose harmony: **Aether Pads**,
**Jazz Pad** (and its Bass/Solo/Drummer), **Techno Riff**, **Gabber**,
**Dubstep**, **Rings**, **Marbles**, **Benjolin**, **Morph Table** and
**Windchimes**. The Harmony Bus lets one of them lead and the others follow,
without a central orchestrator: the leader simply publishes its harmony for
each bar, and followers read it.
:::

## Roles in TONE

Every composer instrument has a **harmony role** select in its TONE card:

- **Auto** — follow the current leader if there is one; otherwise use your own
  composer.
- **Lead** — publish your own harmony on the bus.
- **Follow** — read the leader; if none exists, use your own composer.
- **Free** — ignore the bus and always use your own composer.

A badge on the instrument group (`LEAD`, `AUTO`, `FOLLOW`, `FREE`) and a live
line in the harmony card show what is happening, for example:

```text
HARMONY  AUTO · follows aether · D dorian · Dm9
```

## Default behaviour

- **Aether Pads** is a `Lead` by default. It publishes its key, scale and
  chord (or just key/scale in `Drift` / `Pedal Drift` modes) to `Harmony`.
- **Jazz Pad** is `Auto` by default. If Aether is present it follows Aether's
  chord and forwards the effective harmony and jazz feel to the **Jazz** bus.
  If there is no Aether, Jazz Pad becomes the leader itself.
- **Jazz Bass / Jazz Solo / Jazz Drummer** follow Jazz Pad with their
  **link: Follow Pad** setting, as before.
- **Techno Riff, Gabber, Dubstep, Windchimes, Rings, Marbles, Benjolin and
  Morph Table** are `Auto`: they follow the active leader's key/scale when one
  exists, and otherwise use their own composer (track-key detection or manual
  root/scale).

So the usual chain is:

```text
Aether Pads  →  Jazz Pad  →  Jazz Bass / Jazz Solo / Jazz Drummer
```

and a pure jazz track is:

```text
Jazz Pad  →  Jazz Bass / Jazz Solo / Jazz Drummer
```

If neither Aether nor Jazz is in the track, the other composers are
independent unless you set one of them to **Lead** and the others to **Auto**
or **Follow**.

## What the bus carries

Per bar: `key` (root + mode), `scale` (steps), `chord` (`root`, `quality`,
`pcs`, `bass`) and optional `feel` fields. Aether's square modes provide an
explicit chord; `Drift` and `Pedal Drift` provide `chord: null`, so Jazz Pad
plays its own form in Aether's key. Followers never copy the leader's MIDI
notes — they re-voice the harmony in their own register.

The **harmony role** select is saved as a normal `slider(...)` in the track,
so the same code still runs in stock strudel.cc. The optional `harmonyBus`
helper option (default `Harmony`) lets you use another bus name; Jazz Pad's
existing `bus` option (default `Jazz`) names its output bus for Bass/Solo/
Drummer.

## Things to know

- One leader per bus: do not set two instruments to **Lead** on the same bus
  unless you intentionally want the last one to win.
- Changing a harmony role in TONE re-evaluates the track.
- `follow` (Manual / Track key) is still key detection for free/lead
  instruments; **harmony role** is the bus setting.
- See the instrument pages for Aether Pads, Jazz Pad/Bass/Solo/Drummer,
  Techno Riff, Gabber, Dubstep, Windchimes, Rings, Marbles, Benjolin and
  Morph Table for their individual controls.
