#!/bin/bash
# Download a bounded YouTube segment and prepare OCR-ready editor frames.
# Usage: ./fetch_section_frames.sh VIDEO_ID START END OUT_DIR [CROP_W] [CROP_H]
# Example: ./fetch_section_frames.sh jpi5ANCD2VI 490 530 /tmp/frames_jpi
#
# Sequential on purpose: one download, one ffmpeg pass, one OCR batch.
# Frames are numbered from 1 = START seconds of the source video.
set -euo pipefail

VIDEO_ID=${1:?usage: fetch_section_frames.sh VIDEO_ID START END OUT_DIR [CROP_W] [CROP_H]}
START=${2:?missing START}
END=${3:?missing END}
OUT=${4:?missing OUT_DIR}
CROP_W=${5:-850}
CROP_H=${6:-720}
PY=/Users/vadimrumyantsev/.workbuddy-ai/binaries/python/envs/default/bin/python
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$OUT/frames"

FF=$("$PY" -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')

# yt-dlp section cutting needs an executable named "ffmpeg" on PATH.
mkdir -p "$OUT/bin"
ln -sf "$FF" "$OUT/bin/ffmpeg"
PATH="$OUT/bin:$PATH" "$PY" -m yt_dlp \
  --download-sections "*$START-$END" \
  --force-keyframes-at-cuts \
  -f 'worstvideo[height>=720]/bestvideo' \
  -o "$OUT/video.mp4" \
  'https://www.youtube.com/watch?v='"$VIDEO_ID"

"$FF" -hide_banner -loglevel error -i "$OUT/video.mp4" \
  -vf "fps=1/10,crop=${CROP_W}:${CROP_H}:0:0,scale=680:576,tile=4x5" \
  -frames:v 1 -y "$OUT/contact.png"
echo "contact sheet: $OUT/contact.png"

"$FF" -hide_banner -loglevel error -i "$OUT/video.mp4" \
  -vf "fps=1,crop=${CROP_W}:${CROP_H}:0:0,scale=1700:1440" \
  -y "$OUT/frames/f%03d.png"
echo "frames: $(find "$OUT/frames" -name 'f*.png' | wc -l | tr -d ' ') in $OUT/frames"

OCR="$OUT/ocr"
if [ ! -x "$OCR" ]; then
  swiftc -O "$HERE/ocr.swift" -o "$OCR"
fi
"$PY" "$HERE/ocr_frames.py" "$OUT/frames" "$OCR"
"$PY" "$HERE/analyze_ocr.py" "$OUT/frames/parsed.json"
echo "done: $OUT/frames/parsed.json (frame f001 = source ${START}s)"
