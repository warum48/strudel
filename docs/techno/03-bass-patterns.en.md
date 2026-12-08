# Techno bass patterns — research notes (modern practice)

Companion to `docs/techno/README.en.md` §4 and `docs/techno/02-practice.en.md` §3.
Those two are the **classic Berlin** low end (rumble + a 1–3 note pulse). This
file is the **pattern** side, researched from tutorials, forum threads and
production blogs (2020–2026) instead of from my own habits, plus what Strudel can
actually express.

Evidence tags:

- `[D]` documented in a source that is linked in §13 (number in brackets = which one);
- `[S]` read from the Strudel engine source in this repo (`web/vendor/strudel.js`);
- `[R]` my playable reconstruction — I cannot audition audio, so a sketch, not a
  transcription.

Every mini-notation string goes through `m(...)`. Every snippet was extracted
from this file and run through `npm run verify` on the real engine.

Root of all examples: **A**. A1 = 55 Hz, A2 = 110 Hz. Transpose, keep the shapes.

## 1. Grid maths (130 BPM)

| unit | ms | what it is for |
|---|---:|---|
| 1/4 (beat) | 461 | kick, stab, sub |
| 1/8 | 231 | pulse bass, ride, open hat |
| 1/16 | 115 | rolling bass, arp, hats, gaps |
| 1/32 | 58 | ghost notes, flams |

A 16th is **115 ms**. Two numbers in the sources hang off this: a rolling bass
note should be "shorter than a 16th, a little longer than a 32nd" — i.e.
**60–110 ms** `[D][4]` — and a techno sub "settles onto a lower sustain level
within **180 ms** of each hit", a pluck bass is "gone in about **160 ms**" `[D][2]`.

## 2. Where the bass sits: five families

| family | where it sits | register | gate | sources |
|---|---|---|---|---|
| **rolling sub** | last two 16ths of every beat | A1–A2 | 60–110 ms | `[D][1][2]` |
| **gap** | all 16ths except the one under the kick | A1 | 60–110 ms | `[D][1]` |
| **pulse** | offbeat 8ths | A1–A2 | 90–140 ms | `[D][3]` |
| **gallop / kick-as-bass** | between the kicks, or the kick tail itself | A1 | 40–90 ms | `[D][7][14][5]` |
| **broken / polymeter** | 3-step cells, 3-3-2, displaced | any | varied | `[D][2]` |

⚠️ **Correction to the obvious reading.** "Rolling bass" is usually described as
continuous 16ths, and my first draft said exactly that. The tutorials are more
specific: the roll is the **last two 16ths of each beat**, and the first 16th of
every beat stays empty so the kick keeps its own transient `[D][1][2]`. What
makes it *sound* continuous is the 16th-note delay/percussive layer on top, not
more bass notes `[D][1]`.

### 2.1 Rolling sub — the last two 16ths

```js
$: note(m('~ ~ a1 a1 ~ ~ a1 a1 ~ ~ a1 a1 ~ ~ a1 a1')).s('sawtooth').lpf(280).clip(0.5).gain(0.3)
```

Hits on 3,4 / 7,8 / 11,12 / 15,16 — the "and" and the "a" `[D][2]`. The kick owns
the beat, the sub fills its tail, "and the pair becomes one rolling engine" `[D][2]`.
In bar 4 of a 4-bar loop the same cell moves to the b3 and b7 (in A: `c2`, `g1`)
— "just enough to reset the ear before the loop comes round" `[D][2]`.

### 2.2 Gap — every 16th except the one under the kick

```js
$: note(m('~ a1 a1 a1 ~ a1 a1 a1 ~ a1 a1 a1 ~ a1 a1 a1')).s('sawtooth').lpf(300).clip(0.6).gain(0.3)
```

"Leaving the first 16th-note of every beat empty is important to prevent
clashing with the kick" `[D][1]`. This is the written-out version of sidechain:
same feel, no compressor, survives a bad system better.

### 2.3 Pulse — offbeat 8ths

```js
$: note(m('~ a1 ~ a1 ~ a1 ~ a1')).s('sawtooth').lpf(220).lpq(6).clip(0.5).gain(0.3)
```

