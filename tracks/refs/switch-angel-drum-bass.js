// Switch Angel - "LETS F***ING MAKE DRUM AND BASS W/ Switch Angel"
// Source video: https://www.youtube.com/watch?v=aPsq5nqvhxg
// Verbatim transcript: dumps/switch-angel-drum-bass-recovered.js
// Extraction method: docs/VIDEO-RECOVERY-PLAYBOOK.md
//
// This video needs exactly ONE Switch Angel addon: the `rlpf` helper defined
// on editor line 1. No full prebake is inlined, because nothing else in the
// patch needs it. `setGainCurve`, `setCpm`, `berlin`, `time`, `rand`, `rib`,
// `scrub`, `delaytime`, `room`, `roomsize` and `dry` are stock Strudel.
//
// Build-from-scratch tutorial: no setCue. The file is the final state (f230+).
// Slider snapshot: 0.699 (final), earlier in the video it was 0.552.

// ── the only addon actually used in this video (editor line 1) ─────
register('rlpf', (x, pat) => { return pat.lpf(pure(x).mul(12).pow(4)) })

// ── slider widget sync (strudel.cc bug, docs/slider-bug.md) ─────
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

// ── original sample for the vox lane ───────────────────────────
// `it:3` is not in the stock REPL (zero audio nodes). Load one of her real
// ctvox files under that name so the original line stays active. No addon
// functions are needed beyond `rlpf` above.
await samples({
  it: 'https://raw.githubusercontent.com/switchangel/beginningtrance/main/ctvox/12_ctvox.wav',
})

// ── editor lines 2-24 ────────────────────────────────────────────
// Mini notation goes through m(...) per AGENTS.md.
setGainCurve(x => Math.pow(x, 2))
setCpm(170 / 4)

// lines 6-12: drum stack. The kick line is commented out in the video.
$drums: stack(
  // original: s("bd:1").beat("0,7?,10",16).duck("3:4:5"),
  // original: // .rib(0,1/4)
  s(m('sd:2')).beat(m('4,12'), 16),
  s(m('hh:4!8'))
).orbit(2)._scope()

// lines 14-16: bass with her custom rlpf helper
$bass: s(m('supersaw!8'))
  .note(m('<c# f d# [d# a#2]>/2').sub(12)).orbit(3)
  .rlpf(slider(0.699)).lpenv(m('2'))

// line 18: riser, orbit 5
$riser: s(m('pulse!16')).dec(.1).fm(time).fmh(time).orbit(5)

// lines 20-24: vox, orbit 4
$vox: s(m('it:3')).scrub(berlin.fast(2).seg(8)
  .rib(13, 2)
)
  .delay(.6).delaytime(rand).room(1).roomsize(6).dry(0)
  .orbit(4)
