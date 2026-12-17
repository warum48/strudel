#!/bin/sh
# Build the Strudex DSP modules to WASM with Zig's bundled clang + wasi libc (libm only).
#   pip install ziglang        (or any clang with wasm32-wasi + lld)
set -e
cd "$(dirname "$0")"
mkdir -p dist
for m in "$@"; do
  python3 -m ziglang cc -target wasm32-wasi -O3 -fno-math-errno -mexec-model=reactor \
    -Wl,--no-entry -Wl,--gc-sections -Wl,--strip-all -Wl,-z,stack-size=131072 \
    src/$m.c -o dist/$m.wasm
  echo "built dist/$m.wasm ($(wc -c < dist/$m.wasm) bytes)"
done
