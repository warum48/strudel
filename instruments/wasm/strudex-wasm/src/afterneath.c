// STRUDEX AFTERNEATH - "otherworldly" smear reverb (stereo effect).
// Inspired by the EQD Afterneath topology: a short-delay smear tank in the
// feedback path of a lo-fi long delay.
//   Length  sets the long delay (PT2399-ish range)
//   Drag    stretches the short tank: tight room -> giant pitch-smeared cave
//   Diffuse input allpass diffusion
//   Reflect feedback around the loop
//   Dampen  loop tone (high cut)
//   Mix     dry / wet
// V2-style tuned modes quantise the smear pitch to a musical scale, so the
// wash locks to notes while Length is swept.
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

enum { P_MODE, P_LENGTH, P_DRAG, P_DIFFUSE, P_REFLECT, P_DAMPEN, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

// fractional read from a ring buffer
static inline float rdl(const float* b, int mask, int w, float delay) {
  float rp = (float)w - delay;
  int i = (int)floorf(rp);
  float f = rp - (float)i;
  return b[i & mask] * (1.f - f) + b[(i + 1) & mask] * f;
}

// ---------------------------------------------------------------- main delay
#define AN_N (1 << 16)
#define AN_MASK (AN_N - 1)
static float an_buf[2][AN_N];
static int an_w;
static float an_len = 4800.f, an_len_t = 4800.f;

// ---------------------------------------------------------------- smear tank
#define CL_LINES 6
#define CL_N 8192
#define CL_MASK (CL_N - 1)
static float cl_buf[CL_LINES][CL_N];
static int cl_w[CL_LINES];
static float cl_len[CL_LINES], cl_len_t[CL_LINES];
static float cl_lp[CL_LINES];
// tap ratios inside the tank (first tap = reference pitch)
static const float CL_R[CL_LINES] = {1.f, 1.37f, 1.83f, 2.41f, 3.13f, 3.97f};

// ---------------------------------------------------------------- diffusers
#define AN_AP_N 2048
#define AN_AP_MASK (AN_AP_N - 1)
typedef struct { float b[2][AN_AP_N]; int w; float len[2]; } APB;
#define AN_NDIFF 4
static APB ap[AN_NDIFF];
static const float AP_MS[AN_NDIFF] = {3.1f, 5.3f, 8.9f, 13.7f};

// ---------------------------------------------------------------- state
static float in_lp[2], in_dc[2], damp_lp[2];
static float in_a = 0.6f, damp_a = 0.5f;
static float fb_gain = 0.f, cl_gain = 0.8f, cl_inj = 0.5f, diff_g = 0.5f;
static float mix_dry = 0.707f, mix_wet = 0.707f, out_gain = 1.f;

// ---------------------------------------------------------------- tuning
// semitone offsets from C, one row per mode (mode 0 = free, no quantise)
static const int SCALE[7][12] = {
  {0},
  {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, // chromatic
  {0, 2, 4, 5, 7, 9, 11},                 // major
  {0, 2, 3, 5, 7, 8, 10},                 // minor
  {0, 2, 4, 7, 9},                       // pentatonic
  {0, 2, 4, 6, 8, 10},                    // whole tone
  {0, 2, 3, 5, 7, 9, 10},                 // dorian
};
static const int SCALE_N[7] = {1, 12, 7, 7, 5, 6, 7};

static float quantise_hz(float f, int mode) {
  if (mode <= 0 || mode > 6) return f;
  float m = 69.f + 12.f * log2f(f * (1.f / 440.f));
  float oct = floorf(m * (1.f / 12.f));
  const int* sc = SCALE[mode];
  int n = SCALE_N[mode];
  float best = m, bd = 1e9f;
  for (int o = -1; o <= 1; o++) {
    for (int k = 0; k < n; k++) {
      float cand = (oct + (float)o) * 12.f + (float)sc[k];
      float d = fabsf(m - cand);
      if (d < bd) { bd = d; best = cand; }
    }
  }
  return 440.f * exp2f((best - 69.f) * (1.f / 12.f));
}

// ---------------------------------------------------------------- derived params
static void update_derived(void) {
  int mode = (int)(prm[P_MODE] + 0.5f);
  float drag = clampf(prm[P_DRAG], 0.f, 1.f);
  float drag_scale = 0.4f + 2.0f * drag;
  // Length: exponential 25 ms .. 800 ms
  float d0 = 0.025f * powf(32.f, clampf(prm[P_LENGTH], 0.f, 1.f));
  float r0 = 0.013f * drag_scale;
  // tuned modes quantise the pitch of the smear, which also steps Length
  float f = 1.f / (d0 * r0);
  f = clampf(f, 10.f, 12000.f);
  f = quantise_hz(f, mode);
  float d = clampf(1.f / (f * r0), 0.010f, 0.82f);

  an_len_t = d * g_sr;
  for (int k = 0; k < CL_LINES; k++) {
    float L = d * r0 * CL_R[k] * g_sr;
    if (L > (float)(CL_N - 64)) L = (float)(CL_N - 64);
    if (L < 1.f) L = 1.f;
    cl_len_t[k] = L;
  }
  cl_gain = 0.45f + 0.45f * drag;
  // keep the tank level roughly input-independent as its resonance rises
  cl_inj = 0.5f * sqrtf(1.f - cl_gain * cl_gain);
  diff_g = 0.2f + 0.6f * clampf(prm[P_DIFFUSE], 0.f, 1.f);
  float fc = 20000.f * powf(0.008f, clampf(prm[P_DAMPEN], 0.f, 1.f));
  damp_a = 1.f - expf(-TWO_PI_F * fc * g_isr);
  if (damp_a > 1.f) damp_a = 1.f;
  fb_gain = 0.9f * clampf(prm[P_REFLECT], 0.f, 1.f);
  float mix = clampf(prm[P_MIX], 0.f, 1.f);
  mix_dry = cosf(mix * PI_F * 0.5f);
  mix_wet = sinf(mix * PI_F * 0.5f);
  out_gain = prm[P_OUT];
  in_a = 1.f - expf(-TWO_PI_F * 6000.f * g_isr);
}

EXPORT(init) void init(float sr) {
  g_sr = sr;
  g_isr = 1.f / sr;
  prm[P_MODE] = 0; prm[P_LENGTH] = 0.4f; prm[P_DRAG] = 0.2f; prm[P_DIFFUSE] = 0.6f;
  prm[P_REFLECT] = 0.6f; prm[P_DAMPEN] = 0.4f; prm[P_MIX] = 0.5f; prm[P_OUT] = 1.f;
  for (int c = 0; c < 2; c++) {
    for (int i = 0; i < AN_N; i++) an_buf[c][i] = 0.f;
    in_lp[c] = in_dc[c] = damp_lp[c] = 0.f;
  }
  an_w = 0;
  for (int k = 0; k < CL_LINES; k++) {
    for (int i = 0; i < CL_N; i++) cl_buf[k][i] = 0.f;
    cl_w[k] = 0; cl_lp[k] = 0.f;
  }
  for (int k = 0; k < AN_NDIFF; k++) {
    for (int c = 0; c < 2; c++) for (int i = 0; i < AN_AP_N; i++) ap[k].b[c][i] = 0.f;
    ap[k].w = 0;
    ap[k].len[0] = AP_MS[k] * 0.001f * g_sr;
    ap[k].len[1] = ap[k].len[0] * 1.13f;
  }
  update_derived();
  an_len = an_len_t;
  for (int k = 0; k < CL_LINES; k++) cl_len[k] = cl_len_t[k];
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
  update_derived();
}

// ---------------------------------------------------------------- smear tank
static inline void cluster_tick(float inL, float inR, float* oL, float* oR) {
  float y[CL_LINES], sum = 0.f;
  for (int k = 0; k < CL_LINES; k++) {
    y[k] = rdl(cl_buf[k], CL_MASK, cl_w[k], cl_len[k] + 2.f);
    sum += y[k];
  }
  // Householder reflector keeps the tank orthogonal, then the decay gain
  float hk = 2.f / (float)CL_LINES;
  for (int k = 0; k < CL_LINES; k++) {
    float z = y[k] - hk * sum;
    cl_lp[k] += damp_a * (z - cl_lp[k]);
    z = flush(cl_lp[k]) * cl_gain;
    z += (k & 1 ? inR : inL) * ((k & 2) ? -1.f : 1.f) * cl_inj;
    cl_buf[k][cl_w[k]] = softclip(z);
    cl_w[k] = (cl_w[k] + 1) & CL_MASK;
  }
  *oL = (y[0] - y[2] + y[4]) * 0.5f;
  *oR = (y[1] - y[3] + y[5]) * 0.5f;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  for (int i = 0; i < n; i++) {
    an_len += (an_len_t - an_len) * 0.0005f;
    for (int k = 0; k < CL_LINES; k++) cl_len[k] += (cl_len_t[k] - cl_len[k]) * 0.0005f;

    float xL = IN[0][i], xR = IN[1][i];
    // PT2399-ish input bandwidth + DC block
    in_lp[0] += in_a * (xL - in_lp[0]);
    in_lp[1] += in_a * (xR - in_lp[1]);
    in_dc[0] += 0.0005f * (in_lp[0] - in_dc[0]);
    in_dc[1] += 0.0005f * (in_lp[1] - in_dc[1]);
    float dL = in_lp[0] - in_dc[0];
    float dR = in_lp[1] - in_dc[1];

    // input diffusion
    for (int k = 0; k < AN_NDIFF; k++) {
      float zl = rdl(ap[k].b[0], AN_AP_MASK, ap[k].w, ap[k].len[0]);
      float zr = rdl(ap[k].b[1], AN_AP_MASK, ap[k].w, ap[k].len[1]);
      float vl = dL - diff_g * zl, vr = dR - diff_g * zr;
      ap[k].b[0][ap[k].w] = flush(vl);
      ap[k].b[1][ap[k].w] = flush(vr);
      dL = zl + diff_g * vl;
      dR = zr + diff_g * vr;
      ap[k].w = (ap[k].w + 1) & AN_AP_MASK;
    }

    // read the long delay, damp, feed back into the smear tank
    float mL = rdl(an_buf[0], AN_MASK, an_w, an_len + 2.f);
    float mR = rdl(an_buf[1], AN_MASK, an_w, an_len + 2.f);
    damp_lp[0] += damp_a * (mL - damp_lp[0]);
    damp_lp[1] += damp_a * (mR - damp_lp[1]);

    float clL, clR;
    cluster_tick(dL + damp_lp[0] * fb_gain, dR + damp_lp[1] * fb_gain, &clL, &clR);

    an_buf[0][an_w] = softclip(clL * 0.9f);
    an_buf[1][an_w] = softclip(clR * 0.9f);
    an_w = (an_w + 1) & AN_MASK;

    float wetL = damp_lp[0] * 2.2f;
    float wetR = damp_lp[1] * 2.2f;
    OUT[0][i] = limiter((xL * mix_dry + wetL * mix_wet) * out_gain);
    OUT[1][i] = limiter((xR * mix_dry + wetR * mix_wet) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
