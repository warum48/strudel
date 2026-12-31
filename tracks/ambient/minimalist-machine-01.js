// Minimalist Machine demo
setcpm(104 / 4)
$: minimalist({
  label: 'mini.machine',
  vol: slider(0.8, 0, 1.5, 0.01),
  mix: slider(0.5, 0, 1, 0.01),
  chordbars: slider(6, 1, 16, 1),
  morph: slider(0.45, 0, 1, 0.01),
  human: slider(0.55, 0, 1, 0.01),
  breath: slider(0.6, 0, 1, 0.01),
})
