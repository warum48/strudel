// STRUDEX SUPERVERB - multi-model algorithmic reverb (stereo effect).
// Own implementation. Fifteen models on shared controls:
//   0 hall      FDN-8, medium lines, early reflections, gentle modulation
//   1 room      short dense FDN + strong early reflections
//   2 chamber   medium FDN, dense, tight early reflections
//   3 cathedral very long FDN, wide early reflections, dark
//   4 plate     Dattorro plate (modulated tank allpasses)
//   5 spring    two dispersive-allpass spring lines with feedback ("boing")
//   6 gated     dense short FDN, envelope gate (character = hold time)
//   7 swell     hall that fades in (character = attack time of the tank input)
//   8 reverse   tank tail played backwards in overlapping grains (character = grain length)
//   9 tremolo   hall with an amplitude LFO (mod depth = depth, mod rate = rate)
//  10 echo      hall into a cross-fed stereo echo (size = delay, character = feedback)
//  11 mod       heavily modulated tank (chorused, swirling tail)
//  12 poly      hall with two pitch-shifted voices (+12 / -12) blended in
//  13 dyna      hall with strong ducking under the dry signal
//  14 auto-inf  hall that freezes itself shortly after the input stops
// Shared: decay (T60), size, pre-delay, diffusion, damping, bass multiplier,
// modulation, early level, freeze, ducking, low/high cut, width, dry/wet.
#include "reverb_core.h"

enum {
  P_MODE, P_DECAY, P_SIZE, P_PRED, P_DIFF, P_DAMP, P_BASS, P_MODD, P_MODR, P_EARLY, P_CHAR,
  P_FREEZE, P_DUCK, P_LOWCUT, P_HIGHCUT, P_WIDTH, P_MIX, P_OUT, P_COUNT
};
static float prm[P_COUNT];

typedef struct { float len_scale, er_scale, er_gain, mod_mul, damp_add, trim; } Cfg;
// level calibration per model: wet gain = K * max(T60, 0.35)^-p (measured on white noise, see test_superverb.py)
static const float LEVEL_K[15] = {3.1f, 1.83f, 2.45f, 5.4f, 8.1f, 1.65f, 2.35f, 3.1f, 3.1f, 3.1f, 3.1f, 3.1f, 3.1f, 3.1f, 3.1f};
static const float LEVEL_P[15] = {0.39f, 0.31f, 0.34f, 0.43f, 0.22f, 0.12f, 0.34f, 0.39f, 0.39f, 0.39f, 0.39f, 0.39f, 0.39f, 0.39f, 0.39f};
//                      len    er     er_g   mod   damp+  trim
static const Cfg CFG[15] = {
  {1.00f, 2.0f, 0.6f, 1.0f, 0.00f, 1.0f}, // hall
  {0.30f, 1.0f, 1.0f, 0.3f, 0.00f, 1.0f}, // room
  {0.60f, 1.4f, 0.8f, 0.6f, 0.00f, 1.0f}, // chamber
  {2.40f, 3.5f, 0.5f, 1.3f, 0.12f, 1.0f}, // cathedral
  {1.00f, 1.0f, 0.0f, 1.0f, 0.00f, 1.0f}, // plate (own tank)
  {1.00f, 1.0f, 0.0f, 1.0f, 0.00f, 1.0f}, // spring (own tank)
  {0.50f, 0.7f, 0.5f, 0.2f, 0.00f, 1.0f}, // gated
  {1.40f, 2.5f, 0.4f, 1.2f, 0.05f, 1.0f}, // swell
  {1.20f, 1.5f, 0.3f, 1.0f, 0.05f, 1.0f}, // reverse
  {0.90f, 1.2f, 0.3f, 0.25f, 0.00f, 1.0f}, // tremolo
  {0.80f, 1.0f, 0.4f, 0.5f, 0.00f, 1.0f}, // echo
  {1.00f, 1.0f, 0.2f, 2.6f, 0.00f, 1.0f}, // mod
  {1.10f, 0.8f, 0.1f, 1.0f, 0.00f, 1.0f}, // poly
  {0.65f, 1.0f, 0.6f, 0.4f, 0.00f, 1.0f}, // dyna
  {1.60f, 2.0f, 0.4f, 1.2f, 0.05f, 1.0f}, // auto-inf
};

