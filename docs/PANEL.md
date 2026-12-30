# Local panel

```bash
npm install
npm run web            # http://127.0.0.1:8080/
npm run web -- 9000    # custom port
```

The server is required because the panel fetches track files over HTTP; a
`file://` page cannot do that.

Open any file under `tracks/` from the header menu. The URL stores the choice
(`#/tracks/techno/18-khmer-dub-v2.js`), so it can be shared. The tab title is
always `STRUDEL EXTENSION`.

## What the panel gives you

- the same CodeMirror editor as strudel.cc: syntax highlighting, widgets and
  Ctrl/Cmd+Enter; its bar holds the theme selector and the CODE export/import
  tools;
- a mixer built from the track's `instruments` tree;
- a two-column sidebar: volumes on the left, per-instrument tone controls on
  the right; the TONE header has a **round knobs** toggle (`web/round-knob.js`)
  that replaces tone sliders with minimal circular knobs (persisted in
  `localStorage`), laid out in wrapping rows with the parameter name below and
  the value inside; instrument sections are expanded by default and collapse on
  a click on the instrument name, groups stay collapsible;
- the slider theme switcher recolours TONE sliders (lime, herb, monochrome or
  **colourful**). Colourful assigns one hue per parameter kind and regroups the
  rows in kind order, so the list reads as a gradient: level → pattern → motion
  → pitch → envelope → timbre → space → switch → route → source. Kinds come from
  `web/param-kinds.js`; a helper param can also declare `kind` explicitly;
- helper params with `group`/`parent` metadata render as collapsible
  `<details>` sections inside the TONE card (max two levels, `web/param-groups.js`);
  the track call stays flat; the built-in **FM6 Synth** uses this for its
  Global / Fine Tune / Operator 1–6 / Macros / Brain / FX sections and adds a
  preset select (stock + user library) plus a preset card under the TONE
  controls: Save, Delete, Export JSON, Copy JSON, Import file and Import
  clipboard. User presets live in `localStorage` under
  `strudex.fm6.presets.v1` (`web/fm6-presets.js`); stock presets stay neutral
  for macros and are never deleted;
- every instrument TONE slider has a small **A** (automation) square: on a
  slider row it sits on the same line, on a round knob it sits in the arc
  opening under the readout. It opens an LFO preview (`from` / `to` / `cycle` /
  shape) that can be baked into the track as native Strudel signal patterns, or
  saved as a panel-only “Save anim” block that keeps the slider moving in this
  UI; numeric readouts round to two decimals. See
  [`docs/MODULATION.md`](MODULATION.md);
- sample-slicing instruments get a compact canvas in TONE (`web/grain-viz.js`):
  waveform, `begin…end` window, slice grid, live grain heads, a short trail,
  coarse scan cursor and a grain-rain density strip, read from the actual
  pattern haps; shared samples should carry `.label('group.inst')`. The
  **viz** checkbox in the TONE header disables the whole layer. If a lane
  sets `.clip(...)`, Strudel plays the clip-scaled event duration instead of the
  slice duration, so the wide shaded grain can cover several slice cells and its
  width follows the `clip` knob — that is the heard span, not a drawing bug.
  All canvases share one 30fps loop; off-screen or collapsed ones stop querying
  and drawing, and turning **viz** off removes the instances entirely.
  Lanes with `.slice(...)` / `breaks.*` labels use a slice-sequencer ribbon
  (played indices, repeats, gaps) instead of grain rain. Full reference:
  `docs/GRANULAR.md`;
- switches and scenes in a collapsible panel at the bottom of TONE (SFX sits at
  the bottom of the mixer, its top edge draggable), plus mutes and
  pads when the track declares them;
- a **LIVE / STATIC** switch in the header: STATIC is the classic studio
  (mixer, one TONE column, inline code editor). LIVE hides the editor behind a
  **CODE** button and shows three equal-width TONE stacks; the ADD COMPLEX
  INSTRUMENT button of a stack puts that instrument's controls in that stack.
  The code panel opens as an overlay (2/3 of the screen, full width on small
  screens) that is resizable from its left edge, closes only with its × button,
  and keeps the theme selector and the CODE export/import tools. Instrument
  groups can be dragged by their header between the three TONE stacks and
  reordered; going back to STATIC keeps that order in one column. In LIVE,
  Tensions and Automation are hidden by default and two checkboxes in the
  timeline show them (their collapse still works as before);
- a **FORM** panel on RIG tracks (dev flag `formEditor`): oscillator cards,
  shared patterns and a sections × oscillators matrix that compiles to native
  Strudel (`web/rig-model.js`, `web/rig-ui.js`; see “Form panel” below);
- a horizontal timeline with sections, automation and LOOP / SONG / HOLD,
  PLAY / PAUSE / STOP transport, plus a tension-arc strip under it;
- a small spectrum analyzer;
- a lime hamburger opening an overlay studio menu with offline WAV export,
  browser-saved tracks and strudel.cc-style share links.

HELP in the top bar opens `web/help.html`.

Video-derived study files under `tracks/refs/` are deliberately excluded from
`/api/tracks`, so they do not appear in the header track dropdown. On localhost
they remain loadable by direct URL, e.g. `#/tracks/refs/05-heartbeat-chops.js`.

### Studio menu

The lime `#appMenuBtn` opens `#appMenu`, a right-side sheet above every other
layer with the same blurred backdrop as the intro warning. The old `#menuBtn`
is untouched: on mobile both hamburgers are visible (lime = studio menu, plain
= track dropdown). Tabs: **WAV export**, **Tracks**, **Share**, **Patterns**,
**DSP**, **Instruments**; Escape or a backdrop click closes the sheet.
`window.strudex.openMenu(tab)` opens a tab directly.

The **Instruments** tab imports an external complex-instrument `.js` module
from a URL, pasted code or a local file; it is stored in this browser and
appears in ADD COMPLEX INSTRUMENT after Apply (`web/external-instruments.js`;
format guide in `docs/EXTERNAL-INSTRUMENTS.en.md`, contract in
`docs/COMPLEX-INSTRUMENTS.en.md`).

The logic lives in several modules; `panel.js` only exposes a small
`studioBridge` (getter/setter for the editor, transport, pattern/cps and audio
reset):

- `web/menu.js` — open/close/tabs;
- `web/external-instruments.js` — external complex-instrument import,
  localStorage persistence and UI;
- `web/wav-export.js` — form, progress and live-audio repair around the export;
- `web/wav-render.js` — the current strudel.cc renderer, ported from
  `packages/webaudio/webaudio.mjs` on Codeberg: checkpoints follow cps changes,
  and `OfflineAudioContext` is suspended/resumed in 1-cycle chunks so the audio
  graph stays small. The old `renderPatternAudio` in our vendored bundle
  rendered everything in one graph and could produce a silent/partial WAV;
  this module replaces it; the default range is one cycle, same as upstream;
- `web/saved-tracks.js` — a JSON list in `localStorage` key
  `strudex:saved-tracks`, with new/save, duplicate, delete, import/export and
  delete-all; clicking a row loads that code;