The "classic roll" of the melodic-techno school: one note, 16th grid, the bass
between the kicks `[D][3]`. Gate 0.5 of an 8th = 115 ms, so it clears before the
next kick.

### 2.4 Gallop / kick-as-bass

Two documented variants, and they are different techniques:

**a) Copy the kick.** Duplicate the kick channel, program an offbeat *double*
kick, filter the punch off it, add a synced delay, and process it inside the
same distortion group as the main kick; then sidechain it to the main kick so the
two do not fight `[D][7]`. That is the Sara Landry / Chris Liebing schranz
gallop — the bass is a kick, so it has no pitch to speak of.

```js
$: s('bd').struct(m('x*4')).gain(0.6)
$: s('bd').struct(m('~ ~ x x ~ ~ x x ~ ~ x x ~ ~ x x')).lpf(160).gain(0.32)
```

**b) Let the kick tail be the note.** An 808-style kick whose pitch envelope ends
on the bass note and then keeps ringing for the whole beat: "a simple sine wave
that is pitched from high to low (the kickdrum) and then it keeps playing the low
for the whole 1/4" `[D][5]`. Hard techno does this as a default — "the kick
usually carries both the rhythm and the bassline" `[D][14]`, and its tail should
be **tuned to the key of the track** `[D][14]`.

```js
$: note(m('a1*4')).s('sine').penv(24).pdecay(0.03).decay(0.4).clip(0.9).gain(0.4)
```

### 2.5 Broken / polymeter

```js
$: note(m('[a1 ~ c2]*16').slow(3)).s('sawtooth').lpf(500).clip(0.3).gain(0.28)
```

One three-sixteenth cell (note, rest, note) against a 4/4 bar: "it lands in a
different place every bar and only realigns every three bars, so the loop never
quite settles. That drift is the hypnosis" `[D][2]`. `.slow(3)` is the whole
trick — 48 sixteenths stretched over 3 bars.

## 3. Octave jumps

An octave jump fakes a second voice without a second synth. The sources are
unusually specific about *where* the jump goes.

### 3.1 Bounce — root on the beat, octave on the off-8th

```js
$: note(m('a1 ~ ~ a2 ~ ~ a1 ~')).s('sawtooth').lpf(m('240 900')).clip(0.3).gain(0.3)
```

The +12 note is also **brighter** (`lpf(m('240 900'))`). Without that, the jump
sounds like the same note played twice.

### 3.2 Staircase — root, fifth, octave

```js
$: note(m('a1 ~ e2 ~ a2 ~ e2 ~')).s('sawtooth').lpf(320).clip(0.25).gain(0.3)
```

Root → fifth → octave implies an A5 power chord without playing one, so it stays
"bass" and not "melody". This is the hard-groove / Chicago shape.

### 3.3 Ghost octaves

```js
$: note(m('a1 ~ ~ a2 ~ ~ a1 ~ ~ ~ a1 ~ ~ a2 ~ ~')).s('sawtooth').lpf(300).clip(0.25).gain(0.3)
```

Root on the strong 16ths, +12 only on weak ones, one 16th long. This is what
makes a rolling line sound *played* instead of sequenced.

### 3.4 EBM "dagga-dagga" — 1-4-7 an octave up

A forum description of the classic EBM/techno body-music bass: "the main
'dagga-dagga' where it's 16th notes with **1-4-7 being +1 octave**" `[D][16]` —
i.e. every third 16th jumps, so the octaves make a 3-against-4 cross-rhythm on
top of a straight kick.

```js
$: note(m('a2 a1 a1 a2 a1 a1 a2 a1 a1 a2 a1 a1 a2 a1 a1 a2')).s('sawtooth').lpf(400).lpq(8).clip(0.25).gain(0.3)
```

### 3.5 Offbeat octave **down**

The melodic-techno mirror image: "drop every offbeat note an octave lower. This
subtle change introduces rhythmic tension, making the bassline feel more
syncopated and hypnotic" `[D][6]`.

```js
$: note(m('a2 ~ a1 ~ a2 ~ a1 ~')).s('sawtooth').lpf(300).clip(0.4).gain(0.3)
```

