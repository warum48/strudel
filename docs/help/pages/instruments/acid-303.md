---
title: STRUDEX · Acid 303
---

::: lead
A TB-303-inspired monophonic voice for the Techno Riff generator and the
standalone Acid 303 track. It is a Kabel `.worklet()` voice with a 24 dB/oct
filter, accent, drive, sub/bass restoration and analog-style slop — and it can
also be made completely clean when you want a plain, controlled tone.
:::

## Where it plays

- **Techno Riff voice:** select `Acid 303` in the **Voice** selector (it writes
  `voice: 'acid303'` in the riff lane). Its knobs appear under **TONE → Techno
  Riff → Acid 303**; all Techno Riff brain controls and the same riff pattern
  stay untouched when you switch voices.
- **Standalone track:** `instruments/strudel/acid/acid-engine-v2.js` (self-contained
  for stock strudel.cc). Its DSP source is generated from the same voice kit
  (`web/voice-kits/acid303.js`) with `npm run bake:voices`.
- **Full engineering notes:** [`docs/oscillators/ACID.md`](/docs/oscillators/ACID.md).

## Signal path

One `.worklet()` event per note; the voice is stateless (no portamento/slide
between notes).

1. Saw or 50% pulse oscillator.
2. `beef` adds a detuned saw (`1.006×`); `sub` adds an octave-down saw.
3. `drive` waveshapes the raw oscillator before the filter, with automatic
   make-up gain.
4. 24 dB/oct filter: two resonant `qf` stages with an attack/decay/release
   envelope. The envelope depth is relative to the base cutoff
   (`min(1, cut/600)`), so at low `cut` the sweep is small.
5. Bass compensation mixes a low-passed clean saw back after the resonance.
6. VCA envelope, then `muffler` (a post-VCA soft clip) and a final hard limiter
   at ±1.
7. `room` and `delay` in the host pattern.

## Controls

| slider | default | range | role |
|---|---|---|---|
| `vol` | 0.7 | 0…1.5 | output level (MIXER row) |
| `wave` | 0 | 0…1 | 0 saw, 1 square/pulse |
| `cut` | 560 | 50…4200 | base cutoff, Hz |
| `res` | 11 | 0…26 | filter resonance |
| `env` | 0.65 | 0…1 | filter-envelope amount |
| `dec` | 0.22 | 0.02…1.2 | decay, s |
| `accent` | 0.5 | 0…1 | accent depth |
| `drive` | 0.25 | 0…1 | pre-filter distortion |
| `aAtt` | 0.003 | 0.001…0.08 | attack, s |
| `rel` | 0.08 | 0.01…0.8 | release, s |
| `sub` | 0.4 | 0…1 | octave-down saw |
| `bass` | 0.45 | 0…1 | bass-compensation saw |
| `muffler` | 0.3 | 0…1 | post-VCA soft clip |
| `accDecay` | 0.28 | 0…1 | accent decay extension |
| `slop` | 3 | 0…15 | random detune per note, cents |
| `cutJitter` | 50 | 0…400 | random cutoff offset per note, Hz |
| `beef` | 0.3 | 0…1 | detuned saw layer |
| `room` | 0.12 | 0…1 | reverb send |
| `delay` | 0.18 | 0…1 | delay send |

The standalone track also has `cutLive` for a live panel low-pass and uses
`decay` / `acc` in its own `instruments` tree.

## Making a clean sound

"Clean" means no waveshaping, no hard clipping, no low-cutoff filter blips.
Check these in order:

**1. `drive` is cleanest at 0 — not in the middle.** Kabel's waveshaper is
essentially linear at 0, light at 0.25, already strong at 0.5 and nearly a
hard clip near 1. Its make-up gain `1/(1 + drive*2)` keeps the level almost
constant, so the knob changes **timbre**, not loudness. `0.5` is not neutral;
the minimum is `0`.

**2. `muffler` is a second soft clip after the VCA.** It has the same make-up
gain and is independent of `drive`: with `drive = 0` and `muffler = 0.3` the
voice is still slightly saturated. Set `muffler` to 0 for a clean output.

**3. The final hard limiter.** The voice ends with `clamp(-1, 1)`. `sub`,
`bass`, `beef`, `accent` and a hot `vol` raise the level before that limiter;
when the sum exceeds ±1 it clips even with `drive = 0` and `muffler = 0`.
Lower those layers (or `vol`) for a clean tone.

**4. Low `cut` + high `cutJitter` + high `res` = zaps/blips.** `cutJitter` is
a random ± Hz offset applied to every note (`cut ± cutJitter`). At `cut = 50`
with `cutJitter = 365` the cutoff lands anywhere from about −315 to +415 Hz;
near or below 0 Hz the resonant filter produces sub-audio thumps and zaps.
At `cut = 50` the envelope also opens only ~1/12 of its range. Keep
`cutJitter` at 0–20 Hz at low cut (0 for pristine), keep `res` modest and
`env` low; set `slop` and `cutJitter` to 0 for a perfectly stable digital tone.

**5. Resonance and accent.** High `res` (11+) is the classic 303 squelch and
can ring or self-emphasise at low cutoff. `accent` raises the filter envelope
(0.5×), the VCA (0.4×) and the decay (`accDecay`). For clean bass/plucks keep
`accent` at 0 (or ≤0.2) and `res` low; raise them for an acid squelch moment.

### Ready recipes

Pristine / clean bass-pluck (`voiceParams` in Techno Riff):

```js
{
  wave: 0, cut: 600, res: 1.5, env: 0.15, dec: 0.25,
  accent: 0, drive: 0, aAtt: 0.008, rel: 0.12,
  sub: 0, bass: 0.15, muffler: 0, accDecay: 0,
  slop: 0, cutJitter: 0, beef: 0, room: 0, delay: 0,
}
```

Warm, controlled drive (still no hard clip):

```js
{
  wave: 0, cut: 700, res: 3, env: 0.35, dec: 0.28,
  accent: 0.25, drive: 0.12, aAtt: 0.006, rel: 0.12,
  sub: 0.15, bass: 0.35, muffler: 0.12, accDecay: 0.2,
  slop: 2, cutJitter: 20, beef: 0.1, room: 0.1, delay: 0.1,
}
```

Acid character without blips:

```js
{
  wave: 0, cut: 400, res: 9, env: 0.5, dec: 0.22,
  accent: 0.4, drive: 0.18, aAtt: 0.003, rel: 0.08,
  sub: 0.2, bass: 0.4, muffler: 0.15, accDecay: 0.28,
  slop: 3, cutJitter: 25, beef: 0.2, room: 0.12, delay: 0.18,
}
```

Avoid `cut = 50` + `cutJitter = 365` + high `res`: that combination is
intentionally unstable and sounds like random filter blips rather than a
closed 303 filter.

## Levels

The Techno Riff helper already applies an output trim so the default mix is
safe. For rendered tracks use
`npm run render -- <file> 0 <cycles> /tmp/x.wav` and aim for peak ≤ −1 dBFS
with 0 clipped samples — lower `vol`, `sub`, `bass`, `beef`, `accent` or
`drive` rather than removing the effect.
