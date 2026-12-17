import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
SR = 48000
P = dict(coarse=0, fine=1, mtrack=2, mratio=3, mfreq=4, mwave=5, fmidx=6, am=7, mmix=8, timbre=9, order=10, sym=11, shape=12, lpgmode=13, lpgdec=14, lpgatt=15, lpgbright=16, level=17, glide=18, mext=19, pcv=20, drift=21)
def fresh(**kw):
    m = Mod('../dist/buchla259.wasm', SR)
    base = dict(coarse=0, fine=0, mtrack=1, mratio=1.5, mfreq=4, mwave=0, fmidx=0, am=0, mmix=0, timbre=0, order=0, sym=0, shape=0, lpgmode=0, lpgdec=0.4, lpgatt=0.003, lpgbright=0.8, level=1.0, glide=0, mext=0, pcv=0, drift=0)
    base.update(kw)
    for k, v in base.items(): m.set(P[k], v)
    return m
def spec(o):
    n = len(o) // 2 * 2
    X = np.abs(np.fft.rfft(np.asarray(o[:n], np.float64) * np.hanning(n))) * 2 / n * 2  # ~amplitude for hann
    return X, np.fft.rfftfreq(n, 1 / SR)
def amp_at(o, f, w=15):
    X, fr = spec(o[:24000]); m = np.abs(fr - f) < w
    return float(X[m].max())
def db(x): return 20 * np.log10(x + 1e-12)
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info); ok &= bool(cond)

NOTE = 57; F0 = 220.0
# pure principal
m = fresh(); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
X, fr = spec(o); i = np.argmax(X)
thd = db(np.sqrt(np.sum(X[np.abs(fr - F0) > 20] ** 2)) / X[i])
check('principal is a pure 220 Hz sine', abs(fr[i] - F0) < 1.5 and thd < -50 and 0.3 < np.abs(o).max() < 1.0, f'f {fr[i]:.1f}, distortion {thd:.1f} dB, peak {np.abs(o).max():.2f}')

# FM sidebands follow Bessel functions: beta=1 -> J1/J0 = 0.5767
m = fresh(fmidx=1.0, mratio=1.5); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
c = amp_at(o, 220); sb = amp_at(o, 220 + 330)
check('FM beta=1: first sideband / carrier = J1(1)/J0(1)', abs(db(sb / c) - db(0.5767)) < 1.0, f'{db(sb/c):.2f} dB vs {db(0.5767):.2f} dB')
m = fresh(fmidx=2.4, mratio=1.5); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
check('FM beta=2.405: carrier nulls (J0 zero)', db(amp_at(o, 220) / amp_at(o, 550)) < -18, f'carrier {db(amp_at(o,220)/amp_at(o,550)):.1f} dB rel first sideband')

