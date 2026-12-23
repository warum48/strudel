# Rainbow + Avalanche SFX (pitch mesmerizer, delay + reverb)

Status: done (2026-12-24).

## Goal
Two separate pedal-style SFX in the Strudex WASM engine, kept apart by
function like real pedals: a polyphonic pitch mesmerizer with feedback
(`rainbow`) and a stereo delay + reverb (`avalanche`).

## Steps
- [x] `src/rainbow.c` - two dual-tap pitch shifters per channel with separate
  interval/level, tracking window, tone filter, magic feedback (softclip
  bounded, can self-oscillate), dry/wet, out gain.
- [x] `src/avalanche.c` - stereo cross-fed delay (up to 2 s), modulated reads,
  tone in the loop, repeats, then a 4-line FDN reverb (decay T60), width,
  dry/wet, out gain.
- [x] Manifest entries in `instruments/wasm/strudex-wasm/js/manifest.mjs`
  (Rainbow, Avalanche; knobs/groups/hints) + `node js/build-js.mjs`.
- [x] `EFFECTS` in `web/wasm-sfx.js` includes both.
- [x] `./build.sh rainbow avalanche` (14 573 / 14 466 bytes), `dist/` updated.
- [x] DSP tests `test/test_rainbow.py`, `test/test_avalanche.py`
  (silence, dry at mix 0, pitch intervals, magic tail, delay period, reverb
  tail, repeats, mono width, bounded extremes, 44.1 kHz); `run_all.sh` entry.
- [x] `node test_worklet.mjs` still ALL PASS.
- [x] Help pages `docs/help/pages/effects/rainbow.md` / `avalanche.md` +
  `PUBLIC_NAV` + `build:help`; README section in strudex-wasm.

## Notes
- Names `Rainbow` / `Avalanche` are near the pedal trademarks; the user knows
  and accepts the risk for now (publication later). The modules are independent
  and can be renamed without touching the DSP.
- No tempo sync: delay time is in ms, like the other non-clock SFX.
- Memory: Rainbow 512 KB of shifter buffers; Avalanche ~1.3 MB of delay +
  reverb buffers. No CPU cost for the other effects.
