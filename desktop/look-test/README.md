# Clay look test
A first try at Hearthwood in 3D for desktop. Not the game: only a look at the style, live in Godot.

- `kit.py`: the clay building kit for Blender (`pip install bpy==5.3.1`, Python 3.13): soft blocks, roofs, windows, and ten models made of them.
- `scene.py`: renders a small village in Blender. `python scene.py 100 40`
- `export.py`: writes the models as `.glb` files into `godot/`.
- `godot/`: a Godot 4.8 project that shows the village. Run `export.py` first. Set `EVE=1` for the evening.
- `nature.py`: land, water, cliffs, ground patches and plants, all from one random number. `natpic.py 42 100 40 out.png 9.5 8` renders it, `natexp.py 42` writes it for `godot-nature/` (set `NIGHT=1` for the night).
- `lego.py`: one house that grows through its levels by adding parts.
