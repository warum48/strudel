#!/usr/bin/env python3
"""Vote on OCR'd editor lines and show stage markers.

Usage: analyze_ocr.py <frames_dir>/parsed.json [cue_line] [first_voice_line]
Example: python analyze_ocr.py /tmp/frames2/parsed.json 5 60
"""
import collections
import json
import re
import sys
from pathlib import Path

if len(sys.argv) < 2:
    print(__doc__)
    raise SystemExit(2)
data = json.loads(Path(sys.argv[1]).read_text())
cue_line = sys.argv[2] if len(sys.argv) > 2 else '5'
voice_start = int(sys.argv[3]) if len(sys.argv) > 3 else 60
frames = sorted(data, key=lambda s: int(s[1:]))

best = {}
for frame in frames:
    for num, text in data[frame].items():
        best.setdefault(num, collections.Counter())[text] += 1

print('=== LINE CONSENSUS (top 2 variants) ===')
for num in sorted(best, key=lambda x: int(x)):
    counter = best[num]
    variants = ' | '.join(f'{text!r} x{count}' for text, count in counter.most_common(2))
    print(f'{int(num):3d} ({counter.total():3d}): {variants}')

print()
print(f'=== KEY LINE TIMELINE (setCue, line {cue_line}) ===')
last = None
for frame in frames:
    text = data[frame].get(cue_line, '')
    match = re.search(r'setCue\s*\(?\s*(\d+)', text)
    value = match.group(1) if match else None
    if value and value != last:
        print(f'{frame}: {text}')
        last = value

print()
print(f'=== VOICE LINE PRESENCE (lines >= {voice_start}) ===')
for num in sorted(best, key=lambda x: int(x)):
    if int(num) < voice_start:
        continue
    seen = [frame for frame in frames if num in data[frame]]
    if seen:
        print(f'{int(num):3d}: {seen[0]} .. {seen[-1]}  count={len(seen)}')
