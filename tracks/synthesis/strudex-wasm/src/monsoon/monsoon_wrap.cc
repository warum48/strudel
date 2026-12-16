// Strudex Monsoon WASM wrapper around the original Parasites Clouds DSP
// (MIT, see clouds/src notices). Stereo effect, 32 kHz core with resampling.
#include "common.h"
#include "clouds/dsp/granular_processor.h"
#include <new>
#include <cstring>

using namespace clouds;

enum {
  P_MODE, P_QUALITY, P_FREEZE, P_REVERSE,
  P_POSITION, P_SIZE, P_PITCH, P_DENSITY, P_TEXTURE,
  P_DRY_WET, P_STEREO_SPREAD, P_FEEDBACK, P_REVERB,
  P_IN_GAIN, P_OUT_GAIN, P_COUNT
};

static GranularProcessor g_proc;
static uint8_t g_large[118784];
static uint8_t g_small[65536 - 128];
static float g_prm[P_COUNT];
static bool g_inited = false;
static bool g_trigger = false;
static float g_host_sr = 48000.f;
static const float kCoreSr = 32000.f;
static double g_in_pos, g_out_pos;
static int64_t g_in_base, g_out_base;
static float g_in_prev[2], g_out_prev[2], g_out_prev2[2];
static float g_in32[2][1024], g_out32[2][1024];
static ShortFrame g_sin[32], g_sout[32];

static void set_defaults() {
  g_prm[P_MODE] = 0; g_prm[P_QUALITY] = 0; g_prm[P_FREEZE] = 0; g_prm[P_REVERSE] = 0;
  g_prm[P_POSITION] = 0.4f; g_prm[P_SIZE] = 0.5f; g_prm[P_PITCH] = 0.f;
  g_prm[P_DENSITY] = 0.75f; g_prm[P_TEXTURE] = 0.5f;
  g_prm[P_DRY_WET] = 0.6f; g_prm[P_STEREO_SPREAD] = 0.5f;
  g_prm[P_FEEDBACK] = 0.f; g_prm[P_REVERB] = 0.2f;
  g_prm[P_IN_GAIN] = 1.f; g_prm[P_OUT_GAIN] = 1.f;
}

static void apply_controls() {
  Parameters* p = g_proc.mutable_parameters();
  p->position = clampf(g_prm[P_POSITION], 0.f, 1.f);
  p->size = clampf(g_prm[P_SIZE], 0.f, 1.f);
  p->pitch = clampf(g_prm[P_PITCH], -24.f, 24.f);
  p->density = clampf(g_prm[P_DENSITY], 0.f, 1.f);
  p->texture = clampf(g_prm[P_TEXTURE], 0.f, 1.f);
  p->dry_wet = clampf(g_prm[P_DRY_WET], 0.f, 1.f);
  p->stereo_spread = clampf(g_prm[P_STEREO_SPREAD], 0.f, 1.f);
  p->feedback = clampf(g_prm[P_FEEDBACK], 0.f, 1.f);
  p->reverb = clampf(g_prm[P_REVERB], 0.f, 1.f);
  p->freeze = g_prm[P_FREEZE] >= 0.5f;
  p->granular.reverse = g_prm[P_REVERSE] >= 0.5f;
  p->trigger = g_trigger;
  p->gate = false;
  g_trigger = false;
  int mode = (int)(g_prm[P_MODE] + 0.5f);
  if (mode < 0) mode = 0; if (mode >= PLAYBACK_MODE_LAST) mode = PLAYBACK_MODE_LAST - 1;
  g_proc.set_playback_mode((PlaybackMode)mode);
  int qual = (int)(g_prm[P_QUALITY] + 0.5f);
  if (qual < 0) qual = 0; if (qual > 3) qual = 3;
  g_proc.set_quality(qual);
}

