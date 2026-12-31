# Minimalist Machine

A living minimalist texture after Steve Reich and Philip Glass. Add it from ADD COMPLEX.

## Voices
- **steady / drifter** play one 12-note cell; drifter slides one 16th ahead and locks (`lock`, `drift`, in cells).
- **builder** fills rests with beats and removes them. **additive** grows and shrinks a figure.
- **arp** is three against two. **pulse** breathes on the chord. **bass** and **swell** hold long tones.

## Main controls
- `mix`: acoustic (0) to electric (1). Bass switches at 0.5; swell always uses `swell_el`.
- `morph`: how gradually a new chord arrives, note by note (0 = at once).
- `mutate`: cells between note changes (1 = most change, 0 = off).
- `human`, `breath`: performance feel. `auto`: voices come and go.
- `*_vol`, `*_cut`, `*_ac`, `*_el`: level, cutoff and sounds per voice.

## Sound ids
0 piano, 1 marimba, 2 vibraphone, 3 kalimba, 4 organ, 5 pluck, 6 epiano, 7 mallet, 8 blip, 9 sub, 10 pad.

## The composer

Everything the machine plays comes from one deterministic 12-note cell, rebuilt
per seed: six ascending tones taken from the current chord (so tone 1 is always
the bass), then the low half of the cell picks three of the lower chord tones
and the high half two of the upper ones. `mutate` swaps one cell note every
`mutate` cells; 0 turns mutation off. Same seed, same music — reloads and
exports reproduce it.

- **steady** hits the cell on every 16th; **drifter** solves its own timing
  equation so it slides continuously between locked periods (`lock` locked
  cells, `drift` gliding cells, smooth-stepped).
- **builder** follows the classic additive cycle: one beat added per cycle up
  to six, then removed again. **additive** grows and shrinks its figure from
  the same table.
- **arp** runs three against two (attacks every 4/3 pulses). **pulse** breathes
  with a sine over one chord long. **bass** sounds the chord root an octave
  down every sixteenth cell; **swell** holds a mid chord tone for the whole
  chord, a fifth up on every fourth chord.
- With **auto** on, every voice fades in and out on its own long sine period
  (prime-length periods, so combinations rarely repeat).
- **breath** shapes a slow tide over four chords plus a per-chord wave (soft
  attacks at the quiet end); **human** layers a 12-step accent pattern,
  micro-timing offsets and ±6 cents of detune. Velocity also opens the
  low-pass (`bright`).

**morph** is the harmonic glissando: when the chord changes, each of the six
tones switches to the new chord at its own moment, spread across the `morph`
fraction of the chord — at 0 the whole chord flips at once.

## Harmony

`harmonyRole`: 0 auto, 1 lead, 2 follow, 3 free. To follow Aether Pads, place
the pads block **above** this one. While following, `mood` and `trans` do not
apply; `chordbars` still sets the breathing length.

Alone, the machine leads with one of three `mood` progressions — A minor
aeolian, D ionian or D dorian, four six-tone chords each, transposed by `trans`
— and publishes the key, the bass root and the chord pitch classes on
Harmony.state. Following, it reads the leader's chord and builds its own
six-tone voicing strictly from the leader's chord tones (or, without a chord,
from its scale), so everything it plays stays inside the host harmony. The
morph timing anchors to the first bar of the current chord (up to 16 bars
back).
