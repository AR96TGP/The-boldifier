# New trees (2026-12-31)
After the owner's example of low-poly trees: crooked dark branches you can see, leaves in loose tufts of big folded facets. Only a preview, nothing here is in the game.
- `trees.js` grows them: `SHAPES` lists the tufts, branches look for their way to each one. `TREES.grow('wide', {leaves: .5, crooked: .6})` gives flat triangles, `part` says wood (0) or leaves (1). It also runs in Node, for an export to the game.
- `index.html` is the 3D page (needs a small web server, because it loads `today-oak.json`, today's `oak_a`).
- For the game: today's oak has 1,260 triangles, these have about 1,400 to 1,800 at 50 leaves. Forests need a simpler version for far away.
