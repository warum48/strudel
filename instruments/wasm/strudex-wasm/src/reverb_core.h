// Shared reverb building blocks for superverb.c and shimmer.c.
// Freestanding C, static memory, no malloc. Own implementation.
//   - 8-line feedback delay network (Jot / Householder), per-line damping,
//     bass-decay multiplier, modulated reads, freeze
//   - input diffusion (allpass chains), pre-delay, early reflections
//   - one-pole filters, envelope follower (ducking), dual-tap pitch shifter
#pragma once
#include "common.h"

#define NL 8
#define FDN_N (1 << 16)
#define FDN_MASK (FDN_N - 1)

static float fdn_buf[NL][FDN_N];
static int fdn_w[NL];
static float fdn_len[NL];      // current delay (samples), smoothed toward target
static float fdn_len_t[NL];
static float fdn_g[NL], fdn_g_t[NL];        // broadband loop gain
static float fdn_gl[NL], fdn_gl_t[NL];      // low band loop gain (bass multiplier)
static float fdn_lp[NL], fdn_low[NL], fdn_dc[NL];
static float fdn_lfo[NL];
static float fdn_damp_a = 1.f, fdn_damp_a_t = 1.f;
static float fdn_depth_s = 0.f, fdn_rate = 0.5f;
static float fdn_inj = 1.f, fdn_inj_t = 1.f;
static float fdn_low_a = 0.03f;

static const float FDN_BASE_MS[NL] = {31.1f, 37.7f, 43.3f, 51.7f, 59.3f, 67.7f, 77.3f, 89.9f};
static const float HAD1[NL] = {1, 1, 1, 1, -1, -1, -1, -1};
static const float HAD2[NL] = {1, -1, 1, -1, 1, -1, 1, -1};
static const float HAD3[NL] = {1, 1, -1, -1, 1, 1, -1, -1};
static const float HAD4[NL] = {1, -1, -1, 1, 1, -1, -1, 1};

static inline float rd_lin(const float* b, int mask, int w, float delay) {
  float rp = (float)w - delay;
  int i = (int)floorf(rp);
  float f = rp - (float)i;
  return b[i & mask] * (1.f - f) + b[(i + 1) & mask] * f;
}

static void fdn_clear(void) {
  for (int i = 0; i < NL; i++) {
    for (int k = 0; k < FDN_N; k++) fdn_buf[i][k] = 0.f;
    fdn_w[i] = 0; fdn_lp[i] = 0.f; fdn_low[i] = 0.f; fdn_dc[i] = 0.f; fdn_lfo[i] = (float)i / (float)NL;
    fdn_g[i] = fdn_g_t[i] = 0.5f; fdn_gl[i] = fdn_gl_t[i] = 0.5f;
    fdn_len[i] = fdn_len_t[i] = FDN_BASE_MS[i] * 0.001f * g_sr;
  }
  fdn_inj = fdn_inj_t = 1.f;
  fdn_damp_a = fdn_damp_a_t = 1.f;
  fdn_low_a = 1.f - expf(-TWO_PI_F * 250.f * g_isr);
}

// call once per block; T60 in seconds (ignored when frozen)
static void fdn_set(float len_scale, float t60, float damp, float bass, float mod_depth, float mod_rate, int freeze) {
  float max_len = (float)(FDN_N - 4096);
  for (int i = 0; i < NL; i++) {
    float L = FDN_BASE_MS[i] * 0.001f * g_sr * len_scale;
    if (L > max_len) L = max_len;
    if (L < 8.f) L = 8.f;
    fdn_len_t[i] = L;
    float g = freeze ? 1.f : expf(-6.9078f * L / (fmaxf(t60 * 1.08f, 0.05f) * g_sr));
    fdn_g_t[i] = freeze ? 0.99999f : g;
    fdn_gl_t[i] = freeze ? 0.99999f : powf(g, 1.f / fmaxf(bass, 0.2f));
  }
  float fc = freeze ? 20000.f : 20000.f * powf(0.02f, clampf(damp, 0.f, 1.f));
  fdn_damp_a_t = 1.f - expf(-TWO_PI_F * fc * g_isr);
  if (fdn_damp_a_t > 1.f) fdn_damp_a_t = 1.f;
  fdn_depth_s = mod_depth * 0.0004f * g_sr;
  fdn_rate = mod_rate;
  fdn_inj_t = freeze ? 0.f : 1.f;
}

