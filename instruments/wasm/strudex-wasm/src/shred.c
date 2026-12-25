// NOISE SHREDDER - noise-first micro-glitch effect (crackle / shred / wall).
// Free-running at audio rate (no beat grid): Poisson impulse bursts, random
// read-head tears in a live stereo ring, sample-and-hold decimation, dropout
// gates, resonant bandpass tilt and a short chaotic feedback loop.
//   Mode       crackle = impulse static; shred = torn buffer + clicks; wall = dense feedback noise
//   Density    impulses per second (~15..5000)
//   Grain      burst length (0.1..12 ms)
//   Chaos      read-head jump rate and dropout frequency
//   Tone       resonant bandpass center (300 Hz..12 kHz)
//   Crush      sample-and-hold + bit decimation
//   Feedback   short 0.5..20 ms chaotic feedback loop
//   Drive / Mix / Out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

#define RING_N 16384
#define RING_MASK (RING_N - 1)
#define FB_N 4096
#define FB_MASK (FB_N - 1)

enum {
  P_MODE, P_DENSITY, P_GRAIN, P_CHAOS, P_TONE, P_CRUSH, P_FEEDBACK, P_DRIVE, P_MIX, P_OUT,
  P_COUNT
};
static float prm[P_COUNT];

static float ring[2][RING_N];
static float fb[2][FB_N];
static int w, rd[2], fw[2];

static int cl_left[2];
static float cl_amp[2], cl_env[2], cl_decay[2], cl_tone[2];

static int hold_left[2], drop_left[2], decim_left[2];
static float hold_val[2];

static float bp[2], lp[2];
static float dc_x[2], dc_y[2];

static int fb_mod_left;
static float fb_mod_val;

static float s_dens, s_grain, s_chaos, s_tone, s_crush, s_fb, s_drive, s_mix, s_out;
static int running;

static float clampi_f(int x, int a, int b) {
  return (float)(x < a ? a : (x > b ? b : x));
}

