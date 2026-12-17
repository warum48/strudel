// SYNTHESIS · VOX2 — minimal native formant voice
// Straight from the Strudel docs: a saw through the 5-band vowel filter.
// No LPF/HPF/room/delay — they can mask the formants. Low notes give dense
// harmonics, which is where the vowels read best. Hidden lab.

const instruments = {
  vox: {
    name: 'VOX2',
    voice: {
      name: 'Formant',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
    },
  },
}
const v = instruments.vox.voice

$: note(m('[c2 <eb2 <g2 g1>>]*2').add(v.root))
  .s('sawtooth')
  .vowel(m('<a e i <o u>>'))
  .gain(v.vol)
  .label('vox2.formant')
