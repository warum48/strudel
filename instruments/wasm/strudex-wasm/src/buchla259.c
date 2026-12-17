// STRUDEX BUCHLA 259 - complex waveform generator in the spirit of the
// Buchla 259 (+ a 292-style low pass gate). Own implementation, not a circuit model.
//
//   PRINCIPAL oscillator (sine) with linear FM from the MODULATION oscillator
//   (sine / triangle / square / saw, tracking the principal by a ratio or free
//   running in Hz, LFO to audio range), AM (0 = none .. 1 = ring modulation),
//   optional external modulation input (IN[0]).
//   TIMBRE section: cascaded wavefolder - Timbre = fold gain, Order = number of
//   cascaded stages (1..4), Symmetry = bias before the folder (even harmonics),
//   Shape = sine fold <-> triangle fold.
//   LPG: vactrol model (fast lamp + slow phosphor tail) driving a one-pole low
//   pass and/or the VCA, gated by note_on / note_off.
//   The principal oscillator, FM, AM and the folder all run at 4x oversampling.
#include "common.h"

enum {
  P_COARSE, P_FINE, P_MTRACK, P_MRATIO, P_MFREQ, P_MWAVE, P_FMIDX, P_AM, P_MMIX,
  P_TIMBRE, P_ORDER, P_SYM, P_SHAPE, P_LPGMODE, P_LPGDEC, P_LPGATT, P_LPGBRIGHT,
  P_LEVEL, P_GLIDE, P_MEXT, P_PCV, P_DRIFT, P_COUNT
};
static float prm[P_COUNT];

#define OS 4
#define FIR_N 64
static float fir_c[FIR_N];
static float fir_p[FIR_N], fir_m[FIR_N];
static int fir_i = 0;

static float note_cur = 57.f, note_tgt = 57.f, vel_cur = 1.f;
static int gate = 0;
static float pph = 0.f, mph = 0.f;
static float v_fast = 0.f, v_slow = 0.f, lpg_z = 0.f;
static float drift_v = 0.f, drift_t = 0.f;
static float dc_x1, dc_y1;
static float sin_tab[1025];

static inline float midi2hz(float n) { return 440.f * exp2f((n - 69.f) * (1.f / 12.f)); }
static inline float wrap1(float x) { return x - floorf(x); }
static inline float sin_t(float ph) {
  ph -= floorf(ph);
  float p = ph * 1024.f; int i = (int)p; float f = p - (float)i;
  return sin_tab[i] + (sin_tab[i + 1] - sin_tab[i]) * f;
}

static float mod_wave(int w, float ph) {
  switch (w) {
    case 0: return sin_t(ph);
    case 1: return 4.f * fabsf(ph - 0.5f) - 1.f;
    case 2: return ph < 0.5f ? 1.f : -1.f;
    default: return 2.f * ph - 1.f;
  }
}

