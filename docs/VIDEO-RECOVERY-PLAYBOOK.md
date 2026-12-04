# Video-to-Track: repeatable recovery playbook

This is the complete, copy-paste workflow used for the five Switch Angel videos
(`B6wjd8aqmyI`, `6Dg7LFvZRko`, `HkgV_-nJOuE`, `aPsq5nqvhxg` and `55Hs-qSA5XU`).
It exists so the next agent can redo the job
without rediscovering the traps. Everything needed is in this repo; nothing
important lives only in `/tmp`.

**Ground rules**

- Keep the machine light: one download, one ffmpeg pass, one OCR process, one
  browser at a time. Vadim works on the same machine.
- Never `npm install` globally. The isolated Python env already has `yt-dlp`
  and `imageio-ffmpeg`; use its absolute interpreter.
- All user-visible text stays English; code comments English; chat Russian.
- Mini-notation strings in tracks **must** go through `m(...)` (AGENTS.md).
  The strudel.cc transpiler auto-wraps only double-quoted strings; our files
  use single quotes, so we wrap explicitly.

## 0. Paths and tools

```bash
ROOT="/Users/vadimrumyantsev/Local Docs/strudel"
PY=/Users/vadimrumyantsev/.workbuddy-ai/binaries/python/envs/default/bin/python
NODE=/Users/vadimrumyantsev/.workbuddy-ai/binaries/node/versions/22.22.2-2/bin/node
PROBES="$ROOT/tools/video-probes"
```

Repo tooling (all committed, no `/tmp` dependency):

| Script | Purpose |
|---|---|
| `tools/video-probes/fetch_frames.sh` | yt-dlp download + contact sheet + 1 fps cropped frames + OCR + analysis |
| `tools/video-probes/fetch_section_frames.sh` | same, but for a bounded `START..END` range; frame `f001` = `START` |
| `tools/video-probes/ocr.swift` | Apple Vision OCR helper; prints `y x<TAB>text` |
| `tools/video-probes/ocr_frames.py` | groups OCR observations into editor line numbers -> `parsed.json` |
| `tools/video-probes/analyze_ocr.py` | votes per line, prints stage markers and line presence |
| `tools/video-probes/validate_mini.mjs` | parses every `m('...')` string with the real mini parser |
| `tools/video-probes/probe.mjs` | one track in real strudel.cc: eval, haps, sounds, node starts, RMS, console errors |
| `tools/video-probes/multi_probe.mjs` | several one-voice files in one browser, RMS per voice |
| `tools/video-probes/long_probe.mjs` | same, ~8.8 s RMS window for sparse voices |
| `tools/video-probes/early_probe.mjs` | audio tap installed before page load, for effects that read as silent |
| `tools/live.mjs` | project `npm run live` check, including slider thumb sync |

If the isolated env is missing packages (only then):

```bash
/Users/vadimrumyantsev/.workbuddy-ai/binaries/python/envs/default/bin/pip install yt-dlp imageio-ffmpeg
```

`fetch_frames.sh` compiles `ocr.swift` with `swiftc` on first run. Requires
macOS Command Line Tools.

## 1. Download and look before extracting everything

```bash
cd "$ROOT"
"$PROBES/fetch_frames.sh" VIDEO_ID /tmp/frames_recover
```

The script:

1. downloads `worstvideo[height>=720]/bestvideo` with yt-dlp (HLS often lands
   in an `.mp4` container holding MPEG-TS — normal);
2. makes `/tmp/frames_recover/contact.png` (one frame per 30 s, editor crop);
3. extracts `/tmp/frames_recover/frames/fNNN.png` (one frame per second,
   `crop=850:720:0:0`, scaled 2x for OCR);
4. compiles the OCR helper, runs OCR on every frame, writes
   `frames/fNNN.txt` and `frames/parsed.json`;
5. prints line consensus and stage markers.

