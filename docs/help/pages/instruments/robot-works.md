# Robot Works

A machine hall played as one instrument: two talking droids, moving limbs,
hydraulics, a walker, data chatter, motor hum and alarms. All synthesized.

## How it plays

Every bar is planned from the sliders and `seed`. In scene **Auto** the hall
changes its activity every 8 bars.

## Controls

- **Brain**: `scene`, `dens`, `chaos` (jumps, shifted hits, skipped steps), `loose`, `swing`, `size` (toy to giant), `key`, `quant`.
- **Voices**: `voice_a`, `voice_b` (8 characters), `phrase`, `talk`, `dialog` (chance of an answer), `rate`, `range`, `glide`, `stutter`, `vowel`, `fm`.
- **Moves and servos**: `move` (arm, head, gripper, press, turret, transform, stepper, weld, turbine, pump), `moves`, `motor` speed, `travel`, `whine`.
- **Hydraulics**: `hydro`, `pressure`, `hiss_tone`, `exhale` length.
- **Walker**: `gait`, `walk`, `weight`, `metal` pitch, `ring`.
- **Data, hum, alarm** and **Space**: amounts, levels, width, room, echo.

## In a track (panel helper)

ADD COMPLEX INSTRUMENT, then Robot Works.

## Things to try

- `move` = Transform, `motor` 0.6, `size` -12.
- `scene` = Dialogue, `voice_a` = Giant vocoder, `voice_b` = Toy bot.
- `gait` = Spider with `metal` 1200 and `ring` 0.1.
