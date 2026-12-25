import sys
import numpy as np
sys.path.insert(0, '.')
from harness import *
from rv_utils import *
SR = 48000
PATH = '../dist/shred.wasm'
P = dict(mode=0, density=1, grain=2, chaos=3, tone=4, crush=5, feedback=6, drive=7, mix=8, out=9)
BASE = dict(mode=1, density=0.65, grain=0.35, chaos=0.6, tone=0.35, crush=0.35,
            feedback=0.35, drive=0.3, mix=0.8, out=0.7)

def mk(**kw):
    m = Mod(PATH, SR)
    b = dict(BASE)
    b.update(kw)
    for k, v in b.items():
        m.set(P[k], v)
    return m

ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

sil = np.zeros((2, SR), dtype=np.float32)
a = mk().run(sil)
b = mk().run(sil)
check('deterministic RNG: identical inputs give bit-identical output', np.array_equal(a, b))

noise = (np.random.default_rng(3).standard_normal((2, SR)) * 0.1).astype(np.float32)
o = mk(mix=0.0, out=1.0).run(noise)
check('mix 0 passes the dry signal unchanged', np.abs(o - noise).max() < 1e-4, f'max diff {np.abs(o-noise).max():.2e}')

crackle = mk(mode=0, mix=1.0, out=1.0).run(sil)
check('crackle mode generates audible static on silent input',
      np.isfinite(crackle).all() and rms(crackle[0]) > 0.005 and np.abs(crackle).max() <= 1.0001,
      f'rms {rms(crackle[0]):.4f} peak {np.abs(crackle).max():.3f}')
check('no DC offset in generated noise', abs(float(crackle[0].mean())) < 0.02, f'mean {crackle[0].mean():.4f}')

sparse = mk(mode=0, density=0.05, mix=1.0, out=1.0).run(sil)
dense = mk(mode=0, density=0.95, mix=1.0, out=1.0).run(sil)
check('density increases crackle activity', rms(dense[0]) > rms(sparse[0]) * 1.3,
      f'rms {rms(sparse[0]):.4f} -> {rms(dense[0]):.4f}')

lo_tone = mk(mode=0, tone=0.1, mix=1.0, out=1.0).run(sil)
hi_tone = mk(mode=0, tone=0.95, mix=1.0, out=1.0).run(sil)
c_lo, c_hi = centroid(lo_tone[0], SR), centroid(hi_tone[0], SR)
check('tone shifts the crackle spectrum upward', c_hi > c_lo * 1.3, f'{c_lo:.0f} -> {c_hi:.0f} Hz')

t = np.arange(SR // 2) / SR
sine_in = (0.3 * np.sin(2 * np.pi * 220 * t)).astype(np.float32)
clean = mk(mode=1, crush=0.0, chaos=0.0, feedback=0.0, density=0.0, mix=1.0, out=1.0).run(sine_in)
crushed = mk(mode=1, crush=0.95, chaos=0.0, feedback=0.0, density=0.0, mix=1.0, out=1.0).run(sine_in)
d_crush = spec_diff(clean[0, 2000:], crushed[0, 2000:], SR)
check('crush adds decimation / quantization grit', d_crush > 3,
      f'spectral diff {d_crush:.1f} dB')

mode_o = [mk(mode=m).run(sil)[0] for m in (0, 1, 2)]
d_cw, d_cs = spec_diff(mode_o[0], mode_o[2], SR), spec_diff(mode_o[0], mode_o[1], SR)
check('modes are clearly distinct at shipped defaults', d_cs > 3 and d_cw > 3,
      f'crackle/shred {d_cs:.1f} dB, crackle/wall {d_cw:.1f} dB')
check('wall is a denser sustained noise bed than crackle', rms(mode_o[2]) > rms(mode_o[0]) * 1.5,
      f'crackle rms {rms(mode_o[0]):.4f} -> wall rms {rms(mode_o[2]):.4f}')
check('default wet level is audible on a full mix', rms(mode_o[1]) > 0.035,
      f'default shred rms {rms(mode_o[1]):.4f}')

hot = (np.random.default_rng(5).standard_normal((2, SR * 2)) * 0.7).astype(np.float32)
extreme = mk(mode=2, density=1, grain=1, chaos=1, tone=1, crush=1,
             feedback=1, drive=1, mix=1, out=1.5).run(hot)
check('stable at extreme settings', np.isfinite(extreme).all() and np.abs(extreme).max() <= 1.0001,
      f'peak {np.abs(extreme).max():.4f}')

m = Mod(PATH, 44100)
for k, v in BASE.items():
    m.set(P[k], v)
o44 = m.run(n=44100 // 2)
check('44.1 kHz finite and bounded on silence', np.isfinite(o44).all() and np.abs(o44).max() <= 1.0001)

mute = mk(mix=1.0, out=0.0).run(sil)
check('out gain 0 gives silence', np.abs(mute).max() < 1e-6)

print('ALL PASS' if ok else 'SOME FAILED')
