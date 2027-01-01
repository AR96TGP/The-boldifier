# Roof joins (the experiment behind the stone gable)
**The owner chose `a`, the stone gable, on 2027-01-01.** In the game since 0.12 (`scripts/mason.gd`), without `b`, `c` and the switch `JOIN`.

A pointed part (up to 3 wide) that meets a flat part (4 by 4 and more) gets bare patches today. Cause: `Mason.roof` treats the house as one surface of heights, so the slope falls from 1.42 to .20 within half a tile. Those triangles lie in no even slope, no tiled part fits, and `_slope` fills them with a plain quad. In `plain.gd` 75 of 114 random houses with a flat part have such patches, none of the 62 without one.

`mason.patch` (for `hearthwood/scripts/mason.gd` of 0.11.2) gives the flat part and every pointed part a roof of their own (`pieces`). With `JOIN` in the environment: `a` stone gable, `b` tiled slope, `c` the longest pointed roof runs on across the flat part; empty is today. No bare patches in any of the three.
For the real game: take out `JOIN` and the counter `plain`. `c` also needs `Blocks.flat` / `floor_tiles` to leave out the tiles under the pointed roof.

Copy the two tests to `hearthwood/tests/`, with the baked models of the newest Godot zip:
`JOIN=a tests/quick.sh <godot> res://tests/plain.gd`
`JOIN=a ONE=0 PRE=a VIEWS="0:9:.98:8:3.5" SHOTS=<folder> tests/run.sh <godot> res://tests/join.gd` (`VIEWS` is turn:size:tilt:x:y, `ERA=2` the empire, `FLOOR=1` a stone floor, only with `ERA=2`).
