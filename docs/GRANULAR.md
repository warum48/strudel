# Granular and sliced-sample instruments

Practical reference for `s(...).striate(...)` / `s(...).chop(...)` lanes and the
TONE waveform canvas (`web/grain-viz.js`). This is the note to read before
building a new granular instrument.

## 1. What a granular lane is

A minimal lane:

```js
$: s('rilke')
  .begin(voice.grain.begin).end(voice.grain.end)
  .striate(voice.grain.slices)
  .slow(voice.grain.scan)
  .fast(voice.grain.density)
  .speed(voice.grain.speed)
  .clip(voice.grain.clip)
  .gain(voice.grain.vol.mul(autoAt('voice.grain.vol')).mul(tlOr('voxGrain')))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
```

It produces many short sample events from one buffer. Four different
“durations” meet here, and confusing them is the root of most visual/audio
mismatches:

| Name | Meaning |
|---|---|
| **sample duration `D`** | the decoded buffer length, e.g. `4.6s` |
| **slice width `S`** | `(end - begin) * D` in seconds — one cell of the waveform |
| **event duration `E`** | `hap.duration / cps` seconds — when the scheduler stops the source |
| **heard span `H`** | which part of the sample is actually audible for that event |

## 2. Slice cutting: `striate`, `chop`, `slice`

### `striate(n)`

```js
s('rilke').striate(32)
```

- creates `n` equal slices: `begin = i/n`, `end = (i+1)/n`;
- plays them progressively (`0, 1, 2, …`) and speeds the pattern up by `n`;
- **overwrites** an existing `begin/end` on the lane. If you write
  `.begin(.2).end(.8).striate(32)`, the `striate` slice objects win. That is a
  common surprise: the `begin/end` knobs look active but the audio uses 0…1
  slices.
- one slice event before `slow/fast` has duration `1/n` cycle.

For a **windowed** granular cloud use `chop` instead:

```js
s('rilke')
  .begin(0.2).end(0.8)   // this window is preserved
  .chop(32)              // slices are mapped into 0.2…0.8
```

`chop(n)` has a merge step: an existing `begin/end` window is scaled into the
slice objects, so the window really restricts the sample.

### `slice(n, pattern)`

```js
s('breaks165').slice(8, m('0 1 <2 2*2> 3 [4 0] 5 6 7'))
```

Selects slices by a pattern. Like `striate`, it sets `begin/end`; it does not
merge a surrounding window. Use it when you want to *choose* slice order rather
than play 0…n-1.

## 3. Event duration: `slow(scan)`, `fast(density)`

`striate(n)` alone gives `1/n` cycle per slice. After that:

```text
scan(10) + fast(2.7)
  slice event = (10 / n) / 2.7 cycles
```

At `cps` cycles per second:

```text
E = ((scan / n) / density) / cps
```

Example with `n=55`, `scan=10`, `density=2.7`:

- slice width in the sample: `4.6 / 55 ≈ 0.084s`;
- event duration: `(10 / 55 / 2.7) / 1.8 ≈ 0.149s`.

So the event is already longer than the slice — before `clip` enters.

## 4. `clip` — the one that causes the “heard more than highlighted” bug

`hap.duration` is not always `whole.duration`:

```js
// Hap getter
get duration() {
  let d = typeof value.duration === 'number'
    ? value.duration
    : whole.end.sub(whole.begin)
  if (typeof value.clip === 'number') d = d.mul(value.clip)
  return d
}
```

The sample trigger then does:

- if `clip`, `loop`, and `release` are all absent:
  `source.stop = start + sliceDuration` — exactly one slice;
- if **any** of `clip`, `loop`, `release` is present:
  `source.stop = start + hap.duration / cps` — the event duration, which can be
  longer or shorter than the slice.

Consequences:

- `.clip(1)` is still “clip is present”. The source plays the whole event
  duration, not the slice, and can run past `end` into neighbouring cells.
- `.clip(0.2)` scales the event down: the grain gets shorter.
- `.clip(2)` stretches it: the grain covers more of the sample.
- `.release(...)` and `.loop(...)` have the same “do not cut at slice end”
  effect.
- If you want **exactly one slice**, omit `clip`, `loop`, and `release`.
- If you want **overlapping smears**, `clip` is the control; the canvas draws the
  wider heard span on purpose.

The TONE canvas therefore uses `hap.duration` (already clip-scaled) for active
heads and for the heard fill. It does not use `whole.duration` for that.

## 5. `speed`, reverse, and `rev`

- `speed` is playback rate. A slower speed makes the slice take longer;
  `speed 2` covers twice the sample in the same event time.
- Negative `speed` reverses the sample buffer. The visual uses `abs(speed)` and
  should be treated as approximate for reverse playback.
- `.rev()` and `sometimesBy(revProb, x => x.rev())` reverse the **slice order**,
  not the sample direction. The haps simply arrive in a different order.
