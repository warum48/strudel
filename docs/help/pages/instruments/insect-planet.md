# Insect Planet

From two flies over a compote to pterodactyl-sized swarms and a continent of
wings. Everything is synthesized from native Strudel voices — no samples, no
worklets — so it stays light even at high density. Seeded: the same settings
and `seed` replay the same swarm.

## Scenes

`scene` (0–8) picks a habitat, or 0 = **Auto**, which starts with two flies
over a compote and moves to a new scene every 8 bars:

- **1 Compote** — a couple of flies, lazy buzzing.
- **2 Meadow** — bees, butterfly, dragonfly, a few beetles.
- **3 Summer night** — mosquitoes and crickets, with the occasional slap.
- **4 Jungle** — everything at once, cicada wall, crawling chitin.
- **5 Hive** — a dense bee colony.
- **6 Under the bark** — beetles and crawlers.
- **7 Giants** — pterodactyl wings, deep roaring buzz.
- **8 Insect planet** — a breathing continent of wings.

## How it moves

Every insect is a short flight path: pitch glides from point to point
(Doppler), pan and loudness follow the path, and a close pass by your ear
shows up now and then. Wing strokes are soft noise bursts; swarms are built
from many small overlapping voices rather than one loud oscillator.

## Controls

- **Master**: `vol` (MIXER row).
- **Brain**: `scene`, `seed`, `dens` (density), `size` (-1 tiny to +1 colossal,
  shifts register and slows the wings), `swarm` (voices per family),
  `agitation`, `flight` (how far voices travel in pitch and pan), `variety`.
- **Species**: one level slider per family — `flies`, `mosquito`, `bees`,
  `beetles`, `dragonfly`, `butterfly`, `crickets`, `cicadas`, `crawlers`,
  `giants`, `planet`.
- **Space**: `cut` (master lowpass), `width`, `room`, `room_size`, `echo`.

## In a track (panel helper)

ADD COMPLEX INSTRUMENT → **Env** → Insect Planet. Or write it directly:

```js
setcpm(90 / 4)
$: insects({
  label: 'insects.swarm',
  vol: slider(0.8, 0, 1.5, 0.01),
  scene: slider(0, 0, 8, 1),
  // ...full slider list in tracks/experimental/insects-machine-01.js
})
```

The demo track also defines a `UI.scenes` map (`compote`, `meadow`, `night`,
`jungle`, `hive`, `bark`, `giants`, `planet`) that sets
`insects.brain.scene` and `insects.brain.size` together.

## Things to try

- `scene` = 0 (Auto), `dens` 0.6, `size` -0.3 for a subtle background buzz.
- `scene` = 3 Summer night, `crickets` 1.2, `mosquito` 1.3, `room` 0.4.
- `scene` = 8 Insect planet, `size` 0.85, `planet` 1.2, `room_size` 8 for a
  slow, overwhelming wall of wings.