extern "C" {

__attribute__((export_name("in_ptr"))) float* in_ptr(int ch) { return IN[ch & 1]; }
__attribute__((export_name("out_ptr"))) float* out_ptr(int ch) { return OUT[ch & 1]; }
__attribute__((export_name("mod_ptr"))) float* mod_ptr(int k) { return MOD[k & 3]; }
__attribute__((export_name("max_block"))) int max_block(void) { return MAXB; }
__attribute__((export_name("param_count"))) int param_count(void) { return P_COUNT; }

__attribute__((export_name("init"))) void init(float ss) {
  g_host_sr = ss > 1000.f ? ss : 48000.f;
  set_defaults();
  g_proc.Init(g_large, sizeof(g_large), g_small, sizeof(g_small));
  g_proc.set_num_channels(2);
  g_proc.set_low_fidelity(false);
  g_proc.set_playback_mode(PLAYBACK_MODE_GRANULAR);
  apply_controls();
  g_proc.Prepare();
  g_in_pos = 0.0; g_out_pos = 0.0;
  g_in_base = 0; g_out_base = 0;
  g_in_prev[0] = g_in_prev[1] = 0.f;
  g_out_prev[0] = g_out_prev[1] = g_out_prev2[0] = g_out_prev2[1] = 0.f;
  g_trigger = false;
  g_inited = true;
}

__attribute__((export_name("set_param"))) void set_param(int id, float v) {
  if (id >= 0 && id < P_COUNT) g_prm[id] = v;
}
__attribute__((export_name("trigger"))) void trigger(void) { g_trigger = true; }

__attribute__((export_name("process"))) void process(int n) {
  if (!g_inited || n <= 0) return;
  if (n > MAXB) n = MAXB;
  apply_controls();
  g_proc.Prepare();

  const float ratio = kCoreSr / g_host_sr;       // core samples per host sample
  const double in_step = 1.0 / (double)ratio;    // host samples per core sample
  const float inGain = g_prm[P_IN_GAIN];
  const float outGain = g_prm[P_OUT_GAIN];

  // ---- host -> 32k input resample (linear) ----
  int m = 0;
  int64_t base = g_in_base;
  const int end = n;
  while (g_in_pos < (double)base + end && m < 1024) {
    double pos = g_in_pos;
    int64_t i = (int64_t)floor(pos);
    double f = pos - (double)i;
    float res[2];
    for (int ch = 0; ch < 2; ch++) {
      float a, b;
      int64_t ia = i, ib = i + 1;
      if (ia < base) a = (ia == base - 1) ? g_in_prev[ch] : g_in_prev[ch];
      else if (ia - base < end) a = IN[ch][(int)(ia - base)];
      else a = IN[ch][end - 1];
      if (ib < base) b = (ib == base - 1) ? g_in_prev[ch] : g_in_prev[ch];
      else if (ib - base < end) b = IN[ch][(int)(ib - base)];
      else b = a;
      res[ch] = (a + (b - a) * (float)f) * inGain;
    }
    g_in32[0][m] = res[0];
    g_in32[1][m] = res[1];
    m++;
    g_in_pos += in_step;
  }
  g_in_base += end;
  g_in_prev[0] = IN[0][end - 1];
  g_in_prev[1] = IN[1][end - 1];

  // ---- core DSP in chunks <= 32 ----
  int o = 0;
  for (int p = 0; p < m; p += 32) {
    int sz = m - p; if (sz > 32) sz = 32;
    for (int j = 0; j < sz; j++) {
      g_sin[j].l = (short)lrintf(clampf(g_in32[0][p + j], -1.f, 1.f) * 32767.f);
      g_sin[j].r = (short)lrintf(clampf(g_in32[1][p + j], -1.f, 1.f) * 32767.f);
    }
    g_proc.Process(g_sin, g_sout, (size_t)sz);
    g_proc.Prepare();
    for (int j = 0; j < sz; j++) {
      g_out32[0][o] = (float)g_sout[j].l / 32768.f * outGain;
      g_out32[1][o] = (float)g_sout[j].r / 32768.f * outGain;
      o++;
    }
  }
  // process may have generated fewer than m? fill remaining with last
  for (; o < m; o++) {
    g_out32[0][o] = g_out32[0][o - 1];
    g_out32[1][o] = g_out32[1][o - 1];
  }

  // ---- 32k -> host output resample ----
  int64_t obase = g_out_base;
  for (int j = 0; j < n; j++) {
    double pos = g_out_pos;
    int64_t i = (int64_t)floor(pos);
    double f = pos - (double)i;
    float outv[2];
    for (int ch = 0; ch < 2; ch++) {
      float a, b;
      int64_t ia = i, ib = i + 1;
      if (ia < obase) a = (ia == obase - 1) ? g_out_prev[ch] : g_out_prev[ch];
      else if (ia - obase < o) a = g_out32[ch][(int)(ia - obase)];
      else {
        // extrapolate one sample past the block for the last fractional step
        a = g_out32[ch][o - 1] + (g_out32[ch][o - 1] - g_out_prev[ch]) * 0.5f;
      }
      if (ib < obase) b = (ib == obase - 1) ? g_out_prev[ch] : g_out_prev[ch];
      else if (ib - obase < o) b = g_out32[ch][(int)(ib - obase)];
      else b = a;
      outv[ch] = a + (b - a) * (float)f;
    }
    OUT[0][j] = outv[0];
    OUT[1][j] = outv[1];
    g_out_pos += (double)ratio;
  }
  if (o > 0) {
    g_out_prev2[0] = g_out_prev[0]; g_out_prev2[1] = g_out_prev[1];
    g_out_prev[0] = g_out32[0][o - 1]; g_out_prev[1] = g_out32[1][o - 1];
  }
  g_out_base = obase + o;
}

}
