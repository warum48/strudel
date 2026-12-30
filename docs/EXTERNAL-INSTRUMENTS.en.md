# External complex instruments

Complex instruments that live inside a track editor — Windchimes, IDM Drummer,
Aether Pads — are JavaScript factories registered in the panel. The **Instruments**
tab of the studio menu (☰) lets you import one without editing the repository:
paste module code, enter a `.js` URL, or load a local `.js` file and press
**Apply**.

After Apply the instrument is stored in this browser (`localStorage`), survives
reloads, and appears in **ADD COMPLEX INSTRUMENT** like a built-in helper. A row
in the list reopens its source for editing; `×` removes it.

## Module format

An external instrument is an ES module with:

1. optional `INSTRUMENT` metadata;
2. a factory (`make*`, `create*`, `build*`, or `default`) that receives
   `{ core, mini, wa }` and returns a helper function;
3. `.params` on the helper — the list of TONE sliders and their defaults.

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

### Metadata and naming rules

- `call` must be a valid JS identifier and must not shadow a built-in helper or
  anything in `core` / `mini` / `tonal` / `wa` / `cm`. If omitted, the loader
  derives it from `INSTRUMENT.call`, `helper.call`, `make<Name>` (`makeMySynth`
  → `mySynth`), a default function's name, or the file name.
- Param entries may add `group`, `parent` and `order` to render collapsible
  TONE sections (max two levels); the track block stays flat.
- `title` falls back to a humanized `call`; `group`/`inst` default to
  `call`/`main`. Both are used in `.label('<group>.<inst>')` and in slider paths
  (`<group>.<inst>.<key>`).
- The loader prefers `INSTRUMENT.export`, then `make*`/`create*`/`build*`, then
  `default`, then any exported function. A factory must return a function with
  a non-empty `.params` array (or a matching `*_PARAMS` export in the module).

### Parameters become sliders

Every entry in `.params` is `{ key, def, min, max, step, options?, label? }`:

- `key` is a valid identifier; `def`/`min`/`max`/`step` are numbers.
- `options: ['Label 0', 'Label 1', ...]` turns the slider into a TONE select
  (the track still stores the numeric index).
- Keep cutoff/filter parameters at `min: 50` or lower so the layer can be
  closed; use `vol` for the MIXER row and multiply it into the output gain.
- The generated block is always a flat inline call so the panel scanner can
  read it:

```js
$: mySynth({
  label: 'mySynth.main',
  vol: slider(0.8, 0, 1.5, 0.01),
  cut: slider(2000, 50, 16000, 50),
})
```

### Pattern rules inside the helper

- Mini-notation must go through `mini.m('...')` (single quotes inside); never
  pass a bare string to `note()`, `s()`, `struct()`, `.fast()` and friends.
- Accept both plain numbers and live slider refs for options, like built-in
  helpers do with `asPat`.
- Do not call `setcpm()`/`setcps()` or define track-level globals in the helper.
- Return the pattern with `.label('<group>.<inst>')` so activity lamps and the
  TONE/MIXER match the lane.

### Imports, assets and audio

- Relative `import` / `export ... from` specifiers:
  - in a **URL** module resolve against that module's URL;
  - in **pasted** code or a **local file** resolve under the studio's `/web/`
    directory (so `/web/pure.js` or `./pure.js` can be imported).
- URL imports require CORS. GitHub `blob` links are normalized to
  `raw.githubusercontent.com` automatically.
- A pasted/uploaded module is loaded from a `blob:` URL, so `fetch('./file.wasm')`
  will not resolve next to the source; use absolute URLs or embed assets inline
  (for example base64 WASM). Self-contained modules are the most portable.
- `wa` is the studio's superdough module (`registerSound`, `getAudioContext`,
  `registerWorklet`, `loadWorklets`, `getSuperdoughAudioController`, ...). Use
  it to register a custom `s('<name>')` sound backed by an AudioWorklet/WASM
  voice. Register the sound once, compile/load the worklet lazily on the first
  note, and use a unique processor name per load; audio contexts can be
  replaced by the panel after reset or offline rendering.

### Updating and removing

- Pressing **Apply** with the same `call` updates the instrument in place; the
  editor re-evaluates if the current track calls it.
- Removing an instrument unregisters the call. A track that still references it
  fails to evaluate until the call block is removed or the instrument is
  imported again.
- To verify an import locally: run `npm run web`, open ☰ → **Instruments**,
  Apply the module, check the row in ADD COMPLEX INSTRUMENT, insert it, and
  confirm `window.strudelMirror.repl.state.evalError === null` with the expected
  TONE knobs and MIXER row.

## Worked example: FM6 WASM synth

`incoming/fm6-strudel-wasm/fm6-external-instrument.js` is a self-contained
external instrument built from the standalone FM6 six-operator WASM engine. It
embeds `fm6.wasm` and its AudioWorklet source, exposes the 10 FM6 presets
(`epiano`, `bass`, `brass`, `strings`, `bell`, `marimba`, `organ`, `clav`, `pad`,
`metal`) and generates a deterministic 16-step arpeggio. Paste the whole file
into ☰ → **Instruments** and press **Apply**, then use:

```js
setcpm(130 / 4)
$: fm6Synth({
  label: 'fm6.main',
  vol: slider(0.75, 0, 1.5, 0.01),
  preset: slider(0, 0, 9, 1),
  cut: slider(9000, 50, 16000, 50),
})
```

The generated block from ADD COMPLEX INSTRUMENT already includes every FM6
slider (`root`, `scale`, `oct`, `dens`, `gate`, `seed`, `fb`, `detune`, `cut`,
`room`, `dly`, `dlytime`, `dlyfb`).

The built-in **FM6 Synth** in the panel is separate from this external demo
(`web/fm6.js`, `web/fm6.wasm`, all 154 engine params, swappable brains and a
preset library). Use the external file above only as a self-contained import
example.