**Look at `contact.png` first.** If the editor is not in the top-left crop, stop
and change `CROP_W/CROP_H` in the script (never use a width below 800 — a 660 px
crop once hid the tail of `cue(...)`). The second video was 1280x720 with the
editor on the left and webcam from x~830; crop 850 worked but long lines were
still covered.

For a long stream, use `fetch_section_frames.sh VIDEO_ID START END OUT_DIR`
instead. It passes `--download-sections` to yt-dlp, but yt-dlp only honours
that when an executable named `ffmpeg` is on `PATH`. The script symlinks the
isolated `imageio-ffmpeg` binary into `OUT_DIR/bin` itself. Without that,
yt-dlp silently downloads the whole video and the frame numbers are offset by
the stream start.

Before downloading, ask for chapters — they are a cheap map of where the
material actually changes:

```bash
python -m yt_dlp --dump-single-json --skip-download URL \
  | python -c 'import json,sys; d=json.load(sys.stdin); print(d["duration"]); [print(c["start_time"], c["title"]) for c in d.get("chapters", [])]'
```

For portrait videos with the webcam on top and the editor below (e.g. DJ_Dave,
480x854), `fetch_section_frames.sh` crops from `0:0` and wastes half the frame.
Download the chapter, then make a second ffmpeg pass with a vertical offset:

```bash
ffmpeg -i video.mp4 -vf 'fps=1,crop=480:494:0:360,scale=960:988' -q:v 2 code/c%02d.jpg
```

That keeps the code readable at 1 fps without blowing up `/tmp` with full-size
PNGs. Clean the segment directories as soon as the code has been transcribed.

**Do not seek** into the downloaded HLS/TS file with `-ss`: it lands on the
wrong musical section. Use the sequential `fNNN.png` frames as the reference;
`f001` is second 0 of the stream.

The OCR step takes ~6 minutes for 508 frames. Run it in one background task
and wait; do not start a second OCR batch.

## 2. Read the recovered code

`analyze_ocr.py` output has three blocks:

- **LINE CONSENSUS** — most frequent OCR variant per editor line number;
- **KEY LINE TIMELINE** — values of `setCue` (line 5 by default), i.e. the
  arrangement/stage changes;
- **VOICE LINE PRESENCE** — first/last frame for each line >= 60, showing when
  a voice appeared on screen.

Then open representative frames with an image reader (f001 top, f150 middle,
f360 long-lines, f449 lower-middle, f508 bottom) and correct the consensus by
eye. Known OCR misreads:

| On screen | OCR produced |
|---|---|
| `acidenv`, `wtenv` | `acidenu`, `wtenu` |
| `wtsync` | `vtsync`, `wtsync` with cursor -> `wtsync (12` |
| `11\|3`, `f1!16` | `1113`, `f1:16` |
| `.o(`, `.sb` | `0(`, `,sb` |
| `lpsync`, `jglitch`, `VOX` | `Ipsync`, `figlitch`, `UOX` |
| `setCue(1)` + cursor | `setCue (12` (not the value 12) |

Overlay limits: a fixed webcam/patron panel can hide line tails in **every**
frame. If text always ends at the same x, it is not recoverable — mark it and
supply a minimal, syntactically valid guess. Distinguish *not captured* from
*not visible*.

## 3. Find the real helpers and samples before writing fallbacks

Never label an unknown name "unclear helper" without searching:

```bash
cd "$ROOT"
grep -R "register('NAME'\|window.NAME\|Pattern.prototype.NAME" \
  node_modules/@strudel refs/strudel/github/switchangel/strudel-scripts/prebake.strudel
```

- Switch Angel's prebake:
  <https://github.com/switchangel/strudel-scripts>, local copy
  `refs/strudel/github/switchangel/strudel-scripts/prebake.strudel`. Inline it
  verbatim in the playable track; that is what makes `acidenv`, `o`, `dly`,
  `pk`, `cue`, `setCue`, `sc`, `pg`, `flood`, `sb`, `grab`, `ifit`, `sf`,
  `glide` behave like her setup.
