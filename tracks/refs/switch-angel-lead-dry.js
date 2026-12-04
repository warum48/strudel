// Switch Angel lead - dry audibility test
// Same notes as lines 34-44, but without acidenv / dist / transient / wtdepth.
// If you hear this and not lead-only.js, the problem is in the effects chain.
// If you hear nothing here either, it is the browser/output, not the patch.

setcpm(140 / 4)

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

$: note(irand(54).add(30)
  .grab(m('f:c:c#')).fast(16).seg(16).rib(4,2))
  .s(m('sawtooth'))
  .unison(4).detune(rand)
  .dec(.25).lpf(2500).gain(2).orbit(4)
  ._pianoroll()
