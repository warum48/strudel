import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/rainbow.wasm'
P = dict(pitch1=0, pitch2=1, primary=2, secondary=3, tracking=4, tone=5, magic=6, mix=7, out=8)
BASE = dict(pitch1=7, pitch2=12, primary=0.6, secondary=0.35, tracking=0.5, tone=6000, magic=0.25, mix=0.85, out=1)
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

t = np.arange(SR * 2) / SR
tone = (0.25 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)
o = mk(pitch1=12, pitch2=0, primary=1, secondary=0, magic=0, mix=1, tracking=0.5).run(np.vstack([tone, tone]))
check('pitch 1 +12 shifts 440 Hz to ~880 Hz', abs(dom_freq(o[0, SR:], SR) - 880) < 30, f'{dom_freq(o[0, SR:], SR):.0f} Hz')
o = mk(pitch1=0, pitch2=-12, primary=0, secondary=1, magic=0, mix=1, tracking=0.5).run(np.vstack([tone, tone]))
check('pitch 2 -12 shifts 440 Hz to ~220 Hz', abs(dom_freq(o[0, SR:], SR) - 220) < 15, f'{dom_freq(o[0, SR:], SR):.0f} Hz')

# magic feedback keeps the tail alive longer (single voice, no shift, high magic)
x = np.zeros((2, SR * 4), np.float32); x[:, 100:SR // 2] = tone[:SR // 2 - 100]
o0 = mk(magic=0.0, mix=1, pitch1=0, pitch2=0, primary=1, secondary=0).run(x)
o1 = mk(magic=0.95, mix=1, pitch1=0, pitch2=0, primary=1, secondary=0).run(x)
e0, e1 = rms(o0[:, SR:SR * 2]), rms(o1[:, SR:SR * 2])
check('magic feeds back: more tail energy', e1 > 2 * e0 and e1 > 1e-3, f'{e0:.4f} -> {e1:.4f}')

# extreme settings stay bounded
m = mk(magic=1, pitch1=24, pitch2=-24, primary=1, secondary=1, tracking=1)
o = m.run((np.random.default_rng(5).standard_normal((2, SR * 3)) * 0.3).astype(np.float32))
check('stable at extreme settings', np.isfinite(o).all() and np.abs(o).max() <= 1.0001, f'{np.abs(o).max():.3f}')

noise_in = (np.random.default_rng(7).standard_normal((2, SR)) * 0.1).astype(np.float32)
o = mk().run(noise_in)
c = np.corrcoef(o[0, SR // 2:], o[1, SR // 2:])[0, 1]
check('stereo voices are decorrelated', abs(c) < 0.6, f'corr {c:.2f}')

m = Mod(PATH, 44100)
for k, v in BASE.items(): m.set(P[k], v)
o = m.run(np.zeros((2, 44100 // 2), np.float32))
check('44.1 kHz: finite and silent on silence', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
