// ENVELOPE FILTER - Moog-style ladder low-pass driven by the input envelope.
// In the spirit of the MF-101: the louder the input, the further the filter
// opens (auto-wah), with a resonant 4-pole ladder and input drive.
//   Cutoff        base cutoff
//   Env           how far the envelope opens the filter (up to 4 octaves)
//   Attack / Release  envelope follower speed
//   Resonance     ladder feedback
//   Drive         input saturation
//   Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

enum { P_CUT, P_ENV, P_ATT, P_REL, P_RES, P_DRIVE, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

static float env;
static float z[4][2];

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_CUT] = 400.f; prm[P_ENV] = 0.6f; prm[P_ATT] = 0.01f; prm[P_REL] = 0.15f;
  prm[P_RES] = 0.3f; prm[P_DRIVE] = 0.2f; prm[P_MIX] = 0.8f; prm[P_OUT] = 1.f;
  env = 0.f;
  for (int s = 0; s < 4; s++) z[s][0] = z[s][1] = 0.f;
  g_rng = 0x9e3779b9u;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  const float cut = clampf(prm[P_CUT], 50.f, 8000.f);
  const float envAmt = clampf(prm[P_ENV], 0.f, 1.f);
  const float att_a = 1.f - expf(-g_isr / clampf(prm[P_ATT], 0.0005f, 1.f));
  const float rel_a = 1.f - expf(-g_isr / clampf(prm[P_REL], 0.002f, 2.f));
  const float k = clampf(prm[P_RES], 0.f, 0.95f) * 4.f;
  const float drive = 1.f + clampf(prm[P_DRIVE], 0.f, 1.f) * 4.f;
  const float dcomp = 1.f / (1.f + (drive - 1.f) * 0.35f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = prm[P_OUT];

  for (int i = 0; i < n; i++) {
    const float inL = IN[0][i], inR = IN[1][i];
    const float peak = fmaxf(fabsf(inL), fabsf(inR));
    env += (peak > env ? att_a : rel_a) * (peak - env);
    const float e = fminf(1.f, env * 2.f);
    const float fc = clampf(cut * exp2f(e * envAmt * 6.f), 30.f, 0.45f * g_sr);
    float g = 1.f - expf(-TWO_PI_F * fc * g_isr);
    if (g > 0.92f) g = 0.92f;

    float wet[2];
    for (int ch = 0; ch < 2; ch++) {
      float x = (ch ? inR : inL) * drive;
      x = softclip(x) * dcomp;
      x = softclip(x - k * z[3][ch]);
      for (int s = 0; s < 4; s++) {
        float in = s ? z[s - 1][ch] : x;
        z[s][ch] = flush(z[s][ch] + g * (in - z[s][ch]));
      }
      wet[ch] = z[3][ch];
    }

    OUT[0][i] = limiter((inL * (1.f - mix) + wet[0] * mix * 5.f) * out_gain);
    OUT[1][i] = limiter((inR * (1.f - mix) + wet[1] * mix * 5.f) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