// injL feeds lines 0-3, injR feeds lines 4-7; outputs are two decorrelated Hadamard mixes
static inline void fdn_tick4(float injL, float injR, float fbL, float fbR, float* oL, float* oR) {
  float y[NL];
  const float s = 0.002f;
  fdn_inj += (fdn_inj_t - fdn_inj) * 0.0008f;
  fdn_damp_a += (fdn_damp_a_t - fdn_damp_a) * 0.01f;
  float sum = 0.f;
  for (int i = 0; i < NL; i++) {
    fdn_len[i] += (fdn_len_t[i] - fdn_len[i]) * 0.0002f;
    fdn_g[i] += (fdn_g_t[i] - fdn_g[i]) * s;
    fdn_gl[i] += (fdn_gl_t[i] - fdn_gl[i]) * s;
    fdn_lfo[i] += fdn_rate * g_isr * (1.f + 0.07f * (float)i);
    if (fdn_lfo[i] >= 1.f) fdn_lfo[i] -= 1.f;
    float mod = sinf(TWO_PI_F * fdn_lfo[i]) * fdn_depth_s;
    float v = rd_lin(fdn_buf[i], FDN_MASK, fdn_w[i], fdn_len[i] + mod + 2.f);
    // damping (high shelf by one-pole low pass) then bass-multiplied loop gain
    fdn_lp[i] += fdn_damp_a * (v - fdn_lp[i]);
    float d = flush(fdn_lp[i]);
    fdn_low[i] += fdn_low_a * (d - fdn_low[i]);
    float lo = flush(fdn_low[i]);
    y[i] = (d - lo) * fdn_g[i] + lo * fdn_gl[i];
    sum += y[i];
  }
  float k = sum * (2.f / (float)NL);
  for (int i = 0; i < NL; i++) {
    float in = (i < 4 ? injL : injR) * (i & 1 ? -1.f : 1.f) * fdn_inj + (i < 4 ? fbL : fbR) * (i & 1 ? -1.f : 1.f);
    float z = y[i] - k;
    // slow DC blocker inside the loop
    float dcz = z - fdn_dc[i]; fdn_dc[i] += dcz * 0.0005f; z = dcz;
    fdn_buf[i][fdn_w[i]] = flush(in + z);
    fdn_w[i] = (fdn_w[i] + 1) & FDN_MASK;
  }
  float l = 0.f, r = 0.f;
  for (int i = 0; i < NL; i++) { l += HAD3[i] * y[i] + HAD1[i] * y[i] * 0.5f; r += HAD2[i] * y[i] + HAD4[i] * y[i] * 0.5f; }
  *oL = l * 0.3f; *oR = r * 0.3f;
}

static inline void fdn_tick(float injL, float injR, float* oL, float* oR) { fdn_tick4(injL, injR, 0.f, 0.f, oL, oR); }

// ---------------------------------------------------------------- allpass diffusers
#define AP_N 8192
#define AP_MASK (AP_N - 1)
typedef struct { float b[AP_N]; int w; float len; } AP;
static void ap_init(AP* a, float len) { for (int i = 0; i < AP_N; i++) a->b[i] = 0.f; a->w = 0; a->len = len; }
static inline float ap_run(AP* a, float x, float g) {
  float z = rd_lin(a->b, AP_MASK, a->w, a->len);
  float v = x - g * z;
  a->b[a->w] = flush(v);
  a->w = (a->w + 1) & AP_MASK;
  return z + g * v;
}
static inline float ap_run_mod(AP* a, float x, float g, float extra) {
  float z = rd_lin(a->b, AP_MASK, a->w, a->len + extra);
  float v = x - g * z;
  a->b[a->w] = flush(v);
  a->w = (a->w + 1) & AP_MASK;
  return z + g * v;
}

#define NDIFF 4
static AP diffL[NDIFF], diffR[NDIFF];
static const float DIFF_MS[NDIFF] = {4.7f, 7.3f, 11.9f, 17.3f};
static void diff_init(void) {
  for (int i = 0; i < NDIFF; i++) {
    ap_init(&diffL[i], DIFF_MS[i] * 0.001f * g_sr);
    ap_init(&diffR[i], DIFF_MS[i] * 1.13f * 0.001f * g_sr);
  }
}
static inline void diff_tick(float inL, float inR, float g, float* oL, float* oR) {
  float l = inL, r = inR;
  for (int i = 0; i < NDIFF; i++) { l = ap_run(&diffL[i], l, g); r = ap_run(&diffR[i], r, g); }
  *oL = l; *oR = r;
}

