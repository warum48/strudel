// STRUDEX CLOUDS - granular texture processor in the spirit of Mutable
// Instruments Clouds. Own implementation (not a port of the MI firmware).
//
// Unlike the Strudel-only version, this one processes REAL audio input:
// a stereo ring buffer records the input, grains/heads read from it.
//   mode 0 granular          mode 1 pitch-shifter / time-stretcher (WSOLA)
//   mode 2 looping delay     mode 3 spectral madness (STFT)
#include "common.h"

#define RING_BITS 19
#define RING (1 << RING_BITS)
#define RMASK (RING - 1)
#define MAXG 48

enum {
  P_MODE, P_QUALITY, P_FREEZE, P_INGAIN, P_POS, P_SIZE, P_PITCH, P_DENS, P_TEX,
  P_BLEND, P_SPREAD, P_FB, P_REV, P_STRETCH, P_PQ, P_OUTGAIN, P_COUNT
};
static float prm[P_COUNT]; // host targets
static float sm[P_COUNT];  // smoothed per block
static float prev_blend, prev_ing, prev_outg, prev_rev, prev_fb;

static float ring_[2][RING];
static int64_t wcount = 0;
static int64_t fcount = 0;
static int frozen = 0;
static float hold_l, hold_r;
static int hold_cnt;

// ---------------------------------------------------------------- grains
typedef struct { int on; double pos; float inc, ph, dph, gl, gr, amp; } Grain;
static Grain G[MAXG];
static float nact_s = 1.f;
static float g_w2 = 0.f, g_w1 = 0.f, w1_s = 1.f;
static float trig_acc = 0.f;
static int pending_trigger = 0;

static inline float rd(const float* b, double pos) {
  int64_t i = (int64_t)floor(pos);
  float t = (float)(pos - (double)i);
  float y0 = b[(i - 1) & RMASK], y1 = b[i & RMASK], y2 = b[(i + 1) & RMASK], y3 = b[(i + 2) & RMASK];
  float c1 = 0.5f * (y2 - y0);
  float c2 = y0 - 2.5f * y1 + 2.f * y2 - 0.5f * y3;
  float c3 = 0.5f * (y3 - y0) + 1.5f * (y1 - y2);
  return ((c3 * t + c2) * t + c1) * t + y1;
}

static inline float win_len(void) {
  static const float qs[4] = {1.f, 2.f, 4.f, 8.f};
  float w = qs[(int)prm[P_QUALITY] & 3] * g_sr;
  float mx = (float)(RING - 8192);
  return w < mx ? w : mx;
}
static inline float size_sec(float s) { return 0.01f * powf(100.f, s); } // 10 ms .. 1 s
static inline int mono_buf(void) { return ((int)prm[P_QUALITY]) & 1; }
static inline float pitch_ratio(float semis) {
  if (prm[P_PQ] >= 0.5f) semis = roundf(semis);
  return semi2ratio(semis);
}

static void pan_gains(float pan, float* gl, float* gr) {
  float th = pan * (PI_F * 0.5f);
  *gl = 1.4142f * cosf(th);
  *gr = 1.4142f * sinf(th);
}

static Grain* free_grain(void) {
  for (int i = 0; i < MAXG; i++) if (!G[i].on) return &G[i];
  return 0;
}

static void spawn_granular(void) {
  Grain* g = free_grain();
  if (!g) return;
  float W = win_len();
  float diff = fmaxf(0.f, (sm[P_TEX] - 0.5f) * 2.f);
  float semis = sm[P_PITCH] + diff * rng_bi() * 0.4f;
  float inc = pitch_ratio(semis);
  float L = size_sec(sm[P_SIZE]) * g_sr;
  float maxL = (W - 16.f) / (frozen ? inc : fmaxf(inc, 1.f));
  if (L > maxL) L = maxL;
  if (L < 32.f) L = 32.f;
  float posn = clampf(sm[P_POS] + diff * rng_bi() * 0.1f, 0.f, 1.f);
  float minb = frozen ? (L * inc + 8.f) : (L * fmaxf(0.f, inc - 1.f) + 8.f);
  float back = minb + posn * fmaxf(0.f, W - minb);
  int64_t ref = frozen ? fcount : wcount;
  g->pos = (double)(ref - (int64_t)back);
  g->inc = inc;
  g->ph = 0.f;
  g->dph = 1.f / L;
  float pan = 0.5f + (rng_f() - 0.5f) * sm[P_SPREAD];
  pan_gains(pan, &g->gl, &g->gr);
  g->amp = 1.f;
  g->on = 1;
}

