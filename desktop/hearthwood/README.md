# Hearthwood for desktop
Made with Godot 4.8. Open this folder in Godot (Import, choose `project.godot`) and press F5.

- `scripts/defs.gd`: every number of the game (prices, what things make, levels, ranks, hints). All amounts are per minute.
- `scripts/village.gd`: the rules, without any drawing. `scripts/land.gd`: a random land from one number.
- `scripts/view.gd`: draws it all. `scripts/ui.gd`: bar, shelf and pages. `scripts/main.gd`: mouse, keys, saving.
- `shaders/`: one clay material for everything that stands on the land, the ground with its roads, and the water.
- `art/`: Blender scripts that make every model and picture (Python 3.13, `pip install bpy==5.3.1`): `python plants.py`, `python buildings.py`, then `python icons.py 0 1`. A building's `_2` and `_3` models hold only the parts that level adds.
- Saved villages are in `%APPDATA%/Godot/app_userdata/Hearthwood/villages`.

## Tests (run after every change)
- `python3 tests/dangling.py`: an `else` that Godot would give to the wrong `if`.
- `tests/quick.sh <godot> res://tests/rules.gd`: an hour in three villages. `play.gd`: every button with a real mouse, and nothing sticks out of its box. `SEED=1 ... monkey.gd`: a random player. `speed.gd`: script speed.
- `SHOTS=folder PART=0..3 tests/run.sh <godot> res://tests/look.gd`: pictures. Delete the old ones first.
- Windows: `<godot> --headless --path . --export-release Windows Hearthwood.exe`
