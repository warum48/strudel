import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
SR = 48000
P = dict(algo=0, mod_src=1, wave=2, pitch=3, timbre=4, osc_mix=5, drive=6, mix=7, outg=8)
def fresh():
    m = Mod('../dist/warps.wasm', SR)
    for k, v in dict(algo=1, mod_src=0, wave=2, pitch=0, timbre=0.5, osc_mix=0.0, drive=0.4, mix=1.0, outg=1.0).items():
        m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

x440 = sine(440, SR, a=0.5)

# 1 silence
m = fresh(); m.set(P['mod_src'], 1); m.set(P['osc_mix'], 0.0); o = m.run(np.zeros(SR, np.float32))
check('silence in -> silence out, no NaN', np.isfinite(o).all() and rms(o) < 1e-6)

# 2 dry path
m = fresh(); m.set(P['mix'], 0.0)
o = m.run(x440)
check('mix 0 is the dry signal', np.max(np.abs(o[0, SR//2:] - x440[SR//2:])) < 1e-5, f'max diff {np.max(np.abs(o[0, SR//2:] - x440[SR//2:])):.2e}')

# 3 every algorithm renders, bounded, finite
for a in range(7):
    m = fresh(); m.set(P['algo'], a); m.set(P['mod_src'], 0); m.set(P['osc_mix'], 0.2)
    o = m.run(x440)
    check(f'algorithm {a} renders audible and bounded', np.isfinite(o).all() and rms(o) > 5e-3 and np.abs(o).max() <= 1.0001, f'rms {rms(o):.3f} peak {np.abs(o).max():.3f}')

# 4 wavefolder adds harmonics
m = fresh(); m.set(P['algo'], 1); m.set(P['mod_src'], 1); m.set(P['timbre'], 0.9)
o = m.run(x440)
check('wavefolder raises the spectral centroid', centroid(o[0], SR) > centroid(x440, SR) * 1.2, f'{centroid(x440, SR):.0f} -> {centroid(o[0], SR):.0f} Hz')

# 5 ring mod at 220 Hz makes 220 / 660 sidebands
m = fresh(); m.set(P['algo'], 2); m.set(P['mod_src'], 0); m.set(P['pitch'], 0); m.set(P['wave'], 0)
o = m.run(x440)
seg = o[0, SR // 2:]
S = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
f = np.fft.rfftfreq(len(seg), 1 / SR)
def peak(freq, bw=20):
    msk = (f > freq - bw) & (f < freq + bw)
    return S[msk].max()
base = np.median(S[(f > 100) & (f < 2000)])
check('ring mod produces 220 and 660 Hz sidebands', peak(220) > base * 20 and peak(660) > base * 20, f'220 {peak(220)/base:.0f}x, 660 {peak(660)/base:.0f}x')

# 6 frequency shifter shifts 440 up by the oscillator (220) -> 660
m = fresh(); m.set(P['algo'], 6); m.set(P['pitch'], 0); m.set(P['timbre'], 0.0)
o = m.run(x440)
f0 = dom_freq(o[0, SR // 2:], SR, 100, 3000)
check('frequency shifter moves 440 Hz to ~660 Hz', abs(f0 - 660) < 25, f'got {f0:.1f}')

# 7 comparator is bounded
m = fresh(); m.set(P['algo'], 5); m.set(P['mod_src'], 0); m.set(P['timbre'], 0.7)
o = m.run(x440)
check('comparator stays bounded', np.isfinite(o).all() and np.abs(o).max() <= 1.0001, f'peak {np.abs(o).max():.3f}')

# 8 out gain
m = fresh(); m.set(P['outg'], 0.0)
o = m.run(x440)
check('out gain 0 silences', np.abs(o[:, SR//2:]).max() < 1e-6)

# 9 extreme settings stay bounded (full drive, osc blend, shifter + feedback-ish input)
m = fresh(); m.set(P['drive'], 1.0); m.set(P['timbre'], 1.0); m.set(P['osc_mix'], 1.0); m.set(P['algo'], 6)
o = m.run(sine(110, SR * 4, a=0.95))
check('extreme settings stay finite and limited', np.isfinite(o).all() and np.abs(o).max() <= 1.0001, f'peak {np.abs(o).max():.3f}')

# 10 CPU
m = fresh(); x = sine(440, SR * 10, a=0.5)
t0 = time.time(); o = m.run(x); dt = time.time() - t0
print(f'CPU (wasmtime): 10 s of audio in {dt:.2f} s -> {10/dt:.1f}x realtime')
print('ALL PASS' if ok else 'SOME FAILED')
