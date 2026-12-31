// PSY MACHINE 01 - demo of web/psy.js. Album: change `style` and `track`.
setcpm(150 / 4)

if (typeof samples === 'function') {
samples({
  pm_bug: ['insect/000_everglades_conehead.wav', 'insect/001_robust_shieldback.wav'],
  pm_wind: ['wind/000_wind1.wav', 'wind/004_wind4.wav'],
  pm_metal: ['metal/000_0.wav', 'metal/003_3.wav', 'metal/006_6.wav'],
  pm_skin: ['tabla/019_lower1_hit.wav', 'tabla/021_lower3_hit.wav', 'tabla/023_lower5_hit.wav'],
  pm_glass: ['glasstap/000_0.wav', 'glasstap/001_1.wav'],
}, 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/')
}

$: psy({
  label: 'psy.machine',
  vol: slider(0.8, 0, 1.5, 0.01),
  style: slider(0, 0, 5, 1),
  track: slider(7, 1, 16, 1),
  section: slider(-1, -1, 15, 1),
  key: slider(6, 0, 11, 1),
  dens: slider(0.5, 0, 1, 0.01),
  dark: slider(0.6, 0, 1, 0.01),
  open: slider(1, 0.4, 2, 0.01),
  rough: slider(0.45, 0, 1, 0.01),
  fx: slider(0.8, 0, 1.5, 0.01),
  perc: slider(0.8, 0, 1.5, 0.01),
  kick: slider(1, 0, 1.3, 0.01),
  bass: slider(0.8, 0, 1.3, 0.01),
  sub: slider(0.7, 0, 1.2, 0.01),
  growl: slider(0.8, 0, 1.5, 0.01),
  // acid 303
  avol: slider(0.7, 0, 1.5, 0.01),
  wave: slider(-1, -1, 1, 1),
  root: slider(0, -24, 24, 1),
  cut: slider(520, 50, 4200, 10),
  sweep: slider(1, 0.3, 2, 0.01),
  res: slider(14, 0, 26, 0.1),
  env: slider(0.7, 0, 1, 0.01),
  decay: slider(0.2, 0.02, 1.2, 0.01),
  accent: slider(0.6, 0, 1, 0.01),
  drive: slider(0.4, 0, 1, 0.01),
  aAtt: slider(0.003, 0.001, 0.08, 0.001),
  rel: slider(0.05, 0.01, 0.8, 0.01),
  asub: slider(0.3, 0, 1, 0.01),
  abass: slider(0.5, 0, 1, 0.01),
  muffler: slider(0.45, 0, 1, 0.01),
  accDecay: slider(0.3, 0, 1, 0.01),
  slop: slider(4, 0, 15, 0.5),
  cutJitter: slider(60, 0, 400, 5),
  beef: slider(0.5, 0, 1, 0.01),
  room: slider(0.1, 0, 1, 0.01),
  delay: slider(0.25, 0, 1, 0.01),
})
