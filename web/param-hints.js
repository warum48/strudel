// Tooltip hints for TONE parameters of the complex instruments.
//
// A hint is `{ desc, tip }`: what the knob changes, and one practical tip. The
// panel shows it when the parameter name is hovered (see `makeRow`). Nothing
// here touches audio - it is pure metadata.
//
// Resolution order, first match wins:
//   1. `desc` / `tip` written on the param itself (e.g. Hakken Machine);
//   2. a per-instrument override (`GROUP_HINTS[group][key]`);
//   3. a shared key (`COMMON_HINTS[key]`);
//   4. a mute switch or a suffix family (`_vol`, `_tune`, `_dec`, `_cut` ...);
//   5. the select's option list;
//   6. the semantic kind (level / pitch / timbre ...).
// So every helper param gets a tooltip, and the more specific text always wins.

import { paramKind } from './param-kinds.js';

const H = (desc, tip = '') => ({ desc, tip });
const trim = (s) => (typeof s === 'string' ? s.trim() : '');

// ── 3. shared keys ──────────────────────────────────────────────────────────
export const COMMON_HINTS = {
  vol: H('Master level of this instrument.', 'The MIXER row: mute/solo there; leave headroom before the master.'),
  seed: H('Seed of the generator: the same settings and seed replay the same part.', 'Change it for a variation without touching anything else.'),
  dens: H('Density: how many events the generator places per bar.', 'Low is sparse, high is busy - lower the level when you raise it.'),
  width: H('Stereo width of the voices.', '0 is mono, 1 is wide; narrow it if the low end blurs.'),
  root: H('Root note of the scale.', 'A Harmony Bus leader can override it when follow is on.'),
  swing: H('Swing: delays every second step for a shuffled feel.', 'A little goes far; too much breaks the grid.'),
  chaos: H('Amount of randomness in the generated part.', '0 is fixed, 0.3-0.5 is musical, above 0.8 it falls apart.'),
  cut: H('Filter cutoff.', 'Lower it to tame a bright layer instead of lowering its volume.'),
  harmonyRole: H('How this instrument joins the Harmony Bus: Auto follows the leader, Lead publishes key/scale, Follow listens, Free ignores it.', 'Auto keeps it in key when another instrument leads.'),
  rev_size: H('Reverb room size.', 'Bigger is longer and darker; lower it when the mix gets muddy.'),
  drift: H('Timing drift between players: each voice floats slightly off the grid.', '0 is studio-tight, 2 sounds like a loose live ensemble.'),
  fill: H('How often fills are inserted at phrase ends.', 'Raise it for transitions, lower it for a steady groove.'),
  follow: H('Whether key/scale follow the Harmony Bus leader.', 'Follow keeps this part in key with the rest.'),
  ghost: H('Level of quiet grace notes between the main hits.', 'Ghosts add groove without changing the pattern.'),
  human: H('Human timing and velocity variation.', '0 is machine-tight; 1-2 feels played by hand.'),
  energy: H('Overall intensity: more layers, accents and an opening filter curve.', 'Ride it inside a section instead of switching scenes.'),
  lilt: H('Lilt / accent shape: how strongly long and short events lean against each other.', 'Low is even, high is dancing.'),
  rate: H('Rate of the generator or modulator.', 'Higher is faster; the exact sync depends on the instrument.'),
  room: H('Reverb send.', 'A little glues a kit; too much smears the transients.'),
  anchor: H('How strongly the generator pulls back to the downbeat.', '1 keeps a clear pulse, 0 lets it float.'),
  cadence: H('Length of the repeating gong / cycle phrase.', 'Match it to the style or the cycle feels off.'),
  micro: H('Micro-timing: tiny offsets around the grid.', 'Adds a human feel; 0 is exact.'),
  style: H('Style preset: the backbone and vocabulary of the part.', 'Switch it while playing to change the feel without stopping.'),
  bright: H('Brightness of the voice.', 'Lower it for a darker tone before reaching for the filter.'),
  res: H('Filter resonance.', 'High values whistle; back off if it gets sharp.'),
  scale: H('Scale used for the notes.', 'A Harmony leader can override it when follow is on.'),
  oct: H('Octave of the part.', 'Drop it when the part collides with the bass.'),
  tail: H('Release tail of the voices.', 'Long tails need a lower level to avoid build-up.'),
  vary: H('How much the phrase changes from bar to bar.', '0 freezes it, 1 is a wild mutation.'),
  verb: H('Reverb send / amount.', 'Shorten it when the part is dense.'),
  span: H('Range the generator moves through (scale degrees or semitones).', 'Small is a motif, large is a run.'),
  leap: H('Chance and size of jumps instead of stepwise motion.', 'Low sings, high jumps around.'),
  hold: H('How long a generated event is held before the next one.', 'Long holds tie the phrase; short ones chatter.'),
  att: H('Attack time.', 'Slow attacks soften a pad; fast ones keep drum transients.'),
  rel: H('Release time.', 'Long releases fill the gaps and can build up.'),
  fat: H('Thickens the voice with an extra detuned layer.', 'Compensate the level after adding fat.'),
  feel: H('Human feel: timing and accent push around the grid.', 'A small amount makes straight patterns breathe.'),
  pitch: H('Global pitch offset.', 'Use it to sit the whole kit in a different key.'),
  rev: H('Reverb send.', 'Short and dark for drums, long for pads.'),
  ratchet: H('Chance of a retriggered (stuttered) hit.', 'A little on hats adds rolls.'),
  var: H('Variation amount between repeats.', '0 repeats exactly; higher keeps changing.'),
  voicing: H('Chord voicing style.', 'Auto picks the voicing closest to the previous chord.'),
  solo: H('Level of the solo voice.', 'Balance it against the keys.'),
  solo_oct: H('Octave of the solo voice.', 'Push it up so it cuts through the comp.'),
  solo_voice: H('Lead voice of the solo.', 'Rhodes is warm, theremin is wild, Moog is fat.'),
  keys_oct: H('Octave of the chord keys.', 'Keep the keys under the solo.'),
  keys_voice: H('Voice of the chord keys.', 'Rhodes is a classic comp, Crate Pad is a bed.'),
  x: H('Horizontal position in the pattern / map.', 'Small moves change the feel; most patterns are periodic.'),
  y: H('Vertical position: the density / variation axis.', 'One step up usually means busier.'),
  bank: H('Sample bank used by the instrument.', 'Different banks have different characters.'),
  turn: H('Turing-machine style drift: how many loop slots re-roll per phrase.', '0 freezes the riff, 1 mutates it fast.'),
  acc: H('Accent amount: how much stronger the downbeat hits are.', 'Higher makes the groove jump.'),
  euclid: H('Euclidean pull of the rhythm: how evenly the hits spread.', 'Low clusters, high is even.'),
  len: H('Length of the generated loop / riff.', 'Short repeats sooner, long evolves.'),
  link: H('Whether this instrument follows the shared Jazz key and context.', 'Link it when playing with the other Jazz voices.'),
  half: H('Half-time feel: spreads the groove over two bars.', 'Good for a breakdown; turn it off to double up.'),
  form: H('Song form used by the combo.', 'Each form has its own chord-cycle length.'),
  mood: H('Mood / tension of the harmony: brighter or darker chord choices.', 'Ride it slowly; it changes the whole colour.'),
  spice: H('Harmonic spice: extensions and alterations in the chords.', 'Low is plain, high is jazzier and more tense.'),
  preset: H('Preset: a ready-made set of values.', 'Start from one and tweak from there.'),
  brk: H('Break sample used by the drummer.', 'A different break changes the whole character.'),
  gate: H('Gate length of each hit.', 'Short is clipped and tight, long lets the hit ring.'),
  crush: H('Bit-crush amount.', 'Adds grit; compensate the level.'),
  duck: H('Sidechain ducking amount.', 'The kick pulls the bass and pad down; 0 leaves them flat.'),
};

