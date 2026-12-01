# Switch Angel - LETS MAKE ACIDDDDD

Source: <https://www.youtube.com/watch?v=HkgV_-nJOuE> (3:34, 720p, 214 frames
at 1 fps). Recovered with `VIDEO-RECOVERY-PLAYBOOK.md`.

Files:

- `dumps/switch-angel-acidd-recovered.js` - verbatim-ish transcript of editor
  lines 1-19, original names kept, uncertainties marked;
- `tracks/external/switch-angel-acidd.js` - playable copy with her full
  prebake inlined, `m(...)` around every mini string, slider sync, and the
  broken `room()` call preserved as a comment.

## What kind of video this is

Unlike the previous two videos this is a **build-from-scratch tutorial**, not
a finished live set. There is no `setCue` and no second theme. The arrangement
is cumulative: she types one more voice every ~20-40 s. So the result is one
annotated file representing the final state, with the join time commented on
every lane.

| Stage | Video time | Frames | What joins |
|---|---|---|---|
| A | 0:00-0:42 | f001-f042 | header + `sbd!4` snare with duck on orbits 2:3:4 and `_scope()` |
| B | 0:43-1:03 | f043-f063 | acid bass: `irand(10).sub(7).seg(16)` in C minor, sawtooth, lpf 200, lpenv 2 |
| C | 1:04-1:20 | f064-f081 | `.rib(46,1)` added to the bass |
| D | 1:21-1:32 | f082-f093 | `.distort("2.2:.3")` + slider-driven `.lpenv(slider(2.224,0,8))` |
| E | 1:33-2:13 | f094-f134 | supersaw pad: detune, rel 5, beat 2/32, slow 2, fm 2, fmh 2.04 |
| F | 2:14-2:49 | f135-f170 | pulse voice: orbit 4, seg 16, dec .1, fm/fmh by `time` |
| G | 2:50-3:34 | f171-f214 | `.room(1)` then `.roomsize(6)` on the pad (room is muted - see below) |

Slider snapshot from the video: `2.224`, range 0..8, on the bass filter
envelope. The playable file also has a **second, user-added slider**
`.gain(slider(1,1,3))` on the bass lane — Vadim asked for it; it is not in the
video. `gain()` is plain amplitude/volume after the effects chain, not
distortion (the distortion is `.distort(m('2.2:.3'))` above).

## Extraction notes

- Only 19 short editor lines, but OCR consensus was still poor because most
  frames catch half-typed lines. Line 8/9 variants in the consensus belong to
  the same growing bass lane, not to different voices.
- The editor scrolls vertically around f170; lines 5-19 stay visible from
  then on. No horizontal scroll.
- Full-width frame `full03.png` was necessary: the webcam starts at x~770 and
  covers the tail of line 16 (`.orbi...`). The playable file guesses
  `.orbit(3)` because bass is on 2, pulse on 4 and the snare ducks 2:3:4.
- OCR misreads corrected by eye: `distort ("2.2):L3" )` -> `.distort("2.2:.3")`,
  `vtsync`-style noise not present here, `Ipsync` not present here. The
  slider widget covers the first argument on line 12; it reads
  `slider(2.224,0,8)`.

## Helper / API findings

Nothing in this patch needs a custom Switch Angel helper. Verified in
`node_modules/@strudel/core` and her prebake:

- stock controls: `duck` (alias of `duckorbit`), `duckattack`, `duckdepth`,
  `lpf`, `lpenv`, `lpq`, `orbit`, `rib` (alias of `ribbon`, core `pattern.mjs`),
  `distort` (drive:volume mini string), `detune`, `rel`, `beat`, `slow`,
  `fm`, `fmh`, `room`, `roomsize`, `seg`, `dec`, `scale`, `slider`;
- `time` used in line 19 is the stock signal, not `fmtime` from her prebake;
- `_scope()` and `_pianoroll()` are visualizers;
- `setCps(140/60/4)` is equivalent to 140 BPM / 4 = 35 cpm.

The full prebake is still inlined so the file matches her REPL globals; it is
not needed for these particular lanes.

## Pitfalls

1. **`room()` mutes the pad in this REPL.** `.room(1)` took the single-voice
   RMS from 0.09980 to 0.00860; `.room(.2)` and below went to 0. A longer
   measurement window (8.8 s), an analyser tap installed *before* page load,
   `dry(1)`, and explicit `.ir(m('supersaw'))` / `.ir(m('sine'))` all still
   gave 0, so this is not a sparse-hit measurement artefact. `roomsize(6)`
   alone is fine (RMS 0.126 with the rest of the chain, 0.062 in the final
   file). The playable file keeps `.roomsize(6)` and comments out only
   `.room(1)` with this explanation.
2. **`distort("2.2:.3")` needs `m(...)`** in our single-quoted files, as with
   `diode(...)` in the SATA track. `m('2.2:.3')` parses to `[2.2, 0.3]`
   (drive + volume); the bass then measures 0.15 instead of being silent.
3. **`$bass:` is a native REPL label** and works in our verifier; it is kept
   verbatim.
4. The duplicated `.s("sawtooth").lpf(200).lpenv(...)` on lines 9 and 12 is
   really in the video. Both calls stay active; the later one wins.
5. `.duck('2:3:4')` ducks orbits 2, 3 and 4, i.e. every melodic voice in this
   patch. That is what she does; do not "fix" it by moving voices.

## Verification (real strudel.cc, CDP probe)

Per-voice, one browser:

| voice | RMS |
|---|---|
| snare (`sbd!4` + duck) | 0.51112 |
| acid bass (`distort(m('2.2:.3'))`) | 0.15056 |
| supersaw pad (`roomsize(6)`, no `room`) | 0.06247 |
| pulse (`fm(time).fmh(time)`) | 0.07763 |

Full track: `EVAL ok`, pattern true, **146 haps** in 4 cycles, 197 audio node
starts, output RMS **0.63669**, 0 console errors. Sounds queried: `sbd`,
`sawtooth`, `supersaw`, `pulse`. No missing-sample or non-finite AudioParam
errors.

`npm run live -- tracks/external/switch-angel-acidd.js`: eval ок, pattern
играет, **2 sliders**. Both drag checks ok: `2.224 -> 2.664` (lpenv) and
`1 -> 1.11` (the added gain slider).
