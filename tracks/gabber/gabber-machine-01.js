// GABBER MACHINE 01 - 180 BPM. Needs the Gabber Machine instrument (built-in after the patch,
// or imported via studio menu -> Instruments). scene: 9 = Auto, 1..8 = sections.
setcpm(180 / 4)

$: gabbermachine({
  label: 'gabm.machine',
  vol: slider(0.8, 0, 1.5, 0.01),
  scene: slider(9, 0, 9, 1),
  seed: slider(7, 0, 64, 1),
  key: slider(0, 0, 11, 1),
  kit: slider(1, 0, 6, 1),
  kick: slider(1, 0, 1.5, 0.01),
  tune: slider(0, -5, 5, 1),
  kdrive: slider(0.35, 0, 1, 0.01),
  tail: slider(0.6, 0, 1, 0.01),
  rumble: slider(0.5, 0, 1, 0.01),
  perc: slider(1, 0, 1.5, 0.01),
  idm: slider(0.5, 0, 1, 0.01),
  riff: slider(3, 0, 3, 1),
  synth: slider(1.05, 0, 1.5, 0.01),
  drone: slider(0.8, 0, 1.5, 0.01),
  bdist: slider(0.35, 0, 1, 0.01),
  width: slider(0.85, 0, 1.5, 0.01),
  drive: slider(0.4, 0, 1, 0.01),
  dark: slider(0.55, 0, 1, 0.01),
  space: slider(0.3, 0, 1, 0.01),
  duck: slider(0.55, 0, 1, 0.01),
  wall: slider(0.4, 0, 1, 0.01),
})
