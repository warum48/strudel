// SYNTHESIS · CS-80 ENGINE
// A Yamaha CS-80-inspired polyanalog voice as one Kabel program: dual detuned
// saws + a centre saw + a PWM pulse + a sub oscillator + ring modulation, an
// HPF and a resonant LPF with its own filter envelope, and a per-note amp
// envelope. Vibrato and PWM are Kabel LFO nodes, so the movement lives inside a
// held note. Plain `.worklet()` — stock-compatible.
//
// Presets (switch): 0 brass · 1 pad · 2 strings (changes the pulse/sub balance).
// See docs/PATTERNS-AND-MOD.md for the Kabel node notes.

setcpm(70 / 4) // one cycle = one 4/4 bar at 70 BPM

// Panel-only live cutoff (orange knob): a low-pass on the worklet output that
// follows the slider while notes are held. Not part of stock strudel.cc.
const cutLive = slider(18000, 50, 18000, 50)

const CS80_SRC = [
  // Pitch: vibrato (LFO) + ribbon scoop (starts flat, rises over its attack).
  '((sine(pat[15]).mul(pat[16])).add(sGate.adsr(pat[18], 0.01, 1, 0.01).sub(1).mul(pat[17])).add(1)).mul(sFreq).apply(fq => (',
  '  saw(fq.mul(Math.pow(2, pat[0]/1200))).mul(0.45)',
  '    .add(saw(fq.mul(Math.pow(2, -pat[0]/1200))).mul(0.45))',
  '    .add(saw(fq).mul(0.35))',
  '    .add(pulse(fq.mul(2), sine(pat[13]).mul(pat[14]).add(pat[1])).mul(pat[3] === 2 ? 0.32 : 0.5))',
  '    .add(saw(fq.mul(0.5)).mul(pat[2] * (pat[3] === 1 ? 0.7 : 0.45)))',
  '    .add(saw(fq.mul(Math.pow(2, pat[0]/1200))).mul(saw(fq.mul(Math.pow(2, -pat[0]/1200)))).mul(pat[12] * 0.2))',
  '    .qf(1, pat[4], 0.7)',
  '    .qf(0, sGate.adsr(pat[8], pat[9], 0, pat[9]).mul(pat[7] * (pat[3] === 0 ? 1.15 : pat[3] === 1 ? 0.9 : 0.7)).mul(6500).add(pat[5]), pat[6])',
  '    .mul(sGate.adsr(pat[10] * (pat[3] === 1 ? 2.5 : pat[3] === 2 ? 2 : 1), 0.3, 0.85, pat[11]))',
  '    .apply(x => x.add(x.delay(sine(0.33).mul(0.0015).add(0.007)).mul(pat[19] * 0.5)))',
  ')).out()',
].join('\n')

const UI = {
  switches: { preset: ['brass', 'pad', 'strings'] },
  voice: {
    target: 'cs80.voice',
    switches: ['preset'],
  },
}

const preset = slider(0, 0, 2, 1)

const instruments = {
  cs80: {
    name: 'CS-80 Engine',
    voice: {
      name: 'CS-80',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      detune: slider(8, 0, 30, 0.1),
      pw: slider(0.42, 0.15, 0.85, 0.01),
      sub: slider(0.35, 0, 1, 0.01),
      hpf: slider(70, 20, 1200, 5),
      cut: slider(1800, 50, 9000, 50),
      res: slider(4, 0, 18, 0.1),
      fenv: slider(0.45, 0, 1, 0.01),
      fAtt: slider(0.01, 0.001, 1.5, 0.001),
      fDec: slider(0.8, 0.02, 4, 0.01),
      aAtt: slider(0.05, 0.001, 3, 0.001),
      aRel: slider(0.9, 0.02, 6, 0.01),
      ring: slider(0, 0, 1, 0.01),
      pwmRate: slider(0.35, 0.02, 8, 0.01),
      pwmDepth: slider(0.12, 0, 0.35, 0.005),
      vibRate: slider(3.6, 0.1, 8, 0.01),
      vibDepth: slider(0, 0, 0.4, 0.005),
      scoop: slider(0.012, 0, 0.06, 0.001),
      scoopAtt: slider(0.12, 0.02, 0.6, 0.005),
      chorus: slider(0.25, 0, 1, 0.01),
      room: slider(0.35, 0, 1, 0.01),
      delay: slider(0.15, 0, 1, 0.01),
    },
  },
}
const { cs80 } = instruments
const v = cs80.voice

// One reusable voice: dual-VCO polyanalog with PWM, sub, ring, HPF→LPF and a
// filter envelope. Input params are (0 detune, 1 pw, 2 sub, 3 preset, 4 hpf,
// 5 cut, 6 res, 7 fenv, 8 fAtt, 9 fDec, 10 aAtt, 11 aRel, 12 ring, 13 pwmRate,
// 14 pwmDepth, 15 vibRate, 16 vibDepth, 17 scoop, 18 scoopAtt, 19 chorus).
const cs80Voice = (p) =>
  p
    .worklet(
      CS80_SRC,
      v.detune, v.pw, v.sub, preset,
      v.hpf, v.cut, v.res,
      v.fenv, v.fAtt, v.fDec,
      v.aAtt, v.aRel, v.ring,
      v.pwmRate, v.pwmDepth, v.vibRate, v.vibDepth,
      v.scoop, v.scoopAtt, v.chorus,
    )
    .room(v.room).delay(v.delay).gain(v.vol)

const CHORDS = m('<[d3,f3,a3] [bb2,d3,f3] [g2,bb2,d3] [a2,c3,e3]>')
const LEAD = m('<a4 ~ ~ g4 ~ f4 ~ e4 ~>')

$: cs80Voice(note(CHORDS.add(v.root)).slow(2)).label('cs80.chords')
$: cs80Voice(note(LEAD.add(v.root).add(12))).label('cs80.lead')