- Core controls such as `wtdepth`, `transient`, `wtsync`, `lpsync`, `lpd`,
  `lpq`, `lpskew`, `fmh`, `room`, `roomsize`, `phaser`, `delaysync`, `scrub`,
  `beat`, `diode` are in `node_modules/@strudel/core` — not custom helpers.
- Her public sample banks are on GitHub. Discover them with:

```bash
curl -sL https://api.github.com/users/switchangel/repos | grep '"name"'
curl -sL https://raw.githubusercontent.com/switchangel/pad/main/strudel.json
curl -sL https://raw.githubusercontent.com/switchangel/breaks/main/strudel.json
curl -sL https://raw.githubusercontent.com/switchangel/beginningtrance/main/strudel.json
```

Known maps: `pad` -> `swpad` wavs, `breaks` -> `breaks`, `beginningtrance` ->
`ctvox`. To keep the original call sites alive, load one file per name in the
track itself:

```js
await samples({
  pad: 'https://raw.githubusercontent.com/switchangel/pad/main/12_switch_angel_pad.wav',
  v_lain: 'https://raw.githubusercontent.com/switchangel/beginningtrance/main/ctvox/10_ctvox.wav',
  jglitch: 'https://raw.githubusercontent.com/switchangel/breaks/main/10_break.wav',
})
```

Names that exist in the REPL but start zero audio nodes in our build (no public
bank): `cbd`, `csd`, `cch`, `top`, `wt_ana`, `amen`, `break`. Use stock
fallbacks (`bd`, `sd`, `hh`, `hh:12`, `sawtooth`, `sbd`) and keep the original
as a comment. A comma fallback like `s('top:12,hh:12')` still queries `top` —
remove the missing name completely.

## 4. Write two files

1. `dumps/<video>-recovered.js` — verbatim-ish transcript. Keep original names,
   original `//` comments, and document every substitution/uncertainty at the
   top. This file is not meant to be runnable.
2. `tracks/external/<video>.js` — playable copy:
   - inline **only the addons the patch actually uses**. Older videos needed
     the full prebake; `aPsq5nqvhxg` needed only `rlpf`; `55Hs-qSA5XU` needed
     none. Check every name against core before inlining anything;
   - keep every original call site active where possible; commented-out lines
     must say why;
   - `m(...)` around **every** mini string;
   - stage timeline in the header, with exact cue changes and timestamps;
   - slider sync block from `docs/slider-bug.md` if the track has sliders;
   - hard reload is required in the browser because prebake globals persist.

Stage decision: if the patch is one arrangement with cue/section changes, keep
**one file** with detailed comments. Only split into separate files when it is
a genuinely different song/theme. In both recovered videos it was one patch.

Validate before opening a browser:

```bash
cd "$ROOT"
"$NODE" tools/video-probes/validate_mini.mjs tracks/external/<video>.js
"$NODE" --check tracks/external/<video>.js
npm run live -- tracks/external/<video>.js
```

`npm run live` proves eval + scheduler + slider widgets. It does **not** prove
that sound is audible.

## 5. Prove it in the real REPL

One file, one browser, no parallel runs:

```bash
"$NODE" "$PROBES/probe.mjs" tracks/external/<video>.js
```

It prints:

- `EVAL` / `PATTERN` — transpile and scheduler state;
- `HAPS 0..4` — count, unique `s` values, note-bearing haps;
- `AUDIO NODE STARTS` — oscillator/buffer sources actually started;
- `OUTPUT RMS` — analyser tapped on `AudioDestinationNode`;
- `CONSOLE ERRORS` — deduplicated browser errors.

A healthy track has nonzero haps, nonzero node starts, RMS roughly 0.05-1.0 and
zero console errors. **`паттерн: играет` with RMS 0 means silence**, not success.
`no analyser` means nothing reached the destination.

For every voice, create one-file-per-voice variants (full prebake + preamble +
one `$:` lane, `setCue(1)` for cue-gated lanes) and run them in **one** browser:

```bash
"$NODE" "$PROBES/multi_probe.mjs" /tmp/voices/kick.js /tmp/voices/bass.js ...
```

