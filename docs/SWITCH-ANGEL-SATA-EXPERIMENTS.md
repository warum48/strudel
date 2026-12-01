# Switch Angel - SATA Experiments (Narrated Extended Ver.)

Source: <https://www.youtube.com/watch?v=6Dg7LFvZRko> (8:28, 720p, 508
frames at 1 fps). Recovered with the workflow in `VIDEO-CODE-EXTRACTION.md`;
the executable step-by-step version is `VIDEO-RECOVERY-PLAYBOOK.md`.

Files:

- `dumps/switch-angel-sata-experiments-recovered.js` - verbatim-ish transcript
  of editor lines 2-103, original helper/sample names kept;
- `tracks/external/switch-angel-sata-experiments.js` - playable copy with her
  full prebake inlined, three of her real samples loaded from her GitHub repos
  under the original names (`pad`, `v_lain`, `jglitch`), stock fallbacks only
  where no public sample exists, and every changed line preserved as a comment.

## Stage map

There is **one** patch, not several songs. What changes is the arrangement,
driven by `setCue` on editor line 5; `BASS2` has `.cue(1)`, so it is silent
unless the global cue is 1. Sliders move continuously, but those are tweaks
inside the stages, not new themes. That is why the result is one annotated
file, not one file per stage.

| Stage | Video time | Frames | `setCue` | What sounds different |
|---|---|---|---|---|
| A | 0:00-2:27 | f001-f147 | 0 | Kit + first (`wt_ana`) bass only; BASS2 gated off. |
| B | 2:28-5:46 | f148-f346 | 1 | BASS2 (`supersaw,sine` bass, orbit 3) joins; 64 more haps per 4 cycles. |
| C | 5:47-8:27 | f347-f508 | 0 | Back to one bass; pad / vocal / top textures remain; final `all(x => x.pg(1.2))`. |

`setCue` was read from OCR of line 5 in every frame where the top of the editor
was visible: 0 at f001, 1 at f148 and f250, 0 again at f347. The OCR form
`setCue (12` is `setCue(1)` followed by a text cursor, not a value of 12.

Slider snapshots (final stage C values): line 67 `0.634`, line 74 `0.658`,
line 75 `0.887`, line 77 `0.894`, line 85 `0.471`, line 86 `0.953`,
line 92 `1`, line 96 `0.83`. Earlier values differ (e.g. line 85 `0.731`,
line 86 `0.763`, line 92 `0.729`) - those are stage-A/B snapshots.

## Extraction limits / pitfalls

- Editor crop must be ~850 px wide, but the webcam/patron panel starts around
  x=830 of the 1280 px video. Long lines 59 and 61 are covered there forever;
  their tails (`.delayfeedback(...)`, `.fmh(...)`) are minimal guesses.
- The editor uses three scroll positions: lines 2-32, 34-65, 65-103. Every line
  was voted from all frames containing it, then checked on the image.
- The dashed circle on lines 11-29 is the `_scope()` visualisation, not code;
  those lines are only `//` filler.
- OCR misreads: `acidenu` -> `acidenv`, `0(` -> `.o(`, `wtsync` -> `vtsync`,
  `Ipsync` -> `lpsync`, `figlitch` -> `jglitch`, `UOX` -> `VOX`.

## Things that broke in the stock REPL

1. **Mini-notation parse error.** OCR dropped the leading `<` on line 53, so
   `"0 0 1 0 8 7>*8"` had an unmatched `>`. All mini strings now go through
   `m(...)` and were parsed locally with `mini()` from `@strudel/mini` before
   the browser run. Check every string this way - a single stray `>` prevents
   the whole file from evaluating.
2. **Rest-only beat pattern.** Line 31 `0,<- - - 5>,8` produced **zero haps**
   in the REPL: the alternation only yields rests. Replaced with
   `m('0,<5 8>,5')`, keeping the three-hit feel.