Down = weight, up = energy. Both are "octave jumps"; they do opposite things.

### Rules

1. **Low root on strong positions, the jump on weak ones.** A jump on the
   downbeat deletes the weight of the bar.
2. **Never jump the sub.** Sub stays on the root; the octave lives in the
   body/mid layer. PML: throw "the mid layer's pattern up an octave in places
   (this alone brings the groove back)" `[D][3]`.
3. The jumped note is **shorter and brighter** than the root (clip −20 %,
   lpf +300…600 Hz).
4. "Play the accent offbeat, only here and there, **never every bar**" `[D][3]`.
   If it is on every beat it becomes a hook.

## 4. Semitone shifts

Semitones are events, not riffs. One wrong note per two bars is tension; the same
wrong note every bar is a melody — and techno bass is not a melody `[D][2]`.

| move | note | colour | where |
|---|---|---|---|
| b2 | `bb1` | Phrygian pressure, "wrong" | push before the downbeat |
| b3 | `c2` | blue note, funk | hard groove, offbeat |
| b6 | `f2` | dark, wide | long notes, rumble register |
| chromatic approach | `g#1 → a1` | lift into the root | last 16th of the bar |

```js
// b2 push: the whole bar on A, one 16th on Bb, resolve on the next downbeat
$: note(m('a1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ bb1 ~')).s('sawtooth').lpf(300).clip(0.25).gain(0.3)
```

```js
// chromatic approach: G# on the "and" of 2, A on 3
$: note(m('~ ~ ~ g#1 a1 ~ ~ ~')).s('sawtooth').lpf(300).clip(0.3).gain(0.3)
```

```js
// b3 blue note — the funky hard-groove move
$: note(m('a1 ~ ~ c2 ~ ~ a1 ~')).s('sawtooth').lpf(320).lpq(6).clip(0.35).gain(0.3)
```

The acid version of the same idea is Phrygian by construction: "Phrygian puts F
a half step above the root E, and that rub is the menace" `[D][2]`.

### Rules

1. The semitone move lives in the **upper** layer. The sub holds the root — a
   semitone in the sub is a beat frequency, i.e. mud.
2. Resolve **down** (`bb1 → a1`).
3. Once per 2 bars, on a weak 16th. "If the bassline could be sung, it is
   probably a melody" `[D][2]`.

## 5. Short notes — gate and envelope

`clip` is a fraction of the **event**, not of the bar. The same value is 2× longer
on 8ths than on 16ths — the #1 reason a copied snippet sounds like a click.

| role | target length | `clip` on 1/16 | `clip` on 1/8 |
|---|---:|---:|---:|
| sub | 180–260 ms | 1.0 | 0.9 |
| body pulse | 90–140 ms | 0.8–1.0 | 0.4–0.6 |
| rolling 16th | 60–110 ms | 0.55–0.95 | — |
| stab / gallop | 30–60 ms | 0.3–0.5 | 0.15–0.25 |
| arp / pluck | 30–50 ms | 0.3–0.45 | — |

Envelope for a short techno bass (same numbers in a DAW):

- **amp**: attack 1–5 ms, decay 90–180 ms, sustain 0, release 30–60 ms;
- **filter**: `lpenv` 2–5, `lpdecay` 0.08–0.2 s, `lpq` 5–12 — the pluck is the
  filter, not the amp. PML: "a plucky amp shape, and a filter envelope held
  slightly longer so the sound breathes instead of just pulsing" `[D][3]`;
- **drive**: `shape` 0.3–0.6, or a saturator at 3–8 dB — what makes the bass
  audible on a phone speaker;
- no pitch envelope on every note. `penv` is a kick trick (see §2.4).

```js
$: note(m('a1*16')).s('sawtooth').lpf(600).lpq(10).lpenv(4).lpdecay(0.12).clip(0.4).gain(0.28)
```

MIDI length and envelope both control space, and they are not the same knob:
"a very short MIDI note can still create a long bass tail if the envelope
releases slowly" `[D][4]`.

## 6. Layering the bass into several

"Bass" is 2–3 layers doing different jobs. The sources converge on the same
split, with slightly different names:

