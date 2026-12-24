# Notes for Claude

## About the owner
- Plays on an **iPhone** (Safari). Games are **landscape only**.
- Wants every game to be playable from a **GitHub Pages link** that can be added to the iPhone Home Screen and played offline, with no extra setup. Don't offer other hosts.
- In-game menus should be **full-screen pages**, not pop-ups. (The building shelf at the bottom of the map is the one agreed exception.)
- Text people read is **Alegreya** (serif), numbers and labels are Alegreya Sans; the pixel font is only for the logo, page titles and the numbers on the map.
- Pages should be calm: one clear main button, no patchwork of boxes in different sizes.

- Computer: a **Lenovo Yoga laptop with Windows** (likely no big graphics card, so the desktop game must run well on it).

## Hearthwood for desktop (planned, still being discussed: build nothing before the owner says go)
- Godot, for Steam. Real 3D models with a locked camera (2.5D). The phone version stays as it is.
- Look: the **soft clay style** of `desktop/look-test/`, which the owner loves. Models come from Blender scripts, so one kit changes everything.
- **No seasons.** A cozy cycle of day and night instead.
- Levels add **parts to the same building**, like Lego. Only the two paths get their own look.
- **Every new village gets its own random map**: river, lake, cliffs, forest, grounds.
- One price, no microtransactions, no ads.

## How games are hosted
- GitHub Pages serves branch `claude/brave-feynman-didhm2` at https://ar96tgp.github.io/The-boldifier/
- Each game is a folder there (`tough-guy/`, `cubeguard/`, `glam-dash/`, `unmix/`, `hearthwood/`), played at `https://ar96tgp.github.io/The-boldifier/<folder>/`.
- To publish: build the game, copy the built files into its folder on that branch, push, and give the link.
- Hearthwood shows its version number on the start page: raise `version` in `game/package.json` with every publish and tell the owner which number to look for.
- Each game folder needs `manifest.webmanifest` (`display: fullscreen`, `orientation: landscape`, `scope: ./`), `apple-touch-icon.png`, the `apple-mobile-web-app-*` meta tags (status bar `black-translucent`) and a service worker for offline play.

## Games in this repo
- `game/`: **Hearthwood**, a cozy isometric pixel-art village builder (Vite + TypeScript). See `game/README.md`.
