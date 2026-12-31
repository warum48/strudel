python3 -m ziglang cc -target wasm32-wasi -O3 -mexec-model=reactor -s -o fat.wasm fat.c
