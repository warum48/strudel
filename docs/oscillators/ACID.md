# Acid 303 (v2, "fat")

Our TB-303-inspired monophonic voice. It is a Kabel DSP program embedded as a
`.worklet()` source string plus a parameter kit.

- **Canonical source of truth:** `web/voice-kits/acid303.js` (`ACID_SRC`,
  `params`, `play(note, v, ctx)`).
- **Standalone track:** `instruments/strudel/acid/acid-engine-v2.js` — its
  `ACID_SRC` constant is generated from the kit by `npm run bake:voices`;
  `npm run bake:voices -- --check` and `tools/voice-kits.test.mjs` fail on drift.
- **Panel:** select the `acid303` voice in Techno Riff (or any generator using
  the voice-kit registry). `web/voice-kits/index.js` is the registry.
- **Older:** `instruments/strudel/acid/acid-engine.js` is v1, kept as a
  reference; the kit implements v2 only.

The voice is per-note and stateless: one `.worklet()` event per note. Slide /
portamento between notes needs a persistent voice and is not implemented.

## Signal path

Input `pat[]` layout (the `play()` call passes them in this exact order):

| input | param | meaning |
|---|---|---|
| `pat[0]` | `wave` | 0 = saw, 1 = 50% pulse |
| `pat[1]` | `cut` | base cutoff, Hz (50…4200) |
| `pat[2]` | `res` | filter resonance (0…26) |
| `pat[3]` | `env` | filter-envelope amount (0…1) |
| `pat[4]` | `dec` / `decay` | amp/filter decay, s (0.02…1.2) |
| `pat[5]` | `accent` / `acc` | accent depth (0…1) |
| `pat[6]` | `drive` | pre-filter waveshaper amount (0…1) |
| `pat[7]` | `aAtt` | attack, s (0.001…0.08) |
| `pat[8]` | `rel` | release, s (0.01…0.8) |
| `pat[9]` | `sub` | octave-down saw mix (0…1) |
| `pat[10]` | `bass` | bass-compensation mix (0…1) |
| `pat[11]` | `muffler` | post-VCA soft-clip amount (0…1) |
| `pat[12]` | `accDecay` | accent decay extension (0…1) |
| `pat[13]` | slop | per-note detune, ± cents (computed per note) |
| `pat[14]` | cut jitter | per-note cutoff offset, ± Hz (computed per note) |
| `pat[15]` | `beef` | detuned second saw mix (0…1) |
| `pat[16]` | accHit | accent gate for this note (0 or 1) |

Per-note accent/decay envelopes:

```
FILTER_ENV = adsr(aAtt, dec + accent*accHit*accDecay, 0, rel)
AMP_ENV    = adsr(aAtt, dec + accent*accHit*accDecay, 0, rel)
```

Signal flow:

1. **Oscillator** — saw or 50% pulse at the note frequency (`F`, shifted by
   `slop` cents).
2. **Layers** — `beef` adds a detuned saw at `1.006·F` (×0.4·beef); `sub` adds
   a saw an octave down (×0.7·sub).
3. **Drive** — `distort(drive)` then automatic make-up `/(1 + drive*2)`.
4. **24 dB/oct filter** — two cascaded `qf` stages at the resonance:
   `qf(0, CUTENV, res)` and `qf(0, CUTENV, res*0.7)`, where
   `CUTENV = FILTER_ENV * (env + accent*accHit*0.5) * min(1, cut/600) * 6000
   + (cut + jitter)`.
5. **Bass compensation** — a low-passed clean saw is mixed back after the
   resonant filter: `qf(saw(F), 0, clamp(cut+jitter, 80…400), 0.7) * bass*0.6`.
6. **VCA** — `AMP_ENV * (1 + accent*accHit*0.4)`.
7. **Muffler** — post-VCA `distort(muffler)` with make-up `/(1 + muffler*2)`.
8. **Hard limiter** — `.clamp(-1, 1)`.
9. **FX** — `.room(...).delay(...).gain(...)` in the host pattern.

The kit adds a `* 0.55` output trim so the default mix renders safely; the
standalone v2 track uses `vol` without that trim.

## Controls

Kit defaults / ranges:

| key | default | range | role |
|---|---|---|---|
| `vol` (host) | 0.7 | 0…1.5 | output level (MIXER row) |
| `wave` | 0 | 0…1 | saw / square |
| `cut` | 560 | 50…4200 | base cutoff |
| `res` | 11 | 0…26 | filter resonance |
| `env` | 0.65 | 0…1 | filter-envelope amount |
| `dec` | 0.22 | 0.02…1.2 | decay |
| `accent` | 0.5 | 0…1 | accent depth |
| `drive` | 0.25 | 0…1 | pre-filter distortion |
| `aAtt` | 0.003 | 0.001…0.08 | attack |
| `rel` | 0.08 | 0.01…0.8 | release |
| `sub` | 0.4 | 0…1 | octave-down saw |
| `bass` | 0.45 | 0…1 | bass-compensation saw |
| `muffler` | 0.3 | 0…1 | post-VCA soft clip |
| `accDecay` | 0.28 | 0…1 | accent decay extension |
| `slop` | 3 | 0…15 | analog detune, cents |
| `cutJitter` | 50 | 0…400 | random cutoff offset, Hz |
| `beef` | 0.3 | 0…1 | detuned saw layer |
| `room` | 0.12 | 0…1 | reverb send |
| `delay` | 0.18 | 0…1 | delay send |

Standalone v2 also has `cutLive` (panel live low-pass) and uses the names
`decay` / `acc` in its `instruments` tree; the kit exposes `dec` / `accent`.

