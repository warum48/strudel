// BREAKS DRUMMER · breakcore demo · 174 BPM · breaks only
// One lane, no 909: the helper cuts a classic break into 16 slices per bar and
// re-orders them (straight / broken / roll / stutter / micro / half / skip /
// reverse / push), with distortion, crush and a filter on top.
setcpm(174 / 4)

if (typeof samples === 'function') {
  samples('github:yaxu/clean-breaks/main')
}

const UI = {
  scenes: {
    rolling: { 'breaks.brain.brk': 1, 'breaks.brain.mode': 2, 'breaks.brain.dens': 1, 'breaks.tone.lpf': 12000 },
    chopped: { 'breaks.brain.brk': 2, 'breaks.brain.mode': 1, 'breaks.brain.chaos': 0.45, 'breaks.tone.crush': 8 },
    chaotic: { 'breaks.brain.brk': 0, 'breaks.brain.mode': 3, 'breaks.brain.chaos': 0.8, 'breaks.tone.drive': 0.5, 'breaks.tone.crush': 5 },
  },
}

$: breaksDrummer({
  label: 'breaks.drums',
  vol: slider(0.9, 0, 1.5, 0.01),
  brk: slider(1, 0, 8, 1),
  mode: slider(1, 0, 8, 1),
  dens: slider(1, 0, 1, 0.005),
  chaos: slider(0.18, 0, 1, 0.005),
  var: slider(0.3, 0, 1, 0.005),
  fill: slider(0.35, 0, 1, 0.005),
  swing: slider(0, 0, 1, 0.005),
  micro: slider(0.2, 0, 1, 0.005),
  rate: slider(1, 0.5, 2, 0.01),
  pitch: slider(0, -12, 12, 0.5),
  seed: slider(7, 0, 64, 1),
  lpf: slider(16000, 50, 20000, 10),
  hpf: slider(70, 50, 4000, 10),
  drive: slider(0.18, 0, 1, 0.005),
  crush: slider(16, 1, 16, 0.5),
  rev: slider(0.06, 0, 1, 0.005),
  gate: slider(1, 0.25, 3, 0.01),
  room: slider(0.1, 0, 1, 0.01),
  rev_size: slider(2, 1, 8, 0.5),
  width: slider(0.4, 0, 1, 0.005),
})
