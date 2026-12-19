// JAZZ CLUB · acid jazz / Corea mediant · pad + bass + solo + crate drummer · 120 BPM · Eb
// Rule-based acid jazz: Corea-style chromatic-mediant harmony (no dominant
// cadences), wide spread voicings, acoustic bass, crate pad, theremin solo and
// a crate-kit swing drummer. Pad, Bass and Solo are three separate instruments
// so each lane gets its own TONE row and its own SFX; the Pad publishes the
// Jazz control bus and Bass / Solo / Drummer follow it.

setcpm(120 / 4)

if (typeof samples === 'function') {
  samples('github:eddyflux/crate')
}

// PAD — comping chords (harmony leader, publishes the Jazz bus)
$: jazzPad({
  label: 'jazzpad.pad',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.75, 0, 1, 0.005),
  form: slider(1, 0, 5, 1),
  voicing: slider(4, 0, 4, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  keys_oct: slider(-1, -2, 2, 1),
  half: slider(0, 0, 1, 1),
  keys_voice: slider(1, 0, 1, 1),
  cut: slider(3650, 50, 8000, 50),
  verb: slider(0.75, 0, 1, 0.01),
  seed: slider(34, 0, 64, 1),
})

// BASS — walking acoustic bass (follows the Pad bus)
$: jazzBass({
  label: 'jazzbass.bass',
  vol: slider(0.8, 0, 1.5, 0.01),
  form: slider(1, 0, 5, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  half: slider(0, 0, 1, 1),
  link: slider(1, 0, 1, 1),
  seed: slider(34, 0, 64, 1),
})

// SOLO — seeded solo (Theremin by default, follows the Pad bus)
$: jazzSolo({
  label: 'jazzsolo.solo',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.75, 0, 1, 0.005),
  form: slider(1, 0, 5, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  solo: slider(0.79, 0, 1, 0.005),
  solo_oct: slider(0, -2, 2, 1),
  half: slider(0, 0, 1, 1),
  solo_voice: slider(1, 0, 2, 1),
  cut: slider(3650, 50, 8000, 50),
  verb: slider(0.75, 0, 1, 0.01),
  link: slider(1, 0, 1, 1),
  seed: slider(34, 0, 64, 1),
})

// DRUMMER — separate instrument, follows the Pad bus by default
$: jazzDrummer({
  label: 'jazzdr.drums',
  vol: slider(0.5, 0, 1.5, 0.01),
  mood: slider(0.81, 0, 1, 0.005),
  dens: slider(0.955, 0, 1, 0.005),
  swing: slider(0.515, 0, 1, 0.005),
  link: slider(1, 0, 1, 1),
  half: slider(0, 0, 1, 1),
  fill: slider(0.77, 0, 1, 0.005),
  seed: slider(41, 0, 64, 1),
})
