import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/envelope.wasm'
P = dict(cut=0, env=1, att=2, rel=3, res=4, drive=5, mix=6, out=7)
BASE = dict(cut=400, env=0.6, att=0.01, rel=0.15, res=0.3, drive=0.2, mix=0.8, out=1)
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

t = np.arange(SR) / SR
saw = 2 * ((t * 220) % 1) - 1
def centroid(amp, **kw):
    s = (amp * saw).astype(np.float32)
    o = mk(**kw).run(np.vstack([s, s]))[0]
    X = np.abs(np.fft.rfft(o[SR // 2:] * np.hanning(SR // 2))) ** 2
    f = np.fft.rfftfreq(SR // 2, 1 / SR)
    return float((X * f).sum() / X.sum())
lo, hi = centroid(0.02), centroid(0.3)
check('louder input opens the filter (envelope follower)', hi > lo * 1.2, f'centroid {lo:.0f} -> {hi:.0f} Hz')
off, on = centroid(0.3, env=0.0), centroid(0.3, env=1.0)
check('env amount controls the opening', on > off * 1.2, f'{off:.0f} -> {on:.0f} Hz')

hot = mk(cut=8000, env=1, res=0.95, drive=1, mix=1).run((np.random.default_rng(5).standard_normal((2, SR * 2)) * 0.5).astype(np.float32))
check('stable at extreme settings', np.isfinite(hot).all() and np.abs(hot).max() <= 1.0001, f'{np.abs(hot).max():.3f}')

m = Mod(PATH, 44100)
for k, v in BASE.items(): m.set(P[k], v)
o = m.run(np.zeros((2, 44100 // 2), np.float32))
check('44.1 kHz finite and silent on silence', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
