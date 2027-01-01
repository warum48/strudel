// AKKORD - dub chord voice: one note in, whole chord out.
// Inspired by the idea of NI Akkord, original code.
#include "common.h"
enum { P_CHORD, P_INV, P_DETUNE, P_PULSE, P_SUB, P_NOISE, P_HARM, P_HRATIO,
       P_CUT, P_RES, P_ENV, P_FDEC, P_LADDER, P_STEP, P_PUMP, P_LFO,
       P_ATT, P_DEC, P_SUS, P_REL, P_DRIVE, P_WIDTH, P_LEVEL, P_FILTER, P_SHAPER, P_COUNT };
static float prm[P_COUNT];
static const int CH[9][5] = {
  {0,3,7,99,99}, {0,3,7,10,99}, {0,3,7,10,14}, {0,5,7,10,99},
  {0,4,7,11,99}, {0,3,7,10,17}, {0,7,12,99,99},
  {0,4,7,99,99}, {0,99,99,99,99} };
#define DL 2048
static float ph[10], sph, hph, dl[2][DL], s1[2][3], s2[2][3], env, fenv, note, vel, lfo;
static int gate, stage, wi, age, nxt, rep;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < 10; i++) ph[i] = rng_f();
  for (int i = 0; i < DL; i++) dl[0][i] = dl[1][i] = 0.f;
  for (int i = 0; i < 6; i++) ((float*)s1)[i] = ((float*)s2)[i] = 0.f;
  env = fenv = sph = hph = 0.f;
  gate = stage = wi = age = nxt = rep = 0; note = 48.f; vel = 1.f;
}
EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
EXPORT(note_on) void note_on(float n, float v) {
  note = n; vel = clampf(v, 0.f, 1.f); gate = 1; stage = 0; age = 0; nxt = 0; rep = 0;
}
EXPORT(note_off) void note_off(void) { gate = 0; }
STD_EXPORTS(P_COUNT)

static inline float blep(float t, float dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1.f; }
  if (t > 1.f - dt) { t = (t - 1.f) / dt; return t * t + t + t + 1.f; }
  return 0.f;
}
static inline float saw(float t, float dt) { return 2.f * t - 1.f - blep(t, dt); }

