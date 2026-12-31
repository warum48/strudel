// ACID 303 W - persistent monophonic acid voice.
// One instance lives for the whole lane: glide, accent build-up and filter
// state carry from note to note. Oscillators, ladder and drive run 4x
// oversampled.
// note_on velocity encoding: |vel| >= 0.75 = accent, vel < 0 = slide.
#include "common.h"

enum { P_WAVE, P_CUT, P_RES, P_ENV, P_DECAY, P_ACCENT, P_SLIDE, P_DRIVE,
       P_TONE, P_BODY, P_SUB, P_BEEF, P_WIDTH, P_ATTACK, P_RELEASE,
       P_DRIFT, P_LEVEL, P_COUNT };
static float prm[P_COUNT];

#define OS 4
#define DL 2048

static struct {
  float ph, ph2, phs;
  float pit, target;
  float env, amp, acc_env, acc_cap;
  float s1, s2, s3, s4;
  float cut, res, drive, level;
  float lo, pre, post, tone, dcx, dcy, side_hp;
  float aa[4];
  float drift, drift_t;
  float dl[DL];
  int w, gate, accent, started, hold, drift_n;
} v;

EXPORT(init) void init(float sr) {
  g_sr = sr; g_isr = 1.f / sr;
  __builtin_memset(&v, 0, sizeof v);
  __builtin_memset(prm, 0, sizeof prm);
  v.pit = v.target = 36.f;
  v.cut = 500.f; v.res = 0.6f; v.level = 0.8f;
}

EXPORT(set_param) void set_param(int id, float x) {
  if (id >= 0 && id < P_COUNT) prm[id] = x;
}

EXPORT(note_on) void note_on(float note, float vel) {
  int slide = vel < 0.f;
  int acc = fabsf(vel) >= 0.75f;
  int legato = slide && v.gate;
  v.target = note;
  if (!slide || !v.started) v.pit = note;
  v.accent = acc;
  if (!legato) {
    v.env = 1.f;                  // retrigger filter envelope
    v.acc_env = acc ? 1.f : 0.f;
  } else if (acc) v.acc_env = 1.f;
  v.gate = 1; v.started = 1; v.hold = 0;
}

EXPORT(note_off) void note_off(void) { v.gate = 0; }

static inline float blep(float t, float dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1.f; }
  if (t > 1.f - dt) { t = (t - 1.f) / dt; return t * t + t + t + 1.f; }
  return 0.f;
}
static inline float saw(float *ph, float dt) {
  float t = *ph, y = 2.f * t - 1.f - blep(t, dt);
  t += dt; if (t >= 1.f) t -= 1.f; *ph = t;
  return y;
}
static inline float pulse_of(float t, float dt, float pw) {
  float y = t < pw ? 1.f : -1.f;
  y += blep(t, dt);
  float t2 = t - pw; if (t2 < 0.f) t2 += 1.f;
  return y - blep(t2, dt);
}

