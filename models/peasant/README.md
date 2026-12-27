# Medieval peasant: grey model

- `peasant_grey.blend`: 55 named parts in collections Body, Face, Hair, Hands, Clothing, Accessories (Blender 5.3, metres, 1.54 m tall, faces -Y)
- `peasant_grey.glb`: the same parts without subdivision or cloth thickness (those are live modifiers in the .blend)
- `renders/`: turnaround, wireframe, parts, face
- `source/`: Python that generates the model (`bpy`, `numba`, `scikit-image`, `scipy`); expects `p/`, `out/` and `ref/` working folders

Not done yet: UVs, texture maps, skeleton, blink and expression shape keys.
