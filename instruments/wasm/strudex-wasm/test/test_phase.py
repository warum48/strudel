import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000

def run_mod(path, P, BASE, inp=None, seconds=2, sr=SR, **kw):
    m = Mod(path, sr); b = dict(BASE); b.update(kw)
    for k, v in b.items(): m.set(P[k], v)
    if inp is None: inp = np.zeros((2, int(sr * seconds)), np.float32)
    return m.run(inp)

ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info); ok &= bool(cond)

t = np.arange(SR * 4) / SR
sine = (0.25 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)
noise = (np.random.default_rng(3).standard_normal((2, SR * 2)) * 0.1).astype(np.float32)
mono = np.vstack([noise[0], noise[0]])

PH_P = dict(rate=0, depth=1, fb=2, stages=3, width=4, mix=5, out=6)
PH_B = dict(rate=0.4, depth=0.6, fb=0.2, stages=0, width=0.6, mix=0.5, out=1)
P12_P = dict(rate=0, mode=1, depth=2, fb=3, drive=4, shape=5, mix=6, out=7)
P12_B = dict(rate=0.35, mode=1, depth=0.7, fb=0.35, drive=0.25, shape=0, mix=0.5, out=1)

def common(name, path, P, BASE):
    o = run_mod(path, P, BASE, seconds=1)
    check(f'{name}: silence in -> silence out', np.isfinite(o).all() and np.abs(o).max() < 1e-6)
    o = run_mod(path, P, BASE, noise, mix=0.0)
    check(f'{name}: mix 0 passes the dry signal unchanged', np.abs(o - noise).max() < 1e-4, f'max diff {np.abs(o-noise).max():.2e}')
    o = run_mod(path, P, BASE, np.vstack([sine, sine]), rate=2.0, depth=0.8)
    env = np.convolve(np.abs(o[0]), np.ones(480) / 480, 'same')[SR // 2:-SR // 2]
    E = np.abs(np.fft.rfft((env - env.mean()) * np.hanning(len(env)))); f = np.fft.rfftfreq(len(env), 1 / SR)
    band = (f > 1.5) & (f < 2.5)
    check(f'{name}: notches sweep at the LFO rate', E[band].max() > 3 * np.median(E[(f > 0.2) & (f < 20)]), f'peak {f[band][E[band].argmax()]:.2f} Hz')
    if 'width' in P:
        o = run_mod(path, P, BASE, mono, width=0)
        check(f'{name}: width 0 makes the channels equal', np.abs(o[0] - o[1]).max() < 1e-5, f'max diff {np.abs(o[0]-o[1]).max():.2e}')
    x = np.zeros((2, SR), np.float32); x[:, 100:600] = 0.4
    o0 = run_mod(path, P, BASE, x, fb=0.0, mix=1)
    o1 = run_mod(path, P, BASE, x, fb=0.95, mix=1)
    check(f'{name}: feedback adds resonance', rms(o1[:, :SR // 2]) > 1.3 * rms(o0[:, :SR // 2]), f'{rms(o0[:, :SR // 2]):.4f} -> {rms(o1[:, :SR // 2]):.4f}')
    hot = run_mod(path, P, BASE, (np.random.default_rng(5).standard_normal((2, SR * 2)) * 0.3).astype(np.float32), rate=6, depth=1, fb=0.95, mix=1)
    check(f'{name}: stable at extreme settings', np.isfinite(hot).all() and np.abs(hot).max() <= 1.0001, f'{np.abs(hot).max():.3f}')
    o = run_mod(path, P, BASE, sr=44100, seconds=1)
    check(f'{name}: 44.1 kHz finite and silent on silence', np.isfinite(o).all() and np.abs(o).max() < 1e-6)

common('phase', '../dist/phase.wasm', PH_P, PH_B)
common('phase12', '../dist/phase12.wasm', P12_P, P12_B)

# phase12 drive adds harmonics
sine2 = np.vstack([sine[:SR * 2], sine[:SR * 2]])
o0 = run_mod('../dist/phase12.wasm', P12_P, P12_B, sine2, drive=0.0, mix=1.0)
o1 = run_mod('../dist/phase12.wasm', P12_P, P12_B, sine2, drive=1.0, mix=1.0)
def h3(o):
    X = np.abs(np.fft.rfft(o[0, SR:] * np.hanning(SR))); f = np.fft.rfftfreq(SR, 1 / SR)
    band = lambda lo, hi: X[(f >= lo) & (f < hi)].sum()
    return band(1250, 1400) / (band(400, 480) + 1e-20)
check('phase12: drive adds harmonics', h3(o1) > 2 * h3(o0), f'{h3(o0):.3f} -> {h3(o1):.3f}')

print('ALL PASS' if ok else 'SOME FAILED')
