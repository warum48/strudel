# Building a complex instrument (pattern helper)

For AI agents adding a panel-native **complex instrument**: a generated lane
like Windchimes or IDM Drummer that any track can insert with
**ADD COMPLEX INSTRUMENT** (for example an auto-drummer for another style or
auto-pads that generate four-chord beds). For `.wasm` DSP effects and synth
voices read [`WASM-PLUGINS.en.md`](WASM-PLUGINS.en.md) instead.

A complex instrument here is a **pure JavaScript factory** that returns a
Strudel `Pattern`. It runs in the browser inside the Strudel eval scope, creates
its notes/hits in code, and exposes its options as literal `slider(...)` calls
inside one inline object. The panel scans those sliders into TONE/MIXER and the
ADD COMPLEX INSTRUMENT menu inserts a ready block into the host track.

## TL;DR — new complex instrument

1. Create `web/<name>.js`: export `<NAME>_PARAMS` (defaults + ranges) and
   `make<Name>({ core, mini })` returning the helper function.
2. Use `asPat` for numeric or `slider(...)` options; return a `Pattern` with
   `.label('<group>.<inst>')`.
3. Register it in `web/panel.js`: dynamic import + `evalScope` +
   `HELPER_INSTRUMENTS` + token block builder + `COMPLEX_INSTRUMENTS`.
4. Export the helper from `tools/panel-helpers.mjs` so Node checkers
   (`verify`, `arc`, `gains`, `cpu`, ...) can evaluate tracks that use it.
5. Optionally ship a standalone demo track in
   `instruments/strudel/<name>/<name>-100.js` (UI/scenes/FORM/arrange).
6. Write the musician help page in `docs/help/pages/instruments/<slug>.md`,
   add it to `PUBLIC_NAV`, run `npm run build:help`.
7. Run the gates: `node --check`, `verify`, `arc`, `gains`, `cpu`, `render`
   (peak ≤ -1 dBFS, 0 clips), and a headless panel probe (menu + knobs +
   MIXER + eval error + haps).

## What the panel expects (the contract)

- **Inline call object.** The panel scanner only sees sliders inside an object
  literal passed directly to the helper call:

  ```js
  $: autopads({
    label: 'autopads.pads',
    vol: slider(0.8, 0, 1.5, 0.01),
    dens: slider(0.5, 0, 1, 0.005),
  })
  ```

  Do not pass a variable (`const opts = {...}; autopads(opts)`) and do not nest
  objects for slider options — flat keys only. Keep the call as
  `helperName({ ... })` (whitespace/newline before `{` is fine).

- **Paths.** `HELPER_INSTRUMENTS[callName]` in `web/panel.js` maps the call to
  `group` + instrument name(s). By default every option becomes
  `group.inst.<key>`. With `instFor(key)` different option keys can fall into
  different TONE sub-instruments under the same group.

- **`vol` is the MIXER row.** The MIXER shows an instrument only when it has a
  slider whose last path segment is `vol`. Make `instFor('vol')` (or the only
  `inst`) the main instrument; then the row gets mute/solo and the always-on dB
  readout. In the helper multiply the final voice gains by the `vol` option so
  mute/unmute and `gains` work.

- **`label` is activity/meter.** Return `.label('<group>.<inst>')` (for the
  instrument that owns `vol`). `scanLanes` also adds `${group}.${inst}` to a
  lane whose text contains `helperName(`, and the meter matches haps by that
  label. Panels ignore custom labels for this; keep the default unless the user
  overrides it deliberately.

- **Collapsible TONE groups (metadata only).** A `.params` entry may carry
  `group` (visible section title), optional `parent` (wrapper section) and
  optional `order` (number). The panel renders them as collapsible
  `<details>` sections inside the instrument's TONE card, max two levels. The
  track call stays flat (`key: slider(...)`) — never nest objects for layout.
  Example: `{ key: 'op1_ol', group: 'Operator 1', parent: 'Fine Tune', order: 30 }`.
  Params without `group` render as before; external instruments keep the same
  metadata (`web/param-groups.js`, `tools/param-groups.test.mjs`).

- **Options accept sliders.** The Strudel transpiler rewrites `slider(...)` into
  a live ref pattern. Every option must go through `asPat` (or an equivalent
  check) so both numbers and refs work:

  ```js
  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }
  ```

  Never call `Number(v)` on a slider ref.

