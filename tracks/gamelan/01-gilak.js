// ══════════════════════════════════════════════════════════════════
//  GAMELAN 01 · GILAK · Strudel · 120 BPM
//
//  Bali Drummer: one cycle is one gongan (8 beats, 32 sixteenths) in
//  pelog selisir. Colotomic gong cycle, paired kendang, interlocking
//  gangsa kotekan, reyong, jegogan and ceng-ceng, tuned in pairs (ombak).
//  Every voice is synthesized, no samples.
//
//  Tempo: 120 BPM suits Gilak. Try 60 for Pengawak, 90 for Bapang,
//  130 for Kebyar; `pace` gives half/double-time without changing BPM.
//
//  Insert the same lane from ADD COMPLEX INSTRUMENT → Bali Drummer.
// ══════════════════════════════════════════════════════════════════

const BPM = 120
// One cycle = one 8-beat gongan, so a quarter note is BPM/8 cycles.
setcpm(BPM / 8)

$: baliDrummer({
  label: 'bali.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  dens: slider(0.6, 0, 1, 0.005),
  energy: slider(0.55, 0, 1, 0.005),
  style: slider(0, 0, 3, 1),
  kotekan: slider(0, 0, 2, 1),
  pace: slider(1, 0, 2, 1),
  angsel: slider(0.45, 0, 1, 0.005),
  chaos: slider(0.2, 0, 1, 0.005),
  ombak: slider(0.55, 0, 1, 0.005),
  lilt: slider(0.3, 0, 1, 0.005),
  human: slider(0.5, 0, 2, 0.005),
  drift: slider(0.5, 0, 2, 0.005),
  width: slider(0.5, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
  rev_size: slider(2.5, 0.1, 8, 0.1),
  kendang: slider(1, 0, 1.5, 0.01),
  gangsa: slider(1, 0, 1.5, 0.01),
  reyong: slider(0.8, 0, 1.5, 0.01),
  gongs: slider(1, 0, 1.5, 0.01),
  ceng: slider(0.8, 0, 1.5, 0.01),
  gong_vol: slider(1, 0, 1.6, 0.01),
  gong_tune: slider(0, -12, 12, 0.1),
  gong_dec: slider(1, 0.3, 3, 0.01),
  kempur_vol: slider(1, 0, 1.6, 0.01),
  kempur_tune: slider(0, -12, 12, 0.1),
  kempur_dec: slider(1, 0.3, 3, 0.01),
  kemong_vol: slider(1, 0, 1.6, 0.01),
  kemong_tune: slider(0, -12, 12, 0.1),
  kemong_dec: slider(1, 0.3, 3, 0.01),
  kempli_vol: slider(1, 0, 1.6, 0.01),
  kempli_tune: slider(0, -12, 12, 0.1),
  kempli_dec: slider(1, 0.3, 3, 0.01),
  kajar_vol: slider(1, 0, 1.6, 0.01),
  kajar_tune: slider(0, -12, 12, 0.1),
  kajar_dec: slider(1, 0.3, 3, 0.01),
  ceng_vol: slider(1, 0, 1.6, 0.01),
  ceng_tune: slider(0, -12, 12, 0.1),
  ceng_dec: slider(1, 0.3, 3, 0.01),
  klanang_vol: slider(1, 0, 1.6, 0.01),
  klanang_tune: slider(0, -12, 12, 0.1),
  klanang_dec: slider(1, 0.3, 3, 0.01),
  kwadon_vol: slider(1, 0, 1.6, 0.01),
  kwadon_tune: slider(0, -12, 12, 0.1),
  kwadon_dec: slider(1, 0.3, 3, 0.01),
  gangsa_vol: slider(1, 0, 1.6, 0.01),
  gangsa_tune: slider(0, -12, 12, 0.1),
  gangsa_dec: slider(1, 0.3, 3, 0.01),
  reyong_vol: slider(1, 0, 1.6, 0.01),
  reyong_tune: slider(0, -12, 12, 0.1),
  reyong_dec: slider(1, 0.3, 3, 0.01),
  jegogan_vol: slider(1, 0, 1.6, 0.01),
  jegogan_tune: slider(0, -12, 12, 0.1),
  jegogan_dec: slider(1, 0.3, 3, 0.01),
})
