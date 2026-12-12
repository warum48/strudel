// SYNTHESIS · BIA LITE
// A compact Basimilus Iteritas Alter-inspired voice: 6 additive oscillators,
// a folding stage and noise, with Skin / Liquid / Metal modes.
//
// The DSP is a Kabel program embedded in the track and compiled by Strudel's
// native worklet control, so this file is self-contained.

setcpm(120 / 4) // 120 BPM; one cycle = one bar

// Single-quoted lines: the local panel parses template literals as mini-notation.
const BIA_SRC = [
  '(',
  '  pat[7] === 0',
  '    ? sine([sFreq, sFreq*(1.5 + pat[5]*0.2), sFreq*(2 + pat[5]*0.4), sFreq*(2.5 + pat[5]*0.6), sFreq*(3 + pat[5]*0.8), sFreq*(4 + pat[5])])',
  '        .mul([1, .7+pat[4]*.2, .5+pat[4]*.3, .35+pat[4]*.3, .25+pat[4]*.2, .18+pat[4]*.2])',
  '        .add(zaw([sFreq, sFreq*(1.5 + pat[5]*0.2), sFreq*(2 + pat[5]*0.4), sFreq*(2.5 + pat[5]*0.6), sFreq*(3 + pat[5]*0.8), sFreq*(4 + pat[5])]).mul(pat[2]))',
  '        .mix(1)',
  '    : pat[7] === 1',
  '    ? sGate.adsr(0, .05, 0, .05).mul(pat[8]).add(1).mul(sFreq).apply(f =>',
  '        sine([f, f.mul(1.5), f.mul(2), f.mul(2.5), f.mul(3), f.mul(4)])',
  '          .mul([1, .7, .5, .35, .25, .18])',
  '          .add(zaw([f, f.mul(1.5), f.mul(2), f.mul(2.5), f.mul(3), f.mul(4)]).mul(pat[2]))',
  '          .mix(1)',
  '      )',
  '    : sine([sFreq, sFreq*1.5, sFreq*2])',
  '        .add(sine([sFreq*2, sFreq*3, sFreq*4]).mul(1 + pat[2]*4 + pat[4]*2))',
  '        .mix(1)',
  ').apply(x => x',
  '  .mul(sGate.adsr(pat[0], pat[1], 0, pat[1]))',
  '  .add(noise().mul(pat[6]).mul(sGate.adsr(pat[0], .05, 0, .05)))',
  // pre-scale keeps fold=0 clean while the knob still reaches heavy folding
  '  .mul(0.2)',
  '  .fold(pat[3]*8)',
  '  .mul(0.35)',
  ').out()',
].join('\n')

const UI = {
  switches: {
    mode: ['skin', 'liquid', 'metal'],
    range: ['bass', 'alto', 'treble'],
  },
  voice: {
    target: 'bia.voice',
    switches: ['mode', 'range'],
  },
}

// Top-level switches: shown as labelled buttons, not as TONE knobs.
const mode = slider(0, 0, 2, 1)
const range = slider(2, 0, 2, 1)

const instruments = {
  bia: {
    name: 'BIA',
    voice: {
      name: 'BIA lite',
      vol: slider(1, 0, 1, 0.01),
      root: slider(36, 24, 60, 1),
      attack: slider(0.003, 0.001, 0.2, 0.001),
      decay: slider(1.11, 0.01, 1.5, 0.01),
      morph: slider(0.24, 0, 1, 0.01),
      fold: slider(0.06, 0, 1, 0.01),
      harm: slider(0.47, 0, 1, 0.01),
      spread: slider(0, 0, 1, 0.01),
      noise: slider(0, 0, 1, 0.01),
      penv: slider(0.64, 0, 1, 0.01),
      cut: slider(850, 50, 9000, 50),
      res: slider(12.7, 0, 20, 0.1),
      room: slider(0.37, 0, 1, 0.01),
      delay: slider(0.61, 0, 1, 0.01),
    },
  },
}
const { bia } = instruments
const v = bia.voice
const BIA_TRIM = 0.9

// Clean end: fold, noise, spread, harm, morph, penv, res, room, delay -> 0.
// The cutoff floor (50) is intentionally dark; open `cut` for brightness.

// Four-bar broken techno phrase: even density, no rolls, no density spikes.
const RIFF = m('<[x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~] [x ~ ~ x ~ ~ x ~ x ~ ~ x ~ x ~ ~] [x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~] [x ~ ~ x ~ ~ x ~ x ~ x ~ ~ x ~ ~]>')
const PITCH = m('0 0 0 0 0 0 0 0 3 0 0 0 5 0 7 0')
const ACCENT = m('1 .85 1 .9 1 .8 1 .9 1 .85 1 .9 1 .8 1 .9')

$: note(v.root.add(range.sub(1).mul(24)).add(PITCH)).struct(RIFF)
  .worklet(BIA_SRC, v.attack, v.decay, v.morph, v.fold, v.harm, v.spread, v.noise, mode, v.penv)
  .lpf(v.cut).lpq(v.res)
  .room(v.room).delay(v.delay)
  .gain(v.vol.mul(BIA_TRIM).mul(ACCENT))
  .label('bia.voice')

// panel:anim:start — generated, edit in the A popover; delete to stop
globalThis.panelAnim = {
  'bia.voice.cut': { from: 300, to: 1000, cycles: 8, shape: 'sine' },
  'bia.voice.fold': { from: 0.2, to: 0.8, cycles: 4, shape: 'sine' },
  'bia.voice.morph': { from: 0, to: 1, cycles: 4, shape: 'sine' },
};
// panel:anim:end