// ---------------------------------------------------------------- plate (Dattorro)
#define PL_N (1 << 15)
#define PL_MASK (PL_N - 1)
typedef struct { float b[PL_N]; int w; float len; } PLD;
static PLD pl_ap1a, pl_ap2a, pl_ap1b, pl_ap2b, pl_d1a, pl_d2a, pl_d1b, pl_d2b;
static float pl_lpa, pl_lpb, pl_tail_a, pl_tail_b, pl_lfo = 0.f;
static float pl_scale_ref = 0.f;
static void pld_init(PLD* d, float base29761) {
  for (int i = 0; i < PL_N; i++) d->b[i] = 0.f;
  d->w = 0; d->len = base29761;
}
static inline float pld_read(PLD* d, float delay) { return rd_lin(d->b, PL_MASK, d->w, delay); }
static inline void pld_push(PLD* d, float x) { d->b[d->w] = flush(x); d->w = (d->w + 1) & PL_MASK; }
static inline float pld_ap(PLD* d, float x, float g, float len, float extra) {
  float z = pld_read(d, len + extra);
  float v = x - g * z;
  pld_push(d, v);
  return z + g * v;
}
static float pl_size_applied = 1.f;
static void plate_init(void) {
  pld_init(&pl_ap1a, 672.f); pld_init(&pl_ap2a, 1800.f); pld_init(&pl_ap1b, 908.f); pld_init(&pl_ap2b, 2656.f);
  pld_init(&pl_d1a, 4453.f); pld_init(&pl_d2a, 3720.f); pld_init(&pl_d1b, 4217.f); pld_init(&pl_d2b, 3163.f);
  pl_lpa = pl_lpb = pl_tail_a = pl_tail_b = 0.f;
}
static inline float plt(float base, float sz) { float v = base * (g_sr / 29761.f) * sz; return v < 2.f ? 2.f : (v > (float)(PL_N - 64) ? (float)(PL_N - 64) : v); }
static inline void plate_tick(float inL, float inR, float decay, float damp_a, float sz, float mod_s, float* oL, float* oR) {
  float x = (inL + inR) * 0.5f * 0.25f;
  pl_lfo += 0.7f * g_isr; if (pl_lfo >= 1.f) pl_lfo -= 1.f;
  float m1 = sinf(TWO_PI_F * pl_lfo) * mod_s, m2 = cosf(TWO_PI_F * pl_lfo * 0.83f) * mod_s;
  float a = x + pl_tail_b * decay;
  a = pld_ap(&pl_ap1a, a, -0.7f, plt(672.f, sz), m1);
  float d1a = pld_read(&pl_d1a, plt(4453.f, sz)); pld_push(&pl_d1a, a);
  pl_lpa += damp_a * (d1a - pl_lpa); pl_lpa = flush(pl_lpa);
  float a2 = pld_ap(&pl_ap2a, pl_lpa * decay, 0.5f, plt(1800.f, sz), 0.f);
  float d2a = pld_read(&pl_d2a, plt(3720.f, sz)); pld_push(&pl_d2a, a2);
  float b = x + pl_tail_a * decay;
  b = pld_ap(&pl_ap1b, b, -0.7f, plt(908.f, sz), m2);
  float d1b = pld_read(&pl_d1b, plt(4217.f, sz)); pld_push(&pl_d1b, b);
  pl_lpb += damp_a * (d1b - pl_lpb); pl_lpb = flush(pl_lpb);
  float b2 = pld_ap(&pl_ap2b, pl_lpb * decay, 0.5f, plt(2656.f, sz), 0.f);
  float d2b = pld_read(&pl_d2b, plt(3163.f, sz)); pld_push(&pl_d2b, b2);
  pl_tail_a = flush(d2a); pl_tail_b = flush(d2b);
  float l = pld_read(&pl_d1b, plt(266.f, sz)) + pld_read(&pl_d1b, plt(2974.f, sz)) - pld_read(&pl_ap2b, plt(1913.f, sz))
          + pld_read(&pl_d2b, plt(1996.f, sz)) - pld_read(&pl_d1a, plt(1990.f, sz)) - pld_read(&pl_ap2a, plt(187.f, sz))
          - pld_read(&pl_d2a, plt(1066.f, sz));
  float r = pld_read(&pl_d1a, plt(353.f, sz)) + pld_read(&pl_d1a, plt(3627.f, sz)) - pld_read(&pl_ap2a, plt(1228.f, sz))
          + pld_read(&pl_d2a, plt(2673.f, sz)) - pld_read(&pl_d1b, plt(2111.f, sz)) - pld_read(&pl_ap2b, plt(335.f, sz))
          - pld_read(&pl_d2b, plt(121.f, sz));
  *oL = l * 0.5f; *oR = r * 0.5f;
}