// ── 2. per-instrument overrides ─────────────────────────────────────────────
// Only where a shared key lies, or where the instrument has a unique knob.
export const GROUP_HINTS = {
  windchimes: {
    low: H('Level of the low-register bells.'),
    mid: H('Level of the mid-register bells.'),
    high: H('Level of the high-register bells.'),
    low_var: H('How much the low bells vary between strikes.'),
    mid_var: H('How much the mid bells vary between strikes.'),
    high_var: H('How much the high bells vary between strikes.'),
    low_oct: H('Octave transpose of the low register.'),
    mid_oct: H('Octave transpose of the mid register.'),
    high_oct: H('Octave transpose of the high register.'),
    rev_low: H('Reverb send of the low bells.'),
    rev_mid: H('Reverb send of the mid bells.'),
    rev_high: H('Reverb send of the high bells.'),
    fifth: H('How much a fifth is added to each bell.'),
    rich: H('Richness: extra partials per bell.'),
    soft: H('Softness of the strike.'),
    length: H('Ring length of the bells.'),
    echo: H('Echo send.', 'Long echoes blur the rhythm - shorten them for busy parts.'),
    dlytime: H('Echo delay time.'),
    dlyfb: H('Echo feedback.', 'High feedback keeps repeating; watch the level.'),
  },
  idm: {
    kick: H('Level of the whole kick family.'),
    snare: H('Level of the whole snare family.'),
    click: H('Level of the whole click family.'),
    kick_var: H('How much the kick voice changes between hits.'),
    snare_var: H('How much the snare voice changes between hits.'),
    click_set: H('Which click set is used.'),
    click_var: H('How much the click varies between hits.'),
    rev_snare: H('Reverb send of the snare.'),
    rev_click: H('Reverb send of the clicks.'),
  },
  bali: {
    kendang: H('Level of the kendang pair.'),
    gangsa: H('Level of the gangsa.'),
    reyong: H('Level of the reyong.'),
    gongs: H('Level of the gong family.'),
    ceng: H('Level of the ceng.'),
    ombak: H('Tuning beat between paired instruments.', '0 is clean and Western, high is the shimmering gamelan wobble.'),
    angsel: H('Chance of a sudden unison accent and stop every eight gong cycles.', 'High is exciting but hard to play over.'),
    kotekan: H('Interlocking pattern the gangsa play.'),
    pace: H('Speed of the gong cycle.'),
  },
  pinpeat: {
    sampho: H('Level of the sampho.'),
    skor: H('Level of the skor thom pair.'),
    chhing: H('Level of the chhing.'),
    kong: H('Level of the kong vong.'),
    roneat: H('Level of the roneat.'),
    choan: H('Mode of the sampho choan pattern.'),
    pace: H('Speed of the gong cycle.'),
    mode: H('Pinpeat mode: the ensemble variant.', 'Each mode has its own drum and gong behaviour.'),
  },
  korean: {
    gong: H('Level of the gongs (jing and kkwenggwari).'),
    janggu: H('Level of the janggu.'),
    buk: H('Level of the buk.'),
    sogo: H('Level of the sogo.'),
    jangdan: H('Jangdan: the rhythmic cycle the ensemble plays.'),
  },
  ewe: {
    bell: H('Level of the bell (gankogui).'),
    rattle: H('Level of the rattle (axatse).'),
    drum: H('Level of the drum family.'),
    style: H('Style: the Ewe ensemble variant.'),
  },
  thai: {
    drums: H('Level of the drums (taphon and klong).'),
    cymbals: H('Level of the cymbals (ching).'),
    gongs: H('Level of the gongs (khong).'),
    ranat: H('Level of the ranat.'),
    chan: H('Chan: the speed / density level of the piphat cycle.'),
  },
  dnb: {
    mode: H('Kit mode: 0 = drum & bass, 1 = gabber / breakcore.', 'Gabber mode swaps the kit and the feel.'),
    style: H('Style backbone: the groove vocabulary of the part.'),
    hat_open: H('How open the hats are.', 'More open is longer and louder.'),
    hat_roll: H('Roll / retrigger amount on the hats.'),
    muteMode: H('When mutes apply: 0 immediately, 1 from the next bar.', 'Next bar keeps a mute musical instead of cutting mid-hit.'),
  },
  jungle: {
    mode: H('Kit mode: 0 = jungle kit, 1 = gabber / breakcore kit.', 'Breakcore mode swaps the kit and the feel.'),
    brk_edit: H('Break edit: how the break is sliced.'),
    brk_var: H('Variation of the break slices between bars.'),
    break_rate: H('Playback rate of the break.'),
    break_pitch: H('Pitch of the break.'),
    muteMode: H('When mutes apply: 0 immediately, 1 from the next bar.'),
  },
  dub: {
    style: H('Dubstep style preset: the bass and groove vocabulary.'),
    gap: H('Space between bass notes.', 'More gap makes room for the drums.'),
    cplx: H('Complexity of the bass rhythm and its modulation.'),
    depth: H('Depth of the bass modulation.'),
    fm: H('FM amount inside the bass voice.'),
    vowel: H('Vowel / formant colour of the bass.'),
    dive: H('Pitch dive at the start of the bass notes.'),
    duck_on: H('Turns the sidechain ducking on.'),
    duck_rel: H('Release of the ducking.', 'Short is a punch, long is a breathing pump.'),
    duck_snare: H('Whether the snare also ducks the bass.'),
    bass: H('Main bass voice.'),
    bass_b: H('Second bass voice.'),
    alt: H('How often the two bass voices alternate.'),
    mix_b: H('How much of the second bass voice is mixed in.'),
    drum_drive: H('Drive on the drum bus.', 'Compensate the level after adding drive.'),
    kick_kit: H('Kick kit used by the machine.'),
    snare_kit: H('Snare kit used by the machine.'),
    muteMode: H('How mutes apply.', 'Now cuts instantly; Next bar waits for the bar line.'),
  },
  morph: {
    tilt: H('Spectral tilt of the table.', 'Dark to bright without moving x/y.'),
  },
  riff: {
    mode: H('Scale used for the notes.', 'Each index is a different scale from the module table.'),
    euclid: H('Euclidean pull of the gate mask.', 'Low clusters, high spreads the hits evenly.'),
    len: H('Length of the riff loop.', 'Short repeats, long evolves.'),
    turn: H('Turing-machine drift: loop slots re-rolled per phrase.', '0 freezes the riff, 1 mutates it fast.'),
    acc: H('Accent amount on the strong beats.'),
    span: H('Range of the scale walk in degrees.'),
    leap: H('Chance of jumping instead of stepping.'),
    anchor: H('Pull back to chord tones on the beats.'),
    follow: H('Whether the riff follows the Harmony Bus.'),
  },
  grids: {
    x: H('Map X position (0-255) in the Grids drum map.', 'The hardware sweeps it; small moves change the pattern.'),
    y: H('Map Y position (0-255) in the Grids drum map.', 'Higher values are busier in most maps.'),
    bd: H('Kick level from the drum map.'),
    sd: H('Snare level from the drum map.'),
    hh: H('Hat level from the drum map.'),
  },
  benjolin: {
    mode: H('Scale used for the notes.', 'Each index is a different scale from the module table.'),
    rateA: H('Oscillator A rate.', 'The two oscillators modulate each other.'),
    rateB: H('Oscillator B rate.'),
    feedback: H('Feedback in the rungler.'),
    dec: H('Decay of the voice.'),
  },
  rings: {
    mode: H('Scale used for the notes.', 'Each index is a different scale from the module table.'),
    model: H('Resonator model: the physical character of the pluck.'),
    struct: H('Structure: harmonic / inharmonic balance of the resonator.'),
    damp: H('Damping: how fast the ring decays.', 'More damping is shorter and darker.'),
    pos: H('Excitation position along the string.', 'Where you "pluck" changes the harmonics.'),
    span: H('Scale span of the note walk.'),
    seq: H('Whether the sequencer advances note by note.'),
    cvIn: H('Turns the CV input on.'),
    cvPitch: H('CV amount sent to pitch.'),
    cvMod: H('CV amount sent to the resonator modulation.'),
    cvGate: H('CV amount sent to the gate.'),
    cvMode: H('CV mapping mode.'),
  },
  marbles: {
    mode: H('Scale used for the notes.', 'Each index is a different scale from the module table.'),
    rate: H('Clock rate of the random streams.'),
    bias: H('Bias of the random gates.', 'Low is sparse, high is dense.'),
    gateLen: H('Gate length of the random triggers.'),
    xSpread: H('Spread of the X stream.'),
    xBias: H('Bias of the X stream.'),
    xSteps: H('How stepped (quantized) the X stream is.', 'Low is smooth, high is staircase.'),
    yRel: H('How much the Y stream follows X.'),
    dejaVu: H('Deja vu: how much the stream repeats from the buffer.', 'High loops the last bars again.'),
  },
  aether: {
    voices: H('Voices stacked in the pad.', 'More voices is wider and louder.'),
    tens: H('Tension of the pad harmony.'),
    color: H('Colour of the pad tone.'),
    spread: H('Stereo spread of the voices.'),
    stagger: H('How much the voices enter one after another.'),
    motion: H('Movement inside the pad.'),
    hp: H('High-pass cutoff.', 'Raise it to clear the low end under a bass.'),
    dyn: H('Dynamics of the pad.'),
    size: H('Reverb size.'),
  },
  jazzcore: {
    mood: H('Mood / tension of the harmony.', 'Ride it slowly; it changes the whole colour.'),
  },
  jazzpad: {
    mood: H('Mood / tension of the harmony.'),
  },
  jazzsolo: {
    mood: H('Mood / tension of the solo harmony.'),
  },
  breaks: {
    mode: H('Break mode: the slice map (0 straight ... 8 push).', 'Different maps read the same break in a different order.'),
    brk: H('Break sample used by the drummer.', 'A different break changes the whole character.'),
    var: H('Variation of the slices between bars.'),
    rate: H('Playback rate of the break.'),
    lpf: H('Low-pass cutoff on the break.'),
    hpf: H('High-pass cutoff on the break.'),
    drive: H('Drive on the break.', 'Compensate the level after adding drive.'),
    crush: H('Bit-crush on the break.'),
    gate: H('Gate length of each slice.'),
  },
};

