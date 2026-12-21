// MORPH TABLE 01 - a morphing wavetable voice, 96 BPM, D minor pentatonic.
// Demo of the `morphTable` complex instrument (web/morph-table.js): an 8x8
// grid of harmonic spectra per bank, bilinear X/Y morph, additive voice
// (s('user').partials - no samples). Long release lets the notes overlap, so
// moving x/y is heard as the chord changes colour. Try the UI scenes or
// automate morph.morph.x / y in the panel.
setcpm(96 / 4)

const UI = {
  scenes: {
    glass: { 'morph.morph.bank': 0, 'morph.morph.x': 0.15, 'morph.morph.y': 0.65, 'morph.morph.tilt': 0.75 },
    vowel: { 'morph.morph.bank': 1, 'morph.morph.x': 0.3, 'morph.morph.y': 0.5, 'morph.morph.tilt': 0.4 },
    metal: { 'morph.morph.bank': 2, 'morph.morph.x': 0.6, 'morph.morph.y': 0.3, 'morph.morph.tilt': 0.55 },
    dark: { 'morph.morph.bank': 0, 'morph.morph.x': 0.75, 'morph.morph.y': 0.25, 'morph.morph.tilt': 0.2, 'morph.voice.cut': 2400 },
  },
}

$: morphTable({
  label: 'morph.table',
  vol: slider(0.75, 0, 1.5, 0.01),
  x: slider(0.25, 0, 1, 0.005),
  y: slider(0.5, 0, 1, 0.005),
  bank: slider(0, 0, 2, 1),
  tilt: slider(0.55, 0, 1, 0.005),
  drift: slider(0.3, 0, 1, 0.005),
  rate: slider(4, 1, 8, 1),
  hold: slider(8, 1, 16, 1),
  root: slider(2, 0, 11, 1),
  scale: slider(0, 0, 3, 1),
  oct: slider(1, 0, 2, 1),
  seed: slider(7, 0, 64, 1),
  att: slider(0.35, 0.01, 4, 0.01),
  rel: slider(2.8, 0.1, 8, 0.1),
  cut: slider(6500, 50, 12000, 50),
  room: slider(0.45, 0, 1, 0.01),
})