- `web/share.js` — `core.code2hash()` puts the whole track into the URL
  fragment, `hash2code()` restores it on boot. No server, no DB. A bare
  fragment is a shared track; `#/tracks/...` still means a file. Shared code is
  loaded but **not** auto-played (browser autoplay policy).

### Dev and prod features

`web/features.js` decides the mode before the panel boots: local hosts
(`localhost`, `127.0.0.1`, `::1`, `*.local`, private LAN IPs, `file://`) run in
**dev**; every other host runs in **prod**. Dev-only features are the
section-details popup, the groove editor and the header PLAYER toggle. The
FORM panel and phrase editor are enabled on both dev and prod
(`PROD_FEATURES`).

To ship one to production, add its key to `PROD_FEATURES` in
`web/features.js` — one line, no build step:

```js
const PROD_FEATURES = new Set(['phraseEditor', 'drumEditor', 'sectionDetails'])
```

`window.PANEL_MODE` (`'dev'` / `'prod'`) and
`window.panelFeature('phraseEditor')` are available for debugging. In prod the
phrase and drum buttons are hidden by CSS and the section popup is not
initialized until the feature is enabled.

## How it reads a track

### Instruments and sliders

The panel scans the source (`scanSliders`) and maps each `slider(...)` to its
key path in `instruments`.

- `vol` → mixer column;
- every other slider → tone column, grouped by instrument;
- a slider outside `instruments` with `min 0` and `step 1` is treated as a
  switch;
- labels come from `name: '…'`; if there is no name, the key is humanized
  (`bodyLevel` → `body level`);
- collapse state survives eval (`openState` in `panel.js`);
- groups/instruments `keys`, `moog`, `arp` and `arp2` open in Tone by
  default; a group that contains one of them opens too, but its other
  instruments stay collapsed;
- sliders declared and never read are reported by `verify`.

Do not bind another instrument to someone else's `vol`: it will be invisible
in the mixer and impossible to find.

### UI manifest

The current way to declare panel roles is a plain JS object:

```js
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['jazz', 'break', 'half', 'roll'],
    harmony: ['quartal', 'ninth'],
  },
  switchTargets: {
    harmony: 'keys.pad', // this switch renders inside the keys.pad card
  },
  scenes: {
    intro: { 'drums.kick.vol': 0, mode: 1 },
    theme: { 'drums.kick.vol': 0.6, mode: 2 },
  },
  pads: ['padRoll', 'padCut'],
  mutes: ['muteDrums', 'muteBass'],
  defaultMutes: true,
  switchPanelOpen: true,
  voice: {
    switch: 'voice',
    labels: ['bia', 'saw', 'fm'],
    target: 'lead.voice',
    common: ['vol', 'root', 'attack', 'decay', 'cut', 'res', 'room', 'delay'],
    params: {
      bia: ['morph', 'fold', 'harm', 'spread', 'noise', 'penv'],
      saw: ['partials', 'detune'],
      fm: ['fm', 'ratio'],
    },
    switches: {
      bia: ['biaMode', 'biaRange'],
      saw: [],
      fm: [],
    },
  },
}
```

- `transport.name` is the slider that switches play state; `labels` are the
  button labels (0, 1, 2…).
- `holdBar` is the bar used as the HOLD snapshot.
- `switches` lists slider names and their variants. A switch is drawn only if
  it has two or more variants.
- `switchTargets` binds a switch to one TONE instrument card: the key is the
  switch slider name, the value the exact card path `group.inst` (the same
  string as `details.inst[data-inst]`, e.g. `atmos.voice`, never a group alone).
  A bound switch renders at the **bottom** of that card's body, after its
  parameter rows, so collapsing the card or moving it between stacks / into a
  flyout carries the switch along. Unbound switches stay in the global
  **Switches** panel. If the target card does not render (unknown group or
  instrument, only `vol`, or filtered out by `voice`), the switch falls back to
  the global panel instead of disappearing. The legacy fallback is
  `// @switchTargets key=group.inst ...` (same pair syntax as `@switches`).
- `switchPanelOpen: true` forces the Switches/Scenes panel open on track load,
  even when the mixer-fit heuristic would collapse it (`switchesOpen` is an
  alias). After load a manual toggle is kept.
- `scenes` are Intro/Theme presets keyed by tree path (`drums.kick.vol`) or
  global knob name (`mode`).
- `pads` are momentary top-level sliders; `mutes` are top-level 0/1 sliders
  linked from the instrument tree via `mute: '…'`; `defaultMutes: true` starts
  with all volumes/gates at 0.
- `voice` filters TONE: only `common` plus the active voice's `params` are
  shown. The active voice is the `switch` slider value mapped through `labels`.
  `switches` lists a voice's own switches; they are moved **inside** the
  `target` instrument card in TONE (not the global switch bar), and an inactive
  voice's switches stay hidden. `target` is the instrument path, e.g.
  `lead.voice`. The author-time catalogue is `web/voices.js`; a ready example is
  `instruments/strudel/studies/voice-switch.js`.

**Deprecated:** the comment markers `// @switches`, `// @scenes`, `// @mutes`,
`// @pads`, `// @defaultMutes` are legacy fallbacks for old tracks. Do not use
them in new tracks; use `UI` plus native `arrange` / `const AUTOMATION`.

### Form panel (RIG tracks)

`tracks/_selected/new-track.js` (the `NEW TRACK` starter) is a RIG track: a
declarative `const RIG = {...}` model (oscillators, pattern metadata, form
sections with per-section cells) plus shared `const P1 = phrase([...])`
constants with the notes. The FORM panel (`web/rig-ui.js` + pure
`web/rig-model.js`) reads it, edits the model and recompiles the whole track to
native Strudel. Legacy tracks with `TIMELINE` are not touched: the panel only
shows when `const RIG` is present.

- **Oscillators** — `+ OSCILLATOR` opens presets (`Acid 303`, `Saw Lead`,
  `Pulse`, `Sine Sub`, `Pluck`, `Pad`). An oscillator gets a name, a default
  pattern (starter notes for the preset) and generated TONE/Mixer sliders
  (`instruments.rig.<id>`); adding one updates the code and starts/updates the
  sound. Each card has a name field, default-pattern select, edit button and
  remove `×`.
- **Patterns** — named per-track phrases shared across oscillators. The
  pattern strip has edit (opens the piano roll at that phrase), duplicate,
  rename and delete (only when unused). `+ new pattern…` in a cell/default
  select clones the pattern notes and opens the piano roll. Phrase editor Apply
  edits the phrase constant; the next form edit compiles it back unchanged.
  Layered/chord bars stay valid because phrases are mini-notation underneath.
- **Sections** — named spans with bars; add copies the previous section's
  overrides, split halves the selected section and copies cells, remove keeps
  at least one. The matrix has one column per section and one row per
  oscillator. A cell select shows `default` (inherits the oscillator default,
  dashed), `— rest`, an explicit pattern override, or `+ new pattern…`; the
  pencil edits the effective pattern in the piano roll.