## Knob labels (required — short, human-readable, English)

Every entry in `<NAME>_PARAMS` must carry a **`label`** field. This is the
visible knob name in TONE, distinct from `desc`/`tip` (hover tooltips, full
sentences) and from `.label('<group>.<inst>')` on the returned Pattern (the
activity/meter tag).

- Style: **humanized key, Title Case, one short line**, e.g. `keys_oct` →
  `Keys oct`, `bdist` → `Bass dist`, `kdrive` → `Kick drive`, `width` → `Width`,
  `rumble` → `Rumble`, `bd` → `Bass drum`. Not cryptic abbreviations
  (`bdv`, `BD Volume`) and not long phrases.
- The TONE `.row` label column is **74 px**, `white-space: nowrap` with
  `text-overflow: ellipsis`. Anything longer gets cut off, so keep labels to
  ~1–2 short words. Never use Cyrillic in the UI.
- `renderTone` in `web/panel.js` resolves visible names with
  `p.label || paramLabel(p.name)` in three places (`makeSectionItem` and both
  `appendParamRows` calls). **Without `label` the panel falls back to
  `paramLabel`/`pretty(key)`** and shows raw keys (`kdrive`, `bdist`, `osc_a`),
  which is exactly what we want to avoid. Use `label`, not `desc`, for the knob
  name (the old `desc`-as-label convention is retired on new machines).
- Example manifest row:

  ```js
  const P_ = (key, def, min, max, step, label, options) =>
    ({ key, def, min, max, step, label, ...(options && { options }) });
  export const GABM_PARAMS = [
    P_('vol', 0.8, 0, 1.5, 0.01, 'Volume'),
    P_('bdist', 0.35, 0, 1, 0.01, 'Bass dist'),
    P_('width', 0.85, 0, 1.5, 0.01, 'Width'),
    P_('kdrive', 0.35, 0, 1, 0.01, 'Kick drive'),
    // ...
  ];
  ```

- **Standard helper: `web/param-labels.js`.** Export `shortLabel(key)` (a
  curated dictionary + short humanizer, max ~14 chars so it fits the 70 px
  `.rk-label` under 3D knobs) and `labelParams(list)` (attaches `label` in place
  to every param lacking one, preserving object identity). Wrap every
  `*_PARAMS` manifest: `export const FOO_PARAMS = labelParams([...]);`. If the
  array is later extended with `.push(...)` in a loop, call `labelParams(FOO_PARAMS);`
  once after the loop too. This is how all older machines were retroactively
  labeled — no `panel.js` change needed, and new machines can use explicit
  `label` fields directly or wrap with `labelParams` for consistency.
- Probe it: in the headless panel check, read
  `[...document.querySelectorAll('#tonelist .row label')].map(x => x.textContent.trim())`
  and assert every TONE label is a short human string, never a raw key. On
  older machines without `label` fields the `p.label || paramLabel(p.name)`
  fallback still applies.

## Internal names must match the UI title

The call name, group key, file names, viz export, manifest constant, `make*`
factory, help slug and `COMPOSER_HINTS` key must all agree with the title shown
in the ADD menu and TONE. Do not ship a machine titled "X Machine" that is
internally called `y()` / group `z` — that mismatch is what forced the
`hakken()` / `gabber()` rename in `7fa79a8`.

- Pick the call name and group **before** wiring `web/panel.js`: they are used
  in `HELPER_INSTRUMENTS`, `COMPLEX_INSTRUMENTS` (`title`, `call`, `block`),
  `evalScope`, `helperParamDef` factories, the ADD-menu block builder
  (`$: <call>({ label: '<group>.<inst>', ... })`), viz creation
  (`if (g === '<group>')`), and the demo track.
- `group` in `HELPER_INSTRUMENTS` is the TONE card key; the `.label()` on the
  returned Pattern and the `label:` in the generated track block use
  `<group>.<inst>` (e.g. `gabm.machine`). Keep them identical.
- Keep `HELPER_NAMES` in `web/harmony-bus.js` in sync (so ADD-menu overlays do
  not mark the track harmony annotation stale). Add to `FOLLOW_DEPTH` **only**
  if the machine participates in the Harmony bus; timbral/rhythm-only machines
  go in `SOUND_ONLY` in `web/composer-model.js`.
