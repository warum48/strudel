import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/scar.wasm'
P = dict(palette=0, rate=1, length=2, scatter=3, register=4, amp=5, tear=6,
         decim=7, drop=8, feedback=9, drive=10, tone=11, space=12,
         density=13, mix=14, out=15, wave=16, lfo_rate=17, lfo_shape=18,
         lfo_depth=19, lfo_steps=20)
BASE = dict(palette=3, rate=0.35, length=0.55, scatter=0.6, register=0.45,
            amp=0.5, tear=0.4, decim=0.3, drop=0.25, feedback=0.3, drive=0.35,
            tone=0.55, space=0.3, density=0.5, mix=0.7, out=0.65, wave=0.4,
            lfo_rate=0.45, lfo_shape=1, lfo_depth=0.25, lfo_steps=0.35)

def envelope(x, win=240):
    return np.sqrt(np.convolve(np.square(x), np.ones(win, dtype=np.float64) / win, 'same'))

def longest_run_ms(x, thr=0.01):
    best = cur = 0
    for v in envelope(x) > thr:
        if v:
            cur += 1
            if cur > best: best = cur
        else:
            cur = 0
    return best / SR * 1000.0

def mk(**kw):
    m = Mod(PATH, SR)
    b = dict(BASE)
    b.update(kw)
    for k, v in b.items():
        m.set(P[k], v)
    return m

ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

sil = np.zeros((2, SR), dtype=np.float32)
a, b = mk().run(sil), mk().run(sil)
check('deterministic RNG: identical inputs give bit-identical output', np.array_equal(a, b))

noise = (np.random.default_rng(3).standard_normal((2, SR)) * 0.1).astype(np.float32)
o = mk(mix=0.0, out=1.0).run(noise)
check('mix 0 passes the dry signal unchanged', np.abs(o - noise).max() < 1e-4, f'max diff {np.abs(o-noise).max():.2e}')

wet = mk(mix=1.0, out=1.0).run(sil)
check('generates clinical events on silent input',
      np.isfinite(wet).all() and rms(wet[0]) > 0.01 and np.abs(wet).max() <= 1.0001,
      f'rms {rms(wet[0]):.4f} peak {np.abs(wet).max():.3f}')
check('no DC offset', abs(float(wet[0].mean())) < 0.02, f'mean {wet[0].mean():.4f}')

slow = mk(rate=0.02, density=0.0, mix=1.0, out=1.0).run(sil)
fast = mk(rate=0.95, density=0.0, mix=1.0, out=1.0).run(sil)
check('rate controls event activity from slow to fast', rms(fast[0]) > rms(slow[0]) * 1.3,
      f'rms {rms(slow[0]):.4f} -> {rms(fast[0]):.4f}')

short = mk(length=0.02, mix=1.0, out=1.0).run(sil)
long = mk(length=0.95, mix=1.0, out=1.0).run(sil)
check('length changes event sustain', spec_diff(short[0], long[0], SR) > 1.5,
      f'{spec_diff(short[0], long[0], SR):.1f} dB')

bus_off = dict(tear=0, decim=0, drop=0, feedback=0, density=0, drive=0,
               rate=0.15, amp=0.9, mix=1.0, out=1.0)
clicky = mk(wave=0.0, length=0.05, **bus_off).run(sil)[0]
chunky = mk(wave=1.0, length=0.95, **bus_off).run(sil)[0]
r_click, r_chunk = longest_run_ms(clicky), longest_run_ms(chunky)
check('length + wave turn clicks into sustained glitch waves', r_chunk > 80 and r_click < 12,
      f'longest run {r_click:.1f} ms -> {r_chunk:.1f} ms')
def run_coverage(x, min_ms=20.0, thr=0.01):
    cur = total = 0
    min_n = int(min_ms / 1000.0 * SR)
    for v in envelope(x) > thr:
        if v:
            cur += 1
        else:
            if cur >= min_n: total += cur
            cur = 0
    if cur >= min_n: total += cur
    return total / len(x)
c0, c1 = run_coverage(mk(wave=0.0, length=0.6, **bus_off).run(sil)[0]), run_coverage(mk(wave=1.0, length=0.6, **bus_off).run(sil)[0])
check('wave knob increases the share of sustained chunks', c1 > c0 + 0.05,
      f'coverage {c0:.3f} -> {c1:.3f}')
check('default settings are not click-only', longest_run_ms(mk().run(sil)[0]) > 20,
      f'default longest run {longest_run_ms(mk().run(sil)[0]):.1f} ms')

lfo_off_a = mk(lfo_rate=0.05, lfo_depth=0.0).run(sil)
lfo_off_b = mk(lfo_rate=0.95, lfo_depth=0.0).run(sil)
check('lfo depth 0 disables modulation', np.array_equal(lfo_off_a, lfo_off_b))

lfo_env = dict(wave=1.0, length=0.9, rate=0.3, amp=0.9,
               tear=0, decim=0, drop=0, feedback=0, density=0, drive=0,
               mix=1.0, out=1.0, lfo_depth=1.0)
