# Switch Angel - tech sketch (2:17 state)

Source: <https://www.youtube.com/watch?v=55Hs-qSA5XU> (3:06, 720p, 186 frames
at 1 fps). Recovered with `VIDEO-RECOVERY-PLAYBOOK.md`.

Files:

- `dumps/switch-angel-tech-sketch-recovered.js` - verbatim-ish transcript of
  editor lines 5-31 at 2:17, original names kept;
- `tracks/external/switch-angel-tech-sketch.js` - playable copy. **No Switch
  Angel addon functions**: every name is stock Strudel. Two of her break
  samples are loaded from her public repo under the original names.

## Why 2:17

The user picked the good state at 2:17 (frame f138) as the basis. At f001 most
lanes are prefixed with `_` (muted); from ~f100-f160 they are unmuted; at
f180 (~3:00) they are muted again and `ghostTrain` changes `square` -> `sine`.
The playable file is the f138 state, not the final frame.

| Stage | Video time | Frames | State |
|---|---|---|---|
| A | 0:00-1:39 | f001-f099 | most lanes muted, only Kalimba active |
| B | 1:40-2:16 | f100-f137 | lanes unmuted one by one, pluck/ghostTrain edited |
| C | 2:17-2:50 | f138-f170 | **all six voices active - chosen basis** |
| D | 2:51-3:06 | f171-f186 | lanes muted again, ghostTrain square -> sine |

## Addon policy

No `register(...)`, no prebake. Checked against `node_modules/@strudel/core`:
`cosine`, `sine`, `rand`, `jux`, `rev`, `superimpose`, `rarely`, `fit`,
`slice`, `pattack`, `fmenv`, `fmwave`, `cutoff`, `lpenv`, `penv`, `superimpose`
are all core. The only non-stock things are the two samples, loaded with
`await samples({ amen: ..., apache: ... })` from `switchangel/breaks`.

## Pitfalls

1. **`const Mel2` on line 5 is permanently clipped** by the sticky
   "stop update share learn" bar; OCR never saw it. Magnified glyphs look
   like `<0 2 -2@2 -1@2 3@2>`, which is the marked guess in both files. If the
   melody sounds off, this is the value to tweak.
2. **Negative slider values break the widget.** The video has
   `slider(-0.418)` and `slider(-0.194,0,1)`. In strudel.cc the widget clamps
   them to 0, writes `0` into the code and reports a desync. Giving an explicit
   negative range does not help. The playable copy uses positive sliders with
   `.mul(-1)`: `.fm(slider(0.418).mul(-1))` and
   `.fmh(slider(0.194,0,1).mul(-1))`. Both drag checks are ok.
3. **`subBass` has no `$` in the video**, so it is only a JS label and is not
   scheduled. The playable file uses `$subBass:` so the bass actually sounds.
4. `amen` and `apache` are not in the stock REPL; the original names are
   loaded from her `breaks` repo (files 10 and 11). With them, the
   `slice(16,"4 5 6 7")` and `hpf(200)` call sites stay active.
5. `.room(1)` here is fine (pluck uses `saw`, Kalimba uses `supersaw` but with
   a different chain than the ACIDDD pad). Both voices measured audible.

## Verification (real strudel.cc, CDP probe)

Per voice, one browser, 8.8 s RMS window:

| voice | RMS |
|---|---|
| amenBreak (her break, sliced) | 0.18775 |
| apacheBreak (her break, hpf) | 0.19987 |
| subBass (supersaw + distort(1)) | 0.20801 |
| pluck (saw, room, lpenv) | 0.11383 |
| Kalimba (supersaw, rarely(jux(rev))) | 0.03925 |
| ghostTrain (square, FM with sliders) | 0.25712 |

Full track: `EVAL ok`, pattern true, **97 haps** in 4 cycles, 89 audio node
starts, output RMS **0.39095**, 0 console errors. Sounds queried: `amen`,
`apache`, `supersaw`, `saw`, `square`. No missing-sample or non-finite
AudioParam errors.

`npm run live -- tracks/external/switch-angel-tech-sketch.js`: eval ок,
pattern играет, 2 sliders visible, drag `0.418 -> 0.473` ок.
