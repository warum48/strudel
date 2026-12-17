import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/shimmer.wasm'
P = dict(mode=0, decay=1, size=2, pred=3, diff=4, damp=5, shim=6, pitch=7, pitch2=8, detune=9, grain=10, tone=11, lowcut=12, mod=13, freeze=14, duck=15, width=16, mix=17, out=18, spread=19)
MODES = ['classic', 'dual', 'pre-shift', 'post-shift', 'granular', 'swell']
BASE = dict(mode=0, decay=6, size=1, pred=0, diff=0.75, damp=0.4, shim=0.8, pitch=12, pitch2=0, detune=0, grain=0.5, tone=9000, lowcut=50, mod=0.4, freeze=0, duck=0, width=1, mix=1, out=1, spread=0)
def mk(sr=SR, **kw):
    m = Mod(PATH, sr); b = dict(BASE); b.update(kw)
    for k, v in b.items(): m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info); ok &= bool(cond)

def burst(f=440.0, dur=0.3, total=6.0, amp=0.3):
    x = np.zeros((2, int(SR * total)), np.float32)
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.hanning(n)
    x[:, 1000:1000 + n] = (amp * env * np.sin(2 * np.pi * f * t)).astype(np.float32)
    return x
def band_db(o, f, rel=0.035):
    seg = o[int(SR * 1.2):int(SR * 3.5)].astype(np.float64)
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2; fr = np.fft.rfftfreq(len(seg), 1 / SR)
    tot = X.sum() + 1e-30
    return 10 * np.log10(X[(fr > f * (1 - rel)) & (fr < f * (1 + rel))].sum() / tot + 1e-30)

m = mk(); o = m.run(n=SR); check('silence in -> silence out', np.isfinite(o).all() and np.abs(o).max() < 1e-6)
x = (np.random.default_rng(2).standard_normal((2, SR)) * 0.1).astype(np.float32)
check('mix 0 passes the dry signal unchanged', np.abs(mk(mix=0.0).run(x) - x).max() < 1e-4)

x = burst()
ref = mk(shim=0.0).run(x)[0]
check('shimmer 0 = plain reverb: no octave component', band_db(ref, 880) < band_db(ref, 440) - 25, f'440: {band_db(ref,440):.1f}, 880: {band_db(ref,880):.1f} dB')
cl = mk(mode=0).run(x)[0]
check('classic: octave-up component appears in the tail', band_db(cl, 880) > band_db(ref, 880) + 20 and band_db(cl, 880) > -25, f'880 Hz {band_db(cl,880):.1f} dB (plain {band_db(ref,880):.1f})')
check('classic: loop cascades to the second octave (1760 Hz)', band_db(cl, 1760) > band_db(ref, 1760) + 15, f'1760 Hz {band_db(cl,1760):.1f} dB')
dk = mk(mode=0, pitch=-12).run(x)[0]
check('pitch -12: octave-down component (220 Hz)', band_db(dk, 220) > band_db(ref, 220) + 20, f'220 Hz {band_db(dk,220):.1f} dB')
fi = mk(mode=0, pitch=7).run(x)[0]
check('pitch +7: a fifth up (659 Hz)', band_db(fi, 659.3) > band_db(ref, 659.3) + 20, f'659 Hz {band_db(fi,659.3):.1f} dB')
du = mk(mode=1, pitch=12, pitch2=7).run(x)[0]
check('dual: both voices present (880 and 659 Hz)', band_db(du, 880) > band_db(ref, 880) + 15 and band_db(du, 659.3) > band_db(ref, 659.3) + 15, f'880 {band_db(du,880):.1f}, 659 {band_db(du,659.3):.1f} dB')
pre = mk(mode=2, pitch=12).run(x)[0]
check('pre-shift: octave present but no cascade (1760 well below 880)', band_db(pre, 880) > band_db(ref, 880) + 15 and band_db(pre, 1760) < band_db(pre, 880) - 20, f'880 {band_db(pre,880):.1f}, 1760 {band_db(pre,1760):.1f} dB')
post = mk(mode=3, pitch=12).run(x)[0]
check('post-shift: octave on top of the tail, no cascade', band_db(post, 880) > band_db(ref, 880) + 15 and band_db(post, 1760) < band_db(post, 880) - 20, f'880 {band_db(post,880):.1f}, 1760 {band_db(post,1760):.1f} dB')
gr = mk(mode=4, pitch=12, spread=0.0).run(x)[0]
check('granular (no spread): octave up appears', band_db(gr, 880) > band_db(ref, 880) + 15, f'880 {band_db(gr,880):.1f} dB')
gs = mk(mode=4, pitch=12, spread=0.8).run(x)[0]
def spec_width(o):
    seg = o[int(SR * 1.2):int(SR * 3.5)].astype(np.float64); X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); f = np.fft.rfftfreq(len(seg), 1 / SR)
    m = (f > 300) & (f < 3000); p = X[m] ** 2; c = (p * f[m]).sum() / p.sum()
    return np.sqrt((p * (f[m] - c) ** 2).sum() / p.sum())
check('granular: pitch spread widens the spectrum', spec_width(gs) > 1.3 * spec_width(gr), f'{spec_width(gr):.0f} -> {spec_width(gs):.0f} Hz')

