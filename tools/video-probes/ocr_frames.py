#!/usr/bin/env python3
"""Turn OCR output for cropped editor frames into per-line text.

Usage: ocr_frames.py <frames_dir> <ocr_binary> [frame_limit]
Example: python ocr_frames.py /tmp/frames2 /tmp/ocr
"""
import json
import re
import subprocess
import sys
from pathlib import Path

if len(sys.argv) < 3:
    print(__doc__)
    raise SystemExit(2)
FRAMES = Path(sys.argv[1])
OCR = sys.argv[2]


def parse_frame(path):
    raw = subprocess.run([OCR, str(path)], capture_output=True, text=True).stdout
    obs = []
    for line in raw.splitlines():
        m = re.match(r'^([\d.]+) ([\d.]+)\t(.*)$', line)
        if m:
            obs.append((float(m.group(1)), float(m.group(2)), m.group(3)))
    obs.sort(key=lambda o: o[0])
    groups = []
    for y, x, text in obs:
        if groups and abs(y - groups[-1][0]) < 0.012:
            groups[-1][1].append((x, text))
        else:
            groups.append((y, [(x, text)]))
    out = {}
    for y, items in groups:
        items.sort()
        num = None
        parts = []
        for x, text in items:
            if x < 0.1 and num is None:
                mnum = re.match(r'^\s*(\d+)', text)
                if mnum:
                    num = int(mnum.group(1))
                    rest = text[mnum.end():].lstrip(' /|.')
                    if rest:
                        parts.append(rest)
                    continue
            parts.append(text)
        if num is None:
            continue
        joined = ' '.join(p.strip() for p in parts if p.strip())
        joined = re.sub(r'\s+', ' ', joined)
        if joined:
            out[num] = joined
    return out


def main():
    files = sorted(FRAMES.glob('f*.png'))
    if len(sys.argv) > 3:
        files = files[: int(sys.argv[3])]
    result = {}
    for i, p in enumerate(files, 1):
        result[p.stem] = parse_frame(p)
        (FRAMES / (p.stem + '.txt')).write_text(
            '\n'.join(f'{n}: {t}' for n, t in sorted(result[p.stem].items())) + '\n'
        )
        if i % 25 == 0:
            print(f'parsed {i}/{len(files)}', flush=True)
    (FRAMES / 'parsed.json').write_text(json.dumps(result, indent=1))
    print('DONE', len(result), flush=True)


if __name__ == '__main__':
    main()
