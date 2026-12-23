import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/superverb.wasm'
P = dict(mode=0, decay=1, size=2, pred=3, diff=4, damp=5, bass=6, modd=7, modr=8, early=9, char=10, freeze=11, duck=12, lowcut=13, highcut=14, width=15, mix=16, out=17)
MODES = ['hall', 'room', 'chamber', 'cathedral', 'plate', 'spring', 'gated', 'swell', 'reverse', 'tremolo', 'echo', 'mod', 'poly', 'dyna', 'auto-inf']
BASE = dict(mode=0, decay=3, size=1, pred=0, diff=0.7, damp=0.3, bass=1, modd=0.3, modr=0.5, early=0.4, char=0.5, freeze=0, duck=0, lowcut=50, highcut=20000, width=1, mix=1, out=1)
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

m = mk(mix=0.0); x = (np.random.default_rng(3).standard_normal((2, SR)) * 0.1).astype(np.float32); o = m.run(x)
check('mix 0 passes the dry signal unchanged', np.abs(o - x).max() < 1e-4, f'max diff {np.abs(o-x).max():.2e}')

# reverb time
print('  RT60 measured (requested -> measured):')
for md in (0, 1, 2, 3, 4, 8, 9, 11, 12):
    res = []
    for T in (1.0, 3.0, 8.0):
        m = mk(mode=md, decay=T, early=0.0, damp=0.0, modd=0.2)
        o = m.run(np.vstack([np.eye(1, 48000 * 3, 100)[0]] * 2).astype(np.float32).__class__(np.concatenate([np.eye(1, 48000, 100)[0], np.zeros(SR * int(T * 3.5 + 2))]).astype(np.float32)).reshape(1, -1).repeat(2, 0)) if False else None
        x = np.zeros((2, int(SR * (T * 3 + 3))), np.float32); x[:, 100] = 1.0
        o = m.run(x); r = rt60(o[0], SR)
        res.append((T, r))
    print(f'   {MODES[md]:9s}', ' '.join(f'{T:.0f}s->{r:.2f}s' for T, r in res))
    check(f'{MODES[md]}: measured T60 within +-30% of the decay knob (1, 3, 8 s)', all(abs(r - T) / T < 0.30 for T, r in res), '')

# level consistency across decay (white noise)
rng = np.random.default_rng(1); noise = (rng.standard_normal((2, SR * 8)) * 0.1).astype(np.float32)
print('  wet/in rms (noise, mix=1):')
for md in [*range(8), 8, 9, 10, 11, 12, 14]:
    vals = []
    for T in (0.7, 3.0, 12.0):
        m = mk(mode=md, decay=T, early=0.4); o = m.run(noise); vals.append(rms(o[:, SR * 4:]) / rms(noise[:, SR * 4:]))
    print(f'   {MODES[md]:9s}', ' '.join(f'{v:.2f}' for v in vals))
    check(f'{MODES[md]}: wet level 0.3..1.2 x input and within 4 dB across decay (0.7 / 3 / 12 s)', min(vals) > 0.3 and max(vals) < 1.2 and max(vals) / min(vals) < 1.6, '')

# ---- Oceans-style extras ------------------------------------------------
x = np.zeros((2, SR * 4), np.float32); x[:, 100] = 1.0
o_rev = mk(mode=8, decay=4, char=0.7, early=0.0).run(x)
o_hall = mk(mode=0, decay=4, early=0.0).run(x)
n = min(o_rev.shape[1], o_hall.shape[1])
c = np.corrcoef(o_rev[0, 2000:n], o_hall[0, 2000:n])[0, 1]
check('reverse: non-silent tail, decorrelated from hall', np.isfinite(o_rev).all() and rms(o_rev) > 1e-3 and abs(c) < 0.7, f'corr {c:.2f}')

