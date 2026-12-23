import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/chorus.wasm'
P = dict(rate=0, depth=1, delay=2, fb=3, mode=4, width=5, mix=6, out=7)
BASE = dict(rate=0.4, depth=0.5, delay=0.35, fb=0, mode=0, width=0.8, mix=0.5, out=1)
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

noise = (np.random.default_rng(3).standard_normal((2, SR)) * 0.1).astype(np.float32)
o = mk(mix=0.0).run(noise)
check('mix 0 passes the dry signal unchanged', np.abs(o - noise).max() < 1e-4, f'max diff {np.abs(o-noise).max():.2e}')

# vibrato has no dry signal
o = mk(mode=1, mix=0.0).run(noise)
check('vibrato with mix 0 is silent (no dry path)', np.abs(o).max() < 1e-5, f'{np.abs(o).max():.2e}')

# the first echo of an impulse lands at the base delay
x = np.zeros((2, SR), np.float32); x[:, 100] = 1.0
o = mk(mix=1.0, depth=0.0, fb=0.0).run(x)[0]
first = np.argmax(np.abs(o) > 1e-3)
base_ms = (0.005 + 0.025 * BASE['delay']) * 1000
check('impulse echo lands at the base delay', abs(first - 100 - base_ms * SR / 1000) < 30, f'{first - 100} samples (expected {base_ms * SR / 1000:.0f})')

# stereo width decorrelates the channels
o = mk().run(noise)
c = np.corrcoef(o[0, SR // 2:], o[1, SR // 2:])[0, 1]
check('stereo modulation decorrelates the channels', abs(c) < 0.8, f'corr {c:.2f}')

# feedback extends the tail
x = np.zeros((2, SR * 3), np.float32); x[:, 100:400] = 0.4
o0 = mk(fb=0.0, mix=1).run(x); o1 = mk(fb=0.85, mix=1).run(x)
check('feedback keeps the tail alive', rms(o1[:, SR:]) > 1.5 * rms(o0[:, SR:]), f'{rms(o0[:, SR:]):.4f} -> {rms(o1[:, SR:]):.4f}')

hot = mk(rate=8, depth=1, fb=0.9, mix=1).run((np.random.default_rng(5).standard_normal((2, SR * 2)) * 0.3).astype(np.float32))
check('stable at extreme settings', np.isfinite(hot).all() and np.abs(hot).max() <= 1.0001, f'{np.abs(hot).max():.3f}')

m = Mod(PATH, 44100)
for k, v in BASE.items(): m.set(P[k], v)
o = m.run(np.zeros((2, 44100 // 2), np.float32))
check('44.1 kHz finite and silent on silence', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
