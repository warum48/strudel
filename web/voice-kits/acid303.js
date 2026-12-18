// Acid 303 v2 ("fat") Kabel voice kit. DSP source is inlined for `.worklet()`;
// the same source is used by the standalone acid-engine-v2 track.

export const ACID_SRC = "(pat[0] === 1 ? pulse(sFreq * Math.pow(2, pat[13]/1200), 0.5) : saw(sFreq * Math.pow(2, pat[13]/1200)))\n  .add(saw(sFreq * Math.pow(2, pat[13]/1200) * 1.006).mul(pat[15] * 0.4))\n  .add(saw(sFreq * Math.pow(2, pat[13]/1200) * 0.5).mul(pat[9] * 0.7))\n  .distort(pat[6])\n  .mul(1 / (1 + pat[6] * 2))\n  .qf(0, sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8]).mul((pat[3] + pat[5]*pat[16]*0.5) * Math.min(1, pat[1] / 600)).mul(6000).add(pat[1] + pat[14]), pat[2])\n  .qf(0, sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8]).mul((pat[3] + pat[5]*pat[16]*0.5) * Math.min(1, pat[1] / 600)).mul(6000).add(pat[1] + pat[14]), pat[2] * 0.7)\n  .add(qf(saw(sFreq * Math.pow(2, pat[13]/1200)), 0, Math.max(80, Math.min(pat[1] + pat[14], 400)), 0.7).mul(pat[10] * 0.6))\n  .mul(sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8]).mul(1 + pat[5]*pat[16]*0.4))\n  .apply(x => x.distort(pat[11]).mul(1 / (1 + pat[11] * 2)))\n  .clamp(-1, 1)\n  .mul(cc('live:acid.voice').mul(0).add(1))\n  .out()"

export const acid303 = {
  id: 'acid303',
  title: 'Acid 303',
  kind: 'kabel',
  src: ACID_SRC,
  params: [
    { key: 'wave', label: 'Wave', def: 0, min: 0, max: 1, step: 1 },
    { key: 'cut', label: 'Cutoff', def: 560, min: 50, max: 4200, step: 10 },
    { key: 'res', label: 'Resonance', def: 11, min: 0, max: 26, step: 0.1 },
    { key: 'env', label: 'Env amount', def: 0.65, min: 0, max: 1, step: 0.01 },
    { key: 'dec', label: 'Decay', def: 0.22, min: 0.02, max: 1.2, step: 0.01 },
    { key: 'accent', label: 'Accent amount', def: 0.5, min: 0, max: 1, step: 0.01 },
    { key: 'drive', label: 'Drive', def: 0.25, min: 0, max: 1, step: 0.01 },
    { key: 'aAtt', label: 'Attack', def: 0.003, min: 0.001, max: 0.08, step: 0.001 },
    { key: 'rel', label: 'Release', def: 0.08, min: 0.01, max: 0.8, step: 0.01 },
    { key: 'sub', label: 'Sub', def: 0.4, min: 0, max: 1, step: 0.01 },
    { key: 'bass', label: 'Bass comp', def: 0.45, min: 0, max: 1, step: 0.01 },
    { key: 'muffler', label: 'Muffler', def: 0.3, min: 0, max: 1, step: 0.01 },
    { key: 'accDecay', label: 'Accent decay', def: 0.28, min: 0, max: 1, step: 0.01 },
    { key: 'slop', label: 'Slop (cents)', def: 3, min: 0, max: 15, step: 0.5 },
    { key: 'cutJitter', label: 'Cut jitter', def: 50, min: 0, max: 400, step: 5 },
    { key: 'beef', label: 'Beef', def: 0.3, min: 0, max: 1, step: 0.01 },
    { key: 'room', label: 'Room', def: 0.12, min: 0, max: 1, step: 0.01 },
    { key: 'delay', label: 'Delay', def: 0.18, min: 0, max: 1, step: 0.01 },
  ],
  play(note, v, ctx) {
    const accHit = note.acc ? 1 : 0
    const slop = (ctx.rnd(31) * 2 - 1) * v.slop
    const cutJitter = (ctx.rnd(32) * 2 - 1) * v.cutJitter
    return ctx.pure({ note: note.midi })
      .worklet(
        ACID_SRC,
        v.wave, v.cut, v.res, v.env, v.dec, v.accent, v.drive, v.aAtt, v.rel,
        v.sub, v.bass, v.muffler, v.accDecay, slop, cutJitter, v.beef, accHit,
      )
      .room(v.room)
      .delay(v.delay)
      .gain(v.vol * 0.55)
  },
}
