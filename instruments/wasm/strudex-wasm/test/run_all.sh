#!/bin/sh
cd "$(dirname "$0")" && python3 test_clouds.py | tail -3 && python3 test_monsoon.py | tail -2 && python3 test_braids.py | tail -2 && python3 test_buchla.py | tail -2 && python3 test_morph.py | tail -2 && python3 test_superverb.py | tail -2 && python3 test_shimmer.py | tail -2 && python3 test_warps.py | tail -2 && python3 test_beads.py | tail -2 && node test_worklet.mjs | tail -1
