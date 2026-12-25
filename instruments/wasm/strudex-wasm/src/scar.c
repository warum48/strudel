// DATA SCAR - digital fault engine in the spirit of Alva Noto / Pan Sonic.
// Stochastic clinical micro-events (sine data blips, sub pressure, resonant
// scars, electrical bursts, buffer stutters, dropouts, staircase bit faults)
// plus a continuous fault bus over the live input. Cold, minimal, high dynamic
// contrast, free-running (no beat grid), deterministic RNG on reset.
//   Palette   data / voltage / fault / all
//   Events    rate, length, scatter, register, amp
//   Fault bus tear, decim, dropouts, feedback, drive, tone, space, dust
//   Master    dry/wet, out gain
// Own implementation, freestanding C, static memory, no malloc.
#include "common.h"

#define RING_N 16384
#define RING_MASK (RING_N - 1)
#define FB_N 4096
#define FB_MASK (FB_N - 1)
#define EV_N 8

enum {
  P_PALETTE, P_RATE, P_LENGTH, P_SCATTER, P_REGISTER, P_AMP, P_TEAR, P_DECIM,
  P_DROP, P_FEEDBACK, P_DRIVE, P_TONE, P_SPACE, P_DENSITY, P_MIX, P_OUT,
  P_WAVE, P_LFO_RATE, P_LFO_SHAPE, P_LFO_DEPTH, P_LFO_STEPS, P_COUNT
};
static float prm[P_COUNT];

typedef struct {
  int type, left, total, hold_i, wave;
  float f0, f1, amp, ph, pan, bp, lp, hold_v;
} Ev;

static float ring[2][RING_N];
static float fb[2][FB_N];
static int w, rd[2], fw[2];
static Ev ev[EV_N];
static int ev_next;
static float ev_acc;

static int jump_left, stut_rep, stut_period, stut_pos, stut_start;
static int hold_left[2], drop_left[2];
static float hold_val[2];
static float hp_z[2], lp_z[2], wet_lp[2], dc_x[2], dc_y[2];
static int fb_mod_left;
static float fb_mod_val;

static float s_rate, s_length, s_wave, s_scatter, s_register, s_amp, s_tear, s_decim;
static float s_drop, s_feedback, s_drive, s_tone, s_space, s_density, s_mix, s_out;
static float s_lfo_rate, s_lfo_depth, s_lfo_steps, lfo_ph, lfo_mod;
static int running;

static void sync_smoothed(int id) {
  if (running) return;
  switch (id) {
    case P_RATE:     s_rate = prm[id]; break;
    case P_LENGTH:   s_length = prm[id]; break;
    case P_WAVE:       s_wave = prm[id]; break;
    case P_LFO_RATE:   s_lfo_rate = prm[id]; break;
    case P_LFO_DEPTH:  s_lfo_depth = prm[id]; break;
    case P_LFO_STEPS:  s_lfo_steps = prm[id]; break;
    case P_SCATTER:  s_scatter = prm[id]; break;
    case P_REGISTER: s_register = prm[id]; break;
    case P_AMP:      s_amp = prm[id]; break;
    case P_TEAR:     s_tear = prm[id]; break;
    case P_DECIM:    s_decim = prm[id]; break;
    case P_DROP:     s_drop = prm[id]; break;
    case P_FEEDBACK: s_feedback = prm[id]; break;
    case P_DRIVE:    s_drive = prm[id]; break;
    case P_TONE:     s_tone = prm[id]; break;
    case P_SPACE:    s_space = prm[id]; break;
    case P_DENSITY:  s_density = prm[id]; break;
    case P_MIX:      s_mix = prm[id]; break;
    case P_OUT:      s_out = prm[id]; break;
    default: break;
  }
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  prm[P_PALETTE] = 3.f; prm[P_RATE] = 0.35f; prm[P_LENGTH] = 0.55f;
  prm[P_WAVE] = 0.4f;
  prm[P_SCATTER] = 0.6f; prm[P_REGISTER] = 0.45f; prm[P_AMP] = 0.5f;
  prm[P_TEAR] = 0.4f; prm[P_DECIM] = 0.3f; prm[P_DROP] = 0.25f;
  prm[P_FEEDBACK] = 0.3f; prm[P_DRIVE] = 0.35f; prm[P_TONE] = 0.55f;
  prm[P_SPACE] = 0.3f; prm[P_DENSITY] = 0.5f; prm[P_MIX] = 0.7f;
  prm[P_OUT] = 0.65f; prm[P_LFO_RATE] = 0.45f; prm[P_LFO_SHAPE] = 1.f;
  prm[P_LFO_DEPTH] = 0.25f; prm[P_LFO_STEPS] = 0.35f;
  for (int c = 0; c < 2; c++) {
    rd[c] = 0; fw[c] = 0;
    hold_left[c] = 0; drop_left[c] = 0; hold_val[c] = 0.f;
    hp_z[c] = lp_z[c] = wet_lp[c] = dc_x[c] = dc_y[c] = 0.f;
  }
  for (int k = 0; k < EV_N; k++) {
    ev[k].type = 0; ev[k].left = 0; ev[k].total = 1; ev[k].hold_i = 0; ev[k].wave = 0;
    ev[k].f0 = ev[k].f1 = ev[k].amp = ev[k].ph = ev[k].pan = 0.f;
    ev[k].bp = ev[k].lp = ev[k].hold_v = 0.f;
  }
  w = 0; ev_next = 0; ev_acc = 0.f; lfo_ph = 0.f; lfo_mod = 0.f;
  jump_left = 0; stut_rep = 0; stut_period = 1; stut_pos = 0; stut_start = 0;
  fb_mod_left = 0; fb_mod_val = 0.5f;
  running = 0;
  g_rng = 0xd1b54a32u;
  for (int i = 0; i < P_COUNT; i++) sync_smoothed(i);
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id < 0 || id >= P_COUNT) return;
  prm[id] = v;
  sync_smoothed(id);
}

