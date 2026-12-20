# Plan: Bali Drummer complex instrument

**Goal.** A new panel-native drummer in the Balinese gamelan idiom, built on the
same functional base as the existing drummers and Windchimes, with authentic
Balinese sounds and rhythms.

**Research.** Gong kebyar ensemble roles (colotomic gongs, kendang pair,
kotekan polos/sangsih, reyong, jegogan, ceng-ceng), pelog selisir tuning, paired
tuning (ombak), angsel, and the kendang stroke language (pak/dug/tep vs
ka/dag/tek).

**Stages (all done).**
- ✅ `web/bali-drummer.js` — 50 params, 11 synthesized voices, pure
  `planGongan(P, gongan)`: 32-step gongan, colotomic cycle per style
  (Gilak/Bapang/Pengawak/Kebyar), kendang lanang/wadon skeletons, pokok
  templates, kotekan nyog cag / ubit telu / ubit empat, reyong, jegogan,
  ceng-ceng, ombak detune, angsel accent + stop.
- ✅ `web/bali-drummer-viz.js` + `.bali-viz` CSS — gong/kendang/gangsa/reyong
  rows and the pokok strip from the same planner.
- ✅ Panel wiring: eval scope, `HELPER_INSTRUMENTS` (bali.brain / kendang /
  gongs / gangsa, MIXER row bali.drums), ADD COMPLEX INSTRUMENT entry.
- ✅ `tools/panel-helpers.mjs` registration; `tools/bali-drummer.test.mjs`
  (10 tests) in `test:helpers`.
- ✅ Help page `docs/help/pages/instruments/bali-drummer.md` + PUBLIC_NAV +
  `npm run build:help`.
- ✅ Demo track `tracks/gamelan/01-gilak.js` (one cycle = one 8-beat gongan,
  `setcpm(BPM / 8)`).

**Gates.** `verify` ✓, `arc` ✓, `gains` ✓, `doubles` ✓, `levels` ✓, `cpu` ✓,
`render` peak −4.7 dBFS / 0 clips (final, after humanization), unit tests
12/12, headless probe: evalError
null, 50 TONE knobs, MIXER row, `bali.drums` label, menu insert + duplicate
guard, no console errors. `live` is N/A: the helper exists only in the local
panel, not on stock strudel.cc.

**Follow-up: humanization (done).** `human` / `drift` params (range 0–2 for a
deliberately loose village-ensemble feel, 16 sub-slots per step); explicit kendang
accent hierarchy (open > beat > muted) with metric weight and a lift towards
the gong; per-hit deterministic variation of level, tuning, decay and timbre;
late-only micro-timing in 8 sub-slots per step (a `.late()` offset would cross
step windows and schedule haps twice). Accents are only jittered around their
nominal value, never reordered. Tests 12/12, verify/gains/probe green.

**Follow-up: pace (done).** `pace` Half / Normal / Double: the kendang pattern
(and kempli/kajar) runs at half or double rate inside the same gongan; Double
adds the second stroke on the half-step. Recommended BPM per style is in the
help page and the demo header.

**Result.** The Bali Drummer appears in ADD COMPLEX INSTRUMENT → Bali Drummer
and plays a full synthesized gamelan gongan.
