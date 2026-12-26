# Test Signal

A sound laboratory: sine pulses, sub blocks, clicks, pips, data words, raw
FM current, mains hum, static, beating sine pairs. All synthesized.

## Polymeter

Each rhythmic layer has its own `*_loop` in 1/32 steps and its own `*_algo`
(counter, euclid, binary word, primes, cellular 90, Morse, Fibonacci,
Thue-Morse). Lengths like 14, 23, 28 take many bars to line up again.

## Faults

`glitch` flips steps, `freeze` sticks a short cell like a buffer, `cut` drops
to dead silence, `ratchet` splits hits, `jitter` pushes them off the grid,
`mutate` slowly rewrites the loops.

## Scenes

Auto changes every 8 bars. Manual leaves every layer at your slider levels.
Other scenes rebalance the layers.

## Things to try

- `scene` = Field, `beat_diff` 0.3, then 30.
- `data_speed` 8, `freeze` 1, move `word`.
- `grit_ratio` 1.01 then 3.73 with `grit_fm` 20.