- **Complex modules** — `+ MODULE` lists the helper instruments that fit the
  simple inline-helper shape (`idmDrummer`, `baliDrummer`, `khmerDrummer`,
  `koreanDrummer`, `eweDrummer`, `thaiDrummer`, `dnbDrummer`, `jungleDrummer`,
  `dubstep`, `morphTable`, `grids`, `benjolin`, `rings`, `marbles`,
  `aetherPads`, `jazzPad`, `jazzBass`, `jazzSolo`, `jazzDrummer`; helper blocks
  with extra sample setup / voice objects — Breaks Drummer, Techno Riff — stay
  in the legacy ADD COMPLEX INSTRUMENT for now). A module becomes a row in the
  same sections matrix with `ON` / `—` presence cells and its own parameter
  count button. Clicking it opens **Settings · module**: a `param × section`
  matrix (filterable, base column + every section). Editing a section cell
  writes a sparse override; it carries right to later sections; `×` clears it
  so the value inherits again; editing the base column changes the base slider.
  The compiler keeps **one live helper instance**: base spans use a slider ref
  (`((v) => arrange([8, v], [8, pure(0.9)]))(slider(0.55, 0, 1, 0.005))`), so
  the TONE knob stays live where no override applies; all-constant params emit
  `pure(value)`; presence uses `.mask(arrange([bars, pure(1|0)], ...))` or
  `pure(0)`. No re-instantiation per section, workspace params/sliders sync back
  from the generated helper call like oscillator params.
- **Drum machine** — `+ DRUMS` adds an editable step-sequencer kit to a RIG,
  hybrid or overlay-only track (`web/drum-model.js`, constants `DP1…` of
  `drumPhrase({ inst: ['x ~ X o …'] })`). In the FORM matrix the drum row has a
  default-pattern select and per-section `inherit / — rest / override` cells
  (`cells.drums`); its edit buttons open the **drum grid inside the phrase
  editor** (`#phrasePop.drum-mode`): rows are kit instruments (kick, snare,
  hat, clap, tom, perc), columns are steps, click toggles `x`, shift-click
  cycles accent `X` / ghost `o`; drag paints or erases; the `bars` input makes
  patterns 1–8 bars, and bar `clear / copy / paste / dup / undo` work like the
  piano roll. Apply rewrites the `drumPhrase` constant. Each kit row has its
  own TONE card (`drumKit.<inst>`) with `vol`, `cut` (min 50), `decay`, `pan`
  plus injected `sample` and `bank` selects (tidal-drum-machines names, e.g.
  `RolandTR909`). Each drum row also carries a compact flat volume knob with
  its number to the left — the drum machine's own mini-mixer; those `drumKit.*`
  rows are hidden from the main mixer, which shows **Main Drummer**
  (`maindrum.machine.vol`) as a regular instrument row with mute, solo, level
  and meter — its slider multiplies every drum lane's gain in code. The
  compiler emits **native stock sample lanes**
  (`s('bd').bank(...).struct(drumHits(DP1.kick)).velocity(...)`) with
  `arrange` spans for rest/override sections, so the drum machine stays fully
  stock-Strudel compatible. Hybrid/overlay tracks store the kit metadata in
  `RIG_OVERLAY.drums`; pure RIG tracks keep it in `RIG.drums`. The old
  `grooves` grid button (`drumEditor` dev flag) remains for legacy `grooves`
  objects; the phrase and groove editors share one overlay slot, so opening one
  closes the other (a dirty phrase asks before closing).
- **Automation** — the FORM panel has an Automation block (`+ LANE`):
  choose any oscillator or module parameter (`osc1.cut`, `mod1.dens`, …) and
  edit `[bar, multiplier]` points, `lin`/`step` interpolation, on/off and
  delete. Lanes are stored in `RIG.automation` and compile to a native
  `const RIG_AUTO` object over the form length (before the first point ×1,
  linear `saw.range(…).slow(n)` or held `pure`, after the last point held;
  loops with `arrange`). Parameters with a lane become
  `base.mul(RIG_AUTO['target'])`, so automation sits **above** oscillator/
  section values. Precedence: base / section override → AUTOMATION multiplier
  → LIVE override. `off` hides the curve from audio but keeps the lane/points.
- **LIVE override** — in the LIVE layout (`uiMode === 'live'`) moving a TONE
  knob for a RIG track does **not** edit the code/base slider: it writes the
  target into the panel's `window.__rigLive` map and the track's generated
  `rigLive(target, pat)` wrapper substitutes that value after section curves
  and automation (the highest priority; per-parameter, latched). The row gets
  a `LIVE` badge and warning colour; double-click the slider (or switch back
  to STATIC) releases the override and returns to the section/automation
  value. Outside RIG tracks, or in STATIC, knobs behave as before (edit base
  sliders). The generated wrapper is stock-safe: in strudel.cc
  `globalThis.__rigLive` is undefined and it passes the value through.
- **Polyphony / chords** — each oscillator card has a `mono` / `poly` mode
  and a `voices` cap (`mono` forces 1; poly cap 1–16; defaults: Acid 303 mono 1,
  Pad poly 8, other presets poly 4). Phrases can carry chords as layers.
  When an oscillator plays a layered phrase, the compiler keeps the original
  `P1` constant unchanged and emits voice-limited copies (`const P1__osc1 =
  rigPhrase([...])`, ignored by the phrase editor) when needed: mono keeps only
  the first layer, poly keeps up to `voices` layers; lanes reference the
  limited copy (`note(P1__osc1)`). The phrase editor opened from an oscillator
  or its matrix cell shows the voice badge (`MONO · Acid`, `POLY 2 · Acid`),
  disables `+ layer` at the cap, dims ghost layers beyond the cap, and adds
  layers as a new active layer above the old ghosts.
- **Multi-lane voices** — a poly oscillator card holds independent pattern
  slots (`lanes[]`, one pattern slot per lane; mono voices can use lane 1
  only, max 8 lanes). Each lane has its own default pattern (`+ lane` copies
  the main lane's pattern into a new key and opens the phrase editor; `×`
  removes it; the main lane cannot be removed). The sections × oscillator
  matrix shows one cell per lane (`L1`, `L2`, …) with the same default /
  rest / override / `+ new pattern…` behavior; the compiler emits one
  `$:` lane per oscillator lane, so independent rhythms on one sound are
  possible. Matrix cells use `osc` for lane 1 and `osc:lN` for extra lanes;
  removing an oscillator, pattern, or lane cleans up its cells.
- **Voice groups (shared TONE)** — an oscillator card's `tone` select links a
  voice of the same preset to another voice (`link: ownerId` in RIG). A
  linked voice keeps its own lanes, patterns, polyphony and matrix cells, but
  shares the owner's TONE/mixer card: the compiler emits one instrument entry
  for the owner, routes the linked voice's oscillator chain to the owner's
  sliders, labels its events `rig.<owner>`, and exposes only the owner's
  parameters to AUTOMATION/LIVE knobs. Changing the owner's knobs updates all
  linked voices; unlinking copies the owner's current params back to the
  voice; removing the owner promotes linked voices to their own TONE.
  `tone` options only list compatible (same preset, unlinked) voices.
