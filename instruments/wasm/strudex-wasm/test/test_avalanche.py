import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/avalanche.wasm'
P = dict(time=0, repeats=1, tone=2, dmix=3, rev=4, decay=5, modd=6, modr=7, width=8, mix=9, out=10)
BASE = dict(time=375, repeats=0.45, tone=5000, dmix=0.6, rev=0.35, decay=4, modd=0.15, modr=0.35, width=0.7, mix=0.5, out=1)
def mk(**kw):
    m = Mod(PATH, SR); b = dict(BASE); b.update(kw)
    for k, v in b.items(): m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info); ok &= bool(cond)

m = mk(); o = m.run(n=SR)
check('silence in -> silence out', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

m = mk(mix=0.0); x = (np.random.default_rng(3).standard_normal((2, SR)) * 0.1).astype(np.float32); o = m.run(x)
check('mix 0 passes the dry signal unchanged', np.abs(o - x).max() < 1e-4, f'max diff {np.abs(o-x).max():.2e}')

# delay repeats at the time knob
D = int(0.25 * SR)
m = mk(time=250, repeats=0.75, rev=0, dmix=1, mix=1, modd=0)
x = np.zeros((2, SR * 2), np.float32); x[:, 100] = 1.0
o = m.run(x)[0]
env = np.convolve(np.abs(o), np.ones(240) / 240, 'same')
a = env - env.mean(); ac = np.correlate(a, a, 'full')[len(a) - 1:]; ac /= ac[0] + 1e-20
lag = D + np.argmax(ac[D - D // 4:D + D // 4]) - D // 4
check('delay repeats at the time knob', ac[lag] > 0.3, f'lag {lag / SR * 1000:.0f} ms (expected 250), corr {ac[lag]:.2f}')

# reverb tail alone
m = mk(dmix=0, rev=1, decay=3, mix=1)
x = np.zeros((2, SR * 4), np.float32); x[:, 100] = 1.0
o = m.run(x)[0]
e = [rms(o[SR * k:SR * (k + 1)]) for k in range(4)]
check('reverb rings after the impulse and decays', e[1] > 1e-4 and e[3] < e[1], ' '.join(f'{v:.4f}' for v in e))

# repeats feedback keeps energy
x = np.zeros((2, SR * 3), np.float32); x[:, 100:200] = 0.4
o0 = mk(repeats=0.0, rev=0, mix=1).run(x); o1 = mk(repeats=0.85, rev=0, mix=1).run(x)
check('repeats feed the delay back', rms(o1[:, SR:]) > 2 * rms(o0[:, SR:]), f'{rms(o0[:, SR:]):.4f} -> {rms(o1[:, SR:]):.4f}')

# width 0 collapses the wet to mono
m = mk(width=0, mix=1, rev=0.5, dmix=0.5)
x = (np.random.default_rng(4).standard_normal((2, SR)) * 0.1).astype(np.float32)
o = m.run(x)
check('width 0 collapses the wet to mono', np.abs(o[0] - o[1]).max() < 2e-2, f'max diff {np.abs(o[0]-o[1]).max():.4f}')

# extreme settings stay bounded
m = mk(time=2000, repeats=0.95, rev=1, decay=20, modd=1, modr=6, mix=1)
o = m.run((np.random.default_rng(5).standard_normal((2, SR * 3)) * 0.3).astype(np.float32))
check('stable at extreme settings', np.isfinite(o).all() and np.abs(o).max() <= 1.0001, f'{np.abs(o).max():.3f}')

m = Mod(PATH, 44100)
for k, v in BASE.items(): m.set(P[k], v)
o = m.run(np.zeros((2, 44100 // 2), np.float32))
check('44.1 kHz: finite and silent on silence', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
