# Medieval peasant

- `peasant_textured.blend`: textured model, 55 named parts with UVs (Blender 5.3, metres, 1.54 m tall, faces -Y). Keep it next to `textures/`.
- `peasant_grey.blend`, `peasant_grey.glb`: the earlier untextured stage
- `textures/`: five sheets (Skin, Tunic, Cloth, Leather, Details), six maps each. 4096 px, except displacement: 2048 px, 16-bit.
  - `diffuse` sRGB; all others are data (Non-Color)
  - `normal` tangent space, OpenGL (+Y)
  - `displacement` mid-grey = no change. It holds the same detail as the normal map, so use one or the other. It is wired with Scale 0; the full-strength value is in each Displacement node's label.
- `renders/`: textured views, every map, and base geometry vs maps
- `source/`: Python that generates everything

Not done yet: skeleton, blink and expression shape keys.
