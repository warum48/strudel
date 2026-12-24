// VOWEL formant selector for the STRUDEX panel.
//
// superdough's `.vowel()` takes a STRING key into `vowelFormant` (from
// superdough/vowel.mjs): a e i o u / ae aa oe ue y / uh un en an on.
// Passing a number throws "vowel: unknown vowel <n>", so a numeric slider
// cannot drive it directly. `vowelOf` maps a numeric pattern (0..14, step 1)
// to a pattern of vowel-name strings:
//
//   const instruments = { rig: { osc1: { formant: slider(0, 0, 14, 1) } } }
//   $: note('c3').s('sawtooth').vowel(vowelOf(rig.osc1.formant))
//
// Because the input is a normal `slider(...)`, the formant knob gets the
// panel's full slider machinery for free: TONE knob, AUTOMATION (use `step`
// mode for discrete formant switching), mod/bake, and LIVE overrides.
// Stepwise AUTOMATION switches formants; smooth morphing is not possible
// because superdough only has fixed formant presets (no interpolation).
//
// Note: superdough's VowelNode applies makeupGain = 8, so compensate the
// lane's gain when enabling the vowel filter.

export const VOWEL_NAMES = [
  'a', 'e', 'i', 'o', 'u',
  'ae', 'aa', 'oe', 'ue', 'y',
  'uh', 'un', 'en', 'an', 'on',
];

export function makeVowelOf({ core }) {
  return (idx) => {
    const p = typeof idx === 'number' ? core.pure(idx) : idx;
    return p.fmap((v) => {
      const n = Math.round(Number(v));
      const i = Number.isFinite(n)
        ? Math.max(0, Math.min(VOWEL_NAMES.length - 1, n))
        : 0;
      return VOWEL_NAMES[i];
    });
  };
}