- When two instruments share a theme, free the old name before reassigning it
  so there is never a collision in `panel.js` or `tools/panel-helpers.mjs`.
- Genre words inside comments, `SCENES` entries, or other instruments (e.g.
  "gabber" as a rhythm style in DnB Drummer) are musical vocabulary, not
  instrument identifiers — do not rename those.

- **No global side effects.** A helper must not call `setcpm()`/`setcps()`,
  define `UI`, `AUTOMATION`, `FORM`, `instruments`, or top-level variables in
  the host track. Follow the host track's tempo
  (`globalThis.strudelMirror?.repl?.scheduler?.cps` × 240, fallback ~100–140 BPM)
  and allow `opts.bpm` as an override. No DOM access, no `fetch`, no imports
  from browser-only modules.

## Shared voices (voice kits, dynamic controls)

When a complex instrument has a swappable voice (e.g. Techno Riff: Stock
Synth, Acid 303, BIA lite), do not copy DSP or parameter lists into the
generator. Put each voice in **`web/voice-kits/<id>.js`** — a kit owns its DSP
source (`src` for Kabel / native voice / future WASM adapter), its `params`
manifest (`key, label, def, min, max, step`) and `play(note, params, ctx)`.
`web/voice-kits/index.js` is the registry (`VOICE_KITS`, `voiceKit()`,
`registerVoiceKit()` for user libraries).

The generator then has only brain params as literal `slider(...)` in the track
and a voice-id option (`voice: 'acid303'`); the panel reads `voiceSelector`
metadata from the helper and renders the active voice's controls dynamically
(virtual knobs backed by a live state closure), so:

- no voice-specific `slider(...)` literals are needed in the track;
- switching voice keeps the generated riff and each voice's knob values;
- adding a voice = one kit file + one registry entry; generator and panel stay
  untouched;
- `voiceParams` is stored as a plain object in the helper call by the panel
  (numbers only, no slider widgets), so settings survive reload/share.

Standalone self-contained tracks (for stock strudel.cc) cannot import local
modules. Their embedded source constants are **generated** from the kits by
`npm run bake:voices` (`tools/bake-voice-kits.mjs`) and checked by
`tools/voice-kits.test.mjs` (`--check`), so there is still one source of
truth. `tools/panel-helpers.mjs` must expose any generator helper to the Node
checkers as usual.

## File 1: `web/<name>.js`

Follow the shape of `web/windchimes.js` and `web/idm-drummer.js`.

```js
// One-line usage example + a short comment about what the lane generates.

export const AUTOPADS_PARAMS = [
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'cut', def: 1600, min: 50, max: 8000, step: 10 },
  // every other option exposed as a slider: { key, def, min, max, step }
]
const DEFAULTS = Object.fromEntries(AUTOPADS_PARAMS.map((p) => [p.key, p.def]))

export function makeAutopads({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini

  // ... deterministic helpers (hash, scale, voice tables) ...

  const slotPattern = (info, P, stepS) => {
    // returns stack(...) / silence using P.<key> values and pure({...})
    // each event: { s: 'sawtooth', note, gain, attack, release, ... }
  }

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const autopads = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 100)
    const stepS = 240 / bpm / 32
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const grid = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * 32) }))
    })
    return grid.fmap((info) => (P) => slotPattern(info, P, stepS)).appLeft(acc).squeezeJoin()
      .label(String(o.label || 'autopads.pads'))
  }
  autopads.defaults = DEFAULTS
  autopads.params = AUTOPADS_PARAMS
  return autopads
}
```

Notes:

- `m('...')` always uses **single quotes**; the helper JS file itself is a
  normal module (regex etc. are fine there), but any code shown in help/track
  examples must follow the track rules (`m('...')`, no bare mini strings, no
  `m("...")`).
- Use code synthesis (`s: 'sine' | 'triangle' | 'sawtooth' | 'square' | 'white'`
  etc. with `note`, `cutoff`, envelopes) or existing stock samples; new
  instruments should not require user-supplied samples. Avoid heavy worklets
  (`crush`, `distort`, `shape`) unless needed; `cpu` gate will tell you.
- Keep randomness deterministic with a small hash seeded by `seed`, block/bar
  and step (see `web/idm-drummer.js`), not `Math.random()`, so grooves/chords
  stay stable inside a phrase and change on `seed`/`chaos`.