| layer | band | source | filter | gain | job |
|---|---|---|---|---|---|
| sub | 30–60 Hz | sine | lpf 70–100 | −8…−12 dB | weight, felt not heard |
| body / mid | 60–160 | saw | lpf 200–350 | 0 dB ref | the note you hear |
| high | 300–1 k | same line +12 st | hpf 300 | −8…−14 dB | audibility, "fuller top end" `[D][8]` |
| click / percussive | 2–6 kHz | noise, or a delayed kick | hpf 3 k | −20…−26 dB | attack, groove on small speakers `[D][1]` |
| rumble | 40–200 | kick → reverb | lpf 150–250 | −10 dB | glue (see README §3) |

Three documented recipes:

1. **Attack's warehouse stack** — a sub sample (transient attack down, LP ~80 Hz
   at 12 dB/oct, overdrive 35 % wet), a bassline (HP 65, LP 350, cut 100, boost
   330), and a percussive layer made from the *kick* with a 1/16 delay at 100 %
   wet, EQ before and after, then stereo width `[D][1]`.
2. **EBM three copies** — one MIDI sequence, three channels: mid (detuned, FM
   pluck, overdrive 27 %/45 %), high (+12 st, EQ'd for highs only), low (a sub
   preset, boom only). Group them, then sidechain the group to the kick `[D][8]`.
3. **PML's sub + mid** — sub from a low sine with added harmonics "so it is
   actually audible", mid plucky with "all the low end rolled off"; "one job
   each: sub for weight, mid for character" `[D][3]`.

```js
$: note(m('a1*8')).s('sine').lpf(90).gain(0.32)
$: note(m('a1*8')).s('sawtooth').lpf(240).lpq(5).shape(0.3).clip(0.4).gain(0.16)
$: note(m('a1*8')).s('sawtooth').hpf(180).lpf(1400).shape(0.6).clip(0.2).gain(0.06)
```

Three lanes, not one `stack()`: in the panel each layer needs its own slider
(`docs/rules.en.md` — never bind different timbres to one knob).

### Rules

1. **Max two pitched layers moving.** Sub + body can move; a third *moving* layer
   kills definition. The high layer is safest as a static +12 copy `[D][8]`.
2. Sub never jumps octaves, never has a fast filter, never has delay/reverb.
3. Everything below 120 Hz in **mono** — "it is so important that your bassline
   is a MONO signal", because wide stereo "drops off" before it reaches the
   floor `[D][5]`.
4. Don't force the fader: "if the bass needs to be very loud to be heard, change
   its tone, register or rhythm" `[D][4]`.
5. A pure sine is weak: "a pure sine wave doesn't sound that great" — fuzz
   distortion on the band **below 150 Hz** "converts that boring muddy sine wave
   into a whole new different thing" `[D][5]`.

## 7. Sidechain — what the numbers actually do

In Strudel the kick ducks an **orbit**, so the bass must live on that orbit.

```js
$: s('bd').struct(m('x*4')).gain(0.6).duckorbit(2).duckattack(0.02).duckdepth(0.85)
$: note(m('a1*16')).s('sawtooth').lpf(260).clip(0.45).gain(0.28).orbit(2)
```

Read from the engine source (`Orbit.duck`) `[S]`:

- `duckdepth` is **not linear**: target gain = `1 − sqrt(depth)`;
- the drop is **instant** at `duckonset` (default 0 → can click; use 0.005–0.01);
- `duckattack` is the ramp **back up** to unity, despite the name.

| `duckdepth` | resulting gain | use for |
|---:|---:|---|
| 0.2 | 0.55 | gentle "breathe", pulse bass |
| 0.4 | 0.37 | rolling 16ths that keep moving |
| 0.6 | 0.23 | modern rolling, audible pump |
| 0.8 | 0.11 | hard carve, bass only in gaps |
| 1.0 | 0 | mute on the kick (effect, not mixing) |

At 130 BPM a 16th is 115 ms, so a **recovery of 0.09–0.12 s** puts the bass back
just before the next kick. `0.2` is a slow pump, `0.02` is a click.

What the practitioners say:

