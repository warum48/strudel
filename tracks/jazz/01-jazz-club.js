// JAZZ CLUB · acid jazz / Corea mediant · Rhodes combo + crate drummer · 120 BPM · C
// Rule-based acid jazz: Corea-style chromatic-mediant harmony (no dominant
// cadences), quartal/open voicings, acoustic bass, Rhodes or crate pad, a
// seeded solo (Rhodes / theremin / Moog), and a crate-kit swing drummer.
// The two helpers are separate instruments; the drummer reads the Combo's Jazz
// bus, so one `mood` knob relaxes or drives the whole band.

setcpm(120 / 4)

if (typeof samples === 'function') {
  samples('github:eddyflux/crate')
}

// COMBO — comping pad + walking bass + solo
$: jazzCombo({
  label: 'jazz.combo',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.75, 0, 1, 0.005),
  form: slider(1, 0, 5, 1),
  voicing: slider(0, 0, 3, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  solo: slider(0.79, 0, 1, 0.005),
  keys_oct: slider(-1, -2, 2, 1),
  solo_oct: slider(0, -2, 2, 1),
  half: slider(0, 0, 1, 1),
  keys_voice: slider(1, 0, 1, 1),
  solo_voice: slider(1, 0, 2, 1),
  keysv: slider(1.08, 0, 1.5, 0.01),
  bassv: slider(0.46, 0, 1.5, 0.01),
  cut: slider(3650, 50, 8000, 50),
  verb: slider(0.75, 0, 1, 0.01),
  seed: slider(34, 0, 64, 1),
})

// DRUMMER — separate instrument, follows the combo bus by default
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
