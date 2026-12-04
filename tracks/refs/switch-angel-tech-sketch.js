// Switch Angel - tech sketch (state at 2:17)
// Source video: https://www.youtube.com/watch?v=55Hs-qSA5XU
// Verbatim transcript: dumps/switch-angel-tech-sketch-recovered.js
// Extraction method: docs/VIDEO-RECOVERY-PLAYBOOK.md
//
// The user picked the 2:17 state (frame f138) as the basis: that is the only
// stretch where all six voices are active. At the start and at ~3:00 most
// lanes are prefixed with `_` (muted), and ghostTrain changes square -> sine.
//
// NO SWITCH ANGEL ADDONS: every name here is stock Strudel (checked against
// node_modules/@strudel/core). `cosine`, `sine`, `rand`, `jux`, `rev`,
// `superimpose`, `rarely`, `fit`, `slice`, `pattack`, `fmenv`, `fmwave` are all
// core. Only original samples are loaded, under their original names.
//
// Mel2 on editor line 5 is permanently clipped by the sticky header in every
// frame; the m('...') value below is a marked, playable guess.

// ── original samples under the names used in the video ──────────
await samples({
  amen: 'https://raw.githubusercontent.com/switchangel/breaks/main/10_break.wav',
  apache: 'https://raw.githubusercontent.com/switchangel/breaks/main/11_break.wav',
})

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

// ── editor lines 5-31, 2:17 state ───────────────────────────────
// Mini notation goes through m(...) per AGENTS.md.
const Mel2 = m('<0 2 -2@2 -1@2 3@2>') // GUESS: clipped line, see header
const Mel = m('<<-2 -5>@2 <0 -2>@2 -3@2 -4@2>')
const Bass = m('<7@0.5 0@1.5 -2@2 -1@2 3@2>')

const Scale = m('g:minor')

$amenBreak: s(m('amen/4')).fit().slice(16, m('4 5 6 7'))
$apacheBreak: s(m('apache/2')).fit().hpf(200)

// original line 14 has no `$`, so it is only a label there; add `$` to hear it.
$subBass: n(m('<0>').add(Bass)).s(m('supersaw')).scale(Scale)
  .lpf(800).detune(0).transpose(-24).distort(1)

$pluck: n(m('<4 - - - - - >*8').add(Mel2)).s(m('saw')).scale(Scale)
  .lpf(cosine.range(200, 1500).slow(32)).transpose(12).attack(0.2)
  .detune(0.2).room(1).release(4).fm(0.4).fmwave(m('white')).penv(0).pattack(1)
  .lpenv(cosine.range(-5, 6).slow(28)).delay(0.5).cutoff(sine.range(300, 3000).slow(48))

$Kalimba: n(m('<4 7 0 2>*8').add(Mel2)).s(m('supersaw')).scale(Scale).rarely(jux(rev))
  .lpf(cosine.range(200, 1500).slow(32)).transpose(12)
  .detune(0.2).room(1)
  .lpenv(cosine.range(-5, 6).slow(28)).cutoff(sine.range(400, 3000).slow(48))

$ghostTrain: n(m('<4 - - 7 - >*8').add(Mel2)).s(m('square')).scale(Scale)
  .lpf(200).superimpose(x => x.detune(0.5))
  .detune(0.2).release(1).lpenv(cosine.range(-5, 6).slow(28))
  .cutoff(sine.range(500, 2000).slow(48))
  // original: .fm(slider(-0.418)) / .fmh(slider(-0.194,0,1))
  // strudel.cc's slider widget clamps negative values to 0 and desyncs the
  // code, so keep positive sliders and negate the resulting pattern.
  .fm(slider(0.418).mul(-1)).fmwave(m('brown'))
  .fmi(m('4')).fmenv(m('exp')).fmh(slider(0.194, 0, 1).mul(-1)).gain(0.4)
