// AKKORD - dub chord synth, stock Strudel version, 122 BPM
// Mini-notation only through m(...).
setcpm(122 / 4)

const chord = slider(1, 0, 6, 1)   // min m7 m9 7sus4 maj7 m11 5th
const filter = slider(0, 0, 5, 1)  // lp12 ladder lp24 bandpass highpass phaser
const shaper = slider(0, 0, 4, 1)  // soft hard fold asym sine
const cutoff = slider(450, 60, 6000, 1)
const res = slider(5, 0, 20, 0.1)
const env = slider(3, 0, 6, 0.1)
const drive = slider(0.8, 0, 4, 0.01)
const ladder = slider(0.5, 0, 0.95, 0.01)
const echo = slider(0.5, 0, 1, 0.01)
const fb = slider(0.6, 0, 0.9, 0.01)
const vol = slider(0.7, 0, 2, 0.01)

const SHAPES = ['soft', 'hard', 'fold', 'asym', 'sinefold']
const semis = chord.pick([m("0,3,7"), m("0,3,7,10"), m("0,3,7,10,14"),
  m("0,5,7,10"), m("0,4,7,11"), m("0,3,7,10,17"), m("0,7,12")])
const roots = m("<48 48 48 [44 46]>")
const hits = m("<[~ ~ ~ x ~ ~ ~ ~] [~ ~ ~ x ~ ~ x ~]>")
const lp = (type) => (x) => x.lpf(cutoff).lpq(res).lpenv(env).lpd(0.22).lps(0).ftype(type)

const voice = (x) => x
  .pickF(filter, [
    lp('12db'), lp('ladder'), lp('24db'),
    (y) => y.bpf(cutoff.mul(2)).bpq(res).bpenv(env).bpd(0.22).bps(0),
    (y) => y.hpf(cutoff).hpq(res).hpenv(env).hpd(0.22).hps(0),
    (y) => y.lpf(cutoff.mul(5)).phaser(0.4).phaserdepth(0.9).phasercenter(cutoff.mul(2)),
  ])
  .distort(drive).distorttype(shaper.fmap((i) => SHAPES[Math.round(i)])).distortvol(0.5)
  .attack(0.004).decay(0.5).sustain(0.25).release(0.6)
  .delay(echo).delaysync(3 / 16).delayfeedback(fb)
  .room(0.35).rsize(5).gain(vol).orbit(2)

$: note(roots.add(semis)).struct(hits)
  .s('supersaw').unison(2).detune(0.12).spread(0.7).noise(0.05)
  .clip(0.6).apply(voice)
  .echo(3, 3 / 16, ladder)

$: note(roots.sub(12)).struct(hits).s('sine').clip(0.6)
  .attack(0.005).release(0.2).gain(vol.mul(0.35))

$: s(m("bd*4")).bank('RolandTR909').gain(0.8).orbit(1)