- **Phase / playback** — adjacent sections with the same effective pattern for
  an oscillator are merged into one `arrange` span, so an 8-bar phrase can
  continue across two 4-bar sections; a rest or pattern change starts a new
  span and restarts the phrase at bar 1. The generated lanes use single-quoted
  strings only (stock Strudel transpiler wraps double quotes), `arrange` with
  `silence` spans, and `.label('rig.<osc>')` for activity lamps. TONE slider
  edits and `setcpm` (BPM field) edits are read back into the next compile.
  The FORM panel and phrase editor are enabled in production
  (`PROD_FEATURES`), not only local dev hosts.
- Legacy-track migration remains incremental: `tracks/trip-hop/tobin-*.js`
  originals stay playable; the native-`arrange` copies are `*-v2.js`.
  Details: `.memory-bank/plans/form-workflow.md`; tests: `npm run test:rig`.

### Hybrid native + voices (AI tracks) and RIG overlay

Native `FORM / SCENES / arrange` tracks can stay self-contained Strudel (any
custom synth/sample chain) while exposing editable parts/voices and an optional
panel-managed overlay. The reference is `tracks/trip-hop/tobin-ironwood-87-v3.js`.
No `const RIG` is required; `parseHybrid()` (`web/hybrid-model.js`) reads:

- **`const FORM = [{ name, bars, values, cells?, mods? }]`** — the single source
  of section names, lengths, native values and per-section cells. Cells map a
  voice/lane/module key to a native pattern name, `null` (rest), or
  `true/false` (module presence). `mods` holds sparse per-section module
  parameter overrides.
- **`const VOICES = { groups, voices }`** — one manifest for **all** native
  voices (`web/voice-manifest.js`). Each voice has `inst` (path in
  `instruments`, e.g. `low.sub`) and optional `name`, `group`, `label`, `gate`,
  `sound`, `pattern`, `engine`, `cycle`, `role`, `desc`. Defaults derive
  `group` from the `inst` prefix, `label = inst`, `gate = id`, `name` from the
  instrument label. A voice with `sound`/`pattern` is an editable Form part
  (`pattern` = default phrase, `sound` = `SOUNDS` template); voices without
  them (perc, foley, engine voices) are shown in Symphony/inspector and Form's
  code-only rows. Form cells override/rest patterns via `cells[voiceId]`.
- **`const SOUNDS = { templateName: { params, render } }`** — each sound
  template owns both its parameter manifest `params: { key: [def, min, max,
  step] }` and `render: (pat, p, cut) => Pattern`. On a `sound` swap the panel
  rewrites the voice's leaf in `instruments` to the new `params` (old keys
  like `morph` disappear, new keys like `drive`/`detune` appear; mix `vol`
  is preserved, timbre params reset to defaults), so TONE knobs always match
  the selected sound. Ironwood v3 also ships richer alternates
  (`acid303_native`, `supersaw_pad`, `fm_bell`).
- **Phrase constants** — `const P_X = phrase([...])` (bars of mini-notation
  strings) are opened by the phrase editor; rich chords/weights are supported
  by its layered view. A `PART_PATTERNS` lookup + `partPattern(section, id)`
  helper resolves each scene lane from cells/default; `SCENES` passes the
  section object into `scene(section, start)`.
- **`RIG overlay`** — the panel appends a managed region between
  `// ── RIG overlay (panel-managed)` and `// ── end RIG overlay`. It contains
  `RIG_OVERLAY` metadata, overlay phrase constants (`const RP1 =
  rigOverlayPhrase([...])`, scanned by the phrase editor), `rigOverlayInstruments`
  (TONE sliders for overlay oscillators), `rigLive`/`RIG_AUTO` and generated
  `arrange` lanes for overlay oscillators/modules. Cells for overlay
  oscillators/modules live in the same `FORM[].cells`; overlay automation is
  bar-based in `RIG_OVERLAY.automation`. The native code outside the region is
  never rewritten except `FORM`, `VOICES` and (only for section anchor
  cleanup/rename/removal) into an existing `AUTOMATION`. Removing all overlay
  content deletes the region.

**Form panel on hybrid tracks**:

- Matrix rows: editable `VOICES` (compact card: name, `native` badge, sound
  template badge, default-pattern select + edit, per-section cells with
  `default / — rest / pattern` + piano-roll edit) followed by overlay
  oscillator/module rows (full RIG editing included).
- The order column/row header is synced with the Timeline: clicking a column
  header selects the section in Timeline (double-click opens the section
  popup). Form does not duplicate section editing controls.
- **Code-only rows** — native keys from `FORM[].values` that are not editable
  Form parts (no `sound`/`pattern` in `VOICES`) and not overlay voices/modules
  are rendered automatically as gray locked rows (`🔒 code`, badge `code`, no
  cell selects) after the editable rows, so the full track layout is visible
  without any manual `editable:false`/`custom:true` flags from AI or the user.
- **Cell labels** — `inherit · P_X` means the section has no own value and
  follows the part/lane default; `override · P_X` (lime border in the matrix)
  means an explicit per-section pattern; `— rest` means explicit `null`.
- Pattern strip lists native phrase constants (dashed, open in phrase editor)
  plus overlay patterns (duplicate/rename/delete).
- Native voice sound swaps live on the native TONE cards as a `sound`
  select (injected for hybrid parts, including vol-only instruments).

**Drum machine in the overlay**: adding `+ DRUMS` writes `RIG_OVERLAY.drums`
(kit name/default pattern/instrument metadata), `const DP* = drumPhrase({...})`
constants, `drumPhrase` / `drumHits` / `drumVelocity` helpers, a `drumKit`
group in `rigOverlayInstruments` (TONE cards + slider values re-read from the
block on parse) and native sample lanes. Drum cells live in the same
`FORM[].cells` (or `RIG_OVERLAY.cells` in overlay-only mode), so section
add/split/remove, Timeline selection and the section popup include them; in
normal hybrid tracks the popup also has a drum pattern row. Removing the drum
machine (`×` on its matrix card) cleans cells/patterns/lanes and removes the
region content; on a legacy track with no other overlay the original file is
restored byte-for-byte.

### VOICES manifest, Symphony map and pattern-instruments

Ironwood v3 (`tracks/trip-hop/tobin-ironwood-87-v3.js`) declares
`const VOICES = { groups, voices }` with 5 groups (`drums` Kit, `breaks`,
`foley`, `low`, `keys` Harmony) and all 16 voices (9 percussion/foley + 7
tonal). `web/voice-manifest.js` parses it with defaults (`group` from `inst`
prefix, `label = inst`, `gate = id`, `name` from instrument labels) and
`validateVoicesManifest()` checks `inst`/`gate`/`sound`/`pattern` against the
track. `web/perc-model.js` maps sliders to a voice and collects actual
evaluated pattern events per bar/voice (`queryArc` once per section, cached by
source/version).

