# Test: the Royal Palace with sharp details
The owner found the kingdom's models too soft and chunky next to `../kingdom/9a` and `9d`. This is one building made again after that sketch. **It is not in the game**: the owner decides first.
- `1-sketch-today-new.jpg`: the sketch, today's model, the new one. The others show it close, at night, from other sides, and in a town of 700 people.
- `sharp.py` is a new kit (piers, moulded windows with stone tracery, rounded slates, turrets, balconies, soft shadows baked into the colours); `palace.py out.glb` builds the palace with it (`pip install bpy==5.3.1`).
- `glass.patch`: one new kind of material in `shaders/clay.gdshader`, stained glass that is dark by day and warm at night. `hallshot.gd.txt`: goes to `tests/hallshot.gd` and takes the pictures (GLB=, OUT=, TAG=, ONLY=).
- Triangles: 138,731, today's has 25,859. The town picture went from 2.55 to 2.91 million drawn triangles with only the palace changed. Doing this for every building needs simpler versions for when the camera is far away; the automatic ones hardly help here.
- Roofs of the palace are blue as in the sketch, today they are purple. Banners stay gold with a blue crest.