static void sync_smoothed(int id) {
  if (running) return;
  switch (id) {
    case P_DENSITY:  s_dens = prm[id]; break;
    case P_GRAIN:    s_grain = prm[id]; break;
    case P_CHAOS:    s_chaos = prm[id]; break;
    case P_TONE:     s_tone = prm[id]; break;
    case P_CRUSH:    s_crush = prm[id]; break;
    case P_FEEDBACK: s_fb = prm[id]; break;
    case P_DRIVE:    s_drive = prm[id]; break;
    case P_MIX:      s_mix = prm[id]; break;
    case P_OUT:      s_out = prm[id]; break;
    default: break;
  }
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  prm[P_MODE] = 1.f; prm[P_DENSITY] = 0.65f; prm[P_GRAIN] = 0.35f;
  prm[P_CHAOS] = 0.6f; prm[P_TONE] = 0.35f; prm[P_CRUSH] = 0.35f;
  prm[P_FEEDBACK] = 0.35f; prm[P_DRIVE] = 0.3f; prm[P_MIX] = 0.8f;
  prm[P_OUT] = 0.7f;
  for (int c = 0; c < 2; c++) {
    cl_left[c] = 0; cl_amp[c] = 0.f; cl_env[c] = 0.f; cl_decay[c] = 0.f; cl_tone[c] = 0.f;
    hold_left[c] = 0; drop_left[c] = 0; decim_left[c] = 0; hold_val[c] = 0.f;
    bp[c] = lp[c] = dc_x[c] = dc_y[c] = 0.f;
    rd[c] = 0; fw[c] = 0;
  }
  w = 0;
  fb_mod_left = 0; fb_mod_val = 0.5f;
  running = 0;
  g_rng = 0x9e3779b9u;
  for (int i = 0; i < P_COUNT; i++) sync_smoothed(i);
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
  sync_smoothed(id);
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  running = 1;

  const int mode = (int)(prm[P_MODE] + 0.5f);
  const float dens = clampf(prm[P_DENSITY], 0.f, 1.f);
  const float grain = clampf(prm[P_GRAIN], 0.f, 1.f);
  const float chaos = clampf(prm[P_CHAOS], 0.f, 1.f);
  const float crush = clampf(prm[P_CRUSH], 0.f, 1.f);
  const float tone = clampf(prm[P_TONE], 0.f, 1.f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = clampf(prm[P_OUT], 0.f, 1.5f);

  const float burst_samples = (0.1f + grain * 11.9f) * 0.001f * g_sr;
  const float click_rate = 15.f * exp2f(dens * 8.4f);
  const float click_prob = clampf(click_rate * g_isr *
    (mode == 0 ? 1.f : (mode == 1 ? 0.25f : 0.5f)), 0.f, 0.25f);
  const float bed_amp = (0.010f + 0.030f * dens) *
    (mode == 0 ? 0.45f : (mode == 1 ? 0.35f : 2.0f));
  const float tear_amt = (mode == 0) ? 0.f : (mode == 1 ? 1.f : 0.85f);
  const float jump_prob = clampf(8.f * exp2f(chaos * 7.f) * g_isr, 0.f, 0.1f);
  const float drop_prob = clampf(2.f * exp2f(chaos * 6.f) * g_isr, 0.f, 0.1f);
  const int hold_n = 1 + (int)(exp2f(crush * 6.f));
  const float levels = exp2f(8.f - crush * 6.f);
  const float fc = clampf(220.f * exp2f(tone * 5.6f), 150.f, 0.20f * g_sr);
  const float g_svf = 2.f * sinf(PI_F * fc * g_isr);
  const float damp = clampf(0.35f + (1.f - chaos) * 0.9f, 0.25f, 1.4f);
  const float fb_knob = clampf(prm[P_FEEDBACK], 0.f, 1.f);
  const float fb_gain = (mode == 2) ? (0.30f + 0.35f * fb_knob)
    : (mode == 1 ? (0.15f + 0.40f * fb_knob) : 0.08f * fb_knob);
  const float drive = 1.f + clampf(prm[P_DRIVE], 0.f, 1.f) * 5.f;
  const float dcomp = 1.f / (1.f + clampf(prm[P_DRIVE], 0.f, 1.f) * 1.4f);
  const float sa = smooth_coef(0.003f);

  for (int i = 0; i < n; i++) {
    const float inL = IN[0][i], inR = IN[1][i];
    ring[0][w] = inL; ring[1][w] = inR;
    w = (w + 1) & RING_MASK;

    if (mix <= 0.0001f) {
      OUT[0][i] = inL * out_gain;
      OUT[1][i] = inR * out_gain;
      continue;
    }

    s_dens += sa * (dens - s_dens);
    s_grain += sa * (grain - s_grain);
    s_chaos += sa * (chaos - s_chaos);
    s_tone += sa * (tone - s_tone);
    s_crush += sa * (crush - s_crush);
    s_fb += sa * (clampf(prm[P_FEEDBACK], 0.f, 1.f) - s_fb);
    s_drive += sa * (clampf(prm[P_DRIVE], 0.f, 1.f) - s_drive);
    s_mix += sa * (mix - s_mix);
    s_out += sa * (out_gain - s_out);

    // Poisson crackle impulses: short decaying noise bursts
    for (int ch = 0; ch < 2; ch++) {
      if (rng_f() < click_prob * (0.6f + 0.4f * s_dens)) {
        cl_left[ch] = 1 + (int)(rng_f() * (0.1f + s_grain * 11.9f) * 0.001f * g_sr);
        cl_amp[ch] = (0.2f + 0.5f * rng_f()) * ((rng_u32() & 1u) ? 1.f : -1.f);
        cl_env[ch] = 1.f;
        cl_decay[ch] = expf(-1.f / fmaxf(1.f, cl_left[ch] * 0.35f));
        cl_tone[ch] = rng_bi();
      }
    }

    if (tear_amt > 0.f && rng_f() < jump_prob * (0.3f + 0.7f * s_chaos)) {
      const int off = (int)(rng_f() * (float)(RING_N / 2));
      rd[0] = (w - 1 - off) & RING_MASK;
      rd[1] = (rd[0] + (int)(rng_f() * 64.f)) & RING_MASK;
    }

    if (--fb_mod_left <= 0) {
      fb_mod_left = 1 + (int)(rng_f() * 0.0015f * g_sr);
      fb_mod_val = rng_f();
    }
    const int dly = (int)clampi_f(24 + (int)(fb_mod_val * (0.02f * g_sr - 24.f)),
                                  24, FB_N - 2);

    for (int ch = 0; ch < 2; ch++) {
      const float dry_src = ch ? inR : inL;
      const float noise_bed = rng_bi() * bed_amp;

      float cr = 0.f;
      if (cl_left[ch] > 0) {
        cl_left[ch]--;
        cl_env[ch] *= cl_decay[ch];
        cr = cl_amp[ch] * cl_env[ch] * (0.5f * cl_tone[ch] + 0.5f * rng_bi());
      }

      float torn = 0.f;
      if (tear_amt > 0.f) {
        if (drop_left[ch] > 0) {
          drop_left[ch]--;
          torn = 0.f;
        } else {
          if (rng_f() < drop_prob * (0.3f + 0.7f * s_chaos))
            drop_left[ch] = 1 + (int)(rng_f() * 0.003f * g_sr);
          if (--decim_left[ch] <= 0) {
            decim_left[ch] = hold_n;
            // Tear a mix of live input history and internal noise fuel, so the
            // shredding has material even with a silent input.
            hold_val[ch] = ring[ch][rd[ch]] * 1.1f + rng_bi() * 0.45f;
          }
          torn = floorf(hold_val[ch] * levels + 0.5f) / levels;
          rd[ch] = (rd[ch] + 1) & RING_MASK;
        }
      }

      float src;
      if (mode == 0) src = cr * 1.1f + noise_bed + dry_src * 0.20f;
      else if (mode == 1) src = torn * tear_amt * 0.75f + cr * 0.15f
        + noise_bed * 0.5f + dry_src * 0.15f * tear_amt;
      else src = torn * 0.85f + cr * 0.35f + noise_bed * 0.8f + dry_src * 0.25f;

      // Chamberlin resonant bandpass + a touch of high-pass for crisp edges
      float hp = src - lp[ch] - damp * bp[ch];
      bp[ch] = clampf(bp[ch] + g_svf * hp, -8.f, 8.f);
      lp[ch] = clampf(lp[ch] + g_svf * bp[ch], -8.f, 8.f);
      const float colored = bp[ch] * 1.5f + hp * 0.3f;

      const int fr = (fw[ch] - dly) & FB_MASK;
      const float fv = fb[ch][fr];
      fb[ch][fw[ch]] = clampf(colored + fv * fb_gain, -4.f, 4.f);
      fw[ch] = (fw[ch] + 1) & FB_MASK;

      const float wet_in = colored + fv * fb_gain * 0.85f;
      const float dv = 1.f + s_drive * 5.f;
      const float dc = 1.f / (1.f + s_drive * 1.4f);
      const float sat = softclip(wet_in * dv) * dc * 1.0f;
      dc_y[ch] = sat - dc_x[ch] + 0.995f * dc_y[ch];
      dc_x[ch] = sat;

      OUT[ch][i] = limiter((dry_src * (1.f - s_mix) + dc_y[ch] * s_mix) * s_out);
    }
  }
}

STD_EXPORTS(P_COUNT)