The **Symphony** panel under the Timeline (`web/perc-ui.js`, markup/CSS in
`index.html`) is a static **one-canvas** view plus an HTML inspector:

- **Symphony map** — all voices (percussion, foley and tonal) as rows × form
  bars; per-bar density from real events, group colors, section headers,
  selected voice ticks. Clicking a row selects the voice; clicking a bar
  changes the phase window to that section.
- **Group filter** — `group` select in the summary (`all / Kit / Breaks /
  Foley / Low / Harmony`) narrows the map, phase view and voice list; the
  summary shows `N/total voices`.
- **Phase view** — the busiest (or selected) section expanded to its bars, with
  every voice's event positions drawn as ticks (velocity opacity), so
  polyrhythms and fills are visible together. Change the section with the
  `phase` select in the panel summary, by clicking the map header/bar, or by
  clicking a Timeline section.
- **Inspector** — voice chips grouped by `VOICES.groups`; selected voice card
  with `M`/`S` (wired to the existing panel mute/solo state), `open code`,
  gate values per section, sound/pattern info for editable parts, and live
  sliders for `inst.*` (including macros `dens / fill / spread / room`). The
  canvas paints only on eval, selection/phase/group change or resize
  (ResizeObserver debounced to one rAF) — no animation loop, so idle CPU stays
  at zero once drawn.

`web/perc-patterns.js` contains three reusable **pattern-instruments**:
`glassHat`, `ghostWood`, `foleyBed`. Each exports `PARAMS` (defaults/ranges),
a pure `plan*(P, bar)` score shared by tests/visualizers, and a factory
returned by `makePercPatterns({ core, mini })`. Helpers accept slider refs or
numbers and preserve the host pattern's controls (`vol`, `gate`, `dens`,
`fill`, `spread`, `room`; `foleyBed` also `cut`, `roomSize`). They are
registered in the panel eval scope, `tools/panel-helpers.mjs` (Node gates) and
`ADD COMPLEX INSTRUMENT`; in Ironwood v3 they replace the native `ghost`,
`hat` and `bed` lane bodies inside `scene()` while the track keeps its own
score/patterns and values. Default parameters reproduce the original voice
events (parity on percussion counts/gains over 24 bars).

**Overlay-only mode on legacy tracks**: tracks without `FORM` but with
`TIMELINE` (literal sections) or a plain top-level `arrange(...)` (sections
from `parseArrangeTrack`) get the Form panel in **overlay-only** mode. Sections
are derived read-only from the existing track; native code is untouched. The
TONE `+` picker adds overlay oscillators/modules; per-section cells and module
overrides are stored as `RIG_OVERLAY.cells` / `RIG_OVERLAY.mods` keyed by
section name and compile into the appended region, aligned to the derived
section lengths/bars. Locked code-only rows show the native lanes/keys; no
section editing popup and no `FORM` object are added. Removing all overlay
content deletes the region and restores the original file exactly.

**Section popup** (`#hybridSectionPop`, opened by clicking a Timeline section):
name, bars, order ↑/↓, split, `+ after`, remove; pattern cells for every
native part + overlay oscillator lane + module ON/—; native `values` editor
(add/edit/remove keys). All edits go through the same `FORM` write + eval;
Timeline, Form matrix columns and popup re-render in sync. Renaming/removing a
section updates anchored native `AUTOMATION` points; removing a section also
shifts overlay bar automation and later absolute native points. Removing the
last section is disabled.

**Presets** (`+` in the TONE Voices strip, grouped picker with badges):

- **Native · stock Strudel** — existing 6 + `Supersaw` and Plaits-inspired
  native macro voices (`plaits_va`, `plaits_fm`, `plaits_additive`,
  `plaits_noise`, `plaits_wave`, `plaits_swarm`, `plaits_chord`,
  `plaits_vcf`, `plaits_phase`, `plaits_six_a/b/c`,
  `plaits_string_machine`, `plaits_chip`).
- **Kabel worklets · stock `.worklet()`** — `Acid 303` and `BIA lite`; the
  compiler emits the embedded worklet source constant once when used. Select
  params (`wave`, `mode`) render as `<select>` in TONE, numeric params as
  sliders.
- **STRUDEX WASM · panel only** — `Plaits` (24-engine select, mono shared
  voice), `Braids` (model/params), `Buchla 259`, `Morph Table`; code carries a
  panel-only marker and won't sound in stock strudel.cc (controls/methods are
  registered only by the panel runtime). Preset params with `options` become
  selects in TONE/Form.
- The Voices strip sits at the top of TONE (also Tone 2/3 in LIVE), lists
  native parts + overlay oscillators/modules as chips with type badges; click
  selects the row and scrolls/expands its TONE card; `+` opens the grouped
  picker. Adding an oscillator creates its pattern/cells and TONE card.

### Timeline and automation

> **Arrangement status (2026-12-11):** native `arrange` is the preferred
> structure for new tracks. `TIMELINE` is **soft-deprecated**: existing tracks
> keep playing and the panel keeps the section editor/HOLD/Tensions, but it
> gets no new features and should not be used for new tracks. Migration is
> incremental (`plans/arrange-migration.md`).

Panels are auto-collapsed when they have nothing to show: no timeline →
Timeline **and Tensions** collapse; no `AUTOMATION` → Automation collapses.
When a track first provides the data the panel opens it; after that a manual
toggle is left alone until the next track.

`const TIMELINE` is a normal JS array of objects:

```js
{ bars: 16, name: 'DUB A', values: { kick: 1, pad: 1, mode: 0 } }
```

- `bars` is the section duration; `at` is derived by the track and the panel.
  Sections are contiguous. The old `{ at, len }` form is **deprecated** and
  kept only as a read fallback.
- `values` are multipliers or switch values. Repeat every key in every section;
  the curve carries the last value forward.
- Click the ruler (or empty timeline) to seek; clicking a section block
  selects it and opens its details popup (in HOLD it also seeks there). The
  playhead follows the song. A seek is immediate (no bar quantization: the
  main-thread scheduler has already queued the next bar, so delaying the jump
  would overlap or shift it). Long looping-sample lanes carry `cut` so the old
  tail stops on retrigger.
