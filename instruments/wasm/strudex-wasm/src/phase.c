// PHASE - classic analog-style phaser (stereo effect).
// Four, six or eight allpass stages swept by a sine LFO, with feedback for
// resonance and a stereo phase offset. In the spirit of the small 4-stage
// pedals and their bigger brothers.
//   Rate / Depth  LFO speed and sweep range
//   Feedback      resonance of the allpass chain
//   Stages        4 / 6 / 8 allpass stages
//   Width         stereo offset of the two LFOs
//   Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "phaser_core.h"

enum { P_RATE, P_DEPTH, P_FEEDBACK, P_STAGES, P_WIDTH, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

static PhAP ap[8][2];
static float fb_l, fb_r;
static float lfo_ph;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_RATE] = 0.4f; prm[P_DEPTH] = 0.6f; prm[P_FEEDBACK] = 0.2f;
  prm[P_STAGES] = 0.f; prm[P_WIDTH] = 0.6f; prm[P_MIX] = 0.5f; prm[P_OUT] = 1.f;
  for (int s = 0; s < 8; s++) for (int c = 0; c < 2; c++) ap[s][c].x1 = ap[s][c].y1 = 0.f;
  fb_l = fb_r = 0.f; lfo_ph = 0.f;
  g_rng = 0x9e3779b9u;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  const float rate = clampf(prm[P_RATE], 0.02f, 10.f);
  const float depth = clampf(prm[P_DEPTH], 0.f, 1.f);
  const float fb = clampf(prm[P_FEEDBACK], 0.f, 0.95f);
  const int stages = 4 + 2 * (int)clampf(prm[P_STAGES] + 0.5f, 0.f, 2.f);
  const float width = clampf(prm[P_WIDTH], 0.f, 1.f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = prm[P_OUT];
  const float dry = cosf(mix * PI_F * 0.5f);
  const float wet = sinf(mix * PI_F * 0.5f);
  const float span = 1.f + 4.f * depth;

  for (int i = 0; i < n; i++) {
    lfo_ph += rate * g_isr; if (lfo_ph >= 1.f) lfo_ph -= 1.f;
    float phR = lfo_ph + 0.25f * width; if (phR >= 1.f) phR -= 1.f;
    float aL = ph_coef(180.f * exp2f(ph_lfo(lfo_ph) * span));
    float aR = ph_coef(180.f * exp2f(ph_lfo(phR) * span));

    const float inL = IN[0][i], inR = IN[1][i];
    float xL = inL + fb_l * fb;
    float xR = inR + fb_r * fb;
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
