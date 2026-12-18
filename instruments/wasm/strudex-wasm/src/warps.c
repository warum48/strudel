// WARPS - meta-modulator in the spirit of Mutable Instruments Warps.
//
// The cross-modulation algorithms follow the MIT-licensed Warps DSP by
// Émilie Gillet (warps/dsp/modulator.cc, warps/dsp/quadrature_transform.h):
// crossfade, wavefold, analog (diode) ring, digital ring, XOR, comparator and a
// Hilbert frequency shifter. The internal carrier oscillator stands in for the
// module's second input, and the stereo input is the carrier.
//
// Not a 1:1 hardware emulation: no 6x oversampling / SRC, simplified
// oscillator (no polyBLEP), fixed algorithm switching.

#include "common.h"

enum { P_ALGO, P_MOD_SRC, P_WAVE, P_PITCH, P_TIMBRE, P_OSC_MIX, P_DRIVE, P_MIX, P_OUT_GAIN, P_COUNT };
static float prm[P_COUNT];

static float phase_;
static float sm_timbre_, sm_mix_, sm_out_, sm_drive_;

// Warps all-pass pole table (warps/resources.cc, MIT).
static const float AP_POLES[17] = {
  9.999174437e-01f, 9.997160329e-01f, 9.993897602e-01f, 9.987952776e-01f,
  9.976718129e-01f, 9.955280098e-01f, 9.914315323e-01f, 9.836199785e-01f,
  9.688016569e-01f, 9.409767040e-01f, 8.897147107e-01f, 7.984785110e-01f,
  6.454684139e-01f, 4.118108699e-01f, 9.725667152e-02f, -2.775386379e-01f,
  -7.176356738e-01f,
};
static float ap_x[2][17], ap_y[2][17];

static inline float diode(float x) {
  // Julian Parker's diode ring-modulator approximation (used by Warps, MIT).
  float sign = x > 0.f ? 1.f : -1.f;
  float dz = fabsf(x) - 0.667f;
  dz += fabsf(dz);
  dz *= dz;
  return 0.04324765822726063f * dz * sign;
}

static inline float osc_wave(int shape, float ph) {
  ph -= floorf(ph);
  switch (shape) {
    case 0: return sinf(TWO_PI_F * ph);
    case 1: return 1.f - 4.f * fabsf(ph - 0.5f);
    case 2: return 2.f * ph - 1.f;
    default: return ph < 0.5f ? 1.f : -1.f;
  }
}

// Extracts I/Q (Hilbert pair) from one channel; state per channel.
static inline void quadrature(int ch, float in, float* i_out, float* q_out) {
  float i = 0.f, q = 0.f;
  for (int k = 0; k < 17; k++) {
    float* dest = (k & 1) ? &q : &i;
    float src = k <= 1 ? in : *dest;
    float y = -AP_POLES[k] * (src - ap_y[ch][k]) + ap_x[ch][k];
    ap_x[ch][k] = src;
    ap_y[ch][k] = y;
    *dest = y;
  }
  *i_out = i;
  *q_out = q;
}

EXPORT(init) void init(float sr) {
  g_sr = sr;
  g_isr = 1.f / sr;
  for (int i = 0; i < P_COUNT; i++) prm[i] = 0.f;
  prm[P_ALGO] = 1; prm[P_MOD_SRC] = 0; prm[P_WAVE] = 2; prm[P_PITCH] = 0;
  prm[P_TIMBRE] = 0.5f; prm[P_OSC_MIX] = 0.3f; prm[P_DRIVE] = 0.4f;
  prm[P_MIX] = 0.7f; prm[P_OUT_GAIN] = 0.9f;
  phase_ = 0.f;
  sm_timbre_ = prm[P_TIMBRE]; sm_mix_ = prm[P_MIX];
  sm_out_ = prm[P_OUT_GAIN]; sm_drive_ = prm[P_DRIVE];
  for (int ch = 0; ch < 2; ch++)
    for (int k = 0; k < 17; k++) { ap_x[ch][k] = 0.f; ap_y[ch][k] = 0.f; }
  g_rng = 0x1234567u;
}

