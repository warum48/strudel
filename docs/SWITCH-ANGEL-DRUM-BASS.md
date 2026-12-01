# Switch Angel - LETS F***ING MAKE DRUM AND BASS

Source: <https://www.youtube.com/watch?v=aPsq5nqvhxg> (4:28, 720p, 268 frames
at 1 fps). Recovered with `VIDEO-RECOVERY-PLAYBOOK.md`.

Files:

- `dumps/switch-angel-drum-bass-recovered.js` - verbatim-ish transcript of
  editor lines 1-24, original names kept;
- `tracks/external/switch-angel-drum-bass.js` - playable copy. Only the one
  addon this video actually uses (`rlpf`) is inlined; no full prebake.

## Stage map

Another build-from-scratch tutorial: no `setCue`, the patch grows as she types.
The playable file is the final state (f230-f268).

| Stage | Video time | Frames | What joins |
|---|---|---|---|
| A | 0:00-0:08 | f001-f008 | `register('rlpf', ...)`, gain curve, 170 BPM, title |
| B | 0:09-0:31 | f009-f031 | drum stack: snare, then hat; kick typed then commented out |
| C | 0:32-1:30 | f032-f090 | bass: supersaw + note pattern + custom `rlpf` |
| D | 1:31-2:25 | f091-f146 | vox lane: `it:3` with `berlin` scrub + `rib(13,2)` |
| E | 2:26-3:34 | f147-f214 | riser (`pulse`) joins on orbit 5 |
| F | 3:35-4:28 | f215-f268 | `.room(1).roomsize(6).dry(0)` on the vox; slider moves 0.552 -> 0.699 |

## Addon policy for this video

The line-1 definition is the **only** Switch Angel addon the patch uses:

```js
register('rlpf', (x, pat) => { return pat.lpf(pure(x).mul(12).pow(4)) })
```

`rlpf` is not in `@strudel/core` (verified by grep), so the playable file keeps
that one line. Everything else is stock: `setGainCurve`, `setCpm`, `berlin`,
`time`, `rand`, `rib`, `scrub`, `delaytime`, `room`, `roomsize`, `dry`, `_scope`.

## Pitfalls

1. **`it:3` is silent in the stock REPL.** It queries the name but starts zero
   audio nodes, so the vox lane measured RMS 0 even before any reverb. Loading
   one real ctvox wav under the original name fixes it:
   `await samples({ it: '.../ctvox/12_ctvox.wav' })`. This is a sample, not an
   addon function; the original `s(m('it:3'))` line stays unchanged.
2. **The reverb here is fine.** Unlike the supersaw pad in `switch-angel-acidd.js`,
   the loaded `it` sample with `.room(1).roomsize(6).dry(0)` measured RMS
   **0.07949** in a long-window probe. No reverb substitution was needed.
   Lesson: re-run the bisect with the real sample before blaming `room()`.
3. The kick line is commented out in the video from f160 onward; it stays a
   comment. The `// .rib(0,1/4)` on the drum stack is also a comment.
4. Line 16 changed mid-video from `s("pulse!8")...fmh(t)` to
   `s("pulse!16")...fmh(time).orbit(5)`; the final form is in the playable file.
5. Slider snapshot is the final `0.699`; OCR also saw `0.552` earlier.

## Verification (real strudel.cc, CDP probe)

Per voice, one browser, 8.8 s RMS window:

| voice | RMS |
|---|---|
| drums (`sd:2` + `hh:4!8`, orbit 2) | 0.24243 |
| bass (supersaw + custom `rlpf`) | 0.13466 |
| riser (`pulse!16`, orbit 5) | 0.09147 |
| vox (`it:3` + reverb, orbit 4) | 0.07949 |

Full track: `EVAL ok`, pattern true, **168 haps** in 4 cycles, 198 audio node
starts, output RMS **0.20968**, 0 console errors. Sounds queried: `sd`, `hh`,
`supersaw`, `pulse`, `it`. No missing-sample or non-finite AudioParam errors.

`npm run live -- tracks/external/switch-angel-drum-bass.js`: eval ок, pattern
играет, 1 slider, drag `0.699 -> 0.754` ок.