- Clicking a section block opens its **details popup** right under that block
  (`web/section.js`). The summary answers "which phrase line plays here": it
  lists only lanes with a resolved phrase, as `Group  Instrument PHRASE`
  (e.g. `Synths Riff lead ACID_C`); drum lanes and other phrase-less lanes are
  omitted, as are multipliers — those live only in the editable target list
  below. Phrase resolution reads `const X = note(PHRASE)`,
  `pickVar.pick([PHRASE_A, …])` (with `pickVar` from `tlOr('key', …)` /
  `tlCurve('key')`) and derived lines such as
  `const SUB = BASS.ctranspose(-12)`.
  Lanes driven by a section selector (`riffStage`, `soloPart`) get a phrase
  `<select>` right in the summary; changing it writes that section value,
  re-evaluates, and re-renders the popup. One selector can drive several lanes
  (`riffStage` moves both Acid bass and Riff lead), so those selects stay
  coupled by design; a track that splits them (`bassStage` / `acidStage`)
  gets independent selects. The numeric row for a selector is hidden from the target
  list while its select is visible. Static phrases (`MEL_A`, `STAB_A`) remain
  read-only because no section value selects them.
  The popup also edits `name`, `length`, `order`, per-target `values`
  (change / delete / add) and can remove the section; zero-valued instrument
  targets are hidden until re-added. Section length is the only positional
  field; `at` is derived because sections stay contiguous. Closing: `×`, Escape,
  a click outside the timeline, or collapsing TIMELINE.
- The AUTOMATION body keeps its current 160px max height. Lanes stay 22px
  tall; when there are more of them, the body scrolls instead of squeezing
  the rows.
- Section edits write the `const TIMELINE` literal immediately; press
  Ctrl/Cmd+Enter to hear them. There is no separate APPLY button.
- In LOOP the timeline and automation are collapsed and disabled (the engine
  plays the loop values). SONG follows the sections. HOLD freezes the playhead
  and uses the section under `holdBar`.
- Under the timeline and above AUTOMATION the panel shows a collapsible
  **Tensions** strip: the tension arc
  two curves, Activation (A) and Instability (I), per bar with section bands
  and BUILD / DROP / RELAX markers. It is computed from the track file by the
  local server (`/api/arc` → `tools/arc.mjs`; see `docs/tension-arc.en.md`) and
  refreshes when a track is loaded. A track without `TIMELINE` is analyzed over a
  fixed 64-bar window. On a plain static host the endpoint is absent, the fetch
  fails and the strip stays hidden; in LOOP it is hidden too.
- **BAKE** in the Tensions header writes the current A/I curves into the track
  as a portable `// @conduct` block plus stable `arc`/`arcMul` helpers. It is
  explicit (button or `npm run arc -- --bake`), idempotent, and only for tracks
  with a `TIMELINE`. Re-running with unchanged music says “already up to date”.
  Removing only the generated data block leaves neutral multipliers, so filters
  still use their defaults. The default conflict rule with AUTOMATION is stack
  (`base × autoAt × arcMul`), not merge.
- `const AUTOMATION` is a list of `{ path, points, off?, step? }`; the panel
  shows one lane per path and a live value while SONG/HOLD is running. Points
  may be absolute or section-relative:
  ```js
  points: [[24, 1.4], ['VERSE', 4, 2]]
  ```
  A relative point resolves to `sectionStart(section) + offset`; the panel still
  shows the absolute bar (`bar 20 · VERSE +4`).
- Point editor: click empty space on a lane to add a point (bar is derived from
  the click, value defaults to the previous point), click an existing dot to
  edit it. The popup saves back into the `const AUTOMATION` literal, Delete
  removes that point (an empty lane is dropped), and both re-evaluate the track
  immediately (same as Ctrl/Cmd+Enter). New/edited points are stored as section
  anchors so they follow a section-length change; points outside the form stay
  absolute.
- Each lane header has **on/off** and **lin/step**. `off: true` makes the
  automation neutral (`1`) so the knob/base stays in control; the lane still
  draws but no longer shapes the sound. `step: true` holds a point's value until
  the next point (staircase) instead of ramping. Both flags live in the lane
  object, are written by the panel, and re-evaluate the track.
- Toggling off/step never moves points, so timeline section bands and the
  automation lane stay aligned; new points still snap to section + offset via
  the existing anchors.

The panel renders and edits lane metadata; the sound is produced by the track
code (`autoCurve`/`autoAt`). The track helper must treat `off` as `1` and
`step` as hold-until-next-point for the toggles to affect audio.

### Plain `arrange(...)` tracks

A track with no `const TIMELINE` but a plain `arrange([bars, pattern], ...)` is
imported **read-only** by `web/arrange-parse.js`: the timeline comes from the
`arrange` durations, section names from the expression variables (`sec2`,
`peak`), instrument names from the lane variables (`bd`, `hats8`). The
**Imported arrangement** block lists them. ADD/APPLY and the section editor are
disabled — the file is never rewritten. See `docs/ARRANGE-PARSER.md`.

### Phrase editor (piano roll)

The small piano button in the code toolbar opens a piano-roll popup to its
left. It lives in `web/phrase.js`; `initPhraseEditor({ getMirror, status })`
wires it. It edits the plain note phrases a track already declares:

```js
const ACID_C = phrase([ 'c3 c3 c3 db3 …', … ])
const SOLO_A = solos([ 'c4 ~ ~ c4 …', … ])
```

- **Mode switch** — the `notes / drums` buttons in the header choose which kind
  the select lists: note phrases (piano roll) or drum-machine constants
  (`drumPhrase`, drum grid). The mode is remembered
  (`localStorage strudex:phraseMode`) and each mode remembers its own last
  phrase, so reopening does not silently land on a drum phrase when you wanted
  notes. A mode with no phrases in the track is disabled.
- **Phrase select** — one `<select>` with an `<optgroup>` per instrument
  (Riff lead / Pulse echo / Bass / Stabs / Pad / Solo). One grouped select was
  chosen over "instrument first, then phrase": a single action, no half-filled
  state, and the instrument stays visible in the list. The choice is remembered
  in `localStorage` (`strudex:phraseSel`). A `filter` box narrows the list; each
  option shows its bar count and its tooltip shows bar/step lengths and the
  unsupported reason.
- **Bar pages** — the grid shows up to four bars side by side, with a `bar N`
  ruler above the step numbers and a heavier separator at each bar start.
  Longer phrases page four bars at a time with `‹ / ›` and a `1–4 / 16` label;
  a click only updates that cell, it never rebuilds the table. Cells shrink to
  fit the editor width; at the 14px floor the page scrolls horizontally.
- **steps** — `auto` keeps each bar's own length (the default; 14/15/17
  steps stay intact). Choosing 4/8/12/16 is an explicit re-grid applied to the
  working copy; only Apply writes it to the code. Downsampling keeps the first
  hit of each span; upsampling puts the original notes on the even steps and
  leaves the rest empty.
- **Editing** — a click places or clears one note; `len` sets the length
  (1–8 steps) when placing, and the following steps render as a continuous
  hold block. Clicking any part of the hold clears the whole note. Drag paints
  single steps (start on an empty cell to draw, on a filled one to erase).
  Click a bar header to select it; **clear / copy / paste / dup** act on that
  bar. **undo / redo** (or Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z) cover the working copy
  and reset on phrase/grid change and Apply. Changed bars get a dot and the
  `N changed` counter in the bar tools. The **preview** checkbox plays a short
  reference tone when a note is placed or painted (localStorage preference).
  The working copy is saved as a draft in `localStorage` per track + phrase and
  restored when you reopen the editor (status `draft restored`); closing with
  changes asks for confirmation and keeps the draft. Apply removes the draft
  and writes the code. Whole-step durations only; sub-step notes and micro-grid
  offsets are still deferred.