- Use it "not for the pumping effect but for the fine control of moving bass out
  of the way for the kick to punch through" `[D][5]`.
- "Use sidechain only for the space the kick needs… Do not copy the attack,
  release or ratio from another project. Match the envelope to the actual kick
  and bass" `[D][4]`.
- With volume shaping, "set the envelope so that even the first bass notes'
  volume is not yet at full. This will also add swing to the pattern. With
  sidechain compression, this can be emulated by setting a slower release" `[D][1]`.

DAW equivalent `[R]`: attack 5–15 ms, release 90–120 ms (i.e. ending just
before the next kick), ratio 4:1, 3–6 dB of gain reduction. Attack's own tutorial
does this with a volume shaper (LFO Tool) rather than a compressor `[D][1]`.

## 8. Hat and ride dynamics

Four jobs, four different sounds:

| role | pattern | gain | character |
|---|---|---|---|
| closed hat | 16ths | accents 0.86 / 0.55 / 0.62 / 0.55 | groove, "the engine" |
| open hat | offbeat 8ths only | 0.15–0.25 | energy, never on the same 16th as a closed accent |
| ride | 8ths or quarters | accents **on the offbeats** | drive, long tail, lpf 6–8 k |
| shaker | 16ths, low | 0.05–0.15 | motion, the layer you don't notice |

```js
$: s('hh').struct(m('x*16')).gain(m('[.86 .55 .62 .55]*4')).swingBy(0.04, 8)
$: s('oh').struct(m('~ x ~ x ~ x ~ x')).gain(0.22)
$: s('rd').struct(m('x*8')).gain(m('[.55 .85]*4'))
```

Sources for those numbers:

- **Velocity split**: downbeats **110**, off-beats **70–85**, humanize **20 %**,
  swing **8–12 %** on the 16th off-beats `[D][12]`.
- **Ride**: notes on the beat *and* off-beat, with "velocities stronger on the
  off-beat", velocity→volume at **60 %**, drive **3**, long decay/sustain, short
  release, reverb then overdrive; 909 or 707 ride; 135 BPM `[D][9]`.
- **Ride as a pumped pad**: "program 1/8ths or quarter notes, then add a
  sidechain compressor keyed by the main kick to add pump to the ride decay"
  `[D][13]`.
- **Open hat**: "the second-quarter beat is pushed slightly back in time and the
  velocity decreased to around **50 %**" `[D][10]`; Dave Clarke's version is an
  open 909 hat "on every other bar" plus an offbeat 707 hat trimmed to 175 ms
  and transposed +1 st `[D][11]`.
- **Movement instead of more notes**: map a slow LFO to the *time* of a 100 %
  wet delay on the hats, so the 16ths drift forward and back `[D][10]`.

Dynamics = a **velocity pattern**, never volume automation. A hat at constant
gain is the most amateur-sounding thing in techno `[D][12]`.

- Sample rotation kills the machine gun: `n(m('0 1 2 0'))` across 3 hat samples.
- Don't stack closed + open + ride at full level — that is one loud "shhh".

## 9. Arp shapes ("arrows")

In Strudel an arp is an **index pattern over a chord**, so the arrow *is* the
string: `0 1 2 3` up, `3 2 1 0` down, `0 1 2 3 2 1` up-down.

```js
// up-down over a 4-note chord, 8ths
$: note(m('[a1,c2,e2,a2]')).arp(m('0 1 2 3 2 1 2 3')).s('sawtooth').lpf(400).lpq(8).clip(0.2).gain(0.3)
```

```js
// the same, 16ths — the psy-techno / hard-groove bass arp
$: note(m('[a1,c2,e2,a2,c3]')).arp(m('0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1')).s('sawtooth').lpf(500).lpq(6).clip(0.12).gain(0.28)
```

```js
// "broken arrow": five notes, the index skips a step instead of walking
$: note(m('[a1,c2,e2,a2,c3]')).arp(m('0 1 2 3 4 2 1 0')).s('sawtooth').lpf(500).clip(0.2).gain(0.3)
```

Three documented ways to get more than one arrow out of one line:

