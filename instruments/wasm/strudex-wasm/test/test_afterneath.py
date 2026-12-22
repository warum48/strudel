import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/afterneath.wasm'
P = dict(mode=0, length=1, drag=2, diffuse=3, reflect=4, dampen=5, mix=6, out=7)
MODES = ['free', 'chromatic', 'major', 'minor', 'pentatonic', 'whole tone', 'dorian']
BASE = dict(mode=0, length=0.45, drag=0.25, diffuse=0.6, reflect=0.6, dampen=0.35, mix=1, out=1)
def mk(sr=SR, **kw):
    m = Mod(PATH, sr); b = dict(BASE); b.update(kw)
    for k, v in b.items(): m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info); ok &= bool(cond)

m = mk(); o = m.run(n=SR)
check('silence in -> silence out', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

rng = np.random.default_rng(3)
x = (rng.standard_normal((2, SR)) * 0.1).astype(np.float32)
m = mk(mix=0.0); o = m.run(x)
check('mix 0 passes the dry signal unchanged', np.abs(o - x).max() < 1e-4, f'max diff {np.abs(o-x).max():.2e}')

# tail length: higher Reflect -> longer decay
def tail_t60(**kw):
    m = mk(**kw); x = np.zeros((2, SR * 8), np.float32); x[:, 100] = 1.0
    o = m.run(x); return rt60(o[0], SR)
t_lo, t_hi = tail_t60(reflect=0.3), tail_t60(reflect=0.8)
check('Reflect lengthens the tail', t_hi > t_lo * 1.5, f'{t_lo:.2f} s -> {t_hi:.2f} s')

# drag: more drag -> longer / denser smear (energy after the first 200 ms)
def smear_energy(drag):
    m = mk(drag=drag); x = np.zeros((2, SR * 2), np.float32); x[:, 100] = 1.0
    o = m.run(x); return rms(o[0, int(SR * 0.2):])
e0, e1 = smear_energy(0.0), smear_energy(1.0)
check('Drag changes the smear (energy after 200 ms)', e1 > e0 * 1.2, f'{e0:.5f} -> {e1:.5f}')

# mix 1 wet level on noise
noise = (np.random.default_rng(1).standard_normal((2, SR * 8)) * 0.1).astype(np.float32)
m = mk(); o = m.run(noise); ratio = rms(o[:, SR * 4:]) / rms(noise[:, SR * 4:])
check('wet level is sane on noise (0.2..1.2 x input)', 0.2 < ratio < 1.2, f'{ratio:.2f}')

# dampen darkens
def band_db(lo, hi, **kw):
    m = mk(**kw); o = m.run(noise)[0, SR * 3:].astype(np.float64)
    X = np.abs(np.fft.rfft(o * np.hanning(len(o)))) ** 2; f = np.fft.rfftfreq(len(o), 1 / SR)
    return 10 * np.log10(X[(f >= lo) & (f < hi)].sum() / X.sum())
d0, d1 = band_db(4000, 20000, dampen=0.0), band_db(4000, 20000, dampen=0.9)
check('Dampen darkens the tail (>6 dB less above 4 kHz)', d0 - d1 > 6, f'{d0:.1f} -> {d1:.1f} dB')

# tuned modes: the same scale note -> identical length, free mode stays continuous
def ir(**kw):
    m = mk(**kw); x = np.zeros((2, SR), np.float32); x[:, 100] = 1.0
    return m.run(x)[0]
a, b = ir(length=0.300, mode=2), ir(length=0.302, mode=2)
f1, f2 = ir(length=0.300), ir(length=0.302)
check('tuned mode snaps nearby Length values to the same pitch', np.abs(a - b).max() < 1e-3, f'max diff {np.abs(a-b).max():.2e}')
check('free mode keeps nearby Length values distinct', np.abs(f1 - f2).max() > 1e-3, f'max diff {np.abs(f1-f2).max():.2e}')
check('tuned mode changes the wash vs free mode', spec_diff(ir(mode=0), ir(mode=2), SR) > 1, f'{spec_diff(ir(mode=0), ir(mode=2), SR):.2f} dB')

# stereo decorrelation
m = mk(); x = np.zeros((2, SR * 3), np.float32); x[:, 100] = 1.0; o = m.run(x)
c = np.corrcoef(o[0, 2000:], o[1, 2000:])[0, 1]
check('decorrelated stereo tail', abs(c) < 0.5, f'corr {c:.2f}')

# stability: extreme settings + mode switching while running
bad = False
m = mk(length=1, drag=1, reflect=1, diffuse=1, dampen=0)
for md in range(7):
    m.set(P['mode'], md); o = m.run(noise[:, :SR * 2])
    bad |= not np.isfinite(o).all() or np.abs(o).max() > 1.0001
check('stable at extreme settings while switching modes', not bad, f'max {np.abs(o).max():.3f}')

# other sample rate
m = mk(sr=44100); x = np.zeros((2, 44100 * 8), np.float32); x[:, 100] = 1.0
r = rt60(m.run(x)[0], 44100)
check('44.1 kHz: tail is comparable', 0.5 < r < 12, f'{r:.2f} s')

# CPU
t0 = time.time(); mk(length=0.5, drag=0.5).run(noise[:, :SR * 4]); dt = time.time() - t0
check('runs at >= 12x realtime (wasmtime)', 4 / dt >= 12, f'{4/dt:.0f}x')
print('ALL PASS' if ok else 'SOME FAILED')
