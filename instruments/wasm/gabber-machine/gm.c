// Gabber Machine DSP: one persistent stereo engine (voices + buses + master).
#include <math.h>
#include <stdint.h>
#define EXPORT(n) __attribute__((export_name(#n)))
#define TAU 6.28318530718f
#define NV 40
#define SMAX 192000
#define GBUF 96000

static float sr = 48000, isr = 1.f / 48000;
static float OUTL[128], OUTR[128];
static float SMP[2][SMAX];
static int slen[2];
static float srate[2];
enum { V_KICK, V_SNARE, V_HAT, V_CLICK, V_GRIT, V_REESE, V_METAL, V_PLUCK, V_DRONE, V_NOISE };
enum { P_KDRIVE, P_TAIL, P_RUMBLE, P_DRIVE, P_DARK, P_SPACE, P_DUCK, P_WALL, P_VOL, P_BDIST, P_WIDTH, NP };
static float par[NP] = { .5f, .5f, .5f, .4f, .5f, .3f, .7f, .5f, .8f, .6f, 1.f };

typedef struct {
  int on, type, kit, age, len;
  float g, f, pan, x, ph[7], fr[7], lp, bp, lp2, hold, env;
} Voice;
static Voice V[NV];

static uint32_t rs = 22222;
static inline float noise(void) { rs ^= rs << 13; rs ^= rs >> 17; rs ^= rs << 5; return (int32_t)rs * 4.6566e-10f; }
static inline float clip(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float blep(float t, float dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
static inline float saw(float *ph, float dt) {
  *ph += dt; if (*ph >= 1) *ph -= 1;
  return 2 * *ph - 1 - blep(*ph, dt);
}
static inline float svf(float in, float *lp, float *bp, float cut, float q) {
  float f = 2 * sinf(3.14159265f * clip(cut, 20, sr * .16f) * isr);
  *lp += f * *bp; float hp = in - *lp - q * *bp; *bp += f * hp; return hp;
}

// ---- kick bus / rumble / reverb / glitch buffers
static float klp, kdc, kx, duckEnv;
static float CL[4][8192]; static int ci; static float cd[4], rlp, rlp2;
static float GL[GBUF], GR[GBUF]; static int gw, gr0, grlen, grpos, grleft, grrev; static float grspd = 1;
static float comp = 0, dcl, dcr, xl, xr;

EXPORT(init) void init(float rate) { sr = rate; isr = 1 / rate; }
EXPORT(out_l) float *out_l(void) { return OUTL; }
EXPORT(out_r) float *out_r(void) { return OUTR; }
EXPORT(smp_ptr) float *smp_ptr(int i) { return SMP[i & 1]; }
EXPORT(smp_max) int smp_max(void) { return SMAX; }
EXPORT(smp_set) void smp_set(int i, int n, float rate) { slen[i & 1] = n < SMAX ? n : SMAX; srate[i & 1] = rate; }
EXPORT(set) void set(int p, float v) { if (p >= 0 && p < NP) par[p] = v; }

// IDM cut: replay the last `n` samples of the non-kick bus
EXPORT(glitch) void glitch(int n, int total, float speed, int reverse) {
  grlen = n < 64 ? 64 : n > GBUF / 2 ? GBUF / 2 : n;
  gr0 = (gw - grlen + GBUF) % GBUF; grpos = 0; grleft = total; grspd = speed; grrev = reverse;
}

EXPORT(trig) void trig(int type, int kit, float note, float g, float dur, float pan, float x) {
  int k = -1, old = 0;
  // one kick at a time; hats choke each other
  for (int i = 0; i < NV; i++) if (V[i].on && V[i].type == type && (type == V_KICK || type == V_HAT)) V[i].len = V[i].age + 96;
  for (int i = 0; i < NV; i++) { if (!V[i].on) { k = i; break; } if (V[i].age > V[old].age) old = i; }
  Voice *v = &V[k < 0 ? old : k];
  *v = (Voice){ .on = 1, .type = type, .kit = kit, .g = g, .pan = pan, .x = x };
  v->f = 440.f * exp2f((note - 69) / 12.f);
  v->len = (int)(dur * sr); if (v->len < 64) v->len = 64;
  for (int i = 0; i < 7; i++) {
    v->ph[i] = type == V_KICK ? 0 : noise() * .5f + .5f;
    v->fr[i] = v->f * (1 + (i - 3) * .0065f * (1 + x));
  }
  if (type == V_KICK) duckEnv = 1;
  if (type == V_PLUCK) v->hold = 1;
}

static inline float sample_at(int s, float pos) {
  int i = (int)pos; if (i + 1 >= slen[s]) return 0;
  float a = pos - i; return SMP[s][i] * (1 - a) + SMP[s][i + 1] * a;
}

// kits: 0 Amon Hard, 1 Amon Hard + tail, 2 Amon Club, 3 Rotterdam, 4 Zaag, 5 Terror, 6 Doom
static float kick(Voice *v, float t) {
  int kit = v->kit; float tune = v->f / 55.f, s = 0, body = 0;
  int smp = kit == 2 ? 1 : 0;
  if (kit <= 2 && slen[smp]) {
    s = sample_at(smp, v->age * srate[smp] * isr * tune);
    if (kit == 2) s = tanhf(s * 3.5f) * .9f;
    if (kit == 1) {
      v->ph[0] += (v->f * .98f + 110 * expf(-t * 30)) * isr;
      body = tanhf(sinf(TAU * v->ph[0]) * 5) * expf(-t * (9 - 7 * par[P_TAIL])) * clip((t - .03f) * 40, 0, 1);
      s = s * .9f + body * .55f;
    }
    return s;
  }
  // synth kits (also the fallback while samples load)
  static const float PD[7] = { 28, 28, 35, 24, 19, 55, 14 }, PA[7] = { 190, 190, 200, 210, 160, 300, 120 };
  int m = kit < 3 ? 3 : kit;
  v->ph[0] += (v->f + PA[m] * expf(-t * PD[m]) + 1500 * expf(-t * 700)) * isr;
  float ph = v->ph[0] - floorf(v->ph[0]);
  float dec = (m == 5 ? 14 : m == 6 ? 4 : 7) - (m == 5 ? 6 : 3) * par[P_TAIL];
  float env = expf(-fmaxf(0, t - .07f) * dec);
  s = sinf(TAU * ph);
  if (m == 3) s = tanhf((s + .25f) * 7) * .9f;
  if (m == 4) { float z = sinf(TAU * powf(ph, .35f)); s = tanhf((s * .5f + z * (1 - ph * .5f)) * 6); }
  if (m == 5) s = clip(sinf(s * 7.5f) * 2.2f, -1, 1);
  if (m == 6) { s = tanhf(sinf(s * 3.2f + .4f) * 4); v->lp += .12f * (s - v->lp); s = v->lp * 1.2f; }
  return s * env + noise() * expf(-t * 900) * .25f;
}

static float voice(Voice *v, float *send) {
  float t = v->age * isr, s = 0, dk = par[P_DARK];
  int left = v->len - v->age;
  float rel = left < 192 ? left / 192.f : 1;
  switch (v->type) {
    case V_SNARE: {
      float n = noise(); svf(n, &v->lp, &v->bp, 1800 + v->x * 2500, .7f);
      v->ph[0] += (185 + 90 * expf(-t * 60)) * isr;
      s = tanhf((v->bp * 1.6f * expf(-t * 16) + sinf(TAU * v->ph[0]) * expf(-t * 28)) * 3) * .8f;
      *send += s * .5f; break; }
    case V_HAT: {
      static const float H[6] = { 317, 465, 577, 811, 1013, 1297 };
      float m = 0; for (int i = 0; i < 6; i++) { v->ph[i] += H[i] * (1.6f + v->x) * isr; v->ph[i] -= floorf(v->ph[i]); m += v->ph[i] < .5f ? 1 : -1; }
      float hp = svf(m * .17f + noise() * .5f, &v->lp, &v->bp, 7600, 1.1f);
      s = hp * expf(-t * (v->kit ? 14 : 70)) * .8f; break; }
    case V_CLICK: {  // IDM micro percussion: short FM body with a bent ratio
      float e = expf(-t * (60 + 300 * v->x));
      v->ph[1] += v->f * (1.41f + v->x * 3.7f) * isr;
      v->ph[0] += v->f * (1 + sinf(TAU * v->ph[1]) * 2.5f * e) * isr;
      s = sinf(TAU * v->ph[0]) * e; *send += s * .6f; break; }
    case V_GRIT: {  // sample-and-hold noise, pitch = hold rate
      v->ph[0] += v->f * 4 * isr;
      if (v->ph[0] >= 1) { v->ph[0] -= 1; v->hold = floorf(noise() * 4) / 4; }
      svf(v->hold, &v->lp, &v->bp, 600 + 5000 * v->x, .35f);
      s = v->bp * expf(-t * 22); *send += s * .3f; break; }
    case V_REESE: {
      for (int i = 0; i < 7; i++) s += saw(&v->ph[i], v->fr[i] * isr);
      s *= .3f; v->ph[0] += 0;
      float cut = 120 + (1 - dk * .75f) * 3800 * (v->x * .8f + .2f) * (.45f + .55f * expf(-t * 9));
      svf(s, &v->lp, &v->bp, cut, .28f);
      float pre = 1 + par[P_BDIST] * 4.1667f;  // 0.6 = 3.5
      s = tanhf(v->lp * pre) * (tanhf(1.05f) / tanhf(.3f * pre)) * clip(t * 250, 0, 1) * .75f; *send += s * .25f; break; }
    case V_METAL: {  // inharmonic FM with feedback fold
      v->ph[1] += v->f * 2.756f * isr; v->ph[2] += v->f * 5.404f * isr;
      float ix = (1.5f + 5 * v->x) * expf(-t * 7);
      v->ph[0] += v->f * isr;
      s = sinf(TAU * v->ph[0] + ix * sinf(TAU * v->ph[1]) + ix * .4f * sinf(TAU * v->ph[2]));
      s = sinf(s * (1.5f + 2 * v->x)) * (.3f + .7f * expf(-t * 8)) * clip(t * 800, 0, 1) * .6f;
      v->lp += clip(1 - dk * .8f, .12f, 1) * (s - v->lp); s = v->lp; *send += s * .6f; break; }
    case V_PLUCK: {  // resonant noise string: a ringing tuned band
      float in = t < .004f ? noise() * 3 : noise() * .03f * expf(-t * 6);
      svf(in, &v->lp, &v->bp, v->f * 2, .012f);
      svf(in, &v->lp2, &v->env, v->f * 5.02f, .02f);
      s = tanhf((v->bp + v->env * .5f) * 1.4f) * .5f; *send += s; break; }
    case V_DRONE: {
      for (int i = 0; i < 7; i++) s += saw(&v->ph[i], v->fr[i] * isr);
      float cut = 180 + (1 - dk) * 2200 + 250 * sinf(t * 1.3f);
      svf(s * .2f, &v->lp, &v->bp, cut, .9f);
      s = v->lp * clip(t * 2.5f, 0, 1) * clip(left * isr * 3, 0, 1); *send += s * .7f; break; }
    case V_NOISE: {  // riser / impact wash
      float r = clip((float)v->age / v->len, 0, 1);
      float cut = v->x > .5f ? 200 + 5200 * r * r : 4000 * expf(-t * 2) + 100;
      svf(noise(), &v->lp, &v->bp, cut, .4f);
      s = v->bp * (v->x > .5f ? r : expf(-t * 1.8f)) * .6f; *send += s * .5f; break; }
  }
  return s * v->g * rel;
}

EXPORT(process) void process(int n) {
  float kd = 1 + par[P_KDRIVE] * 7, drv = 1 + par[P_DRIVE] * 8, wall = par[P_WALL];
  float kcomp = 1.f / (1 + par[P_KDRIVE] * .55f);
  for (int i = 0; i < n; i++) {
    float kk = 0, l = 0, r = 0, send = 0;
    for (int j = 0; j < NV; j++) {
      Voice *v = &V[j]; if (!v->on) continue;
      if (v->type == V_KICK) {
        int left = v->len - v->age;
        kk += kick(v, v->age * isr) * v->g * clip(left / 96.f, 0, 1);
      } else {
        float s = voice(v, &send);
        l += s * (v->pan > 0 ? 1 - v->pan : 1); r += s * (v->pan < 0 ? 1 + v->pan : 1);
      }
      if (++v->age >= v->len) v->on = 0;
    }
    // kick bus: asymmetric saturation, then a tone filter that closes with `dark`
    float k = tanhf(kk * kd + .15f * par[P_KDRIVE]) - tanhf(.15f * par[P_KDRIVE]);
    kdc = k - kx + .9985f * kdc; kx = k;
    klp += clip(1 - par[P_DARK] * .55f, .2f, 1) * (kdc - klp);
    k = klp * kcomp;
    // rumble: kick -> diffuse comb tank -> low-pass -> drive, ducked by the kick itself
    static const int D[4] = { 1433, 2063, 2857, 3761 };
    float sum = 0;
    for (int c = 0; c < 4; c++) {
      int rd = (ci - D[c] + 8192) & 8191;
      cd[c] += .25f * (CL[c][rd] - cd[c]); sum += cd[c];
    }
    for (int c = 0; c < 4; c++) CL[c][ci] = k * .35f + send * .25f * par[P_SPACE] + (cd[c] - sum * .5f) * .84f;
    ci = (ci + 1) & 8191;
    rlp += .018f * (sum - rlp); rlp2 += .018f * (rlp - rlp2);
    float duck = 1 - par[P_DUCK] * duckEnv;
    float rpre = 1 + par[P_BDIST] * 6.6667f;  // 0.6 = 5
    float rum = tanhf(rlp2 * rpre) * (tanhf(1.f) / tanhf(.2f * rpre)) * par[P_RUMBLE] * .55f * duck * duck;
    duckEnv *= 1 - 9 * isr;
    // music bus: drive + duck + room
    float room = (cd[0] - cd[2]) * par[P_SPACE] * .5f, room2 = (cd[1] - cd[3]) * par[P_SPACE] * .5f;
    float ml = tanhf(l * drv) / (1 + par[P_DRIVE] * 1.2f) * duck + room;
    float mr = tanhf(r * drv) / (1 + par[P_DRIVE] * 1.2f) * duck + room2;
    // IDM cutter
    GL[gw] = ml; GR[gw] = mr; gw = (gw + 1) % GBUF;
    if (grleft > 0) {
      int o = (int)grpos % grlen; if (grrev) o = grlen - 1 - o;
      int at = (gr0 + o) % GBUF;
      float w = clip(fminf(o, grlen - 1 - o) / 48.f, 0, 1);
      ml = GL[at] * w; mr = GR[at] * w; grpos += grspd; grleft--;
    }
    // width: short delayed copy of the music bus, opposite sign per side
    int hw = (gw - 1 - (int)(.011f * sr) + GBUF) % GBUF;
    float wide = (GL[hw] + GR[hw]) * .2f;
    // master wall: fast glue compression + saturation
    float L = k * .6f + rum + ml + wide, R = k * .6f + rum + mr - wide;
    float pk = fmaxf(fabsf(L), fabsf(R));
    comp += (pk > comp ? 40 * isr : 6 * isr) * (pk - comp);
    float gain = (1 + wall * 1.6f) / (1 + wall * 2.2f * fmaxf(0, comp - .35f));
    L = tanhf(L * gain * 1.15f); R = tanhf(R * gain * 1.15f);
    float mid = (L + R) * .5f, side = (L - R) * .5f * par[P_WIDTH];
    L = mid + side; R = mid - side;
    dcl = L - xl + .998f * dcl; xl = L; dcr = R - xr + .998f * dcr; xr = R;
    OUTL[i] = clip(dcl * .86f * par[P_VOL], -.95f, .95f); OUTR[i] = clip(dcr * .86f * par[P_VOL], -.95f, .95f);
  }
}