// ── 4. suffix families ─────────────────────────────────────────────────────
const SUFFIX_HINTS = [
  [/^mute_/, () => H('Mutes this layer (1 = silent).', 'Handy for drops without rewriting the pattern.')],
  [/_vol$/, () => H('Level of this voice.', 'Balance it inside the kit before touching vol.')],
  [/_tune$/, () => H('Tuning of this voice.', 'Small moves fix clashes; big ones change the character.')],
  [/_dec$/, () => H('Decay of this voice.', 'Shorter tightens the kit, longer lets it ring.')],
  [/_dens$/, () => H('Density for this layer.', 'Raise it for activity, then rebalance the level.')],
  [/_rate$/, () => H('Rate for this layer.', 'Higher is faster; sync depends on the instrument.')],
  [/_pat$/, () => H('Pattern choice for this layer.', 'Each value is a different rhythm from the library.')],
  [/_cut$/, () => H('Filter cutoff for this layer.', 'Lower it to tame the layer instead of lowering its volume.')],
  [/_lpf$/, () => H('Low-pass cutoff for this layer.', 'Lower it for a rounder, darker sound.')],
  [/(_hpf|_hp)$/, () => H('High-pass cutoff for this layer.', 'Raise it to clear mud from the low end.')],
  [/_drive$/, () => H('Drive / saturation for this layer.', 'Compensate the level - drive adds loudness as well as grit.')],
  [/_room$/, () => H('Reverb send for this layer.', 'A little glues it; too much smears the hit.')],
  [/_rev$/, () => H('Reverb send for this layer.', 'Shorten it when the part gets busy.')],
  [/_width$/, () => H('Stereo width for this layer.', '0 is mono, 1 is wide.')],
  [/_len$/, () => H('Length of this voice.', 'Longer overlaps the next hit; shorter is tighter.')],
  [/_body$/, () => H('Body / tone of this voice.', 'More body is fuller, less is thinner.')],
  [/_layer$/, () => H('Extra layer level / amount.', 'Blend it under the main voice.')],
  [/_click$/, () => H('Click / transient amount.', 'More click cuts through; less is rounder.')],
  [/_pitch$/, () => H('Pitch offset for this layer.', 'Use it to fit the part to the key.')],
  [/_d$/, () => H('Level of this layer.', 'Balance it against the other layers first.')],
  [/_var$/, () => H('Variation of this voice between repeats.', '0 repeats exactly, higher keeps changing.')],
];