static inline float grain_fade(void) {
  float t = sm[P_TEX];
  if (t >= 0.5f) return 0.5f;
  return 0.01f + 0.49f * (t * 2.f);
}

// shared by modes 0 and 1: render all active grains for one sample
static inline void grains_tick(float fade, float* ol, float* or_, int* count) {
  float sl = 0.f, sr = 0.f, w2 = 0.f, w1 = 0.f;
  int cnt = 0;
  int mono = mono_buf();
  for (int k = 0; k < MAXG; k++) {
    Grain* g = &G[k];
    if (!g->on) continue;
    cnt++;
    float p = g->ph;
    float u = (p < 0.5f ? p : 1.f - p) / fade;
    float w = u >= 1.f ? 1.f : u * u * (3.f - 2.f * u);
    float a = rd(ring_[0], g->pos);
    float b = mono ? a : rd(ring_[1], g->pos);
    float amp = w * g->amp;
    w2 += amp * amp; w1 += amp;
    sl += a * g->gl * amp;
    sr += b * g->gr * amp;
    g->pos += g->inc;
    g->ph += g->dph;
    if (g->ph >= 1.f) g->on = 0;
  }
  *ol = sl; *or_ = sr; *count = cnt; g_w2 = w2; g_w1 = w1;
}

// ---------------------------------------------------------------- mode 0
static void granular_block_setup(float* rate, int* randomized, int* active) {
  float d = sm[P_DENS];
  float a = fabsf(d - 0.5f) * 2.f;
  *active = a >= 0.04f;
  *randomized = d < 0.5f;
  *rate = 1.f + 150.f * a * a;
}

// ---------------------------------------------------------------- mode 1 (WSOLA)
static double ps_ip = 0.0;
static int64_t ps_prev_start = 0;
static float ps_prev_inc = 1.f;
static int ps_prev_valid = 0;
static float ps_countdown = 0.f;

static void spawn_wsola(float Lw, float hop, int ov) {
  Grain* g = free_grain();
  if (!g) return;
  float W = win_len();
  float inc = pitch_ratio(sm[P_PITCH]);
  float stretch = sm[P_STRETCH];
  int64_t ref = frozen ? fcount : wcount;
  float minb = frozen ? (Lw * inc + 8.f) : (Lw * fmaxf(0.f, inc - 1.f) + 8.f);
  double lo = (double)ref - (double)W;
  double hi = (double)ref - (double)minb;
  if (hi < lo) hi = lo;
  if (!frozen && fabsf(stretch - 1.f) < 0.002f) {
    double back = (double)minb + (double)sm[P_POS] * (double)fmaxf(0.f, W - minb);
    ps_ip = (double)ref - back;
  } else {
    ps_ip += (double)(hop * stretch);
    if (ps_ip > hi) ps_ip = frozen ? lo + (ps_ip - hi) : hi;
    if (ps_ip < lo) ps_ip = hi;
    if (frozen) {
      // position acts as the scan start offset inside the frozen window
      static float last_pos = -1.f;
      if (fabsf(last_pos - sm[P_POS]) > 0.002f) {
        ps_ip = lo + (double)sm[P_POS] * (hi - lo);
        last_pos = sm[P_POS];
      }
    }
  }
  double cand = ps_ip;
  // waveform-similarity alignment against the previous grain's continuation
  float tex = sm[P_TEX];
  int range = (int)(tex * 0.25f * Lw);
  if (range > 2048) range = 2048;
  if (ps_prev_valid && range >= 8) {
    double tp = (double)ps_prev_start + (double)(hop * ps_prev_inc);
    float best = 1e30f;
    double bestc = cand;
    for (int off = -range; off <= range; off += 4) {
      double c = cand + off;
      if (c > hi) continue;
      if (c < lo) continue;
      float acc = 0.f;
      for (int j = 0; j < 48; j++) {
        double st = (double)j * 4.0 * (double)inc;
        acc += fabsf(rd(ring_[0], c + st) - rd(ring_[0], tp + st));
      }
      if (acc < best) { best = acc; bestc = c; }
    }
    cand = bestc;
  }
  g->pos = cand;
  g->inc = inc;
  g->ph = 0.f;
  g->dph = 1.f / Lw;
  g->gl = 1.f; g->gr = 1.f;
  g->amp = 2.f / (float)ov;
  g->on = 1;
  ps_prev_start = (int64_t)cand;
  ps_prev_inc = inc;
  ps_prev_valid = 1;
}

