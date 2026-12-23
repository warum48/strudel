// ══════════════════════════════════════════════════════════════════
//  GRANULAR TRIO · three live grain clouds · Strudel · 120 BPM
//
//  The reusable complex instrument `granular(...)` from web/granular.js:
//  three independent grain clouds, each cut from one sample bank.
//  Every voice has the same controls:
//    src   sample bank (select)      rev   fwd / rev / alt (select)
//    gate  rhythmic mask (select)     vol   voice level
//    n     sample number in the bank  pos   window position
//    win   window size (squared)     dens  grains per cycle (2^dens)
//    ovl   grain length vs slot      pitch playback semitones
//    scan  slow drift of the window  jit   random scatter per grain
//    soft  grain fades              spread random stereo per grain
//    cut / hp / room / dly           filter, reverb, delay
//  The Trio card has the master vol, delay time/feedback, reverb size
//  and the preset select (cloud, microloop, buzz, reverse wash, scatter).
//
//  Micro-loop recipe: scan 0, jit 0, ovl 1, small win, dens 2..5, soft low.
//  Cloud recipe: dens 5..7, ovl 3..6, jit 0.2..0.6, soft 0.5+.
//
//  Insert the same lane from ADD COMPLEX INSTRUMENT → Granular Trio.
// ══════════════════════════════════════════════════════════════════

setcpm(120 / 4)

$: granular({
  label: 'grain.trio',
  vol: slider(0.8, 0, 1.5, 0.01),
  dlytime: slider(0.375, 0.05, 1, 0.005),
  dlyfb: slider(0.45, 0, 0.9, 0.01),
  rsize: slider(4, 0.5, 10, 0.1),
  // g1 - pad
  g1_src: slider(0, 0, 7, 1),
  g1_rev: slider(0, 0, 2, 1),
  g1_gate: slider(0, 0, 6, 1),
  g1_vol: slider(0.5, 0, 1.2, 0.01),
  g1_n: slider(0, 0, 15, 1),
  g1_pos: slider(0.35, 0, 1, 0.001),
  g1_win: slider(0.55, 0.02, 1, 0.005),
  g1_dens: slider(3, 0, 8, 0.25),
  g1_ovl: slider(3, 0.2, 8, 0.1),
  g1_pitch: slider(0, -24, 24, 0.25),
  g1_scan: slider(0.1, -1, 1, 0.005),
  g1_jit: slider(0.15, 0, 1, 0.005),
  g1_soft: slider(0.5, 0, 1, 0.01),
  g1_spread: slider(0.8, 0, 1, 0.01),
  g1_cut: slider(9000, 50, 18000, 50),
  g1_hp: slider(80, 20, 4000, 10),
  g1_room: slider(0.5, 0, 1, 0.01),
  g1_dly: slider(0.15, 0, 1, 0.01),

  // g2 - rhythm
  g2_src: slider(1, 0, 7, 1),
  g2_rev: slider(0, 0, 2, 1),
  g2_gate: slider(2, 0, 6, 1),
  g2_vol: slider(0.5, 0, 1.2, 0.01),
  g2_n: slider(0, 0, 15, 1),
  g2_pos: slider(0.2, 0, 1, 0.001),
  g2_win: slider(0.25, 0.02, 1, 0.005),
  g2_dens: slider(4, 0, 8, 0.25),
  g2_ovl: slider(1, 0.2, 8, 0.1),
  g2_pitch: slider(0, -24, 24, 0.25),
  g2_scan: slider(0, -1, 1, 0.005),
  g2_jit: slider(0, 0, 1, 0.005),
  g2_soft: slider(0.1, 0, 1, 0.01),
  g2_spread: slider(0.2, 0, 1, 0.01),
  g2_cut: slider(14000, 50, 18000, 50),
  g2_hp: slider(60, 20, 4000, 10),
  g2_room: slider(0.2, 0, 1, 0.01),
  g2_dly: slider(0.2, 0, 1, 0.01),

  // g3 - texture
  g3_src: slider(0, 0, 7, 1),
  g3_rev: slider(0, 0, 2, 1),
  g3_gate: slider(6, 0, 6, 1),
  g3_vol: slider(0.4, 0, 1.2, 0.01),
  g3_n: slider(2, 0, 15, 1),
  g3_pos: slider(0.5, 0, 1, 0.001),
  g3_win: slider(0.35, 0.02, 1, 0.005),
  g3_dens: slider(5, 0, 8, 0.25),
  g3_ovl: slider(0.8, 0.2, 8, 0.1),
  g3_pitch: slider(12, -24, 24, 0.25),
  g3_scan: slider(0.2, -1, 1, 0.005),
  g3_jit: slider(0.5, 0, 1, 0.005),
  g3_soft: slider(0.3, 0, 1, 0.01),
  g3_spread: slider(1, 0, 1, 0.01),
  g3_cut: slider(10000, 50, 18000, 50),
  g3_hp: slider(200, 20, 4000, 10),
  g3_room: slider(0.6, 0, 1, 0.01),
  g3_dly: slider(0.3, 0, 1, 0.01),
})
