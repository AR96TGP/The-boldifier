# New trees (2026-12-31)
After the owner's example of low-poly trees: crooked dark branches you can see, leaves in loose tufts of big facets. The owner dislikes sharp edges: facets are fine, but every border between them must be soft and curved. Only a preview, nothing here is in the game.
- `trees.js` grows them: `SHAPES` lists the tufts, branches look for their way to each one. `TREES.grow('wide', {leaves: .5, crooked: .6, soft: .7})` gives a mesh (`pos nor col tex kind idx`). It also runs in Node (copy it out of the repo first, a parent `package.json` makes it a module).
- **One skin:** trunk, roots and branches are poured together (a distance field turned into a mesh), so there are no breaks at the joints. Every tuft is one skin over its leaf cushions. `soft` says how wide the borders melt.
- **Textures** are code in the page's shader (`PAINT`), no image files: grooves that run along each branch and through the joints (`tex` is the place measured from the middle of the branch), and small pointed leaves that hang over each other.
- `index.html` is the 3D page (needs a small web server, because it loads `today-oak.json`, today's `oak_a`).
- For the game: today's oak has 1,260 triangles, these have 75,000 to 110,000. They must be made much lighter (fewer triangles, textures kept) and get a simple version for far away.