## How to make a clean sound

"Clean" here means no waveshaping, no hard clipping, no random low-cutoff
zaps. Check these in order:

### 1. `drive` is cleanest at 0, not in the middle

Kabel's `distort(x, amount)` is:

```
amount = clamp(amount, 0, 1) - 0.01
k = (2*amount) / (1 - amount)
y = ((1 + k) * x) / (1 + k * |x|)
```

- `drive = 0` → `k ≈ -0.02`: essentially linear (a ~2% tilt), clean.
- `drive = 0.25` (default) → light saturation.
- `drive = 0.5` → `k ≈ 1.96`: already strong compression/saturation.
- `drive → 1` → almost hard clipping.

The make-up gain `1/(1 + drive*2)` keeps loudness roughly constant, so drive
changes **timbre**, not level. The knob is one-sided: `0` is the minimum,
`0.5` is not neutral. If it sounds driven at every setting, look at the next
two points first.

### 2. `muffler` is a second, independent soft clip

After the VCA the signal goes through `.distort(muffler)` with the same make-up
gain. Default is `0.3` — with `drive = 0` the voice is still slightly saturated
while `muffler > 0`. Set `muffler = 0` for a truly clean output.

### 3. Watch the hard limiter at the end

The final stage is `.clamp(-1, 1)`. `sub`, `bass`, `beef`, `accent` and a hot
`vol` all raise the level before that limiter; when the sum exceeds ±1 it
hard-clips regardless of `drive`/`muffler`. For a clean tone lower those
layers (or `vol`), don't compensate by removing/raising drive.

### 4. Low `cut` + high `cutJitter` + high `res` = zaps / sub-audio blips

`cutJitter` is a **random ± Hz offset applied to every note** (`cut ±
cutJitter`). At `cut = 50` with `cutJitter = 365` the effective cutoff lands
anywhere from roughly −315 to +415 Hz per note; near/below 0 Hz the resonant
`qf` filter produces sub-audio thumps and "zap/blip" artefacts. The envelope
part is also scaled by `min(1, cut/600)`, so at `cut = 50` the filter envelope
opens only ~1/12 of its full range.

Rules of thumb:

- at `cut` 50–150 keep `cutJitter` at **0–20 Hz** (0 for pristine);
- for a clean low-cut sound keep `res` modest (**0–4**, up to ~8 for gentle
  resonance) and `env` low (0.1–0.4);
- `slop` (random cents detune) and `cutJitter` are the "dirt/analog drift"
  controls — set both to 0 for a perfectly stable digital tone.

### 5. High resonance and accent

`res` toward 11+ is the classic 303 squelch and can self-emphasise or ring at
low cutoff. `accent` raises the filter envelope, the VCA and the decay
(`accHit*0.5` env, `accHit*0.4` level, `accDecay` decay). For clean bass/plucks
keep `accent` at 0 (or ≤0.2) and `res` low; raise them only for an acid
"squelch" moment.

### 6. Concrete clean recipes

Pristine / clean bass-pluck:

```js
voice: 'acid303',
voiceParams: {
  wave: 0, cut: 600, res: 1.5, env: 0.15, dec: 0.25,
  accent: 0, drive: 0, aAtt: 0.008, rel: 0.12,
  sub: 0, bass: 0.15, muffler: 0, accDecay: 0,
  slop: 0, cutJitter: 0, beef: 0, room: 0, delay: 0,
}
```

Warm, controlled drive (still no hard clip):

```js
voiceParams: {
  wave: 0, cut: 700, res: 3, env: 0.35, dec: 0.28,
  accent: 0.25, drive: 0.12, aAtt: 0.006, rel: 0.12,
  sub: 0.15, bass: 0.35, muffler: 0.12, accDecay: 0.2,
  slop: 2, cutJitter: 20, beef: 0.1, room: 0.1, delay: 0.1,
}
```

Acid character without blips (mid cutoff, small jitter):

```js
voiceParams: {
  wave: 0, cut: 400, res: 9, env: 0.5, dec: 0.22,
  accent: 0.4, drive: 0.18, aAtt: 0.003, rel: 0.08,
  sub: 0.2, bass: 0.4, muffler: 0.15, accDecay: 0.28,
  slop: 3, cutJitter: 25, beef: 0.2, room: 0.12, delay: 0.18,
}
```

Avoid `cut = 50` + `cutJitter = 365` + `res = 11+`: that combination is
intentionally unstable and sounds like random filter blips, not like a closed
303 filter.

### Level checks

- In the panel helper start from `vol` ≈ 0.7; the kit already trims output.
- Verify a rendered track with
  `npm run render -- <file> 0 <cycles> /tmp/x.wav` — default target is peak
  ≤ −1 dBFS with 0 clipped samples. If peak is high, lower `vol`, `sub`,
  `bass`, `beef`, `accent` or `drive` rather than deleting the effect.

## Development notes

- Edit DSP/params only in `web/voice-kits/acid303.js`, then
  `npm run bake:voices` updates the standalone `acid-engine-v2.js` constant.
  `npm run bake:voices -- --check` must pass; `tools/voice-kits.test.mjs`
  compares the embedded source to the kit.
- The `pat[0..16]` order in `ACID_SRC` and the argument order of
  `play()`'s `.worklet(...)` call must stay aligned.
- Slider lower bounds: `cut` minimum is always **50**.
- Quick gates: `node --test tools/voice-kits.test.mjs`,
  `npm run verify -- <track>`, `npm run gains -- <track>`,
  `npm run cpu -- <track>`, `npm run render -- ...`.
