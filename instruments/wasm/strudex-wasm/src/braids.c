// STRUDEX BRAIDS - macro oscillator in the spirit of Mutable Instruments Braids.
// Own implementation (not a port of the MI firmware): 21 models, sample-accurate
// Timbre / Color (with audio-rate modulation inputs), pitch glide, ADSR with
// envelope -> timbre / color / pitch amounts, bit + rate reduction, drive.
//
// Monophonic. note_on(note, vel) / note_off() drive pitch, gate and the
// internally triggered models (pluck, kick, hat, snare, bells).
#include "common.h"

enum {
  P_MODEL, P_TIMBRE, P_COLOR, P_COARSE, P_FINE, P_FM, P_VIBD, P_VIBR, P_GLIDE, P_LEVEL,
  P_ATK, P_DEC, P_SUS, P_REL, P_VCA, P_ENVT, P_ENVC, P_ENVP, P_BITS, P_RATE, P_DRIVE, P_COUNT
};
#define NMODELS 21
static float prm[P_COUNT];

static float note_cur = 60.f, note_tgt = 60.f, vel_cur = 1.f;
static int gate = 0;
static int trig_flag = 0;
static float env = 0.f;
static int env_stage = 0; // 0 idle, 1 attack, 2 decay, 3 sustain, 4 release
static float vib_ph = 0.f;
static float dc_x1, dc_y1;
static float hold_v, rate_cnt;
static float t_since_trig = 1e9f;

static inline float midi2hz(float n) { return 440.f * exp2f((n - 69.f) * (1.f / 12.f)); }

// ------------------------------------------------------------------ bandlimiting
static inline float blep(float t, float dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1.f; }
  if (t > 1.f - dt) { t = (t - 1.f) / dt; return t * t + t + t + 1.f; }
  return 0.f;
}
static inline float wrap1(float x) { return x - floorf(x); }
static inline float saw_bl(float ph, float dt) { return 2.f * ph - 1.f - blep(ph, dt); }
static inline float pulse_bl(float ph, float dt, float pw) {
  float v = ph < pw ? 1.f : -1.f;
  v += blep(ph, dt);
  v -= blep(wrap1(ph - pw + 1.f), dt);
  return v;
}

// ------------------------------------------------------------------ filters
typedef struct { float s1, s2; } Svf;
static inline void svf_run(Svf* s, float x, float fc, float Q, float* lp, float* bp, float* hp) {
  float g = tanf(PI_F * clampf(fc, 10.f, g_sr * 0.45f) * g_isr);
  float R = 0.5f / fmaxf(Q, 0.5f);
  float h = (x - (2.f * R + g) * s->s1 - s->s2) / (1.f + 2.f * R * g + g * g);
  float b = g * h + s->s1;
  float l = g * b + s->s2;
  s->s1 = flush(g * h + b);
  s->s2 = flush(g * b + l);
  *lp = l; *bp = b; *hp = h;
}

// ------------------------------------------------------------------ state per model
static float ph0, ph1, ph2, ph3, ph4, ph5, ph6;
static float sub_ph[8];
static float fm_ratio_s = 1.f;
static float fb_y1, fb_m1;
static Svf f_a, f_b, f_c;
static float form_amp[3];
// wavetable
#define WT_N 1024
#define WT_TABLES 12
#define WT_MIPS 8
static float wt[WT_TABLES][WT_MIPS][WT_N + 1];
static float sin_tab[WT_N + 1];
static int wt_ready = 0;
// pluck
#define KS_N 16384
static float ks_buf[KS_N];
static int ks_w = 0;
static float ks_prev = 0.f;
// percussion
static float kick_ph = 0.f, kick_t = 1e9f;
static float hat_ph[6];
static float bell_ph[8];
static float noise_lp = 0.f;

static const float BELL_RATIO[8] = {0.56f, 0.92f, 1.19f, 1.71f, 2.0f, 2.74f, 3.0f, 3.76f};
static const float BELL_AMP[8] = {1.0f, 0.67f, 1.0f, 1.8f, 2.67f, 1.67f, 1.46f, 1.33f};
static const float HAT_RATIO[6] = {1.f, 1.4471f, 1.6170f, 1.9265f, 2.5028f, 2.6637f};
static const float FM_RATIOS[12] = {0.5f, 1.f, 1.5f, 2.f, 2.5f, 3.f, 4.f, 5.f, 6.f, 7.f, 8.f, 11.f};
static const float VOW_F[5][3] = {{800, 1150, 2900}, {400, 1600, 2700}, {350, 1700, 2700}, {450, 800, 2830}, {325, 700, 2530}};

