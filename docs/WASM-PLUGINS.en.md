# Writing WASM DSP plugins (effects and voices)

For AI agents adding a new `.wasm` DSP module to STRUDEX: a stereo **effect**
(SFX, like Clouds / Parasites Monsoon / Glitch Master / Superverb / Shimmer) or
a **synth voice** (`s('<name>')`, like Braids / Buchla 259). Read this page
before touching `instruments/wasm/strudex-wasm/`.

Repository layout: `instruments/strudel/` holds stock-Strudel / Kabel
instruments (plaits, braids, clouds, cs80, acid, ...); `instruments/wasm/` holds
the shared WASM system `strudex-wasm/`, effect/voice drops (`strudex-reverbs/`,
`glitch-master/`), and the WASM voice templates (`braids/`, `buchla/`,
`plaits/`, `morph/`).

The system has one shared AudioWorklet, one manifest as the schema source of
truth, and the panel wires effects into the SFX menu and voices into `s(...)`.
Do not build a second parallel loader or worklet.

## TL;DR — new effect

1. Implement the DSP in C: `instruments/wasm/strudex-wasm/src/<name>.c` (or a
   C++ wrapper folder like `src/monsoon/`), using the native C ABI below.
2. Add the entry to `instruments/wasm/strudex-wasm/js/manifest.mjs`:
   `kind: 'effect'`, unique param ids, UI groups/labels/defaults/ranges/hints.
3. Build: `cd instruments/wasm/strudex-wasm && ./build.sh <name>` →
   `dist/<name>.wasm`, then `node js/build-js.mjs` → generated worklet, loader
   and `dist/manifest.json`.
4. Add `<name>` to `EFFECTS` in `web/wasm-sfx.js`. Without this the effect never
   appears in the SFX menu (manifest alone is not enough).
5. Test `node instruments/wasm/strudex-wasm/test/test_worklet.mjs` (`ALL PASS`),
   plus DSP checks (add `test/test_<name>.py` or extend the glue test), then a
   panel probe / live listen. Effects are live SFX; `npm run render` renders dry
   pattern audio and does **not** include the panel SFX chain.
6. Update `instruments/wasm/strudex-wasm/README.md` (files list, params, limits).
7. Commit, push and deploy (`bash tools/deploy-vps.sh`) when the user asked to
   ship.

## TL;DR — new voice

1. Same manifest/build steps with `kind: 'synth'` and `actions: ['noteOn',
   'noteOff']`.
2. Implement `note_on(float note, float velocity)` / `note_off()` in C; sound
   is generated in `process(n)`.
3. Add the name to `VOICES` in `web/strudex-voices.js`.
4. Copy the instrument template: `instruments/wasm/braids/braids-wasm-100.js`
   or `instruments/wasm/buchla/buchla-259-wasm-100.js`; expose all manifest params as
   `w_<param>` sliders, scenes, automation, labels, and calibrate levels.
5. Run all gates for the track (`verify`, `arc`, `gains`, `cpu`) and `render`
   with peak ≤ -1 dBFS and 0 clipped samples.

## Files and responsibilities

