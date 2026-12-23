---
title: STRUDEX · Internal help
---

::: note
For source users, AI and friends who run the repository locally. The official
browser-only help is [`/web/help.html`](/web/help.html).
:::

## Run

```bash
npm install
npm run web                 # http://127.0.0.1:8080/
```

Put a track in `tracks/<genre>/<name>.js`, pick it in the top-left dropdown,
press PLAY, then Ctrl/Cmd+Enter. The server is a plain static server and
exposes `/api/tracks`, so any `.js` under `tracks/` appears in the dropdown.

Local reference scripts, if present, live in the git-ignored `refs/strudel/`
directory and appear below a “REFS” delimiter in the dropdown.

## Write a WASM plugin (effect or voice)

**Agent playbook: [`docs/WASM-PLUGINS.en.md`](/docs/WASM-PLUGINS.en.md).**
Read it before adding a `.wasm` DSP module: native C ABI (`init`, `set_param`,
`in_ptr/out_ptr/mod_ptr`, `process`, optional `trigger`/`note_on`/`note_off`),
manifest in `instruments/wasm/strudex-wasm/js/manifest.mjs`, build via
`./build.sh <name>` and `node js/build-js.mjs`, SFX menu via `EFFECTS` in
`web/wasm-sfx.js`, voices via `VOICES` in `web/strudex-voices.js` plus a track
template (`instruments/wasm/braids/braids-wasm-100.js`,
`instruments/wasm/buchla/buchla-259-wasm-100.js`), tempo sync metadata, tests and the
commit/push/deploy gate. Reference implementations: `instruments/wasm/strudex-wasm/`
and `instruments/wasm/glitch-master/`.

## Oscillator notes

- [Acid 303](/docs/oscillators/ACID.md) — signal path, controls, trims and
  clean-sound recipes (drive/muffler/clipper, low-cutoff cutJitter blips,
  resonance/accent, level checks).

## Track contract

A track gets the full UI from its source:

1. `const instruments = { ... }` — the mixer/tone tree.
2. Top-level `slider(...)` calls — global knobs and switches.
3. `const UI = { ... }` — transport, hold bar and switch labels (recommended;
   legacy `@switches` / `@scenes` / `@mutes` markers still work as a fallback).
4. Optional `const TIMELINE = [...]` — the arrangement view.
5. Optional `const AUTOMATION = [...]` — native parameter curves.
6. For UI-first form tracks (the `NEW TRACK` starter): `const RIG = {...}` plus
   `const P1 = phrase([...])` pattern constants, compiled by the FORM panel to
   native Strudel (`web/rig-model.js`; see `docs/PANEL.md` → “Form panel”).

### Instruments

Groups are keys at two spaces, instruments at four, parameters at six. Every
parameter must be on its own line; each instrument needs `name` and `vol`.

```js
const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(180, 50, 4000, 10),
      decay: slider(0.3, 0.05, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Bass',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(80, 40, 220, 1),
    },
  },
}
const { drums, low } = instruments
```

Wire every parameter into sound; otherwise the knob is dead:

```js
$: s('bd')
  .gain(drums.kick.vol)
  .lpf(drums.kick.cut)
  .decay(drums.kick.decay)
```

`vol` becomes the mixer volume and the Mute/Solo target; other parameters go to
the Tone column. Instruments that slice a sample (`begin`/`end`, `striate`,
`slice`, `chop`) get a waveform/slice panel. Shared-sample lanes should carry
`.label('group.inst')` so the lamps and panels match the right instrument.

### Sliders and switches

```js
const verb = slider(0.4, 0, 1, 0.01)   // global knob
```

The first argument must be a numeric literal. A top-level slider with `min: 0`
and `step: 1` is a switch. Declare labels in `UI`:

```js
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['boom', 'break', 'half', 'roll'],
    harmony: ['quartal', 'ninth'],
  },
}
const mode = slider(0, 0, 3, 1)
const harmony = slider(0, 0, 1, 1)
```

Values are indices; use `mode.pick([...])` or gate with `fmap`.

### Timeline and automation

Sections are contiguous and measured in `bars`; `at` is derived. `values` are
multipliers or switch values. Edits in the section inspector are written to the
literal immediately — there is no APPLY button; Ctrl/Cmd+Enter re-evaluates.
A plain `arrange(...)` track is imported read-only: add `const TIMELINE` to make
the timeline editable.

```js
const TIMELINE = [
  { bars: 8,  name: 'INTRO', values: { kick: 1, bass: 0, pad: 1 } },
  { bars: 16, name: 'DROP',  values: { kick: 1, bass: 1, pad: 1 } },
  { bars: 8,  name: 'OUTRO', values: { kick: 0, bass: 0, pad: 1 } },
]
```

See `docs/PANEL.md` for the full TIMELINE/AUTOMATION model, section inspector,
Tensions strip and BAKE.

### Transport in code

```js
const TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)
const play = slider(1, 0, 2, 1)        // 0 LOOP · 1 SONG · 2 HOLD
const holdBar = slider(0, 0, TOTAL - 1, 1)
```