static inline float sin_lookup(float ph) { // ph in turns
  ph -= floorf(ph);
  float p = ph * WT_N;
  int i = (int)p;
  float f = p - (float)i;
  return sin_tab[i] + (sin_tab[i + 1] - sin_tab[i]) * f;
}

static float tab_rand(int i) { // deterministic pseudo random 0..1
  uint32_t x = (uint32_t)(i + 1) * 2654435761u;
  x ^= x >> 15; x *= 2246822519u; x ^= x >> 13;
  return (float)(x & 0xffff) / 65535.f;
}

static float wt_amp(int t, int k) { // harmonic k (1-based) of table t
  float fk = (float)k;
  switch (t) {
    case 0: return k == 1 ? 1.f : 0.f;
    case 1: return (k & 1) ? ((((k - 1) / 2) & 1) ? -1.f : 1.f) / (fk * fk) : 0.f;
    case 2: return 1.f / fk;
    case 3: return (k & 1) ? 1.f / fk : 0.f;
    case 4: return sinf(PI_F * fk * 0.25f) / fk;
    case 5: return sinf(PI_F * fk * 0.1f) / fk;
    case 6: return k <= 6 ? (k == 1 ? 1.f : (k == 2 ? 0.7f : (k == 3 ? 0.35f : (k == 4 ? 0.5f : (k == 5 ? 0.1f : 0.25f))))) : 0.f;
    case 7: return (1.f / fk) * (1.f + 3.f * expf(-0.5f * (fk - 3.f) * (fk - 3.f)) + 2.f * expf(-0.5f * (fk - 7.f) * (fk - 7.f)));
    case 8: return (1.f / fk) * (0.3f + 4.f * expf(-0.3f * (fk - 6.f) * (fk - 6.f)));
    case 9: return powf(fk, -0.35f);
    case 10: return (k % 3 == 0) ? 0.f : 1.f / fk;
    default: return powf(fk, -1.2f) * (0.3f + 1.4f * tab_rand(k * 7 + 3));
  }
}

static void wt_init(void) {
  for (int i = 0; i <= WT_N; i++) sin_tab[i] = sinf(TWO_PI_F * (float)i / (float)WT_N);
  for (int t = 0; t < WT_TABLES; t++) {
    for (int m = 0; m < WT_MIPS; m++) {
      int hmax = 128 >> m; if (hmax < 1) hmax = 1;
      float peak = 1e-9f;
      for (int i = 0; i < WT_N; i++) {
        float acc = 0.f;
        for (int k = 1; k <= hmax; k++) {
          float a = wt_amp(t, k);
          if (a != 0.f) acc += a * sin_tab[(k * i) & (WT_N - 1)];
        }
        wt[t][m][i] = acc;
        if (fabsf(acc) > peak) peak = fabsf(acc);
      }
      for (int i = 0; i < WT_N; i++) wt[t][m][i] /= peak;
      wt[t][m][WT_N] = wt[t][m][0];
    }
  }
  wt_ready = 1;
}
static inline float wt_read(int t, int m, float ph) {
  ph -= floorf(ph);
  float p = ph * WT_N;
  int i = (int)p;
  float f = p - (float)i;
  return wt[t][m][i] + (wt[t][m][i + 1] - wt[t][m][i]) * f;
}

