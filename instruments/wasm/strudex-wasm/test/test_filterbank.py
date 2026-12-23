import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/filterbank.wasm'
P = dict(rate=0, mode=1, depth=2, res=3, mix=4, out=5)
BASE = dict(rate=1, mode=0, depth=0.8, res=0.4, mix=0.8, out=1)
BAND_EDGES = ((80, 140), (120, 200), (190, 300), (290, 460), (450, 680), (700, 1050), (1100, 1550), (1650, 2300))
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

noise = (np.random.default_rng(3).standard_normal((2, SR * 2)) * 0.1).astype(np.float32)
o = mk(mix=0.0).run(noise)
check('mix 0 passes the dry signal unchanged', np.abs(o - noise).max() < 1e-4, f'max diff {np.abs(o-noise).max():.2e}')

# the sweep walks the resonant bands upward
o = mk(mode=0, rate=0.5, depth=1, res=0.6, mix=1).run(noise)[0]
doms = []
for w in range(6):
    seg = o[SR // 2 + w * SR // 6: SR // 2 + (w + 1) * SR // 6]
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    doms.append(int(np.argmax([X[(f >= lo) & (f < hi)].sum() for lo, hi in BAND_EDGES])))
check('sweep moves the dominant band upward', doms[0] < doms[-1] and doms == sorted(doms), str(doms))

# pulse mode gates one band at a time -> rhythmic amplitude at rate x 8
m = mk(mode=2, rate=1.0, depth=1, mix=1)
o = m.run(noise)[0]
env = np.convolve(np.abs(o), np.ones(240) / 240, 'same')[SR // 2:-SR // 2]
E = np.abs(np.fft.rfft((env - env.mean()) * np.hanning(len(env))))
f = np.fft.rfftfreq(len(env), 1 / SR)
band = (f > 4) & (f < 20)
check('pulse mode pulses at rate x 8', E[band].max() > 3 * np.median(E[(f > 0.2) & (f < 40)]), f'peak {f[band][E[band].argmax()]:.2f} Hz')

hot = mk(rate=6, depth=1, res=1, mix=1).run((np.random.default_rng(5).standard_normal((2, SR * 2)) * 0.3).astype(np.float32))
check('stable at extreme settings', np.isfinite(hot).all() and np.abs(hot).max() <= 1.0001, f'{np.abs(hot).max():.3f}')

m = Mod(PATH, 44100)
for k, v in BASE.items(): m.set(P[k], v)
o = m.run(np.zeros((2, 44100 // 2), np.float32))
check('44.1 kHz finite and silent on silence', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
