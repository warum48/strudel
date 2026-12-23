// BEADS - granular delay in the spirit of Mutable Instruments Beads.
//
// Records its stereo input into a 2 s buffer and replays it as overlapping
// grains: read position, grain size, pitch, density, window shape, stereo
// spread, feedback, freeze and three grain tap modes. Simplified scheduling
// (no 8-tap modes, reverb, or quality switching); the grain cloud and the
// delay-line character are the point.

#include "common.h"

enum {
  P_POSITION, P_SIZE, P_PITCH, P_DENSITY, P_SHAPE, P_SPREAD,
  P_FEEDBACK, P_FREEZE, P_TAP, P_MIX, P_OUT_GAIN, P_IN_GAIN, P_COUNT,
};
static float prm[P_COUNT];

#define BUF_LEN 96000
#define MAX_GRAINS 12
static float buf[2][BUF_LEN];
static int write_idx;

typedef struct { int active; float read; float inc; float pan; int age; int len; } Grain;
static Grain grains[MAX_GRAINS];
static float next_grain;

static inline float read_buf(int ch, float pos) {
  while (pos < 0.f) pos += BUF_LEN;
  int i0 = (int)pos;
  i0 %= BUF_LEN;
  int i1 = (i0 + 1) % BUF_LEN;
  float f = pos - floorf(pos);
  return buf[ch][i0] + (buf[ch][i1] - buf[ch][i0]) * f;
}

static inline float grain_window(float t, float shape) {
  if (t < 0.f) t = 0.f;
  if (t > 1.f) t = 1.f;
  float hann = 0.5f - 0.5f * cosf(TWO_PI_F * t);
  float tri = 1.f - fabsf(2.f * t - 1.f);
  return hann + (tri - hann) * shape;
}

static void spawn(int tap) {
  Grain* g = 0;
  for (int i = 0; i < MAX_GRAINS; i++) if (!grains[i].active) { g = &grains[i]; break; }
  if (!g) return;
  float size = clampf(prm[P_SIZE], 0, 1);
  g->len = (int)((0.02f + size * 0.48f) * g_sr);
  if (g->len < 32) g->len = 32;
  float ratio = semi2ratio(clampf(prm[P_PITCH], -24, 24));
  g->inc = tap == 2 ? -ratio : ratio;
  g->age = 0;
  float jitter = tap == 1 ? rng_bi() * 0.12f : 0.f;
  float delay = clampf(prm[P_POSITION] + jitter, 0.f, 0.98f);
  float span = (float)(BUF_LEN - g->len - 256);
  g->read = (float)write_idx - 128.f - delay * span;
  g->pan = clampf(rng_bi() * prm[P_SPREAD], -1.f, 1.f);
  if (tap != 1) g->pan = ((g - grains) & 1) ? prm[P_SPREAD] : -prm[P_SPREAD];
  g->active = 1;
}

EXPORT(init) void init(float sr) {
  g_sr = sr;
  g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_POSITION] = 0.2f; prm[P_SIZE] = 0.35f; prm[P_PITCH] = 0;
  prm[P_DENSITY] = 0.6f; prm[P_SHAPE] = 0.2f; prm[P_SPREAD] = 0.3f;
  prm[P_FEEDBACK] = 0.15f; prm[P_FREEZE] = 0; prm[P_TAP] = 0;
  prm[P_MIX] = 0.4f; prm[P_OUT_GAIN] = 0.9f; prm[P_IN_GAIN] = 1.f;
  for (int ch = 0; ch < 2; ch++)
    for (int i = 0; i < BUF_LEN; i++) buf[ch][i] = 0.f;
  for (int i = 0; i < MAX_GRAINS; i++) grains[i].active = 0;
  write_idx = 0;
  next_grain = 0.f;
  g_rng = 0x1234567u;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id >= 0 && id < P_COUNT) prm[id] = v;
}

EXPORT(active_grains) int active_grains(void) {
  int n = 0;
  for (int i = 0; i < MAX_GRAINS; i++) n += grains[i].active;
  return n;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  const int tap = (int)(prm[P_TAP] + 0.5f);
  const int freeze = prm[P_FREEZE] > 0.5f;
  const float fb = clampf(prm[P_FEEDBACK], 0.f, 0.98f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float in_gain = clampf(prm[P_IN_GAIN], 0.f, 2.f);
  const float out_gain = clampf(prm[P_OUT_GAIN], 0.f, 1.5f);
  const float density = clampf(prm[P_DENSITY], 0.f, 1.f);
  const float shape = clampf(prm[P_SHAPE], 0.f, 1.f);
  const float interval = g_sr / (2.f + density * density * 120.f);

  for (int i = 0; i < n; i++) {
    const float inL = IN[0][i];
    const float inR = IN[1][i];

    float wetL = 0.f, wetR = 0.f;
    for (int g = 0; g < MAX_GRAINS; g++) {
      Grain* gr = &grains[g];
      if (!gr->active) continue;
      float t = (float)gr->age / (float)gr->len;
      float w = grain_window(t, shape);
      float l = read_buf(0, gr->read);
      float r = read_buf(1, gr->read);
      float panL = sqrtf(0.5f * (1.f - gr->pan));
      float panR = sqrtf(0.5f * (1.f + gr->pan));
      wetL += l * w * panL;
      wetR += r * w * panR;
      gr->read += gr->inc;
      if (++gr->age >= gr->len) gr->active = 0;
    }
    wetL *= 0.5f;
    wetR *= 0.5f;

    if (!freeze) {
      buf[0][write_idx] = softclip(inL * in_gain + wetL * fb);
      buf[1][write_idx] = softclip(inR * in_gain + wetR * fb);
    }
    write_idx = (write_idx + 1) % BUF_LEN;

    next_grain -= 1.f;
    if (next_grain <= 0.f) {
      spawn(tap);
      next_grain = interval;
    }

    OUT[0][i] = limiter((inL * (1.f - mix) + wetL * mix) * out_gain);
    OUT[1][i] = limiter((inR * (1.f - mix) + wetR * mix) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
