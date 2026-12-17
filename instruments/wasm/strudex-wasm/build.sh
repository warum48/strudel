#!/bin/sh
# Build the Strudex DSP modules to WASM with Zig's bundled clang + wasi libc (libm only).
#   pip install ziglang        (or any clang with wasm32-wasi + lld)
set -e
cd "$(dirname "$0")"
mkdir -p dist
MONSOON_SRC="src/monsoon/monsoon_wrap.cc \
  src/monsoon/clouds/dsp/granular_processor.cc src/monsoon/clouds/dsp/correlator.cc \
  src/monsoon/clouds/dsp/mu_law.cc src/monsoon/clouds/dsp/pvoc/frame_transformation.cc \
  src/monsoon/clouds/dsp/pvoc/phase_vocoder.cc src/monsoon/clouds/dsp/pvoc/stft.cc \
  src/monsoon/clouds/resources.cc src/monsoon/stmlib/dsp/atan.cc \
  src/monsoon/stmlib/dsp/units.cc src/monsoon/stmlib/utils/random.cc"
for m in "$@"; do
  if [ "$m" = monsoon ]; then
    # Original Parasites Clouds DSP (MIT), C++ -> wasm32-wasi, 32 kHz core in wrapper.
    python3 -m ziglang c++ -target wasm32-wasi -O3 -DTEST -fno-exceptions -fno-rtti \
      -Wno-c++11-narrowing -I src -I src/monsoon \
      -mexec-model=reactor -Wl,--no-entry -Wl,--gc-sections -Wl,--strip-all -Wl,-z,stack-size=131072 \
      $MONSOON_SRC -o dist/monsoon.wasm
  else
    python3 -m ziglang cc -target wasm32-wasi -O3 -fno-math-errno -mexec-model=reactor \
      -Wl,--no-entry -Wl,--gc-sections -Wl,--strip-all -Wl,-z,stack-size=131072 \
      src/$m.c -o dist/$m.wasm
  fi
  echo "built dist/$m.wasm ($(wc -c < dist/$m.wasm) bytes)"
done
