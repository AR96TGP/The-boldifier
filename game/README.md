# Hearthwood

A cozy 2.5D isometric pixel-art medieval village builder for mobile browsers, played in landscape. See [GAME_DESIGN.md](GAME_DESIGN.md) for the design.

All graphics are drawn in code when the game starts (see `src/gfx`). There are no image files.

## Play it

**https://ar96tgp.github.io/The-boldifier/hearthwood/**. On iPhone, open it in Safari, tap Share, then Add to Home Screen. It runs full screen and works offline.

The site is GitHub Pages, served from branch `claude/brave-feynman-didhm2`, where each game has its own folder. To update it: `npm run build` here, copy `dist/` over `hearthwood/` on that branch, and push.

## Run it

```bash
cd game
npm install
npm run dev        # opens on http://localhost:5173 (also reachable from a phone on the same Wi-Fi)
```

`npm run build` writes a static site to `game/dist/` that you can host anywhere.

## Code map

| Folder | What's inside |
|---|---|
| `src/gfx` | Pixel rasteriser, isometric painter, palette, bitmap font, icons and all sprite art |
| `src/world` | Game data (`defs.ts`), getting-started goals (`goals.ts`), villagers' requests and ranks (`requests.ts`), plus map generation, rules, economy, events, villagers and saving (`world.ts`) |
| `src/render` | Ground shader (`ground.ts`) and the depth-sorted renderer with camera and particles (`renderer.ts`) |
| `src/ui` | HUD, full-screen pages, touch input, CSS |
| `src/audio` | Procedural chiptune music and sound effects (Web Audio) |
| `src/game.ts` | Ties everything together: modes, placement, painting, main loop |
| `tools/` | The Python script that made the original style mockup |
