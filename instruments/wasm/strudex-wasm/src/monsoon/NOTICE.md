# Monsoon (Parasites Clouds) WASM sources

`clouds/` and `stmlib/` are the MIT-licensed sources of the Clouds texture
synthesizer by Émilie Gillet (Mutable Instruments, 2014) as patched by
Matthias Puech for the Parasites firmware (OLIVERB / RESONESTOR modes), from
https://github.com/mqtthiqs/parasites (Clouds sources under `clouds/`; the
`stmlib` submodule from https://github.com/mqtthiqs/stmlib).

See the copyright/licence header in every file (MIT). `monsoon_wrap.cc` is the
Strudex WASI wrapper (float ABI, 48 kHz host ↔ 32 kHz core resampling, 15
controls). The original firmware sources are kept intact; do not edit
`clouds/` or `stmlib/` unless needed for the build.