// ---------------------------------------------------------------- spring
#define SP_STAGES 40
#define SP_N (1 << 14)
typedef struct { float z[SP_STAGES]; float b[SP_N]; int w; float lp, hp, y; float lfo; } Spring;
static Spring spr[2];
static void spring_init(void) {
  for (int s = 0; s < 2; s++) {
    for (int i = 0; i < SP_STAGES; i++) spr[s].z[i] = 0.f;
    for (int i = 0; i < SP_N; i++) spr[s].b[i] = 0.f;
    spr[s].w = 0; spr[s].lp = spr[s].hp = spr[s].y = 0.f; spr[s].lfo = (float)s * 0.37f;
  }
}
static inline float spring_tick1(Spring* sp, float in, float a, float drive, float D, float g, float lp_a, float mod_s) {
  float x = in + sp->y * g;
  x = softclip(x * drive) / drive;
  for (int i = 0; i < SP_STAGES; i++) {
    float y = a * x + sp->z[i];
    sp->z[i] = flush(x - a * y);
    x = y;
  }
  sp->lfo += 0.9f * g_isr; if (sp->lfo >= 1.f) sp->lfo -= 1.f;
  sp->b[sp->w] = flush(x);
  float v = rd_lin(sp->b, SP_N - 1, sp->w, D + sinf(TWO_PI_F * sp->lfo) * mod_s + 2.f);
  sp->w = (sp->w + 1) & (SP_N - 1);
  sp->lp += lp_a * (v - sp->lp); sp->lp = flush(sp->lp);
  sp->hp += 0.012f * (sp->lp - sp->hp); sp->hp = flush(sp->hp);
  sp->y = sp->lp - sp->hp;
  return sp->y;
}

// ---------------------------------------------------------------- reverse grains
// Two overlapping Hann grains read the tank tail backwards; character sets the
// grain length. The window sum is 1, so the level stays steady.
#define RV_N (1 << 16)
#define RV_MASK (RV_N - 1)
static float rv_buf[2][RV_N];
static int rv_w = 0;
static float rv_ph = 0.f, rv_len = 1.f;
static void reverse_init(void) {
  for (int c = 0; c < 2; c++) for (int i = 0; i < RV_N; i++) rv_buf[c][i] = 0.f;
  rv_w = 0; rv_ph = 0.f; rv_len = 1.f;
}
static inline float rv_hann(float p) { return 0.5f - 0.5f * cosf(TWO_PI_F * p); }
static inline void reverse_tick(float inL, float inR, float len, float* oL, float* oR) {
  rv_buf[0][rv_w] = flush(inL); rv_buf[1][rv_w] = flush(inR);
  rv_len += (len - rv_len) * 0.0005f;
  if (rv_len < 64.f) rv_len = 64.f;
  rv_ph += 1.f / rv_len; if (rv_ph >= 1.f) rv_ph -= 1.f;
  float p2 = rv_ph + 0.5f; if (p2 >= 1.f) p2 -= 1.f;
  float w1 = rv_hann(rv_ph), w2 = rv_hann(p2);
  float d1 = rv_ph * rv_len + 1.f, d2 = p2 * rv_len + 1.f;
  *oL = (rd_lin(rv_buf[0], RV_MASK, rv_w, d1) * w1 + rd_lin(rv_buf[0], RV_MASK, rv_w, d2) * w2) * 1.6f;
  *oR = (rd_lin(rv_buf[1], RV_MASK, rv_w, d1) * w1 + rd_lin(rv_buf[1], RV_MASK, rv_w, d2) * w2) * 1.6f;
  rv_w = (rv_w + 1) & RV_MASK;
}