- To reverse the sample itself, use a negative `.speed(...)` (or a negative
  multiplier), not `.rev()`.

The heard span formula the canvas uses when `clip` is present:

```text
H_end = begin + (E * |speed|) / D
```

clamped to `0…1`. Without `clip`/`loop`/`release`, `H = begin…end`.

## 6. Other controls

- `gain`, `pan`: the canvas can encode gain (live count / cloud height) and the
  lane overlay colour; the main visual does not try to draw reverb.
- `room`, `delay`, `echo`: these tails outlive the dry hap. The canvas trail is
  a visual approximation (it uses `echo` to choose trail length), not an
  analysis of the wet signal.
- `hpf/lpf`, `cut`, `echo`, `room`: not part of the slice geometry; shown as
  TONE knobs, not waveform geometry.
- `unit('c')`: speed and duration use cycle units, so the simple seconds
  formula is approximate; listen/measure if it matters.
- `loop`, `loopBegin`, `loopEnd`: keep the source running; they also disable the
  automatic slice cut. Treat them as an advanced grain source, not as a slice.

## 7. How the TONE visualizer works

Module: `web/grain-viz.js`. Integration: `web/panel.js` (`renderTone`).

Data flow:

1. A sample-slicing instrument is detected by `slices` / `striate` / `slice` /
   `chop` in its knobs or lane text.
2. The instrument is matched to its `$:` lane by
   `.label('group.inst')` first, then by the lane's instrument set.
3. The shared 30fps loop queries the **live pattern**:
   `pattern.queryArc(now - 1.5, now + 2.5)`.
4. Haps are filtered by label; other lanes on the same sample (for example a
   `voice.clean` phrase on `rilke`) are overlaid in blue.
5. The sample buffer is resolved through `wa.getSound(key).data`, loaded with
   `wa.loadBuffer`, and reduced to 1024 min/max peaks. The buffer is cached.
6. The canvas draws:
   - waveform;
   - authored `begin…end` window for `chop` lanes; `striate`/`slice` lanes use
     the full sample because those operators overwrite `begin/end`;
   - slice grid (`slices` knob, or unique hap begins);
   - active **heard** span and moving head(s);
   - fading trail of recent grains;
   - orange coarse scan marker
     `((now * density) / scan) % 1` — the slow sweep of `slow(scan)`;
   - a grain-rain strip for event density;
   - `N live`, `slices`, duration, scan/density/speed/clip in the footer.

### Break / slice-sequencer mode

When a lane uses `.slice(...)` or carries a `breaks.<name>` label, the bottom
strip switches from grain rain to a **slice sequencer**:

- the current cycle's haps are sorted by trigger time;
- each cell shows its slice index (`n`, or `begin / slot`);
- repeats, gaps and the played order are visible directly
  (`0 2 3 1 5 7 6 4 …`, `0 0 2 2 …`, `0 ~ 2 ~ 4 …`);
- the cell for the currently audible event is highlighted;
- the waveform and big slice grid stay above it.

This is the mode for Amen/Think/Apache-style rearrangement. Pads are not
visualized yet; the break instruments and the main break lanes are.

A lane using pre-cut variants, `s('amencutup').n(irand(32))`, is treated as a
break lane too: the waveform is one representative variant, and the ribbon shows
the `n` indices in the order they actually trigger. There is no `begin/end` cut
grid in that case — the sample bank itself is the set of pieces.

### Sample banks: full loops vs cut collections

Dirt-Samples groups its folders by purpose. Its README explicitly separates
loops and **loops cut to slices** (`breaks125`, `amencutup`):

- <https://github.com/tidalcycles/Dirt-Samples>
- <https://github.com/tidalcycles/Dirt-Samples/tree/master/amencutup>

`amencutup` is not one long amen. It is a **folder of 32 short one-shot cuts**:
`000_AMENCUT_001.wav`, `001_AMENCUT_002.wav`, … `031_…`. The folder name is the
sample name; each file is a variant selected with `n`:

```js
s("amencutup")        // variant 0
s("amencutup:5")      // variant 5 (mini-notation shorthand)
s("amencutup").n(5)   // variant 5 (control shorthand)
```

`n` is zero-based and wraps when it runs past the bank size. `*16` is not the
bank and not a slice count; it repeats the sample name 16 times inside the
cycle:

```js
s("amencutup*16").n(irand(32)).degradeBy(0.75)
```

- `amencutup*16` — 16 trigger slots per cycle;
- `n(irand(32))` — each slot picks one random cut from the 32-file bank;
- `degradeBy(0.75)` — drops ~75% of the slots;
- the sound is a sequence of separate one-shots, not a continuous amen phrase;
- the waveform in TONE is one representative cut; the ribbon is where the random
  `n` order lives.

For a **phrase** you need a full loop, then cut it yourself:

