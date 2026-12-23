// PHASE 12 - twelve-stage analog-style phaser (stereo effect).
// In the spirit of the Moogerfooger MF-103: a long 6/12-stage allpass chain,
// feedback resonance, input drive and a sweepable LFO.
//   Rate / Depth  LFO speed and sweep range
//   Mode          6 or 12 allpass stages
//   Feedback      resonance of the chain
//   Drive         input saturation / warmth
//   Shape         sine or triangle sweep
//   Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "phaser_core.h"

enum { P_RATE, P_MODE, P_DEPTH, P_FEEDBACK, P_DRIVE, P_SHAPE, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

static PhAP ap[PH_MAX_STAGES][2];
static float fb_l, fb_r;
static float lfo_ph;

static inline float tri01(float ph) {
  ph -= floorf(ph);
  return 1.f - fabsf(2.f * ph - 1.f);
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_RATE] = 0.35f; prm[P_MODE] = 1.f; prm[P_DEPTH] = 0.7f; prm[P_FEEDBACK] = 0.35f;
  prm[P_DRIVE] = 0.25f; prm[P_SHAPE] = 0.f; prm[P_MIX] = 0.5f; prm[P_OUT] = 1.f;
  for (int s = 0; s < PH_MAX_STAGES; s++) for (int c = 0; c < 2; c++) ap[s][c].x1 = ap[s][c].y1 = 0.f;
  fb_l = fb_r = 0.f; lfo_ph = 0.f;
  g_rng = 0x2545f491u;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  const float rate = clampf(prm[P_RATE], 0.02f, 10.f);
  const int stages = prm[P_MODE] >= 0.5f ? 12 : 6;
  const float depth = clampf(prm[P_DEPTH], 0.f, 1.f);
  const float fb = clampf(prm[P_FEEDBACK], 0.f, 0.95f);
  const float drive = clampf(prm[P_DRIVE], 0.f, 1.f);
  const int tri = prm[P_SHAPE] >= 0.5f;
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = prm[P_OUT];
  const float dry = cosf(mix * PI_F * 0.5f);
  const float wet = sinf(mix * PI_F * 0.5f);
  const float span = 1.f + 4.5f * depth;
  const float dg = 1.f + drive * 5.f;
  const float dcomp = 1.f / (1.f + drive * 1.5f);

  for (int i = 0; i < n; i++) {
    lfo_ph += rate * g_isr; if (lfo_ph >= 1.f) lfo_ph -= 1.f;
    float phR = lfo_ph + 0.25f; if (phR >= 1.f) phR -= 1.f;
    float uL = tri ? tri01(lfo_ph) : ph_lfo(lfo_ph);
    float uR = tri ? tri01(phR) : ph_lfo(phR);
    float aL = ph_coef(120.f * exp2f(uL * span));
    float aR = ph_coef(120.f * exp2f(uR * span));

    const float inL = IN[0][i], inR = IN[1][i];
    float xL = softclip(inL * dg) * dcomp + fb_l * fb;
    float xR = softclip(inR * dg) * dcomp + fb_r * fb;
    for (int s = 0; s < stages; s++) {
      xL = ph_ap(&ap[s][0], xL, aL);
      xR = ph_ap(&ap[s][1], xR, aR);
    }
    fb_l = softclip(xL * 0.8f);
    fb_r = softclip(xR * 0.8f);

    OUT[0][i] = limiter((inL * dry + xL * wet) * out_gain);
    OUT[1][i] = limiter((inR * dry + xR * wet) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