// ------------------------------------------------------------------ one sample of one model
static float model_tick(int md, float f, float T, float C, float envv) {
  float dt = clampf(f * g_isr, 1e-6f, 0.45f);
  float y = 0.f;
  switch (md) {
    case 0: { // CSAW: phase-warped saw with a pulse companion
      float c = clampf(0.5f + (T - 0.5f) * 0.9f, 0.05f, 0.95f);
      float p = ph0 < c ? 0.5f * ph0 / c : 0.5f + 0.5f * (ph0 - c) / (1.f - c);
      float s = 2.f * p - 1.f - blep(ph0, dt);
      float q = pulse_bl(p, dt, 0.5f);
      y = s * (1.f - C) + q * C * 0.7f;
      ph0 = wrap1(ph0 + dt);
    } break;
    case 1: { // MORPH: saw -> square -> triangle -> sine by Timbre, Color = pulse width
      float pw = 0.5f - 0.45f * C;
      float saw = saw_bl(ph0, dt), sq = pulse_bl(ph0, dt, pw), tri = 4.f * fabsf(ph0 - 0.5f) - 1.f, sn = sin_lookup(ph0 + 0.25f);
      float x = T * 3.f;
      if (x < 1.f) y = saw * (1.f - x) + sq * x;
      else if (x < 2.f) y = sq * (2.f - x) + tri * (x - 1.f);
      else y = tri * (3.f - x) + sn * (x - 2.f);
      ph0 = wrap1(ph0 + dt);
    } break;
    case 2: { // SAW + SQUARE: Timbre = pulse width, Color = balance
      float pw = 0.5f - 0.45f * T;
      y = saw_bl(ph0, dt) * (1.f - C) * 0.8f + pulse_bl(ph0, dt, pw) * C * 0.8f + saw_bl(ph0, dt) * 0.2f * C;
      ph0 = wrap1(ph0 + dt);
    } break;
    case 3: { // SINE -> folded triangle: Timbre = fold amount, Color = asymmetry
      float s = sin_lookup(ph0);
      float x = s * (1.f + T * 6.f) + (C - 0.5f) * T * 2.f;
      float z = fmodf(x + 1.f, 4.f); if (z < 0.f) z += 4.f;
      y = 1.f - fabsf(z - 2.f);
      ph0 = wrap1(ph0 + dt);
    } break;
    case 4: { // BUZZ: Poisson kernel, Timbre = brightness (partial decay r), Color = cos<->sin series
      float rmax = powf(0.001f, 1.f / fmaxf(2.f, 0.45f * g_sr / fmaxf(f, 20.f)));
      float r = 0.2f + (rmax - 0.2f) * T; if (r > rmax) r = rmax;
      float th = TWO_PI_F * ph0;
      float den = 1.f - 2.f * r * cosf(th) + r * r;
      float pc = (1.f - r * r) / den - 1.f;
      float ps = 2.f * r * sinf(th) / den;
      float a = C * PI_F * 0.5f;
      y = (cosf(a) * pc + sinf(a) * ps) * (1.f - r) * 1.5f;
      ph0 = wrap1(ph0 + dt);
    } break;
    case 5: { // SYNC: Timbre = slave ratio, Color = saw -> sine slave
      float ratio = 1.f + T * T * 7.f;
      float dts = clampf(dt * ratio, 1e-6f, 0.45f);
      y = (2.f * ph1 - 1.f) * (1.f - C) + sin_lookup(ph1) * C;
      float before = ph1;
      ph1 += dts;
      float nph0 = ph0 + dt;
      if (ph1 >= 1.f && nph0 < 1.f) ph1 -= 1.f; // free-running slave wrap (naive edge)
      if (nph0 >= 1.f) {
        nph0 -= 1.f;
        float tfrac = nph0 / dt;                 // how long ago the master wrapped (in samples)
        float pre = before + dts * (1.f - tfrac);
        pre -= floorf(pre);
        float vb = (2.f * pre - 1.f) * (1.f - C) + sin_lookup(pre) * C;
        float va = -1.f * (1.f - C);
        float J = va - vb;
        y += 0.5f * J * blep(nph0, dt);
        ph1 = dts * tfrac;
      }
      ph0 = nph0;
      y *= 0.9f;
    } break;
    case 6: { // TRIPLE SAW: Timbre/Color = detune of 2nd/3rd (semitones)
      float d1 = exp2f(T * 0.6f / 12.f), d2 = exp2f(-C * 0.6f / 12.f);
      y = (saw_bl(ph0, dt) + saw_bl(ph1, dt * d1) + saw_bl(ph2, dt * d2)) * 0.45f;
      ph0 = wrap1(ph0 + dt); ph1 = wrap1(ph1 + dt * d1); ph2 = wrap1(ph2 + dt * d2);
    } break;
    case 7: { // SAW SWARM: 7 saws, Timbre = detune, Color = outer voice level
      float spread = T * T * 1.2f;
      float acc = 0.f;
      float* ph[7] = {&ph0, &ph1, &ph2, &ph3, &ph4, &ph5, &ph6};
      for (int v = 0; v < 7; v++) {
        float off = (float)(v - 3) * (1.f / 3.f);
        float d = exp2f(off * spread / 12.f);
        float g = (v == 3) ? 1.f : (0.35f + 0.65f * C);
        acc += saw_bl(*ph[v], dt * d) * g;
        *ph[v] = wrap1(*ph[v] + dt * d);
      }
      y = acc * 0.22f;
    } break;
    case 8: { // FM: Timbre = index, Color = ratio (stepped)
      float rt = FM_RATIOS[(int)(C * 11.99f)];
      fm_ratio_s += (rt - fm_ratio_s) * 0.01f;
      float I = T * T * 8.f;
      float m = sin_lookup(ph1);
      y = sin_lookup(ph0 + I * m * 0.159155f * 2.f);
      ph0 = wrap1(ph0 + dt); ph1 = wrap1(ph1 + dt * fm_ratio_s);
    } break;
    case 9: { // FEEDBACK FM: Timbre = operator feedback, Color = modulator ratio
      float rt = FM_RATIOS[(int)(C * 11.99f)];
      fm_ratio_s += (rt - fm_ratio_s) * 0.01f;
      float m = sin_lookup(ph1 + T * 0.3f * fb_m1);
      fb_m1 = 0.5f * (m + fb_m1);
      y = sin_lookup(ph0 + 0.35f * m + T * 0.2f * fb_y1);
      fb_y1 = 0.5f * (y + fb_y1);
      ph0 = wrap1(ph0 + dt); ph1 = wrap1(ph1 + dt * fm_ratio_s);
    } break;
    case 10: { // VOWEL: Timbre = a-e-i-o-u, Color = formant shift
      float vx = T * 3.999f; int v0 = (int)vx; float vf = vx - (float)v0;
      float shift = 0.75f + 0.6f * C;
      float exc = saw_bl(ph0, dt) * 0.5f;
      float acc = 0.f, lp, bp, hp;
      float amps[3] = {1.f, 0.6f, 0.35f};
      Svf* S[3] = {&f_a, &f_b, &f_c};
      for (int k = 0; k < 3; k++) {
        float fc = lerpf(VOW_F[v0][k], VOW_F[v0 + 1][k], vf) * shift;
        svf_run(S[k], exc, fc, 8.f + (float)k * 3.f, &lp, &bp, &hp);
        acc += bp * amps[k];
      }
      y = acc * 0.9f;
      ph0 = wrap1(ph0 + dt);
    } break;
    case 11: { // WAVETABLE: Timbre = table morph, Color = phase warp
      int mip = 0; float hmax = 128.f; float allowed = 0.45f * g_sr / fmaxf(f, 20.f);
      while (mip < WT_MIPS - 1 && hmax > allowed) { mip++; hmax *= 0.5f; }
      float x = T * (float)(WT_TABLES - 1);
      int t0 = (int)x; if (t0 > WT_TABLES - 2) t0 = WT_TABLES - 2;
      float tf = x - (float)t0;
      float pw = ph0 + C * 0.45f * sinf(TWO_PI_F * ph0) * 0.159155f * 3.f;
      y = wt_read(t0, mip, pw) * (1.f - tf) + wt_read(t0 + 1, mip, pw) * tf;
      y *= 0.8f;
      ph0 = wrap1(ph0 + dt);
    } break;
    case 12: { // ADDITIVE: 24 partials, Timbre = slope, Color = even <-> odd emphasis
      float slope = 0.2f + (1.f - T) * 2.6f;
      float acc = 0.f, norm = 0.f;
      for (int k = 1; k <= 24; k++) {
        if ((float)k * f > 0.45f * g_sr) break;
        float a = powf((float)k, -slope);
        if (C > 0.5f && !(k & 1)) a *= 1.f - (C - 0.5f) * 1.9f;
        if (C < 0.5f && k > 1 && (k & 1)) a *= 1.f - (0.5f - C) * 1.9f;
        acc += a * sin_lookup(ph0 * (float)k);
        norm += a;
      }
      y = acc / fmaxf(norm, 1.f) * 1.6f;
      ph0 = wrap1(ph0 + dt);
    } break;
    case 13: { // PLUCK (Karplus-Strong): Timbre = decay, Color = brightness / pick
      float a = 0.5f + 0.5f * clampf(0.35f + 0.65f * C, 0.f, 1.f);
      float D = g_sr / fmaxf(f, 20.f) - (1.f - a);
      if (D < 4.f) D = 4.f; if (D > KS_N - 4) D = (float)(KS_N - 4);
      float rp = (float)ks_w - D; while (rp < 0.f) rp += (float)KS_N;
      int i0 = (int)rp; float fr = rp - (float)i0;
      float o = ks_buf[i0 & (KS_N - 1)] * (1.f - fr) + ks_buf[(i0 + 1) & (KS_N - 1)] * fr;
      float t60 = 0.15f * powf(50.f, T);
      float dec = powf(0.001f, 1.f / (t60 * fmaxf(f, 20.f)));
      float nv = (a * o + (1.f - a) * ks_prev) * dec;
      ks_prev = o;
      ks_buf[ks_w & (KS_N - 1)] = flush(nv);
      ks_w = (ks_w + 1) & (KS_N - 1);
      y = o;
    } break;
    case 14: { // NOISE filter: Timbre = resonance, Color = LP -> BP -> HP
      float n = rng_bi();
      float lp, bp, hp;
      svf_run(&f_a, n, f, 0.6f + T * T * 40.f, &lp, &bp, &hp);
      float x = C * 2.f;
      float w = x < 1.f ? lp * (1.f - x) + bp * x : bp * (2.f - x) + hp * (x - 1.f);
      y = w * (1.f + T * 2.f) * 0.6f;
    } break;
    case 15: { // KICK: Timbre = decay, Color = punch
      float t = kick_t;
      float decay = 0.05f + T * 0.7f;
      float drop = exp2f((C * 36.f + 6.f) / 12.f);
      float fr = f * (1.f + (drop - 1.f) * expf(-t * 40.f));
      kick_ph = wrap1(kick_ph + fr * g_isr);
      y = sin_lookup(kick_ph) * expf(-t / decay) * 1.1f + rng_bi() * expf(-t * 600.f) * 0.3f;
      kick_t += g_isr;
    } break;
    case 16: { // HAT / CYMBAL: Timbre = decay, Color = tone
      float t = kick_t;
      float decay = 0.03f + T * T * 0.9f;
      float acc = 0.f;
      for (int k = 0; k < 6; k++) {
        float fr = clampf(f * 0.8f * HAT_RATIO[k] * (1.f + C), 20.f, 0.45f * g_sr);
        hat_ph[k] = wrap1(hat_ph[k] + fr * g_isr);
        acc += hat_ph[k] < 0.5f ? 1.f : -1.f;
      }
      float lp, bp, hp;
      svf_run(&f_a, acc * 0.15f, 5000.f + C * 4000.f, 1.5f, &lp, &bp, &hp);
      y = hp * expf(-t / decay) * 4.f;
      kick_t += g_isr;
    } break;
    case 17: { // SNARE: Timbre = decay, Color = noise / tone
      float t = kick_t;
      float decay = 0.06f + T * 0.4f;
      kick_ph = wrap1(kick_ph + f * g_isr); ph1 = wrap1(ph1 + f * 1.6f * g_isr);
      float tone = (sin_lookup(kick_ph) + 0.6f * sin_lookup(ph1)) * expf(-t / (decay * 0.5f));
      float lp, bp, hp;
      svf_run(&f_a, rng_bi(), 3500.f, 1.2f, &lp, &bp, &hp);
      float nz = (bp + hp * 0.5f) * expf(-t / decay);
      y = (tone * (1.f - C) * 0.7f + nz * (0.3f + C * 0.9f)) * 1.8f;
      kick_t += g_isr;
    } break;
    case 18: { // DUST / PARTICLES: Timbre = density, Color = resonance
      float rate = 1.f + T * T * 3000.f;
      float imp = (rng_f() < rate * g_isr) ? (rng_f() * 2.f - 1.f) * 6.f : 0.f;
      float lp, bp, hp;
      svf_run(&f_a, imp, f, 2.f + C * C * 120.f, &lp, &bp, &hp);
      y = bp * 0.6f + imp * 0.05f;
    } break;
    case 19: { // BELLS: Timbre = brightness, Color = decay time
      float t = kick_t;
      float base = 0.25f + C * C * 5.f;
      float acc = 0.f;
      for (int k = 0; k < 8; k++) {
        float fr = f * BELL_RATIO[k];
        if (fr > 0.45f * g_sr) continue;
        bell_ph[k] = wrap1(bell_ph[k] + fr * g_isr);
        float a = BELL_AMP[k] * powf(BELL_RATIO[k], -2.f * (1.f - T)) ;
        acc += a * sin_lookup(bell_ph[k]) * expf(-t / (base / (1.f + 0.7f * (float)k)));
      }
      y = acc * 0.22f;
      kick_t += g_isr;
    } break;
    default: { // TOY: Timbre = bit depth, Color = rate
      float x = 2.f * ph0 - 1.f;
      float bits = 2.f + T * 10.f;
      float lv = exp2f(bits);
      x = floorf(x * lv * 0.5f + 0.5f) / (lv * 0.5f);
      float div = 1.f + C * 30.f;
      sub_ph[0] += 1.f;
      if (sub_ph[0] >= div) { sub_ph[0] -= div; sub_ph[1] = x; }
      y = sub_ph[1] * 0.6f;
      ph0 = wrap1(ph0 + dt);
    } break;
  }
  (void)envv;
  return y;
}