- **Layers / chords** — footer `layers` controls: `L1` is the active layer
  of the active bar (lime); extra layers are numbered ghosts (layer 2 blue,
  3 orange, 4+ purple). `+ layer` adds a new empty layer **as the active
  edit layer** (old notes become ghosts) so chords are painted directly on top
  of the visible lower layers; `− layer` removes the active layer and returns
  to the previous one. `L2…` switches the active bar's edit layer (the old
  active becomes a ghost). Layers are serialized as `[layer0, layer1, …]`.
  **Chord mode** (the `chord` checkbox in the header, or Shift/Cmd-click in
  normal mode) toggles notes directly in a chord without switching layers:
  clicking a pitch at a step adds it to a free layer (or a new layer up to the
  voice cap); clicking an existing note/ghost removes it and prunes an emptied
  layer. Mono voices disable the checkbox and refuse chord clicks; the voice
  cap refuses extra notes with a status. In chord mode drag-painting is off
  (clicks toggle notes); normal mode keeps drag painting. Opened from a RIG
  oscillator/cell, a badge shows the voice context (`MONO · Acid`,
  `POLY 4 · Pad`); mono/poly caps disable adding beyond the cap and dim extra
  ghost layers that the voice will not play. Grid rows use a compact 16px
  height independent of column width, so ~20 pitch rows are visible at once;
  `Escape` closes the popup (with the normal dirty confirm).
- **Grid** — always three octaves (36 semitones), so the popup height does not
  jump when the phrase changes. Width is the priority: cells are sized to fit
  the editor width (never below 14px) and the leftover width goes to the key
  column (never below 30px), so no empty gap stays on the right; height may
  scroll. White and black keys are shaded, C rows get a
  heavier bottom line, every 4th column and every bar start a heavier left line.
  **oct − / +**, in the bottom bar under the keyboard, moves the visible window;
  it auto-centres on the phrase when a new phrase is picked, and the range label
  turns yellow if some notes sit outside the window.
  A step holds one note or its hold; clicking a start places that row's pitch
  (replacing whatever was there), clicking the start or a hold clears the note.
- **Apply** rewrites only the bars whose text changed (each as its own string
  literal) and then evaluates the code, exactly like Ctrl/Cmd+Enter, so a
  playing track picks the new riff up immediately. Holds are serialized back as
  `note@n` / `~@n`. The editor works on plain whitespace-separated bars; one
  optional outer `[ … ]` per bar is accepted and preserved. Inner brackets or
  other mini-notation accents (`* / , <…>`) and non-note tokens make the phrase
  `(unsupported)` and read-only; the select tooltip and the popup name the first
  offending bar/token.

### Groove editor (drum grid)

The drum button next to the piano button opens a grid for the track's
`const grooves = { … }`. It lives in `web/drums.js`;
`initDrumEditor({ getMirror, status })` wires it. Every drum is a row, every
bar of its `m('…')` list is a group of 16 step columns, and bars of different
lengths stay aligned to the same ruler (missing bars are disabled).

- **Tokens** — `x`, `~`, velocities like `.65`, and repeats like `x*16` are
  expanded to the 16-step grid. A click toggles that step between `x` and `~`;
  other tokens survive until edited.
- **Size** — the popup spans the editor width but takes only the height its
  drums need: cells fit by width (never below 14px), leftover width goes to the
  drum-name column (never below 56px), and the rest scrolls if the track has
  many drums or bars.
- **Apply** rewrites only the edited `m('…')` literals and evaluates the code,
  like the phrase editor. Close only via the drum button or the popup's Close
  button; a click outside or Escape leaves it open.

### Harmony roles and bus

Composer helpers expose a **harmony role** select in TONE (`Auto`, `Lead`,
`Follow`, `Free`). A group badge (`LEAD`/`AUTO`/`FOLLOW`/`FREE`) and a live
status line in the harmony card show the role, bus and effective key/chord.
Track harmony (`const HARMONY = {...}` at the bottom of a track) is the default
leader when present; TONE shows a compact `TRACK · key · bar · chord` line
(plus `stale` when notes changed since the scan). Aether Pads is `Auto` and
follows an existing leader, otherwise leads; set `Lead` to override the track.
Jazz Pad `Auto` follows `Harmony` when a leader is present, otherwise leads
`Jazz`; Jazz Bass/Solo/Drummer keep `link: Follow Pad` (with a direct
`Harmony` fallback when no Jazz Pad exists); Techno Riff/Gabber/Dubstep/
Windchimes/Rings/Marbles/Benjolin/Morph Table are `Auto` and fall back to
their own composer when no leader exists. `harmonyBus` is an optional helper
option (default `Harmony`); Jazz Pad's `bus` names its output bus (default
`Jazz`). Scan tracks with `npm run harmony -- --write <file>`. Full guide:
[`docs/HARMONY.en.md`](HARMONY.en.md).

### Scenes, mutes, pads

Declare them in the `UI` manifest (see above):

- `UI.scenes` — Intro/Theme presets. Export/Import moves
  `{ track, values, scenes }` as JSON. Without scenes, the buttons are disabled.
- `UI.mutes` — top-level 0/1 mute sliders (the legacy `// @mutes` row).
- Instrument `mute: 'muteSkor'` links a channel to a mute group; G buttons are
  colored by group. If every mute is linked, the top `@mutes` row is hidden.
- `UI.pads` — momentary pads, keys 1–9.
- `UI.defaultMutes: true` — start with all volumes/gates at 0.

The old `// @scenes`, `// @mutes`, `// @pads`, `// @defaultMutes` comments are
deprecated; they are still read for old tracks only.

### Player (dev only)

The header **PLAYER** toggle turns the intro screen into a playlist; **PREV** and
**NEXT** next to it step through the same list by hand (they work with the
player off too — it is just "load that track", and they wrap at both ends). The
set is `introTrackOrder()` in `web/intro.js` — `TRACK_GROUPS` flattened column
by column (all of Chill out, then all of Dancehall), i.e. exactly the array the
intro renders, in the order it declares. Nothing else can get in: no
`/api/tracks`, no "More" extras, no fallback to the header track menu. While it
is on, `timelineLoop` is off: a track that reaches its `TIMELINE` end is a cue,
not a reason to stop, and `playerAdvance()` loads and starts the next file
through the usual `__strudelPickTrack`. Switching the player on from a file
outside the list jumps to its first track. Turning the player off restores the
loop state it replaced.

