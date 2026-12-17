// STRUDEX SHIMMER - pitch-shifting reverb (stereo effect), six models on one FDN tank.
// Own implementation.
//   0 classic    tank output -> pitch shifter -> back into the tank (octave cascade)
//   1 dual       two shifted voices in the loop (pitch + pitch 2)
//   2 pre-shift  input is mixed with a shifted copy before the tank (no cascade)
//   3 post-shift shifted voices added on top of the finished tail (not fed back)
//   4 granular   grain cloud (random pitch around pitch +- spread) in the loop
//   5 swell      classic loop, tank only hears the input after a slow ramp
// Loop safety: tone / low-cut filters, a loop level limiter and a soft clipper.
#include "reverb_core.h"

enum {
  P_MODE, P_DECAY, P_SIZE, P_PRED, P_DIFF, P_DAMP, P_SHIM, P_PITCH, P_PITCH2, P_DETUNE, P_GRAIN,
  P_TONE, P_LOWCUT, P_MOD, P_FREEZE, P_DUCK, P_WIDTH, P_MIX, P_OUT, P_SPREAD, P_COUNT
};
static float prm[P_COUNT];

static PS psL1, psR1, psL2, psR2;
static OnePole tnL1, tnL2, tnR1, tnR2, hpL, hpR, hpL2, hpR2;
static EnvF fb_ef, duck_ef, swell_ef;
static float swell_g = 0.f;
static float fbL_s = 0.f, fbR_s = 0.f;
static float agc_g = 1.f;

// granular shifter ring + grains
#define GR_N (1 << 16)
#define GR_MASK (GR_N - 1)
#define NGR 12
static float gr_buf[2][GR_N];
static int64_t gr_w = 0;
typedef struct { int on; double pos; float inc, ph, dph, amp; } Gr;
static Gr grs[NGR];
static float gr_acc = 0.f;
static inline float gr_rd(const float* b, double pos) {
  int64_t i = (int64_t)floor(pos);
  float t = (float)(pos - (double)i);
  float y0 = b[(i - 1) & GR_MASK], y1 = b[i & GR_MASK], y2 = b[(i + 1) & GR_MASK], y3 = b[(i + 2) & GR_MASK];
  float c1 = 0.5f * (y2 - y0), c2 = y0 - 2.5f * y1 + 2.f * y2 - 0.5f * y3, c3 = 0.5f * (y3 - y0) + 1.5f * (y1 - y2);
  return ((c3 * t + c2) * t + c1) * t + y1;
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_DECAY] = 6.f; prm[P_SIZE] = 1.f; prm[P_DIFF] = 0.75f; prm[P_DAMP] = 0.45f; prm[P_SHIM] = 0.4f;
  prm[P_PITCH] = 12.f; prm[P_PITCH2] = 7.f; prm[P_DETUNE] = 8.f; prm[P_GRAIN] = 0.5f; prm[P_TONE] = 7000.f;
  prm[P_LOWCUT] = 150.f; prm[P_MOD] = 0.4f; prm[P_WIDTH] = 1.f; prm[P_MIX] = 0.4f; prm[P_OUT] = 1.f;
  fdn_clear(); diff_init(); pd_clear();
  ps_init(&psL1); ps_init(&psR1); ps_init(&psL2); ps_init(&psR2);
  tnL1.z = tnL2.z = tnR1.z = tnR2.z = hpL.z = hpR.z = hpL2.z = hpR2.z = 0.f;
  fb_ef.e = duck_ef.e = swell_ef.e = 0.f; swell_g = 0.f; fbL_s = fbR_s = 0.f; agc_g = 1.f;
  for (int c = 0; c < 2; c++) for (int i = 0; i < GR_N; i++) gr_buf[c][i] = 0.f;
  gr_w = 0; gr_acc = 0.f; for (int i = 0; i < NGR; i++) grs[i].on = 0;
  g_rng = 0x2b992ddfu;
}
EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
EXPORT(get_loop) float get_loop(void) { return fb_ef.e; }
STD_EXPORTS(P_COUNT)