EXPORT(set_param) void set_param(int id, float v) {
  if (id >= 0 && id < P_COUNT) prm[id] = v;
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  const int algo = (int)(prm[P_ALGO] + 0.5f);
  const int mod_src = (int)(prm[P_MOD_SRC] + 0.5f);
  const int wave = (int)(prm[P_WAVE] + 0.5f);
  const float freq = clampf(220.f * semi2ratio(prm[P_PITCH]), 20.f, 12000.f);
  const float inc = freq * g_isr;
  const float c_t = smooth_coef(0.01f), c_m = smooth_coef(0.01f);
  const float c_o = smooth_coef(0.01f), c_d = smooth_coef(0.01f);

  for (int i = 0; i < n; i++) {
    sm_timbre_ += c_t * (prm[P_TIMBRE] - sm_timbre_);
    sm_mix_ += c_m * (prm[P_MIX] - sm_mix_);
    sm_out_ += c_o * (prm[P_OUT_GAIN] - sm_out_);
    sm_drive_ += c_d * (prm[P_DRIVE] - sm_drive_);

    phase_ += inc;
    if (phase_ >= 1.f) phase_ -= 1.f;
    const float osc = osc_wave(wave, phase_);

    const float inL = IN[0][i];
    const float inR = IN[1][i];
    const float mono = 0.5f * (inL + inR);
    const float side = 0.5f * (inL - inR);
    const float mod = mod_src == 0 ? osc : (mod_src == 1 ? mono : side);
    const float drive = 0.6f + sm_drive_ * 3.4f;
    const float timbre = sm_timbre_;
    const float osc_mix = clampf(prm[P_OSC_MIX], 0, 1);

    const float q_cos = cosf(TWO_PI_F * phase_);
    const float q_sin = sinf(TWO_PI_F * phase_);

    float wet[2];
    const float carrierIn[2] = { inL, inR };
    for (int ch = 0; ch < 2; ch++) {
      float carrier = carrierIn[ch] * drive;
      carrier = carrier * (1.f - osc_mix) + osc * osc_mix;
      float out;
      switch (algo) {
        case 0: // crossfade
          out = carrier * (1.f - timbre) + mod * timbre;
          break;
        case 1: { // wavefold
          float x = (carrier + mod + carrier * mod * 0.25f) * (0.15f + timbre * 1.6f);
          out = sinf(x * 1.6f);
          break;
        }
        case 2: { // analog (diode) ring
          float c = carrier * 2.f;
          float ring = diode(mod + c) + diode(mod - c);
          out = softclip(ring * (4.f + timbre * 24.f));
          break;
        }
        case 3: { // digital ring
          float ring = 4.f * mod * carrier * (1.f + timbre * 8.f);
          out = ring / (1.f + fabsf(ring));
          break;
        }
        case 4: { // XOR
          short a = (short)clampf(carrier * 32768.f, -32768.f, 32767.f);
          short b = (short)clampf(mod * 32768.f, -32768.f, 32767.f);
          float x = (float)(short)(a ^ b) / 32768.f;
          float sum = (carrier + mod) * 0.7f;
          out = sum + (x - sum) * timbre;
          break;
        }
        case 5: { // comparator
          float x = timbre * 2.995f;
          int xi = (int)x;
          float xf = x - (float)xi;
          if (xi > 2) xi = 2;
          float direct = mod < carrier ? mod : carrier;
          float window = fabsf(mod) > fabsf(carrier) ? mod : carrier;
          float window2 = fabsf(mod) > fabsf(carrier) ? fabsf(mod) : -fabsf(carrier);
          float threshold = carrier > 0.05f ? carrier : mod;
          float seq[4] = { direct, threshold, window, window2 };
          out = seq[xi] + (seq[xi + 1] - seq[xi]) * xf;
          break;
        }
        default: { // frequency shifter
          float qi, qq;
          quadrature(ch, carrierIn[ch], &qi, &qq);
          float shifted = qi * q_cos + qq * q_sin;
          out = shifted * (1.f - timbre) + carrier * timbre;
          break;
        }
      }
      wet[ch] = out;
    }

    for (int ch = 0; ch < 2; ch++) {
      float dry = ch ? inR : inL;
      float out = dry * (1.f - sm_mix_) + wet[ch] * sm_mix_;
      OUT[ch][i] = limiter(out * sm_out_);
    }
  }
}

STD_EXPORTS(P_COUNT)