// ---------------------------------------------------------------- pre-delay
#define PD_N (1 << 16)
static float pd_buf[2][PD_N];
static int pd_w = 0;
static float pd_cur = 0.f;
static void pd_clear(void) { for (int c = 0; c < 2; c++) for (int i = 0; i < PD_N; i++) pd_buf[c][i] = 0.f; pd_w = 0; pd_cur = 0.f; }
static inline void pd_tick(float inL, float inR, float delay_s, float* oL, float* oR) {
  pd_cur += (delay_s * g_sr - pd_cur) * 0.001f;
  pd_buf[0][pd_w] = inL; pd_buf[1][pd_w] = inR;
  *oL = rd_lin(pd_buf[0], PD_N - 1, pd_w, pd_cur + 1.f);
  *oR = rd_lin(pd_buf[1], PD_N - 1, pd_w, pd_cur + 1.f);
  pd_w = (pd_w + 1) & (PD_N - 1);
}

// ---------------------------------------------------------------- early reflections
#define ER_N (1 << 15)
#define NER 12
static float er_buf[2][ER_N];
static int er_w = 0;
static const float ER_TL[NER] = {3.1f, 7.3f, 11.9f, 17.3f, 23.9f, 31.1f, 37.7f, 43.3f, 53.1f, 61.9f, 71.3f, 83.9f};
static const float ER_TR[NER] = {4.3f, 8.9f, 13.7f, 19.1f, 27.1f, 33.7f, 41.9f, 47.9f, 57.7f, 67.3f, 79.1f, 89.3f};
static const float ER_GA[NER] = {0.9f, -0.8f, 0.75f, -0.7f, 0.62f, -0.55f, 0.5f, -0.45f, 0.38f, -0.32f, 0.26f, -0.2f};
static void er_clear(void) { for (int c = 0; c < 2; c++) for (int i = 0; i < ER_N; i++) er_buf[c][i] = 0.f; er_w = 0; }
static inline void er_tick(float inL, float inR, float scale, float* oL, float* oR) {
  er_buf[0][er_w] = inL; er_buf[1][er_w] = inR;
  float l = 0.f, r = 0.f;
  for (int k = 0; k < NER; k++) {
    float dl = ER_TL[k] * 0.001f * g_sr * scale, dr = ER_TR[k] * 0.001f * g_sr * scale;
    if (dl > (float)(ER_N - 8)) dl = (float)(ER_N - 8);
    if (dr > (float)(ER_N - 8)) dr = (float)(ER_N - 8);
    l += ER_GA[k] * (rd_lin(er_buf[0], ER_N - 1, er_w, dl + 1.f) * 0.8f + rd_lin(er_buf[1], ER_N - 1, er_w, dl + 1.f) * 0.2f);
    r += ER_GA[k] * (rd_lin(er_buf[1], ER_N - 1, er_w, dr + 1.f) * 0.8f + rd_lin(er_buf[0], ER_N - 1, er_w, dr + 1.f) * 0.2f);
  }
  er_w = (er_w + 1) & (ER_N - 1);
  *oL = l * 0.28f; *oR = r * 0.28f;
}

// ---------------------------------------------------------------- small filters / dynamics
typedef struct { float z; } OnePole;
static inline float lp1(OnePole* f, float x, float a) { f->z += a * (x - f->z); f->z = flush(f->z); return f->z; }
static inline float coef_hz(float hz) { return 1.f - expf(-TWO_PI_F * clampf(hz, 1.f, 0.45f * g_sr) * g_isr); }

typedef struct { float e; } EnvF;
static inline float env_run(EnvF* f, float x, float att, float rel) {
  float a = fabsf(x);
  f->e += (a > f->e ? att : rel) * (a - f->e);
  return f->e;
}

static inline float mix_gain_dry(float mix) { return cosf(mix * PI_F * 0.5f); }
static inline float mix_gain_wet(float mix) { return sinf(mix * PI_F * 0.5f); }

// ---------------------------------------------------------------- dual-tap pitch shifter (delay-line "shimmer" shifter)
#define PS_N (1 << 15)
#define PS_MASK (PS_N - 1)
typedef struct { float b[PS_N]; int w; float phi; } PS;
static void ps_init(PS* p) { for (int i = 0; i < PS_N; i++) p->b[i] = 0.f; p->w = 0; p->phi = 0.f; }
static inline float ps_run(PS* p, float x, float ratio, float win) {
  p->b[p->w] = x;
  p->phi += (1.f - ratio) / win;
  p->phi -= floorf(p->phi);
  float p1 = p->phi, p2 = p->phi + 0.5f; if (p2 >= 1.f) p2 -= 1.f;
  float w1 = 0.5f - 0.5f * cosf(TWO_PI_F * p1), w2 = 0.5f - 0.5f * cosf(TWO_PI_F * p2);
  float y = rd_lin(p->b, PS_MASK, p->w, 2.f + p1 * win) * w1 + rd_lin(p->b, PS_MASK, p->w, 2.f + p2 * win) * w2;
  p->w = (p->w + 1) & PS_MASK;
  return y;
}
