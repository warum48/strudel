# TIMELINE migration: absolute → duration

Status: the old `{ at, len }` form is **deprecated but still read**. New tracks
and all migrated tracks use `{ bars }`; `at` is derived.

## Why

`at` duplicated the sum of all previous `len` values. Changing one section
length forced every following `at` to be rewritten, and a mismatch between
`at` and `len` made `tlCurve` (which used the next `at`) disagree with
`sectionAt` / HOLD (which used `at + len`).

The new form keeps one source of truth: section duration. The whole track stays
consistent when one number changes.

## New format

```js
const TIMELINE = [
  { bars: 8,  name: 'INTRO', values: { kick: 0, pad: 1 } },
  { bars: 16, name: 'VERSE', values: { kick: 1, pad: 1 } },
]
```

The track derives everything else:

```js
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)

const sectionStart = (name) => {
  let at = 0
  for (const s of TIMELINE) {
    if (s.name === name) return at
    at += s.bars
  }
  return TL_TOTAL
}

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}

const sectionAt = (bar) => {
  let at = 0
  for (let i = 0; i < TIMELINE.length; i++) {
    at += TIMELINE[i].bars
    if (bar < at) return i
  }
  return TIMELINE.length - 1
}
```

## AUTOMATION

Two point forms are valid:

```js
points: [
  [24, 1.4],              // absolute bar — global events
  ['VERSE', 4, 2],        // section + offset — follows section edits
  ['CHORUS', 11.5, 2.4],
]
```

Resolve anchors through `sectionStart`:

```js
const autoPoints = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  return pts.map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
```

`autoCurve` and `autoValueAt` use `autoPoints(path)` instead of reading
`AUTOMATION[...].points` directly. The panel resolves the same way for display,
so a dot still shows an absolute bar (`bar 20 · VERSE +4`).

Keep absolute bars only for events that must **not** move when a section
changes. `holdBar` remains an absolute bar: it is a UI snapshot position.

Section names used by anchors must be unique inside a track. Renaming a section
does not rewrite its anchors automatically — keep names stable or update the
anchor strings with the rename.

## Panel behavior

- reads both `{ bars }` and legacy `{ at, len }`;
- writes only `bars`;
- old `{ at, len }` is marked deprecated in `web/panel.js` and remains a
  read-only fallback;
- editing a section length in the panel moves the following sections and the
  anchored automation points;
- clicking an automation dot shows the absolute bar plus its section anchor.

## Migration tool

```bash
# dry run
node tools/migrate-timeline.mjs tracks/_selected/00-jazzy-breaks.js

# write
node tools/migrate-timeline.mjs --write tracks/_selected/00-jazzy-breaks.js
```

What it does:

- replaces `{ at, len }` with `{ bars }`;
- replaces `TL_TOTAL`, `tlCurve` and `sectionAt` with the derived versions;
- inserts `sectionStart` / `autoPoints`;
- converts every automation `[bar, value]` to `['SECTION', offset, value]`;
- is idempotent (already-migrated files are skipped).

Compare a migrated file with its original:

```bash
node tools/check-timeline-migration.mjs old.js new.js
```

It asserts identical section names/durations, total bars and every resolved
automation point. Use it before writing a batch.

## Batch checklist

1. Work on a branch; keep `tracks/_selected/` and its source file in sync.
2. Dry-run the tool on the batch.
3. For each pair, run `check-timeline-migration.mjs old new`.
4. Write the migration.
5. Run `npm run verify -- <files...>`.
6. Run the broader checks when the batch is large: `npm run gains`,
   `npm run levels`, `npm run doubles`, `npm run cpu`.
7. Update the catalog (`docs/TRACKS.md`) if bar counts are listed.

Rollback is a normal `git checkout -- <files>`; the panel continues to read the
old form.

## Current batch

The first batch is the production set and its sources:

- `tracks/_selected/00-jazzy-breaks.js` ← `tracks/bigbeat/04-acid-breaks-v4.js`
- `tracks/_selected/01-mekong-sunrise.js` ← `tracks/techno/18-khmer-dub-v5.js`
- `tracks/_selected/02-bodhi.js` ← `tracks/techno/17-halfstep-dub-v3.js`
- `tracks/_selected/03-cold-rooms.js` ← `tracks/coldwave/03-cold-rooms-v3.js`
- `tracks/_selected/04-ein-fest.js` ← `tracks/darkwave/01-static-confession.js`
- `tracks/_selected/05-bright-road.js` ← `tracks/psytrance/02-acid-euphoria.js`
- `tracks/_selected/new-track.js` — starter

Other tracks keep the legacy form until they are migrated in later batches.
