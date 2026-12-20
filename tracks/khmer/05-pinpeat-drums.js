// ══════════════════════════════════════════════════════════════════
//  KHMER 05 · PINPEAT DRUMS · Strudel · 96 BPM
//
//  Khmer Drummer: one cycle is one eight-beat pinpeat gongan on a
//  32-step sixteenth grid. Sampho leads with the choan patterns, the
//  skor thom pair answers (hao / chhlary), chhing keeps the cycle, the
//  kong vong circles carry the melodic skeleton and the roneat
//  xylophones elaborate it heterophonically in seven near-equal tones.
//  All voices are synthesized, no samples.
//
//  Tempo: 96 BPM suits Pinpeat. Try 64 for Sathukar, 132 for Boxing,
//  104 for Percussion; `pace` gives half/double-time without changing BPM.
//
//  Insert the same lane from ADD COMPLEX INSTRUMENT → Khmer Drummer.
// ══════════════════════════════════════════════════════════════════

const BPM = 96
// One cycle = one 8-beat gongan, so a quarter note is BPM/8 cycles.
setcpm(BPM / 8)

$: khmerDrummer({
  label: 'pinpeat.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  dens: slider(0.6, 0, 1, 0.005),
  energy: slider(0.55, 0, 1, 0.005),
  mode: slider(1, 0, 3, 1),
  choan: slider(0, 0, 2, 1),
  pace: slider(1, 0, 2, 1),
  cadence: slider(0.45, 0, 1, 0.005),
  chaos: slider(0.2, 0, 1, 0.005),
  human: slider(0.5, 0, 2, 0.005),
  drift: slider(0.5, 0, 2, 0.005),
  lilt: slider(0.3, 0, 1, 0.005),
  width: slider(0.5, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
  rev_size: slider(2.5, 0.1, 8, 0.1),
  sampho: slider(1, 0, 1.5, 0.01),
  skor: slider(1, 0, 1.5, 0.01),
  chhing: slider(0.9, 0, 1.5, 0.01),
  kong: slider(1, 0, 1.5, 0.01),
  roneat: slider(1, 0, 1.5, 0.01),
  sampho_vol: slider(1, 0, 1.6, 0.01),
  sampho_tune: slider(0, -12, 12, 0.1),
  sampho_dec: slider(1, 0.3, 3, 0.01),
  skor_lo_vol: slider(1, 0, 1.6, 0.01),
  skor_lo_tune: slider(0, -12, 12, 0.1),
  skor_lo_dec: slider(1, 0.3, 3, 0.01),
  skor_hi_vol: slider(1, 0, 1.6, 0.01),
  skor_hi_tune: slider(0, -12, 12, 0.1),
  skor_hi_dec: slider(1, 0.3, 3, 0.01),
  chhing_vol: slider(1, 0, 1.6, 0.01),
  chhing_tune: slider(0, -12, 12, 0.1),
  chhing_dec: slider(1, 0.3, 3, 0.01),
  chap_vol: slider(1, 0, 1.6, 0.01),
  chap_tune: slider(0, -12, 12, 0.1),
  chap_dec: slider(1, 0.3, 3, 0.01),
  kong_thom_vol: slider(1, 0, 1.6, 0.01),
  kong_thom_tune: slider(0, -12, 12, 0.1),
  kong_thom_dec: slider(1, 0.3, 3, 0.01),
  kong_toch_vol: slider(1, 0, 1.6, 0.01),
  kong_toch_tune: slider(0, -12, 12, 0.1),
  kong_toch_dec: slider(1, 0.3, 3, 0.01),
  roneat_ek_vol: slider(1, 0, 1.6, 0.01),
  roneat_ek_tune: slider(0, -12, 12, 0.1),
  roneat_ek_dec: slider(1, 0.3, 3, 0.01),
  roneat_thung_vol: slider(1, 0, 1.6, 0.01),
  roneat_thung_tune: slider(0, -12, 12, 0.1),
  roneat_thung_dec: slider(1, 0.3, 3, 0.01),
  roneat_dek_vol: slider(1, 0, 1.6, 0.01),
  roneat_dek_tune: slider(0, -12, 12, 0.1),
  roneat_dek_dec: slider(1, 0.3, 3, 0.01),
  krap_vol: slider(1, 0, 1.6, 0.01),
  krap_tune: slider(0, -12, 12, 0.1),
  krap_dec: slider(1, 0.3, 3, 0.01),
})