| File | Role |
|---|---|
| `instruments/wasm/strudex-wasm/js/manifest.mjs` | Single source of truth: module key/title/kind/actions/params/`tempo`. Edits here are embedded into worklet/loader; `node js/build-js.mjs` regenerates `dist/`. |
| `instruments/wasm/strudex-wasm/src/common.h` | Shared C helpers and ABI macro (`STD_EXPORTS`), `MAXB=512`, buffers, `limiter`/`softclip`, RNG. |
| `instruments/wasm/strudex-wasm/src/<name>.c` | Native C DSP module (clouds, braids, buchla259). |
| `instruments/wasm/strudex-wasm/src/monsoon/` | C++ original-DSP wrapper example; see `monsoon_wrap.cc`. |
| `instruments/wasm/strudex-wasm/build.sh` | Advances C modules to `dist/<name>.wasm` with `python3 -m ziglang cc`; C++ monsoon is a special case. |
| `instruments/wasm/strudex-wasm/dist/` | Built artifacts: `<name>.wasm`, `manifest.json`, `strudex-dsp.js`, `strudex-dsp-worklet.js`. Generated JS/manifest come from `js/*.template.js`; do not hand-edit them. |
| `instruments/wasm/strudex-wasm/js/worklet.template.js` | AudioWorklet glue for both ABIs, parameter descriptors, event queue, `ready`/`ping`/`ack`. |
| `instruments/wasm/strudex-wasm/js/loader.template.js` | Main-thread `createModule(ctx, name)` loader, AudioParam helpers, `noteOn/noteOff/trigger/flush`. |
| `instruments/wasm/strudex-wasm/test/test_worklet.mjs` | Manifest ↔ wasm consistency plus mocked-worklet glue/audio tests. |
| `instruments/wasm/strudex-wasm/test/test_*.py` | wasmtime DSP suites (clouds/monsoon/braids/buchla); optional for new effects but recommended. |
| `instruments/wasm/glitch-master/` | External AssemblyScript example; `dist/glitch.wasm` is copied from it. |
| `instruments/wasm/strudex-reverbs/` | Source drop for Superverb + Shimmer (reverb_core.h, C, wasmtime tests, audition renders); integrated copies live in `strudex-wasm/`. |
| `web/wasm-sfx.js` | SFX registry (`EFFECTS`), routing (master preEq / per-instrument orbit tap), track `UI.sfx`, `AUTOMATION`, MOD LFO, **tempo sync** (`tempoTarget`/`syncSfxTempo`), SFX UI. |
| `web/strudex-voices.js` | Voice registry (`VOICES`), pooled per-note module instances, `s('<name>')` trigger, `w_<param>` controls, note/velocity/noteOff/tail handling. |
| `instruments/wasm/braids/braids-wasm-100.js`, `instruments/wasm/buchla/buchla-259-wasm-100.js`, `instruments/wasm/morph/morph-wasm-100.js` | Voice instrument templates (sliders, scenes, FORM/arrange, automation, level calibration). |

## Native C ABI (preferred)

`MAXB = 512`; the worklet calls `process(len)` with `len <= 128` (render quantum).
All state is static/global: the module is freestanding, no `malloc`, no imports.
Every parameter is an AudioParam at the function-call level; k-rate params are
pushed into WASM only when changed. CV params (`rate: 'a'`) are written into a
`MOD[k]` float buffer per block.

Required exports (provided partly by `common.h`):

| Export | Signature | Meaning |
|---|---|---|
| `init` | `void init(float sampleRate)` | Reset all DSP state, set `g_sr`/`g_isr`; called by constructor and `reset`. |
| `set_param` | `void set_param(int id, float value)` | Write parameter by manifest `id`; guard `id < P_COUNT`. `knob`/`switch` both pass numbers (switches rounded). |
| `param_count` | `int param_count()` | Number of WASM parameter slots; manifest ids must be unique and `< param_count`. |
| `in_ptr`, `out_ptr` | `float* in_ptr(int ch)`, `float* out_ptr(int ch)` | Stereo input/output buffers (`ch & 1`), length 512. |
| `mod_ptr` | `float* mod_ptr(int k)` | CV mod buffer 0..3, fed by a-rate manifest params. |
| `max_block` | `int max_block()` | Return `MAXB`. |
| `process` | `void process(int n)` | Process `n <= 512` frames; read `IN[ch][i]`, write `OUT[ch][i]` (must be finite, bounded). |
| optional | `trigger()`, `note_on(float note, float vel)`, `note_off()`, `active_grains()`, `get_env()`, `get_lpg()`, `latency()` | Effects can expose `trigger`; voices expose `note_on`/`note_off`; optional meters feed the SFX/DSP UI. |

`common.h` skeleton:

```c
#include "common.h"

enum { P_MODE, P_DECAY, P_MIX, P_OUT_GAIN, P_COUNT };
static float prm[P_COUNT];

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = /* defaults */ 0.f;
  // reset ring buffers / filters / RNG
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id >= 0 && id < P_COUNT) prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  for (int i = 0; i < n; i++) {
    float inL = IN[0][i], inR = IN[1][i];
    // ... DSP, smooth parameter changes per sample/block ...
    OUT[0][i] = limiter(outL);
    OUT[1][i] = limiter(outR);
  }
}

STD_EXPORTS(P_COUNT)
```

For effects: record live stereo input into memory (ring buffer/delay lines;
`clouds.c` is the reference), expose `in_gain`, dry/wet or `mix`, `out_gain`,
and feedback with clamping. Output must stay bounded; use `softclip`/`limiter`
and never let feedback/filter state reach NaN/Inf. Handle zero input safely
(silence in → silence/noise-floor out, no DC blow-up). Smooth knobs that affect
gain/filters (per-block/per-sample one-pole is enough; avoids zipper clicks).
For voices: `note_on` sets pitch/velocity/gate; `note_off` releases; implement
your own envelope in `process`; each note gets its own module instance.