static inline float fold_sine(float x) { return sinf(x * (PI_F * 0.5f)); }
static inline float fold_tri(float x) {
  float z = fmodf(x + 1.f, 4.f); if (z < 0.f) z += 4.f;
  return 1.f - fabsf(z - 2.f);
}

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_MRATIO] = 1.5f; prm[P_MFREQ] = 4.f; prm[P_LEVEL] = 0.8f; prm[P_LPGDEC] = 0.4f; prm[P_LPGATT] = 0.003f;
  prm[P_LPGBRIGHT] = 0.8f; prm[P_LPGMODE] = 3.f; prm[P_MTRACK] = 1.f; prm[P_TIMBRE] = 0.3f; prm[P_ORDER] = 0.f;
  for (int i = 0; i <= 1024; i++) sin_tab[i] = sinf(TWO_PI_F * (float)i / 1024.f);
  // 64-tap windowed-sinc half-band-ish decimation filter at 4x rate (cutoff 0.43 x output rate)
  float fc = 0.43f / (float)OS;
  float sum = 0.f;
  for (int i = 0; i < FIR_N; i++) {
    float x = (float)i - (float)(FIR_N - 1) * 0.5f;
    float s = fabsf(x) < 1e-6f ? 2.f * fc : sinf(TWO_PI_F * fc * x) / (PI_F * x);
    float w = 0.42f - 0.5f * cosf(TWO_PI_F * (float)i / (float)(FIR_N - 1)) + 0.08f * cosf(4.f * PI_F * (float)i / (float)(FIR_N - 1));
    fir_c[i] = s * w; sum += fir_c[i];
  }
  for (int i = 0; i < FIR_N; i++) { fir_c[i] /= sum; fir_p[i] = 0.f; fir_m[i] = 0.f; }
  fir_i = 0;
  note_cur = note_tgt = 57.f; gate = 0; pph = mph = 0.f; v_fast = v_slow = lpg_z = 0.f; dc_x1 = dc_y1 = 0.f;
  drift_v = drift_t = 0.f; g_rng = 0x6a09e667u;
}
EXPORT(set_param) void set_param(int id, float v) { if (id >= 0 && id < P_COUNT) prm[id] = v; }
EXPORT(note_on) void note_on(float note, float vel) {
  note_tgt = note;
  if (prm[P_GLIDE] < 0.0005f || !gate) { if (prm[P_GLIDE] < 0.0005f || v_fast < 0.01f) note_cur = note; }
  vel_cur = clampf(vel, 0.f, 1.f); gate = 1;
}
EXPORT(note_off) void note_off(void) { gate = 0; }
EXPORT(get_lpg) float get_lpg(void) { return 0.65f * v_fast + 0.35f * v_slow; }
STD_EXPORTS(P_COUNT)

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  int mwave = (int)(prm[P_MWAVE] + 0.5f) & 3;
  int mtrack = prm[P_MTRACK] >= 0.5f;
  int lpgmode = (int)(prm[P_LPGMODE] + 0.5f) & 3;
  float glide_c = prm[P_GLIDE] < 0.0005f ? 1.f : 1.f - expf(-g_isr / prm[P_GLIDE]);
  float att_k = 1.f - expf(-g_isr / fmaxf(prm[P_LPGATT], 0.0003f));
  float dec_f = 1.f - expf(-g_isr / fmaxf(prm[P_LPGDEC] * 0.35f, 0.001f));
  float dec_s = 1.f - expf(-g_isr / fmaxf(prm[P_LPGDEC] * 2.5f, 0.005f));
  float fmax_lpg = 700.f * powf(30.f, prm[P_LPGBRIGHT]);
  float order = clampf(prm[P_ORDER], 0.f, 1.f) * 3.f;
  int ord_i = (int)order; float ord_f = order - (float)ord_i;
  float shape = clampf(prm[P_SHAPE], 0.f, 1.f);
  float am = clampf(prm[P_AM], 0.f, 1.f), mext = clampf(prm[P_MEXT], 0.f, 1.f);
  float mmix = clampf(prm[P_MMIX], 0.f, 1.f);
  float drift_amt = clampf(prm[P_DRIFT], 0.f, 1.f);

  for (int i = 0; i < n; i++) {
    note_cur += (note_tgt - note_cur) * glide_c;
    // slow analog-style pitch drift (random walk, +-10 cents at full)
    if (drift_amt > 0.001f) {
      drift_t -= 1.f;
      if (drift_t <= 0.f) { drift_t = 0.05f * g_sr; drift_v += (rng_bi() - drift_v * 3.f) * 0.3f; }
    }
    float semis = note_cur + prm[P_COARSE] + prm[P_FINE] * 0.01f + prm[P_PCV] * MOD[2][i] + drift_v * drift_amt * 0.1f;
    float f0 = midi2hz(semis);
    float fm_hz = mtrack ? f0 * prm[P_MRATIO] : prm[P_MFREQ];
    fm_hz = clampf(fm_hz, 0.01f, 0.45f * g_sr * (float)OS);
    float T = clampf(prm[P_TIMBRE] + MOD[0][i], 0.f, 1.f);
    float idx = fmaxf(0.f, prm[P_FMIDX] + MOD[1][i] * 4.f);
    float ext = IN[0][i];
    float gain1 = 1.f + T * T * 7.f;   // first stage fold gain
    float gain2 = 1.f + T * 2.5f;      // later stages
    float bias = clampf(prm[P_SYM], -1.f, 1.f) * (0.15f + T * 0.7f);

    float outp = 0.f, outm = 0.f;
    for (int s = 0; s < OS; s++) {
      float msig = mod_wave(mwave, mph);
      float mdrive = msig * (1.f - mext) + ext * mext;
      float fc_i = f0 + idx * fm_hz * mdrive;
      pph = wrap1(pph + fc_i * (g_isr / (float)OS));
      mph = wrap1(mph + fm_hz * (g_isr / (float)OS));
      float x = sin_t(pph);
      x *= (1.f - am) + am * mdrive;
      // timbre: cascaded folder
      float y = x * gain1 + bias;
      float st = fold_sine(y) * (1.f - shape) + fold_tri(y) * shape;
      float res = st;
      if (ord_i >= 1 || ord_f > 0.f) {
        float y2 = st * gain2;
        float s2 = fold_sine(y2) * (1.f - shape) + fold_tri(y2) * shape;
        float lvl2 = (ord_i >= 1) ? 1.f : ord_f;
        res = st * (1.f - lvl2) + s2 * lvl2;
        if (ord_i >= 1) {
          float y3 = s2 * gain2;
          float s3 = fold_sine(y3) * (1.f - shape) + fold_tri(y3) * shape;
          float lvl3 = (ord_i >= 2) ? 1.f : ord_f;
          res = res * (1.f - lvl3) + s3 * lvl3;
          if (ord_i >= 2) {
            float y4 = s3 * gain2;
            float s4 = fold_sine(y4) * (1.f - shape) + fold_tri(y4) * shape;
            float lvl4 = (ord_i >= 3) ? 1.f : ord_f;
            res = res * (1.f - lvl4) + s4 * lvl4;
          }
        }
      }
      // blend dry sine back when Timbre is almost closed so the knob starts from a pure sine
      float amt = clampf(T * 8.f, 0.f, 1.f);
      float p = x * (1.f - amt) + res * amt;
      fir_p[fir_i] = p; fir_m[fir_i] = msig;
      fir_i = (fir_i + 1) % FIR_N;
      if (s == OS - 1) {
        float ap = 0.f, am_ = 0.f; int k = fir_i;
        for (int j = 0; j < FIR_N; j++) { ap += fir_c[j] * fir_p[k]; am_ += fir_c[j] * fir_m[k]; k = (k + 1) % FIR_N; }
        outp = ap; outm = am_;
      }
    }
    float y = outp + outm * mmix * 0.5f;
    // vactrol LPG
    float cv = gate ? vel_cur : 0.f;
    v_fast += (cv - v_fast) * (cv > v_fast ? att_k : dec_f);
    v_slow += (v_fast - v_slow) * (v_fast > v_slow ? att_k : dec_s);
    float v = 0.65f * v_fast + 0.35f * v_slow;
    if (lpgmode == 0) {
      y *= prm[P_LEVEL] * 0.7f;
    } else {
      float g_v = v * v * (3.f - 2.f * v); (void)g_v;
      if (lpgmode & 2) {
        float fc = 18.f * powf(fmaxf(fmax_lpg / 18.f, 1.f), powf(v, 0.7f));
        float g = tanf(PI_F * clampf(fc, 10.f, 0.45f * g_sr) * g_isr);
        float vv = (y - lpg_z) * (g / (1.f + g));
        float lp = vv + lpg_z; lpg_z = flush(lp + vv);
        y = lp;
      }
      if (lpgmode & 1) y *= v * v + (lpgmode == 1 ? 0.f : 0.f);
      y *= prm[P_LEVEL] * 0.7f;
    }
    float dcy = y - dc_x1 + 0.9995f * dc_y1; dc_x1 = y; dc_y1 = flush(dcy); y = dcy;
    y = limiter(y);
    OUT[0][i] = y; OUT[1][i] = y;
  }
}
