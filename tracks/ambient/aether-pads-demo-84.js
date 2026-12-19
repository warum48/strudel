// AMBIENT · AETHER PADS DEMO · 84 BPM
// A pad bed from the Aether Pads complex instrument over a quiet sub drone.
// The preset and the harmony mode are track-level switches (a switch lives in
// the track, not in the module): try Drift with Ice FM, then Blocks Led with
// Juno Warm or Rhodes. Raise `tens` in TONE > Pad Harmony for more bite.

const BPM = 84
setcpm(BPM / 4) // one cycle = one 4/4 bar

// @switches preset=juno,ice,rhodes,glass,strings,tape,air
const preset = slider(1, 0, 6, 1)
// @switches mode=blocks,led,drift,pedal,riff
const mode = slider(2, 0, 4, 1)

const instruments = {
  drone: {
    name: 'Drone',
    sub: {
      name: 'Sub',
      vol: slider(0.18, 0, 0.6, 0.01),
      cut: slider(120, 40, 400, 5),
    },
  },
}

$: note('d1').s('sine').slow(4)
  .lpf(instruments.drone.sub.cut).gain(instruments.drone.sub.vol)
  .label('drone.sub')

$: aetherPads({
  label: 'aether.pads',
  vol: slider(0.7, 0, 1.5, 0.01),
  mode: mode,
  preset: preset,
  root: slider(2, 0, 11, 1),
  scale: slider(1, 0, 7, 1),
  follow: slider(0, 0, 1, 1),
  oct: slider(0, -1, 1, 1),
  voices: slider(5, 3, 6, 1),
  hold: slider(4, 1, 16, 1),
  tens: slider(0.25, 0, 1, 0.005),
  color: slider(0.45, 0, 1, 0.005),
  spread: slider(0.6, 0, 1, 0.005),
  drift: slider(0.5, 0, 1, 0.005),
  leap: slider(0.3, 0, 1, 0.005),
  stagger: slider(0.25, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
  bright: slider(0.5, 0, 1, 0.005),
  motion: slider(0.4, 0, 1, 0.005),
  att: slider(1.2, 0.02, 8, 0.02),
  rel: slider(3, 0.1, 12, 0.1),
  cut: slider(7000, 50, 16000, 50),
  hp: slider(100, 50, 2000, 10),
  width: slider(0.6, 0, 1, 0.005),
  dyn: slider(0.4, 0, 1, 0.005),
  room: slider(0.35, 0, 1, 0.01),
  size: slider(4, 0.5, 10, 0.1),
})