static const float MODEL_TRIM[NMODELS] = {0.55f, 0.55f, 0.5f, 0.7f, 0.6f, 0.45f, 0.6f, 0.6f, 0.7f, 0.65f, 1.0f,
                                           0.7f, 0.7f, 0.9f, 1.0f, 1.0f, 0.8f, 0.8f, 0.9f, 1.0f, 0.5f};

static void trigger_models(float f) {
  kick_t = 0.f; kick_ph = 0.f; t_since_trig = 0.f;
  for (int k = 0; k < 6; k++) hat_ph[k] = tab_rand(k + 11);
  for (int k = 0; k < 8; k++) bell_ph[k] = 0.f;
  ph1 = 0.f;
  // pluck excitation: noise burst through a brightness filter
  int md = (int)(prm[P_MODEL] + 0.5f);
  if (md == 13) {
    float D = g_sr / fmaxf(f, 20.f);
    int n = (int)D + 4; if (n > KS_N - 4) n = KS_N - 4;
    float lp = 0.f;
    float k = 0.15f + 0.85f * prm[P_COLOR];
    for (int i = 0; i < n; i++) {
      lp += k * (rng_bi() - lp);
      ks_buf[(ks_w - n + i + KS_N) & (KS_N - 1)] = lp * (1.f + (1.f - k) * 2.f);
    }
  }
}

