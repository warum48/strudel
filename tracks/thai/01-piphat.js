// ══════════════════════════════════════════════════════════════════
//  THAI 01 · PIPHAT · Strudel · 100 BPM
//
//  Thai Drummer: one cycle is one compressed nathap. The taphon plays
//  a nathap prop kai pattern (sam chan / song chan / chan diao),
//  ching and chap keep the beat, klong thad marks the big points,
//  khong wong yai carries the basic melody, khong wong lek doubles
//  it, and ranat ek / thum elaborate it heterophonically in the Thai
//  seven-tone near-equal scale. All voices synthesized.
//
//  Tempo: 100 BPM fits piphat. Try 80-90 for a slow ceremonial piece,
//  120-140 for the fast nathap. Sam chan is the slowest level, chan
//  diao the fastest.
//
//  Insert the same lane from ADD COMPLEX INSTRUMENT → Thai Drummer.
// ══════════════════════════════════════════════════════════════════

const BPM = 100
// One cycle = one compressed nathap over eight beats.
setcpm(BPM / 8)

$: thaiDrummer({
  label: 'thai.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  dens: slider(0.6, 0, 1, 0.005),
  energy: slider(0.55, 0, 1, 0.005),
  chan: slider(1, 0, 2, 1),
  cadence: slider(0.45, 0, 1, 0.005),
  chaos: slider(0.2, 0, 1, 0.005),
  human: slider(0.5, 0, 2, 0.005),
  drift: slider(0.5, 0, 2, 0.005),
  lilt: slider(0.3, 0, 1, 0.005),
  width: slider(0.5, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
  rev_size: slider(2.5, 0.1, 8, 0.1),
  drums: slider(1, 0, 1.5, 0.01),
  cymbals: slider(0.9, 0, 1.5, 0.01),
  gongs: slider(1, 0, 1.5, 0.01),
  ranat: slider(1, 0, 1.5, 0.01),
  taphon_vol: slider(1, 0, 1.6, 0.01),
  taphon_tune: slider(0, -12, 12, 0.1),
  taphon_dec: slider(1, 0.3, 3, 0.01),
  klong_vol: slider(1, 0, 1.6, 0.01),
  klong_tune: slider(0, -12, 12, 0.1),
  klong_dec: slider(1, 0.3, 3, 0.01),
  ching_vol: slider(1, 0, 1.6, 0.01),
  ching_tune: slider(0, -12, 12, 0.1),
  ching_dec: slider(1, 0.3, 3, 0.01),
  chap_vol: slider(1, 0, 1.6, 0.01),
  chap_tune: slider(0, -12, 12, 0.1),
  chap_dec: slider(1, 0.3, 3, 0.01),
  khong_yai_vol: slider(1, 0, 1.6, 0.01),
  khong_yai_tune: slider(0, -12, 12, 0.1),
  khong_yai_dec: slider(1, 0.3, 3, 0.01),
  khong_lek_vol: slider(1, 0, 1.6, 0.01),
  khong_lek_tune: slider(0, -12, 12, 0.1),
  khong_lek_dec: slider(1, 0.3, 3, 0.01),
  ranat_ek_vol: slider(1, 0, 1.6, 0.01),
  ranat_ek_tune: slider(0, -12, 12, 0.1),
  ranat_ek_dec: slider(1, 0.3, 3, 0.01),
  ranat_thum_vol: slider(1, 0, 1.6, 0.01),
  ranat_thum_tune: slider(0, -12, 12, 0.1),
  ranat_thum_dec: slider(1, 0.3, 3, 0.01),
})
