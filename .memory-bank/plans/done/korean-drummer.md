# Plan: Korean Drummer complex instrument

**Goal.** A new panel-native drummer in the Korean samulnori / pungmul idiom,
same functional base as Bali/Khmer, with humanization and a lively sound.

**Research.** Samulnori quartet roles (kkwaenggwari leader, janggu pattern,
buk big beats, jing cycle), jangdan as 12/8 cycles (four beats of three),
stroke mnemonics (deong/kung/deok/gideok/roll; gaeng/gae/kkaet), documented
patterns for Samchae, Jajinmori, Gutgeori and Hwimori, and existing digital
implementations: Soniccouture Samulnori Percussion (Kontakt samples + humanize
module), QLAUDIO Josun Series, the free SNU GUGAK sample library, the Max for
Live Jangdan sequencer and the Hanabira browser beat machine. None is an
open-source no-samples synth, so the panel keeps its own engine.

**Stages (all done).**
- ✅ `web/korean-drummer.js` - 34 params, 6 voices, pure `planGongan`:
  one cycle = one jangdan, exact 12/8 placement on the 32-step grid via
  fractional step offsets, 4 jangdan, seoljanggu fills, cadence, accent
  hierarchy and humanization (`human`/`drift` 0-2).
- ✅ `web/korean-drummer-viz.js` + `.korean-viz` CSS with the sub-beat ruler.
- ✅ Panel wiring (Jangdan Brain / Gongs / Janggu / Buk / Sogo groups, MIXER
  `korean.drums`, ADD COMPLEX INSTRUMENT).
- ✅ `tools/panel-helpers.mjs`; `tools/korean-drummer.test.mjs` (9 tests).
- ✅ Help page + PUBLIC_NAV + `npm run build:help`.
- ✅ Demo track `tracks/korean/01-jangdan.js` (150 BPM, `setcpm(BPM / 6)`).

**Gates.** verify ✓, arc ✓, gains ✓, doubles ✓, levels ✓, cpu ✓, render peak
−5.5 dBFS / 0 clips, tests 9/9, headless probe: evalError null, 34 TONE knobs,
MIXER row, `korean.drums` label, menu insert + duplicate guard, no console
errors.

**Result.** Korean Drummer appears in ADD COMPLEX INSTRUMENT → Korean Drummer
and plays a full synthesized samulnori jangdan with humanized strokes.
