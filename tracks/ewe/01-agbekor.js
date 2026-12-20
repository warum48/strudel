// ══════════════════════════════════════════════════════════════════
//  EWE 01 · AGBEKOR · Strudel · 108 BPM
//
//  Ewe Drummer: one cycle is one bell phrase. The gankogui plays the
//  standard Ewe timeline (2+2+1+2+2+2+1), axatse reinforces it,
//  kagan marks the off-beats, kidi holds the backbeat, sogo answers
//  and the atsimevu calls. Twelve pulses are placed exactly on the
//  32-step grid. All voices synthesized.
//
//  Tempo: Agbekor 90-120 BPM. Try Agbadza 120-140, Gahu 110-130,
//  Kpanlogo 100-130 (Kpanlogo is 16-pulse: use setcpm(BPM / 4)).
//
//  Insert the same lane from ADD COMPLEX INSTRUMENT → Ewe Drummer.
// ══════════════════════════════════════════════════════════════════

const BPM = 108
// One cycle = one 12-pulse bell phrase = six quarter notes.
setcpm(BPM / 6)

$: eweDrummer({
  label: 'ewe.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  dens: slider(0.6, 0, 1, 0.005),
  energy: slider(0.55, 0, 1, 0.005),
  style: slider(0, 0, 3, 1),
  cadence: slider(0.45, 0, 1, 0.005),
  chaos: slider(0.2, 0, 1, 0.005),
  human: slider(0.5, 0, 2, 0.005),
  drift: slider(0.5, 0, 2, 0.005),
  lilt: slider(0.3, 0, 1, 0.005),
  width: slider(0.5, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
  rev_size: slider(2.5, 0.1, 8, 0.1),
  bell: slider(1, 0, 1.5, 0.01),
  rattle: slider(0.9, 0, 1.5, 0.01),
  drum: slider(1, 0, 1.5, 0.01),
  gankogui_vol: slider(1, 0, 1.6, 0.01),
  gankogui_tune: slider(0, -12, 12, 0.1),
  gankogui_dec: slider(1, 0.3, 3, 0.01),
  axatse_vol: slider(1, 0, 1.6, 0.01),
  axatse_tune: slider(0, -12, 12, 0.1),
  axatse_dec: slider(1, 0.3, 3, 0.01),
  kagan_vol: slider(1, 0, 1.6, 0.01),
  kagan_tune: slider(0, -12, 12, 0.1),
  kagan_dec: slider(1, 0.3, 3, 0.01),
  kidi_vol: slider(1, 0, 1.6, 0.01),
  kidi_tune: slider(0, -12, 12, 0.1),
  kidi_dec: slider(1, 0.3, 3, 0.01),
  sogo_vol: slider(1, 0, 1.6, 0.01),
  sogo_tune: slider(0, -12, 12, 0.1),
  sogo_dec: slider(1, 0.3, 3, 0.01),
  atsimevu_vol: slider(1, 0, 1.6, 0.01),
  atsimevu_tune: slider(0, -12, 12, 0.1),
  atsimevu_dec: slider(1, 0.3, 3, 0.01),
})