```js
s("amen").chop(16)                  // clean-breaks bank
s("breaks165").slice(16, "0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15")
```

`amen` lives in the `clean-breaks` repo used by the project tracks; `breaks125`,
`breaks152`, `breaks157`, `breaks165` and `amencutup` are Dirt-Samples folders.
The Strudel samples page documents `n` selection and the `:n` shorthand:
<https://strudel.cc/learn/samples/#selecting-sounds>.

Performance:

- one shared RAF and one pattern query per tick for all instances;
- 30fps while playing, ~8fps in static mode;
- `IntersectionObserver` stops the loop when no canvas is visible; a collapsed
  TONE group or an off-screen canvas does no query/drawing;
- DPR is capped at 2; trail ≤32; grain rain ≤220; decoded buffer cache ≤8;
- the **grain viz** checkbox in the TONE header destroys the whole layer.

## 8. Pitfalls checklist

- **Shared sample → `.label('group.inst')` on every lane.** Two `s('rilke')`
  lanes (clean + grain) are indistinguishable without labels.
- **`striate` overwrites `begin/end`.** Use `chop` for a real window.
- **`clip` is a value, not a boolean.** `.clip(1)` still triggers the event
  duration path; `.clip(0.2)` shortens, `.clip(2)` lengthens.
- **`clip`/`release`/`loop` prevent the slice cut.** To get one exact slice,
  remove all three.
- **`hap.duration` ≠ `whole.duration`.** `clip` is already in `hap.duration`.
- **`rev` is not sample reverse.** It reorders slices; use negative `speed` for
  the buffer.
- **`slow`/`fast` change event length, not the sample window.**
- **High `density`/small `scan` multiplies haps.** A 55-slice / density 4 /
  scan 1 lane is ~220 events per cycle; also watch audio polyphony, not only
  the canvas.
- **Gain 0 still produces haps.** The canvas deliberately hides live heads when
  the lane is silent, but the waveform/slice grid remains.
- **Reverb/delay tails are not grains.** A clean phrase or wet tail can be
  audible while the grain canvas is quiet.
- **Sample missing or synth source.** A synth (`sine`, `white`, …) has no
  waveform; a missing sample shows `no waveform` until the map is loaded.
- **Negative speed / `unit('c')`** are approximate in the visual; trust the
  engine when in doubt.
- **Duplicate/overlapping active haps are normal.** The canvas caps heads at 24
  and can show fewer than the raw event count.

## 9. Recipes

### Exact one-slice cloud (no overlap)

```js
$: s('rilke')
  .label('voice.grain')
  .striate(55)
  .slow(10)
  .fast(2.7)
  .speed(1)
  .gain(voice.grain.vol.mul(tlOr('voxGrain')))
```

No `clip`, no `release`, no `loop`: every grain is exactly one slice.

### Windowed slices

```js
$: s('rilke')
  .label('voice.grain')
  .begin(0.2).end(0.8)
  .chop(32)          // preserves 0.2…0.8
  .slow(8)
  .fast(2)
```

### Long overlapping grains

```js
$: s('rilke')
  .label('voice.grain')
  .begin(0.2).end(0.8)
  .chop(32)
  .slow(8)
  .fast(2)
  .clip(2)           // heard span will cross several slice cells
```

### Slice-order reverse vs sample reverse

```js
// reverse the order of slices:
.sometimesBy(0.3, (x) => x.rev())

// reverse the sample playback:
.speed(-1)
```

## 10. Debug checklist

1. `node --check web/grain-viz.js && node --check web/panel.js`.
2. `npm run verify -- <track>.js`.
3. In the browser, inspect a hap:
   `begin`, `end`, `clip`, `speed`, `gain`, `whole.duration`, `hap.duration`.
4. Compare `slice width` with `event duration`: are they supposed to differ?
5. If the visual is wider than one cell, check `clip`/`release`/`loop` first.
6. If the window seems ignored, check whether `striate` or `slice` is after
   `begin/end`; switch to `chop`.
7. If two lanes on one sample mix, add `.label(...)`.
8. If the canvas is blank, check the sample map, the instrument's lane match,
   and the **grain viz** toggle.

## References

- `web/grain-viz.js` — the canvas module.
- `web/panel.js` — TONE integration, `grain viz` toggle, lane labels.
- `tracks/_selected/03-cold-rooms.js` — working `voice.grain` example.
- `tracks/breakcore/01-rinse-slices.js` — break slice-sequencer example
  (Amen/Think/Apache/Amencutup, TIMELINE, 16/32-slice patterns).
- `node_modules/@strudel/core/pattern.mjs` — `striate`, `chop`, `slice`.
- `Hap.duration` / `endClipped` in the bundled Strudel core.
- `onTriggerSample` in the bundled `@strudel/webaudio` code — the
  `clip`/`loop`/`release` duration path.