`tlCurve(key)` builds the section curve; `tlOr(key, loopLevel)` mixes LOOP,
SONG and HOLD. See `docs/PANEL.md`.

### Samples

```js
if (typeof samples === 'function') {
  samples({ bd: ['bd/11_bd_mot4i.wav'] }, 'https://cdn.jsdelivr.net/gh/tidalcycles/uzu-drumkit@main/')
  samples({ quote: ['samples/de-quote/kafka.wav'] }, './')
}
```

Prefer jsDelivr or local files over `raw.githubusercontent.com` (503s look like
“samples do not load”).

<!-- include: _shared/transport.md -->

<!-- include: _shared/timeline.md -->

## Mini-notation and safety rules

Any mini-notation string must go through `m(...)` — `note(m('e2 e2 f2 g2'))`,
`n(m('3 4 5'))`, `s(m('bd*4'))`. In stock strudel.cc only double-quoted strings
are auto-wrapped; single quotes stay plain strings and fail. Use single quotes
inside `m`: `m('...')`, never `m("...")`.

Every cutoff slider's lower bound is 50 (bass may go to 40). A disabled layer
must not play: gate at the pattern level and `.filter(audible)`.

Full rules: `docs/rules.en.md`, `docs/pitfalls.en.md`, `docs/PANEL.md`,
`docs/TIMELINE-MIGRATION.md`, `docs/ARRANGE-PARSER.md`.

### Hybrid native tracks (`FORM + PARTS + SOUNDS` + RIG overlay)

`web/hybrid-model.js` parses/writes native tracks with `const FORM` plus
optional `const PARTS`, `const SOUNDS`, standard `const P_X = phrase([...])`
constants and a panel-managed `RIG_OVERLAY` region. `PARTS` maps editable voice
ids to `{ name, inst, sound, pattern }`; `FORM[].cells` selects a phrase (or
`null` rest) per section and `FORM[].mods` holds module overrides; `SOUNDS`
templates receive `(pattern, instrumentParams, cutSignal)` so swapping `sound`
keeps notes/cells/FX/mix. Overlay oscillators/modules use the RIG model and
compile into the appended region with `rigLive` / `RIG_AUTO`; reserve those
names and `rigOverlayInstruments`. Reference:
`tracks/trip-hop/tobin-ironwood-87-v3.js`. Optional `const SOUND_PARAMS =
{sound: { param: [def, min, max, step] }}` drives the TONE knob rewrite on
sound swap (vol preserved; other params reset to template defaults). Code-only
rows are derived automatically from `FORM.values` keys not in `PARTS`/overlay.
Tracks without `FORM` but with `TIMELINE` or top-level `arrange` get
overlay-only mode: derived read-only sections, overlay cells/mods stored in
`RIG_OVERLAY` metadata, native code untouched. Drum machine: `+ DRUMS` adds
`RIG_OVERLAY.drums` (or `RIG.drums` on pure RIG), `drumPhrase({ inst: [...] })`
patterns `DP1…`, `drumKit` TONE instruments with sample/bank selects and native
stock sample lanes (`.struct(drumHits(DP1.kick)).velocity(drumVelocity(...))`);
the phrase editor renders its step grid (`#phrasePop.drum-mode`), click =
`x`, shift-click = accent `X` / ghost `o`, bars 1–8, cells `inherit / rest /
override` in FORM. Tests: `npm run test:hybrid` (20/20), `npm run test:drums`
(7/7), `npm run test:rig` (23/23). PERC/Symphony: optional `const PERC =
{ groups, voices }` manifest (`web/perc-model.js`) feeds the static one-canvas
Symphony map + phase view and voice inspector (`web/perc-ui.js` under
Timeline; real pattern events per section, M/S via existing mute system, gate
chips, live sliders, open-code jump; no rAF loop). Pattern-instruments
`glassHat` / `ghostWood` / `foleyBed` live in `web/perc-patterns.js` with pure
`plan*` scores, `PARAMS`, panel/ADD COMPLEX INSTRUMENT/`panel-helpers`
registration; Ironwood v3 uses them for ghost/hat/bed and declares
`PERC` (gates/engine/cycle). Tests: `npm run test:perc` (4/4).
RIG presets now include native Plaits-inspired voices, Kabel `.worklet()`
voices (`acid303`, `bia`) and panel-only WASM presets (`plaits`, `braids`,
`buchla259`, `morph`; select params use `options`).

## Checks

```bash
npm run verify  -- tracks/<style>/<file>.js
npm run arc     -- tracks/<style>/<file>.js
npm run cpu     -- tracks/<style>/<file>.js
npm run gains   -- tracks/<style>/<file>.js
npm run levels  -- tracks/<style>/<file>.js <bar>
npm run tension -- tracks/<style>/<file>.js
npm run doubles -- tracks/<style>/<file>.js
```

`verify` and `arc` must exit 0 before delivery. The others are diagnostics, not
style judges.

## AI in the same tab

See `docs/agent-browser.en.md` for the relay/extension setup, the
`window.strudex` API and security caveats.
