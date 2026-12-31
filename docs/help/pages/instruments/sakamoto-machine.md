# Sakamoto Machine

An endless piano composer: suspended two-hand chords in fourths, ninths and
seconds, long pauses and a few high answering notes, with a quiet haze, grains
and tape noise behind them.

## The composer

Every chord is one of 10 suspended voicings built in semitones above the bass —
from open fifths and ninths to rubbing seconds (never a dominant seventh). The
progression is chosen by voice leading, not by a scale walk: for each next chord
the machine draws 40 candidates (a bass move of 1–4 semitones up or down, times
a shape) and scores them:

- **common tones** — 2–3 notes held over from the previous chord score highest;
- **near-still top voice** — the highest note should move no more than a whole
  tone; bigger jumps lose points;
- **new shape** — repeating the same voicing scores less than changing it;
- **no bass loops** — a root heard in the last 6 chords is penalised;
- **Stay in key** — every candidate note outside ROOT's major scale costs
  points, scaled by the knob (see below).

**Tension** does not add dissonance by itself — it skews the draw: low values
pick open shapes (fifths, ninths), high values let seconds through. **Chord
bars**: the harmony moves in 4-bar slots, each chord lasting Chord bars ± 1
slots (never shorter than 2 bars).

The composer is deterministic: the same Seed (with the same Tension, Stay in
key and Root) always yields the same endless progression — nothing is random at
play time, and reloads and exports reproduce the same harmony. Turn Seed,
Tension or Stay in key to get a different character.

## Roles (Harmony Bus)

- **Auto** (default): if nobody publishes on the Harmony bus, the machine
  leads; if there is a leader, it follows.
- **Lead**: publishes the bass root, all chord tones and the nearest mode
  (guessed from the chord: ionian / lydian / mixolydian / dorian / aeolian).
  Followers re-root to that chord and follow its mode.
- **Follow**: takes the leader's chord and lays its own voicings over it — only
  the shapes whose every note fits the leader's scale plus chord tones are
  allowed; if none fit exactly, foreign notes are dropped and the stack is
  filled up with octaves. That is how a plain F major turns into an Fmaj9
  stacked in fourths. The piano re-strikes whenever the leader's chord
  signature (root + tones) changes, and holds until the next change.
- **Free**: plays its own progression and publishes nothing.

## Stay in key

A penalty inside the chord score: each candidate note outside ROOT's major
scale costs `outside × keep × 2`. At 0 the harmony drifts freely across keys
(good solo); at 1 the chords hug ROOT (good when playing with other
instruments). In Follow mode it always fits the leader's scale anyway, so the
knob matters mainly when the machine leads.

## Controls

- **Role**: Auto / Lead / Follow / Free (see above).
- **Root** and **Seed**: the key centre and the deterministic identity of the
  progression.
- **Tension**: from open fifths to rubbing seconds.
- **Stay in key**: keeps the chords closer to ROOT, useful with other
  instruments.
- **Chord bars**: how long a chord lasts.
- **Arpeggios**: the share of chords that are rolled; **Arp speed** sets how
  slowly.
- **Answers**: the chance of a high two-note answer between chords.
- **Ring**: piano fade-out in seconds.
- **Bright**, **Space**: piano low-pass and reverb size.
- **Haze**, **Grains**, **Tape**: set to zero to hear the piano alone.
