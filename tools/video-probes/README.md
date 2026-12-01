# Video recovery probes

Persisted versions of the throwaway scripts used to unpack Switch Angel videos.
Full step-by-step instructions: `docs/VIDEO-RECOVERY-PLAYBOOK.md`.

Quick order:

```bash
./fetch_frames.sh VIDEO_ID /tmp/frames_recover
PY=/Users/vadimrumyantsev/.workbuddy-ai/binaries/python/envs/default/bin/python
"$PY" ocr_frames.py /tmp/frames_recover/frames /tmp/frames_recover/ocr
"$PY" analyze_ocr.py /tmp/frames_recover/frames/parsed.json
node validate_mini.mjs <track.js>
node probe.mjs <track.js>
node multi_probe.mjs <voice1.js> <voice2.js> ...
node long_probe.mjs <sparse1.js> <sparse2.js> ...   # ~8.8 s RMS per file
node early_probe.mjs <suspect.js>                   # tap installed pre-load
```

`fetch_frames.sh` already runs the OCR and analysis steps; the commands above
are for re-running them without another download.

Use `long_probe.mjs` when a voice is sparse and the 3.5 s RMS window in
`multi_probe.mjs` can miss the hit. Use `early_probe.mjs` when an effect reads
as silent: it installs the analyser before strudel.cc loads, so a reverb bus
created at startup cannot be a blind spot. All probes accept `CHROME_BIN` and
`PROBE_PORT` env overrides.

Keep it sequential: one ffmpeg, one OCR, one browser at a time.
