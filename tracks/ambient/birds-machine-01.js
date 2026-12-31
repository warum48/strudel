// BIRDS 01 - Birds Machine demo: a quiet garden bed under ambient (mood 0.15)
// turning into a hostile sky. Main knob: mood. Same sliders = same birds.
// Main knob: mood. 0 = calm bed under ambient, 1 = hostile sky.
setcpm(80 / 4)

$: birds({
  label: 'birds.main',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.15, 0, 1, 0.01),
  scene: slider(0, 0, 10, 1),
  seed: slider(7, 0, 99, 1),
  dens: slider(0.45, 0, 1, 0.01),
  pitch: slider(0, -12, 12, 1),
  distance: slider(0.4, 0, 1, 0.01),
  bird_a: slider(0, 0, 7, 1),
  bird_b: slider(1, 0, 7, 1),
  sing: slider(0.6, 0, 1, 0.01),
  answer: slider(0.5, 0, 1, 0.01),
  ornament: slider(0.5, 0, 1, 0.01),
  song_vol: slider(0.8, 0, 1.6, 0.01),
  call: slider(0, 0, 6, 1),
  calls: slider(0.45, 0, 1, 0.01),
  call_vol: slider(0.8, 0, 1.6, 0.01),
  flock: slider(0.4, 0, 1, 0.01),
  wings: slider(0.3, 0, 1, 0.01),
  flock_vol: slider(0.7, 0, 1.6, 0.01),
  beast: slider(0, 0, 6, 1),
  menace: slider(0.5, 0, 1, 0.01),
  rasp: slider(0.5, 0, 1, 0.01),
  beast_vol: slider(0.8, 0, 1.6, 0.01),
  wind: slider(0.35, 0, 1, 0.01),
  width: slider(0.8, 0, 1, 0.01),
  room: slider(0.4, 0, 1, 0.01),
  room_size: slider(5, 1, 9, 0.1),
  echo: slider(0.2, 0, 1, 0.01),
})
