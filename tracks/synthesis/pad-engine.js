// SYNTHESIS · PAD UNISON ENGINE
// A polyanalog pad voice as one Kabel program: 7 detuned saws (unison) + a
// pulse layer + a sub saw, into an HPF and a resonant LPF with its own filter
// envelope, a fold/drive stage and an amp envelope, plus a short chorus delay.
// Plain `.worklet()` — stock-compatible. Replaces `s('supersaw')` stacks (many
// native oscillators per note) with one voice per note.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

// Panel-only live cutoff (orange knob): a low-pass on the worklet output that
// follows the slider while notes are held. Not part of stock strudel.cc.
const cutLive = slider(18000, 50, 18000, 50)

const PAD_SRC = [
  'saw([-3,-2,-1,0,1,2,3].map(o => sFreq * Math.pow(2, o * pat[0] / 1200))).mul([0.35,0.55,0.75,1,0.75,0.55,0.35]).mix(1)',
  '  .add(pulse(sFreq, 0.5).mul(pat[1] * 0.35))',
  '  .add(saw(sFreq * 0.5).mul(pat[2] * 0.5))',
  '  .qf(1, pat[3], 0.7)',
  '  .qf(0, sGate.adsr(pat[7], pat[8], 0, pat[8]).mul(pat[6]).mul(6000).add(pat[4]), pat[5])',
  '  .fold(1 + pat[11] * 6)',
  '  .mul(1 / (1 + pat[11] * 2))',
  '  .mul(sGate.adsr(pat[9], 0.3, 1, pat[10]))',
  '  .apply(x => x.add(x.delay(sine(0.33).mul(0.0015).add(0.007)).mul(pat[12] * 0.5)))',
  '  .out()',
].join('\n')

const instruments = {
  pad: {
    name: 'Pad Unison',
    voice: {
      name: 'Pad',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      detune: slider(14, 0, 40, 0.1),
      pulse: slider(0.25, 0, 1, 0.01),
      sub: slider(0.3, 0, 1, 0.01),
      hpf: slider(60, 20, 1200, 5),
      cut: slider(1600, 50, 8000, 50),
      res: slider(2, 0, 18, 0.1),
      fenv: slider(0.6, 0, 1, 0.01),
      fAtt: slider(3, 0.01, 8, 0.05),
      fDec: slider(6, 0.05, 10, 0.05),
      att: slider(2, 0.01, 8, 0.05),
      rel: slider(4, 0.05, 10, 0.05),
      drive: slider(0.2, 0, 1, 0.01),
      chorus: slider(0.3, 0, 1, 0.01),
      room: slider(0.4, 0, 1, 0.01),
      delay: slider(0.1, 0, 1, 0.01),
    },
  },
}
const { pad } = instruments
const v = pad.voice

// Input params: 0 detune, 1 pulse, 2 sub, 3 hpf, 4 cut, 5 res, 6 fenv,
// 7 fAtt, 8 fDec, 9 aAtt, 10 aRel, 11 drive, 12 chorus.
const padVoice = (p) =>
  p
    .worklet(
      PAD_SRC,
      v.detune, v.pulse, v.sub, v.hpf, v.cut, v.res,
      v.fenv, v.fAtt, v.fDec, v.att, v.rel, v.drive, v.chorus,
    )
    .room(v.room).delay(v.delay).gain(v.vol)

const CHORDS = m('<[d3,f#3,a3] [b2,d3,f#3] [e3,a3,b3]>')

$: padVoice(note(CHORDS.add(v.root)).slow(2)).label('pad.unison')