// ---------------------------------------------------------------- echo
#define EC_N (1 << 16)
#define EC_MASK (EC_N - 1)
static float ec_buf[2][EC_N];
static int ec_w = 0;
static float ec_d = 1.f;
static void echo_init(void) {
  for (int c = 0; c < 2; c++) for (int i = 0; i < EC_N; i++) ec_buf[c][i] = 0.f;
  ec_w = 0; ec_d = 1.f;
}
static inline void echo_tick(float inL, float inR, float delay, float fb, float* oL, float* oR) {
  ec_d += (delay - ec_d) * 0.001f;
  float dl = rd_lin(ec_buf[0], EC_MASK, ec_w, ec_d + 2.f);
  float dr = rd_lin(ec_buf[1], EC_MASK, ec_w, ec_d + 2.f);
  ec_buf[0][ec_w] = flush(inL + (dl * 0.4f + dr * 0.6f) * fb);
  ec_buf[1][ec_w] = flush(inR + (dr * 0.4f + dl * 0.6f) * fb);
  ec_w = (ec_w + 1) & EC_MASK;
  *oL = dl; *oR = dr;
}

// ---------------------------------------------------------------- poly voices
static PS polyL1, polyR1, polyL2, polyR2;
static void poly_init(void) { ps_init(&polyL1); ps_init(&polyR1); ps_init(&polyL2); ps_init(&polyR2); }