- Slider ranges: cutoff-type parameters must have `min: 50` (hard project
  rule); keep `vol` conservative so the default mix does not clip.
- Optional non-slider options (`label`, `bpm`, `key`, `salt`) can be passed as
  plain values; do not put them in `PARAMS`.

## File 2: panel registration (`web/panel.js`)

1. **Import + factory** next to `windchimes` / `idmDrummer`:

   ```js
   let autopads = null;
   try {
     const { makeAutopads } = await import('/web/autopads.js');
     autopads = makeAutopads({ core, mini });
   } catch (err) {
     console.warn('[autopads] setup failed', err);
   }
   ```

2. **Eval scope** in `boot()`:

   ```js
   await core.evalScope(core, mini, tonal, wa, cm, { sliderWithID, slider, windchimes, idmDrummer, autopads });
   ```

3. **Scanner mapping** in `HELPER_INSTRUMENTS`:

   ```js
   autopads: {
     group: 'autopads',
     inst: 'pads',
     labels: { autopads: 'Autopads', 'autopads.pads': 'Autopads' },
   },
   ```

   For multiple TONE sub-instruments under one group, add
   `instFor: (key) => ...` and label every instrument:

   ```js
   idmDrummer: {
     group: 'idm',
     inst: 'drums',
     instFor: (key) => {
       if (/^k\d+_(vol|tune|dec)$/.test(key)) return 'kicks';
       if (/^s\d+_(vol|tune|dec)$/.test(key)) return 'snares';
       if (/^c\d+_(vol|tune|dec)$/.test(key)) return 'clicks';
       if (key === 'vol') return 'drums';
       return 'brain';
     },
     labels: { idm: 'IDM Drummer', 'idm.drums': 'IDM Drummer', 'idm.brain': 'Brain', 'idm.kicks': 'Kicks', 'idm.snares': 'Snares', 'idm.clicks': 'Clicks' },
   },
   ```

   `helperInsts` in `scanLanes` uses `spec.group` and `spec.inst`
   automatically — no extra edit there. The key rule: `vol`'s instrument is
   `spec.inst`, so its path is `group.inst.vol` and it appears in MIXER.

4. **Insert block** next to `windchimesBlock` / `idmDrummerBlock`:

   ```js
   function autopadsBlock() {
     const params = autopads?.params || [];
     const lines = ['$: autopads({', "  label: 'autopads.pads',"];
     for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
     lines.push('})');
     return lines.join('\n');
   }
   ```

   and add the menu entry to `COMPLEX_INSTRUMENTS`:

   ```js
   autopads: {
     title: 'Autopads',
     call: 'autopads',
     available: () => !!autopads?.params?.length,
     block: () => autopadsBlock(),
   },
   ```

   `openComplexMenu` / `bindAddComplex` / duplicate guard / re-eval are driven
   by `COMPLEX_INSTRUMENTS`; no other menu edits are needed. The button is
   **ADD COMPLEX INSTRUMENT** in the TONE column.

## File 3: Node checkers (`tools/panel-helpers.mjs`)

`tools/panel-helpers.mjs` exports the panel helpers into the `vm` context of
`verify`, `arc`, `gains`, `cpu`, `doubles`, `latch`, `levels` and `modes`.
Register the new factory there too, otherwise `npm run verify` (and the other
tools) fail with `autopads is not defined`:

```js
import { makeAutopads } from '../web/autopads.js';
// inside panelHelpers(core, mini):
autopads: makeAutopads({ core, mini }),
```

## Using it from a track (and scenes / automation)

After the panel registration the helper works in any track:

```js
const UI = {
  scenes: {
    warm: { 'autopads.pads.dens': 0.7, 'autopads.pads.cut': 2000 },
    dark: { 'autopads.pads.dens': 0.35, 'autopads.pads.cut': 700 },
  },
};
const AUTOMATION = [
  { path: 'autopads.pads.cut', points: [[0, 500], [32, 2200]] },
];
setcpm(BPM / 4)
$: autopads({
  label: 'autopads.pads',
  vol: slider(0.8, 0, 1.5, 0.01),
  dens: slider(0.55, 0, 1, 0.005),
  cut: slider(1600, 50, 8000, 10),
})
```

