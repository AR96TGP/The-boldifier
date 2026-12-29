# Clay look test
A first try at Hearthwood in 3D for desktop. Not the game: only a look at the style, live in Godot.

- `kit.py`: the clay building kit for Blender (`pip install bpy==5.3.1`, Python 3.13): soft blocks, roofs, windows, and ten models made of them.
- `scene.py`: renders a small village in Blender. `python scene.py 100 40`
- `export.py`: writes the models as `.glb` files into `godot/`.
- `godot/`: a Godot 4.8 project that shows the village. Run `export.py` first. Set `EVE=1` for the evening.
- `nature.py`: land, water, cliffs, ground patches and plants, all from one random number. `natpic.py 42 100 40 out.png 9.5 8` renders it, `natexp.py 42` writes it for `godot-nature/` (set `NIGHT=1` for the night).
- `lego.py`: one house that grows through its levels by adding parts.

## Second nature test (the one that counts)
Flat land, one ground, smooth shores, real water. `nature.py`, `natpic.py`, `natexp.py` and `godot-nature/` are the first try, kept only to compare.
- `land2.py 42 nature-2`: a village's land from one random number: `field.bin` (distance to the shore, current, height) and `layout.json` (what grows where). The shaders read the field, so shores are smooth at any zoom.
- `plants.py`: trees, rocks and plants. Simple shapes are melted into one soft piece with a voxel remesh, then made light again. Writes into `nature-2/`.
- `nature-2/`: the Godot project. `SHOT=out.png DAY=.5` takes a picture (`.5` noon, `.75` evening, `1` night), `CX`, `CZ`, `SIZE` aim the camera, `OUT=dir FROM=0 TO=48 DUSK=6` films. Everything that moves depends only on the time `t`, so the same moment always gives the same picture.

## Homes that grow together
`homes/`: one to four houses in any shape, one to four stories, made by rules instead of by hand.
- `python sheet.py out.png shapes`, `... stories ell,zig,manor`, `... turns zig,wing 3`: pictures. `python export.py <folder>`: twenty homes as `.glb`, shown by `homes.gd` in a copy of the game.
- A roof is a few ridges that cross; a tile is left out where another ridge is higher, and that makes the valleys. `heights()` decides which house of a home stays low and which becomes the tower.
- Before this goes into the game: the models are too heavy (up to 49,000 triangles, a building of 0.1 has about 14,000), and a home that is turned must stay the same home (now its low end is chosen again).

## tavern/
The inside of the tavern, seen by somebody who sits at the table: a test picture for the dice game of version 0.7. `python tavern.py models` makes the models (needs `bpy`), `bash shot.sh <godot> <picture.png>` draws it with the engine of the game, and `UI=1` adds a sketch of the buttons. The little houses, the dice pictures and the village outside the window come from `../hearthwood`.
