---
title: STRUDEX · External Instruments
---

::: lead
**External Instruments** let you add a new complex instrument to the studio
without editing the repository. Open the studio menu (☰) → **Instruments**, then
paste module code, enter a `.js` URL, or load a local `.js` file and press
**Apply**. The instrument is stored in this browser (`localStorage`), survives
reloads, and appears in **ADD COMPLEX INSTRUMENT** like a built-in helper.
:::

## Importing an instrument

1. Open the **Instruments** tab in the studio menu (☰).
2. Do one of these:
   - paste a complete module into **Module code**;
   - enter a direct `.js` URL in **URL** (GitHub `blob` links are converted to raw automatically);
   - press **Load file** and pick a local `.js` file.
3. Press **Apply**.
4. Press **ADD COMPLEX INSTRUMENT** in the track bar and choose the new instrument;
   the panel inserts a ready `$: helper({ ... })` block with sliders.
5. Click a row in the Instruments list to edit and re-Apply it, or `×` to remove it.

Removing an instrument unregisters its call. A track that still references it
fails to evaluate until that call block is removed or the instrument is
imported again.

## Module format

An external instrument is an ES module with optional `INSTRUMENT` metadata and
a factory (`make*`, `create*`, `build*`, or `default`) that receives
`{ core, mini, wa }` and returns a helper function with `.params`. Paste the
whole file below as a working minimal template:

```js
export const INSTRUMENT = {
  call: 'mySynth',     // identifier used in the track (optional)
  title: 'My Synth',   // menu / TONE caption (optional)
  group: 'mySynth',    // TONE & MIXER group (optional, default = call)
  inst: 'main',        // MIXER instrument (optional, default = 'main')
  export: 'makeMySynth', // optional: force a specific factory export
};

export function makeMySynth({ core, mini }) {
  const { pure } = core;
  const m = mini.m || mini.mini;
  const asPat = (o, key, def) => {
    const v = o[key];
    if (v == null) return pure(def);
    if (v && typeof v.fmap === 'function') return v;
    return pure(Number(v));
  };

  const mySynth = (opts = {}) => {
    // Return a Strudel Pattern. Options can be numbers or slider refs.
    const vol = asPat(opts, 'vol', 0.8);
    const cut = asPat(opts, 'cut', 2000);
    return m('c3 e3 g3 b3').note().s('sawtooth')
      .gain(vol).lpf(cut)
      .label(String(opts.label || 'mySynth.main'));
  };

  mySynth.defaults = { vol: 0.8, cut: 2000 };
  mySynth.params = [
    { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
    { key: 'cut', def: 2000, min: 50, max: 16000, step: 50 },
  ];
  return mySynth;
}
```

The template creates the call `mySynth(...)` with two TONE sliders. After Apply,
insert it with **ADD COMPLEX INSTRUMENT**; the generated block looks like:

```js
$: mySynth({
  label: 'mySynth.main',
  vol: slider(0.8, 0, 1.5, 0.01),
  cut: slider(2000, 50, 16000, 50),
})
```

## Naming and metadata rules

- `call` must be a valid JS identifier and must not shadow a built-in helper or
  anything in `core` / `mini` / `tonal` / `wa` / `cm`. If omitted, the loader
  derives it from `INSTRUMENT.call`, `helper.call`, `make<Name>` (`makeMySynth`
  → `mySynth`), a default function's name, or the file name.
- `title` falls back to a humanized `call`; `group` and `inst` default to
  `call` and `main`. They are used in `.label('<group>.<inst>')` and slider
  paths `<group>.<inst>.<key>`.
- The loader prefers `INSTRUMENT.export`, then `make*` / `create*` / `build*`,
  then `default`, then any exported function. The factory must return a
  function with a non-empty `.params` array (or a matching `*_PARAMS` export).

## Parameters become sliders

Every entry in `.params` is `{ key, def, min, max, step, options?, label? }`:

- `key` must be a valid identifier; `def`, `min`, `max`, `step` are numbers.
- `options: ['Label 0', 'Label 1', ...]` turns the slider into a TONE select;
  the track still stores the numeric index.
- Keep cutoff/filter parameters at `min: 50` or lower so the layer can be
  closed.
- Include a `vol` parameter for the MIXER row and multiply it into the output
  gain so mute/solo and level metering work.

## Pattern rules inside the helper

- Mini-notation must go through `mini.m('...')` with single quotes inside; never
  pass a bare string to `note()`, `s()`, `struct()`, `.fast()` and friends.
- Accept both plain numbers and live slider refs for options (built-in helpers
  use an `asPat` check for this).
- Do not call `setcpm()` / `setcps()` or define track-level globals in the
  helper.
- Return the pattern with `.label('<group>.<inst>')` so activity lamps and the
  TONE / MIXER panels match the lane.

## Imports, assets and custom audio

- Relative `import` / `export ... from` specifiers in a URL module resolve
  against that module's URL; in pasted code or a local file they resolve under
  `/web/` (so `./pure.js` / `/web/pure.js` can be imported).
- URL imports require CORS. GitHub `blob` links are normalized to
  `raw.githubusercontent.com`.
- Pasted and uploaded modules are loaded from a `blob:` URL, so
  `fetch('./file.wasm')` will not resolve next to the source. Use absolute URLs
  or embed assets inline (for example base64 WASM); self-contained modules are
  the most portable.
- `wa` is the studio's superdough module (`registerSound`, `getAudioContext`,
  `registerWorklet`, `loadWorklets`, `getSuperdoughAudioController`, ...). Use
  it to register a custom `s('<name>')` sound backed by an AudioWorklet/WASM
  voice. Register the sound once, load the worklet lazily on the first note,
  and use a unique processor name per load.

## Worked example: FM6 WASM synth

`incoming/fm6-strudel-wasm/fm6-external-instrument.js` is a complete
self-contained external instrument built from the six-operator FM6 WASM engine.
It embeds `fm6.wasm` and its AudioWorklet, exposes 10 presets and all sliders.
Paste the whole file into ☰ → **Instruments** → **Apply**, then use:

```js
setcpm(130 / 4)
$: fm6Synth({
  label: 'fm6.main',
  vol: slider(0.75, 0, 1.5, 0.01),
  preset: slider(0, 0, 9, 1),
  cut: slider(9000, 50, 16000, 50),
})
```

The studio also ships a native **FM6 Synth** complex instrument (all 154
engine params, swappable brains, preset library). See the FM6 Synth help page
for that built-in instrument; the file above stays a self-contained external
import example.

## Using an AI

Give an AI the guide URL [`/docs/EXTERNAL-INSTRUMENTS.en.md`](/docs/EXTERNAL-INSTRUMENTS.en.md)
or the single-file context `/llms-full.txt`, describe the sound and the controls
you want, and ask for one self-contained ES module matching the template above.
Paste the result into **Instruments** → **Apply**. The guide is included in
`/llms-full.txt`, so agents that read the single-file context already have the
contract and template.

## Reference

The raw markdown reference (including the full FM6 details) is
[`/docs/EXTERNAL-INSTRUMENTS.en.md`](/docs/EXTERNAL-INSTRUMENTS.en.md).