Scene and automation paths use the same TONE knob paths the scanner derives:
`group.inst.param` (or `group.<instFor(key)>.param` when `instFor` splits
options). If the helper is used with the generated block, every slider is
literal and editable/live.

## CV buses (helper -> helper, or helper -> knob)

Helpers can exchange control signals through a named bus instead of passing
patterns around:

- **Producer**: a helper publishes patterns under a name. `marblesCv({ ... })`
  publishes `Marbles.x`, `Marbles.y` and `Marbles.t` (gate); the full
  `marbles({ ... })` does the same while keeping its voices. Pass `bus: 'B'`
  to rename, `bus: ''` to publish nothing.
- **Consumer (pattern)**: another helper reads the bus at each step, e.g.
  `rings({ cvBus: 'A', cvPitch: 0.8, cvMod: 0.5, cvGate: 0.7 })`. This is
  per-step and deterministic.
- **Consumer (TONE knob)**: the **A** automation popover has a **Bus** tab; a
  knob can subscribe to any published bus. That path is driven by rAF at panel
  rate (fine for slow modulation, not sample-accurate).

The registry (`web/cv-bus.js`) is cleared before every evaluation in
`beforeEval`, so a track never inherits another track's buses.

## External instruments (studio menu → Instruments)

A complex instrument can be imported without editing the repository: open the
studio menu (☰) → **Instruments**, then paste module code, enter a `.js` URL,
or load a local `.js` file and press **Apply**. The instrument is stored in
this browser (`localStorage`) and re-registered on boot; it appears in
**ADD COMPLEX INSTRUMENT** like a built-in helper. A row in the list loads the
source back into the editor for updates; `×` removes it.

The module contract is the same as `web/<name>.js`:

```js
export const INSTRUMENT = {
  call: 'mySynth',       // optional identifier used in the track
  title: 'My Synth',     // optional menu and TONE caption
  group: 'mySynth',      // optional TONE/MIXER group
  inst: 'main',          // optional MIXER/TONE instrument
};

export function makeMySynth({ core, mini, wa }) {
  const mySynth = (opts = {}) => { /* return a Strudel pattern */ };
  mySynth.params = [
    { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
    // ... every option exposed as a TONE slider
  ];
  return mySynth;
}
```

`wa` is optional and exposes superdough's sound/worklet API for custom audio
voices. The full format guide is
[`EXTERNAL-INSTRUMENTS.en.md`](EXTERNAL-INSTRUMENTS.en.md); a complete
paste-ready WASM example lives in
`incoming/fm6-strudel-wasm/fm6-external-instrument.js`.

## Shared brains and the shell pattern

A complex instrument is a **shell** around two swappable slots:

```text
Brain (notes)  ->  Voice / Oscillator (sound)  ->  FX (cut / room / delay / vol)
```

`web/brain-registry.js` is the single source of truth for brains:

- canonical brains in `BRAIN_ORDER`: `off`, `arp`, `riff`, `jazzPad`,
  `jazzSolo`, `listen`;
- every brain declares `params` (canonical prefixed keys such as `arp_root`,
  `riff_root`, `jazz_root`, `listen_owner`), a pure `plan(P, bar, ctx)`, and
  optional `follow` / `harmony` / `busState` / `gate` / `listen` hooks;
- each brain param carries `brain` or `brains` ownership metadata; the panel
  hides rows/groups that do not belong to the active `brain` selector value
  (`.brain-off`), so no dead sliders are shown;
- `brainParamsFor({ rename, defaultBrain, only })` builds a lane's param list
  from the canonical registry, optionally mapping canonical keys onto a lane's
  legacy slider names (Techno Riff does this: `riff_root` → `root`,
  `riff_dens` → `dens`, …);
- `brainEvents()` / `brainPlan()` dispatch a brain id to notes; `brainHarmony()`,
  `brainBusState()`, `brainGate()`, `brainPublishes()` and `publishBrainBus()`
  expose the shared Harmony / Brain-bus behaviour.

`web/riff-core.js` holds the pure Riff planner (`planBar(P, bar, key)`) with no
Strudel or DOM imports, so both `web/brain-registry.js` and
`web/techno-riff.js` can import it without a cycle.

