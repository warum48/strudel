// INSECT PLANET 01 - demo of the `insects` complex instrument (web/insects.js).
// scene 0 = auto: starts with two flies over a compote, new scene every 8 bars.
setcpm(90 / 4)

const UI = {
  scenes: {
    auto: { 'insects.brain.scene': 0, 'insects.brain.size': 0 },
    compote: { 'insects.brain.scene': 1, 'insects.brain.size': -0.3 },
    meadow: { 'insects.brain.scene': 2, 'insects.brain.size': 0 },
    night: { 'insects.brain.scene': 3, 'insects.brain.size': -0.1 },
    jungle: { 'insects.brain.scene': 4, 'insects.brain.size': 0 },
    hive: { 'insects.brain.scene': 5, 'insects.brain.size': 0 },
    bark: { 'insects.brain.scene': 6, 'insects.brain.size': -0.2 },
    giants: { 'insects.brain.scene': 7, 'insects.brain.size': 0.85 },
    planet: { 'insects.brain.scene': 8, 'insects.brain.size': 0.5 },
  },
}

$: insects({
  label: 'insects.swarm',
  vol: slider(0.8, 0, 1.5, 0.01),
  scene: slider(0, 0, 8, 1),
  seed: slider(7, 0, 99, 1),
  dens: slider(0.55, 0, 1, 0.01),
  size: slider(0, -1, 1, 0.01),
  swarm: slider(0.4, 0, 1, 0.01),
  agitation: slider(0.45, 0, 1, 0.01),
  flight: slider(0.7, 0, 1, 0.01),
  variety: slider(0.6, 0, 1, 0.01),
  flies: slider(0.8, 0, 1.6, 0.01),
  mosquito: slider(0.8, 0, 1.6, 0.01),
  bees: slider(0.8, 0, 1.6, 0.01),
  beetles: slider(0.8, 0, 1.6, 0.01),
  dragonfly: slider(0.8, 0, 1.6, 0.01),
  butterfly: slider(0.8, 0, 1.6, 0.01),
  crickets: slider(0.8, 0, 1.6, 0.01),
  cicadas: slider(0.8, 0, 1.6, 0.01),
  crawlers: slider(0.8, 0, 1.6, 0.01),
  giants: slider(0.7, 0, 1.6, 0.01),
  planet: slider(0.7, 0, 1.6, 0.01),
  cut: slider(9000, 50, 14000, 50),
  width: slider(0.85, 0, 1, 0.01),
  room: slider(0.25, 0, 1, 0.01),
  room_size: slider(4, 1, 9, 0.1),
  echo: slider(0.15, 0, 1, 0.01),
})