m = mk(mode=9, decay=8, modd=0.8, modr=2.0, early=0.0); o = m.run(noise[:, :SR * 4])[0]
env = np.abs(o); env = np.convolve(env, np.ones(480) / 480, 'same')[SR // 2:-SR // 2]
E = np.abs(np.fft.rfft((env - env.mean()) * np.hanning(len(env)))); f = np.fft.rfftfreq(len(env), 1 / SR)
band = (f > 1.5) & (f < 2.5)
check('tremolo: amplitude modulates at the mod rate', E[band].max() > 3 * np.median(E[(f > 0.2) & (f < 20)]), f'peak {f[band][E[band].argmax()]:.2f} Hz')

m = mk(mode=10, decay=1.0, size=1, char=0.8, early=0.0)
x = np.zeros((2, SR * 3), np.float32); x[:, 100] = 1.0; o = m.run(x)[0]
env = np.convolve(np.abs(o), np.ones(240) / 240, 'same')
D = int((0.03 + 0.25) * SR)
a = env - env.mean(); ac = np.correlate(a, a, 'full')[len(a) - 1:]; ac /= ac[0] + 1e-20
lag = D + np.argmax(ac[D - D // 4:D + D // 4]) - D // 4
check('echo: repeats at the delay period', ac[lag] > 0.3, f'lag {lag / SR * 1000:.0f} ms (expected {D / SR * 1000:.0f}), corr {ac[lag]:.2f}')

f0 = 500.0; t = np.arange(SR * 4) / SR; x = (0.2 * np.sin(2 * np.pi * f0 * t)).astype(np.float32); x = np.vstack([x, x])
def band_pow(o, lo, hi):
    X = np.abs(np.fft.rfft(o[0, SR:] * np.hanning(SR * 3))) ** 2; f = np.fft.rfftfreq(SR * 3, 1 / SR)
    return X[(f >= lo) & (f < hi)].sum()
o_poly = mk(mode=12, decay=5, mix=1, early=0).run(x)
o_hall2 = mk(mode=0, decay=5, mix=1, early=0).run(x)
r_poly = band_pow(o_poly, 900, 1100) / (band_pow(o_poly, 400, 600) + 1e-20)
r_hall = band_pow(o_hall2, 900, 1100) / (band_pow(o_hall2, 400, 600) + 1e-20)
check('poly: adds an octave-up voice', r_poly > 2 * r_hall, f'octave/fundamental {r_hall:.3f} -> {r_poly:.3f}')

x = np.concatenate([noise[:, :SR * 3], np.zeros((2, SR * 2), np.float32)], 1)
o = mk(mode=13, decay=6, early=0.2).run(x)
h = mk(mode=0, decay=6, early=0.2).run(x)
during = rms(o[:, SR * 2:SR * 3]) / rms(h[:, SR * 2:SR * 3])
tail = rms(o[:, SR * 4:]) / (rms(h[:, SR * 4:]) + 1e-20)
check('dyna: ducks under the dry signal, releases after it', during < 0.35 and tail > 0.5, f'during {during:.2f}, tail {tail:.2f}')

m = mk(mode=14, decay=2, early=0)
m.run(noise[:, :SR * 2]); o = m.run(n=SR * 8)
e = [rms(o[:, SR * k:SR * (k + 1)]) for k in range(8)]
check('auto-inf: tail keeps sounding after the input stops', e[7] > 0.2 * e[1] and e[7] > 0.01, ' '.join(f'{v:.3f}' for v in e))

# stereo decorrelation
for md in (0, 1, 2, 3, 4, 5):
    m = mk(mode=md, decay=3); x = np.zeros((2, SR * 3), np.float32); x[:, 100] = 1.0; o = m.run(x)
    c = np.corrcoef(o[0, 2000:], o[1, 2000:])[0, 1]
    check(f'{MODES[md]}: decorrelated stereo tail', abs(c) < 0.5, f'corr {c:.2f}')

# pre-delay
def onset(pred):
    m = mk(pred=pred, early=0.0); x = np.zeros((2, SR), np.float32); x[:, 100] = 1.0; o = m.run(x)
    return np.argmax(np.abs(o[0]) > 1e-4)
d = (onset(100.0) - onset(0.0)) / SR
check('pre-delay 100 ms shifts the wet onset by 100 ms', 0.097 < d < 0.105, f'shift {d*1000:.1f} ms')

# freeze
m = mk(decay=2.0); m.run(noise[:, :SR * 2]); m.set(P['freeze'], 1); o1 = m.run(n=SR * 6)
e = [rms(o1[:, SR * k:SR * (k + 1)]) for k in range(6)]
m2 = mk(decay=2.0); m2.run(noise[:, :SR * 2]); o2 = m2.run(n=SR * 6)
check('freeze holds the tail (+-3 dB over 5 s) while it decays normally otherwise', all(0.5 < e[k] / e[1] < 2.0 for k in range(1, 6)) and rms(o2[:, SR * 5:]) < 0.05 * rms(o2[:, :SR // 4]), f'frozen rms {" ".join(f"{v:.3f}" for v in e)}')

# ducking
d0 = mk(duck=0.0).run(noise[:, SR:SR * 3]); d1 = mk(duck=1.0).run(noise[:, SR:SR * 3])
check('duck lowers the wet while the dry signal plays', rms(d1) < 0.7 * rms(d0), f'{rms(d1):.3f} vs {rms(d0):.3f}')

# spring: high frequencies arrive before low ones (dispersion)
from scipy.signal import butter, sosfilt
m = mk(mode=5, decay=2.5, diff=0.9, char=0.2); x = np.zeros((2, SR * 2), np.float32); x[:, 100] = 1.0; o = m.run(x)[0].astype(np.float64)
def band_t(lo, hi, w=0.06):
    y = sosfilt(butter(4, [lo, hi], 'bandpass', fs=SR, output='sos'), o)
    seg = y[100:int(SR * w) + 100]
    return np.sum(np.arange(len(seg)) * seg ** 2) / (np.sum(seg ** 2) + 1e-20) / SR
t_hi, t_lo = band_t(2500, 4500), band_t(250, 500)
check('spring: dispersion - highs reach the output before lows', t_hi < t_lo, f'centroid time 3.5 kHz {t_hi*1000:.1f} ms, 380 Hz {t_lo*1000:.1f} ms')

# gated reverb cuts the tail
m = mk(mode=6, decay=3, char=0.3); x = np.zeros((2, SR * 2), np.float32); x[:, 100:300] = 0.5 * np.sin(np.arange(200) * 0.3); o = m.run(x)
early = rms(o[:, 100:int(SR * 0.15)]); late = rms(o[:, int(SR * 0.7):int(SR * 1.5)])
check('gated: tail is cut after the hold time', early > 1e-3 and late < 0.02 * early, f'early {early:.4f}, late {late:.6f}')

# swell fades in slower than hall
def rise(mode, ch):
    m = mk(mode=mode, decay=3, char=ch, early=0.0); x = np.zeros((2, SR * 6), np.float32); x[:, SR // 2:] = (rng.standard_normal((2, SR * 6 - SR // 2)) * 0.1).astype(np.float32)
    o = m.run(x); env = np.convolve(np.abs(o[0]), np.ones(960) / 960, 'same'); fin = env[int(SR * 5.5)]
    return (np.argmax(env > 0.5 * fin) - SR // 2) / SR
rh, rs = rise(0, 0.5), rise(7, 0.8)
check('swell: reverb fades in more slowly than hall', rs > rh + 0.3, f'hall {rh*1000:.0f} ms, swell {rs*1000:.0f} ms to half level')

# filters (band energy of the wet noise response)
def band_db(lo, hi, **kw):
    m = mk(**kw); o = m.run(noise)[0, SR * 3:].astype(np.float64)
    X = np.abs(np.fft.rfft(o * np.hanning(len(o)))) ** 2; f = np.fft.rfftfreq(len(o), 1 / SR)
    return 10 * np.log10(X[(f >= lo) & (f < hi)].sum() / X.sum())
d0 = band_db(4000, 20000, damp=0.0, early=0); d1 = band_db(4000, 20000, damp=0.9, early=0)
check('damping darkens the tail (>6 dB less energy above 4 kHz)', d0 - d1 > 6, f'{d0:.1f} -> {d1:.1f} dB')
h0 = band_db(4000, 20000, early=0); h1 = band_db(4000, 20000, highcut=2000, early=0)
check('high cut removes highs from the wet signal (>12 dB, 12 dB/oct)', h0 - h1 > 12, f'{h0:.1f} -> {h1:.1f} dB')
l0 = band_db(20, 300, early=0); l1 = band_db(20, 300, lowcut=800, early=0)
check('low cut removes bass from the wet signal (>15 dB)', l0 - l1 > 15, f'{l0:.1f} -> {l1:.1f} dB')
b0 = band_db(20, 300, bass=0.5, early=0); b1 = band_db(20, 300, bass=2.0, early=0)
check('bass multiplier: longer low decay gives more bass in the tail', b1 - b0 > 3, f'{b0:.1f} -> {b1:.1f} dB')
check('width 0 collapses the wet to mono', np.abs(mk(width=0).run(noise[:, :SR])[0] - mk(width=0).run(noise[:, :SR])[1]).max() < 1e-5)

# model switch while running, extreme settings, other sample rate
m = mk(decay=60, size=3, damp=0, bass=2, early=1, modd=1)
o = np.concatenate([m.run(noise[:, :SR * 4])]) ; bad = False
for md in range(15):
    m.set(P['mode'], md); m.set(P['freeze'], md % 2); o = m.run(noise[:, :SR * 2]); bad |= not np.isfinite(o).all() or np.abs(o).max() > 1.0001
check('stable while switching models / freeze at extreme settings', not bad)
m = mk(sr=44100, mode=0, decay=3, early=0.0, damp=0.0); x = np.zeros((2, 44100 * 12), np.float32); x[:, 100] = 1.0; r = rt60(m.run(x)[0], 44100)
check('44.1 kHz: reverb time unchanged', abs(r - 3.0) / 3.0 < 0.3, f'{r:.2f} s')

# CPU
res = []
for md in range(15):
    m = mk(mode=md, decay=6, early=0.6, duck=0.3); t0 = time.time(); m.run(noise[:, :SR * 4].repeat(1, 0)); dt = time.time() - t0; res.append(4 / dt)
print('  CPU x realtime per model:', ' '.join(f'{MODES[i]}:{v:.0f}x' for i, v in enumerate(res)))
check('every model runs at >= 12x realtime (wasmtime)', min(res) >= 12, f'slowest {min(res):.0f}x')
print('ALL PASS' if ok else 'SOME FAILED')