`web/techno-riff.js` is now a shell: `technoRiff({ brain, voice, ... })` picks a
brain from the registry (default `riff`) and a voice kit from
`web/voice-kits/` (default `stock`), publishes the planned notes on the Brain
bus, and keeps the legacy Riff slider names and defaults. Any brain registered
in `web/brain-registry.js` is available in every shell automatically; any voice
registered in `web/voice-kits/index.js` appears in the `voice` selector.

`web/fm6-brains.js` is kept as a compatibility re-export of
`web/brain-registry.js` for existing imports and tests.

## Built-in FM6 reference (`web/fm6*.js`)

The built-in **FM6 Synth** is the reference for a full complex instrument with
grouped controls, swappable brains and a preset library:

- `web/fm6-patch.js` — pure 154-param patch builder, stock presets and macros;
- `web/fm6-params.js` — grouped `.params` manifest (`Global`, `Fine Tune` →
  `Global` + `Operator 1..6`, `Macros`, `Brain` → `Arp/Riff/Jazz/Listen`, `FX`);
- `web/brain-registry.js` — shared brain registry and pure planners (Arp, Riff,
  Jazz Pad, Jazz Solo adapters over `riff-core.js` and `jazz-core.js`, Listen);
  `web/fm6-brains.js` re-exports it for compatibility;
- `web/brain-bus.js` + `web/cv-bus.js` — exact-note Brain bus (publish/read by
  owner) on top of the CV bus registry; Aether Pads, FM6 and Techno Riff publish
  events and the **Listen** brain re-voices them;
- `web/fm6-presets.js` — localStorage user library (`strudex.fm6.presets.v1`)
  with JSON export/import;
- `web/fm6.js` — pooled per-note WASM worklet voice (`s('fm6wasm')`), brain
  dispatch through the shared registry, Brain/Harmony/Jazz publishing and FX
  chain; the track block stays flat sliders, and the panel adds a preset card
  (save/delete/export/import) for the FM6 main card;
- `web/voice-kits/fm6.js` — FM6 as a voice kit, so `technoRiff({ voice: 'fm6' })`
  plays any brain through the FM6 engine.

See the musician guides at `web/help/fm6-synth.html` and
`web/help/techno-riff.html`.

- The loader prefers `INSTRUMENT.export`, then a `make*` / `create*` /
  `build*` export, then `default`, then any exported function; the call name
  comes from `INSTRUMENT.call`, `helper.call`, the `make<Name>` name
  (`makeMySynth` → `mySynth`), a default function's name, or the file name.
  `*_PARAMS` exports are used when the returned helper has no `.params`.
- A generated track block is `$: mySynth({ label: 'mySynth.main', vol:
  slider(...), ... })`, so knobs, scenes and automation use the usual
  `group.inst.param` paths. Slider ranges still follow the project rules
  (`min: 50` for cutoff parameters).
- Relative `import` / `export ... from` specifiers resolve against the
  module's URL when loaded from a URL, and against the studio's `/web/`
  directory for pasted code and local files (so built-in helper modules such
  as `/web/pure.js` can be imported). URL fetches require CORS; GitHub `blob`
  links are translated to `raw.githubusercontent.com` URLs.
- Imported call names cannot shadow built-in helpers or Strudel/functions in
  scope. Re-applying the same call updates it; removing it makes tracks that
  still call it fail evaluation until the block is removed.

To verify locally: run `npm run web`, open the menu, import a minimal
`make*` module, assert the row appears in ADD COMPLEX INSTRUMENT, insert it,
and confirm `window.strudelMirror.repl.state.evalError === null` and the knobs
match `.params`. `node --test tools/external-instruments.test.mjs` covers the
loader's rewriting, metadata discovery and generated block.

## Standalone demo (optional but recommended)

Keeping a full demo track helps musicians and the gates:

- File: `instruments/strudel/<name>/<name>-100.js` (new versions as separate
  files; never overwrite old versions).
- Put the engine in the track's own `instruments` tree, `UI` manifest
  (`scenes`, optional switches), `AUTOMATION`, `FORM` + native
  `arrange(...FORM.map(...))`; the top comment describes the instrument, BPM and
  form.
- It must be self-contained (no helper call) and pass the usual track gates.
- Follow the project rules from `AGENTS.md` and `docs/rules.en.md`: `m('...')`
  only, slider `cut` min 50, level calibration, no acoustic imitation.