`common.h` has `g_sr`, `g_isr`, `IN[2][MAXB]`, `OUT[2][MAXB]`, `MOD[4][MAXB]`,
`rng_f()`, `semi2ratio()`, `softclip()`, `limiter()`.

### Legacy AssemblyScript ABI (only if you must)

`dist/glitch.wasm` uses a different ABI (from
`instruments/wasm/glitch-master/src-assembly/index.ts`): exports
`inLPtr/inRPtr/outLPtr/outRPtr`, `blockSize()`, `setParam(int,val)`, `init(sr)`,
`process(n, sampleRate)` and imports `env.abort`. The worklet detects
`!ex.in_ptr && ex.inLPtr` and instantiates every module with
`{ env: { abort() {} } }`. New DSP should prefer the native C ABI; do not add
another dialect.

## Manifest (`js/manifest.mjs`)

Helpers:

```js
knob(id, name, label, min, max, default, { step, unit, scale, group, hint })
sw(id, name, label, options, default, { group, hint })   // values are option indices
cv(name, label, mod)                                     // id: -1, a-rate CV -> mod 0..3
```

Effect entry example (new multi-mode reverb):

```js
const superreverb = {
  title: 'Super Reverb',
  kind: 'effect',
  description: 'Multi-mode reverb with shimmer / pitch-shifted tails.',
  actions: [], // add ['trigger'] if the module exports trigger()
  // optional BPM sync metadata (see below):
  tempo: { switch: 'tempo', bpm: 'bpm', beatsPerCycle: 4 },
  params: [
    sw(0, 'mode', 'Mode', ['hall', 'plate', 'shimmer', 'spring'], 0, { group: 'Mode' }),
    knob(1, 'decay', 'Decay', 0.5, 20, 4, { step: 0.01, unit: 's', group: 'Tank' }),
    knob(2, 'size', 'Size', 0, 1, 0.6, { step: 0.001, group: 'Tank' }),
    knob(3, 'damp', 'Damping', 0, 1, 0.4, { step: 0.001, group: 'Tank' }),
    knob(4, 'shimmer', 'Shimmer', 0, 1, 0.25, { step: 0.001, group: 'Shimmer' }),
    knob(5, 'pitch', 'Shimmer pitch', -24, 24, 12, { step: 0.1, unit: 'st', group: 'Shimmer' }),
    knob(6, 'mix', 'Dry / wet', 0, 1, 0.5, { step: 0.001, group: 'Blend' }),
    knob(7, 'out_gain', 'Out gain', 0, 1.5, 1, { step: 0.01, group: 'Master' }),
  ],
};
```

Rules:
- `id` must match the enum/order in the C `set_param`, unique, and all ids
  `< P_COUNT`/`param_count()`.
- Defaults must lie inside `[min, max]`; `step`, `scale: 'log'`, `unit`, `group`
  and `hint` drive the panel controls and tooltips.
- Use snake_case names; a switch param is still passed numerically to
  `set_param`.
- Voice entries set `kind: 'synth'`, `actions: ['noteOn', 'noteOff']`.
- Do not forget `node js/build-js.mjs` after manifest edits; it writes
  `dist/strudex-dsp.js`, `dist/strudex-dsp-worklet.js` and `dist/manifest.json`.

## Build and test

```bash
cd instruments/wasm/strudex-wasm

# new C module: creates dist/<name>.wasm via ziglang cc (requires pip install ziglang)
./build.sh superreverb
# after any manifest/template change:
node js/build-js.mjs

# glue + manifest tests (must print ALL PASS)
node test/test_worklet.mjs
# full Python DSP suite (needs pip install wasmtime numpy)
sh test/run_all.sh
```

The worklet test automatically checks every manifest entry for id/name/default
validity and parameter descriptors; add a small block for your module there
(e.g. silence in/out, audio output finite, mode switch changes output, max
amplitude bounded, no NaN). For DSP behaviour add `test/test_<name>.py` modeled
on `test_clouds.py` or `test_braids.py` and add it to `test/run_all.sh`.

## Effects (SFX) wiring

- Add the key to `const EFFECTS = [...]` in `web/wasm-sfx.js`. Current:
  `['clouds', 'monsoon', 'glitch', 'shred', 'scar', 'superverb', 'shimmer', 'afterneath', 'rainbow', 'avalanche', 'phase', 'phase12', 'chorus', 'envelope', 'filterbank', 'warps', 'beads']`.