# AM / ring modulation: carrier 220, mod 660 (ratio 3), ring -> 440 + 880, carrier absent
m = fresh(am=1.0, mratio=3.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
a1, a2, ac, am_ = amp_at(o, 440), amp_at(o, 880), amp_at(o, 220), amp_at(o, 660)
check('ring modulation: sum + difference tones, no carrier', abs(db(a1 / a2)) < 1.0 and db(ac / a1) < -40 and db(am_ / a1) < -40, f'440:{db(a1):.1f} 880:{db(a2):.1f} 220:{db(ac):.1f} 660:{db(am_):.1f} dB')
m = fresh(am=0.5, mratio=3.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
check('AM 50%: carrier plus sidebands', db(amp_at(o, 220) / amp_at(o, 440)) > 0 and db(amp_at(o, 440)) > -30, f'carrier {db(amp_at(o,220)):.1f}, sb {db(amp_at(o,440)):.1f} dB')

# timbre: fold adds harmonics; symmetric => odd only; symmetry => even appear
cent = []
for T in (0.05, 0.3, 0.8):
    m = fresh(timbre=T, order=0.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]; cent.append(centroid(o, SR))
check('timbre raises brightness monotonically', cent[0] < cent[1] < cent[2], ' -> '.join(f'{c:.0f}' for c in cent) + ' Hz')
m = fresh(timbre=0.6, sym=0.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
odd = amp_at(o, 660); even = amp_at(o, 440)
check('symmetric fold: odd harmonics only', db(even / odd) < -45, f'3rd {db(odd):.1f}, 2nd {db(even):.1f} dB')
m = fresh(timbre=0.6, sym=0.6); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
odd = amp_at(o, 660); even = amp_at(o, 440)
check('symmetry control brings even harmonics', db(even / odd) > -20, f'3rd {db(odd):.1f}, 2nd {db(even):.1f} dB')
cc = []
for od in (0.0, 0.5, 1.0):
    m = fresh(timbre=0.4, order=od); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]; cc.append(centroid(o, SR))
check('order (cascaded folds) changes the spectrum', max(cc) - min(cc) > 300, ' / '.join(f'{c:.0f}' for c in cc) + ' Hz')
a = fresh(timbre=0.5, shape=0.0); a.call('note_on', float(NOTE), 1.0); oa = a.run(n=SR)[0][SR // 4:]
b = fresh(timbre=0.5, shape=1.0); b.call('note_on', float(NOTE), 1.0); ob = b.run(n=SR)[0][SR // 4:]
check('shape: sine fold vs triangle fold differ', spec_diff(oa, ob, SR) > 4, f'{spec_diff(oa, ob, SR):.1f} dB')

# alias test: strong fold + FM at C6
note_hi = 84; f_hi = 440 * 2 ** ((note_hi - 69) / 12)
m = fresh(timbre=0.9, order=1.0, fmidx=1.5, mratio=1.0); m.call('note_on', float(note_hi), 1.0); o = m.run(n=SR)[0][SR // 4:]
N = len(o) // 2 * 2; Xp = np.abs(np.fft.rfft(o[:N] * np.hanning(N))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR)
mask = np.ones_like(Xp, bool)
for k in range(1, int(24000 / f_hi) + 2): mask &= np.abs(fr - k * f_hi) > 25
print('  (inharmonic energy at max fold+FM, C6): %.1f dB' % (10 * np.log10(Xp[mask].sum() / Xp.sum())))
m = fresh(timbre=0.5, order=0.0); m.call('note_on', float(note_hi), 1.0); o = m.run(n=SR)[0][SR // 4:]
N = len(o) // 2 * 2; Xp = np.abs(np.fft.rfft(o[:N] * np.hanning(N))) ** 2
mask = np.ones_like(Xp, bool)
for k in range(1, int(24000 / f_hi) + 2): mask &= np.abs(fr - k * f_hi) > 25
al = 10 * np.log10(Xp[mask].sum() / Xp.sum())
check('moderate fold at C6 stays clean (4x oversampled)', al < -40, f'{al:.1f} dB')

# modulation oscillator output & free-running range
m = fresh(mmix=1.0, mratio=2.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
check('modulation oscillator audible at 2 x principal', db(amp_at(o, 440) / amp_at(o, 220)) > -12, f'{db(amp_at(o,440)/amp_at(o,220)):.1f} dB rel principal')
m = fresh(mtrack=0, mfreq=100.0, fmidx=2.0, mmix=0.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
check('free-running mod osc at 100 Hz: sidebands at 220 +- 100', amp_at(o, 320) > 0.1 * amp_at(o, 220) and amp_at(o, 120) > 0.1 * amp_at(o, 220), f'320:{db(amp_at(o,320)):.1f} 120:{db(amp_at(o,120)):.1f} car:{db(amp_at(o,220)):.1f}')
for w, name in ((1, 'triangle'), (2, 'square'), (3, 'saw')):
    m = fresh(mwave=w, fmidx=1.0, mratio=2.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR)[0][SR // 4:]
    m2 = fresh(mwave=0, fmidx=1.0, mratio=2.0); m2.call('note_on', float(NOTE), 1.0); o2 = m2.run(n=SR)[0][SR // 4:]
    check(f'mod wave {name} differs from sine', spec_diff(o, o2, SR) > 3 and np.isfinite(o).all(), f'{spec_diff(o,o2,SR):.1f} dB')

# external modulation input
m = fresh(mext=1.0, fmidx=1.0, mratio=1.0); m.call('note_on', float(NOTE), 1.0)
ext = sine(100, SR, SR, 1.0)
o = m.run(ext)[0][SR // 4:]
check('external input drives FM (sidebands at 220 +- 100)', amp_at(o, 320) > 0.2 * amp_at(o, 220) and amp_at(o, 120) > 0.2 * amp_at(o, 220), f'320:{db(amp_at(o,320)):.1f} 120:{db(amp_at(o,120)):.1f}')

# pitch CV input
m = fresh(pcv=12.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR, mods={2: np.ones(SR, np.float32)})[0][SR // 4:]
check('pitch CV: +1 x 12 st doubles the pitch', abs(f0_autocorr(o, SR) - 440) < 4, f'{f0_autocorr(o, SR):.1f} Hz')

# LPG: gating, decay, brightness falling with the vactrol
m = fresh(lpgmode=3, lpgdec=0.5, timbre=0.9, order=0.5, lpgbright=0.9); m.call('note_on', float(NOTE), 1.0)
a = m.run(n=SR // 2)[0]; m.call('note_off'); b = m.run(n=SR * 2)[0]
env = np.convolve(np.abs(b), np.ones(480) / 480, 'same')
tail_ratio = env[int(SR * 1.5)] / (env[200] + 1e-9)
c_early = centroid(b[:4800], SR); c_late = centroid(b[int(SR * 0.3):int(SR * 0.3) + 4800], SR)
check('LPG: sustains while gated, rings out after release', rms(a[SR // 4:]) > 0.1 and 0.0 <= tail_ratio < 0.05, f'gated rms {rms(a[SR//4:]):.2f}, tail ratio {tail_ratio:.4f}')
check('LPG: brightness falls as the vactrol decays', c_late < 0.8 * c_early, f'centroid {c_early:.0f} -> {c_late:.0f} Hz')
m = fresh(lpgmode=3); o = m.run(n=SR // 4)[0]
check('LPG closed without a gate (silent)', rms(o) < 1e-4)
m = fresh(lpgmode=0); o = m.run(n=SR // 4)[0]
check('LPG off: oscillator drones without a gate', rms(o) > 0.2, f'rms {rms(o):.2f}')
m = fresh(lpgmode=1, lpgdec=0.3, timbre=0.5); m.call('note_on', float(NOTE), 1.0); a = m.run(n=SR // 2)[0]
m.call('note_off'); b = m.run(n=SR)[0]
m2 = fresh(lpgmode=2, lpgdec=0.3, timbre=0.5); m2.call('note_on', float(NOTE), 1.0); a2 = m2.run(n=SR // 2)[0]
check('LPG modes 1 (VCA) and 2 (LP) both pass sound while gated', rms(a[SR // 4:]) > 0.1 and rms(a2[SR // 4:]) > 0.05, f'vca {rms(a[SR//4:]):.2f} lp {rms(a2[SR//4:]):.2f}')

# glide
m = fresh(glide=0.2); m.call('note_on', 45.0, 1.0); m.run(n=SR // 2); m.call('note_on', 57.0, 1.0)
o = m.run(n=SR)[0]
fa = f0_autocorr(o[int(SR * 0.04):int(SR * 0.14)], SR, 60, 1000); fb = f0_autocorr(o[int(SR * 0.8):], SR, 60, 1000)
check('glide passes through intermediate pitch then lands', 115 < fa < 215 and abs(fb - 220) < 3, f'{fa:.1f} -> {fb:.1f} Hz')

# drift stays musical
m = fresh(drift=1.0); m.call('note_on', float(NOTE), 1.0); o = m.run(n=SR * 4)[0]
fs = [f0_autocorr(o[int(SR * t): int(SR * t) + 12000], SR) for t in (0.5, 1.5, 2.5, 3.5)]
check('drift moves pitch slightly (<= 25 cents)', max(abs(1200 * np.log2(f / 220)) for f in fs) < 25, ' '.join(f'{f:.2f}' for f in fs))

# bounded + CPU
m = fresh(timbre=1.0, order=1.0, fmidx=12, mratio=7.3, am=1.0, mmix=1.0, lpgmode=3); m.call('note_on', 84.0, 1.0)
t0 = time.time(); o = m.run(n=SR * 10)[0]; dt_ = time.time() - t0
check('extreme settings stay finite and within +-1', np.isfinite(o).all() and np.abs(o).max() <= 1.0 + 1e-6, f'peak {np.abs(o).max():.3f}')
print(f'CPU: 10 s in {dt_:.2f} s -> {10/dt_:.0f}x realtime')
print('ALL PASS' if ok else 'SOME FAILED')
