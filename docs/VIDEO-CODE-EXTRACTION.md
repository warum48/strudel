# Recovering live-coded patches from YouTube videos

**Start here for the full repeatable workflow:
`docs/VIDEO-RECOVERY-PLAYBOOK.md`.** It contains the persisted scripts in
`tools/video-probes/`, exact commands, verification protocol and the complete
pitfall list. This file is the original, more narrative account.

Workflow used for `dumps/switch-angel-i-will-destroy-your-reality-recovered.js`
(source: <https://www.youtube.com/watch?v=B6wjd8aqmyI>). Keep it light — do not run
frame batches in parallel while Vadim is using the machine.

## 1. Tools (isolated, nothing installed globally)

```bash
PY=/Users/vadimrumyantsev/.workbuddy-ai/binaries/python/envs/default/bin
$PY/pip install yt-dlp imageio-ffmpeg
```

`imageio-ffmpeg` gives a private ffmpeg binary:

```bash
$PY/python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'
```

For OCR, a ~25-line Swift helper using Apple's Vision framework is enough
(`swiftc -O ocr.swift -o /tmp/ocr`). `VNRecognizeTextRequest` with
`recognitionLevel = .accurate`, `usesLanguageCorrection = false` prints each
observation as `y x<TAB>text`; group observations with `|y1-y2| < 0.012`, take
the token at `x < 0.06` as the editor line number, and the rest as the line.

## 2. Get the video

```bash
$PY/python - <<'PY'
import yt_dlp
opts = {'format': 'worstvideo[height>=720]/bestvideo',
        'outtmpl': '/tmp/video.%(ext)s', 'noplaylist': True}
with yt_dlp.YoutubeDL(opts) as ydl:
    ydl.extract_info('https://www.youtube.com/watch?v=VIDEO_ID', download=True)
PY
```

The watch page's `ytInitialPlayerResponse` may list formats with **no `url` and
no `signatureCipher`**. That is normal; yt-dlp's `visionos` player client still
resolves them. The downloaded stream is often MPEG-TS inside `.mp4`.

## 3. Frames — do this conservatively

Start with one thumbnail and a 20-second contact sheet. Only if code is present,
extract **one frame per second** of the editor area:

```bash
FF=$($PY/python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')
"$FF" -hide_banner -loglevel error -i /tmp/video.mp4 \
  -vf "fps=1,crop=800:720:0:0,scale=1600:1440" -y /tmp/frames/f%03d.png
for f in /tmp/frames/f*.png; do /tmp/ocr "$f" > "${f%.png}.txt"; done
```

**Important corrections from the first pass:**

- Crop **at least 800 px wide**. A 660 px crop silently cut the right end of
  `cue(...)`, which made a hidden tail look shorter than it was.
- Seek accuracy: on this HLS/TS file `-ss 100 -i file` landed on the wrong
  musical section. Sequential `fps=1` extraction gave consistent frame indices.
  Use the extracted PNGs as the reference, not a fresh seek into the video.
- Read the OCR output per line number across all frames and vote on the most
  frequent variant; then **look at the image** for the few lines where OCR and
  syntax disagree.

## 4. Overlays and scrolling are the real limit

A live-coding stream is not a clean screen capture. In this video:

- the webcam occupies the top-right corner;
- a **fixed patron list** covers roughly `x >= 790, y = 360..690` for the whole
  video. Line 66's closing quotes/parenthesis are behind it forever;
- the editor scrolls between two positions only (about lines 24–47 and 49–67).
  It never scrolls far enough to move that tail into a visible area;
- line 67 exists but is empty.

So: distinguish *not captured* from *not visible*. If text ends at an overlay
edge in **every** frame, it cannot be recovered — mark it and supply a working
substitute in the runnable copy.

## 5. OCR misreads seen in practice

| On screen | OCR produced |
|---|---|
| `acidenv`, `wtenv` | `acidenu`, `wtenu` |
| `11\|3`, `f1!16` | `1113`, `f1:16` |
| `wt_comp`, `jt:1` | `wt comp`, `ft:U` |

Cross-check every unusual function name against `refs/strudel/strudelmarket/`
before deciding it is a custom helper. `wtenv`, `rib`, `seg`, `_scope`,
`_pianoroll`, `dist`, `coarse`, `scrub`, `fit`, `duckdepth` work in stock
strudel.cc. `acidenv`, `o` and `pk` are **registered locally** by some market
patches (`register('acidenv', ...)`, `register('o', ...)`) and are NOT in stock
strudel.cc — the live REPL fails with `acidenv is not a function`.

### The real source: Switch Angel's prebake

Many "unclear helpers" are **not Strudel at all**. Switch Angel publishes a
custom prelude:

- repo: <https://github.com/switchangel/strudel-scripts>
- local copy: `refs/strudel/github/switchangel/strudel-scripts/prebake.strudel`
  (1341 lines, 34 KB)
- README: *"to use these custom functions, load them in the strudel editor, or
  upload the .strudel file into the strudel settings prebake section."*

That explains why the video starts at editor line 24: lines 1–23 are the
prelude, prebaked in settings and therefore never on screen. Confirmed helpers
from that file include `acidenv`, `o`, `dly`, `grab`, `fmtime`, `pk`, `cue`,
`setCue`, `sc`, `oncue`, plus `Pattern.prototype.cue`. Samples such as `wt_comp`,
`jt`, `dbd`, `dsd` are likewise her own sample setup, not Dirt defaults — they
are absent from the prebake and must be loaded separately in Strudel settings.

Real definitions worth knowing:

```js
register('acidenv', (x, pat) => pat.lpf(100)
  .lpenv(x * 9).lps(.2).lpd(.12).lpq(2))

register('o', (orbit, pat) => pat.orbit(orbit)) // plus mute/solo orbit logic
register('dly', (amt, x) => {
  amt = reify(amt)
  return x.delay(amt.mul(.8)).delayfeedback(amt.pow(2)).mask(amt.floor().inv())
})
window.pk = (...args) => pick(args, args.length > 2 ? args.pop() : 0)
window.cue = (...inp) => pick(inp, window.CUE)
window.setCue = (cue) => { window.CUE = reify(cue) }
```

Gotcha: `cue('0','1',pattern)` with the default `setCue(0)` returns `'0'`
(pick by `window.CUE`), so `pk(a, b, cue(...))` receives a **constant** control
and only layer `a` ever sounds. To hear both layers at once use
`$: stack(a, b)`; for alternation pass the pattern directly:
`$: pk(a, b, m('<0 1 [0 1] 0>'))`.

Another silence trap: `.duck('3:4:6')` ducks orbits **3, 4 and 6**, so a lead on
`.o(4)` can be in the pattern and still be inaudible under the break. Her
prebake provides `soloOrbit(4)` for exactly this: other lanes use `.o(n)` and get
hushed, a lane using `.orbit(4)` directly survives. A one-voice file is the
simplest proof: `tracks/external/switch-angel-lead-only.js` (64 note haps in 4
cycles, zero console errors).

For a stock-strudel.cc runnable copy, inline core-only equivalents and keep
the original lines as comments; with the prebake loaded, the original calls
become valid. Unknown names should be **commented out, not deleted**.

### Not every odd name is from the prebake

`wtdepth` and `transient` are **stock controls** — see
`node_modules/@strudel/core/controls.mjs` (`registerControl('wtdepth')`,
`registerControl(['transient', 'transsustain'])`). `asym` is a core distortion
function (`_distortWithAlg('asym')` in `pattern.mjs`) which her prebake calls as
a method. Search `node_modules/@strudel/core/`, not just the music `refs/`,
before calling something a performer helper.

Three runnable versions now exist:

- `dumps/...-recovered.js` — verbatim transcript;
- `tracks/external/...-recovered.js` — no prebake, helpers inlined, plays clean;
- `tracks/external/...-prebake.js` — inlines her whole prebake, original helper
  call sites active, plays clean (`npm run live -- <file>`: eval ок, pattern
  играет, 4 sliders, slider ок).

A stray `)` is not automatically an OCR error: in this patch line 34 opens
`note(` and line 35's trailing `))` closes both `.rib(` and `note(`.

## 6. Make it runnable

Keep a recovered dump verbatim-ish, and put the playable version next to it:

1. fix obvious API names (`acidenu` → `acidenv`, `wtenu` → `wtenv`);
2. fix the extra `)` after `.fast(2)` — the visible line had
   `.fast(2)).duck(...)`, the extra `)` has no opener;
3. replace missing samples with ones known to exist (e.g. `wt_comp` → `wt_digital`);
4. replace/comment helpers absent from stock strudel.cc, keeping the original
   line as a comment;
5. complete hidden lines with a minimal, syntactically valid guess;
6. wrap mini-notation strings in `m(...)` per `AGENTS.md`;
7. if the file has sliders, paste the thumb-sync block from `docs/slider-bug.md`
   so `npm run live` reports `ок` instead of `РАССИНХРОН`.

## 7. Prove it in the real REPL

```bash
cd ~/"Local Docs"/strudel
npm run live -- dumps/<file>.js
```

This opens one headless Chromium against `https://strudel.cc/`, evaluates the
file and reports `eval`, `паттерн` and slider count. `npm run verify` runs the
node engine and **does not** prove browser behaviour. Never `await`
`window.strudelMirror.evaluate()` — fire and forget.

**`паттерн: играет` only means the scheduler has a pattern.** It does not mean
you can hear anything. A file with three missing samples still passed that
check while the real browser printed `sound jt not found` and produced silence.
For a real check, also capture `Runtime.consoleAPICalled` errors over CDP and
query the scheduled haps:

```js
const h = window.strudelMirror.repl.scheduler.pattern.queryArc(0, 4)
// count, unique x.value.s, and note-bearing haps must all be non-empty
```

Green result for the prebake version: 272 haps in 4 cycles, sounds
`amen, pulse, top, hh, sine, sawtooth`, 72 note haps, **0 console errors**.

### Measure the output, not just the haps

The lead voice produced 64 note haps and started WebAudio nodes but measured
**RMS 0.00000** at the destination: `.dist('4:.47')` from the original line
silenced it in the stock REPL (a milder `dist('2:.9')` did too). Removing that
one call raised RMS to ~0.28. An A/B file with no effects
(`tracks/external/switch-angel-lead-dry.js`) measured 0.27, which is what
proved the problem was the effects chain and not the audio output. The probe
at `/tmp/probe.mjs` patches `AudioNode.connect` to tap an `AnalyserNode` on the
destination and prints max RMS — use it whenever "играет" and "слышно" diverge.

Per-voice check with `/tmp/multi_probe.mjs` (one browser, six files in a row):

| voice | RMS |
|---|---|
| bass | 0.18 |
| ld | 0.30 |
| break (`amen`) | **0.00** |
| pulse | 0.08 |
| hat | 0.16 |
| vox | 0.19 |

`amen` and `break` are not loaded in stock strudel.cc at all (plain
`s('amen*4')` measured 0.00, while `bd`, `sd`, `sbd`, `hh` measured 0.08–0.95).
Replaced the break voice with `sbd`: single voice RMS 0.89, full track 0.53.
Do not assume a sample name from a video exists locally — measure it.
Same story with `top`: it exists in one REPL build and is missing in another,
producing `sound top not found`. Use `hh:12` instead. `.asym(1)` can pass
`undefined` as the volume argument to the core distortion and trigger
`Failed to set the 'value' property on 'AudioParam': non-finite`; drop it or
pass both arguments. After removing both, the full track measured RMS 0.63,
268 haps, 0 console errors.

Afterwards check that no browser/ffmpeg process is left behind:

```bash
pgrep -fl 'ffmpeg|yt-dlp|chrome-headless' || true
```

## 8. Second video: SATA Experiments

The same workflow was applied to
<https://www.youtube.com/watch?v=6Dg7LFvZRko> (508 s, 720p). See
`docs/SWITCH-ANGEL-SATA-EXPERIMENTS.md` for the stage map, the per-voice RMS
table and the new pitfalls found there: a stray `>` in an OCR'd mini-string,
a rest-only `.beat(...)` that schedules zero haps, `.diode(...)` silencing two
voices without any console error, and `vtsync` not existing in this build.
That patch is one arrangement with `setCue` switching a second bass in and
out, so it lives in one annotated file rather than one file per stage.
