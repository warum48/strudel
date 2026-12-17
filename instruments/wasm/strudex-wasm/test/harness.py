import ctypes, time
import numpy as np
from wasmtime import Engine, Store, Module, Instance

class Mod:
    def __init__(self, path, sr=48000.0, block=128):
        self.engine = Engine(); self.store = Store(self.engine)
        self.module = Module.from_file(self.engine, path)
        self.inst = Instance(self.store, self.module, [])
        ex = self.inst.exports(self.store)
        self.ex = ex
        if ex.get('_initialize'): ex['_initialize'](self.store)
        self.mem = ex['memory']
        self.sr = sr; self.block = block
        ex['init'](self.store, float(sr))
        self.params = {}
    def f(self, name): return self.ex[name]
    def view(self, ptr, n):
        base = self.mem.data_ptr(self.store)
        arr = (ctypes.c_float * n).from_address(ctypes.addressof(base.contents) + ptr)
        return np.ctypeslib.as_array(arr)
    def set(self, pid, v): self.ex['set_param'](self.store, int(pid), float(v))
    def call(self, name, *a): return self.ex[name](self.store, *a)
    def run(self, inp=None, n=None, stereo_in=True, mods=None, per_block=None):
        """inp: array (n,) or (2,n) or None. returns (2,n) output"""
        if inp is None:
            inp = np.zeros((2, n), dtype=np.float32)
        inp = np.asarray(inp, dtype=np.float32)
        if inp.ndim == 1: inp = np.vstack([inp, inp])
        N = inp.shape[1]
        out = np.zeros((2, N), dtype=np.float32)
        ip = [self.view(self.ex['in_ptr'](self.store, c), 512) for c in (0, 1)]
        op = [self.view(self.ex['out_ptr'](self.store, c), 512) for c in (0, 1)]
        mp = {k: self.view(self.ex['mod_ptr'](self.store, k), 512) for k in (mods or {})}
        t = 0
        b = 0
        while t < N:
            m = min(self.block, N - t)
            for c in (0, 1): ip[c][:m] = inp[c, t:t+m]
            for k, arr in (mods or {}).items(): mp[k][:m] = arr[t:t+m]
            if per_block: per_block(b, t)
            self.ex['process'](self.store, m)
            for c in (0, 1): out[c, t:t+m] = op[c][:m]
            t += m; b += 1
        return out

def dom_freq(x, sr, lo=20, hi=None):
    x = np.asarray(x, dtype=np.float64)
    w = np.hanning(len(x))
    s = np.abs(np.fft.rfft(x * w))
    f = np.fft.rfftfreq(len(x), 1 / sr)
    m = f >= lo
    if hi: m &= f <= hi
    i = np.argmax(s * m)
    # parabolic interpolation
    if 0 < i < len(s) - 1:
        a, b, c = np.log(s[i-1] + 1e-12), np.log(s[i] + 1e-12), np.log(s[i+1] + 1e-12)
        d = 0.5 * (a - c) / (a - 2*b + c)
        return (i + d) * sr / len(x)
    return f[i]

def rms(x): return float(np.sqrt(np.mean(np.square(np.asarray(x, dtype=np.float64)))))
def sine(f, n, sr=48000, a=0.5): return (a * np.sin(2*np.pi*f*np.arange(n)/sr)).astype(np.float32)

def f0_autocorr(x, sr, lo=60, hi=2000):
    x = np.asarray(x, dtype=np.float64); x = x - x.mean()
    n = len(x); nfft = 1 << (2 * n - 1).bit_length()
    X = np.fft.rfft(x, nfft); ac = np.fft.irfft(np.abs(X) ** 2)[:n]
    ac /= ac[0] + 1e-20
    lmin = int(sr / hi); lmax = int(sr / lo)
    seg = ac[lmin:lmax]
    # first strong local maximum (avoid octave errors): take earliest peak >= 0.9*max
    mx = seg.max(); idx = np.where((seg[1:-1] > seg[:-2]) & (seg[1:-1] >= seg[2:]) & (seg[1:-1] > 0.9 * mx))[0]
    i = (idx[0] + 1) if len(idx) else int(np.argmax(seg))
    j = i + lmin
    a, b, c = ac[j-1], ac[j], ac[j+1]
    d = 0.5 * (a - c) / (a - 2*b + c + 1e-20)
    return sr / (j + d)

def centroid(x, sr):
    x = np.asarray(x, dtype=np.float64)
    s = np.abs(np.fft.rfft(x * np.hanning(len(x)))); f = np.fft.rfftfreq(len(x), 1 / sr)
    return float((s * f).sum() / (s.sum() + 1e-20))

def spec_diff(a, b, sr, fmax=10000):
    n = min(len(a), len(b)) // 2 * 2
    A = np.abs(np.fft.rfft(np.asarray(a[:n], np.float64) * np.hanning(n))) / n
    B = np.abs(np.fft.rfft(np.asarray(b[:n], np.float64) * np.hanning(n))) / n
    f = np.fft.rfftfreq(n, 1 / sr); m = f < fmax
    la = 20 * np.log10(A[m] + 1e-9); lb = 20 * np.log10(B[m] + 1e-9)
    act = (la > -90) | (lb > -90)
    return float(np.sqrt(np.mean((la[act] - lb[act]) ** 2)))
