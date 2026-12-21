// STRUDEX MORPH - morphing wavetable oscillator (voice).
//
// An 8x8 grid of harmonic spectra per bank (three banks). X and Y address the
// grid and the spectrum is interpolated bilinearly between the four nearest
// waves; `tilt` tilts the result brighter/darker. The spectrum is recomputed
// every block from the *current* parameter values, so a note that is already
// sounding keeps morphing while a knob, an LFO or a CV moves - that is the
// whole point of the WASM version.
//
// The oscillator is additive: 16 phase accumulators over a sine table, and a
// partial is skipped above Nyquist, so the output is band-limited for free.
// The wave families are our own (same formulas as web/morph-table.js).

#include "common.h"

enum {
  P_X, P_Y, P_BANK, P_TILT, P_COARSE, P_FINE, P_GLIDE,
  P_ATT, P_DEC, P_SUS, P_REL, P_LEVEL, P_CUT, P_RES, P_PCV, P_COUNT
};
static float prm[P_COUNT];

#define NH 16
#define GN 8
#define ST 4096

static float grid[3][GN][GN][NH];
static float sin_tab[ST + 1];

static float ph[NH];
static float amp[NH];
static float note_cur = 57.f, note_tgt = 57.f, vel = 1.f;
static int gate = 0, env_stage = 0;
static float env = 0.f, ic1 = 0.f, ic2 = 0.f, dcx = 0.f, dcy = 0.f;
static float glide_c = 1.f;

static inline float midi2hz(float n) { return 440.f * exp2f((n - 69.f) * (1.f / 12.f)); }
static inline float sin01(float p) {
  float q = p * (float)ST;
  int i = (int)q;
  float f = q - (float)i;
  return sin_tab[i] + (sin_tab[i + 1] - sin_tab[i]) * f;
}

// The 8x8 grids, generated once per module instance (cheap: 3*64*16 values).
static void build_grid(void) {
  for (int b = 0; b < 3; b++) {
    for (int xi = 0; xi < GN; xi++) {
      for (int yi = 0; yi < GN; yi++) {
        float u = (float)xi / (float)(GN - 1);
        float v = (float)yi / (float)(GN - 1);
        float e = 0.f;
        for (int n = 1; n <= NH; n++) {
          float fn = (float)n;
          float a;
          if (b == 0) { // Clean: spectral tilt across x, odd-only -> all harmonics across y
            float tilt = 2.3f - 1.7f * u;
            float even = 1.f - v;
            a = ((n % 2 == 0) ? 1.f - 0.9f * even : 1.f) / powf(fn, tilt);
          } else if (b == 1) { // Formant: a peak that slides up and widens
            float cc = 1.5f + v * 8.f;
            float w = 0.7f + u * 3.2f;
            float d = (fn - cc) / w;
            a = expf(-d * d) + 0.3f / powf(fn, 1.7f - u);
          } else { // Metal: sparse bell partials with a moving comb
            int bell = (n == 1 || n == 2 || n == 3 || n == 5 || n == 7 || n == 9 || n == 11 || n == 13);
            float comb = 0.6f + 0.4f * cosf(fn * (0.6f + u * 2.2f) + v * 2.f);
            a = (bell ? 1.f : 0.18f) * comb * expf(-fn * (0.1f + 0.1f * (1.f - v)));
          }
          if (a < 0.f) a = 0.f;
          grid[b][xi][yi][n - 1] = a;
          e += a * a;
        }
        e = sqrtf(e);
        float sc = e > 1e-9f ? 1.f / e : 0.f;
        for (int n = 0; n < NH; n++) grid[b][xi][yi][n] *= sc;
      }
    }
  }
}

// Bilinear morph over the grid, then tilt, then normalise (unit vector).
static void morph_spec(float x, float y, int bank, float tilt, float* out) {
  x = clampf(x, 0.f, 1.f) * (float)(GN - 1);
  y = clampf(y, 0.f, 1.f) * (float)(GN - 1);
  int x0 = (int)x, y0 = (int)y;
  if (x0 > GN - 1) x0 = GN - 1;
  if (y0 > GN - 1) y0 = GN - 1;
  int x1 = x0 < GN - 1 ? x0 + 1 : x0;
  int y1 = y0 < GN - 1 ? y0 + 1 : y0;
  float fx = x - (float)x0, fy = y - (float)y0;
  float k = (clampf(tilt, 0.f, 1.f) - 0.5f) * 1.6f;
  float e = 0.f;
  for (int n = 0; n < NH; n++) {
    float a00 = grid[bank][x0][y0][n], a10 = grid[bank][x1][y0][n];
    float a01 = grid[bank][x0][y1][n], a11 = grid[bank][x1][y1][n];
    float a = lerpf(lerpf(a00, a10, fx), lerpf(a01, a11, fx), fy);
    a *= powf((float)(n + 1), k);
    out[n] = a;
    e += a * a;
  }
  e = sqrtf(e);
  if (e > 1e-9f) for (int n = 0; n < NH; n++) out[n] /= e;
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_X] = 0.3f; prm[P_Y] = 0.5f; prm[P_TILT] = 0.5f; prm[P_SUS] = 0.7f;
  prm[P_ATT] = 0.01f; prm[P_DEC] = 0.4f; prm[P_REL] = 0.6f; prm[P_LEVEL] = 0.8f;
  prm[P_CUT] = 6000.f; prm[P_RES] = 0.2f; prm[P_PCV] = 12.f;
  for (int i = 0; i <= ST; i++) sin_tab[i] = sinf(TWO_PI_F * (float)i / (float)ST);
  build_grid();
  for (int n = 0; n < NH; n++) { ph[n] = 0.f; amp[n] = 0.f; }
  note_cur = note_tgt = 57.f; vel = 1.f;
  gate = 0; env_stage = 0; env = 0.f; ic1 = ic2 = dcx = dcy = 0.f; glide_c = 1.f;
}

EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }

EXPORT(note_on) void note_on(float note, float vel_in) {
  note_tgt = note;
  if (prm[P_GLIDE] < 0.0005f || !gate) note_cur = note;
  vel = clampf(vel_in, 0.f, 1.f);
  gate = 1;
  env_stage = 1;
}

EXPORT(note_off) void note_off(void) { gate = 0; }

STD_EXPORTS(P_COUNT)

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int bank = (int)(prm[P_BANK] + 0.5f);
  bank = bank < 0 ? 0 : bank > 2 ? 2 : bank;
  float tgt[NH];
  // CV is audio-rate; the spectrum is rebuilt per block from its first sample.
  morph_spec(prm[P_X] + MOD[0][0], prm[P_Y] + MOD[1][0], bank, prm[P_TILT], tgt);
  float sm = smooth_coef(0.004f);
  float att_inc = g_isr / fmaxf(prm[P_ATT], 0.0005f);
  float dec = 1.f - expf(-g_isr / fmaxf(prm[P_DEC], 0.001f));
  // release time = time to fall to ~1% (4.6 time constants)
  float rel = 1.f - expf(-g_isr / fmaxf(prm[P_REL] * 0.2174f, 0.0005f));
  float sus = clampf(prm[P_SUS], 0.f, 1.f);
  float pcv = prm[P_PCV];
  float cut = clampf(prm[P_CUT], 30.f, 0.45f * g_sr);
  // TPT state-variable filter: stable at every cutoff
  float fg = tanf(PI_F * cut * g_isr);
  float fk = 2.f - 1.9f * clampf(prm[P_RES], 0.f, 1.f);
  float a1 = 1.f / (1.f + fg * (fg + fk));
  float a2 = fg * a1;
  float a3 = fg * a2;
  float lvl = prm[P_LEVEL];
  glide_c = prm[P_GLIDE] < 0.0005f ? 1.f : 1.f - expf(-g_isr / prm[P_GLIDE]);
  float nyq = 0.45f * g_sr;

  for (int i = 0; i < n; i++) {
    note_cur += (note_tgt - note_cur) * glide_c;
    float f0 = midi2hz(note_cur + prm[P_COARSE] + prm[P_FINE] * 0.01f + MOD[2][i] * pcv);
    if (!(f0 > 0.f) || f0 > nyq) f0 = nyq;
    float inc = f0 * g_isr;

    switch (env_stage) {
      case 1: env += att_inc; if (env >= 1.f) { env = 1.f; env_stage = 2; } break;
      case 2: env += (sus - env) * dec; if (fabsf(env - sus) < 0.001f) { env = sus; env_stage = 3; } break;
      case 3: env = sus; break;
      case 4: env -= env * rel; if (env < 1e-5f) { env = 0.f; env_stage = 0; } break;
      default: env = 0.f;
    }
    if (!gate && env_stage > 0 && env_stage < 4) env_stage = 4;

    float s = 0.f;
    for (int h = 0; h < NH; h++) {
      amp[h] += (tgt[h] - amp[h]) * sm;
      float hz = f0 * (float)(h + 1);
      if (hz >= nyq) continue;
      ph[h] += inc * (float)(h + 1);
      if (ph[h] >= 1.f) ph[h] -= 1.f;
      s += amp[h] * sin01(ph[h]);
    }

    // TPT state-variable low pass, then a DC blocker.
    float v3 = s - ic2;
    float v1 = a1 * ic1 + a2 * v3;
    float v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2.f * v1 - ic1;
    ic2 = 2.f * v2 - ic2;
    if (!(ic1 > -1e6f) || !(ic1 < 1e6f) || !(ic2 > -1e6f) || !(ic2 < 1e6f)) { ic1 = ic2 = 0.f; }
    float y = v2;
    dcy = y - dcx + 0.995f * dcy;
    dcx = y;
    float out = dcy * env * lvl * vel * 0.3f;
    OUT[0][i] = limiter(out);
    OUT[1][i] = OUT[0][i];
  }
}