Edits in player mode are performance-only, and the panel says so once per track:
the first slider move (or any code change) while the set runs opens
`#playerWarn` — *EXIT PLAYER* keeps the edit and gives the loop back, *KEEP
LISTENING* lets the set move on and drop it. Escape / a click outside means the
non-destructive answer. After that notice the player never stops for unsaved
edits (the old behaviour — pausing and looping the track back — read as "it
started playing a second time"). Turning the player on over an already-dirty
track asks the same question with *CANCEL / START ANYWAY*.

Agent API: `window.strudex.player.{on,off,isOn,order,next,prev}()`.

### Mixer details

- `vol` is the left column; `cut` and the rest are the tone column.
- `Global` holds `verb`, `duck`, the panel master gain and the instrument
  volumes.
- Every mixer channel has M/S (panel-only mute/solo, code untouched) and G
  (group mute from `mute:`). M/S stay panel state: the document keeps the base
  `vol`, and the effective value is pushed before the next eval starts, so
  PLAY / Ctrl+Enter does not begin with one unmuted burst.
- TONE complex-instrument groups and their sub-instrument cards also carry M/S
  buttons. A group button is the mixer channel's mute/solo; a sub-instrument
  button overrides that sub-instrument's own gain sliders (`*_vol` and family
  gain knobs such as Ewe `bell` or Thai `drums`) without editing the track.
  Sub-instrument solo isolates the layer inside the complex and is combined with
  normal mixer solos; control-only cards (e.g. Brain) follow the parent
  instrument.
- **SFX sharing:** choosing an effect that already exists on another target
  opens a small popup instead of creating a module immediately. *Connect to
  existing* links this instrument to the same DSP instance (its orbit feeds the
  shared node input; only the owner has controls), while *Create a second copy*
  makes another independent instance. A master instance is reported as already
  processing every instrument. Shared links appear in the SFX panel with a
  `shared with …` note and can be disconnected with `×`; removing the owner
  unlinks every shared target.
- Switches and scenes live in a collapsible **Switches** panel above the mixer
  (collapsed by default, the open state is remembered). They used to sit in the
  middle of the mixer and eat several rows.
- The activity square next to the instrument name lights while that instrument
  has haps in the current bar. The engine only reports the hap
  (sample/`n`/`gain`/`orbit`), not the `$:` block it came from, so the panel
  matches lanes heuristically: sample, then orbit, then gain closeness. Shared
  samples or scaled gains can make the guess ambiguous — the classic case is
  several melodic lanes on `sawtooth`: the section multiplier scales `gain`, and
  the lamp can land on the wrong instrument. For an exact lamp add
  `.label('group.inst')` to every lane that shares a sample; the label travels
  with the hap and wins over the heuristics. Do not label a combined stack
  (snare + clap) — the label would light both instruments at once.

### Slider widgets

The editor sliders are CodeMirror widgets. Moving a panel knob writes the same
number into the document and posts the same `cm-slider` message as the widget,
so the sound changes immediately and the code stays in sync. Moving the widget
also moves the panel knob.

There is a known strudel.cc widget desync on scroll; tracks that need it carry
the `__sliderSync` patch (see `slider-bug.en.md`). The panel has its own
knobs and is not affected.

## Visualizers

Visualizers live in the code, not on a full-screen canvas:

```js
._pianoroll()
._punchcard()
._pitchwheel()
._scope()
._spectrum()
```

The panel registers these methods on its own `Pattern.prototype`, because
esm.sh loads separate `@strudel/core` instances. In Node there is no
`@strudel/draw`; `tools/viz-stub.mjs` supplies no-op versions for the checkers.

`gain` is also the mixer volume, so the panel draws copies of haps with
`gain: 1` (`vizHaps()`); otherwise a track at zero volume would draw an empty
roll. On strudel.cc the same roll is empty until the track volume is raised —
that is engine behavior, not a broken track.

Performance: inline visualizers only run while the transport is playing. When
stopped their `requestAnimationFrame` loops are cancelled, so the idle panel is
not eaten by pattern re-queries. While playing, each loop measures its own frame
cost and backs off (heavy tracks repaint less often, cheap ones stay ~10 fps),
and the **visualizations** checkbox stops the loops entirely (and disables the
editor drawer) instead of just hiding the canvases.

## Themes and master chain

- Themes use `@strudel/codemirror` themes; the panel itself stays lime.
- The master chain is low shelf 120 Hz → peak 900 Hz → high shelf 5 kHz →
  volume → analyzer. The EQ controls are currently hidden (commented out in
  `index.html`; `bindEq()` is present); the filters sit at 0 dB and do not
  affect the sound.

## Known panel gotchas

- `StrudelMirror` writes inline `background-color` and `font-size` on its root;
  the panel overrides them after construction.
- `getDrawContext()` without an argument creates a full-screen canvas; the panel
  creates `#scope` explicitly and styles only that canvas.
- The engine needs `defaultOutput` (`wa.webaudioOutput`), not only
  `onSchedule`.
- The sample bank must include `dirt-samples`, `uzu-drumkit`,
  `tidal-drum-machines` and `aliasBank`. Without `uzu-drumkit` there is no
  `sh` / `oh` / `rim`, and those layers fail with `sound not found`.
- Synthesizers need `registerSynthSounds()` in `prebake`.
- **Playback pauses on panel edits / Ctrl+Enter**: every full `evaluate()` runs
  `afterEval` → `buildKnobs` → `renderTimeline` → `scheduleMixPreview()`, which
  computed the timeline RMS histogram with one synchronous `pat.queryArc` per
  quarter-bar bin (~568 calls / ~5 s on a 142-bar track) and starved the
  scheduler's 100 ms latency (`skip query: too late`). Now time-sliced in 30 ms
  ticks with token cancellation. Full root-cause + measurement procedure:
  `docs/panel-eval-pause.en.md`.

## Keyboard

- `Ctrl+Enter` / `Ctrl+.` — eval / stop (from `@strudel/codemirror`).
- On macOS `Cmd+Enter` / `Cmd+.` also work via a capture listener on `#root`;
  Ctrl stays with the editor, so there is no double eval.

## Agent API and NEW TRACK

- `window.strudex` exposes a stable browser API: `ready`, `closeIntro`,
  `listTracks`, `loadTrack`, `newTrack`, `getCode`, `setCode` (set + play),
  `play`, `stop`, `getTrack`, `getStatus`. The intro's **AI** tab shows a
  copyable prompt; `/llms.txt` is the machine-readable entry point.
- `NEW TRACK` loads `/tracks/_selected/new-track.js`: the RIG starter (one
  `Acid 303` oscillator, one 1-bar acid pattern, sections `A` and `B` of 8
  bars), opened with the FORM panel. Edit it in the panel or in code; legacy
  `TIMELINE` starters remain available in older versions.

## Mobile (`max-width: 900px`)

- The header keeps only the track title; the picker, theme, JSON/Track exchange,
  preload and help move under a hamburger menu.
- Timeline and automation cells get horizontal scroll (min 900px) instead of
  shrinking.
- Mixer, tone and code editor stack vertically; `main` is the page scroller.
  The sound visualizer (`#scope`) becomes a full-width block at the very bottom.
  The Master EQ stays hidden.
- The copy button at the editor bar's right end copies the track code.