- For a palette of helpers inside a standalone (like Windchimes / IDM Drummer),
  scene/filter/voice defaults belong to the helper factory; the standalone can
  expose its own sliders and arrangement.

## Help page

- Source: `docs/help/pages/instruments/<slug>.md`; generated to
  `web/help/<slug>.html` by `npm run build:help`.
- Add the link to `PUBLIC_NAV` in `tools/build-help.mjs`; never hand-edit the
  generated HTML.
- Write for musicians, in English: what it is → how the pattern is generated
  → voices/timbres → controls → scenes → form → "In a track (panel helper)" →
  things to try. Keep technical internals out. The existing
  `windchimes.md` and `idm-drummer.md` are the style reference.

## Checks (before saying it is done)

Static and Node gates:

```bash
node --check web/<name>.js
node --check web/panel.js
node --check tools/panel-helpers.mjs
rg -n 'm\("' <track-or-standalone-file>     # must be empty
npm run verify -- <track-file>
npm run arc    -- <track-file>
npm run gains  -- <track-file>
npm run cpu    -- <track-file>
npm run render -- <track-file> 0 <cycles> /tmp/x.wav   # peak <= -1 dBFS, 0 clipped samples
```

`verify` catches bare mini strings, non-literal slider defaults, unused flat
sliders, broken lanes. `gains` checks that zeroing `vol` silences the helper
(make sure all gains are multiplied by `vol`); `cpu` reports worklet load per
bar (keep it well below ~150/s); `render` must stay at peak ≤ -1 dBFS with no
clipped samples (compensate drive/levels, never remove an effect to hide a
peak).

Headless panel probe (no audio listening needed):

1. Start `tools/serve.mjs` on a free local port, launch Chrome headless with
   CDP (see `docs/agent-browser.en.md`), open the panel.
2. `window.strudex.closeIntro?.(); await window.strudex.ready();`
   `await window.strudex.setCode(code)` with a temporary track.
3. Assert:
   - `window.strudelMirror.repl.state.evalError === null`;
   - `window.__panel.knobs.filter(k => k.path[0] === '<group>').length === PARAMS.length`;
   - TONE summaries show the group/instruments and MIXER shows the `vol` row
     (`#mixlist` contains the label);
   - querying the evaluated pattern for a cycle returns haps with
     `value.label === '<group>.<inst>'`;
   - clicking `#addComplex` shows the menu item (`data-complex="<key>"`),
     clicking it appends `$: <call>({ ... })` and re-evaluates with
     `evalError === null`; a second click does not duplicate;
   - dragging one TONE range input updates its value and the slider number in
     the editor code;
   - no console errors/warnings.
4. Kill Chrome and the test server, remove the temp profile.

## Reference implementations

- `web/windchimes.js` — key detection from the host track, 19 synthesized bells,
  priority brain; single TONE instrument `windchimes.bells`.
- `web/voice-kits/` — canonical playable voice kits (`stock`, `acid303`, `bia`) with `play(note, params, ctx)`, params manifest and baked standalone sources (`npm run bake:voices`).
- `web/idm-drummer.js` — 26 synthesized drum voices, layer/block hash brain,
  `instFor` split into `idm.brain`, `idm.kicks`, `idm.snares`, `idm.clicks`,
  `vol` row `idm.drums`; generated block has 100 sliders.
- `web/techno-riff.js` + `web/riff-viz.js` — pure rule-based riff planner
  (`planBar`) shared by the helper and a TONE step-grid visualizer; `instFor`
  split into `riff.brain` / `riff.synth`, `vol` row `riff.riff`; stock
  saw/square voice for now.
- `web/grids.js` + `web/grids-viz.js` + `web/grids-data.js` — port of the
  Mutable Instruments Grids drum-pattern generator (5 x 5 interpolated map,
  chaos, per-part densities) driving stock `bd` / `sd` / `hh`; `instFor` split
  into `grids.brain`, `vol` row `grids.drums`; the visualizer draws the 32-step
  grid and the map crosshair from the same `planLoop()`.
- `web/benjolin.js` + `web/benjolin-viz.js` — pattern-rate Benjolin rungler
  (two square oscillators, 8-bit XOR register, DAC feedback, 8-bar seeded
  phrases) driving stock saw/square/sine/noise voices; `instFor` split into
  `benjolin.brain` / `benjolin.voice`, `vol` row `benjolin.machine`; the
  visualizer draws the oscillator states, register bits, DAC curve and voice
  events from the same `planBar()`.
