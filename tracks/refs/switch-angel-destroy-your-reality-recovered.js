// Switch Angel — "I will DESTROY your REALITY" (playable reconstruction)
// Source: https://www.youtube.com/watch?v=B6wjd8aqmyI
// Verbatim transcript: dumps/switch-angel-i-will-destroy-your-reality-recovered.js
// Method: docs/VIDEO-CODE-EXTRACTION.md
//
// Only editor lines 24-66 were visible in the video. Unclear helpers and the
// text hidden behind the patron overlay are kept as comments, never deleted.
// Slider values are snapshots from ~0:01 and ~1:40 of the stream.
//
// The "unclear helpers" are real: Switch Angel publishes a 1341-line prebake
// at https://github.com/switchangel/strudel-scripts (local copy in refs/...).
// It defines acidenv, o, dly, grab, fmtime, pk, cue, setCue, sc, oncue, etc.
// and is loaded via strudel.cc Settings > prebake — i.e. lines 1-23 of the video.
// This file runs WITHOUT that prebake, so those helpers are inlined/disabled
// and her custom samples (wt_comp, jt, dbd/dsd) are replaced with stock sounds.

setcpm(140 / 4)

// Keep slider thumbs in sync with the code. strudel.cc's widget re-creates DOM
// nodes on re-render and then shows a stale value (docs/slider-bug.md).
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

// With her prebake loaded, pk(...args) = pick(args, cuePattern), cue(...) picks
// by window.CUE and setCue(v) sets it. Without the prebake, fall back to
// playing both layers together so the patch still makes sound.
if (typeof globalThis.pk !== 'function') {
  globalThis.pk = (a, b) => stack(a, b)
}

// Prebake acidenv is: lpf(100).lpenv(x*9).lps(.2).lpd(.12).lpq(2).
// Prebake o is: orbit(n) plus mute/solo logic. Core-only equivalents below.
// Originals stay in comments.

// Original line 24: setCue(0) — from her prebake, not in stock strudel.cc.

// ── bass (lines 26-32) ───────────────────────────────────────────
const bass = note(m('f1!16')).s(m('sawtooth,wt_digital:2'))
  // .acidenv(slider(0.474)) // original helper; expanded below
  .lpf(100).lpenv(slider(0.474) * 9).lps(.2).lpq(7).dec(.13).orbit(3) // original: .o(3)
  .unison(2)
  .dist('4:.53')
  .wt(0).wtenv(.7)
  .fm(time.mod(m('<1 _ _ 2>')))
  ._scope()

// ── lead (lines 34-44) ───────────────────────────────────────────
const ld = note(irand(54).add(30)
  // .grab(m('f:c:c#')) // Switch Angel prebake helper, original line kept
  .fast(16).seg(16).rib(4,2))
  // .wtdepth(0.4) // stock Strudel control, commented in this no-prebake version
  // .acidenv(slider(0.466)) // original helper; expanded below
  .lpf(100).lpenv(slider(0.466) * 9)
  .lps(.5).lpq(7)
  .s(m('sawtooth')) // original: .s(m('wt_comp')) — sample not in stock set
  .unison(4).detune(rand)
  .delay(slider(0)) // original: .dly(slider(0))
  // .transient(.2) // stock Strudel control, commented in this no-prebake version
  // .dist('4:.47') // original: drives the stock REPL output to silence
  .orbit(4)
  ._pianoroll()

// ── break (lines 46-51) ──────────────────────────────────────────
$: s(m('sbd')).fit().fast(2).duck(m('3:4:6')) // amen was silent in stock REPL
  // original: $: s(m('dbd:0:1.02 dsd:1')).fast(2)).duck(m('3:4:6'))
  // the extra ')' after fast(2) in the video had no opener; removed here.
  .duckdepth(.8).duckattack(.16)
  // .oncue('0:1', x => x.rib(0,1/4)) // Switch Angel prebake helper, original kept
  // .rib(0,1/4) //TWO STEP
  // .almostNever(ply('2 | 4')).clip(1)
  .orbit(2)._scope() // original: .o(2)

// ── pulse (lines 53-55) ──────────────────────────────────────────
$: s(m('pulse!16')).dec(tri.mul(.3).fast(4))
  .delay(0).fm(time)
  // .fmtime(16,64) // Switch Angel prebake helper, original line kept
  .orbit(5).gain(.62) // original: .o(5)
  ._scope()

// ── hat (lines 57-58) ────────────────────────────────────────────
$: s(m('hh:12')).fit() // original: top:12 - not loaded in every REPL
  // .asym(1) // core distortion function, commented in this no-prebake version
  .orbit(2).gain(.7) // original: .o(2)
  .scrub(m('0:4'))

// ── voice (lines 60-63) ──────────────────────────────────────────
$VOX: n(m('2'))
  // .sc() // Switch Angel prebake helper (scale), original line kept
  .s(m('sine')) // original: .s(m('jt:1')) — sample not in stock set
  .scrub(rand.seg(16).rib(m('<8 [8 3] 8 [8 15]>'),.5)).pan(rand)
  .delay(slider(0.135)).gain(1.5).orbit(6).dec(.14).coarse(8) // original: .dly(...).o(6)
  ._scope()

// ── arrangement (lines 65-66) ────────────────────────────────────
// Original line 66 is covered by the patron overlay from x~790 onward:
//   cue('0','1','<[0 _ _ 11|3 [0 1]>','<[0 1 0 11|3 [0 1 _ _]') // tail hidden
// Minimal playable guess for the missing cue string:
$: pk(bass, ld, m('<0 1 [0 1] 0>'))