static const float LEVEL_K = 2.3f, LEVEL_P = 0.36f;

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int mode = (int)(prm[P_MODE] + 0.5f); if (mode < 0) mode = 0; if (mode > 5) mode = 5;
  int freeze = prm[P_FREEZE] >= 0.5f;
  float t60 = clampf(prm[P_DECAY], 0.1f, 120.f);
  float size = clampf(prm[P_SIZE], 0.25f, 3.f);
  fdn_set(1.3f * size, t60, prm[P_DAMP], 1.f, prm[P_MOD], 0.4f, freeze);
  float diffg = 0.3f + 0.45f * clampf(prm[P_DIFF], 0.f, 1.f);
  float shim = clampf(prm[P_SHIM], 0.f, 1.f);
  float win = (0.02f + 0.18f * clampf(prm[P_GRAIN], 0.f, 1.f)) * g_sr;
  float det_up = exp2f(prm[P_DETUNE] / 1200.f), det_dn = 1.f / det_up;
  float r1 = semi2ratio(prm[P_PITCH]), r2 = semi2ratio(prm[P_PITCH2]);
  int has2 = fabsf(prm[P_PITCH2]) > 0.01f;
  float tone_a = coef_hz(prm[P_TONE]);
  float lc_a = coef_hz(prm[P_LOWCUT]); int lc_on = prm[P_LOWCUT] > 51.f;
  float spread = clampf(prm[P_SPREAD], 0.f, 1.f);
  float mix = clampf(prm[P_MIX], 0.f, 1.f);
  float gd = mix_gain_dry(mix), gw = mix_gain_wet(mix);
  float duck = clampf(prm[P_DUCK], 0.f, 1.f);
  float width = clampf(prm[P_WIDTH], 0.f, 2.f);
  float pred = clampf(prm[P_PRED], 0.f, 250.f) * 0.001f;
  float outg = prm[P_OUT];
  float trim = LEVEL_K * powf(fmaxf(t60, 0.35f), -LEVEL_P);
  float swell_att = 1.f - expf(-g_isr / (0.03f + spread * spread * 3.f));
  float duck_att = coef_hz(150.f), duck_rel = coef_hz(2.f);
  float fb_att = coef_hz(40.f), fb_rel = coef_hz(4.f);
  float grain_L = (0.02f + 0.18f * clampf(prm[P_GRAIN], 0.f, 1.f)) * g_sr;
  float gr_rate = 30.f;

  for (int i = 0; i < n; i++) {
    float inL = IN[0][i], inR = IN[1][i];
    float xl, xr;
    pd_tick(inL, inR, pred, &xl, &xr);
    if (mode == 5) {
      float e = env_run(&swell_ef, 0.5f * (fabsf(inL) + fabsf(inR)), coef_hz(200.f), coef_hz(0.8f));
      float tgt = fminf(1.f, e * 20.f);
      swell_g += (tgt - swell_g) * (tgt > swell_g ? swell_att : coef_hz(4.f));
      xl *= swell_g; xr *= swell_g;
    }
    if (mode == 2) {
      float aL = ps_run(&psL1, xl, r1 * det_up, win), aR = ps_run(&psR1, xr, r1 * det_dn, win);
      if (has2) { aL = 0.6f * (aL + ps_run(&psL2, xl, r2 * det_up, win)); aR = 0.6f * (aR + ps_run(&psR2, xr, r2 * det_dn, win)); }
      xl += shim * aL; xr += shim * aR;
    }
    float dl, dr;
    diff_tick(xl, xr, diffg, &dl, &dr);
    float tl, tr;
    fdn_tick4(dl * 0.5f, dr * 0.5f, fbL_s, fbR_s, &tl, &tr);

    // ---- loop path (modes 0, 1, 4, 5) and the post-shift voices (mode 3)
    float sigL = 0.f, sigR = 0.f;
    if (mode == 0 || mode == 1 || mode == 5) {
      sigL = ps_run(&psL1, tl, r1 * det_up, win); sigR = ps_run(&psR1, tr, r1 * det_dn, win);
      if (mode == 1 && has2) {
        sigL = 0.6f * (sigL + ps_run(&psL2, tl, r2 * det_up, win));
        sigR = 0.6f * (sigR + ps_run(&psR2, tr, r2 * det_dn, win));
      }
    } else if (mode == 4) {
      gr_buf[0][gr_w & GR_MASK] = tl; gr_buf[1][gr_w & GR_MASK] = tr; gr_w++;
      gr_acc += gr_rate * g_isr;
      while (gr_acc >= 1.f) {
        gr_acc -= 1.f;
        for (int k = 0; k < NGR; k++) if (!grs[k].on) {
          float semis = prm[P_PITCH];
          if (has2 && rng_f() < 0.5f) semis = prm[P_PITCH2];
          semis += (rng_f() * 2.f - 1.f) * spread * 12.f;
          float inc = semi2ratio(semis);
          float L = grain_L;
          float back = L * fmaxf(1.f, inc) + 64.f;
          grs[k].pos = (double)(gr_w - (int64_t)back); grs[k].inc = inc; grs[k].ph = 0.f; grs[k].dph = 1.f / L; grs[k].amp = 1.f; grs[k].on = 1;
          break;
        }
      }
      float sl = 0.f, sr = 0.f, w2 = 0.f;
      for (int k = 0; k < NGR; k++) {
        if (!grs[k].on) continue;
        float p = grs[k].ph, u = (p < 0.5f ? p : 1.f - p) * 2.f, w = u * u * (3.f - 2.f * u);
        sl += gr_rd(gr_buf[0], grs[k].pos) * w; sr += gr_rd(gr_buf[1], grs[k].pos) * w; w2 += w * w;
        grs[k].pos += grs[k].inc; grs[k].ph += grs[k].dph; if (grs[k].ph >= 1.f) grs[k].on = 0;
      }
      float nrm = 1.f / sqrtf(fmaxf(1.f, w2));
      sigL = sl * nrm * 0.9f; sigR = sr * nrm * 0.9f;
    }
    if (mode != 2 && mode != 3) {
      sigL = lp1(&tnL1, sigL, tone_a); sigL = lp1(&tnL2, sigL, tone_a);
      sigR = lp1(&tnR1, sigR, tone_a); sigR = lp1(&tnR2, sigR, tone_a);
      if (lc_on) { sigL -= lp1(&hpL, sigL, lc_a); sigL -= lp1(&hpL2, sigL, lc_a); sigR -= lp1(&hpR, sigR, lc_a); sigR -= lp1(&hpR2, sigR, lc_a); }
      float e = env_run(&fb_ef, fmaxf(fabsf(sigL), fabsf(sigR)) * shim, fb_att, fb_rel);
      float agc = 1.f / fmaxf(1.f, e * 3.5f);
      agc_g += (agc - agc_g) * 0.01f;
      fbL_s = softclip(sigL * shim * 0.8f * agc_g); fbR_s = softclip(sigR * shim * 0.8f * agc_g);
    } else { fbL_s = fbR_s = 0.f; }

    float wl = tl, wr = tr;
    if (mode == 3) {
      float aL = ps_run(&psL1, tl, r1 * det_up, win), aR = ps_run(&psR1, tr, r1 * det_dn, win);
      if (has2) { aL = 0.6f * (aL + ps_run(&psL2, tl, r2 * det_up, win)); aR = 0.6f * (aR + ps_run(&psR2, tr, r2 * det_dn, win)); }
      aL = lp1(&tnL1, aL, tone_a); aL = lp1(&tnL2, aL, tone_a); aR = lp1(&tnR1, aR, tone_a); aR = lp1(&tnR2, aR, tone_a);
      wl += shim * 1.6f * aL; wr += shim * 1.6f * aR;
    }
    wl *= trim; wr *= trim;
    if (duck > 0.001f) {
      float e = env_run(&duck_ef, fmaxf(fabsf(inL), fabsf(inR)), duck_att, duck_rel);
      float g = 1.f - duck * fminf(1.f, e * 5.f);
      wl *= g; wr *= g;
    }
    float m = 0.5f * (wl + wr), s = 0.5f * (wl - wr) * width;
    wl = m + s; wr = m - s;
    OUT[0][i] = limiter((inL * gd + wl * gw) * outg);
    OUT[1][i] = limiter((inR * gd + wr * gw) * outg);
  }
}