- Panel routing is shared: master inserts a chain between `preEq` and `eqIn`;
  an instrument assignment rewrites its haps to a private orbit and taps that
  orbit's output through the instrument's chain before the master bus (so
  instrument SFX run before master SFX). A target can have one effect or a
  serial chain (e.g. `glitch` → `shimmer`).
- Track assignment syntax (params are manifest names). One effect per target,
  or an array for an ordered chain:

  ```js
  const UI = {
    sfx: {
      master: [
        { effect: 'glitch', drywet: 0.5 },
        { effect: 'shimmer', decay: 3, drywet: 0.4 },
      ],
      'pad.pad': { effect: 'clouds', bypass: false, drywet: 0.5 },
    },
  };
  ```

  The first effect of a target has slot id `<target>` (`master`, `pad.pad`),
  later effects are `<target>.2`, `<target>.3`, ... in array order.
  `AUTOMATION` paths are `sfx.<slot>.<param>` (e.g. `sfx.master.drywet`,
  `sfx.master.2.drywet`); MOD LFOs are available per non-switch param from the
  SFX UI. `bypass` routes that slot dry without destroying it; the SFX panel
  lists the chain in order with ↑/↓ to reorder slots.
- **Persistence (export / sharing)**: the SFX panel writes the live state back
  into `const UI = { sfx: ... }` in the track document on every change — enabled
  effects, chain order (array order = slot ids), non-default params, `bypass`,
  MOD LFOs (`mods: { <param>: { wave, mode, rate, depth | amode/to/factor,
  bypass } }`) and shared links (`share: '<owner slot id>'`, e.g.
  `{ effect: 'clouds', share: 'master' }` — the target feeds the owner's DSP
  node instead of creating its own). Defaults are omitted, so a fresh effect is
  just `{ effect: 'glitch' }`. The track file is therefore the single storage:
  export/import or reload re-creates the same chain through `syncTrackSfx(ui)`
  and `prepareWasmSfxOffline`. If the track has no `const UI`, the panel
  inserts one after the `setcpm(...)` line. Slot keys are renumbered to match
  array order when a chain changes, so `AUTOMATION` paths always use
  `sfx.<target>` / `sfx.<target>.2` / ...
- **Tempo sync metadata**: if an effect has a BPM-sensitive clock, add
  `tempo: { switch: 'tempo', bpm: 'bpm', beatsPerCycle: 4 }` to its manifest
  entry and expose:
  - a switch `tempo` with options `['track', 'live']` (default `'track'`);
  - a `bpm` knob (the live/manual value and fallback).
  `syncSfxTempo()` (called from panel `timelineTick`, and on param changes)
  sets `bpm = trackCps * 60 * beatsPerCycle` in `track` mode using
  `strudelMirror.repl.scheduler.cps`; if no track tempo is available it falls
  back to the live BPM knob. `live` mode always uses the knob. An explicit
  `AUTOMATION` on `sfx.<key>.bpm` wins over auto-sync; in the UI the BPM slider
  is disabled and shows the effective value while following the track.
  `glitch` is the worked example.
- SFX are live panel features; `npm run render` renders the dry pattern. Verify
  SFX with a panel probe (`window.strudex.setCode` with a track declaring
  `UI.sfx`) and listen; check level/clipping in the SFX/master meters.

## Voices (`s('<name>')`) wiring

- Add the module name to `const VOICES = ['braids', 'buchla259', ...]` in
  `web/strudex-voices.js`. At boot it registers all manifest controls
  (`<param>` and `w_<param>`) as Pattern methods and registers the sound
  trigger.
