# Atlas Forge

A mobile-first generator of random, interactive 2D world maps with made-up place names.

Pick a style — **Modern, Medieval, Fantasy, Ancient, Alien, Pirate or Wasteland** — and tap **New map**.
Drag to pan, pinch or scroll to zoom, double-tap to zoom in, and tap any town, peak or patch of land for details.

## How it works

- **Terrain** is one continuous noise function (simplex fBm, ridged mountains, domain warping, craters for some styles).
  Map tiles are painted from it in Web Workers at the exact zoom you are viewing, so zooming in adds new detail
  (hills, tree cover, fields, city streets) instead of blurring.
- **Vector overlay** — rivers, lakes, roads, borders, icons and labels — is drawn as paths every frame, so it stays sharp.
- **World building** runs on a 320×240 analysis grid: priority-flood drainage gives rivers and lakes, settlements are
  scored by coast, river and climate, kingdoms grow outward from capitals, and roads are routed with A* over the terrain.
- **Seeds**: style + seed always rebuilds the same world. The URL hash (`#fantasy-amber-1234`) holds both.

## Run it

No build step. Serve the folder with any static server and open it:

```sh
cd atlas-forge
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening `index.html` straight from disk also works, but browsers block Web Workers on `file://`, so tiles paint on the main thread and feel slower.)

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page shell, layout and styles |
| `core.js` | Seeded noise, the terrain function and the tile painter |
| `styles.js` | Per-style terrain settings, palettes, label look and name generators |
| `world.js` | World building: rivers, lakes, settlements, kingdoms, roads, labels |
| `app.js` | Tile cache, drawing, gestures and UI |
| `tile-worker.js` | Background worker for world building and tile painting |
