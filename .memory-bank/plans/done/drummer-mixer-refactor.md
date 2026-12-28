# Drummer mixer refactor (main mixer / drum editor / resize)

## Decisions
- Keep the FORM drum machine as generated native Strudel lanes (not a complex
  instrument): the FORM/drum/phrase editors and `RIG.drums` already depend on
  `drumKit.*` labels and `DP*` patterns; rewriting it as a complex instrument
  would be a large change with no sonic gain.
- Main mixer sliders stay horizontal; hide all `drumKit.*` rows and show one
  `main drummer` slider instead.
- `Main Drummer` is a **real generated instrument** (`instruments.maindrum.machine.vol
  = slider(1, 0, 1.5, 0.01)`) emitted by `compileRig()` when `model.drums`,
  multiplying every drum lane's `.gain(...)` — so it uses the universal mixer
  machinery (M/S, meter, activity) and generated tracks work in stock
  strudel.cc (with the same sample-map caveat as all drum-machine banks).
- Drum editor (`drumPop` / `phrasePop.drum-mode`) gets its own compact mixer:
  a small flat round knob per drum row pinned right of the name with the number
  right-aligned immediately to its left, no extra labels, wired to
  `drumKit.<inst>.vol`. Current row height is never reduced.
- Phrase/drum grid resize: fractional pixel lines, no even-pixel snapping and
  no two-pass integer fitting that makes the grid jump.

## Stages
1. TDD: drum-lane `MAIN_DRUMMER` multiplication + `compileRig` emission.
2. Main mixer: hide `drumKit.*`, add `main drummer` slider row in `#globals`.
3. Drum editor mini-mixer knobs + CSS.
4. Simplify `dgPlace` / `phFitGrid`.
5. Gates: test:drums / test:rig / test:hybrid / verify, CDP probes, ship.