- Each sounding note owns its own `loader.createModule(ctx, name)` instance
  (per-note AudioWorkletNode, like the Kabel `.worklet()` templates), taken from
  a **bounded pool** (`MAX_VOICES` per voice name per AudioContext) and reset
  (`api.reset()`) + returned when its release tail ends. Do **not** replace this
  with one shared WASM instance + gain-tap stealing: cutting a shared tap clicks
  on overlapping notes (detailed case study with FM6 and a click-measuring
  probe: `docs/pitfalls.en.md` → “Clicks at note boundaries”). A persistent
  polysynth node is only click-free if per-note audio is routed out of the
  worklet (multi-output / per-voice gain inside the DSP), not by reconnecting
  one mixed output per trigger. Do **not** create and dispose an instance per note
  either: Chrome reserves a ~10 GB guard region per `WebAssembly.Memory`
  (~124 live instances per page, the 125th throws "Cannot allocate Wasm memory
  for new instance"), and disposed instances are only freed on GC, which the
  AudioWorklet isolate does not run promptly — the old per-note path OOM'd
  after ~124 notes. When all `MAX_VOICES` are busy the oldest voice is cut and
  reused. Keep `w_<param>` controls; bare names are a fallback but collide with
  core controls (`shape`, `coarse`, `attack`, `release`, `rate`).
- Trigger reads the note from `hap.value` for numeric lanes (`m('0 7 12')`) and
  from `hap.note` for named notes; `hap.release ?? hap.w_release` sets the tail
  after `noteOff`. `isDrone()` has a Braids/Buchla special case; a new voice
  with a gate/envelope needs no special case.
- Track template (`instruments/wasm/<name>/<name>-wasm-100.js`): `setcpm(BPM/4)`,
  `UI` (switches/scenes), `instruments` with `slider(...)` for every manifest
  param, lane chain:

  ```js
  ARPS[v.arp].add(ROOT).add(48)
    .s('supervoice')
    .w_model(model)
    .w_timbre(br.timbre)
    // ... one .w_<param>(br.<slider>) per manifest param ...
    .gain(br.vol.mul(v.vol))
    .lpf(br.cut).lpq(br.res)
    .room(br.rev).roomsize(fx.reverb.size)
    .label('supervoice.sv')
  ```

  Every slider must be wired or it is dead; `UI.voice = { target, switches }`
  moves the listed switches into the instrument card in TONE. Use
  `m('...')` with single quotes only. Scenes/AUTOMATION paths use
  `'<group>.<inst>.<param>'`.
- **Levels**: normalize per-model peaks if models differ wildly. Braids uses a
  `MODEL_GAIN` table (measured WASM peaks at reference timbre/color, target
  ~0.30) multiplied into `w_level`; keep channel `vol` calibrated so default
  track, scenes, and dense sections stay ≤ -1 dBFS with no clipped samples.
  Render checks: `npm run render -- <file> 0 <cycles> /tmp/x.wav`; use `verify`
  and `arc` exit 0 (`npm run verify -- ...`, `npm run arc -- ...`).

## Delivery gate

Before saying a plugin is done:

1. `node instruments/wasm/strudex-wasm/test/test_worklet.mjs` → `ALL PASS` (and
   any Python DSP test).
2. New voice track: `npm run verify -- <file>` and `npm run arc -- <file>` exit
   0; `gains`, `cpu` run; render peak ≤ -1 dBFS, 0 clips. Effect: panel probe /
   live listen, no console errors, SFX menu shows the effect, master/instrument
   routing works.
3. Regenerate `dist` via `build.sh` + `node js/build-js.mjs`; update
   `instruments/wasm/strudex-wasm/README.md`.
4. When asked to ship: commit and push the plugin, tests, docs, and built
   artifacts, then run `bash tools/deploy-vps.sh` (deploy only through that
   script). Do not commit secrets.

## Reference implementations

- Native C effect: `src/clouds.c` + `test/test_clouds.py` (manifest `clouds`).
- Vendored C++ effect with resampling: `src/monsoon/monsoon_wrap.cc` +
  `src/monsoon/` (manifest `monsoon`).
- Reverberation examples: `src/superverb.c`, `src/shimmer.c` + `src/reverb_core.h`
  (`instruments/wasm/strudex-reverbs/` source drop); 18/20 params, 8/6 models,
  tests `test/test_superverb.py` / `test/test_shimmer.py`, `EFFECTS` includes
  both, no `tempo` block.
- AssemblyScript effect: `instruments/wasm/glitch-master/` → `dist/glitch.wasm`;
  manifest `glitch`; worklet legacy branch; tempo sync + `UI.sfx` example.
- Native C voices: `src/braids.c`, `src/buchla259.c`, `src/morph.c`; templates
  `instruments/wasm/braids/braids-wasm-100.js`,
  `instruments/wasm/buchla/buchla-259-wasm-100.js`,
  `instruments/wasm/morph/morph-wasm-100.js`; registration `web/strudex-voices.js`.
- Tempo-synced effect metadata: `glitch` entry in `js/manifest.mjs` and
  `tempoTarget` / `syncSfxTempo` in `web/wasm-sfx.js`.
