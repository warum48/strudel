#!/bin/bash
# Download a YouTube live-coding video and prepare OCR-ready editor frames.
# Usage: ./fetch_frames.sh VIDEO_ID [OUT_DIR]
# Example: ./fetch_frames.sh 6Dg7LFvZRko /tmp/frames2
#
# Everything runs sequentially on purpose: frame batches overload the machine.
# CROP is tuned for a 1280x720 screen capture with the editor on the left.
# Change CROP_W/CROP_H if the video layout is different; keep width >= 800.
set -euo pipefail

VIDEO_ID=${1:?usage: fetch_frames.sh VIDEO_ID [OUT_DIR]}
OUT=${2:-/tmp/frames_recover}
PY=/Users/vadimrumyantsev/.workbuddy-ai/binaries/python/envs/default/bin/python
HERE="$(cd "$(dirname "$0")" && pwd)"
CROP_W=850
CROP_H=720

mkdir -p "$OUT/frames"

"$PY" - "$VIDEO_ID" "$OUT/video.mp4" <<'PY'
import sys
import yt_dlp
video_id, output = sys.argv[1], sys.argv[2]
opts = {
    'format': 'worstvideo[height>=720]/bestvideo',
    'outtmpl': output,
    'noplaylist': True,
    'quiet': False,
}
with yt_dlp.YoutubeDL(opts) as ydl:
    ydl.extract_info('https://www.youtube.com/watch?v=' + video_id, download=True)
PY

FF=$("$PY" -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')

# 30-second overview first; only continue if the editor is actually visible.
"$FF" -hide_banner -loglevel error -i "$OUT/video.mp4" \
  -vf "fps=1/30,crop=${CROP_W}:${CROP_H}:0:0,scale=680:576,tile=4x5" \
  -frames:v 1 -y "$OUT/contact.png"
echo "contact sheet: $OUT/contact.png"

# Sequential fps=1 extraction. Do not seek into this HLS/TS file: -ss lands
# on the wrong musical section. Frame fNNN is second NNN of the stream.
"$FF" -hide_banner -loglevel error -i "$OUT/video.mp4" \
  -vf "fps=1,crop=${CROP_W}:${CROP_H}:0:0,scale=1700:1440" \
  -y "$OUT/frames/f%03d.png"
echo "frames: $(find "$OUT/frames" -name 'f*.png' | wc -l | tr -d ' ') in $OUT/frames"

if [ ! -x "$OUT/ocr" ]; then
  swiftc -O "$HERE/ocr.swift" -o "$OUT/ocr"
fi
"$PY" "$HERE/ocr_frames.py" "$OUT/frames" "$OUT/ocr"
"$PY" "$HERE/analyze_ocr.py" "$OUT/frames/parsed.json"
echo "done: $OUT/frames/parsed.json"