1. **Short gate = step sequencer.** EBM bass is a MIDI pattern through an
   arpeggiator with a low gate, so "all notes will be gated short like a step
   sequencer / or 101 arp" `[D][8]`.
2. **A +12 copy is the "up" arrow.** Duplicate the whole sequence, pitch +12,
   EQ out the lows — the same notes now run an octave above the original `[D][8]`.
3. **A 3-step cell against 4/4** is the "drift" arrow (§2.5) `[D][2]`.

### Rules

1. 3–5 notes, one chord, one octave span in the bass register. Wider = mud.
2. 16ths with gate 30–50 ms (`clip` 0.3–0.45) and a filter envelope — an arp
   without `lpenv` is a synth preset, not a bass.
3. Sidechain it like any other bass (§7) — arps are the worst offender for
   fighting the kick, because they never stop.
4. Register discipline: a **bass** arp stays ≤ A3; above C4 it is a lead, and
   then it must not double the melody.

## 10. Modern reference tracks (from the sources, not from memory)

| reference | the move | source |
|---|---|---|
| Massano — *Do It To Me*, Kevin de Vries — *Born Like That*, Cassian & Matt Ryder — *A Feeling I Miss*, Anyma & Cassian — *Leave A Mark*, Artbat remix of *Sweet Disposition* | rolling 16th bass, octave jumps on the mid layer, offbeat accent | `[D][3]` |
| Silent Servant — *M-00* (Tresor, 2023) | 138 BPM, kick tuned +10 st / 333 ms, shortened Tresor-style hats, rolling hat on every step | `[D][15]` |
| Paula Temple — *Raging Earth* | dark cinematic low end, industrial percussion | `[D]` last entry in §13 |
| Dave Clarke feat. DJ Rush — *Way of Life* (2003, still the reference) | 137 BPM, 52 % swing, rolling 16th closed hat, open hat every other bar | `[D][11]` |
| Andre Crom, Perc, Setaoc Mass, Tommy Four Seven | 131 BPM rolling techno, 20 % swing, ghost kick before beats 2 and 4 | `[D][10]` |
| Sara Landry sets, Chris Liebing schranz | bass *is* the kick: offbeat double kick + delay + group distortion | `[D][7]` |
| hardgroove 2025 (138 BPM and up) | offbeat open hat on alternate 8ths, 16th shaker with swing quantise, ride sidechained to the kick | `[D][13]` |
| hard techno 2026 (145–160 BPM) | kick carries the bassline, tail tuned to the key, distortion in stages | `[D][14]` |

## 11. Where the sources disagree

Worth knowing before you treat any of this as law:

- **Swing.** One source: "0 % is straight (techno, electro)", 8–12 % for
  groove `[D][12]`. Another: 20 % swing on a rolling techno beat `[D][10]`, 52 %
  on a Dave Clarke beat `[D][11]`. Both are "techno" — the first means 16th
  hats, the second means the whole groove feels pushed. Pick by ear.
- **Ride accents.** Studio Brootle accents the **offbeats** `[D][9]`; the
  "marching" school accents the downbeats. Accent the offbeat if you want pump,
  the downbeat if you want weight.
- **Sidechain.** "Never sidechain kick/bass, I hate how it sounds" is a real
  position in the forums; the tutorial consensus is the opposite. The useful
  middle: sidechain *only* the overlap the kick needs `[D][4]`.
- **Rolling = continuous 16ths vs last two 16ths.** Continuous is the "modern
  melodic" reading `[D][3]`; last-two is the "classic warehouse" reading
  `[D][1][2]`. Both exist; the difference is whether the kick's first 16th is
  empty.

## 12. Anti-patterns

- Bass on the same 16th as the kick → they smear into one low `[D][2]`.
- Bass on the same fundamental as the kick → they beat against each other; tune
  one to the other `[D][2][5]`.
- Octave jump in the sub layer → thump, not note.
- 4+ bass layers → nothing is defined.
- A multi-voice detuned patch with random phase → every note sounds different,
  the low end feels random. Freeze/flatten and rebuild from consistent notes
  `[D][4]`.
