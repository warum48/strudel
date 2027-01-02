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

- **Track harmony** (`const HARMONY = {...}` at the bottom of a track) is the
  default leader when present: the panel and Node checkers publish it on
  `Harmony.state` before the track runs. Aether Pads, Jazz Pad and the generic
  composers are `Auto`, so they follow the track instead of overwriting it.
- **Aether Pads** defaults to `Auto`: if a leader already exists (track harmony
  or another `Lead`), it follows it; otherwise it leads and publishes
  `Harmony.state`. Set it to `Lead` explicitly to override the track harmony.
- **Jazz Pad** defaults to `Auto`:
  - if `Harmony.state` exists (for example Aether Pads is present), it follows
    that harmony, voices the incoming chord, and publishes the effective
    harmony + jazz feel on `Jazz.state`;
  - if there is no `Harmony` leader, Jazz Pad becomes the leader and publishes
    `Jazz.state` itself.
- **Jazz Bass / Jazz Solo / Jazz Drummer** keep their `link` select
  (`Free` / `Follow Pad`). With `Follow Pad` they read `Jazz.state`; if there
  is no Jazz Pad they fall back to the active `Harmony` leader (track or
  Aether), so a lone Bass/Solo still plays over the track.
- **Techno Riff, Gabber, Dubstep Machine, Windchimes, Rings, Marbles,
  Benjolin, Morph Table** default to `Auto`: they follow the active
  `Harmony` leader (or a leading Jazz Pad), and otherwise keep their own
  composer (host-key detection / manual root/scale).
- If no leader exists, nothing waits for a bus: every `Auto` instrument falls
  back to its own key/scale/root behaviour.

## Track harmony (`const HARMONY`)

A track can carry its own computed harmony as a normal JavaScript object at the
bottom of the file — no comment markers, so it stays readable and stock
strudel.cc ignores it:

```js
const HARMONY = {
  // Track harmony for the Harmony Bus: key + per-bar chord segments.
  version: 1,
  hash: '9ebddb6d',
  key: { root: 2, mode: 'aeolian' },
  bars: 112,
  segments: [
    { bar: 0, bars: 4, root: 2, quality: 'm9', pcs: [0, 2, 4, 5, 9], scalePcs: [2, 4, 5, 7, 9, 10, 0], conf: 0.94 },
    // ...
  ],
};
```

- `key` is the global tonic/mode; `segments` are contiguous bar ranges with a
  chord (`root`, `quality`, `pcs`, optional `scalePcs`, `conf`).
- `bars` is the form length (from `TIMELINE`, or 16 when the track has none).
- `hash` covers the track source without comments and without the `HARMONY`
  block; editing notes marks the annotation stale in the TONE panel. Editing
  comments does not.
- The panel publishes it on `Harmony.state` before evaluating the track, so
  `Auto` helpers follow it; an explicit `Lead` on a helper overrides it.
- TONE shows a compact line above the instrument list:
  `TRACK · D aeolian · bar 12 · Dm9 · 112 bars`, plus `led by <owner>` when a
  helper overrides it or `stale` when notes changed after the scan.

### Follow depth

How deeply each composer follows a Harmony leader lives in one table in
`web/harmony-bus.js` (`FOLLOW_DEPTH`); add a helper name there and pass
`{ depth: followDepth('<name>') }` to `followRootScale` (or use `followState`
directly for key/mode-only generators):

| Helper | Depth | What it uses |
|---|---|---|
| Aether Pads | `chord` | chord `pcs`/root for voicing; key/scale otherwise |
| Jazz Pad / Bass / Solo | `chord` | incoming chord + next chord, key/scale, jazz feel |
| Jazz Drummer | `feel` | jazz feel from the Jazz bus (no pitch) |
| Techno Riff / Gabber / Dubstep | `root` | chord root as the local root + leader key/scale |
| Windchimes | `key` | key root + mode (7-note mapping; pentatonic/blues alias) |
| Rings / Marbles / Benjolin / Morph Table | `key` | key root + mode/scale |
| Drum-only helpers | free | no harmony input |

`FOLLOW_DEPTH` is the single place to extend or tune this; the generic
composers call `followRootScale` with their entry.

### Scanning tracks

`tools/harmony-scan.mjs` evaluates a track in Node through the real Strudel
engine, collects pitched notes per bar (sustained pads count in every bar they
sound in), infers the key and chord segments, and writes the `HARMONY` object:

```bash
npm run harmony -- --write tracks/_selected/03-cold-rooms.js
npm run harmony -- --check tracks/_selected
npm run harmony -- tracks/foo.js --json
```

`--write` appends or replaces the object at the bottom of the file; `--check`
fails when a track is missing it or when the source code changed since the scan.
The six curated `_selected` tracks are already scanned. For the other active
tracks listed in `web/intro.js`, follow [`docs/HARMONY-SCAN.en.md`](HARMONY-SCAN.en.md).

## Chains