// one TPT state-variable stage: returns low, writes band
static inline float svf(int ch, int k, float in, float g, float a1, float *bp) {
  float v1 = a1 * (s1[ch][k] + g * (in - s2[ch][k])), v2 = s2[ch][k] + g * v1;
  s1[ch][k] = flush(2.f * v1 - s1[ch][k]); s2[ch][k] = flush(2.f * v2 - s2[ch][k]);
  *bp = v1; return v2;
}
// 0 LP12, 1 LP24, 2 BP, 3 HP, 4 notch, 5 allpass phaser
static inline float filt(int t, int ch, float in, float g, float a1, float k) {
  float bp, lp = svf(ch, 0, in, g, a1, &bp);
  if (t == 1) return svf(ch, 1, lp, g, a1, &bp);
  if (t == 2) return bp * k;
  if (t == 3) return in - k * bp - lp;
  if (t == 4) return in - k * bp;
  if (t == 5) {
    float y = in - 2.f * k * bp;
    svf(ch, 1, y, g, a1, &bp); y -= 2.f * k * bp;
    svf(ch, 2, y, g, a1, &bp); y -= 2.f * k * bp;
    return .5f * (in + y);
  }
  return lp;
}
// 0 soft, 1 hard, 2 fold, 3 asym, 4 sine
static inline float shape(int t, float x) {
  if (t == 1) return clampf(x, -.8f, .8f);
  if (t == 2) { float p = x * .25f + .25f; p -= floorf(p); return 1.f - 4.f * fabsf(p - .5f); }
  if (t == 3) return x > 0.f ? softclip(x) : .6f * softclip(x * 1.8f);
  if (t == 4) return fast_sin2pi(x * .25f);
  return softclip(x);
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int c = (int)clampf(prm[P_CHORD] + .5f, 0, 8), inv = (int)(prm[P_INV] + .5f), nv = 0;
  float f[5];
  for (int k = 0; k < 5; k++) if (CH[c][k] < 99) {
    int st = CH[c][k] + (k < inv ? 12 : 0);
    f[nv++] = 440.f * semi2ratio(note - 69.f + st);
  }
  float f0 = 440.f * semi2ratio(note - 69.f);
  float det = semi2ratio(prm[P_DETUNE] * .01f), pw = prm[P_PULSE];
  float ak = smooth_coef(prm[P_ATT] / 3.f), dk = smooth_coef(prm[P_DEC] / 3.f);
  float rk = smooth_coef(prm[P_REL] / 4.f), fk = expf(-g_isr * 4.f / fmaxf(prm[P_FDEC], .01f));
  int ft = (int)(prm[P_FILTER] + .5f), sh = (int)(prm[P_SHAPER] + .5f);
  int step = (int)(fmaxf(prm[P_STEP], .02f) * g_sr);
  float norm = 0.6f / sqrtf((float)nv), res = 2.f - 1.9f * clampf(prm[P_RES], 0, 1);
  float drv = 1.f + prm[P_DRIVE] * 5.f, comp = prm[P_LEVEL] / (1.f + prm[P_DRIVE] * 1.2f);

  for (int i = 0; i < n; i++, age++) {
    if (age >= nxt && gate) {                 // envelope echo ladder
      float a = powf(prm[P_LADDER], (float)rep);
      if (a > fenv) fenv = a;
      rep++; nxt += step;
    }
    fenv *= fk;
    if (gate) {
      if (stage == 0) { env += (1.15f - env) * ak; if (env >= 1.f) stage = 1; }
      else env += (prm[P_SUS] - env) * dk;
    } else env -= env * rk;

    float x[2] = {0, 0};
    for (int k = 0; k < nv; k++) for (int u = 0; u < 2; u++) {
      int j = k * 2 + u;
      float dt = (u ? f[k] * det : f[k] / det) * g_isr;
      ph[j] += dt; ph[j] -= (int)ph[j];
      float a = saw(ph[j], dt), q = ph[j] + .5f; q -= (int)q;
      float o = a - saw(q, dt) * pw;
      float pan = .5f + ((u ? .5f : -.5f) * prm[P_WIDTH]);
      x[0] += o * (1.f - pan); x[1] += o * pan;
    }
    sph += f0 * .5f * g_isr; sph -= (int)sph;
    float low = fast_sin2pi(sph) * prm[P_SUB] * .5f;
    float nz = rng_bi() * prm[P_NOISE] * .3f;
    // moving harmonics: short delay modulated at a ratio of the root
    hph += f0 * prm[P_HRATIO] * g_isr; hph -= (int)hph;
    float d = (.0006f + .0005f * fast_sin2pi(hph) * prm[P_HARM]) * g_sr;
    lfo += .13f * g_isr; lfo -= (int)lfo;
    float oct = prm[P_ENV] * 6.f * fenv + prm[P_LFO] * 2.f * fast_sin2pi(lfo);
    float fc = clampf(prm[P_CUT] * exp2f(oct), 30.f, .45f * g_sr);
    float g = tanf(PI_F * fc * g_isr), a1 = 1.f / (1.f + g * (g + res));
    float amp = env * vel * (1.f - prm[P_PUMP] * (1.f - clampf(fenv, 0, 1)));

    for (int ch = 0; ch < 2; ch++) {
      float in = x[ch] * norm + nz;
      dl[ch][wi] = in;
      float rp = (float)wi - d * (ch ? 1.31f : 1.f) + (float)DL;
      int r = (int)rp; float fr = rp - r;
      float t = lerpf(dl[ch][r & (DL - 1)], dl[ch][(r + 1) & (DL - 1)], fr);
      in += (t - in * .5f) * prm[P_HARM];
      float y = filt(ft, ch, in, g, a1, res);
      OUT[ch][i] = limiter(shape(sh, (y + low) * drv) * amp * comp);
    }
    wi = (wi + 1) & (DL - 1);
  }
}