- Drawn too low: "an F1 on a synth bass sounds at 21.8 Hz, below what a club
  system can reproduce. Draw it in octave 2" `[D][2]`.
- The same b2 every bar → it becomes a melody.
- Constant-velocity hats, or closed + open + ride at the same level.
- Copying a `clip` value from an 8th grid onto a 16th grid (§5).
- Arp at full length: an arp is a pluck, not a chord.

## 13. Sources

1. Attack Magazine — *Sculpting Warehouse-Style Rolling Techno Basslines* (2020):
   https://www.attackmagazine.com/technique/tutorials/warehouse-rolling-techno-bass/
2. Veena — *Techno Bassline: Rolling, Polymetric and Acid Patterns* (Sep 2026):
   https://veena.studio/make/techno-bassline
3. Production Music Live — *How to Make a Rolling Bassline: 4 Levels* (Aug 2026):
   https://www.productionmusiclive.com/blogs/news/how-to-make-a-rolling-bassline
4. Raveyard Sounds — *How to Make a Rolling Techno Bassline Work With Your Kick*
   (Aug 2026):
   https://raveyardsounds.com/blogs/hardtechnoproduction/how-to-make-a-rolling-techno-bassline-work-with-your-kick
5. KVR Audio forum — *Sub bass / low end problem (melodic techno)*:
   https://www.kvraudio.com/forum/viewtopic.php?t=508827
6. Mind Flux — *Rhythmic Bass for Melodic Techno with Jun-6V* (Sep 2025):
   https://www.mind-flux.com/news-1/2025/9/3/how-to-make-a-rhythmic-bass-for-melodic-techno-with-jun-6v
7. Studio Brootle — *Techno Technique: Hard Techno Bass Gallop*:
   https://www.studiobrootle.com/techno-technique-hard-techno-bass-gallop/
8. Studio Brootle — *EBM Bassline Tutorial (Nitzer Ebb / Phase Fatale)*:
   https://www.studiobrootle.com/ebm-bassline-tutorial-ableton/
9. Studio Brootle — *Techno Ride Cymbal*: https://www.studiobrootle.com/techno-ride-cymbal/
10. Attack Magazine — *Beat Dissected: Rolling Techno* (2019):
    https://www.attackmagazine.com/technique/beat-dissected/rolling-techno/
11. Attack Magazine — *How to Program Techno Like Dave Clarke*:
    https://www.attackmagazine.com/technique/beat-dissected/how-to-program-techno-like-dave-clarke/
12. Cue — *How to program hi-hat velocity for groove* (2026):
    https://www.startcue.io/learn/midi/hi-hat-groove
13. MusicRadar — *Jump aboard the modern hardgroove train* (Feb 2025):
    https://www.musicradar.com/tutorials/music-production-tutorials/its-tougher-and-faster-than-ever-jump-aboard-the-modern-hardgroove-train-and-learn-to-build-a-club-ready-beat
14. Seedj — *Hard Techno Production Guide 2026*:
    https://www.seedj.com/learn/hard-techno-production-guide
15. Attack Magazine — *Create Raw Hypnotic Techno Like Silent Servant* (2024):
    https://www.attackmagazine.com/technique/beat-dissected/create-raw-hypnotic-techno-like-silent-servant/
16. r/TechnoProduction — *How to create EBM/Techno basslines?* (thread body not
    fetchable, the 1-4-7 quote is from the indexed top comment):
    https://www.reddit.com/r/TechnoProduction/comments/byv8fp/how_to_create_ebmtechno_basslines/

Also: Attack Magazine — *Beat Dissected: Dark Cinematic Hypnotic Techno* (Paula
Temple, 2025):
https://www.attackmagazine.com/technique/beat-dissected/dark-cinematic-hypnotic-techno/

Engine `[S]`: `web/vendor/strudel.js` → `Orbit.duck` (depth `1−sqrt(d)`, instant
drop at `duckonset`, `duckattack` = recovery), and `controls.mjs`
(`duckorbit`, `duckdepth`, `duckonset`, `duckattack`, `lpf`/`lpenv`/`lpdecay`/`lpq`).
Strudel docs for `arp` / `duckorbit`: https://strudel.cc/workshop/
