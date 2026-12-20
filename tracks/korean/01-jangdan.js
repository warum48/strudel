// ══════════════════════════════════════════════════════════════════
//  KOREAN 01 · JANGDAN · Strudel · 150 BPM
//
//  Korean Drummer (samulnori / pungmul): one cycle is one jangdan.
//  Twelve sub-beats (four beats of three, 12/8) are placed exactly on
//  the 32-step grid, so the sway stays. Kkwaenggwari leads, janggu
//  carries the pattern, buk grounds the big beats, jing marks the
//  cycle; a second janggu adds seoljanggu fills and the sogo brings
//  the pungmul colour. All voices synthesized.
//
//  Tempo: Jajinmori 120-160 BPM. Try Samchae 90-120, Gutgeori 90-130,
//  Hwimori 160-200 (hwimori is 4/4: use setcpm(BPM / 4) for it).
//
//  Insert the same lane from ADD COMPLEX INSTRUMENT → Korean Drummer.
// ══════════════════════════════════════════════════════════════════

const BPM = 150
// One cycle = one 12-sub-beat jangdan = six quarter notes.
setcpm(BPM / 6)

$: koreanDrummer({
  label: 'korean.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  dens: slider(0.6, 0, 1, 0.005),
  energy: slider(0.55, 0, 1, 0.005),
  jangdan: slider(1, 0, 3, 1),
  cadence: slider(0.45, 0, 1, 0.005),
  chaos: slider(0.2, 0, 1, 0.005),
  human: slider(0.5, 0, 2, 0.005),
  drift: slider(0.5, 0, 2, 0.005),
  lilt: slider(0.3, 0, 1, 0.005),
  width: slider(0.5, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
  rev_size: slider(2.5, 0.1, 8, 0.1),
  gong: slider(1, 0, 1.5, 0.01),
  janggu: slider(1, 0, 1.5, 0.01),
  buk: slider(1, 0, 1.5, 0.01),
  sogo: slider(0.8, 0, 1.5, 0.01),
  kkw_vol: slider(1, 0, 1.6, 0.01),
  kkw_tune: slider(0, -12, 12, 0.1),
  kkw_dec: slider(1, 0.3, 3, 0.01),
  jing_vol: slider(1, 0, 1.6, 0.01),
  jing_tune: slider(0, -12, 12, 0.1),
  jing_dec: slider(1, 0.3, 3, 0.01),
  janggu_vol: slider(1, 0, 1.6, 0.01),
  janggu_tune: slider(0, -12, 12, 0.1),
  janggu_dec: slider(1, 0.3, 3, 0.01),
  janggu2_vol: slider(1, 0, 1.6, 0.01),
  janggu2_tune: slider(0, -12, 12, 0.1),
  janggu2_dec: slider(1, 0.3, 3, 0.01),
  buk_vol: slider(1, 0, 1.6, 0.01),
  buk_tune: slider(0, -12, 12, 0.1),
  buk_dec: slider(1, 0.3, 3, 0.01),
  sogo_vol: slider(1, 0, 1.6, 0.01),
  sogo_tune: slider(0, -12, 12, 0.1),
  sogo_dec: slider(1, 0.3, 3, 0.01),
})
