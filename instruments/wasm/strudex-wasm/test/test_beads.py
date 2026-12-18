import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
SR = 48000
P = dict(pos=0, size=1, pitch=2, dens=3, shape=4, spread=5, fb=6, freeze=7, tap=8, mix=9, outg=10, ing=11)
def fresh():
    m = Mod('../dist/beads.wasm', SR)
    for k, v in dict(pos=0.4, size=0.5, pitch=0, dens=0.6, shape=0.2, spread=0.5, fb=0.25, freeze=0, tap=0, mix=1.0, outg=1.0, ing=1.0).items():
        m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

x440 = sine(440, SR, a=0.5)

# 1 silence
m = fresh(); o = m.run(np.zeros(SR, np.float32))
check('silence in -> silence out, no NaN', np.isfinite(o).all() and rms(o) < 1e-6)

# 2 dry path
m = fresh(); m.set(P['mix'], 0.0)
o = m.run(x440)
check('mix 0 is the dry signal', np.max(np.abs(o[0] - x440)) < 1e-5, f'max diff {np.max(np.abs(o[0] - x440)):.2e}')

# 3 the grain cloud is audible after the buffer fills
m = fresh(); m.set(P['pos'], 0.2); m.set(P['dens'], 0.9); m.set(P['size'], 0.6)
o = m.run(sine(440, SR * 3, a=0.5))
seg = o[0, SR:]
check('grains are audible after the buffer fills', rms(seg) > 0.02 and np.isfinite(o).all(), f'rms {rms(seg):.3f}')

# 4 pitch +12 doubles the played frequency
m = fresh(); m.set(P['pos'], 0.25); m.set(P['dens'], 1.0); m.set(P['size'], 0.9); m.set(P['pitch'], 12); m.set(P['shape'], 0.0)
o = m.run(sine(440, SR * 4, a=0.5))
f0 = f0_autocorr(o[0, 2 * SR:], SR, 200, 2000)
check('pitch +12 st plays ~880 Hz', abs(f0 - 880) / 880 < 0.05, f'got {f0:.1f}')

# 5 freeze keeps the old material
m = fresh(); m.set(P['pos'], 0.2); m.set(P['dens'], 0.9); m.set(P['size'], 0.7)
m.run(sine(440, SR * 2, a=0.5))
m.set(P['freeze'], 1)
o = m.run(sine(1500, SR * 2, a=0.5))
f0 = f0_autocorr(o[0, SR:], SR, 200, 2000)
check('freeze keeps 440 Hz while the input is 1500 Hz', abs(f0 - 440) < 30, f'got {f0:.1f}')

# 6 tap modes differ
def run_tap(tap):
    m = fresh(); m.set(P['pos'], 0.3); m.set(P['dens'], 0.9); m.set(P['tap'], tap); m.set(P['spread'], 0.8)
    return m.run(sine(440, SR * 3, a=0.5))[0, SR:]
a, b, c = run_tap(0), run_tap(1), run_tap(2)
check('tap modes produce different clouds', np.sum(np.abs(a - b)) > 10 and np.sum(np.abs(b - c)) > 10,
      f'a/b {np.sum(np.abs(a-b)):.0f}, b/c {np.sum(np.abs(b-c)):.0f}')

# 7 max feedback bounded
m = fresh(); m.set(P['fb'], 1.0); m.set(P['pos'], 0.5); m.set(P['dens'], 1.0)
o = m.run(sine(300, SR * 6, a=0.9) * np.linspace(1, 0, SR * 6).astype(np.float32))
check('max feedback stays bounded and finite', np.isfinite(o).all() and np.abs(o).max() <= 1.0001, f'peak {np.abs(o).max():.3f}')

# 8 out gain
m = fresh(); m.set(P['outg'], 0.0)
o = m.run(x440)
check('out gain 0 silences', np.abs(o).max() < 1e-6)

# 9 position changes what is read
m = fresh(); m.set(P['dens'], 0.9); m.set(P['size'], 0.5)
m.run(sine(440, SR * 2, a=0.5))
m.set(P['pos'], 0.05); lo = m.run(sine(880, SR) * 0.5)
m2 = fresh(); m2.set(P['dens'], 0.9); m2.set(P['size'], 0.5)
m2.run(sine(440, SR * 2, a=0.5))
m2.set(P['pos'], 0.9); hi = m2.run(sine(880, SR) * 0.5)
check('read position selects different buffer regions', np.sum(np.abs(lo[0] - hi[0])) > 10, f'diff {np.sum(np.abs(lo[0]-hi[0])):.0f}')

# 10 CPU
m = fresh(); m.set(P['dens'], 1.0); m.set(P['size'], 1.0); m.set(P['fb'], 0.5)
x = sine(440, SR * 10, a=0.5)
t0 = time.time(); o = m.run(x); dt = time.time() - t0
print(f'CPU (wasmtime, dense grains): 10 s of audio in {dt:.2f} s -> {10/dt:.1f}x realtime, active grains {m.call("active_grains")}')
print('ALL PASS' if ok else 'SOME FAILED')