// ---------------------------------------------------------------- state
static OnePole hpL1, hpL2, hpR1, hpR2, lpL1, lpL2, lpR1, lpR2;
static EnvF swell_ef; static float swell_g = 0.f;
static EnvF duck_ef, gate_ef;
static float gate_g = 0.f, gate_hold_cnt = 0.f;
static float freeze_smooth = 0.f;
static float lat_pre[2];
static float tr_ph = 0.f;
static int auto_hold = 0, auto_started = 0;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_DECAY] = 3.f; prm[P_SIZE] = 1.f; prm[P_DIFF] = 0.7f; prm[P_DAMP] = 0.4f; prm[P_BASS] = 1.f;
  prm[P_MODD] = 0.3f; prm[P_MODR] = 0.5f; prm[P_EARLY] = 0.4f; prm[P_CHAR] = 0.5f; prm[P_LOWCUT] = 50.f;
  prm[P_HIGHCUT] = 20000.f; prm[P_WIDTH] = 1.f; prm[P_MIX] = 0.35f; prm[P_OUT] = 1.f;
  fdn_clear(); diff_init(); pd_clear(); er_clear(); plate_init(); spring_init();
  reverse_init(); echo_init(); poly_init();
  hpL1.z = hpL2.z = hpR1.z = hpR2.z = lpL1.z = lpL2.z = lpR1.z = lpR2.z = 0.f;
  swell_ef.e = 0.f; swell_g = 0.f; duck_ef.e = gate_ef.e = 0.f; gate_g = 0.f; gate_hold_cnt = 0.f;
  freeze_smooth = 0.f; tr_ph = 0.f; auto_hold = 0; auto_started = 0;
  g_rng = 0x51ed270bu;
}
EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
EXPORT(get_gate) float get_gate(void) { return gate_g; }
STD_EXPORTS(P_COUNT)

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int mode = (int)(prm[P_MODE] + 0.5f); if (mode < 0) mode = 0; if (mode > 14) mode = 14;
  const Cfg* cfg = &CFG[mode];
  int freeze = prm[P_FREEZE] >= 0.5f;
  float t60 = clampf(prm[P_DECAY], 0.1f, 120.f);
  float size = clampf(prm[P_SIZE], 0.25f, 3.f);
  float damp = clampf(prm[P_DAMP] + cfg->damp_add, 0.f, 1.f);
  float diffg = 0.3f + 0.45f * clampf(prm[P_DIFF], 0.f, 1.f);
  float chr = clampf(prm[P_CHAR], 0.f, 1.f);
  // auto-inf: hold the tail shortly after the input goes quiet
  int auto_freeze = 0;
  if (mode == 14) {
    float peak = 0.f;
    for (int i = 0; i < n; i++) {
      float a = fmaxf(fabsf(IN[0][i]), fabsf(IN[1][i]));
      if (a > peak) peak = a;
    }
    if (peak > 0.003f) { auto_hold = (int)(g_sr * 0.35f / 128.f) + 1; auto_started = 1; }
    else if (auto_hold > 0) auto_hold--;
    auto_freeze = auto_started && auto_hold == 0;
  }
  int freeze_eff = freeze || auto_freeze;
  fdn_set(cfg->len_scale * size, t60, damp, prm[P_BASS], prm[P_MODD] * cfg->mod_mul, prm[P_MODR], freeze_eff);

  // plate decay coefficient from T60 (loop time of the two-branch tank)
  float loop_s = 0.725f * size;
  float pl_decay = freeze ? 0.99998f : powf(10.f, -0.75f * loop_s / t60);
  float pl_damp_a = freeze ? 1.f : coef_hz(20000.f * powf(0.02f, damp));
  float pl_mod = prm[P_MODD] * 12.f;
  // spring parameters
  float sp_D1 = (0.012f + 0.05f * clampf(size / 2.f, 0.f, 1.f)) * g_sr;
  float sp_D2 = sp_D1 * 1.19f;
  float sp_T = clampf(t60, 0.2f, 12.f);
  float sp_g1 = freeze ? 0.9999f : expf(-6.9078f * sp_D1 / (sp_T * g_sr));
  float sp_g2 = freeze ? 0.9999f : expf(-6.9078f * sp_D2 / (sp_T * g_sr));
  float sp_a = 0.4f + 0.5f * clampf(prm[P_DIFF], 0.f, 1.f);
  float sp_drive = 1.f + chr * chr * 7.f;
  float sp_lp = coef_hz(7000.f * powf(0.25f, damp));
  float sp_mod = prm[P_MODD] * 6.f;
  // reverse / tremolo / echo / poly extras
  float rev_len = (0.08f + 0.9f * chr) * g_sr;
  float ec_delay = (0.03f + 0.25f * size) * g_sr;
  float ec_fb = 0.15f + 0.7f * chr;
  float tr_rate = clampf(prm[P_MODR], 0.05f, 8.f);
  float tr_depth = clampf(prm[P_MODD], 0.f, 1.f) * 0.95f;
  float poly_win = (0.02f + 0.08f * chr) * g_sr;

  float t_trim = LEVEL_K[mode] * powf(fmaxf(t60, 0.35f), -LEVEL_P[mode]);
  float swell_att = 1.f - expf(-g_isr / (0.03f + chr * chr * 3.f)); // ramp time 30 ms .. 3 s
  float gate_hold = (0.04f + 0.56f * chr * chr) * g_sr;
  float lc_a = coef_hz(prm[P_LOWCUT]); int lc_on = prm[P_LOWCUT] > 51.f;
  float hc_a = coef_hz(prm[P_HIGHCUT]); int hc_on = prm[P_HIGHCUT] < 19500.f;
  float mix = clampf(prm[P_MIX], 0.f, 1.f);
  float gd = mix_gain_dry(mix), gw = mix_gain_wet(mix);
  float duck = clampf(prm[P_DUCK], 0.f, 1.f);
  if (mode == 13) duck = fmaxf(duck, 0.9f);
  float width = clampf(prm[P_WIDTH], 0.f, 2.f);
  float er_lvl = prm[P_EARLY] * cfg->er_gain;
  float pred = clampf(prm[P_PRED], 0.f, 250.f) * 0.001f;
  float outg = prm[P_OUT];
  float duck_att = coef_hz(150.f), duck_rel = coef_hz(mode == 13 ? 6.f : 2.f);

  for (int i = 0; i < n; i++) {
    float inL = IN[0][i], inR = IN[1][i];
    float pl_, pr_;
    pd_tick(inL, inR, pred, &pl_, &pr_);
    float wl = 0.f, wr = 0.f;
    if (mode <= 3 || mode >= 6) {
      float xl = pl_, xr = pr_;
      if (mode == 7) {
        // the tank only hears the input once a slow ramp has opened: reverb blooms after the note starts
        float e = env_run(&swell_ef, 0.5f * (fabsf(inL) + fabsf(inR)), coef_hz(200.f), coef_hz(0.8f));
        float tgt = fminf(1.f, e * 20.f);
        swell_g += (tgt - swell_g) * (tgt > swell_g ? swell_att : coef_hz(4.f));
        xl *= swell_g; xr *= swell_g;
      }
      float dl, dr;
      diff_tick(xl, xr, diffg, &dl, &dr);
      float tl, tr;
      fdn_tick(dl * 0.5f, dr * 0.5f, &tl, &tr);
      wl = tl; wr = tr;
      if (er_lvl > 0.001f && !freeze_eff) {
        float el, er;
        er_tick(pl_, pr_, cfg->er_scale * size, &el, &er);
        wl += el * er_lvl; wr += er * er_lvl;
      }
      if (mode == 6 && !freeze_eff) {
        float env = env_run(&gate_ef, 0.5f * (fabsf(inL) + fabsf(inR)), coef_hz(300.f), coef_hz(10.f));
        if (env > 0.01f) gate_hold_cnt = gate_hold;
        float tgt = 0.f;
        if (gate_hold_cnt > 0.f) { tgt = 1.f; gate_hold_cnt -= 1.f; }
        gate_g += (tgt - gate_g) * (tgt > gate_g ? coef_hz(600.f) : coef_hz(18.f));
        wl *= gate_g; wr *= gate_g;
      }
    } else if (mode == 4) {
      float dl, dr;
      diff_tick(pl_, pr_, 0.35f + 0.4f * prm[P_DIFF], &dl, &dr);
      plate_tick(dl, dr, pl_decay, pl_damp_a, size, pl_mod, &wl, &wr);
    } else {
      float mono = (pl_ + pr_) * 0.5f;
      wl = spring_tick1(&spr[0], mono, sp_a, sp_drive, sp_D1, sp_g1, sp_lp, sp_mod);
      wr = spring_tick1(&spr[1], mono, sp_a * 0.97f, sp_drive, sp_D2, sp_g2, sp_lp, sp_mod);
    }
    if (mode == 8) {
      float rl, rr;
      reverse_tick(wl, wr, rev_len, &rl, &rr);
      wl = rl; wr = rr;
    } else if (mode == 9) {
      tr_ph += tr_rate * g_isr; if (tr_ph >= 1.f) tr_ph -= 1.f;
      float w = 0.5f - 0.5f * cosf(TWO_PI_F * tr_ph);
      float tg = 1.f - tr_depth * (1.f - w);
      wl *= tg; wr *= tg;
    } else if (mode == 10) {
      float el, er2;
      echo_tick(wl, wr, ec_delay, ec_fb, &el, &er2);
      wl = wl * 0.55f + el * 0.9f;
      wr = wr * 0.55f + er2 * 0.9f;
    } else if (mode == 12) {
      float pl1 = ps_run(&polyL1, wl, semi2ratio(12.f), poly_win);
      float pr1 = ps_run(&polyR1, wr, semi2ratio(12.f), poly_win);
      float pl2 = ps_run(&polyL2, wl, semi2ratio(-12.f), poly_win);
      float pr2 = ps_run(&polyR2, wr, semi2ratio(-12.f), poly_win);
      wl = wl * 0.4f + (pl1 + pl2 * 0.5f) * 0.55f;
      wr = wr * 0.4f + (pr1 + pr2 * 0.5f) * 0.55f;
    }
    float trim = cfg->trim * t_trim;
    wl *= trim; wr *= trim;

    if (lc_on) { wl -= lp1(&hpL1, wl, lc_a); wl -= lp1(&hpL2, wl, lc_a); wr -= lp1(&hpR1, wr, lc_a); wr -= lp1(&hpR2, wr, lc_a); }
    if (hc_on) { wl = lp1(&lpL1, wl, hc_a); wl = lp1(&lpL2, wl, hc_a); wr = lp1(&lpR1, wr, hc_a); wr = lp1(&lpR2, wr, hc_a); }
    if (duck > 0.001f) {
      float e = env_run(&duck_ef, fmaxf(fabsf(inL), fabsf(inR)), duck_att, duck_rel);
      float g = 1.f - duck * fminf(1.f, e * 5.f);
      wl *= g; wr *= g;
    }
    float m = 0.5f * (wl + wr), s = 0.5f * (wl - wr) * width;
    wl = m + s; wr = m - s;

    OUT[0][i] = limiter((inL * gd + wl * gw) * outg);
    OUT[1][i] = limiter((inR * gd + wr * gw) * outg);
  }
}
