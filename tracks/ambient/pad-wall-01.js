// AMBIENT · PAD WALL 01 ("warm bloom")
// A controlled pad study on the pad-unison v2 engine: 7 detuned saws with a
// `unison` control, saw/pulse/sub levels, HPF → resonant LPF with its own
// filter envelope, fold, amp envelope and chorus. A slow filter LFO is exposed
// but tiny by default (lfoDepth 0.06 → ±120 Hz). Chords change every 2 bars so
// the voice knobs respond within a few seconds.
//
// Structure: one Kabel pad voice per note + a quiet sine sub under the chord
// root. No hidden modulation: every movement is a visible knob or envelope.

setcpm(60 / 4) // one cycle = one 4/4 bar at 60 BPM

const PAD_SRC = [
  'saw([-3,-2,-1,0,1,2,3].map(o => sFreq * Math.pow(2, o * pat[0] / 1200)))',
  '  .mul([0.35*pat[1],0.55*pat[1],0.75*pat[1],1,0.75*pat[1],0.55*pat[1],0.35*pat[1]]).mix(1).mul(pat[2])',
  '  .add(pulse(sFreq, 0.5).mul(pat[3] * 0.5))',
  '  .add(saw(sFreq * 0.5).mul(pat[4] * 0.5))',
  '  .fold(1 + pat[13] * 3)',
  '  .mul(1 / (1 + pat[13] * 1.5))',
  '  .qf(1, pat[5], 0.7)',
  '  .qf(0, sine(pat[15]).mul(pat[16]).mul(2000).add(pat[6]).add(sGate.adsr(pat[9], pat[10], 0, pat[10]).mul(pat[8]).mul(6000)), pat[7])',
  '  .qf(0, sine(pat[15]).mul(pat[16]).mul(2000).add(pat[6]).add(sGate.adsr(pat[9], pat[10], 0, pat[10]).mul(pat[8]).mul(6000)), pat[7] * 0.7)',
  '  .mul(sGate.adsr(pat[11], 0.3, 1, pat[12]))',
  '  .apply(x => x.add(x.delay(sine(0.33).mul(0.0015).add(0.007)).mul(pat[14] * 0.5)))',
  '  .out()',
].join('\n')

const UI = {}

const instruments = {
  pad: {
    name: 'Pad Wall',
    voice: {
      name: 'Pad',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      detune: slider(11, 0, 40, 0.1),
      unison: slider(0.7, 0, 1, 0.01),
      saw: slider(0.9, 0, 1, 0.01),
      pulse: slider(0.08, 0, 1, 0.01),
      sub: slider(0.25, 0, 1, 0.01),
      hpf: slider(60, 20, 1200, 5),
      cut: slider(1200, 50, 8000, 50),
      res: slider(1.6, 0, 18, 0.1),
      fenv: slider(0.22, 0, 1, 0.01),
      fAtt: slider(3, 0.01, 8, 0.05),
      fDec: slider(5, 0.05, 10, 0.05),
      att: slider(2.5, 0.01, 8, 0.05),
      rel: slider(4.5, 0.05, 10, 0.05),
      drive: slider(0.08, 0, 1, 0.01),
      chorus: slider(0.25, 0, 1, 0.01),
      lfoRate: slider(0.06, 0.01, 2, 0.01),
      lfoDepth: slider(0.05, 0, 1, 0.01),
      room: slider(0.45, 0, 1, 0.01),
      delay: slider(0.1, 0, 1, 0.01),
    },
    sub: {
      name: 'Sub',
      vol: slider(0.1, 0, 0.4, 0.005),
    },
  },
}
const { pad } = instruments
const v = pad.voice

// Input params: 0 detune, 1 unison, 2 saw, 3 pulse, 4 sub, 5 hpf, 6 cut,
// 7 res, 8 fenv, 9 fAtt, 10 fDec, 11 aAtt, 12 aRel, 13 drive, 14 chorus,
// 15 lfoRate, 16 lfoDepth.
const padVoice = (p) =>
  p
    .worklet(
      PAD_SRC,
      v.detune, v.unison, v.saw, v.pulse, v.sub, v.hpf, v.cut, v.res,
      v.fenv, v.fAtt, v.fDec, v.att, v.rel, v.drive, v.chorus,
      v.lfoRate, v.lfoDepth,
    )
    .compressor('-24:6:10:0.02:0.25').room(v.room).delay(v.delay).gain(v.vol)

const CHORDS = m('<[d3,f#3,a3] [b2,d3,f#3] [e3,a3,b3] [g3,b3,d4]>')
const SUBS = m('<d1 b1 e1 g1>')

$: padVoice(note(CHORDS.add(v.root)).slow(2)).label('pad.wall')
$: note(SUBS.add(v.root)).s('sine').attack(2).sustain(1).release(3)
  .lpf(140).room(0.2).orbit(1).gain(pad.sub.vol).label('pad.sub')