- `web/rings.js` + `web/rings-viz.js` — resonator pluck machine inspired by
  Rings (scale walk + gates, model partial ratios, structure / brightness /
  damping / position, noise exciter) on stock sine + white noise; `instFor`
  split into `rings.brain` / `rings.exciter`, `vol` row `rings.pluck`; the
  visualizer draws the pluck strip, partial spectrum and decaying string from
  the same `planBar()`.
- `web/marbles.js` + `web/marbles-viz.js` — random sampler inspired by Marbles
  (T gates, X CV, Y coupled CV, bias, quantization, deterministic deja vu
  history, 8-bar seeded phrases) on stock hh / saw / sine; `instFor` split into
  `marbles.brain` / `marbles.t` / `marbles.x`, `vol` row `marbles.machine`; the
  visualizer draws the gate strip, X/Y curves, degrees and repeat distances
  from the same `planBar()`.
- `web/granular.js` — three independent grain clouds from sample banks (window
  position/size, grains per cycle, overlap, pitch, scan drift, jitter, fades,
  stereo spread, per-voice filter / reverb / delay); source, reverse and gate
  are select params, the five scenes are presets; `instFor` split into
  `grain.trio` (master `vol`, delay, reverb size) and `grain.g1/g2/g3`.
- `web/complex-pads.js` + `web/pads-viz.js` - harmony-first pad instrument:
  one seeded simulation (`planPad` / `padsTimeline`) with a pairwise interval
  filter and tension cap shared by the sound and a TONE ribbon; `instFor` split
  into `aether.pads` / `aether.harmony` / `aether.voice`; imports
  `./techno-riff.js` and `./key-detect.js` relatively.
- `web/perc-patterns.js` — light percussion pattern-instruments
  (`glassHat`, `ghostWood`, `foleyBed`): exported `*_PARAMS` + pure
  `planGlassHat` / `planGhostWood` / `planFoleyBed` + `makePercPatterns({ core, mini })`;
  helpers take `vol/gate/dens/fill/spread/room` (plus `cut`/`roomSize` on
  `foleyBed`) and emit native sample patterns with `.label(...)`. Extracted from
  the Amon Tobin-style Ironwood track (`tracks/trip-hop/tobin-ironwood-87-v3.js`);
  they are NOT in `ADD COMPLEX INSTRUMENT`, only paired with the `PERC` manifest
  + Symphony map (`web/perc-model.js`, `web/perc-ui.js`).
- `instruments/strudel/windchimes/windchimes-100.js`,
  `instruments/strudel/idm-drummer/idm-drummer-140.js` — full standalone tracks.

## Pitfalls

- **Do not** put the helper logic in the host track source; keep it in
  `web/<name>.js` so tracks stay small and the ADD menu can insert a call.
- **Do not** forget `tools/panel-helpers.mjs`: a helper that works in the
  browser but is missing there fails every Node gate with
  `ReferenceError: <name> is not defined`.
- **Do not** make `slider(...)` options nested, computed, or passed through a
  variable — the scanner needs literal `slider(number, min, max, step)` keys in
  the object argument.
- **Do not** use `setcpm`/`setcps` in the helper; read the panel tempo instead.
- **Event objects take raw engine controls**: `cutoff` / `hcutoff` (not `lpf` /
  `hpf`, which are pattern methods that *write* those controls), `shapevol` for
  the shape postgain, `distortvol` for the distort postgain. A bare `lpf:` key
  in `pure({...})` is ignored without an error. And a waveshaper (`shape`,
  `distort`) needs gain compensation: measure with renders, keep RMS flat.
- **Do not** add `UI`/`FORM`/`AUTOMATION` inside the helper module; those live
  in the host track or standalone demo.
- **Do not** use double quotes inside `m("...")` or leave mini-notation in bare
  strings; `verify` and `rg` must be clean.
- **Do not** let a helper produce unbounded per-slot worklets or huge stacks;
  check `cpu` and `render`.
- **Do not** skip the headless probe: a helper can evaluate in Node and still
  fail to appear in TONE if the scanner path/labels or import path are wrong.
