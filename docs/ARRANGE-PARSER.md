# `arrange(...)` tracks — read-only import

Many people already write plain "vanilla Strudel" tracks with an `arrange`
form and no panel metadata:

```js
let bd = s("bd:0")...
let sd = s("sd:2")...
let sec1 = bd
let sec2 = stack(bd, sd)
arrange(
  [4, sec1],
  [4, sec2],
)
```

This project can show such a track without converting the file. The importer in
`web/arrange-parse.js` is a **parser**, not a converter: the user's file stays
exactly as it is, and the panel runs it read-only.

## What it understands

- a top-level `arrange([bars, pattern], ...)` call (a trailing `.cpm(...)` /
  `.take(...)` is ignored);
- top-level `let` / `const` / `var` declarations;
- aliases: `const a = b`;
- `stack(...)` membership;
- direct patterns in a section: `[8, bd]`, `[8, stack(bd, sd)]`;
- instrument names from the **variable name** (`bd`, `hats8`, `lowpulse`);
- sample names from `s("...")` / `.s("...")` when present;
- section names from the section's expression variable (`sec2`, `peak`); an
  inline expression gets `SEC 1`, `SEC 2`, …
- BPM from `setcpm(...)`, `setCps(...)`, or `let cpm = ...` + `.cpm(cpm)`.

## What it does not do

- it does not execute the track;
- it does not understand computed forms, loops, spread lists, or variables built
  at runtime;
- it does not infer automation (an `arrange` file has none in this form);
- it does not create mixer controls: only real `slider(...)` calls found by the
  panel appear, as global controls;
- it cannot invent curated labels — `bd`, `sec2` are raw variable names.

For full control, author a declarative `TIMELINE` with `{ bars, name, values }`
and `AUTOMATION` (see `docs/TIMELINE-MIGRATION.md`).

## Samples

The parser does not load samples. A community `arrange` track often assumes a
sample bank that was present in the author's session; without it you get
`sound <name> not found! Is it loaded?`.

The panel preloads `uzu-drumkit`, `tidal-drum-machines` and Dirt-Samples, and
registers a small fallback alias map (explicit track `samples(...)` still wins):

| alias | Dirt key |
|---|---|
| `clap` | `cp` |
| `kick` | `bd` |
| `snare` | `sd` |
| `hat` | `hh` |
| `openhat`, `ohat` | `ho` |
| `crash` | `cr` |
| `cowbell` | `cb` |
| `tom` | `mt` |
| `lowtom` | `lt` |
| `hightom` | `ht` |

So `ambient_breaks-arranged.js` plays its `s("~ ~ ~ clap")` without edits.
`white` is not a sample — it is Strudel's built-in noise source, so it needs no
loading.

## UI behavior

When no `const TIMELINE` is found and the parser returns sections:

- the timeline is drawn from `arrange` durations, with section names from the
  variables;
- an **Imported arrangement** block lists the inferred instruments and their
  sample names;
- the timeline is **read-only**: ADD and APPLY are hidden, the section editor is
  not opened, and no `TIMELINE` is written into the file;
- the playhead, ruler seek, and a plain section click still work.

## API

```js
import { parseArrangeTrack } from '/web/arrange-parse.js'

const info = parseArrangeTrack(src)
// null, or:
// {
//   kind: 'arrange',
//   total: 296,
//   timeline: [{ at, length, name, values }],
//   instruments: [{ name, sample }],
//   bpm: 172,
//   warnings: [],
// }
```

Tests:

```bash
node --test tools/arrange-parse.test.mjs
```

Reference examples used by the tests:

- `refs/strudel/github/dotcomdudee/strudel-tracks/ambient_breaks-arranged.js`
- `refs/strudel/github/dotcomdudee/strudel-tracks/germantechno3-arranged.js`