sine_lfo = mk(lfo_shape=0, lfo_rate=0.45, **lfo_env).run(sil)[0]
step_lfo = mk(lfo_shape=1, **lfo_env).run(sil)[0]
check('stepped LFO differs from sine', spec_diff(sine_lfo, step_lfo, SR) > 3,
      f'{spec_diff(sine_lfo, step_lfo, SR):.1f} dB')
few_steps = mk(lfo_shape=1, lfo_rate=0.45, lfo_steps=0.0, **lfo_env).run(sil)[0]
many_steps = mk(lfo_shape=1, lfo_rate=0.45, lfo_steps=1.0, **lfo_env).run(sil)[0]
check('lfo steps changes staircase resolution', spec_diff(few_steps, many_steps, SR) > 2,
      f'{spec_diff(few_steps, many_steps, SR):.1f} dB')
slow_lfo = mk(lfo_shape=1, lfo_rate=0.05, **lfo_env).run(sil)[0]
fast_lfo = mk(lfo_shape=1, lfo_rate=0.9, **lfo_env).run(sil)[0]
check('lfo rate changes the modulation frequency', spec_diff(slow_lfo, fast_lfo, SR) > 3,
      f'{spec_diff(slow_lfo, fast_lfo, SR):.1f} dB')

data = mk(palette=0, mix=1.0, out=1.0).run(sil)
voltage = mk(palette=1, mix=1.0, out=1.0).run(sil)
fault = mk(palette=2, mix=1.0, out=1.0).run(sil)
c_data, c_volt = centroid(data[0], SR), centroid(voltage[0], SR)
check('palette voltage is sub-focused while data is bright', c_volt < c_data * 0.7,
      f'data {c_data:.0f} Hz -> voltage {c_volt:.0f} Hz')
check('palette fault has its own signature', spec_diff(data[0], fault[0], SR) > 2 and spec_diff(voltage[0], fault[0], SR) > 2,
      f'data/fault {spec_diff(data[0], fault[0], SR):.1f} dB, voltage/fault {spec_diff(voltage[0], fault[0], SR):.1f} dB')

t = np.arange(SR // 2) / SR
sine_in = (0.3 * np.sin(2 * np.pi * 220 * t)).astype(np.float32)
clean = mk(tear=1, decim=0.0, drop=0, density=0, amp=0, rate=0,
           feedback=0, drive=0, mix=1.0, out=1.0).run(sine_in)
crushed = mk(tear=1, decim=0.95, drop=0, density=0, amp=0, rate=0,
             feedback=0, drive=0, mix=1.0, out=1.0).run(sine_in)
check('decim adds staircase / bit-reduction grit', spec_diff(clean[0, 2000:], crushed[0, 2000:], SR) > 3,
      f'{spec_diff(clean[0, 2000:], crushed[0, 2000:], SR):.1f} dB')

nodrop = mk(drop=0.0, mix=1.0, out=1.0).run(sil)
harddrop = mk(drop=0.95, mix=1.0, out=1.0).run(sil)
z0 = float(np.mean(np.abs(nodrop[0]) < 1e-4))
z1 = float(np.mean(np.abs(harddrop[0]) < 1e-4))
check('dropouts create real silence gaps', z1 > z0 + 0.05, f'near-zero {z0:.3f} -> {z1:.3f}')

lo_tone = mk(tone=0.05, mix=1.0, out=1.0).run(sil)
hi_tone = mk(tone=0.95, mix=1.0, out=1.0).run(sil)
check('tone shifts the spectrum upward', centroid(hi_tone[0], SR) > centroid(lo_tone[0], SR) * 1.3,
      f'{centroid(lo_tone[0], SR):.0f} -> {centroid(hi_tone[0], SR):.0f} Hz')

norev = mk(feedback=0.0, mix=1.0, out=1.0).run(sil)
rev = mk(feedback=1.0, mix=1.0, out=1.0).run(sil)
check('feedback changes the fault tail', spec_diff(norev[0], rev[0], SR) > 1.5,
      f'{spec_diff(norev[0], rev[0], SR):.1f} dB')

hot = (np.random.default_rng(5).standard_normal((2, SR * 2)) * 0.7).astype(np.float32)
extreme = mk(palette=3, rate=1, length=1, wave=1, scatter=1, register=1, amp=1, tear=1,
             decim=1, drop=1, feedback=1, drive=1, tone=1, space=1, density=1,
             lfo_rate=1, lfo_shape=1, lfo_depth=1, lfo_steps=1,
             mix=1, out=1.5).run(hot)
check('stable at extreme settings', np.isfinite(extreme).all() and np.abs(extreme).max() <= 1.0001,
      f'peak {np.abs(extreme).max():.4f}')

m = Mod(PATH, 44100)
for k, v in BASE.items(): m.set(P[k], v)
o44 = m.run(n=44100 // 2)
check('44.1 kHz finite and bounded on silence', np.isfinite(o44).all() and np.abs(o44).max() <= 1.0001)

mute = mk(mix=1.0, out=0.0).run(sil)
check('out gain 0 gives silence', np.abs(mute).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
