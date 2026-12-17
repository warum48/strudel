import sys, time
import numpy as np
sys.path.insert(0, '.')
from harness import *
SR = 48000
P = dict(mode=0, quality=1, freeze=2, ingain=3, pos=4, size=5, pitch=6, dens=7, tex=8, blend=9, spread=10, fb=11, rev=12, stretch=13, pq=14, outg=15)
def fresh():
    m = Mod('../dist/clouds.wasm', SR)
    for k, v in dict(mode=0, quality=0, freeze=0, ingain=1, pos=0.3, size=0.5, pitch=0, dens=0.85, tex=0.5, blend=1, spread=0.5, fb=0, rev=0, stretch=1, pq=0, outg=1).items():
        m.set(P[k], v)
    return m
ok = True
def check(name, cond, info=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, info)
    ok &= bool(cond)

# 1 silence
m = fresh(); o = m.run(n=SR)
check('silence in -> silence out, no NaN', np.isfinite(o).all() and rms(o) < 1e-6)

# 2 granular pitch tracking
for semi, expect in [(0, 440), (12, 880), (-12, 220), (7, 440 * 2 ** (7 / 12))]:
    m = fresh(); m.set(P['pitch'], semi)
    x = sine(440, SR * 2)
    o = m.run(x)
    seg = o[0, SR:]
    f = dom_freq(seg, SR, 100, 3000)
    check(f'granular pitch {semi:+d} st -> {expect:.1f} Hz', abs(f - expect) / expect < 0.02 and rms(seg) > 0.02, f'got {f:.1f}, rms {rms(seg):.3f}')

# 3 density at noon = no grains
m = fresh(); m.set(P['dens'], 0.5)
o = m.run(sine(440, SR * 2)); check('density 0.5 -> no wet signal', rms(o[:, SR:]) < 1e-3, f'rms {rms(o[:, SR:]):.5f}')

# 4 random vs regular density both produce sound
for d in (0.15, 0.9):
    m = fresh(); m.set(P['dens'], d)
    o = m.run(sine(440, SR * 2)); check(f'density {d} produces grains', rms(o[:, SR:]) > 0.02, f'rms {rms(o[:, SR:]):.3f}')

# 5 freeze holds old content
m = fresh(); m.set(P['size'], 0.4)
a = m.run(sine(440, SR))
m.set(P[ 'freeze'], 1)
o = m.run(sine(1500, SR * 2))
seg = o[0, SR:]
f = dom_freq(seg, SR, 100, 4000)
check('freeze keeps 440 Hz while input is 1500 Hz', abs(f - 440) < 15 and rms(seg) > 0.02, f'got {f:.1f}')

# 6 live follows new input
m = fresh(); m.set(P['pos'], 0.0)
a = m.run(sine(440, SR)); o = m.run(sine(1500, SR * 2))
f = dom_freq(o[0, SR:], SR, 100, 4000)
check('live mode follows input 1500 Hz', abs(f - 1500) < 40, f'got {f:.1f}')

# 7 WSOLA mode
for semi in (0, 12, -5):
    m = fresh(); m.set(P['mode'], 1); m.set(P['pitch'], semi); m.set(P['size'], 0.5); m.set(P['dens'], 0.7); m.set(P['tex'], 0.6)
    o = m.run(sine(440, SR * 2)); seg = o[0, SR:]
    f = dom_freq(seg, SR, 100, 3000); exp = 440 * 2 ** (semi / 12)
    check(f'pitch-shifter {semi:+d} st -> {exp:.1f} Hz', abs(f - exp) / exp < 0.02 and 0.1 < rms(seg) < 0.7, f'got {f:.1f}, rms {rms(seg):.3f}')

