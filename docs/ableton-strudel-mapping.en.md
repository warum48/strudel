# Ableton ↔ Strudel — parameter mapping (EN)

Not a device clone. Ableton devices are arbitrary insert chains with their own
curves; Strudel is event-based with a **fixed FX order** and different units.
Use this table to translate intent, then match by ear.

Authoritative Strudel ranges: `https://strudel.cc/learn/effects/`.

---

## 1. The five conversions that actually bite

### Gain: linear, not dB

Strudel `gain` is a linear amplitude multiplier; Ableton faders and Utility are dB.

```
gain = 10^(dB / 20)        dB = 20 * log10(gain)
```

| Ableton dB | Strudel gain |
|---:|---:|
| −24 | 0.063 |
| −18 | 0.126 |
| −12 | 0.251 |
| −6 | 0.501 |
| 0 | 1 |
| +6 | 1.995 |

`velocity` is 0–1 and multiplies `gain`: `velocity = midiVelocity / 127`.

### Pan: 0–1, not −1..1

Strudel `pan` is **0 = left, 0.5 = center, 1 = right**.

```
strudelPan = (abletonPan + 50) / 100     // Ableton pan −50..50
strudelPan = (abletonPan + 1) / 2        // if you think in −1..1
```

### Frequency: Hz on both sides

`lpf`, `hpf`, `bpf` are Hz (0–20000), same as Auto Filter Frequency. The
difference is the **slope and Q model**:

- `ftype`: `0` = 12 dB, `1` = ladder, `2` = 24 dB. Match the Auto Filter circuit
  (12 dB / 24 dB); ladder has no exact Ableton equivalent.
- `lpq` / `hpq` are a real Q factor **0–50**. Ableton "Resonance" is a
  device-specific 0–100% control, not Q. Q 12–15 in Strudel already screams;
  do not copy the percentage.

### Envelopes: seconds

`attack`, `decay`, `release` are seconds in Strudel, same as Ableton device
times; `sustain` is 0–1 (Ableton shows % — divide by 100).

### Wet vs send

`room` and `delay` are **send levels 0–1** into one shared reverb/delay per
orbit. Ableton Dry/Wet is an **insert mix**. `% / 100` is the starting point,
not an equivalence; the topology differs.

---

## 2. Device-by-device table

| Ableton control | Strudel | Units / range | How to convert |
|---|---|---|---|
| Auto Filter Frequency | `lpf` / `hpf` | Hz 0–20000 | direct Hz |
| Auto Filter Resonance | `lpq` / `hpq` | Q 0–50 | no formula; tune by ear |
| Auto Filter circuit 12/24 dB | `ftype` | 0 / 2 | 12→0, 24→2; ladder→1 |
| Auto Filter Envelope Amount | `lpenv` (depth, octaves) | 0..n | ear; check the base `lpf` |
| Auto Filter Env A/D/R | `lpa` / `lpd` / `lpr` | seconds | direct seconds |
| Saturator Drive (dB) | `shape` / `distort` | `shape` ~0–1, `distort` 0–10 | no formula; A/B at equal loudness |
| Redux Bit Reduction | `crush` | 16 = clean, 1 = drastic | inverted, nonlinear; ear |
| Redux Downsampling | `coarse` | 1 = original rate, 2 = half, … | map % to factor by ear |
| Utility / fader Gain (dB) | `gain` | linear | `10^(dB/20)` |
| Clip / MIDI Velocity | `velocity` | 0–1 | `vel/127` |
| Pan (−50..50 or −1..1) | `pan` | 0–1 | `(p+50)/100` or `(p+1)/2` |
| Reverb Dry/Wet (%) | `room` | 0–1 send | `% / 100` as a start |
| Reverb Decay Time (s) | `roomsize` | 0–10 | no direct; ear |
| Reverb Pre-delay (ms) | — | — | no Strudel equivalent |
| Delay Dry/Wet (%) | `delay` | 0–1 send | `% / 100` as a start |
| Delay Time (ms) | `delaytime` | seconds | `ms / 1000` |
| Delay Time (sync) | `delaytime` | seconds | `beats * 60 / BPM` (1/8 = 30/BPM) |
| Delay Feedback (%) | `delayfeedback` | 0–1 | `% / 100`; keep < 0.95 |
| Compressor threshold/ratio/knee/attack/release | `compressor` | dB : ratio : dB : s : s | `"-20:4:6:0.01:0.1"` |
| Simpler Transpose (semitones) | `note` | semitones | direct if warp is off |
| Simpler playback rate | `speed` | ratio | `2^(semitones/12)` |
| Fade in/out (device) | `attack` / `release` | seconds | direct |
| Chorus / Phaser / Flanger | `phaser` | speed Hz, depth 0–1 | different algorithms; ear |
| Glue / Drum Bus | — | — | no Strudel equivalent; use orbit + `compressor` |

---

## 3. The fixed FX order (the silent trap)

Strudel applies effects in this order, once per event, and later calls of the
same effect override earlier ones:

```
gain → lpf → hpf → bpf → vowel → coarse → crush → shape → distort
     → tremolo → compressor → pan → phaser → post
```

Consequences:

- A chain that distorts **before** the filter in Ableton cannot be copied by
  `distort(...).lpf(...)`; in Strudel the filter always comes first. Layer and
  resample, or accept a different tone.
- Two `lpf` calls in one chain: the second wins; there is no second stage.
- `room`/`delay` are not insert effects; they send the post-FX signal to the
  orbit's shared reverb/delay.

---

## 4. Conversion procedure

1. Identify the **role** of the Ableton device: filter, drive, send, gain.
2. Translate frequency (Hz) and times (seconds) directly.
3. Translate gain with `10^(dB/20)`, velocity with `v/127`, pan with `(p+50)/100`.
4. Do not translate Q, drive or bit-depth by number; match by ear.
5. Keep the Strudel FX order in mind; restructure the chain if needed.
6. Loudness-match before A/B; a "better" sound is often just +2 dB.
7. Verify the result in the live panel; the numbers can lie across engines.

---

## 5. Quick card

```
dB → gain:  g = 10^(dB/20)      gain → dB: dB = 20 log10(g)
vel → v:    v = vel/127
pan → pan:  (p+50)/100
sync → s:   beats * 60 / BPM
Hz = Hz     (but slope/Q differ)
Q ≠ Live Resonance %
send ≠ insert dry/wet
```
