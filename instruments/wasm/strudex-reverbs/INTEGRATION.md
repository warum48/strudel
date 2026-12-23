# Superverb + Shimmer - integration into instruments/wasm/strudex-wasm

> Status: integrated into `instruments/wasm/strudex-wasm/` — this folder stays as the source drop (C sources, prebuilt wasm, wasmtime tests, audition FLACs).

Two new stereo SFX effects, written to the contract in `docs/WASM-PLUGINS.en.md`
(native C ABI, `common.h` helpers, one manifest entry each, `EFFECTS` wiring).

| module | models |
|---|---|
| `superverb` | hall, room, chamber, cathedral, plate (Dattorro), spring (dispersive allpass lines), gated, swell, reverse, tremolo, echo, mod, poly, dyna, auto-inf |
| `shimmer` | classic (octave cascade in the loop), dual voices, pre-shift, post-shift, granular cloud, swell |

## 1. Copy files (paths are relative to instruments/wasm/strudex-wasm/)

    src/reverb_core.h        shared FDN / allpass / early reflections / pitch shifter
    src/superverb.c
    src/shimmer.c
    test/test_superverb.py  test/test_shimmer.py  test/rv_utils.py
    tools/render_audition.py                       (optional, renders listening demos)
    dist/superverb.wasm  dist/shimmer.wasm         (prebuilt; ./build.sh rebuilds them)

`reverb_core.h` includes `common.h` and uses: `g_sr`, `g_isr`, `IN`, `OUT`, `MOD`, `MAXB`,
`EXPORT`, `STD_EXPORTS`, `clampf`, `flush`, `softclip`, `limiter`, `semi2ratio`, `rng_f`,
`g_rng`, `PI_F`, `TWO_PI_F`. All exist in the common.h of the first plugin drop; if
your copy renamed one, adapt it there rather than in the DSP files.

## 2. Manifest

Paste the two entries from `manifest-additions.mjs` into the `MANIFEST` object in
`js/manifest.mjs` (they use the existing `knob()` / `sw()` helpers). Param ids are 0..17
(superverb) and 0..19 (shimmer), unique and equal to the C `enum`.

## 3. Build

    ./build.sh superverb shimmer
    node js/build-js.mjs

`build.sh` in this drop also adds `-Wl,-z,stack-size=131072`. Without it zig reserves a 16 MB
stack, so every WASM instance (including every per-note Braids voice) occupies 16+ MB;
with it: braids 0.6 MB, buchla259 0.2 MB, clouds 5.2 MB, superverb 4.3 MB, shimmer 3.9 MB.
Rebuild the old modules with the same flag; their tests still pass.

## 4. Panel wiring (web/wasm-sfx.js)

    const EFFECTS = ['clouds', 'monsoon', 'glitch', 'superverb', 'shimmer'];

Nothing else is needed for the SFX menu. Track example:

    const UI = {
      sfx: {
        master: { effect: 'shimmer', mode: 0, decay: 8, shimmer: 0.45, pitch: 12, mix: 0.35 },
        'pad.pad': { effect: 'superverb', mode: 3, decay: 6, damping: 0.55, mix: 0.4 },
      },
    };

Automation paths: `sfx.<target>.<param>`; every non-switch param can take a MOD LFO. Neither
module has a BPM clock, so there is no `tempo` block in the manifest.

## 5. Tests

    python3 test/test_superverb.py     # 40+ checks: T60 per model (+-30 %), level across decay, freeze,
    python3 test/test_shimmer.py       # spring dispersion, gate, swell, pitch components, loop safety
    node test/test_worklet.mjs         # after adding the block from test_worklet_reverbs_block.mjs
    python3 tools/render_audition.py   # listening demos

Add both python tests to `test/run_all.sh`. The panel probe / live listen from the delivery gate
is still yours: nothing here was run in a browser.

## 6. README text for strudex-wasm/README.md

- Superverb (effect): mode, decay (T60 0.1..60 s), size, predelay, diffusion, damping, bass x,
  mod depth/rate, early, character (gated hold / swell ramp / spring drive), freeze, duck,
  low/high cut, width, dry/wet, out gain.
- Shimmer (effect): mode, decay, size, predelay, diffusion, damping, mod depth, shimmer amount,
  pitch, pitch 2, detune, window, spread, loop tone, loop low cut, freeze, duck, width, dry/wet, out gain.
- Limits: shifter is a dual-tap delay-line type (grainy on sustained single tones, fine in a tail),
  not a phase vocoder; spring is a dispersive-allpass model, not a physical one; wet level is
  calibrated on noise (~0.6-0.7 x input at mix 1), not loudness-matched to the dry signal.
