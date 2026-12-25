# Data Scar v2 — sustained glitch waves (third take)

## Goal
After ear check: v1 defaults produce ~47 sub-ms events/s ("frying oil"). Add
real sustained chunks/waves of sound with an explicit length control, while
keeping the cold Alva Noto / Pan Sonic aesthetic (no melodic bleeps).

## Contract-first stages
1. **Tests first** — `test/test_scar.py`: sustained-run contracts (`Length` high
   produces >30 ms continuous runs, `Length` low stays <10 ms; `Wave` knob
   increases sustained coverage; default rate no longer click-only), plus all
   15 existing contracts updated for new defaults. Manifest adds `wave` knob
   (id 16) and retunes `rate` / `length` defaults + hints.
2. **DSP** — `src/scar.c`: `dur_s` 1 ms..1 s, archetype scales raised, `wave`
   flag per event with long boosted duration + ADSR-like envelope (fast attack,
   sustain plateau, release) + slow inharmonic glide; default `rate` reduced.
3. **Refresh & gates** — rebuild `scar.wasm` + `build-js.mjs`, help/README,
   `sh test/run_all.sh`, browser probe, level/CPU check.

## Decisions
- `Length` = master event duration (1 ms..1 s); `Wave` = probability that an
  event becomes a sustained wave (3..8x longer, plateau envelope, slow glide).
- No vibrato, arpeggios or warm retro saturation: waves are cold, inharmonic
  and glitchy, not "melodic" in the chiptune sense.
