// CHORUS - analog-style BBD chorus / vibrato (stereo effect).
// Two modulated short-delay taps per channel, quadrature stereo LFO, a warm
// input low-pass and optional feedback. In the spirit of the classic BBD
// chorus pedals.
//   Rate / Depth  LFO speed and modulation amount
//   Delay         base delay, 5..30 ms
//   Feedback      delay feedback (0 = chorus, higher = flanger-ish)
//   Mode          chorus (dry + wet) or vibrato (wet only)
//   Width         stereo offset of the LFOs
//   Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

enum { P_RATE, P_DEPTH, P_DELAY, P_FEEDBACK, P_MODE, P_WIDTH, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

static inline float rdl(const float* b, int mask, int w, float delay) {
  float rp = (float)w - delay;
  int i = (int)floorf(rp);
  float f = rp - (float)i;
  return b[i & mask] * (1.f - f) + b[(i + 1) & mask] * f;
}

#define CH_N 4096
#define CH_MASK (CH_N - 1)
static float ch_buf[2][CH_N];
static int ch_w;
static float ch_lp[2];
static float lfo_ph;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_RATE] = 0.4f; prm[P_DEPTH] = 0.5f; prm[P_DELAY] = 0.35f; prm[P_FEEDBACK] = 0.f;
  prm[P_MODE] = 0.f; prm[P_WIDTH] = 0.8f; prm[P_MIX] = 0.5f; prm[P_OUT] = 1.f;
  for (int c = 0; c < 2; c++) {
    for (int i = 0; i < CH_N; i++) ch_buf[c][i] = 0.f;
    ch_lp[c] = 0.f;
  }
  ch_w = 0; lfo_ph = 0.f;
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
  const float depth = clampf(prm[P_DEPTH], 0.f, 1.f);
  const float base = (0.005f + 0.025f * clampf(prm[P_DELAY], 0.f, 1.f)) * g_sr;
  const float modamt = depth * 0.004f * g_sr;
  const float fb = clampf(prm[P_FEEDBACK], 0.f, 0.9f);
  const int vibrato = prm[P_MODE] >= 0.5f;
  const float width = clampf(prm[P_WIDTH], 0.f, 1.f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = prm[P_OUT];
  const float dry = cosf(mix * PI_F * 0.5f);
  const float wetg = sinf(mix * PI_F * 0.5f);
  const float tone_a = 1.f - expf(-TWO_PI_F * 8000.f * g_isr);

  for (int i = 0; i < n; i++) {
    lfo_ph += rate * g_isr; if (lfo_ph >= 1.f) lfo_ph -= 1.f;
    float phL = lfo_ph;
    float phR = lfo_ph + 0.25f * width; if (phR >= 1.f) phR -= 1.f;
    float mL = sinf(TWO_PI_F * phL) * modamt;
    float mR = sinf(TWO_PI_F * phR) * modamt;
    float mL2 = sinf(TWO_PI_F * (phL + 0.5f)) * modamt;
    float mR2 = sinf(TWO_PI_F * (phR + 0.5f)) * modamt;

    const float inL = IN[0][i], inR = IN[1][i];
    ch_lp[0] += tone_a * (inL - ch_lp[0]);
    ch_lp[1] += tone_a * (inR - ch_lp[1]);

    float t1L = rdl(ch_buf[0], CH_MASK, ch_w, base + mL + 2.f);
    float t2L = rdl(ch_buf[0], CH_MASK, ch_w, base * 1.35f + mL2 + 2.f);
    float t1R = rdl(ch_buf[1], CH_MASK, ch_w, base + mR + 2.f);
    float t2R = rdl(ch_buf[1], CH_MASK, ch_w, base * 1.35f + mR2 + 2.f);
    float wL = (t1L + t2L) * 0.5f;
    float wR = (t1R + t2R) * 0.5f;

    ch_buf[0][ch_w] = softclip(flush(ch_lp[0]) + t1L * fb);
    ch_buf[1][ch_w] = softclip(flush(ch_lp[1]) + t1R * fb);
    ch_w = (ch_w + 1) & CH_MASK;

    float dL = vibrato ? 0.f : dry;
    float dR = vibrato ? 0.f : dry;
    OUT[0][i] = limiter((inL * dL + wL * wetg) * out_gain);
    OUT[1][i] = limiter((inR * dR + wR * wetg) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
