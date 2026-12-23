// RAINBOW - polyphonic pitch mesmerizer (stereo effect).
// In the spirit of the Rainbow Machine: two pitch-shifted voices layered over
// the dry signal, with a "magic" feedback path that glides and can
// self-oscillate.
//   Pitch 1 / Pitch 2  shift of each voice in semitones
//   Primary / Secondary  level of each shifted voice
//   Tracking  shifter window: high tracks fast (grainier), low is smooth/slow
//   Tone      low pass on the shifted and feedback signal
//   Magic     feedback amount: repeats pile up into glissando / oscillation
//   Mix, Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

enum { P_PITCH1, P_PITCH2, P_PRIMARY, P_SECONDARY, P_TRACKING, P_TONE, P_MAGIC, P_MIX, P_OUT, P_COUNT };
static float prm[P_COUNT];

// fractional read from a ring buffer
static inline float rdl(const float* b, int mask, int w, float delay) {
  float rp = (float)w - delay;
  int i = (int)floorf(rp);
  float f = rp - (float)i;
  return b[i & mask] * (1.f - f) + b[(i + 1) & mask] * f;
}

// ---------------------------------------------------------------- pitch shifters
// Dual-tap delay-line shifter (same idea as the Shimmer voice): two windows
// half a cycle apart, crossfaded by a raised cosine.
#define RB_N (1 << 15)
#define RB_MASK (RB_N - 1)
typedef struct { float b[RB_N]; int w; float phi; } PSD;
static PSD p1L, p1R, p2L, p2R;

static void psd_init(PSD* p, float ph) {
  for (int i = 0; i < RB_N; i++) p->b[i] = 0.f;
  p->w = 0; p->phi = ph;
}
static inline float psd_run(PSD* p, float x, float ratio, float win) {
  p->b[p->w] = flush(x);
  p->phi += (1.f - ratio) / win;
  p->phi -= floorf(p->phi);
  float ph1 = p->phi, ph2 = p->phi + 0.5f; if (ph2 >= 1.f) ph2 -= 1.f;
  float w1 = 0.5f - 0.5f * cosf(TWO_PI_F * ph1);
  float w2 = 0.5f - 0.5f * cosf(TWO_PI_F * ph2);
  float y = rdl(p->b, RB_MASK, p->w, 2.f + ph1 * win) * w1
          + rdl(p->b, RB_MASK, p->w, 2.f + ph2 * win) * w2;
  p->w = (p->w + 1) & RB_MASK;
  return y;
}

// ---------------------------------------------------------------- state
static float fb[2], tone_lp[2], dc[2];
static float tone_a = 0.5f;
static float mix_dry = 0.3f, mix_wet = 0.9f, out_gain = 1.f;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_PITCH1] = 7.f; prm[P_PITCH2] = 12.f;
  prm[P_PRIMARY] = 0.6f; prm[P_SECONDARY] = 0.35f;
  prm[P_TRACKING] = 0.5f; prm[P_TONE] = 6000.f; prm[P_MAGIC] = 0.25f;
  prm[P_MIX] = 0.85f; prm[P_OUT] = 1.f;
  // slightly different phases per channel/voice give the shifters stereo motion
  psd_init(&p1L, 0.f); psd_init(&p1R, 0.25f);
  psd_init(&p2L, 0.5f); psd_init(&p2R, 0.75f);
  fb[0] = fb[1] = 0.f; tone_lp[0] = tone_lp[1] = 0.f; dc[0] = dc[1] = 0.f;
  g_rng = 0x51ed270bu;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  const float r1 = semi2ratio(clampf(prm[P_PITCH1], -24.f, 24.f));
  const float r2 = semi2ratio(clampf(prm[P_PITCH2], -24.f, 24.f));
  const float lv1 = clampf(prm[P_PRIMARY], 0.f, 1.f);
  const float lv2 = clampf(prm[P_SECONDARY], 0.f, 1.f);
  const float trk = clampf(prm[P_TRACKING], 0.f, 1.f);
  const float win = (0.03f + 0.12f * (1.f - trk)) * g_sr;
  const float magic = clampf(prm[P_MAGIC], 0.f, 0.98f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  mix_dry = cosf(mix * PI_F * 0.5f);
  mix_wet = sinf(mix * PI_F * 0.5f);
  out_gain = prm[P_OUT];
  tone_a = 1.f - expf(-TWO_PI_F * clampf(prm[P_TONE], 100.f, 16000.f) * g_isr);

  for (int i = 0; i < n; i++) {
    const float inL = IN[0][i], inR = IN[1][i];
    float xl = inL + fb[0] * magic;
    float xr = inR + fb[1] * magic;

    float a1 = psd_run(&p1L, xl, r1, win);
    float b1 = psd_run(&p1R, xr, r1, win);
    float a2 = psd_run(&p2L, xl, r2, win);
    float b2 = psd_run(&p2R, xr, r2, win);

    float wl = a1 * lv1 + a2 * lv2;
    float wr = b1 * lv1 + b2 * lv2;

    tone_lp[0] += tone_a * (wl - tone_lp[0]);
    tone_lp[1] += tone_a * (wr - tone_lp[1]);
    float tl = flush(tone_lp[0]), tr = flush(tone_lp[1]);
    // DC block in the feedback path so the self-oscillation does not drift
    dc[0] += 0.0005f * (tl - dc[0]); dc[1] += 0.0005f * (tr - dc[1]);
    fb[0] = softclip((tl - dc[0]) * 1.35f);
    fb[1] = softclip((tr - dc[1]) * 1.35f);

    OUT[0][i] = limiter((inL * mix_dry + wl * mix_wet) * out_gain);
    OUT[1][i] = limiter((inR * mix_dry + wr * mix_wet) * out_gain);
  }
}

STD_EXPORTS(P_COUNT)
