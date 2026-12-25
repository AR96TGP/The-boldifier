# Notes for Claude

## About the owner
- Plays on an **iPhone** (Safari). Games are **landscape only**.
- Wants every game to be playable from a **GitHub Pages link** that can be added to the iPhone Home Screen and played offline, with no extra setup. Don't offer other hosts.
- In-game menus should be **full-screen pages**, not pop-ups. (The building shelf at the bottom of the map is the one agreed exception.)
- Text people read is **Alegreya** (serif), numbers and labels are Alegreya Sans; the pixel font is only for the logo, page titles and the numbers on the map.
- Pages should be calm: one clear main button, no patchwork of boxes in different sizes.

- Computer: a **Lenovo Yoga laptop with Windows**, bought in 2019, with an **NVIDIA GTX 1050** graphics card. Version 0.1 of the desktop game plays smoothly on it. Keep the light graphics for players with weaker computers.

## Hearthwood for desktop (version 0.3 is playable, in `desktop/hearthwood/`: joining homes, stories, gardens, turning, sound, eight recipes with little quests)
- The owner has Godot installed and a `Godot Games` folder on the PC. Hand over two zips: the Godot project, and a ready Windows version. Raise `config/version` in `project.godot` each time and tell the owner the number.
- How to test and build it: `desktop/hearthwood/README.md`. Alegreya everywhere, no pixel font here.
- Godot, for Steam. Real 3D models with a locked camera (2.5D). The phone version stays as it is, seasons included.
- Look: the **soft clay style** of `desktop/look-test/`, which the owner loves. Models come from Blender scripts, so one kit changes everything.
- **No seasons.** A cozy cycle of day and night instead.
- **The design for everything after 0.1** is the doc "Hearthwood: the design", https://claude.ai/artifact/Prj4rhTo8GEaq7bfVBJoLw . The owner edits it: read it before building. In short:
  - **Nothing gets upgraded, everything transforms.** There are no levels any more since 0.3.
  - Houses take one square; two, three or four join into one home (four make the seven Tetris pieces), with up to four stories. A garden only fills the empty corners inside the home's rectangle, so **a single house, a line and a manor never get one**. The look is proven in `desktop/look-test/homes/`. Joining is a choice: a state where the player tries everything and then **confirms**. After that a home can't be split, only added to, moved or demolished. Transformations work the same way.
  - Two **different** simple buildings become a new one, once (8 recipes: Mill Bakery, Inn, Farmstead, Beer Garden, Town Square, Baker's House, Pie Kitchen, Timber Yard; houses with houses need none). Holding them together glows, puts a shadow in the recipe book and starts a small quest.
  - City Hall is the only building that upgrades. Refunds of buildings older than a day go into its safe, newer ones go back to the player. A level also needs discovered recipes.
  - Buildings turn in four directions, float while carried and drop with a bump.
- The interface will be made with Magnific images later (old wood, stone, paper), high resolution. The owner is happy to buy credits: don't suggest cheaper ways around it. Until then the simple interface stays.
- **Every new village gets its own random map**: a river, a lake, forest, rocks, flowers. **Flat land, no cliffs.** Only **one kind of ground** (grass): no patches of sand, mud or gravel.
- Water must look like **real water**: see-through, moving, reflecting, with smooth shores (see `desktop/look-test/nature-2/`).
- One day is about 10 minutes: 7 of day, 3 of evening and night.
- The game gets its own folder on the owner's PC, because it is made in Godot.
- One price, no microtransactions, no ads.

## How games are hosted
- GitHub Pages serves branch `claude/brave-feynman-didhm2` at https://ar96tgp.github.io/The-boldifier/
- Each game is a folder there (`tough-guy/`, `cubeguard/`, `glam-dash/`, `unmix/`, `hearthwood/`), played at `https://ar96tgp.github.io/The-boldifier/<folder>/`.
- To publish: build the game, copy the built files into its folder on that branch, push, and give the link.
- Hearthwood shows its version number on the start page: raise `version` in `game/package.json` with every publish and tell the owner which number to look for.
- Each game folder needs `manifest.webmanifest` (`display: fullscreen`, `orientation: landscape`, `scope: ./`), `apple-touch-icon.png`, the `apple-mobile-web-app-*` meta tags (status bar `black-translucent`) and a service worker for offline play.

## Games in this repo
- `game/`: **Hearthwood**, a cozy isometric pixel-art village builder (Vite + TypeScript). See `game/README.md`.
