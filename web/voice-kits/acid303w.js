// Acid 303 W voice kit: the persistent WASM voice (web/acid-voice.js).
const P = (key, label, def, min, max, step = 0.01) => ({ key, label, def, min, max, step })

export const acid303w = {
  id: 'acid303w',
  title: 'Acid 303 W',
  kind: 'wasm',
  params: [
    P('wave', 'Wave', 0, 0, 1),
    P('cut', 'Cutoff', 420, 50, 8000, 10),
    P('res', 'Resonance', 0.72, 0, 1),
    P('env', 'Env amount', 0.55, 0, 1),
    P('decay', 'Decay', 0.28, 0.02, 2),
    P('accent', 'Accent amount', 0.65, 0, 1),
    P('slide', 'Slide time', 0.07, 0.01, 0.4),
    P('slides', 'Slide chance', 0.18, 0, 1),
    P('drive', 'Drive', 0.35, 0, 1),
    P('tone', 'Tone', 0.7, 0, 1),
    P('body', 'Body', 0.6, 0, 1),
    P('sub', 'Sub', 0.3, 0, 1),
    P('beef', 'Beef', 0.25, 0, 1),
    P('width', 'Width', 0.25, 0, 1),
    P('attack', 'Attack', 0.003, 0.001, 0.08, 0.001),
    P('release', 'Release', 0.06, 0.01, 0.8),
    P('drift', 'Drift (cents)', 4, 0, 15, 0.5),
    P('room', 'Room', 0.1, 0, 1),
    P('delay', 'Delay', 0.15, 0, 1),
  ],
  play(note, v, ctx) {
    const hap = { s: 'acid303w', note: note.midi, gain: v.vol * 0.8, room: v.room, delay: v.delay }
    for (const k of ['wave', 'cut', 'res', 'env', 'decay', 'accent', 'slide', 'drive', 'tone', 'body', 'sub', 'beef', 'width', 'attack', 'release', 'drift']) {
      hap['w_' + k] = v[k]
    }
    hap.w_hit = note.acc ? 1 : 0
    hap.w_glide = ctx.rnd(41) < v.slides ? 1 : 0
    return ctx.pure(hap)
  },
}
