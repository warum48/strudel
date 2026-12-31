// AKKORD WASM - dub chord voice, 122 BPM. Panel only: s('akkord').
// Echo: add "Dub Echo" from the SFX menu (3/16, ping-pong); Phase is optional.
// Mini-notation only through m(...).
setcpm(122 / 4)

const WASM_PARAMS = ['chord', 'inversion', 'detune', 'pulse', 'sub', 'noise', 'harm', 'hratio',
  'cutoff', 'resonance', 'env_amt', 'fdecay', 'ladder', 'ladder_step', 'pump', 'lfo',
  'attack', 'decay', 'sustain', 'release', 'drive', 'width', 'level', 'filter', 'shaper']
for (const p of WASM_PARAMS) registerControl('w_' + p)

const chord = slider(1, 0, 6, 1) // min m7 m9 7sus4 maj7 m11 5th
const cutoff = slider(450, 60, 6000, 1)
const env = slider(0.5, 0, 1, 0.01)
const harm = slider(0.35, 0, 1, 0.01)
const ladder = slider(0.5, 0, 0.95, 0.01)
const filter = slider(0, 0, 5, 1) // lp12 lp24 bp hp notch phaser
const shaper = slider(0, 0, 4, 1) // soft hard fold asym sine
const vol = slider(1.2, 0, 3, 0.01)

$: note(m("<c3 c3 c3 [ab2 bb2]>"))
  .struct(m("<[~ ~ ~ x ~ ~ ~ ~] [~ ~ ~ x ~ ~ x ~]>"))
  .s('akkord')
  .w_chord(chord).w_filter(filter).w_shaper(shaper).w_cutoff(cutoff).w_env_amt(env).w_harm(harm).w_ladder(ladder)
  .w_ladder_step(60 / 122 * 0.75).w_release(0.8)
  .clip(0.6).gain(vol).room(0.35).rsize(5)

$: s(m("bd*4")).bank('RolandTR909').gain(0.8)