EXPORT(process) void process(int n) {
  if (n > MAXB) n = MAXB;
  const float sro = g_sr * OS, iso = 1.f / sro;
  const float k_glide = smooth_coef(fmaxf(prm[P_SLIDE], 0.005f) * 0.45f);
  const float k_par = smooth_coef(0.004f);
  const float dec = fmaxf(prm[P_DECAY], 0.02f);
  const float c_env = expf(-g_isr / (dec * 0.45f));
  const float c_envA = expf(-g_isr / 0.075f);        // accented decay is short
  const float c_cap_up = smooth_coef(0.025f);
  const float c_cap_dn = smooth_coef(0.16f);
  const float k_att = smooth_coef(fmaxf(prm[P_ATTACK], 0.001f));
  const float k_rel = smooth_coef(fmaxf(prm[P_RELEASE], 0.006f) * 0.35f);
  const float k_sus = smooth_coef(1.4f);
  // fixed one-pole coefficients at the oversampled rate
  const float a_low = 1.f - expf(-TWO_PI_F * 170.f * iso);
  const float a_emp = 1.f - expf(-TWO_PI_F * 2200.f * iso);
  const float tone_hz = 1800.f * powf(10.f, clampf(prm[P_TONE], 0.f, 1.f));
  const float a_tone = 1.f - expf(-TWO_PI_F * tone_hz * iso);
  const float a_dc = expf(-TWO_PI_F * 18.f * g_isr);
  const float a_side = 1.f - expf(-TWO_PI_F * 600.f * g_isr);
  // decimation lowpass: 4 one-poles
  const float a_aa = 1.f - expf(-TWO_PI_F * 32000.f * iso);
  const int hold_max = (int)(g_sr * 3.f);            // safety for a lost note_off

  for (int i = 0; i < n; i++) {
    if (v.gate && ++v.hold > hold_max) v.gate = 0;
    v.pit += (v.target - v.pit) * k_glide;
    v.cut += (clampf(prm[P_CUT], 50.f, 12000.f) - v.cut) * k_par;
    v.res += (clampf(prm[P_RES], 0.f, 1.f) - v.res) * k_par;
    v.drive += (clampf(prm[P_DRIVE], 0.f, 1.f) - v.drive) * k_par;
    v.level += (prm[P_LEVEL] - v.level) * k_par;

    if (--v.drift_n <= 0) { v.drift_n = (int)(g_sr * 0.11f); v.drift_t = rng_bi(); }
    v.drift += (v.drift_t - v.drift) * 0.0003f;

    v.env *= v.accent ? c_envA : c_env;
    v.acc_env *= c_envA;
    // accent capacitor: repeated accents stack and make the "wow"
    float acc_amt = clampf(prm[P_ACCENT], 0.f, 1.f);
    float cap_in = v.acc_env * acc_amt;
    v.acc_cap += (cap_in - v.acc_cap) * (cap_in > v.acc_cap ? c_cap_up : c_cap_dn);

    float amp_t = v.gate ? (v.accent ? 1.f + 0.45f * acc_amt : 0.85f) : 0.f;
    if (!v.gate) v.amp += (0.f - v.amp) * k_rel;
    else if (amp_t > v.amp) v.amp += (amp_t - v.amp) * k_att;
    else v.amp += (amp_t * 0.7f - v.amp) * k_sus;

    float semis = v.pit + v.drift * prm[P_DRIFT] * 0.01f;
    float f = 440.f * exp2f((semis - 69.f) / 12.f);
    float dt = clampf(f * iso, 1e-6f, 0.2f);

    float oct = prm[P_ENV] * 4.6f * v.env + v.acc_cap * 2.2f;
    float fc = clampf(v.cut * exp2f(oct), 40.f, 17000.f);
    float g = tanf(PI_F * fc * iso);
    float G = g / (1.f + g);
    float k = v.res * (3.55f + 0.35f * v.acc_cap);
    k *= 1.f - 0.18f * clampf((fc - 6000.f) / 11000.f, 0.f, 1.f);
    float G4 = G * G * G * G;
    float comp = 1.f + k * (0.18f + 0.55f * prm[P_BODY]);
    float dg = 1.f + v.drive * 7.f;
    float wave = clampf(prm[P_WAVE], 0.f, 1.f);
    float beef = prm[P_BEEF], sub = prm[P_SUB];

    float out = 0.f;
    for (int o = 0; o < OS; o++) {
      float ph0 = v.ph;
      float s = saw(&v.ph, dt);
      float sq = pulse_of(ph0, dt, 0.46f) * 0.75f;
      float x = lerpf(s, sq, wave);
      x += saw(&v.ph2, dt * 1.0065f) * beef * 0.55f;
      x *= 1.f / (1.f + beef * 0.3f);

      // zero-delay 4 pole ladder, saturated input
      float S = (G * G * G * v.s1 + G * G * v.s2 + G * v.s3 + v.s4) / (1.f + g);
      float u = (x * 0.62f * comp - k * S) / (1.f + k * G4);
      u = softclip(u * 0.9f) * 1.11f;
      float z, y;
      z = (u - v.s1) * G; y = z + v.s1; v.s1 = flush(y + z);
      z = (y - v.s2) * G; y = z + v.s2; v.s2 = flush(y + z);
      z = (y - v.s3) * G; y = z + v.s3; v.s3 = flush(y + z);
      z = (y - v.s4) * G; y = z + v.s4; v.s4 = flush(y + z);

      // drive: lows stay clean, highs are pre-cut before and restored after
      v.lo += (y - v.lo) * a_low;
      float hi = y - v.lo;
      v.pre += (hi - v.pre) * a_emp;
      float p = v.pre + (hi - v.pre) * 0.45f;
      float d = softclip(p * dg + 0.22f * v.drive) - softclip(0.22f * v.drive);
      d /= 0.55f + 0.45f * dg;
      d *= 1.f + v.drive * 0.35f;
      v.post += (d - v.post) * a_emp;
      float r = v.post + (d - v.post) * 2.f;
      float wet = lerpf(hi, r, clampf(v.drive * 3.f, 0.f, 1.f));
      v.tone += (wet - v.tone) * a_tone;

      // sub bypasses filter and drive
      float subo = pulse_of(v.phs, dt * 0.5f, 0.5f);
      v.phs += dt * 0.5f; if (v.phs >= 1.f) v.phs -= 1.f;
      float mix = v.lo * (1.f + prm[P_BODY] * 0.5f) + v.tone;
      v.aa[0] += (mix + subo * sub * 0.22f - v.aa[0]) * a_aa;
      v.aa[1] += (v.aa[0] - v.aa[1]) * a_aa;
      v.aa[2] += (v.aa[1] - v.aa[2]) * a_aa;
      v.aa[3] += (v.aa[2] - v.aa[3]) * a_aa;
      out = v.aa[3];
    }

    float y = out * v.amp;
    float dc = y - v.dcx + a_dc * v.dcy;
    v.dcx = y; v.dcy = flush(dc);
    y = dc * v.level * 0.68f;

    // width: delayed highs added as pure side signal (mono safe)
    v.dl[v.w] = y;
    float d = v.dl[(v.w - (int)(g_sr * 0.011f)) & (DL - 1)];
    v.w = (v.w + 1) & (DL - 1);
    v.side_hp += (d - v.side_hp) * a_side;
    float side = (d - v.side_hp) * prm[P_WIDTH] * 0.5f;
    OUT[0][i] = limiter(y + side);
    OUT[1][i] = limiter(y - side);
  }
}

STD_EXPORTS(P_COUNT)
