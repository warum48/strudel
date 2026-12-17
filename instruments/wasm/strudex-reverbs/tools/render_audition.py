"""Renders listening demos: a Braids phrase through every Superverb / Shimmer model.
Output: audition-superverb.wav, audition-shimmer.wav (16-bit stereo, peak <= -1 dBFS).
Usage: python3 tools/render_audition.py [outdir]"""
import sys, os
import numpy as np
from scipy.io import wavfile
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'test'))
from harness import Mod
SR = 48000
dist = os.path.join(here, '..', 'dist')
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'audition')
os.makedirs(out, exist_ok=True)

BR = dict(model=0, timbre=1, color=2, coarse=3, fine=4, fm=5, vib_d=6, vib_r=7, glide=8, level=9, atk=10, dec=11, sus=12, rel=13, vca=14, envt=15, envc=16, envp=17, bits=18, rate=19, drive=20)
def braids_phrase(model, notes, step, seconds, timbre=0.55, color=0.5):
    m = Mod(os.path.join(dist, 'braids.wasm'), SR)
    for k, v in dict(model=model, timbre=timbre, color=color, level=0.8, atk=0.003, dec=0.5, sus=0.0, rel=0.4, vca=1).items(): m.set(BR[k], v)
    hits = {int(i * step * SR) // 128 * 128: n for i, n in enumerate(notes)}
    def pb(b, t):
        if t in hits: m.call('note_on', float(hits[t]), 0.9)
    return m.run(n=int(seconds * SR), per_block=pb)

def render(module, params, models, names, phrase, seg_s, pre=None):
    segs = []
    for md in models:
        dry = phrase
        r = Mod(os.path.join(dist, module + '.wasm'), SR)
        for pid, v in params.items(): r.set(pid, v)
        r.set(0, md)
        if pre: pre(r, md)
        segs.append(r.run(dry))
        segs.append(np.zeros((2, int(0.4 * SR)), np.float32))
    y = np.concatenate(segs, axis=1)
    pk = np.abs(y).max()
    if pk > 0.89: y *= 0.89 / pk
    wavfile.write(os.path.join(out, f'audition-{module}.wav'), SR, (y.T * 32767).astype(np.int16))
    print(module, 'peak', float(np.abs(y).max()), 'dBFS', 20 * np.log10(np.abs(y).max()), 'length', y.shape[1] / SR, 's', names)

# Superverb: plucked arpeggio, each model 7 s
pluck = braids_phrase(13, [57, 64, 69, 72, 69, 64], 0.38, 7.0)
# parameters: id -> value (ids from the manifest)
sv = {1: 3.0, 2: 1.0, 3: 12.0, 4: 0.75, 5: 0.35, 6: 1.0, 7: 0.3, 8: 0.5, 9: 0.45, 10: 0.5, 11: 0, 12: 0, 13: 50, 14: 20000, 15: 1.0, 16: 0.45, 17: 1.0}
render('superverb', sv, range(8), ['hall', 'room', 'chamber', 'cathedral', 'plate', 'spring', 'gated', 'swell'], pluck, 7.0)

# Shimmer: bells, each model 9 s
bells = braids_phrase(19, [57, 64, 69], 0.9, 9.0, timbre=0.5, color=0.35)
sh = {1: 6.0, 2: 1.0, 3: 20.0, 4: 0.75, 5: 0.45, 6: 0.5, 7: 12.0, 8: 7.0, 9: 8.0, 10: 0.5, 11: 8000, 12: 150, 13: 0.4, 14: 0, 15: 0, 16: 1.0, 17: 0.5, 18: 1.0, 19: 0.3}
render('shimmer', sh, range(6), ['classic', 'dual', 'pre-shift', 'post-shift', 'granular', 'swell'], bells, 9.0)
