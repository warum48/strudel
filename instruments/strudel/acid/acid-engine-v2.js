// SYNTHESIS · ACID 303 ENGINE v2 ("fat")
// TB-303-inspired monophonic voice, tuned for weight. Against v1 it adds:
//   - 24 dB/oct filter: two cascaded 12 dB stages (v1 was one);
//   - Bass Comp: a low-passed clean saw mixed back in, restoring the low end a
//     resonant filter eats;
//   - sub oscillator (saw, one octave down) and a detuned "beef" saw;
//   - pre-filter overdrive and a post-VCA soft-clip "muffler" (both with
//     automatic make-up gain), so it stays fat without level jumps;
//   - per-note accent pattern (accent raises the filter env, the level and the
//     decay), and per-note slop (detune + cutoff jitter) for an analog feel.
// Plain `.worklet()` — stock-compatible. Slide between notes still needs a
// persistent voice; per-event worklets cannot glide.

setcpm(136 / 4) // one cycle = one 4/4 bar at 136 BPM


const F = 'sFreq * Math.pow(2, pat[13]/1200)' // note freq + per-note slop
// The filter envelope opens RELATIVE to the base cut (min(1, cut/600)):
// at cut=50 the sweep stays low (truly muffled), at 560 it reaches the old
// ~4.2 kHz peak, and above 600 the envelope is at full range.
const CUTENV =
  'sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8])' +
  '.mul((pat[3] + pat[5]*pat[16]*0.5) * Math.min(1, pat[1] / 600)).mul(6000).add(pat[1] + pat[14])'
const AMPENV =
  'sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8])' +
  '.mul(1 + pat[5]*pat[16]*0.4)'

const ACID_SRC = [
  '(pat[0] === 1 ? pulse(' + F + ', 0.5) : saw(' + F + '))',
  '  .add(saw(' + F + ' * 1.006).mul(pat[15] * 0.4))',
  '  .add(saw(' + F + ' * 0.5).mul(pat[9] * 0.7))',
  '  .distort(pat[6])',
  '  .mul(1 / (1 + pat[6] * 2))',
  '  .qf(0, ' + CUTENV + ', pat[2])',
  '  .qf(0, ' + CUTENV + ', pat[2] * 0.7)',
  '  .add(qf(saw(' + F + '), 0, Math.max(80, Math.min(pat[1] + pat[14], 400)), 0.7).mul(pat[10] * 0.6))',
  '  .mul(' + AMPENV + ')',
  '  .apply(x => x.distort(pat[11]).mul(1 / (1 + pat[11] * 2)))',
  '  .clamp(-1, 1)',
  '  .mul(cc(\'live:acid.voice\').mul(0).add(1))',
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
    name: 'Acid 303 v2',
    voice: {
      name: '303',
      vol: slider(0.5, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      cut: slider(560, 50, 4200, 10),
      cutLive: slider(18000, 50, 18000, 50),
      res: slider(11, 0, 26, 0.1),
      env: slider(0.65, 0, 1, 0.01),
      decay: slider(0.22, 0.02, 1.2, 0.01),
      acc: slider(0.5, 0, 1, 0.01),
      drive: slider(0.25, 0, 1, 0.01),
      aAtt: slider(0.003, 0.001, 0.08, 0.001),
      rel: slider(0.08, 0.01, 0.8, 0.01),
      sub: slider(0.4, 0, 1, 0.01),
      bass: slider(0.45, 0, 1, 0.01),
      muffler: slider(0.3, 0, 1, 0.01),
      accDecay: slider(0.28, 0, 1, 0.01),
      slop: slider(3, 0, 15, 0.5),
      cutJitter: slider(50, 0, 400, 5),
      beef: slider(0.3, 0, 1, 0.01),
      room: slider(0.12, 0, 1, 0.01),
      delay: slider(0.18, 0, 1, 0.01),
    },
  },
}
const { acid } = instruments
const v = acid.voice

// Input params: 0 wave, 1 cut, 2 res, 3 env, 4 decay, 5 acc, 6 drive,
// 7 attack, 8 release, 9 sub, 10 bass, 11 muffler, 12 accDecay,
// 13 slop (cents, per note), 14 cut jitter (Hz, per note), 15 beef, 16 accHit.
const acidVoice = (p, accPat = 0) =>
  p
    .worklet(
      ACID_SRC,
      wave, v.cut, v.res, v.env, v.decay, v.acc, v.drive, v.aAtt, v.rel,
      v.sub, v.bass, v.muffler, v.accDecay,
      rand.range(v.slop.mul(-1), v.slop),
      rand.range(v.cutJitter.mul(-1), v.cutJitter),
      v.beef, accPat,
    )
    .room(v.room).delay(v.delay).gain(v.vol)

const LINE = m('a2 ~ a2 c3 ~ a2 e3 ~ g2 ~ a2 ~ c3 ~ eb3 ~')
const ACC = m('1 0 0 1 0 0 1 0 1 0 0 1 0 1 0 0')

$: acidVoice(note(LINE.add(v.root)), ACC).label('acid.303')