// ---------------------------------------------------------------- mode 2 (looping delay)
static float dl_phi = 0.f;
static float dl_time_s = 0.3f;
static float dl_mix = 0.f;
static float dl_lp_l, dl_lp_r;
static float dl_lfo = 0.f;
static double dl_lp = 0.0;
static float dl_xf = 0.f;

static inline float dl_tap(int ch, double d) { return rd(ring_[ch], (double)wcount - d); }

// ---------------------------------------------------------------- mode 3 (spectral)
#define SN 1024
#define SH 256
#define SB (SN / 2 + 1)
static float sp_win[SN];
static float sp_cos[SN / 2], sp_sin[SN / 2];
static uint16_t sp_rev[SN];
static float sp_mag_s[2][SB];
static float sp_ola[2][SN];
static float sp_ready[2][SH];
static int sp_pos = 0;
static int sp_inited = 0;
static float sp_re[SN], sp_im[SN];

static void fft(float* re, float* im, int inverse) {
  for (int i = 0; i < SN; i++) {
    int j = sp_rev[i];
    if (j > i) { float t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (int len = 2; len <= SN; len <<= 1) {
    int half = len >> 1, step = SN / len;
    for (int i = 0; i < SN; i += len) {
      for (int k = 0; k < half; k++) {
        float wr = sp_cos[k * step];
        float wi = inverse ? sp_sin[k * step] : -sp_sin[k * step];
        int a = i + k, b = a + half;
        float tr = re[b] * wr - im[b] * wi;
        float ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

static void spectral_init(void) {
  for (int i = 0; i < SN; i++) sp_win[i] = 0.5f - 0.5f * cosf(TWO_PI_F * (float)i / (float)SN);
  for (int k = 0; k < SN / 2; k++) {
    sp_cos[k] = cosf(TWO_PI_F * (float)k / (float)SN);
    sp_sin[k] = sinf(TWO_PI_F * (float)k / (float)SN);
  }
  int bits = 10;
  for (int i = 0; i < SN; i++) {
    int r = 0;
    for (int b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
    sp_rev[i] = (uint16_t)r;
  }
  sp_inited = 1;
}

static float sp_prev[2][SB];
static float sp_tfh[2][SB];
static float sp_syn[2][SB];
static int sp_reset = 1;
static float sp_last_pitch = 1.f;
static int sp_last_frozen = 0;

static void spectral_frame(void) {
  int64_t ref = frozen ? fcount : wcount;
  float pitch = pitch_ratio(sm[P_PITCH]);
  if (fabsf(pitch - sp_last_pitch) > 0.0005f || frozen != sp_last_frozen) { sp_reset = 1; sp_last_pitch = pitch; sp_last_frozen = frozen; }
  float smooth = sm[P_SIZE] * 0.95f;
  float gate = sm[P_POS] * sm[P_POS] * 0.5f;
  float glitch = sm[P_TEX] * 0.6f;
  float rnd = sm[P_DENS];
  static float mag[SB], ph[SB], tf[SB];
  static uint8_t keep[SB];
  for (int k = 0; k < SB; k++) keep[k] = (rng_f() >= glitch);
  for (int ch = 0; ch < 2; ch++) {
    const float* src = ring_[mono_buf() ? 0 : ch];
    for (int j = 0; j < SN; j++) {
      sp_re[j] = src[(ref - SN + j) & RMASK] * sp_win[j];
      sp_im[j] = 0.f;
    }
    fft(sp_re, sp_im, 0);
    float peak = 1e-9f;
    for (int k = 0; k < SB; k++) {
      mag[k] = sqrtf(sp_re[k] * sp_re[k] + sp_im[k] * sp_im[k]);
      ph[k] = atan2f(sp_im[k], sp_re[k]);
      // true frequency (in bins) from the phase advance since the previous frame
      float dphi = ph[k] - sp_prev[ch][k] - TWO_PI_F * (float)k * (float)SH / (float)SN;
      dphi -= TWO_PI_F * floorf(dphi / TWO_PI_F + 0.5f);
      if (!frozen) sp_tfh[ch][k] = (float)k + dphi * (float)SN / (TWO_PI_F * (float)SH);
      tf[k] = sp_tfh[ch][k];
      sp_prev[ch][k] = ph[k];
      sp_mag_s[ch][k] = frozen ? mag[k] : sp_mag_s[ch][k] * smooth + mag[k] * (1.f - smooth);
      if (sp_mag_s[ch][k] > peak) peak = sp_mag_s[ch][k];
    }
    static float nm[SB], np[SB];
    for (int k2 = 0; k2 < SB; k2++) {
      int k0 = (int)floorf((float)k2 / pitch + 0.5f);
      if (k0 < 0 || k0 >= SB) { nm[k2] = 0.f; np[k2] = 0.f; continue; }
      float m = sp_mag_s[ch][k0];
      if (m < gate * peak || !keep[k0]) m = 0.f;
      float f = tf[k0] * pitch;
      if (sp_reset) sp_syn[ch][k2] = ph[k0];
      sp_syn[ch][k2] += TWO_PI_F * f * (float)SH / (float)SN;
      sp_syn[ch][k2] -= TWO_PI_F * floorf(sp_syn[ch][k2] / TWO_PI_F);
      nm[k2] = m;
      np[k2] = sp_syn[ch][k2] + rnd * (rng_f() * 2.f - 1.f) * PI_F;
    }
    for (int k = 0; k < SB; k++) {
      sp_re[k] = nm[k] * cosf(np[k]);
      sp_im[k] = nm[k] * sinf(np[k]);
    }
    for (int k = 1; k < SN / 2; k++) { sp_re[SN - k] = sp_re[k]; sp_im[SN - k] = -sp_im[k]; }
    sp_im[0] = 0.f; sp_im[SN / 2] = 0.f;
    fft(sp_re, sp_im, 1);
    for (int j = 0; j < SN; j++) sp_ola[ch][j] += sp_re[j] * (1.f / (float)SN) * sp_win[j] * (1.f / 1.5f);
    for (int j = 0; j < SH; j++) sp_ready[ch][j] = sp_ola[ch][j];
    for (int j = 0; j < SN - SH; j++) sp_ola[ch][j] = sp_ola[ch][j + SH];
    for (int j = SN - SH; j < SN; j++) sp_ola[ch][j] = 0.f;
  }
  sp_reset = 0;
}

// ---------------------------------------------------------------- reverb (plate, Dattorro-style)
#define RVMAX 20000
typedef struct { float b[RVMAX]; int n, i; } Dl;
static Dl rv_in[4], rv_ap1a, rv_d1a, rv_ap2a, rv_d2a, rv_ap1b, rv_d1b, rv_ap2b, rv_d2b;
static float rv_lpa, rv_lpb, rv_tail_a, rv_tail_b, rv_pre_l, rv_pre_r;
static float rv_scale = 1.f;

static void dl_set(Dl* d, int base) {
  int n = (int)((float)base * rv_scale);
  if (n < 2) n = 2;
  if (n > RVMAX - 1) n = RVMAX - 1;
  d->n = n; d->i = 0;
  for (int k = 0; k < RVMAX; k++) d->b[k] = 0.f;
}
static inline float dl_read(Dl* d, int delay) { // delay in samples from write head
  int j = d->i - delay; while (j < 0) j += d->n; return d->b[j % d->n];
}
static inline float ap_run(Dl* d, float x, float g) {
  float z = d->b[d->i];
  float v = x - g * z;
  d->b[d->i] = v;
  d->i++; if (d->i >= d->n) d->i = 0;
  return z + g * v;
}
static inline void dl_push(Dl* d, float x) { d->b[d->i] = x; d->i++; if (d->i >= d->n) d->i = 0; }
static inline int tp(int base) { int v = (int)((float)base * rv_scale); return v < 1 ? 1 : v; }

static void reverb_init(void) {
  rv_scale = g_sr / 29761.f;
  dl_set(&rv_in[0], 142); dl_set(&rv_in[1], 107); dl_set(&rv_in[2], 379); dl_set(&rv_in[3], 277);
  dl_set(&rv_ap1a, 672); dl_set(&rv_d1a, 4453); dl_set(&rv_ap2a, 1800); dl_set(&rv_d2a, 3720);
  dl_set(&rv_ap1b, 908); dl_set(&rv_d1b, 4217); dl_set(&rv_ap2b, 2656); dl_set(&rv_d2b, 3163);
  rv_lpa = rv_lpb = rv_tail_a = rv_tail_b = 0.f;
}

static void reverb_tick(float inl, float inr, float* ol, float* or_) {
  const float decay = 0.78f, damp = 0.35f;
  float x = (inl + inr) * 0.5f * 0.25f;
  x = ap_run(&rv_in[0], x, 0.75f);
  x = ap_run(&rv_in[1], x, 0.75f);
  x = ap_run(&rv_in[2], x, 0.625f);
  x = ap_run(&rv_in[3], x, 0.625f);
  // tank A
  float a = x + rv_tail_b * decay;
  a = ap_run(&rv_ap1a, a, -0.7f);
  float d1a_out = dl_read(&rv_d1a, rv_d1a.n - 1);
  dl_push(&rv_d1a, a);
  rv_lpa = flush(rv_lpa + (1.f - damp) * (d1a_out - rv_lpa));
  float a2 = ap_run(&rv_ap2a, rv_lpa * decay, 0.5f);
  float d2a_out = dl_read(&rv_d2a, rv_d2a.n - 1);
  dl_push(&rv_d2a, a2);
  // tank B
  float b = x + rv_tail_a * decay;
  b = ap_run(&rv_ap1b, b, -0.7f);
  float d1b_out = dl_read(&rv_d1b, rv_d1b.n - 1);
  dl_push(&rv_d1b, b);
  rv_lpb = flush(rv_lpb + (1.f - damp) * (d1b_out - rv_lpb));
  float b2 = ap_run(&rv_ap2b, rv_lpb * decay, 0.5f);
  float d2b_out = dl_read(&rv_d2b, rv_d2b.n - 1);
  dl_push(&rv_d2b, b2);
  rv_tail_a = flush(d2a_out);
  rv_tail_b = flush(d2b_out);
  float l = dl_read(&rv_d1b, tp(266)) + dl_read(&rv_d1b, tp(2974)) - dl_read(&rv_ap2b, tp(1913))
          + dl_read(&rv_d2b, tp(1996)) - dl_read(&rv_d1a, tp(1990)) - dl_read(&rv_ap2a, tp(187))
          - dl_read(&rv_d2a, tp(1066));
  float r = dl_read(&rv_d1a, tp(353)) + dl_read(&rv_d1a, tp(3627)) - dl_read(&rv_ap2a, tp(1228))
          + dl_read(&rv_d2a, tp(2673)) - dl_read(&rv_d1b, tp(2111)) - dl_read(&rv_ap2b, tp(335))
          - dl_read(&rv_d2b, tp(121));
  *ol = l * 0.6f; *or_ = r * 0.6f;
}

// ---------------------------------------------------------------- host API
static float dry_dl[2][2048];
static int dry_wi = 0;
static float fb_hp_l, fb_hp_r, fb_in_l, fb_in_r, wet_prev_l, wet_prev_r;
static float lat_samples = 0.f;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) { prm[i] = 0.f; sm[i] = 0.f; }
  prm[P_INGAIN] = 1.f; prm[P_OUTGAIN] = 1.f; prm[P_STRETCH] = 1.f; prm[P_BLEND] = 0.5f;
  prm[P_SIZE] = 0.5f; prm[P_DENS] = 0.75f; prm[P_TEX] = 0.5f; prm[P_SPREAD] = 0.5f;
  for (int i = 0; i < P_COUNT; i++) sm[i] = prm[i];
  for (int i = 0; i < MAXG; i++) G[i].on = 0;
  wcount = 0; fcount = 0; frozen = 0;
  nact_s = 1.f; trig_acc = 0.f; ps_prev_valid = 0; ps_countdown = 0.f; dl_phi = 0.f; dl_lp = 0.0;
  prev_blend = prm[P_BLEND]; prev_ing = 1.f; prev_outg = 1.f; prev_rev = 0.f; prev_fb = 0.f;
  for (int c = 0; c < 2; c++) for (int i = 0; i < RING; i++) ring_[c][i] = 0.f;
  reverb_init();
  if (!sp_inited) spectral_init();
  for (int c = 0; c < 2; c++) {
    for (int i = 0; i < SB; i++) { sp_mag_s[c][i] = 0.f; sp_prev[c][i] = 0.f; sp_syn[c][i] = 0.f; sp_tfh[c][i] = (float)i; }
    for (int i = 0; i < SN; i++) sp_ola[c][i] = 0.f;
    for (int i = 0; i < SH; i++) sp_ready[c][i] = 0.f;
  }
  sp_pos = 0; sp_reset = 1; sp_last_pitch = 1.f; sp_last_frozen = 0;
  dl_time_s = -1.f;
  g_rng = 0x2468ace1u;
}

EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
EXPORT(trigger) void trigger(void) { pending_trigger = 1; }
EXPORT(active_grains) int active_grains(void) { int c = 0; for (int i = 0; i < MAXG; i++) c += G[i].on; return c; }
EXPORT(latency) float latency(void) { return lat_samples; }
STD_EXPORTS(P_COUNT)

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int mode = (int)(prm[P_MODE] + 0.5f) & 3;
  // control smoothing (about 15 ms)
  float c = 1.f - expf(-(float)n * g_isr / 0.015f);
  for (int i = 0; i < P_COUNT; i++) sm[i] += (prm[i] - sm[i]) * c;
  sm[P_MODE] = prm[P_MODE]; sm[P_QUALITY] = prm[P_QUALITY]; sm[P_FREEZE] = prm[P_FREEZE]; sm[P_PQ] = prm[P_PQ];
  float tgt_blend = sm[P_BLEND], tgt_ing = sm[P_INGAIN], tgt_outg = sm[P_OUTGAIN], tgt_rev = sm[P_REV], tgt_fb = sm[P_FB];

  int want_freeze = prm[P_FREEZE] >= 0.5f;
  if (want_freeze && !frozen) { frozen = 1; fcount = wcount; ps_ip = (double)fcount - (double)(sm[P_POS] * win_len() * 0.5f); }
  if (!want_freeze && frozen) { frozen = 0; }

  float fade = grain_fade();
  float rate = 0.f; int randomized = 0, active = 0;
  granular_block_setup(&rate, &randomized, &active);
  float Lw = 0.f, hop = 1.f; int ov = 2;
  if (mode == 1) {
    Lw = 0.01f * powf(50.f, sm[P_SIZE]) * g_sr;
    float Wl = win_len() * 0.45f; if (Lw > Wl) Lw = Wl;
    ov = 2 + (int)floorf(sm[P_DENS] * 2.99f);
    hop = Lw / (float)ov;
  }
  float dt_s = 0.02f * powf(200.f, sm[P_SIZE]);
  { float mx = (win_len() - 2048.f) * g_isr; if (dt_s > mx) dt_s = mx; }
  float dl_inc = pitch_ratio(sm[P_PITCH]);
  float dl_damp_c = 1.f - expf(-TWO_PI_F * (18000.f * powf(0.02f, sm[P_TEX])) * g_isr);
  float dl_wob = sm[P_DENS] * 0.004f * g_sr;
  float dl_win = 0.06f * g_sr;
  lat_samples = (mode == 3) ? (float)(SN) : (mode == 1 ? Lw * 0.5f : 0.f);

  for (int i = 0; i < n; i++) {
    float fr = (float)(i + 1) / (float)n;
    float blend = lerpf(prev_blend, tgt_blend, fr);
    float ing = lerpf(prev_ing, tgt_ing, fr);
    float outg = lerpf(prev_outg, tgt_outg, fr);
    float rev = lerpf(prev_rev, tgt_rev, fr);
    float fbg = lerpf(prev_fb, tgt_fb, fr);

    float inl = IN[0][i] * ing, inr = IN[1][i] * ing;

    // feedback into the recorder (DC-blocked wet signal)
    float fbl = 0.f, fbr = 0.f;
    if (fbg > 0.0005f) {
      fb_hp_l += 0.0009f * (wet_prev_l - fb_hp_l);
      fb_hp_r += 0.0009f * (wet_prev_r - fb_hp_r);
      fbl = softclip((wet_prev_l - fb_hp_l) * fbg * 0.95f);
      fbr = softclip((wet_prev_r - fb_hp_r) * fbg * 0.95f);
    }
    // record (frozen: recording stops, like the real module)
    if (!frozen) {
      float wl = inl + fbl, wr = inr + fbr;
      int q = (int)prm[P_QUALITY] & 3;
      int dec = (q >= 2) ? (int)fmaxf(1.f, floorf(g_sr / 16000.f + 0.5f)) : 1;
      if (hold_cnt <= 0) { hold_l = wl; hold_r = wr; hold_cnt = dec; }
      hold_cnt--;
      float a = hold_l, b = hold_r;
      if (q & 1) { a = b = 0.5f * (a + b); }
      if (q >= 2) { a = roundf(a * 127.f) * (1.f / 127.f); b = roundf(b * 127.f) * (1.f / 127.f); }
      ring_[0][wcount & RMASK] = a;
      ring_[1][wcount & RMASK] = b;
      wcount++;
    }

    float wl = 0.f, wr = 0.f;
    if (mode == 0) {
      if (active) {
        if (randomized) { if (rng_f() < rate * g_isr) spawn_granular(); }
        else { trig_acc += rate * g_isr; while (trig_acc >= 1.f) { trig_acc -= 1.f; spawn_granular(); } }
      }
      if (pending_trigger) { pending_trigger = 0; spawn_granular(); }
      int cnt = 0;
      grains_tick(fade, &wl, &wr, &cnt);
      (void)cnt;
      nact_s += (g_w2 - nact_s) * 0.002f;
      w1_s += (g_w1 - w1_s) * 0.002f;
      // grains that all replay the same live signal (no pitch change) add up coherently,
      // otherwise they add as independent signals
      float diffm = fmaxf(0.f, (sm[P_TEX] - 0.5f) * 2.f);
      int coherent = !frozen && fabsf(pitch_ratio(sm[P_PITCH]) - 1.f) < 0.002f && diffm < 0.05f;
      float den = coherent ? w1_s : sqrtf(nact_s);
      float norm = 1.f / fmaxf(1.f, den);
      wl *= norm; wr *= norm;
    } else if (mode == 1) {
      ps_countdown -= 1.f;
      if (ps_countdown <= 0.f) { spawn_wsola(Lw, hop, ov); ps_countdown += hop; }
      int cnt = 0;
      grains_tick(0.5f, &wl, &wr, &cnt);
    } else if (mode == 2) {
      if (dl_time_s < 0.f) dl_time_s = dt_s;
      dl_time_s += (dt_s - dl_time_s) * 0.0012f;
      dl_lfo += 0.6f * g_isr; if (dl_lfo >= 1.f) dl_lfo -= 1.f;
      float wob = sinf(TWO_PI_F * dl_lfo) * dl_wob;
      double dL = (double)(dl_time_s * g_sr) + wob;
      double dR = (double)(dl_time_s * g_sr * (1.f + sm[P_POS] * 0.5f)) + wob;
      if (dL < 64.0) dL = 64.0;
      if (dR < 64.0) dR = 64.0;
      float tl, trr;
      if (frozen) {
        // loop the frozen window of length dL, with a short crossfade at the seam
        double L = dL;
        double a = (double)fcount - L + dl_lp;
        float xf = (float)fminf((float)(0.01 * g_sr), (float)(L * 0.25));
        float t0 = rd(ring_[0], a), t1 = rd(ring_[1], a);
        double rem = L - dl_lp;
        if (rem < xf) {
          float m = 1.f - (float)(rem / xf);
          double a2 = a - L;
          t0 = t0 * (1.f - m) + rd(ring_[0], a2) * m;
          t1 = t1 * (1.f - m) + rd(ring_[1], a2) * m;
        }
        tl = t0; trr = t1;
        dl_lp += (double)dl_inc;
        if (dl_lp >= L) dl_lp -= L;
      } else {
        float target = fabsf(dl_inc - 1.f) > 0.001f ? 1.f : 0.f;
        dl_mix += (target - dl_mix) * 0.002f;
        float dl0 = dl_tap(0, dL), dr0 = dl_tap(1, dR);
        float sl = dl0, sr = dr0;
        if (dl_mix > 0.001f) {
          dl_phi += (1.f - dl_inc) / dl_win;
          dl_phi -= floorf(dl_phi);
          float p1 = dl_phi, p2 = dl_phi + 0.5f; if (p2 >= 1.f) p2 -= 1.f;
          float w1 = 0.5f - 0.5f * cosf(TWO_PI_F * p1), w2 = 0.5f - 0.5f * cosf(TWO_PI_F * p2);
          double o1 = (double)p1 * dl_win, o2 = (double)p2 * dl_win;
          float pl = dl_tap(0, dL + o1) * w1 + dl_tap(0, dL + o2) * w2;
          float pr = dl_tap(1, dR + o1) * w1 + dl_tap(1, dR + o2) * w2;
          sl = dl0 * (1.f - dl_mix) + pl * dl_mix;
          sr = dr0 * (1.f - dl_mix) + pr * dl_mix;
        }
        tl = sl; trr = sr;
      }
      dl_lp_l += dl_damp_c * (tl - dl_lp_l);
      dl_lp_r += dl_damp_c * (trr - dl_lp_r);
      wl = tl; wr = trr;
      // in this mode the damped tap is what feeds back
      wet_prev_l = flush(dl_lp_l); wet_prev_r = flush(dl_lp_r);
    } else {
      if (!sp_inited) spectral_init();
      wl = sp_ready[0][sp_pos]; wr = sp_ready[1][sp_pos];
      sp_pos++;
      if (sp_pos >= SH) { sp_pos = 0; spectral_frame(); }
    }
    if (mode != 2) { wet_prev_l = flush(wl); wet_prev_r = flush(wr); }

    // spread also narrows/widens the wet image in modes without per-grain pan
    if (mode != 0) {
      float m = 0.5f * (wl + wr), s = 0.5f * (wl - wr);
      float w = 0.2f + 1.6f * sm[P_SPREAD];
      wl = m + s * w; wr = m - s * w;
    }

    // dry (delayed in spectral mode so it lines up with the wet signal)
    float dl_ = inl, dr_ = inr;
    if (mode == 3) {
      dry_dl[0][dry_wi & 2047] = inl; dry_dl[1][dry_wi & 2047] = inr;
      dl_ = dry_dl[0][(dry_wi - SN) & 2047]; dr_ = dry_dl[1][(dry_wi - SN) & 2047];
      dry_wi++;
    }
    float bw = blend;
    float gd = cosf(bw * PI_F * 0.5f), gw = sinf(bw * PI_F * 0.5f);
    float ol = dl_ * gd + wl * gw;
    float or_ = dr_ * gd + wr * gw;

    if (rev > 0.0005f) {
      float rl, rr;
      reverb_tick(ol, or_, &rl, &rr);
      float k = 1.f - 0.4f * rev;
      ol = ol * k + rl * rev * 1.2f;
      or_ = or_ * k + rr * rev * 1.2f;
    }
    OUT[0][i] = limiter(ol * outg);
    OUT[1][i] = limiter(or_ * outg);
  }
  prev_blend = tgt_blend; prev_ing = tgt_ing; prev_outg = tgt_outg; prev_rev = tgt_rev; prev_fb = tgt_fb;
}