// ── 6. last resort: what the semantic kind means ───────────────────────────
const KIND_HINTS = {
  level: H('Level control.', 'Balance it against the other voices before touching the master.'),
  pattern: H('Pattern or amount control.', 'Small moves usually change the feel more than the level.'),
  motion: H('Rate / motion control.', 'Higher is faster unless the instrument says otherwise.'),
  pitch: H('Pitch control.', 'Use it to fit the part to the key.'),
  envelope: H('Envelope shape.', 'Short is tight, long lets the hit ring.'),
  timbre: H('Tone / filter control.', 'Lower it to tame the layer instead of lowering its volume.'),
  space: H('Space / reverb control.', 'Shorten it when the part is dense.'),
  switch: H('On/off switch.', 'The readout shows the current state.'),
  route: H('Routing control.', 'It decides where the signal or CV goes.'),
  source: H('Sound source choice.', 'Each option is a different voice or kit.'),
};

// ── resolver ───────────────────────────────────────────────────────────────
export function paramHint(def = {}, group = '', key = '') {
  const own = { desc: trim(def?.desc), tip: trim(def?.tip) };
  if (own.desc || own.tip) return own;
  const k = String(key || '');
  const g = String(group || '');
  const exact = GROUP_HINTS[g]?.[k] || COMMON_HINTS[k];
  if (exact) return exact;
  for (const [re, make] of SUFFIX_HINTS) if (re.test(k)) return make(k);
  if (Array.isArray(def?.options) && def.options.length) {
    return H(`Choose one: ${def.options.join(' · ')}.`);
  }
  return KIND_HINTS[paramKind(g, k, def)] || H('Control for this instrument.');
}
