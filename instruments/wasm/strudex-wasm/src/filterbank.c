// FILTER BANK - rhythmic resonant filter bank (in the spirit of the MuRF).
// Eight band-pass resonators are opened and closed by a step sequencer, so the
// input is scanned like a formant machine instead of a plain filter sweep.
//   Rate      sequencer speed (Hz)
//   Mode      sweep / down / pulse / random / chord
//   Depth     how strongly the sequence modulates the bands
//   Resonance Q of the resonators
//   Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

enum { P_RATE, P_MODE, P_DEPTH, P_RES, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

#define NB 8
static const float BAND_HZ[NB] = {110.f, 165.f, 250.f, 380.f, 570.f, 860.f, 1300.f, 1950.f};

// TPT state-variable filters, one per band per channel.
static float ic1[2][NB], ic2[2][NB];
static float band_gain[NB];
static float seq_ph;

static inline uint32_t mix32(uint32_t x) {
  x ^= x >> 16; x *= 0x7feb352du;
  x ^= x >> 15; x *= 0x846ca68bu;
  x ^= x >> 16;
  return x;
}
static inline float h01(uint32_t a, uint32_t b) { return (float)(mix32(a ^ mix32(b)) >> 8) * (1.f / 16777216.f); }

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_RATE] = 1.f; prm[P_MODE] = 0.f; prm[P_DEPTH] = 0.8f; prm[P_RES] = 0.4f;
  prm[P_MIX] = 0.8f; prm[P_OUT] = 1.f;
  for (int c = 0; c < 2; c++) for (int b = 0; b < NB; b++) ic1[c][b] = ic2[c][b] = 0.f;
  for (int b = 0; b < NB; b++) band_gain[b] = 1.f;
  seq_ph = 0.f;
  g_rng = 0x51ed270bu;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  const float rate = clampf(prm[P_RATE], 0.02f, 12.f);
  const int mode = (int)clampf(prm[P_MODE] + 0.5f, 0.f, 4.f);
  const float depth = clampf(prm[P_DEPTH], 0.f, 1.f);
  const float q = 0.7f + clampf(prm[P_RES], 0.f, 1.f) * 14.f;
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = prm[P_OUT];
  const float smooth_a = 1.f - expf(-TWO_PI_F * 12.f * g_isr);

  float a1[NB], a2[NB], a3[NB];
  for (int b = 0; b < NB; b++) {
    float g = tanf(PI_F * clampf(BAND_HZ[b], 20.f, 0.45f * g_sr) * g_isr);
    float k = 1.f / q;
    a1[b] = 1.f / (1.f + g * (g + k));
    a2[b] = g * a1[b];
    a3[b] = g * a2[b];
  }

  for (int i = 0; i < n; i++) {
    seq_ph += rate * g_isr; if (seq_ph >= 1.f) seq_ph -= 1.f;
    const float pos = seq_ph * NB;
    const int step = (int)pos & (NB - 1);
    float target[NB];
    for (int b = 0; b < NB; b++) {
      float t;
      if (mode == 0 || mode == 1) {
        float pp = mode == 1 ? NB - pos : pos;
        t = 1.f - fabsf(pp - b);
        float t2 = 1.f - fabsf(pp - (b + NB));
        float t3 = 1.f - fabsf(pp - (b - NB));
        t = fmaxf(t, fmaxf(t2, t3));
        if (t < 0.f) t = 0.f;
      } else if (mode == 2) {
        t = b == step ? 1.f : 0.12f;
      } else if (mode == 3) {
        t = 0.1f + 0.9f * h01((uint32_t)step + 1u, (uint32_t)b + 17u);
      } else {
        t = b & 1 ? 0.55f : 1.f;
      }
      target[b] = 1.f + depth * (t - 1.f);
      band_gain[b] += smooth_a * (target[b] - band_gain[b]);
    }

    const float inL = IN[0][i], inR = IN[1][i];
    float wl = 0.f, wr = 0.f;
    for (int b = 0; b < NB; b++) {
      float v3 = inL - ic2[0][b];
      float v1 = a1[b] * ic1[0][b] + a2[b] * v3;
      float v2 = ic2[0][b] + a2[b] * ic1[0][b] + a3[b] * v3;
      ic1[0][b] = 2.f * v1 - ic1[0][b]; ic2[0][b] = 2.f * v2 - ic2[0][b];
      wl += v1 * band_gain[b];

      v3 = inR - ic2[1][b];
      v1 = a1[b] * ic1[1][b] + a2[b] * v3;
      v2 = ic2[1][b] + a2[b] * ic1[1][b] + a3[b] * v3;
      ic1[1][b] = 2.f * v1 - ic1[1][b]; ic2[1][b] = 2.f * v2 - ic2[1][b];
      wr += v1 * band_gain[b];
    }
    wl *= 1.6f; wr *= 1.6f;

    OUT[0][i] = limiter((inL * (1.f - mix) + wl * mix) * out_gain);
    OUT[1][i] = limiter((inR * (1.f - mix) + wr * mix) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