```text
Track HARMONY (Auto leader)
  └── Harmony.state: key, scale, chord per bar
        ├── Aether Pads (Auto -> follows; Lead overrides)
        ├── Jazz Pad (Auto -> follows and forwards to Jazz.state)
        ├── Jazz Bass / Solo (Follow Pad, or direct fallback)
        └── Techno Riff / Gabber / Dubstep / Windchimes / Rings / Marbles /
            Benjolin / Morph Table (Auto -> follow)

Aether Pads (Lead, no track harmony)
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
$: hakken({ label: 'hkn.machine', harmonyRole: slider(0, 0, 3, 1), /* Auto */ ... })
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

## COMPOSER diagram (panel)

The treble-clef button in the header (left of CODE) opens **COMPOSER**, a
top-pinned map of the harmony flow for the *modules currently in the track*
(not the full catalog). The diagram is **bus-centered**, matching the engine's
publish/subscribe design:

    SOURCES · LEAD     --publish-->     [ Harmony.state | Jazz.state ]     --read-->     FOLLOWERS

- Live bus cards show the current key / chord / publisher for `Harmony.state`
  and `Jazz.state` (with a `← Jazz` fallback marker when only a Jazz Pad leads).
  Arrows are one per publisher and one per reader, colored by follow depth
  (`chord` / `root` / `key` / `feel`), plus a dashed bridge for Jazz Pad's
  Harmony → Jazz hand-off or Jazz → Harmony fallback. Hovering any node lights
  its whole path through the bus, so leader → readers stays visible without a
  dense all-to-all web when many modules are added.
- `SOUND ONLY` row holds rhythm/timbre modules with no bus link.
- Hovering any node or bus card reuses the studio's shared `.param-tip` bubble
  (`bindParamTip`) to explain what harmonic material that machine can generate
  or consume, with the phrases and formulas from the instrument help pages.

Roles are read **live** from `knobs` (`harmonyGroupInfo`) on every graph build —
never from `harmonyInfoCache`, which is only rebuilt by `render()` and goes
stale on a `harmonyRole` change. `refreshComposer()` is called directly on role
change and on `afterEval`, so the diagram redraws even when playback is stopped
(`activityTick` / `paintHarmonyUi` is skipped while not playing).

- `web/composer-model.js` — pure `COMPOSER_HINTS` (copy for all 36 helpers) +
  `buildComposerGraph()` (active groups + live roles → nodes, buses, edges) +
  `formatBusLine()`.
- `web/composer.js` — `initComposer()` / `refreshComposer()`: overlay, SVG
  arrows, full-path hover highlight, shared tooltip. Bus text and arrows
  repaint on every tick; node cards rebuild only when the structural signature
  changes so hover tooltips stay stable.

## Session key and tiered leader election (2027-01)

The session key is the one tonality every harmony machine agrees on. It is set
**in the COMPOSER popup** (Key row: root + mode selects + `Auto`), not in code.
State lives on `globalThis` (`web/session-key.js`) so it survives re-eval:

- `__harmonyKey` — explicit key from the popup. Beats every bus, slider and
  detected key (`resolveTrackKey()` in `web/key-detect.js`).
- `__harmonySession` — sticky key of the current leader. When leadership passes
  to another machine mid-track, the new leader adopts it (`adopted: true`), so
  the tonality never jumps. `resetSessionKey()` runs on track change
  (`loadTrack`), and nothing is remembered without a real track source.

Leader election (`web/composer-election.js`) is **source-scanned, not
first-come**: `scanComposerCalls(src)` finds every helper call and its live
`harmonyRole`, and `electLeader` picks the winner by `tier` + `priority` from
`COMPOSER_HINTS` (`ELECTION` table in `web/composer-model.js`):

- tier 1 — chord / harmony engines: `akkordMachine` (5), `aetherPads` (10),
  `sakamoto` (20), `minimalist` (30), `jazzPad` (40), `darkDrone` (50), `drone` (60)
- tier 2 — root / key providers: `fm6Synth` (5), `technoRiff` (10), `hakken` (20),
  `dubstep` (30), `morphTable` (40), `benjolin` (50), `rings` (60), `marbles` (70),
  `windchimes` (80)
- tier 3 — follow-only receivers (`jazzBass`, `jazzSolo`, `jazzDrummer`, `amon`,
  `dub`, `gabber`, `psy`, `technoPhrase`); tier 0 — sound only

Explicit `Lead` always wins over `Auto`; among candidates the lowest tier wins,
then the lowest priority, then source order. Adding Akkord to a track makes it
the leader like Aether Pads; a lone Techno Riff leads in its own key until a
tier-1 machine arrives; Aether Pads first + Akkord appended later still elects
Akkord. `shouldLead({ selfCall, role, hasLeader })` is the single question each
machine asks at construction. When the source does not mention the helper
(unit tests, programmatic use), the legacy rule stays: tier 1 Auto leads only
when no bus leader exists, tier 2 only on explicit Lead.

`FOLLOW_DEPTH` and the `HELPER_NAMES` strip list in `web/harmony-bus.js` are now
**derived from `COMPOSER_HINTS`** — one registry, no second copy to drift.
`Akkord Machine` is a real Harmony Bus leader (`harmonyRole` slider, publishes
key + scale on `Harmony.state`, follows the session key otherwise).
