# Smoke tests for dist/monsoon.wasm: vendored Parasites Clouds DSP.
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from harness import Mod, rms, sine
HERE = os.path.dirname(__file__)
SR = 48000
m = Mod(os.path.join(HERE, '..', 'dist', 'monsoon.wasm'), SR, block=128)

# all 6 modes render finite, non-silent stereo audio at 48 kHz (32k core resampled)
inp = np.vstack([sine(220, SR * 2, SR, 0.4), sine(330, SR * 2, SR, 0.3)])
for mode in range(6):
    m.call('init', float(SR))
    m.set(0, mode); m.set(1, 0); m.set(2, 0); m.set(3, 0)
    m.set(4, 0.4); m.set(5, 0.5); m.set(6, 0); m.set(7, 0.75); m.set(8, 0.5)
    m.set(9, 0.8); m.set(10, 0.5); m.set(11, 0.0); m.set(12, 0.2)
    m.set(13, 1); m.set(14, 1)
    out = m.run(inp)
    assert np.isfinite(out).all(), f'mode {mode}: non-finite'
    assert np.max(np.abs(out)) < 1.5, f'mode {mode}: unexpected peak'
    r = rms(out[:, SR:])
    assert r > 0.005, f'mode {mode}: silent ({r:.4f})'
    print(f'mode {mode}: rms {r:.4f} peak {np.max(np.abs(out[:, SR:])):.3f}')

# density centre = no new grains in granular mode
m.call('init', float(SR))
m.set(0, 0); m.set(4, 0.4); m.set(5, 0.5); m.set(6, 0); m.set(7, 0.5)
m.set(8, 0.5); m.set(9, 1.0); m.set(10, 0.5); m.set(11, 0); m.set(12, 0)
m.set(13, 1); m.set(14, 1)
quiet = rms(m.run(inp)[:, SR // 4:])
assert quiet < 0.01, f'density 0.5 should be silent, got {quiet:.4f}'
m.set(7, 0.25)  # left = random spawning
loud = rms(m.run(inp)[:, SR:])
assert loud > 0.01, f'density 0.25 should produce grains, got {loud:.4f}'
print(f'density 0.5 rms {quiet:.4f}, 0.25 rms {loud:.4f}')
print('ALL PASS')
