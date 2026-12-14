// SYNTHESIS · ACID 303 ENGINE
// A TB-303-inspired monophonic voice as one Kabel program: one oscillator
// (saw or square) into a resonant lowpass with its own decay envelope, plus
// accent (raises the filter env and the level) and overdrive. Plain
// `.worklet()` — stock-compatible.
//
// Note: a per-note worklet cannot glide *between* notes; real 303 slide needs a
// persistent voice. The rest of the character (squelch, accent, drive) is here.

setcpm(136 / 4) // one cycle = one 4/4 bar at 136 BPM

// Panel-only live cutoff (orange knob): a low-pass on the worklet output that
// follows the slider while notes are held. Not part of stock strudel.cc.
const cutLive = slider(18000, 50, 18000, 50)

const ACID_SRC = [
  '(pat[0] === 1 ? pulse(sFreq, 0.5) : saw(sFreq))',
  '  .qf(0, sGate.adsr(pat[7], pat[4], 0, pat[8]).mul(pat[3] + pat[5]*0.5).mul(6000).add(pat[1]), pat[2])',
  '  .distort(pat[6])',
  '  .mul(sGate.adsr(pat[7], pat[4], 0, pat[8]).mul(1 + pat[5]*0.35))',
  '  .clamp(-1, 1)',
  '  .out()',
].join('\n')

const UI = {
  switches: { wave: ['saw', 'square'] },
  voice: {
    target: 'acid.voice',
    switches: ['wave'],
  },
}

const wave = slider(0, 0, 1, 1)

const instruments = {
  acid: {
    name: 'Acid 303',
    voice: {
      name: '303',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      cut: slider(620, 50, 4200, 10),
      res: slider(14, 0, 28, 0.1),
      env: slider(0.6, 0, 1, 0.01),
      decay: slider(0.22, 0.02, 1.2, 0.01),
      acc: slider(0.3, 0, 1, 0.01),
      drive: slider(0.35, 0, 1, 0.01),
      aAtt: slider(0.003, 0.001, 0.08, 0.001),
      rel: slider(0.08, 0.01, 0.8, 0.01),
      room: slider(0.12, 0, 1, 0.01),
      delay: slider(0.18, 0, 1, 0.01),
    },
  },
}
const { acid } = instruments
const v = acid.voice

// Input params: 0 wave (0 saw/1 square), 1 cut, 2 res (Q), 3 env, 4 decay,
// 5 accent, 6 drive, 7 attack, 8 release.
const acidVoice = (p) =>
  p
    .worklet(
      ACID_SRC,
      wave, v.cut, v.res, v.env, v.decay, v.acc, v.drive, v.aAtt, v.rel,
    )
    .room(v.room).delay(v.delay).gain(v.vol)

const LINE = m('a2 ~ a2 c3 ~ a2 e3 ~ g2 ~ a2 ~ c3 ~ eb3 ~')

$: acidVoice(note(LINE.add(v.root))).label('acid.303')