3. **`.diode(...)` looked broken but was not.** Passing the bare string
   `'2.5:.4'` made `diode` receive text instead of numbers, so both bass voices
   measured RMS 0 with no console error. In her REPL the double-quoted string
   is auto-wrapped into mini notation. `m('2.5:.4')` parses to `[2.5, .4]`
   (drive + volume) and the original effect is back: bass 0.15, BASS2 0.09.
   Same fix for `m('1:.9')` on BASS2. **Lesson:** with single-quoted strings in
   our files, wrap every numeric mini string in `m(...)` - not just `s()`/`n()`.
4. **`vtsync` was my OCR mistake.** The control is stock `wtsync` (also used in
   her own prebake). The no-op shim was removed and the real `.wtsync(1.2)` is
   active again.
5. **Her real samples can be loaded.** `await samples({...})` with raw URLs
   from her public repos works in strudel.cc. The runnable file loads
   `pad` (`switchangel/pad`), `v_lain` (`beginningtrance`, ctvox) and `jglitch`
   (`switchangel/breaks`) **under the names in the video**, so the original
   call sites are live. `cbd`, `csd`, `cch`, `top` and `wt_ana` have no public
   bank here: they exist as names in the REPL but start zero audio nodes, so
   they still use `bd`, `sd`, `hh`, `hh:12` and `sawtooth` fallbacks. Comma
   fallbacks do not work - a missing name is still queried.
6. **Her samples are quiet / slow.** The real pad measured 0.01 with gain 1;
   a trailing `.gain(4)` made it much louder, but Vadim preferred the quieter
   version - final choice is `.gain(1)`, which stays in the mix without
   getting annoying or covering the other voices. Original `.sf(16,8)` slowed
   the slices across 16 cycles, so nothing played in the first 4; `.sf(2,8)`
   keeps the same helper and makes it audible. Original `.dly(slider(1))`
   zeroes the voice: `dly`'s `mask(floor(1).inv())` kills it, so the call site
   stays with `slider(0.894)`.
7. **`all(...)`** is a REPL global here; the final line is guarded with
   `typeof all === 'function'` so a build without it still evaluates.
8. **Stock `bd` is much louder** than her vinyl `cbd:4`; the kick lane gets
   `.gain(.4)` (single-voice RMS went from 1.10 to ~0.16).

## Verification (real strudel.cc, CDP probe)

Per-voice checks with the native samples (fresh-browser probe for the quiet
ones, one browser for the rest):

| voice | RMS |
|---|---|
| kick | 0.16 (was 1.10 before gain trim) |
| snare | 0.45 |
| glitch hat (`jglitch`, her break) | 0.09 |
| hat | 0.02 |
| bass (native `diode`) | 0.15 |
| BASS2 (cue 1, native `diode`) | 0.09 |
| arp | 0.03 |
| pad (her real pad, gain 1 - Vadim's choice) | 0.01 |
| vocal (her real ctvox) | 0.03 |
| top | 0.05 |

Full track, stage A/C (`setCue(0)`): `EVAL ok`, pattern true, **222 haps** in
4 cycles, 166 audio node starts, output RMS **0.66645**, 0 console errors.
Stage B (`setCue(1)`): **286 haps**, 273 node starts, RMS **0.60723**, 0 errors.
Sounds queried: `bd, sd, jglitch, hh, sawtooth, supersaw, white, pad, v_lain`
(`sine` only appears in stage B, from BASS2). No missing-sample or non-finite
AudioParam errors.

`npm run live -- tracks/external/switch-angel-sata-experiments.js` is also
green: eval ок, pattern играет, 8 sliders, slider drag 0.634 -> 0.689 ок.
The first run reported a false desync because the verifier computed
`0.634 + 0.001*55 = 0.6890000000000001` while the widget writes `0.689` back
to the code; `tools/live.mjs` now rounds the synthetic target to 6 decimals.
The previous prebake track still passes unchanged.
