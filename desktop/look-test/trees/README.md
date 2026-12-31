# New trees (2026-12-31)
After the owner's example of low-poly trees: crooked dark branches you can see, leaves in loose tufts of big facets. The owner dislikes sharp edges: facets are fine, but every border between them must be soft and curved. Only a preview, nothing here is in the game.
- `trees.js` grows them: `SHAPES` lists the tufts, branches look for their way to each one. `TREES.grow('wide', {leaves: .5, crooked: .6, soft: .7})` gives flat triangles, `part` says wood (0) or leaves (1). It also runs in Node, for an export to the game.
- `index.html` is the 3D page (needs a small web server, because it loads `today-oak.json`, today's `oak_a`).
- `soft` rounds the borders: extra strips at the corners and kinks of the branches, leaves like small cushions that follow the curve of their tuft.
- For the game: today's oak has 1,260 triangles, these have about 8,800 to 11,600 at 50 leaves. Before they go in they need a lighter version, and a simple one for far away.
