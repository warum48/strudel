// AVALANCHE - stereo delay + reverb (effect).
// In the spirit of the Avalanche Run: a modulated stereo delay feeding a small
// FDN reverb.
//   Time      delay 10..2000 ms
//   Repeats   delay feedback (self-oscillates near the top)
//   Tone      low pass inside the delay loop
//   Delay mix level of the delay
//   Reverb    level of the reverb
//   Decay     reverb T60
//   Mod depth / Mod rate  delay-time modulation (tape-like wobble)
//   Width, Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

enum {
  P_TIME, P_REPEATS, P_TONE, P_DELAY_MIX, P_REVERB, P_DECAY,
  P_MODD, P_MODR, P_WIDTH, P_MIX, P_OUT, P_COUNT,
};
static float prm[P_COUNT];

// fractional read from a ring buffer
static inline float rdl(const float* b, int mask, int w, float delay) {
  float rp = (float)w - delay;
  int i = (int)floorf(rp);
  float f = rp - (float)i;
  return b[i & mask] * (1.f - f) + b[(i + 1) & mask] * f;
}

// ---------------------------------------------------------------- stereo delay
#define AV_DN (1 << 17)
#define AV_DMASK (AV_DN - 1)
static float dl_b[2][AV_DN];
static int dl_w;
static float dl_cur = 1.f;
static float dl_lp[2];

// ---------------------------------------------------------------- FDN reverb (4 lines)
#define AV_LN 4096
#define AV_LMASK (AV_LN - 1)
static float rv_b[4][AV_LN];
static int rv_w;
static float rv_lp[4];
static const float RV_MS[4] = {29.7f, 37.1f, 41.1f, 53.3f};

static float mod_ph = 0.f;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_TIME] = 375.f; prm[P_REPEATS] = 0.45f; prm[P_TONE] = 5000.f;
  prm[P_DELAY_MIX] = 0.6f; prm[P_REVERB] = 0.35f; prm[P_DECAY] = 4.f;
  prm[P_MODD] = 0.15f; prm[P_MODR] = 0.35f; prm[P_WIDTH] = 0.7f;
  prm[P_MIX] = 0.5f; prm[P_OUT] = 1.f;
  for (int c = 0; c < 2; c++) {
    for (int i = 0; i < AV_DN; i++) dl_b[c][i] = 0.f;
    dl_lp[c] = 0.f;
  }
  dl_w = 0; dl_cur = 0.375f * sr;
  for (int k = 0; k < 4; k++) {
    for (int i = 0; i < AV_LN; i++) rv_b[k][i] = 0.f;
    rv_lp[k] = 0.f;
  }
  rv_w = 0; mod_ph = 0.f;
  g_rng = 0x2545f491u;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  const float dt = clampf(prm[P_TIME], 10.f, 2000.f) * 0.001f * g_sr;
  const float repeats = clampf(prm[P_REPEATS], 0.f, 0.95f);
  const float tone_a = 1.f - expf(-TWO_PI_F * clampf(prm[P_TONE], 100.f, 16000.f) * g_isr);
  const float dmix = clampf(prm[P_DELAY_MIX], 0.f, 1.f);
  const float rev = clampf(prm[P_REVERB], 0.f, 1.f);
  const float t60 = clampf(prm[P_DECAY], 0.3f, 30.f);
  const float md = clampf(prm[P_MODD], 0.f, 1.f) * 0.003f * g_sr;
  const float mr = clampf(prm[P_MODR], 0.05f, 6.f);
  const float width = clampf(prm[P_WIDTH], 0.f, 1.f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = prm[P_OUT];
  const float wet_inj = 0.35f;
  float rv_g[4];
  for (int k = 0; k < 4; k++) {
    float L = RV_MS[k] * 0.001f * g_sr;
    rv_g[k] = powf(10.f, -3.f * L / (t60 * g_sr));
  }

  for (int i = 0; i < n; i++) {
    dl_cur += (dt - dl_cur) * 0.0005f;
    mod_ph += mr * g_isr; if (mod_ph >= 1.f) mod_ph -= 1.f;
    float mL = sinf(TWO_PI_F * mod_ph) * md;
    float mR = sinf(TWO_PI_F * (mod_ph + 0.25f)) * md;

    const float inL = IN[0][i], inR = IN[1][i];
    float tL = rdl(dl_b[0], AV_DMASK, dl_w, dl_cur + mL + 2.f);
    float tR = rdl(dl_b[1], AV_DMASK, dl_w, dl_cur + mR + 2.f);
    dl_lp[0] += tone_a * (tL - dl_lp[0]);
    dl_lp[1] += tone_a * (tR - dl_lp[1]);
    float fL = flush(dl_lp[0]), fR = flush(dl_lp[1]);
    dl_b[0][dl_w] = softclip(inL + (fL * 0.6f + fR * 0.4f) * repeats);
    dl_b[1][dl_w] = softclip(inR + (fR * 0.6f + fL * 0.4f) * repeats);
    dl_w = (dl_w + 1) & AV_DMASK;

    // 4-line FDN on the delay output
    float y[4];
    for (int k = 0; k < 4; k++) {
      y[k] = rdl(rv_b[k], AV_LMASK, rv_w, RV_MS[k] * 0.001f * g_sr + 2.f);
    }
    float a0 = y[0] + y[1], a1 = y[0] - y[1], a2 = y[2] + y[3], a3 = y[2] - y[3];
    float h0 = (a0 + a2) * 0.5f, h1 = (a1 + a3) * 0.5f, h2 = (a0 - a2) * 0.5f, h3 = (a1 - a3) * 0.5f;
    float h[4] = {h0, h1, h2, h3};
    float inj = (fL + fR) * wet_inj;
    for (int k = 0; k < 4; k++) {
      rv_lp[k] += tone_a * (h[k] - rv_lp[k]);
      rv_b[k][rv_w] = softclip(flush(rv_lp[k]) * rv_g[k] + inj);
    }
    rv_w = (rv_w + 1) & AV_LMASK;

    float revL = (h0 - h2) * 0.5f;
    float revR = (h1 - h3) * 0.5f;
    float wetL = fL * dmix + revL * rev;
    float wetR = fR * dmix + revR * rev;
    float mid = (wetL + wetR) * 0.5f, side = (wetL - wetR) * 0.5f * width;
    wetL = mid + side; wetR = mid - side;

    OUT[0][i] = limiter((inL * (1.f - mix) + wetL * mix) * out_gain);
    OUT[1][i] = limiter((inR * (1.f - mix) + wetR * mix) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
