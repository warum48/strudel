// Switch Angel — lead voice only ("I will DESTROY your REALITY", lines 34-44)
// Full source: tracks/external/switch-angel-destroy-your-reality-prebake.js
// Verbatim transcript: dumps/switch-angel-i-will-destroy-your-reality-recovered.js
//
// If this is silent, try switch-angel-lead-dry.js first - same notes, no
// acidenv/dist/wtdepth. That separates "no audio output" from "effects kill it".
//
// Only the two helpers this voice needs are copied from her prebake
// (https://github.com/switchangel/strudel-scripts). wtdepth and transient are
// stock Strudel controls. No other lane is present, so nothing can duck or
// mask this one. Gain is raised slightly at the end so it is easy to hear.

setcpm(140 / 4)

// From her prebake: acidenv
register('acidenv', (x, pat) => pat.lpf(100)
  .lpenv(x * 9).lps(.2).lpd(.12).lpq(2))

// From her prebake: grab (quantize notes to a scale)
register('grab', function (scale, pat) {
  scale = (Array.isArray(scale) ? scale.flat() : [scale]).flatMap((val) =>
    typeof val === 'number' ? val : noteToMidi(val) - 48
  )
  return pat.withHap((hap) => {
    const isObject = typeof hap.value === 'object'
    let note = isObject ? hap.value.n : hap.value
    if (typeof note === 'string') note = noteToMidi(note)
    if (isObject) delete hap.value.n
    const octave = (note / 12) >> 0
    const transpose = octave * 12
    const goal = note - transpose
    note = scale.reduce((prev, curr) =>
      Math.abs(curr - goal) < Math.abs(prev - goal) ? curr : prev) + transpose
    return hap.withValue(() => (isObject ? { ...hap.value, note } : note))
  })
})

// Keep the slider thumb in sync with the code (strudel.cc widget bug).
if (typeof document !== 'undefined' && !window.__sliderSync) {
  const syncSliders = () => {
    const ed = window.strudelMirror?.editor
    if (!ed) return
    const doc = ed.state.doc
    for (const el of document.querySelectorAll('.cm-slider input')) {
      if (typeof el.from !== 'number') continue
      const t = doc.sliceString(el.from, el.from + 24).match(/^-?\d+(?:\.\d+)?/)
      if (!t) continue
      if (el.originalValue !== t[0]) el.originalValue = t[0]
      if (Number(el.value) !== Number(t[0])) el.value = t[0]
    }
  }
  window.__sliderSync = setInterval(syncSliders, 200)
  document.addEventListener('scroll', () => requestAnimationFrame(syncSliders), true)
  document.addEventListener('pointerdown', syncSliders, true)
}

// ── lead (lines 34-44) ───────────────────────────────────────────
// Original: .s(m('wt_comp')) — her sample is not loaded in stock strudel.cc.
$: note(irand(54).add(30)
  .grab(m('f:c:c#')).fast(16).seg(16).rib(4,2))
  .wtdepth(0.4)
  .acidenv(slider(0.466))
  .lps(.5).lpq(7)
  .s(m('sawtooth'))
  .unison(4).detune(rand)
  .delay(slider(0).mul(.8)) // original: .dly(slider(0))
  .transient(.2)
  // .dist('4:.47') // original: drives the stock REPL's output to silence
  .orbit(4)
  .gain(1.5) // bypass ducking from the break lane; only this voice is here
  ._pianoroll()
