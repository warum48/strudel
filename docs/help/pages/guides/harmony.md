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

- **Track harmony** (`const HARMONY = {...}` at the bottom of a track) is the
  default leader when present. The panel publishes it on `Harmony.state`
  before the track runs, so `Auto` helpers follow the track's key and chords.
- **Aether Pads** is `Auto` by default: it follows an existing leader (track
  harmony or another `Lead`), otherwise it leads and publishes its key, scale
  and chord (or just key/scale in `Drift` / `Pedal Drift` modes) to
  `Harmony`. Set it to **Lead** to override the track harmony.
- **Jazz Pad** is `Auto` by default. If a leader is present (track harmony or
  Aether) it follows that chord and forwards the effective harmony and jazz
  feel to the **Jazz** bus. If there is no leader, Jazz Pad becomes the leader
  itself.
- **Jazz Bass / Jazz Solo / Jazz Drummer** follow Jazz Pad with their
  **link: Follow Pad** setting; without a Jazz Pad, Bass/Solo fall back to the
  active `Harmony` leader, so a lone Bass/Solo still plays over the track.
- **Techno Riff, Gabber, Dubstep, Windchimes, Rings, Marbles, Benjolin and
  Morph Table** are `Auto`: they follow the active leader when one exists, and
  otherwise use their own composer (track-key detection or manual root/scale).
  Follow depth: Aether/Jazz/Bass/Solo use chords; Riff/Gabber/Dubstep use the
  chord root; Windchimes/Rings/Marbles/Benjolin/Morph Table use key/scale.

So the usual chain is:

```text
Track HARMONY (or Aether Pads Lead)
  →  Jazz Pad  →  Jazz Bass / Jazz Solo / Jazz Drummer
  →  Techno Riff / Gabber / Dubstep / Windchimes / Rings / Marbles /
     Benjolin / Morph Table
```

and a pure jazz track is:

```text
Jazz Pad  →  Jazz Bass / Jazz Solo / Jazz Drummer
```

If there is no track harmony and neither Aether nor Jazz is in the track, the
other composers are independent unless you set one of them to **Lead** and the
others to **Auto** or **Follow**.

## Track harmony

A track can carry its own computed harmony as a normal object at the bottom:

```js
const HARMONY = {
  // Track harmony for the Harmony Bus: key + per-bar chord segments.
  version: 1,
  hash: '...',
  key: { root: 2, mode: 'aeolian' },
  bars: 112,
  segments: [
    { bar: 0, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.94 },
  ],
};
```

The panel shows a compact line in TONE:
`TRACK · D aeolian · bar 12 · Dm9 · 112 bars`; when a helper is set to
**Lead** it adds `led by …`, and when the notes changed since the scan it
shows `stale`.

To compute or refresh it:

```bash
npm run harmony -- --write tracks/your-track.js
npm run harmony -- --check tracks/your-track.js
```

The analyzer runs the track headlessly, reads the pitched notes per bar
(including sustained pads), infers key and chord segments, and writes the
object with a code hash. The six `_selected` tracks already have it; see
`docs/HARMONY-SCAN.en.md` for scanning the rest of the active list.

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
