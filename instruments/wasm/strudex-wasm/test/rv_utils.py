import numpy as np
from harness import *

def rt60(ir, sr, lo_db=-5, hi_db=-25):
    """Schroeder backward integration; T60 extrapolated from the -5..-25 dB slope (T20)."""
    e = np.cumsum((ir.astype(np.float64) ** 2)[::-1])[::-1]
    e /= e[0] + 1e-30
    d = 10 * np.log10(e + 1e-30)
    i1 = np.argmax(d <= lo_db); i2 = np.argmax(d <= hi_db)
    if i2 <= i1 + 10: return float('nan')
    t = np.arange(len(d)) / sr
    s = np.polyfit(t[i1:i2], d[i1:i2], 1)[0]   # dB per second
    return -60.0 / s

def impulse_response(path, params, seconds, sr=48000, amp=1.0):
    m = Mod(path, sr)
    for pid, v in params.items(): m.set(pid, v)
    x = np.zeros((2, int(seconds * sr)), dtype=np.float32); x[:, 100] = amp
    return m, m.run(x)