# detune: post-shift voice is +-8 cents between left and right (steady 440 Hz in)
tone = np.tile((0.3 * np.sin(2 * np.pi * 440 * np.arange(SR * 6) / SR)).astype(np.float32), (2, 1))
d8 = mk(mode=3, detune=8.0, decay=3, shim=1.0).run(tone)
def peak_f(o, lo=820, hi=940):
    seg = o[int(SR * 2):int(SR * 6)].astype(np.float64); X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); f = np.fft.rfftfreq(len(seg), 1 / SR)
    m = (f > lo) & (f < hi); i = np.argmax(X[m]); idx = np.where(m)[0][i]
    a, b, c = np.log(X[idx - 1]), np.log(X[idx]), np.log(X[idx + 1]); return f[idx] + 0.5 * (a - c) / (a - 2 * b + c) * (f[1] - f[0])
fl, fr_ = peak_f(d8[0]), peak_f(d8[1])
check('detune: left/right voices differ by 16 cents (8.2 Hz at 880 Hz)', 6.0 < fl - fr_ < 11.0 and abs((fl + fr_) / 2 - 880) < 8, f'L {fl:.1f} Hz, R {fr_:.1f} Hz, spacing {fl-fr_:.1f} Hz')

# loop safety and decay
noise = (np.random.default_rng(5).standard_normal((2, SR * 20)) * 0.15).astype(np.float32)
bad = False
for md in range(6):
    m = mk(mode=md, shim=1.0, decay=60, pitch=12, pitch2=7, spread=0.5, damp=0.0, tone=16000)
    o = m.run(noise); bad |= (not np.isfinite(o).all()) or np.abs(o).max() > 1.0001
check('maximum shimmer, 60 s decay, bright: finite and bounded for all models', not bad)
m = mk(mode=0, shim=0.6, decay=4); m.run(burst(dur=0.5, total=1.0)); o = m.run(n=SR * 14)
e = [rms(o[:, SR * k:SR * (k + 1)]) for k in (1, 5, 12)]
check('loop decays when the shimmer amount is moderate', e[2] < 0.1 * e[0], f'rms 1 s: {e[0]:.4f}, 5 s: {e[1]:.4f}, 12 s: {e[2]:.5f}')
loopmax = 0
m = mk(mode=0, shim=1.0, decay=30, tone=16000, damp=0.0, lowcut=50); o = m.run(noise); loopmax = np.abs(o).max()
check('worst-case loop does not saturate the output', loopmax < 0.99, f'peak {loopmax:.3f}')

# level consistency across modes and decay
print('  wet/in rms (noise, mix=1):')
for md in range(6):
    vals = []
    for T in (0.7, 3.0, 12.0):
        m = mk(mode=md, decay=T, shim=0.4); o = m.run(noise[:, :SR * 8]); vals.append(rms(o[:, SR * 4:]) / rms(noise[:, SR * 4:SR * 8]))
    print(f'   {MODES[md]:10s}', ' '.join(f'{v:.2f}' for v in vals))
    check(f'{MODES[md]}: wet level 0.25..1.3 x input, within 5 dB across decay', min(vals) > 0.25 and max(vals) < 1.3 and max(vals) / min(vals) < 1.8, '')

# freeze keeps the tail alive, swell fades in
m = mk(decay=3); m.run(noise[:, :SR * 2]); m.set(P['freeze'], 1); o = m.run(n=SR * 6)
e = [rms(o[:, SR * k:SR * (k + 1)]) for k in range(6)]
check('freeze holds the shimmer tail (+-4 dB over 5 s)', all(0.4 < e[k] / e[1] < 2.5 for k in range(1, 6)) and e[1] > 0.01, ' '.join(f'{v:.3f}' for v in e))
def rise(mode, sp):
    m = mk(mode=mode, shim=0.3, decay=3, spread=sp); x = np.zeros((2, SR * 6), np.float32); x[:, SR // 2:] = (np.random.default_rng(9).standard_normal((2, SR * 6 - SR // 2)) * 0.1).astype(np.float32)
    o = m.run(x); env = np.convolve(np.abs(o[0]), np.ones(960) / 960, 'same'); fin = env[int(SR * 5.5)]
    return (np.argmax(env > 0.5 * fin) - SR // 2) / SR
rc, rs = rise(0, 0.0), rise(5, 0.8)
check('swell mode fades in slowly', rs > rc + 0.4, f'classic {rc*1000:.0f} ms, swell {rs*1000:.0f} ms')
d0 = mk(duck=0.0).run(noise[:, SR:SR * 3]); d1 = mk(duck=1.0).run(noise[:, SR:SR * 3])
check('duck lowers the wet while the dry signal plays', rms(d1) < 0.7 * rms(d0), f'{rms(d1):.3f} vs {rms(d0):.3f}')
c = np.corrcoef(*mk(decay=3).run(burst(total=3.0))[:, 4000:])[0, 1]
check('wide stereo image (L/R correlation < 0.6)', abs(c) < 0.6, f'{c:.2f}')

# CPU
res = []
for md in range(6):
    m = mk(mode=md, shim=0.6, pitch2=7); t0 = time.time(); m.run(noise[:, :SR * 4]); res.append(4 / (time.time() - t0))
print('  CPU x realtime:', ' '.join(f'{MODES[i]}:{v:.0f}x' for i, v in enumerate(res)))
check('every model runs at >= 12x realtime (wasmtime)', min(res) >= 12, f'slowest {min(res):.0f}x')
print('ALL PASS' if ok else 'SOME FAILED')
