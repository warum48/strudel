// JAZZ CLUB · Rhodes combo + swing drummer · 120 BPM · C
// Rule-based jazz, no AI and no corpus: ii-V-I harmony with rootless
// voice-led voicings, walking bass (root / chord / passing / chromatic
// approach), a seeded solo over the chord scale, and a swing drummer with
// ride, hi-hat pedal, feathered kick and stochastic snare comping. The two
// helpers are separate instruments; the drummer reads the Combo's Jazz bus,
// so one `mood` knob relaxes or drives the whole band.

setcpm(120 / 4)

// COMBO — Rhodes comping + walking bass + solo
$: jazzCombo({
  label: 'jazz.combo',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.5, 0, 1, 0.005),
  form: slider(0, 0, 3, 1),
  root: slider(0, 0, 11, 1),
  swing: slider(1, 0, 1, 0.005),
  solo: slider(0.55, 0, 1, 0.005),
  keysv: slider(1, 0, 1.5, 0.01),
  bassv: slider(1, 0, 1.5, 0.01),
  cut: slider(2400, 50, 8000, 50),
  verb: slider(0.25, 0, 1, 0.01),
  seed: slider(7, 0, 64, 1),
})

// DRUMMER — separate instrument, follows the combo bus by default
$: jazzDrummer({
  label: 'jazzdr.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.5, 0, 1, 0.005),
  swing: slider(1, 0, 1, 0.005),
  link: slider(1, 0, 1, 1),
  fill: slider(0.25, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
})
