#!/bin/sh
# pip install ziglang
set -e
cd "$(dirname "$0")"
python3 -m ziglang cc -target wasm32-wasi -O3 -fno-math-errno -mexec-model=reactor \
  -Wl,--no-entry -Wl,--gc-sections -Wl,--strip-all gm.c -o gm.wasm
node build.mjs "$@"
