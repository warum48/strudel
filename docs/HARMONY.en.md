# Harmony Bus and instrument roles

Composer instruments can share one harmony through a **passive bus** — a
pattern registry, not a central orchestrator. A leader publishes a bar-level
state (`key`, `scale`, `chord`, optional `feel`); followers read it and feed
their own planners. No instrument calls another instrument directly.

## Roles

Every composer helper has a `harmonyRole` select in TONE:

| Role | Meaning |
|---|---|
| **Auto** | Follow the active Harmony leader if one exists; otherwise use the instrument's own composer. |
| **Lead** | Use the instrument's own harmony and publish it on the bus. |
| **Follow** | Read the active leader; if there is none, fall back to the instrument's own composer. |
| **Free** | Ignore the bus and always use the instrument's own composer. |

`harmonyBus` is an optional plain helper option (default `Harmony`). The
Jazz Pad also has its existing `bus` option (default `Jazz`) for its
downstream jazz family.

The TONE card shows a **harmony badge** in the group header (`LEAD`, `AUTO`,
`FOLLOW`, `FREE`) and a live status line at the top of the harmony card, for
example:

```text
HARMONY  AUTO · follows aether · D dorian · Dm9
```

## Defaults

- **Aether Pads** defaults to `Lead` and publishes `Harmony.state`.
- **Jazz Pad** defaults to `Auto`:
  - if `Harmony.state` exists (for example Aether Pads is present), it follows
    that harmony, voices the incoming chord, and publishes the effective
    harmony + jazz feel on `Jazz.state`;
  - if there is no `Harmony` leader, Jazz Pad becomes the leader and publishes
    `Jazz.state` itself.
- **Jazz Bass / Jazz Solo / Jazz Drummer** keep their `link` select
  (`Free` / `Follow Pad`). With `Follow Pad` they read `Jazz.state`, so the
  chain works whether Jazz Pad leads or follows Aether.
- **Techno Riff, Gabber, Dubstep Machine, Windchimes, Rings, Marbles,
  Benjolin, Morph Table** default to `Auto`: they follow the active
  `Harmony` leader (or a leading Jazz Pad) for key/scale, and otherwise keep
  their own composer (host-key detection / manual root/scale).
- If no leader exists, nothing waits for a bus: every `Auto` instrument falls
  back to its own key/scale/root behaviour.

## Chains

```text
Aether Pads (Lead)
  └── Harmony.state: key, scale, chord per bar
        └── Jazz Pad (Auto/Follow)
              ├── comps the incoming chord
              └── Jazz.state: effective chord + feel + key
                    ├── Jazz Bass (Follow)
                    ├── Jazz Solo (Follow)
                    └── Jazz Drummer (feel only)
```

Pure jazz:

```text
Jazz Pad (Auto, no Harmony leader -> leads)
  └── Jazz.state
        ├── Jazz Bass
        ├── Jazz Solo
        └── Jazz Drummer
```

Explicit leader for a non-chordal set (Techno Riff + Gabber + Dubstep):

```js
$: technoRiff({ label: 'riff.riff', harmonyRole: slider(1, 0, 3, 1), /* Lead */ ... })
$: gabber({ label: 'gab.machine', harmonyRole: slider(0, 0, 3, 1), /* Auto */ ... })
```

The explicit leader publishes key/scale; `Auto` followers use it. A
`harmonyRole` change in TONE re-evaluates the track so a newly selected leader
can publish its bus state.

## What travels on the bus

`<bus>.state` is an object per bar:

```js
{
  bar: 12,
  key: { root: 2, mode: 'dorian' },
  scale: { id: 'dorian', root: 2, steps: [0, 2, 3, 5, 7, 9, 10] },
  chord: {
    root: 2, quality: 'm9', pcs: [2, 5, 9, 0, 4], bass: 2,
    scalePcs: [2, 4, 5, 7, 9, 11, 0], bar: 12,
  }, // or null for Aether Drift / Pedal Drift modes
  source: 'aether', owner: 'aether.pads', leader: true,
}
```

Jazz also publishes its existing flat fields (`Jazz.mood`, `Jazz.dens`,
`Jazz.swing`, `Jazz.half`, `Jazz.form`, `Jazz.root`, `Jazz.voicing`,
`Jazz.spice`, `Jazz.seed`) and `Jazz.state` with the extra `key`/`scale`/
`chord`/`follows`/`leader` fields.

- **Aether square modes** (`Blocks`, `Blocks Led`, `Riff Chords`) publish an
  explicit chord per `hold` bars.
- **Aether `Drift` / `Pedal Drift`** publish `chord: null` plus key/scale;
  Jazz Pad then uses its own chord form in the leader's key.
- Followers never copy the leader's MIDI voicing: they use root/pcs/scale and
  voice in their own register.
- `follow` on an instrument is still **track key detection** for free/lead
  mode; `harmonyRole` is the bus participation setting.

## Avoiding conflicts

- One leader per bus. Two `Lead` instruments writing the same bus overwrite
  each other; give one a different `harmonyBus` or set it `Free`/`Auto`.
- Aether Pads and Jazz Pad have separate output buses (`Harmony` and `Jazz`)
  so they do not clash until Jazz Pad is configured to follow.
- In TONE the status line always shows who is actually leading and which
  key/chord is effective; use it to spot an accidental bitonal setup.
