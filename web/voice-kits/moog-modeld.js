// Moog Model D Kabel voice kit. DSP source is inlined for `.worklet()`;
// the same source is used by the standalone
// instruments/strudel/moog/model-d-02-kabel.js track. Keep both in sync.
//
// Inputs (pat[n], substituted as plain numbers before Kabel compilation):
//   0   glideRatio   = 2^((prevNote - curNote)/12), 1 = no glide
//   1   glideTime    = glide duration in seconds (Model D "Glide")
//   2,3,4  tune      = osc1/2/3 Tune in cents (-50..50)
//   5   noise        = mixer Noise fader (pink noise level)
//   6..9  amp ADSR   = loudness contour attack, decay, sustain, release
//   10..12 waves     = osc1/2/3 waveform (0 saw, 1 square, 2 tri)
//   13..15 octaves   = osc1/2/3 range (0 16', 1 8', 2 4') -> 2^(n-1)
//   16..18 levels    = osc1/2/3 mixer faders
// `sFreq` -> note frequency in Hz, `sGate` -> per-note gate signal.
// Only original Model D controls live here; filtering (24 dB ladder, emphasis,
// contour) is handled by superdough after the worklet.
export const MODELD_SRC = [
  'let ge = sGate.adsr(0.001, Math.max(0.001, pat[1]), 0, 0.001);',
  'let f = pow(pat[0], ge).mul(sFreq);',
  'const wosc = (fr, w) => w === 0 ? saw(fr) : (w === 1 ? pulse(fr, 0.5) : tri(fr));',
  'let o1f = f.mul(Math.pow(2, pat[13] - 1) * Math.pow(2, pat[2] / 1200));',
  'let o2f = f.mul(Math.pow(2, pat[14] - 1) * Math.pow(2, pat[3] / 1200));',
  'let o3f = f.mul(Math.pow(2, pat[15] - 1) * Math.pow(2, pat[4] / 1200));',
  'let lvl = Math.max(0.001, pat[16] + pat[17] + pat[18]);',
  'wosc(o1f, pat[10]).mul(pat[16])',
  '  .add(wosc(o2f, pat[11]).mul(pat[17]))',
  '  .add(wosc(o3f, pat[12]).mul(pat[18]))',
  '  .mul(0.45 / lvl)',
  '  .add(pink().mul(pat[5]))',
  '  .mul(sGate.adsr(pat[6], pat[7], pat[8], pat[9]))',
  '  .mul(1.35)',
  '  .out()',
].join('\n');

// Pure previous-note glide helper for generated RIG / overlay tracks.
// Takes the lane's note pattern (mini-notation strings or MIDI numbers),
// converts to MIDI via `.add(0)`, and returns 2^((prevNote - curNote)/12)
// with a 2-cycle lookback so bar boundaries glide too. Queried on the same
// arc as the lane, so `.worklet()` time-aligns it with the note. No mutable
// state, so repeated queries (drawing, scheduling, layers) always agree.
export const MODEL_D_GLIDE_SRC = `(notePat) => {
  const LOOKBACK = 2;
  const np = notePat.add(0);
  return np.withHaps((haps, state) => {
    const wide = np.queryArc(state.span.begin.sub(LOOKBACK).valueOf(), state.span.end.valueOf());
    const evs = wide
      .filter((h) => h.hasOnset() && typeof h.value === 'number')
      .map((h) => ({ t: h.whole.begin.valueOf(), n: h.value }))
      .sort((a, b) => a.t - b.t);
    return haps.map((h) => {
      if (!h.hasOnset() || typeof h.value !== 'number') return h.withValue(() => 1);
      const t = h.whole.begin.valueOf();
      let prev = null;
      for (const e of evs) {
        if (e.t >= t - 1e-9) break;
        prev = e.n;
      }
      const semis = prev === null ? 0 : Math.max(-24, Math.min(24, prev - h.value));
      return h.withValue(() => Math.pow(2, semis / 12));
    });
  });
}`;