When a voice is silent, bisect its effects chain by deleting one call at a time
and re-probing. Documented silence causes:

| Cause | Symptom | Fix |
|---|---|---|
| `.dist(...)` / bare-string `.diode('2.5:.4')` | many nodes, RMS 0, no errors | use `m('2.5:.4')` (drive + volume), or omit distortion |
| rest-only mini string like `0,<- - - 5>,8` | zero haps | use a pattern with actual values, e.g. `0,<5 8>,5` |
| `dly(slider(1))` | zero haps/voice | `mask(floor(1).inv())` kills it; use <1 or core `.delay()` |
| `dly(slider(0))` | non-finite AudioParam | `floor(0).inv()` = Infinity |
| `.asym(1)` with missing sample | non-finite AudioParam | drop it or pass both args |
| huge `.sf(16,8)` | no slices in first 4 cycles | `.sf(2,8)` keeps the helper audible |
| own samples quiet | tiny RMS | optional trailing gain; on the SATA pad Vadim preferred gain 1 over 4 - quiet but not intrusive |
| `duck('3:4:6')` | orbit 4 suppressed | move the lead out of the ducked orbits or use `soloOrbit` |
| `cue('0','1',p)` with `setCue(0)` | constant `'0'`, second layer never plays | `$: stack(a,b)` or `pk(a,b,m('<0 1>'))` |
| `.room(x)` with x >= .1 on the ACIDDD pad | voice RMS 0, no errors | keep native `.roomsize(6)`, comment out `.room(1)`; `dry(1)` and explicit `.ir()` did not help |
| sparse voice, short RMS window | RMS 0 even when audible | use `long_probe.mjs` (8.8 s window) before concluding it is silent |
| suspected probe blind spot | RMS 0 only with late tap | use `early_probe.mjs`; it patches `AudioNode.connect` before strudel.cc loads |
| missing custom sample (`it`, `amen`, `apache`) | name queried but zero audio nodes | `await samples({ name: 'https://raw.githubusercontent.com/switchangel/...' })` under the original name |
| negative slider value | widget writes `0` into the code, desync | use positive `slider(x)` plus `.mul(-1)`; an explicit negative min/max does not help |
| line hidden by a sticky page header | OCR never sees it | mark as a guess in both dump and track; do not invent certainty |

Re-check the full track and stage B (`setCue(1)`) after every fix. A false
slider desync from `npm run live` was a verifier float artifact
(`0.634 + 0.001*55 = 0.6890000000000001`); `tools/live.mjs` now rounds the
synthetic target to 6 decimals.

## 6. Record everything

- Update `docs/VIDEO-CODE-EXTRACTION.md` (generic method) and create/update a
  per-video doc like `docs/SWITCH-ANGEL-SATA-EXPERIMENTS.md` with stage table,
  OCR limits, per-voice RMS and every pitfall.
- Append a short note to `.workbuddy-ai/memory/YYYY-MM-DD.md`.
- Clean large temp artifacts only after verification:

```bash
rm -rf /tmp/frames_recover        # or the video-specific OUT dir
pgrep -fl 'ffmpeg|yt-dlp|chrome-headless' || true
```

No commits or pushes unless Vadim explicitly asks.

## 7. Known-good results to compare against

All files below live in `tracks/refs/`.

| Track | Stage A/C | Stage B | Errors |
|---|---|---|---|
| `switch-angel-destroy-your-reality-prebake.js` | 268 haps, RMS 0.63 | - | 0 |
| `switch-angel-sata-experiments.js` | 222 haps, RMS 0.67 | 286 haps, RMS 0.61 | 0 |
| `switch-angel-acidd.js` | 146 haps, RMS 0.61 | - (no cues, cumulative build) | 0 |
| `switch-angel-drum-bass.js` | 168 haps, RMS 0.21 | - (cumulative build) | 0 |
| `switch-angel-tech-sketch.js` | 97 haps, RMS 0.39 | - (2:17 state, all six voices) | 0 |

Both pass `npm run live` with slider sync `ок`.
