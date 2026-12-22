# Migrating a track to native `arrange`

Goal: one `FORM` source for the section list, native `arrange` for playback,
section-local scenes, and automation that moves with the sections. Existing
`TIMELINE` tracks stay supported; migrate one track at a time.

Read `docs/PANEL.md` for the current UI and `plans/arrange-migration.md` in the
memory bank for the live status. This page is the mechanical recipe.

## 0. Which source shape do I have?

Both are `const TIMELINE`, but bars are written differently:

```js
// v1 — explicit length per section
const TIMELINE = [
  { at: 0, len: 8, name: 'INTRO', values: { kick: 0, pad: 1 } },
  { at: 8, len: 16, name: 'VERSE', values: { kick: 1, pad: 0.8 } },
]

// v2 — contiguous bars, at is derived
const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { kick: 0, pad: 1 } },
  { bars: 16, name: 'VERSE', values: { kick: 1, pad: 0.8 } },
]
```

In both cases the **values are the same**: per-section gains (0…n) and switch
indices (`mode`, `riff`, `soloPart`, …). `at` is ignored; `len`/`bars` both become
`bars`.

## 1. Build one `FORM`

Use variable-safe names (camelCase; split words later if desired):

```js
const FORM = [
  { name: 'INTRO', bars: 8,  values: { pad: 1 } },
  { name: 'VERSE', bars: 16, values: { kick: 1, pad: 0.8 } },
]
```

- v1: copy `len` → `bars`, keep `name`/`values`; drop `at`.
- v2: copy `bars`, `name`, `values`.
- Keep values identical; they become the static scene mix.

## 2. Derive starts, total and scenes

```js
const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at

const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
```

`FORM` is the only place where bars live. Changing a section length updates
starts, total, arrange and automation together. The panel has a FORM parser
(`web/arrange-parse.js`), so `$: arrange(...FORM.map(...))` still draws the
read-only timeline; section names come from `FORM`.

## 3. Turn the lanes into `scene(values, start)`

Start from a neutral default so scenes only list what sounds:

```js
const SCENE_DEFAULTS = {
  mode: 1, break: 0, kick: 0, snare: 0, clap: 0, hat: 0,
  bass: 0, acid: 0, pad: 0, /* … every gain used by the lanes */ soloPart: 0,
}

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0. Shift the global automation curve
  // back by the section start so local cycle 0 reads the real global value.
  const autoAt = (path) => autoCurve(path).early(start)
  const mode = v.mode
  const solo = SOLO_PARTS[v.soloPart] || SOLO_A // if the track has solo phrases
  return stack(
    // … all lanes, with v.key everywhere …
  ).filter(audible)
}
```

Lane conversion rules:

| old | new |
|---|---|
| `tlOr('kick')` | `v.kick` |
| `gateOf('kick')` + `.mask(...)` | remove the mask; `filter(audible)` on the scene stack |
| `tlCurve('mode')…` / `sectionValue('mode')` | `v.mode` |
| `soloPart.pick([...])` | `SOLO_PARTS[v.soloPart]` (or a small lookup) |
| `autoAt('path')` inside a lane | the shadowed local `autoAt` above |
| static section gain | `v.key` directly; no lane |

Then delete the old `TIMELINE`, `tlCurve`, `tlOr`, `gateOf`, `sectionValue`,
`holdGate`, `songGate`, `loopGate`, `play`, `holdBar` and the `UI.transport`
entry. Keep `UI.switches` labels if the track has switches.

### Phase across sections

A nested `arrange` resets the local clock at every section. If the original
`TIMELINE` track let multi-bar patterns run with global phase (for example a
5-bar percussion cycle or an 8-bar bass line), wrap the scene with
`.early(start)` (e.g. `return stack(...).early(start).filter(audible)`) and
keep automation on the global curve inside it. Without that shift, patterns
restart at section boundaries and notes/gates drift. Tracks whose section
lengths are multiples of all pattern periods (e.g. the Nightshift v2 copy) can
skip it, but checking against the original events is the reliable test.

### Nested `sec({ SECTION: pattern })` tracks

Do **not** leave a nested `sec(...)` inside a scene: it is itself an `arrange`
over the old global timeline and will restart at every section. Convert it to a
per-section lookup chosen by the scene, for example:

```js
const NOTE_PAT = { DROP1: D1.notes, DROP2: D2.notes }
const notes = NOTE_PAT[sectionName] || silence
```

Pass the section name to `scene` as well if the content depends on it, or keep
one lane per section and select via `v`/the scene name.

## 4. Convert AUTOMATION to section-relative points

Keep the same lanes (`off`/`step` still work), but anchor points to `FORM`:

```js
// v1/v2 absolute bars
{ path: 'drums.break.cut', points: [[34, 1.5], [50, 0.55], [58, 1.2]] }

// target
{ path: 'drums.break.cut', points: [['DROP', 0, 1.5], ['BREAK', 0, 0.55], ['RETURN', 0, 1.2]] }
```

Runtime resolution:

```js
const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoPoints = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return []
  return def.points.map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
```

Keep `autoCurve` and `autoAt` multiplier semantics. `off` still returns `1`
(neutral) and `step` still holds until the next point.

## 5. Decide what is baked vs a lane

- **Baked** (scene value): static per-section levels. No duplicate lane.
- **Lane**: a control you want to shape from the AUTOMATION UI (cut, send,
  special volume). A lane whose section value also meant "off" needs a gate.
  Example: acid volume could be baked (`v.acid`), or a lane plus
  `keys.acid.vol.mul(v.acid > 0 ? 1 : 0).mul(autoAt('keys.acid.vol'))`.
  Prefer baked unless you actually need the lane.

Do not keep both a baked numeric value and an identical lane value: they will
multiply twice.

## 6. Validate

```bash
npm run verify  -- tracks/<style>/<file>.js
npm run arc     -- tracks/<style>/<file>.js
npm run gains   -- tracks/<style>/<file>.js
npm run doubles -- tracks/<style>/<file>.js
npm run levels  -- tracks/<style>/<file>.js <bar>
npm run cpu     -- tracks/<style>/<file>.js
```

- `verify`/`arc` must exit 0.
- Panel: section count/names come from FORM; check a filtered lane at the
  section start (e.g. BREAK `drums.break.cut` closed then opening).
- Simulate a section length change in a scratch copy (e.g. GROOVE 8 → 16) and
  confirm the filter still starts at the section's value and ramps inside it.
- A/B listen to the original and the migrated version; note intentional
  differences (effect tails/phase at section boundaries).

## 7. Accept / stop

Migration is done when:

- `TIMELINE`, `tlCurve`, `tlOr`, `gateOf`, `sectionValue` are gone;
- `FORM` is the only bars source; automation points are section-relative;
- `scene` uses defaults and only lists sounding instruments;
- the panel shows the same sections and automation lanes;
- gates pass and the A/B listen is acceptable.

Known tradeoffs: panel timeline is read-only for `arrange`; HOLD/seek and the
section inspector stay for `TIMELINE` tracks until the panel supports arrange;
Tensions uses a 64-bar window without `TIMELINE`. Do not announce this engine in
the public help until the migration is polished.