static void spawn_event(int palette, float dur_s, float reg_hz) {
  // 0 data blip, 1 sub pressure, 2 resonant scar, 3 burst,
  // 4 stutter trigger, 5 dropout trigger, 6 staircase bit fault
  static const int pal_data[3] = { 0, 5, 6 };
  static const int pal_volt[4] = { 1, 1, 1, 3 };
  static const int pal_fault[4] = { 2, 2, 4, 6 };
  static const int pal_all[7] = { 0, 1, 2, 3, 4, 5, 6 };
  const int *pool = pal_all;
  int n = 7;
  if (palette == 0) { pool = pal_data; n = 3; }
  else if (palette == 1) { pool = pal_volt; n = 4; }
  else if (palette == 2) { pool = pal_fault; n = 4; }

  Ev *e = &ev[ev_next];
  ev_next = (ev_next + 1) % EV_N;
  e->type = pool[(int)(rng_f() * (float)n)];
  e->wave = (e->type != 4 && e->type != 5) && (rng_f() < s_wave);
  const float spread = 0.15f + s_scatter * 2.0f;
  const float f = clampf(reg_hz * exp2f(rng_bi() * spread), 25.f, 14000.f);
  e->f0 = (e->type == 1) ? clampf(f * 0.06f, 32.f, 140.f)
        : (e->type == 0) ? clampf(f * 1.4f, 180.f, 14000.f)
        : clampf(f, 120.f, 10000.f);
  e->f1 = clampf(e->f0 * exp2f(rng_bi() * (0.5f + s_scatter * 3.f)), 80.f, 14000.f);
  e->pan = rng_bi() * s_space;
  e->ph = rng_f();
  e->bp = e->lp = e->hold_v = 0.f;
  e->hold_i = 0;
  float scale = 1.f;
  if (e->type == 0) scale = 0.15f;         // data dot / short sine chunk
  else if (e->type == 1) scale = 1.0f;     // sub pressure wave
  else if (e->type == 2) scale = 0.65f;    // resonant scar / sweep
  else if (e->type == 3) scale = 0.85f;    // electrical burst wave
  else if (e->type == 4 || e->type == 5) scale = 0.004f; // instant trigger
  else scale = 0.35f;                      // staircase bit fault
  if (e->wave) scale *= (3.0f + s_length * 5.0f);
  e->total = (int)clampf(dur_s * g_sr * scale * (0.5f + s_scatter * rng_f()),
                         1.f, 0.8f * g_sr);
  e->left = e->total;
  e->amp = (0.35f + 0.65f * rng_f()) * (rng_u32() & 1u ? 1.f : -1.f)
    * (e->type == 1 ? 1.6f : (e->type == 3 ? 0.5f : 1.f));

  if (e->type == 4) {
    stut_period = 1 + (int)(rng_f() * (0.008f + s_length * 0.04f) * g_sr);
    stut_rep = 2 + (int)(rng_f() * 5.f);
    stut_pos = stut_period;
    stut_start = (w - 1 - (int)(rng_f() * (float)(RING_N / 2))) & RING_MASK;
  } else if (e->type == 5) {
    const int dn = 1 + (int)(rng_f() * (0.0002f + s_drop * 0.03f) * g_sr);
    drop_left[0] = dn; drop_left[1] = dn;
  }
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  if (n <= 0) return;
  running = 1;

  const int palette = (int)(prm[P_PALETTE] + 0.5f);
  const float mix = clampf(prm[P_MIX], 0.f, 1.f);
  const float out_gain = clampf(prm[P_OUT], 0.f, 1.5f);
  const float sa = smooth_coef(0.003f);
  const float dur_s = 0.001f * exp2f(s_length * 10.f); // 1 ms..1 s
  const float reg_hz = 40.f * exp2f(s_register * 8.f);  // 40..10240 Hz
  const float eps = 0.3f * exp2f(s_rate * 13.3f);       // 0.3..3000 events/s
  const float ev_gain = s_amp * 1.5f;
  const int hold_n = 1 + (int)(exp2f(s_decim * 6.f));
  const float levels = exp2f(8.f - s_decim * 6.f);
  const float tear_amt = s_tear * (palette == 2 ? 1.4f : 1.f);
  const float jump_prob = clampf(tear_amt * 2000.f * g_isr, 0.f, 0.15f);
  const float drop_prob = clampf(s_drop * 300.f * g_isr, 0.f, 0.15f);
  const float dust_amp = 0.06f * s_density * (palette == 0 ? 1.3f : 1.f);
  const float hp_fc = clampf(25.f * exp2f(s_tone * 9.5f) *
    (palette == 0 ? 2.0f : (palette == 1 ? 0.45f : 1.f)), 20.f, 0.20f * g_sr);
  const float lp_a = (palette == 1) ? (1.f - expf(-TWO_PI_F * 700.f * g_isr)) : 1.f;
  const float wet_fc = clampf(120.f * exp2f(s_tone * 8.f), 80.f, 0.22f * g_sr);
  const float wet_a = 1.f - expf(-TWO_PI_F * wet_fc * g_isr);
  const float fb_gain = s_feedback * (palette == 1 ? 0.86f : 0.78f);
  const int lfo_shape = (int)(prm[P_LFO_SHAPE] + 0.5f);
  const int lfo_steps = 2 + (int)(s_lfo_steps * 14.f);
  const float lfo_hz = 0.05f * exp2f(s_lfo_rate * 12.f); // 0.05..205 Hz

  for (int i = 0; i < n; i++) {
    const float inL = IN[0][i], inR = IN[1][i];
    ring[0][w] = inL; ring[1][w] = inR;
    w = (w + 1) & RING_MASK;

    if (mix <= 0.0001f) {
      OUT[0][i] = inL * out_gain;
      OUT[1][i] = inR * out_gain;
      continue;
    }

    s_rate += sa * (clampf(prm[P_RATE], 0.f, 1.f) - s_rate);
    s_length += sa * (clampf(prm[P_LENGTH], 0.f, 1.f) - s_length);
    s_wave += sa * (clampf(prm[P_WAVE], 0.f, 1.f) - s_wave);
    s_scatter += sa * (clampf(prm[P_SCATTER], 0.f, 1.f) - s_scatter);
    s_register += sa * (clampf(prm[P_REGISTER], 0.f, 1.f) - s_register);
    s_amp += sa * (clampf(prm[P_AMP], 0.f, 1.f) - s_amp);
    s_tear += sa * (clampf(prm[P_TEAR], 0.f, 1.f) - s_tear);
    s_decim += sa * (clampf(prm[P_DECIM], 0.f, 1.f) - s_decim);
    s_drop += sa * (clampf(prm[P_DROP], 0.f, 1.f) - s_drop);
    s_feedback += sa * (clampf(prm[P_FEEDBACK], 0.f, 1.f) - s_feedback);
    s_drive += sa * (clampf(prm[P_DRIVE], 0.f, 1.f) - s_drive);
    s_tone += sa * (clampf(prm[P_TONE], 0.f, 1.f) - s_tone);
    s_space += sa * (clampf(prm[P_SPACE], 0.f, 1.f) - s_space);
    s_density += sa * (clampf(prm[P_DENSITY], 0.f, 1.f) - s_density);
    s_mix += sa * (mix - s_mix);
    s_out += sa * (out_gain - s_out);
    s_lfo_rate += sa * (clampf(prm[P_LFO_RATE], 0.f, 1.f) - s_lfo_rate);
    s_lfo_depth += sa * (clampf(prm[P_LFO_DEPTH], 0.f, 1.f) - s_lfo_depth);
    s_lfo_steps += sa * (clampf(prm[P_LFO_STEPS], 0.f, 1.f) - s_lfo_steps);

    lfo_ph += lfo_hz * g_isr;
    if (lfo_ph >= 1.f) lfo_ph -= floorf(lfo_ph);
    float lfo;
    if (lfo_shape == 0) lfo = fast_sin2pi(lfo_ph);
    else if (lfo_shape == 1)
      lfo = fast_sin2pi(floorf(lfo_ph * (float)lfo_steps) / (float)lfo_steps);
    else if (lfo_shape == 2) lfo = 2.f * lfo_ph - 1.f;
    else lfo = 1.f - 4.f * fabsf(lfo_ph - 0.5f);
    lfo_mod = lfo * s_lfo_depth;

    ev_acc = fminf(ev_acc + eps * g_isr, 4.f);
    while (ev_acc >= 1.f) {
      ev_acc -= 1.f;
      spawn_event(palette, dur_s, reg_hz);
    }

    if (tear_amt > 0.f && --jump_left <= 0) {
      jump_left = 1 + (int)(rng_f() * 0.003f * g_sr);
      if (rng_f() < jump_prob * 0.05f + tear_amt * 0.15f) {
        const int off = (int)(rng_f() * (float)(RING_N / 2));
        rd[0] = (w - 1 - off) & RING_MASK;
        rd[1] = (rd[0] + (int)(rng_f() * 128.f)) & RING_MASK;
      }
    }

    if (--fb_mod_left <= 0) {
      fb_mod_left = 1 + (int)(rng_f() * 0.004f * g_sr);
      fb_mod_val = rng_f();
    }
    const int dly = (int)clampf(10 + (int)(fb_mod_val * (0.025f * g_sr - 10.f)),
                                10.f, (float)(FB_N - 2));

    float evL = 0.f, evR = 0.f;
    for (int k = 0; k < EV_N; k++) {
      Ev *e = &ev[k];
      if (e->left <= 0) continue;
      e->left--;
      const float u = 1.f - (float)e->left / (float)e->total;
      float env;
      if (e->wave) {
        const float atk_u = fminf(0.15f, 0.002f * g_sr / fmaxf(1.f, (float)e->total));
        const float rel_u = fminf(0.25f, 0.02f * g_sr / fmaxf(1.f, (float)e->total));
        const float a = u < atk_u ? u / fmaxf(atk_u, 1e-4f) : 1.f;
        const float r = u > 1.f - rel_u ? (1.f - u) / fmaxf(rel_u, 1e-4f) : 1.f;
        env = a * r * (0.35f + 0.65f * expf(-u * 1.5f));
      } else env = expf(-u * 4.5f) * (1.f - u);
      float s = 0.f;
      if (e->type == 0 || e->type == 1) {
        const float f_now = (e->wave
          ? (e->f0 + (e->f1 - e->f0) * u)
          : e->f0 * (e->type == 0 ? (1.f - 0.25f * u) : 1.f)) * exp2f(lfo_mod * 2.f);
        e->ph += f_now * g_isr;
        float osc = fast_sin2pi(e->ph);
        s = (e->type == 1 ? softclip(osc * 2.4f) : osc) * env;
      } else if (e->type == 2 || e->type == 3) {
        const float fc = clampf((e->f0 + (e->f1 - e->f0) * u) * exp2f(lfo_mod * 2.f),
                                80.f, 0.22f * g_sr);
        const float gs = 2.f * sinf(PI_F * fc * g_isr);
        const float damp = (e->type == 2) ? 0.16f : 0.65f;
        const float hpn = rng_bi() - e->lp - damp * e->bp;
        e->bp = clampf(e->bp + gs * hpn, -6.f, 6.f);
        e->lp = clampf(e->lp + gs * e->bp, -6.f, 6.f);
        s = (e->bp * 1.3f + hpn * 0.2f) * env;
      } else if (e->type == 6) {
        const int step = (1 + (int)(exp2f(s_decim * 5.f))) * (e->wave ? 8 : 1);
        if (--e->hold_i <= 0) {
          e->hold_i = step;
          e->hold_v = floorf(rng_bi() * (1.f + s_decim * 7.f) + 0.5f) / (1.f + s_decim * 7.f);
        }
        s = e->hold_v * env;
      }
      const float gL = 0.7f * (1.f - e->pan * 0.5f);
      const float gR = 0.7f * (1.f + e->pan * 0.5f);
      evL += s * e->amp * gL;
      evR += s * e->amp * gR;
    }

    for (int ch = 0; ch < 2; ch++) {
      const float dry_src = ch ? inR : inL;
      float torn = ring[ch][rd[ch]];
      rd[ch] = (rd[ch] + 1) & RING_MASK;
      if (stut_rep > 0) {
        if (--stut_pos <= 0) {
          stut_pos = stut_period > 1 ? stut_period - 1 : 1;
          stut_period = (int)(stut_period * 0.72f) + 1;
          if (--stut_rep <= 0) stut_pos = 0;
        }
        torn = ring[ch][(stut_start + stut_pos) & RING_MASK];
      }
      torn *= tear_amt;

      if (--hold_left[ch] <= 0) {
        hold_left[ch] = hold_n;
        hold_val[ch] = torn + rng_bi() * dust_amp;
      }
      const float stepped = floorf(hold_val[ch] * levels + 0.5f) / levels;

      float x = stepped;
      if (palette == 1) {
        lp_z[ch] += lp_a * (x - lp_z[ch]);
        x = lp_z[ch];
      }
      if (drop_left[ch] > 0) {
        drop_left[ch]--;
        x = 0.f;
      } else if (rng_f() < drop_prob) {
        drop_left[ch] = 1 + (int)(rng_f() * (0.0002f + s_drop * 0.03f) * g_sr);
        x = 0.f;
      }

      // High-pass tilt + DC block (LFO sweeps the tilt)
      const float hp_a_mod = 1.f - expf(-TWO_PI_F *
        clampf(hp_fc * exp2f(lfo_mod * 2.f), 20.f, 0.20f * g_sr) * g_isr);
      hp_z[ch] = hp_a_mod * (x - hp_z[ch]) + hp_z[ch];
      const float hp = x - hp_z[ch];
      const int dly_mod = (int)clampf((float)dly * (1.f + lfo_mod * 0.8f),
                                      10.f, (float)(FB_N - 2));
      const int fr = (fw[ch] - dly_mod) & FB_MASK;
      const float fv = fb[ch][fr];
      fb[ch][fw[ch]] = clampf(hp + fv * fb_gain, -4.f, 4.f);
      fw[ch] = (fw[ch] + 1) & FB_MASK;

      const float dv = 1.f + s_drive * 6.f;
      const float dc = 1.f / (1.f + s_drive * 1.5f);
      const float wet_in = hp + fv * fb_gain * 0.85f;
      const float sat = softclip(wet_in * dv) * dc * 1.15f;
      dc_y[ch] = sat - dc_x[ch] + 0.995f * dc_y[ch];
      dc_x[ch] = sat;

      const float ev = ch ? evR : evL;
      wet_lp[ch] += wet_a * ((dc_y[ch] + ev * ev_gain) - wet_lp[ch]);
      const float gated = drop_left[ch] > 0 ? 0.f : wet_lp[ch];
      OUT[ch][i] = limiter((dry_src * (1.f - s_mix) + gated * s_mix) * s_out);
    }
  }
}

STD_EXPORTS(P_COUNT)
