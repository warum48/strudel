# Birds

A seeded birdscape: songbirds singing and answering, distant calls, flocks
crossing the sky, wings, predators and wind — from a quiet garden bed to a
hostile sky. Native Strudel synths only: no samples, no worklets, nothing to
load. Also usable as an external instrument (`INSTRUMENT` export).

## The composer

Every bar is planned by a pure `planBar()` into 32 slots; events carry seconds,
so calls and phrases keep their natural speed at any tempo. Everything is
seeded — the same sliders (including Seed) plan the same birds, and the panel
caches plans per slider state.

- **Mood** drives everything: in scene **Auto** it walks a pool of scenes from
  calm to terrifying (a new pick every 8 bars), and inside any scene it lowers
  the voices by up to 4 semitones, roughens the predators, raises the wind and
  brings a low dread tone over ~0.6.
- **Scenes** are mixing tables — weights for songbirds, calls, flock, wings and
  wind plus a preferred call and predator: Garden, Forest, Night owls, Lake
  mist, Seashore, Jungle, Dawn chorus, Crows gather, Attack, Giants.
- **Songbirds** (Nightingale, Blackbird, Tit, Sparrow, Warbler, Canary, Oriole,
  Parrot) are hand-written phrase generators: whistled notes then a run, fluty
  slides with vibrato, see-saw pairs, dry FM chirps, fast trills, rolling
  vibrato, liquid arcs, nasal sawtooth squawks. A phrase starts somewhere in
  the bar; **Bird B** may answer it at `answer` chance, slightly farther away.
- **Calls** are fixed natural patterns (cuckoo's two-note fall, owl hoots, dove
  coo, accelerating woodpecker drum, koel, loon wail). Auto picks the scene's
  preferred call most of the time.
- **Flock** scatters many tiny chirps across the bar; **wings** is a flapping
  noise swell that pans across the stereo field (slow heavy flaps in Giants).
- **Predators** (Crow, Raven, Eagle, Gull, Night shriek, Giant) are sawtooth
  throats with FM roughness and band-pass; **rasp** mixes in noise, `menace`
  adds repeats and pulls the distance closer. The nastier the mood, the more
  predator bars pass the dice.
- **Distance** moves a voice away the same way air does: −6.5 dB per far step,
  low-pass down to 3.5 kHz, more room. **Wind** is two pink-noise bands plus
  the dread drone.
- Echo events hop to their own orbit, so `echo` can be automated separately.

## Controls

- `mood` (the main knob), `scene`, `seed`, `dens`, `pitch` (±12 st), `distance`.
- Songbirds: `bird_a` / `bird_b` pickers, `sing`, `answer`, `ornament`,
  `song_vol`.
- Calls: `call` picker, `calls`, `call_vol`.
- Flock: `flock`, `wings`, `flock_vol`.
- Predators: `beast` picker, `menace`, `rasp`, `beast_vol`.
- Sky: `wind`, `width`, `room`, `room_size`, `echo`, `vol`.