static void update_env(float* e) {
  float a = fmaxf(prm[P_ATK], 0.0005f), d = fmaxf(prm[P_DEC], 0.001f), r = fmaxf(prm[P_REL], 0.001f);
  float s = clampf(prm[P_SUS], 0.f, 1.f);
  switch (env_stage) {
    case 1: *e += g_isr / a; if (*e >= 1.f) { *e = 1.f; env_stage = 2; } break;
    case 2: *e += (s - *e) * (1.f - expf(-g_isr * 4.6f / d)); if (fabsf(*e - s) < 0.001f) env_stage = 3; break;
    case 3: *e = s; break;
    case 4: *e -= *e * (1.f - expf(-g_isr * 4.6f / r)); if (*e < 0.0005f) { *e = 0.f; env_stage = 0; } break;
    default: *e = 0.f; break;
  }
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_TIMBRE] = 0.5f; prm[P_COLOR] = 0.5f; prm[P_LEVEL] = 0.8f; prm[P_ATK] = 0.005f; prm[P_DEC] = 0.4f;
  prm[P_SUS] = 0.6f; prm[P_REL] = 0.25f; prm[P_BITS] = 16.f; prm[P_RATE] = 1.f; prm[P_VIBR] = 5.f; prm[P_VCA] = 1.f;
  note_cur = note_tgt = 60.f; gate = 0; env = 0.f; env_stage = 0; vib_ph = 0.f;
  ph0 = ph1 = ph2 = ph3 = ph4 = ph5 = ph6 = 0.f;
  dc_x1 = dc_y1 = 0.f; hold_v = 0.f; rate_cnt = 0.f; fm_ratio_s = 1.f; fb_y1 = fb_m1 = 0.f;
  f_a.s1 = f_a.s2 = f_b.s1 = f_b.s2 = f_c.s1 = f_c.s2 = 0.f;
  for (int i = 0; i < KS_N; i++) ks_buf[i] = 0.f;
  ks_w = 0; ks_prev = 0.f; kick_t = 1e9f; kick_ph = 0.f;
  for (int i = 0; i < 8; i++) { bell_ph[i] = 0.f; sub_ph[i] = 0.f; }
  g_rng = 0x13579bdfu;
  if (!wt_ready) wt_init();
}
EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
EXPORT(note_on) void note_on(float note, float vel) {
  note_tgt = note;
  if (prm[P_GLIDE] < 0.0005f || env_stage == 0) note_cur = note;
  vel_cur = clampf(vel, 0.f, 1.f);
  gate = 1; env_stage = 1; trig_flag = 1;
}
EXPORT(note_off) void note_off(void) { gate = 0; if (env_stage != 0) env_stage = 4; }
EXPORT(get_env) float get_env(void) { return env; }
STD_EXPORTS(P_COUNT)

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int md = (int)(prm[P_MODEL] + 0.5f);
  if (md < 0) md = 0; if (md >= NMODELS) md = NMODELS - 1;
  float glide_c = prm[P_GLIDE] < 0.0005f ? 1.f : 1.f - expf(-g_isr / prm[P_GLIDE]);
  float bits = clampf(prm[P_BITS], 1.f, 16.f);
  float rdiv = clampf(prm[P_RATE], 1.f, 64.f);
  float drive = clampf(prm[P_DRIVE], 0.f, 1.f);
  int vca_env = prm[P_VCA] >= 0.5f;
  for (int i = 0; i < n; i++) {
    note_cur += (note_tgt - note_cur) * glide_c;
    if (trig_flag) { trig_flag = 0; trigger_models(midi2hz(note_cur + prm[P_COARSE] + prm[P_FINE] * 0.01f)); }
    update_env(&env);
    vib_ph += prm[P_VIBR] * g_isr; if (vib_ph >= 1.f) vib_ph -= 1.f;
    float semis = note_cur + prm[P_COARSE] + prm[P_FINE] * 0.01f
                + prm[P_VIBD] * sin_lookup(vib_ph)
                + prm[P_FM] * MOD[2][i]
                + prm[P_ENVP] * env;
    float f = midi2hz(semis);
    float T = clampf(prm[P_TIMBRE] + MOD[0][i] + prm[P_ENVT] * env, 0.f, 1.f);
    float C = clampf(prm[P_COLOR] + MOD[1][i] + prm[P_ENVC] * env, 0.f, 1.f);
    float y = model_tick(md, f, T, C, env) * MODEL_TRIM[md];
    // output stage: DC blocker, rate / bit reduction, drive, VCA
    float dcy = y - dc_x1 + 0.9995f * dc_y1; dc_x1 = y; dc_y1 = flush(dcy); y = dcy;
    if (rdiv > 1.001f) { rate_cnt += 1.f; if (rate_cnt >= rdiv) { rate_cnt -= rdiv; hold_v = y; } y = hold_v; }
    if (bits < 15.99f) { float lv = exp2f(bits - 1.f); y = floorf(y * lv + 0.5f) / lv; }
    if (drive > 0.001f) y = softclip(y * (1.f + drive * 5.f)) * (1.f - 0.3f * drive);
    float amp = prm[P_LEVEL] * (0.4f + 0.6f * vel_cur);
    if (vca_env) amp *= env;
    y = limiter(y * amp);
    OUT[0][i] = y; OUT[1][i] = y;
  }
}
