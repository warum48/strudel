// DUBECHO - tempo-synced stereo echo with HP/LP and saturation inside the loop.
#include "common.h"
enum { P_TIME, P_FB, P_HP, P_LP, P_DRIVE, P_WOBBLE, P_PING, P_MIX, P_TEMPO, P_BPM, P_COUNT };
static float prm[P_COUNT];
#define DL (1 << 19)
static float dl[2][DL], lp[2], hp[2], cur, wph;
static int wi;
EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < DL; i++) dl[0][i] = dl[1][i] = 0.f;
  lp[0] = lp[1] = hp[0] = hp[1] = cur = wph = 0.f; wi = 0;
}
EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
STD_EXPORTS(P_COUNT)
EXPORT(process) void process(int n) {
  static const float BEATS[6] = {.25f, .5f, .75f, 1.f, 1.5f, 2.f};
  if (n > MAXB) n = MAXB;
  float tgt = BEATS[(int)clampf(prm[P_TIME] + .5f, 0, 5)] * 60.f / clampf(prm[P_BPM], 40, 300) * g_sr;
  if (cur < 1.f) cur = tgt;
  float glide = smooth_coef(.12f);
  float kl = 1.f - expf(-TWO_PI_F * prm[P_LP] * g_isr), kh = 1.f - expf(-TWO_PI_F * prm[P_HP] * g_isr);
  float drv = 1.f + prm[P_DRIVE] * 3.f, mix = prm[P_MIX];
  int ping = prm[P_PING] > .5f;
  for (int i = 0; i < n; i++) {
    cur += (tgt - cur) * glide;                // tape-like time changes
    wph += .7f * g_isr; wph -= (int)wph;
    float d = clampf(cur + fast_sin2pi(wph) * prm[P_WOBBLE] * .003f * g_sr, 2.f, DL - 4.f);
    float rp = (float)wi - d + (float)DL;
    int r = (int)rp; float fr = rp - r, y[2];
    for (int ch = 0; ch < 2; ch++) {
      float t = lerpf(dl[ch][r & (DL - 1)], dl[ch][(r + 1) & (DL - 1)], fr);
      lp[ch] = flush(lp[ch] + (t - lp[ch]) * kl);
      hp[ch] = flush(hp[ch] + (lp[ch] - hp[ch]) * kh);
      y[ch] = lp[ch] - hp[ch];
    }
    float mono = (IN[0][i] + IN[1][i]) * .5f;
    for (int ch = 0; ch < 2; ch++) {
      float src = ping ? (ch ? 0.f : mono) : IN[ch][i];
      float back = y[ping ? ch ^ 1 : ch] * prm[P_FB];
      dl[ch][wi] = softclip((src + back) * drv) / drv;
      OUT[ch][i] = limiter(IN[ch][i] + y[ch] * mix);
    }
    wi = (wi + 1) & (DL - 1);
  }
}
