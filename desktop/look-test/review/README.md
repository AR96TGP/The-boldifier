# The review build (never part of the real game)
A copy of the game named "Hearthwood Review 0.12" (so it has its own save folder) with a folder `review/`: thirteen ready villages (`1..13.json`) and `list.json` (name, text, picture). `scripts/review.gd` looks for that list. Without it the game behaves as always.

- **Ready villages:** `peek` in `main.gd` opens `res://review/<n>.json` as long as the player has not saved that place. "Start over" only deletes the player's copy. Places 14 to 18 are for villages of their own.
- **Unlimited** (button at the bottom left, or U): `Review.flip`. `Village.before` keeps what was there, goes into the save, and comes back when it is switched off. Unlimited bread does not count as bread you have made.

## Making it
1. The villages, in `hearthwood/` with the baked models of the newest Godot zip in `models/baked` (`KEEP` must exist):
   - `KEEP=<a> SEED=42 GOAL=8 HOURS=16 LIM=1500 tests/quick.sh <godot> res://tests/exp.gd`: step0 to step8, before8
   - `KEEP=<b> FROM=<a>/step8.json ON=1 LOTS=1 A=3 SEED=1 GOAL=9 HOURS=6 LIM=1500 ... exp.gd`: step9, before9. One error about index 10 at the end is the robot looking for a step after the Empire.
   - `KEEP=<c> ... tests/sample.gd`: levels
2. All of them in one folder: `python3 pack.py <folder>`, then `DIR=<this folder>/villages tests/quick.sh <godot> res://tests/tidy.gd` (fewer bridges), then the same with `folks.gd`: the robot never befriended the forest and mountain people, so this brings all three peoples and their buildings into villages 8 to 13 (in 8 the mountain people are only met), and opens the six empire buildings in 13.
3. In a copy of the project: `villages/` as `review/`, `config/name="Hearthwood Review 0.12"` and `include_filter="review/*.json"` in `export_presets.cfg`. Import, then export.
4. Test there: `PART=rules tests/quick.sh <godot> res://tests/review.gd` (every village, ten minutes, the switch, both big changes) and the same without `PART` (the mouse). Pictures with the real light: `VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json VILLAGE=12 SHOTS=<folder> tests/run.sh ...`.
