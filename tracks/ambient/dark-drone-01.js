// Dark Drone demo. 60 BPM (1 bar = 4 s).
// Follows the track HARMONY if present, otherwise plays D minor.
setcpm(60 / 4)

$: darkDrone({
  label: 'dark.machine',
  vol: slider(0.8, 0, 1.5, 0.01),
  harmonyRole: slider(0, 0, 3, 1),
  root: slider(2, 0, 11, 1),
  presence: slider(0.7, 0, 1, 0.01),
  length: slider(1, 0.5, 2, 0.01),
  swell: slider(1, 0.2, 2, 0.01),
  bright: slider(0.5, 0, 1, 0.01),
  grit: slider(0.5, 0, 1, 0.01),
  beat: slider(0.6, 0, 6, 0.05),
  wow: slider(0.3, 0, 1, 0.01),
  space: slider(0.75, 0, 1, 0.01),
  echo: slider(0.35, 0, 1, 0.01),
  dissonance: slider(0, 0, 1, 0.01),
  seed: slider(1, 1, 99, 1),
  abyss_vol: slider(1, 0, 2, 0.01),
  rust_vol: slider(1, 0, 2, 0.01),
  grind_vol: slider(1, 0, 2, 0.01),
  shroud_vol: slider(1, 0, 2, 0.01),
  iron_vol: slider(1, 0, 2, 0.01),
  glass_vol: slider(1, 0, 2, 0.01),
  shard_vol: slider(1, 0, 2, 0.01),
  frost_vol: slider(1, 0, 2, 0.01),
  void_vol: slider(1, 0, 2, 0.01),
  gates_vol: slider(1, 0, 2, 0.01),
  crack_vol: slider(1, 0, 2, 0.01),
  noise_vol: slider(1, 0, 2, 0.01),
})
