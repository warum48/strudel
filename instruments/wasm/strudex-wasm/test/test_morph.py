import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
SR = 48000
P = dict(x=0, y=1, bank=2, tilt=3, coarse=4, fine=5, glide=6, attack=7, decay=8, sustain=9, release=10, level=11, cutoff=12, res=13, pcv=14)
def fresh(**kw):
    m = Mod('../dist/morph.wasm', SR)
    base = dict(x=0.3, y=0.5, bank=0, tilt=0.5, coarse=0, fine=0, glide=0, attack=0.002, decay=0.4, sustain=0.8, release=0.3, level=1.0, cutoff=12000, res=0.1, pcv=12)
    base.update(kw)
    for k, v in base.items(): m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

# pitch + basic sanity
for note, want in ((57, 220.0), (69, 440.0), (45, 110.0)):
    m = fresh(); m.call('note_on', float(note), 1.0)
    o = m.run(n=SR)[0]
    seg = o[SR // 4:]
    f0 = f0_autocorr(seg[: SR // 2], SR)
    check(f'note {note}: pitch {want:.0f} Hz', np.isfinite(o).all() and np.abs(o).max() <= 1.0 + 1e-6 and abs(f0 - want) / want < 0.02,
          f'f0 {f0:.1f} peak {np.abs(o).max():.2f} rms {rms(seg):.3f}')

# THE point: a note that is already sounding changes shape when x / y / bank move
m = fresh(); m.call('note_on', 57.0, 1.0)
m.run(n=SR // 4)
a = m.run(n=SR // 2)[0]
m.set(P['x'], 0.95); m.set(P['y'], 0.1)
b = m.run(n=SR // 2)[0]
check('morph moves a sounding note (x/y)', spec_diff(a, b, SR) > 3.0, f'spectral distance {spec_diff(a, b, SR):.1f} dB')
m.set(P['bank'], 2)
c = m.run(n=SR // 2)[0]
check('bank switch moves a sounding note', spec_diff(b, c, SR) > 3.0, f'spectral distance {spec_diff(b, c, SR):.1f} dB')

# tilt brightens, y changes the colour
def centroid_of(**kw):
    m = fresh(**kw); m.call('note_on', 57.0, 1.0)
    return centroid(m.run(n=SR)[0][SR // 4:], SR)
c0, c1 = centroid_of(tilt=0.0), centroid_of(tilt=1.0)
check('tilt brightens the spectrum', c1 > c0 * 1.15, f'centroid {c0:.0f} -> {c1:.0f} Hz')
for bank in (0, 1, 2):
    a = fresh(bank=bank, y=0.0); a.call('note_on', 57.0, 1.0); oa = a.run(n=SR)[0][SR // 4:]
    b = fresh(bank=bank, y=1.0); b.call('note_on', 57.0, 1.0); ob = b.run(n=SR)[0][SR // 4:]
    check(f'bank {bank}: y changes the sound', spec_diff(oa, ob, SR) > 2.0, f'{spec_diff(oa, ob, SR):.1f} dB')

# cutoff
hi = centroid_of(cutoff=12000); lo = centroid_of(cutoff=250, res=0.0)
check('cutoff darkens the sound', lo < hi * 0.7, f'{lo:.0f} < {hi:.0f} Hz')

# envelope: silent before gate, attack, release
m = fresh(attack=0.05, decay=0.1, sustain=0.7, release=0.2)
pre = m.run(n=SR // 4)[0]
check('silent without a gate', rms(pre) < 1e-5)
m.call('note_on', 57.0, 1.0)
o = m.run(n=int(SR * 0.5))[0]
sm = np.convolve(np.abs(o), np.ones(240) / 240, 'same')
tpk = np.argmax(sm[: int(SR * 0.2)]) / SR
check('attack reaches its peak around the attack time', 0.03 < tpk < 0.12, f'peak at {tpk:.3f}s')
m.call('note_off')
o2 = m.run(n=SR)[0]
sm2 = np.convolve(np.abs(o2), np.ones(240) / 240, 'same')
check('release decays to silence', sm2[int(SR * 0.6)] < 0.02 * sm2[100] + 1e-4 and sm2[100] > 0.02,
      f'start {sm2[100]:.3f}, at 0.6 s {sm2[int(SR * .6)]:.5f}')

# CV: x input moves the spectrum like the knob
m = fresh(x=0.0); m.call('note_on', 57.0, 1.0)
a = m.run(n=SR, mods={0: np.zeros(SR, np.float32)})[0][SR // 4:]
m = fresh(x=0.0); m.call('note_on', 57.0, 1.0)
b = m.run(n=SR, mods={0: np.full(SR, 0.9, np.float32)})[0][SR // 4:]
check('X CV input morphs the oscillator', spec_diff(a, b, SR) > 3.0, f'{spec_diff(a, b, SR):.1f} dB')
# pitch CV
m = fresh(); m.call('note_on', 57.0, 1.0)
o = m.run(n=SR, mods={2: np.ones(SR, np.float32)})[0][SR // 4:]
f0 = f0_autocorr(o, SR)
check('pitch CV: +1.0 x 12 st doubles the pitch', abs(f0 - 440) < 8, f'{f0:.1f} Hz')

# long run stays finite and bounded, and CPU
t0 = time.time()
m = fresh(bank=1, x=0.7, y=0.3); m.call('note_on', 57.0, 1.0)
o = m.run(n=SR * 4)[0]
dt = time.time() - t0
check('4 s run: finite, bounded, no DC blow-up', np.isfinite(o).all() and np.abs(o).max() <= 1.0 + 1e-6 and abs(np.mean(o[-SR:])) < 0.02,
      f'peak {np.abs(o).max():.2f} mean {np.mean(o[-SR:]):.4f}')
print(f'  cpu: {4 / dt:.0f}x realtime')
print('ALL PASS' if ok else 'SOME FAILED')
