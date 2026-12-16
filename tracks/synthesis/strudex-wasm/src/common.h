// Shared helpers for the Strudex WASM modules. Freestanding-style C, no malloc,
// no imports: every module is a self-contained .wasm (reactor, libm linked in).
#pragma once
#include <stdint.h>
#include <math.h>

#define EXPORT(n) __attribute__((export_name(#n)))
#define MAXB 512
#define PI_F 3.14159265358979f
#define TWO_PI_F 6.28318530717959f

static float g_sr = 48000.f;
static float g_isr = 1.f / 48000.f;

// audio/control buffers shared with the host (JS copies in/out of these)
static float IN[2][MAXB];
static float OUT[2][MAXB];
static float MOD[4][MAXB]; // optional audio-rate parameter modulation, per module

static uint32_t g_rng = 0x1234567u;
static inline uint32_t rng_u32(void) {
  g_rng ^= g_rng << 13; g_rng ^= g_rng >> 17; g_rng ^= g_rng << 5; return g_rng;
}
static inline float rng_f(void) { return (float)(rng_u32() >> 8) * (1.0f / 16777216.0f); }
static inline float rng_bi(void) { return rng_f() * 2.f - 1.f; }

static inline float clampf(float x, float a, float b) { return x < a ? a : (x > b ? b : x); }
static inline float lerpf(float a, float b, float t) { return a + (b - a) * t; }
static inline float semi2ratio(float s) { return exp2f(s * (1.f / 12.f)); }
static inline float flush(float x) { return (fabsf(x) < 1e-20f) ? 0.f : x; }
// cheap tanh-like soft clipper, bounded to +-1
static inline float softclip(float x) {
  if (x > 3.f) return 1.f;
  if (x < -3.f) return -1.f;
  return x * (27.f + x * x) / (27.f + 9.f * x * x);
}
// one-pole smoothing coefficient for a time constant in seconds
static inline float smooth_coef(float seconds) { return 1.f - expf(-g_isr / fmaxf(seconds, 1e-5f)); }

// transparent below 0.8, smooth knee up to 1.0 (output safety limiter)
static inline float limiter(float x) {
  float a = fabsf(x);
  if (a < 0.8f) return x;
  float e = (a - 0.8f) * 5.f;
  float y = 0.8f + 0.2f * (e / (1.f + e));
  return x < 0.f ? -y : y;
}

static inline float fast_sin2pi(float ph) { // ph in turns, any value
  ph -= floorf(ph);
  return sinf(TWO_PI_F * ph);
}

#define STD_EXPORTS(NPARAMS)                                                         \
  EXPORT(in_ptr) float* in_ptr(int ch) { return IN[ch & 1]; }                        \
  EXPORT(out_ptr) float* out_ptr(int ch) { return OUT[ch & 1]; }                     \
  EXPORT(mod_ptr) float* mod_ptr(int k) { return MOD[k & 3]; }                       \
  EXPORT(max_block) int max_block(void) { return MAXB; }                             \
  EXPORT(param_count) int param_count(void) { return NPARAMS; }
