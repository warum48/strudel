// Shared phaser building blocks for phase.c and phase12.c.
// Own implementation, freestanding C, static memory, no malloc.
#pragma once
#include "common.h"

#define PH_MAX_STAGES 12

// First-order allpass stage: H(z) = (a - z^-1) / (1 - a z^-1).
typedef struct { float x1, y1; } PhAP;

static inline float ph_ap(PhAP* s, float x, float a) {
  float y = a * (x + s->y1) - s->x1;
  s->x1 = x;
  s->y1 = flush(y);
  return y;
}

// Allpass coefficient for a -90 degree phase point at hz.
static inline float ph_coef(float hz) {
  float t = tanf(PI_F * clampf(hz, 20.f, 0.45f * g_sr) * g_isr);
  return (1.f - t) / (1.f + t);
}

// Unipolar 0..1 sine LFO from a phase in turns.
static inline float ph_lfo(float ph) { return 0.5f - 0.5f * cosf(TWO_PI_F * ph); }
