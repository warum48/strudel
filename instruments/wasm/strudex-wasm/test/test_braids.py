import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
SR = 48000
P = dict(model=0, timbre=1, color=2, coarse=3, fine=4, fm=5, vibd=6, vibr=7, glide=8, level=9, atk=10, dec=11, sus=12, rel=13, vca=14, envt=15, envc=16, envp=17, bits=18, rate=19, drive=20)
NAMES = ['csaw','morph','saw+sqr','sine/tri fold','buzz','sync','triple saw','saw swarm','fm','fb fm','vowel','wavetable','additive','pluck','noise','kick','hat','snare','dust','bells','toy']
def fresh(model, **kw):
    m = Mod('../dist/braids.wasm', SR)
    base = dict(model=model, timbre=0.5, color=0.5, coarse=0, fine=0, fm=0, vibd=0, vibr=5, glide=0, level=1.0, atk=0.002, dec=0.4, sus=0.8, rel=0.3, vca=0, envt=0, envc=0, envp=0, bits=16, rate=1, drive=0)
    base.update(kw)
    for k, v in base.items(): m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

PITCHED = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 20]
COLOR0 = {20}
note = 57; f_exp = 440 * 2 ** ((note - 69) / 12)
for md in range(21):
    m = fresh(md, color=0.0 if md in COLOR0 else 0.5); m.call('note_on', float(note), 1.0)
    o = m.run(n=SR)[0]
    seg = o[SR // 4:]
    fin = np.isfinite(o).all(); pk = np.abs(o).max(); r = rms(seg)
    cond = fin and pk <= 1.0 + 1e-6 and r > 0.005
    info = f'rms {r:.3f} peak {pk:.2f}'
    if md in PITCHED:
        f0 = f0_autocorr(seg[: SR // 2], SR)
        cond &= abs(f0 - f_exp) / f_exp < 0.02
        info += f' f0 {f0:.1f} (want {f_exp:.1f})'
    check(f'model {md:2d} {NAMES[md]}', cond, info)

# timbre changes spectrum (centroid)
for md in (1, 2, 4, 6, 7, 8, 9, 11, 12, 13):
    c = []
    for T in (0.1, 0.9):
        m = fresh(md, timbre=T); m.call('note_on', 57.0, 1.0)
        o = m.run(n=SR)[0][SR // 4:]; c.append(centroid(o, SR))
    check(f'timbre moves spectrum: model {md} {NAMES[md]}', abs(c[1] - c[0]) > 0.05 * min(c), f'centroid {c[0]:.0f} -> {c[1]:.0f} Hz')
for md in (0, 1, 2, 4, 5, 8, 9, 10, 11, 12, 13):
    outs = []
    for C in (0.1, 0.9):
        m = fresh(md, color=C); m.call('note_on', 57.0, 1.0)
        outs.append(m.run(n=SR)[0][SR // 4:])
    d = spec_diff(outs[0], outs[1], SR)
    check(f'color changes the sound: model {md} {NAMES[md]}', d > 3.0, f'spectral distance {d:.1f} dB')

# aliasing of the band-limited saw
note_hi = 96; f_hi = 440 * 2 ** ((note_hi - 69) / 12)
m = fresh(0, timbre=0.5, color=0.0); m.call('note_on', float(note_hi), 1.0)
o = m.run(n=SR)[0][SR // 4:]
N = len(o) // 2 * 2; X = np.abs(np.fft.rfft(o[:N] * np.hanning(N))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR)
mask = np.ones_like(X, bool)
for k in range(1, int(24000 / f_hi) + 2):
    mask &= np.abs(fr - k * f_hi) > 4 * SR / N * 4
alias_db = 10 * np.log10(X[mask].sum() / X.sum())
check('csaw @ C7: PolyBLEP alias energy below -25 dB (naive saw is -12.8 dB)', alias_db < -25, f'{alias_db:.1f} dB')

# envelope: attack and release
m = fresh(1, vca=1, atk=0.05, dec=0.1, sus=0.7, rel=0.2, level=1.0); m.call('note_on', 57.0, 1.0)
o = m.run(n=int(SR * 0.5))[0]
env = np.abs(o); win = 240
smooth = np.convolve(env, np.ones(win) / win, 'same')
tpk = np.argmax(smooth[: int(SR * 0.2)]) / SR
check('ADSR attack reaches peak around atk time', 0.03 < tpk < 0.12, f'peak at {tpk:.3f}s')
m.call('note_off'); o2 = m.run(n=SR)[0]
sm2 = np.convolve(np.abs(o2), np.ones(win) / win, 'same')
check('ADSR release decays to silence', sm2[int(SR * 0.6)] < 0.02 * sm2[100] + 1e-4 and sm2[100] > 0.02, f'start {sm2[100]:.3f}, at 0.6 s {sm2[int(SR*.6)]:.5f}')
m2 = fresh(1, vca=1); o = m2.run(n=SR // 4)[0]
check('vca envelope mode is silent without a gate', rms(o) < 1e-4)

# glide
m = fresh(0, glide=0.25); m.call('note_on', 45.0, 1.0); m.run(n=SR // 2)
m.call('note_on', 57.0, 1.0)
o = m.run(n=int(SR * 1.2))[0]
f_a = f0_autocorr(o[int(SR * 0.05): int(SR * 0.17)], SR, 60, 1000); f_b = f0_autocorr(o[int(SR * 1.0):], SR, 60, 1000)
check('glide passes through intermediate pitch then lands', 110 * 1.1 < f_a < 220 * 0.97 and abs(f_b - 220) < 3, f'early {f_a:.1f} Hz, late {f_b:.1f} Hz')

# pitch modulation input (MOD[2]) and fm depth
m = fresh(0, fm=12); m.call('note_on', 57.0, 1.0)
mod = np.ones(SR, dtype=np.float32)
o = m.run(n=SR, mods={2: mod})[0][SR // 4:]
check('audio-rate pitch input: +1.0 x 12 st doubles the pitch', abs(f0_autocorr(o, SR) - 440) < 6, f'{f0_autocorr(o, SR):.1f} Hz')
# timbre modulation input (MOD[0]) acts like the knob
m = fresh(1, timbre=0.0); m.call('note_on', 57.0, 1.0)
a = m.run(n=SR)[0][SR // 4:]
m = fresh(1, timbre=0.0); m.call('note_on', 57.0, 1.0)
b = m.run(n=SR, mods={0: np.full(SR, 0.9, np.float32)})[0][SR // 4:]
check('timbre mod input changes the sound like the knob', abs(centroid(a, SR) - centroid(b, SR)) > 100, f'{centroid(a,SR):.0f} vs {centroid(b,SR):.0f} Hz')

# env -> timbre
m = fresh(1, vca=0, timbre=0.1, envt=0.8, atk=0.4, dec=1.0, sus=1.0); m.call('note_on', 57.0, 1.0)
o = m.run(n=SR * 2)[0]
c1 = centroid(o[:SR // 8], SR); c2 = centroid(o[SR:], SR)
check('env -> timbre sweeps the spectrum over time', abs(c2 - c1) > 100, f'{c1:.0f} -> {c2:.0f} Hz')

# bit / rate reduction
m = fresh(3, bits=3); m.call('note_on', 57.0, 1.0); o = m.run(n=SR // 2)[0][2000:]
levels = len(np.unique(np.round(o, 5)))
check('bit reduction quantises the output', levels <= 20, f'{levels} distinct levels')
m = fresh(3, rate=16); m.call('note_on', 57.0, 1.0); o = m.run(n=SR // 2)[0][2000:]
runs = np.mean(np.diff(o) == 0)
check('rate reduction holds samples', runs > 0.8, f'{runs*100:.0f}% repeated samples')

# retrigger of percussive models
for md in (13, 15, 16, 17, 19):
    m = fresh(md, color=0.2); m.call('note_on', 57.0, 1.0); o1 = m.run(n=SR)[0]
    e_early = rms(o1[:SR // 10]); e_late = rms(o1[-SR // 10:])
    m.call('note_on', 57.0, 1.0); o2 = m.run(n=SR // 10)[0]
    check(f'percussive model {md} {NAMES[md]} decays and retriggers', e_early > 5 * e_late + 1e-4 and rms(o2) > 0.5 * e_early, f'early {e_early:.3f} late {e_late:.5f} retrig {rms(o2):.3f}')

# CPU
tot = 0
for md in range(21):
    m = fresh(md, drive=0.3); m.call('note_on', 57.0, 1.0)
    t0 = time.time(); m.run(n=SR * 2); dt_ = time.time() - t0
    tot = max(tot, dt_); 
    if md in (7, 11, 12, 16, 19): print(f'  cpu model {md} {NAMES[md]}: {2/dt_:.0f}x realtime')
print(f'slowest model: {2/tot:.0f}x realtime')
print('ALL PASS' if ok else 'SOME FAILED')
