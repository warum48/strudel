// SYNTHESIS · VOX — formant voice
// A dedicated vocal instrument on Strudel's native 5-band vowel filter.
// The saw "choir" carries the pitch; a noise layer through the same vowel
// filter excites every formant band, so the vowel is audible even on low notes.
// Slow chords, long release. Hidden lab — see web/hidden-tracks.js.

setcpm(60 / 4)

const UI = {
  switches: {
    vowel: ['a', 'e', 'i', 'o', 'u', 'ae', 'aa', 'oe', 'ue', 'y', 'uh', 'un', 'en', 'an', 'on'],
  },
  voice: { target: 'vox.voice', switches: ['vowel'] },
}

const VOWELS = UI.switches.vowel
const vowel = slider(0, 0, 14, 1)

const instruments = {
  vox: {
    name: 'VOX',
    voice: {
      name: 'Formant',
      vol: slider(0.55, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      saw: slider(0.6, 0, 1, 0.01),
      breath: slider(0.22, 0, 1, 0.01),
      choir: slider(2, 1, 4, 1),
      attack: slider(0.08, 0.001, 2, 0.001),
      release: slider(1.2, 0.05, 4, 0.01),
      cut: slider(4200, 50, 9000, 50),
      res: slider(1, 0, 20, 0.1),
      room: slider(0.35, 0, 1, 0.01),
      delay: slider(0.18, 0, 1, 0.01),
    },
  },
}
const { vox } = instruments
const v = vox.voice
const VOWEL = vowel.pick(VOWELS)
const CHORDS = m('<[a2 f3 c4] [f2 c3 g3] [c3 g3 e4] [g2 d3 a3]>')
const TRIM = 0.5

$: note(CHORDS.add(v.root))
  .s('sawtooth')
  .unison(v.choir)
  .detune(0.12)
  .vowel(VOWEL)
  .attack(v.attack).sustain(0.7).release(v.release)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(TRIM).mul(v.saw))
  .label('vox.choir')

$: s('white')
  .vowel(VOWEL)
  .attack(v.attack.mul(1.5)).sustain(0.5).release(v.release)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(v.breath))
  .label('vox.breath')