# 8 looping delay echoes
m = fresh(); m.set(P['mode'], 2); m.set(P['size'], 0.4); m.set(P['fb'], 0.6); m.set(P['tex'], 0.0); m.set(P['dens'], 0.0); m.set(P['pos'], 0.0)
imp = np.zeros(SR * 3, dtype=np.float32); imp[1000] = 1.0
o = m.run(imp)
dt = 0.02 * 200 ** 0.4
env = np.abs(o[0])
pk = np.argmax(env[1500:]) + 1500
check('looping delay first echo at size time', abs(pk / SR - (1000 / SR + dt)) < 0.01, f'echo at {pk/SR:.3f}s expected {1000/SR+dt:.3f}s')
e2 = np.argmax(env[pk + 2000:]) + pk + 2000
check('feedback produces a second, quieter echo', abs((e2 - pk) / SR - dt) < 0.015 and env[e2] < env[pk] and env[e2] > 0.2 * env[pk], f'gap {(e2-pk)/SR:.3f} ratio {env[e2]/env[pk]:.2f}')

# 9 spectral mode
m = fresh(); m.set(P['mode'], 3); m.set(P['size'], 0.0); m.set(P['pos'], 0.0); m.set(P['dens'], 0.0); m.set(P['tex'], 0.0)
o = m.run(sine(440, SR * 2)); seg = o[0, SR:]
f = dom_freq(seg, SR, 100, 3000)
check('spectral mode passes 440 Hz with clean settings', abs(f - 440) < 20 and rms(seg) > 0.05, f'got {f:.1f}, rms {rms(seg):.3f}')
m = fresh(); m.set(P['mode'], 3); m.set(P['size'], 0.0); m.set(P['pos'], 0.0); m.set(P['dens'], 0.0); m.set(P['tex'], 0.0); m.set(P['pitch'], 12)
o = m.run(sine(440, SR * 2)); f = dom_freq(o[0, SR:], SR, 100, 3000)
check('spectral +12 st -> 880 Hz', abs(f - 880) < 30, f'got {f:.1f}')
m = fresh(); m.set(P['mode'], 3); m.set(P['size'], 0.0); m.set(P['pos'], 0.0); m.set(P['dens'], 0.0); m.set(P['tex'], 0.0)
a = m.run(sine(440, SR)); m.set(P['freeze'], 1); o = m.run(sine(1500, SR * 2))
f = dom_freq(o[0, SR:], SR, 100, 3000)
check('spectral freeze holds 440 Hz', abs(f - 440) < 25 and rms(o[0, SR:]) > 0.03, f'got {f:.1f}, rms {rms(o[0,SR:]):.3f}')

# 10 reverb tail & stability
m = fresh(); m.set(P['blend'], 0.0); m.set(P['rev'], 1.0)
imp = np.zeros(SR * 4, dtype=np.float32); imp[100] = 1.0
o = m.run(imp)
tail = rms(o[:, SR:SR * 2]); late = rms(o[:, SR * 3:])
check('reverb has a tail that decays', tail > 1e-4 and late < tail and np.isfinite(o).all(), f'1-2s rms {tail:.5f}, 3-4s rms {late:.5f}')

# 11 feedback stays bounded
m = fresh(); m.set(P['fb'], 1.0); m.set(P['rev'], 0.5); m.set(P['size'], 0.7)
o = m.run(sine(300, SR * 6) * np.linspace(1, 0, SR * 6).astype(np.float32))
check('max feedback bounded and finite', np.isfinite(o).all() and np.abs(o).max() <= 1.0001, f'peak {np.abs(o).max():.3f}')

# 12 quality modes run
for q in range(4):
    m = fresh(); m.set(P['quality'], q)
    o = m.run(sine(440, SR * 4)); check(f'quality {q} renders', np.isfinite(o).all() and rms(o[:, SR * 3:]) > 0.01, f'rms {rms(o[:, SR*3:]):.3f}')

# 13 CPU
m = fresh(); m.set(P['dens'], 1.0); m.set(P['size'], 1.0); m.set(P['rev'], 0.5); m.set(P['tex'], 0.8)
x = sine(440, SR * 10)
t0 = time.time(); o = m.run(x); dt_ = time.time() - t0
print(f'CPU (wasmtime, worst-ish granular): 10 s of audio in {dt_:.2f} s -> {10/dt_:.1f}x realtime, active grains {m.call("active_grains")}')
print('ALL PASS' if ok else 'SOME FAILED')
