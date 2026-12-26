# Notes for Claude

## About the owner
- Plays on an **iPhone** (Safari). Games are **landscape only**.
- Wants every game to be playable from a **GitHub Pages link** that can be added to the iPhone Home Screen and played offline, with no extra setup. Don't offer other hosts.
- On the phone, in-game menus should be **full-screen pages**, not pop-ups. (The building shelf at the bottom of the map is the one agreed exception.) On desktop it is different, see below.
- Text people read is **Alegreya** (serif), numbers and labels are Alegreya Sans; the pixel font is only for the logo, page titles and the numbers on the map.
- Pages should be calm: one clear main button, no patchwork of boxes in different sizes.

- Computer: a **Lenovo Yoga laptop with Windows**, bought in 2019, with an **NVIDIA GTX 1050** graphics card. Version 0.1 of the desktop game plays smoothly on it. Keep the light graphics for players with weaker computers.

## Hearthwood for desktop (version 0.8 is playable, in `desktop/hearthwood/`: joining homes, stories, gardens, ten recipes with little quests, City Hall with its safe and laws, the port, the river people, the painted interface, free decorations, main streets and squares, festivals, the merchant, a photo mode, the forest and mountain people, journeys with letters, wonders, barns and rising prices, and the dice game in the tavern with lucky acorns)
- The owner has Godot installed and a `Godot Games` folder on the PC. Hand over two zips: the Godot project, and a ready Windows version. Raise `config/version` in `project.godot` each time and tell the owner the number.
- How to test and build it: `desktop/hearthwood/README.md`. Alegreya everywhere, no pixel font here.
- Godot, for Steam. Real 3D models seen from above. Since 0.4.1 the camera **turns freely** (right button, or Shift and the left one; no quarter turns, Home turns it back), so every side of a building must look good. The phone version stays as it is, seasons included.
- Look: the **soft clay style** of `desktop/look-test/`, which the owner loves. Models come from Blender scripts, so one kit changes everything.
- **No seasons.** A cozy cycle of day and night instead.
- **The design for everything after 0.1** is the doc "Hearthwood: the design", https://claude.ai/artifact/Prj4rhTo8GEaq7bfVBJoLw . The owner edits it: read it before building. In short:
  - **Nothing gets upgraded, everything transforms.** There are no levels any more since 0.3.
  - Houses take one square; two, three or four join into one home (four make the seven Tetris pieces), with up to four stories. A garden only fills the empty corners inside the home's rectangle, so **a single house, a line and a manor never get one**. The look is proven in `desktop/look-test/homes/`. Joining is a choice: a state where the player tries everything and then **confirms**. After that a home can't be split, only added to, moved or demolished. Transformations work the same way.
  - Two **different** simple buildings become a new one, once (10 recipes; houses with houses need none). Three clear steps: **found** (they glow, a shadow in the book), **help** (somebody appears with a wish, the player says yes), **make**. A wish always asks for something new, never for what is already there, and shows an icon with every number. Pages that are not found have a riddle.
  - City Hall is the only building that upgrades, and it gives the village its rank. Refunds of buildings older than a day go into its safe, newer ones go back to the player. A tenth of taxes, wood, stone and planks goes in by itself. A level also needs discovered recipes.
  - **Neighbours** become friends because of what the village is like, never through deliveries. They give hints, friendship never goes down, and they are optional.
  - Buildings turn in four directions, float while carried and drop with a bump.
- **The interface** (agreed with a moodboard): dark walnut glass at 45% transparency with a thin brass edge and few ornaments (made in code, `shaders/glass.gdshader`), and bright 2D icons and enamel buttons with a 3D effect, made with Magnific (Nano Banana 3, 65 credits a sheet, cut with `art/cut.py`). Every building icon is painted from a photo of its real model. **No empty pages:** one building gets a small side panel while the game goes on, bigger things get a window that is just as big as its content, only the start page fills the screen. Whoever talks to the player gets a small speech panel with a face, one thought, and why it matters: never everything at once. Own cursors (`ui/c_*.png`). The owner is happy to buy credits: tell the price first, don't suggest cheaper ways around it.
- **Since 0.5:** decorations stand anywhere, not on squares, and are always paid back; roads two wide become a main street, three wide a paved square, by themselves; festivals on the square get stars for *different* decorations around it; the merchant sells rare ones. **No dead ends and nothing forced:** goals count in any order, and a village without gold always recovers (`rescue()` in `tests/rules.gd`).
- **Since 0.6:** every people shows the way to the next (river, forest, mountains). On far journeys a letter asks one question with two answers; without an answer they decide, and they never come home with nothing. Wonders are paid from the safe of the City Hall, one step a day. Things that shine all night use a `shine...` material, windows use `glow`. The book has two pages of ten recipes.
- **Since 0.7:** things are earned. Prices rise with every building of a kind, stores are limited (barns), wonders cost a fortune and treasures from journeys. Playing time for a person: Village 30 minutes, Town 2 hours, City 5, all wonders 8 to 10 (the robots in `tests/rules.gd` need about 17, 70 and 215 minutes and 6 to 7 hours). No fast buttons, only pause. The first 30 minutes stay quick, something new about every 10 minutes, never a dead end.
  - **Five Roofs** in the tavern: first person, fixed camera, the village goes on meanwhile. More luck than thinking, **honest dice, never hidden odds**, no tricks to make people chase their losses. You bet gold; winners also get **lucky acorns**: only won, never lost and **never sold for money**, for unique things on the acorn shelf.
- **Since 0.7.1:** 74 sounds (ElevenLabs, always tell the price). Every place has its own music, a riser comes before the big moments, every kind of building says hello. Losing sounds funny, never cruel.
- **Since 0.7.3 (the owner's remarks after playing):** nothing is there from the start, **everything is earned step by step**: Camp, Settlement, Hamlet, Village, Market Village, Town, Great Town, City. One building opens the next; joining homes comes with the Village Hall, decorations in groups, the recipe book from Grandmother Ilse with the Market Village. No money without work. Happiness has to be looked after, but people don't run away at once. Decorations: a small grid, quarter turns, a mark where they land, and always movable by a click. Every goal says how far it is and leads somewhere useful. Never the same riddle twice.
- **Since 0.7.4:** everything new is a moment: big centred Alegreya titles, and cards that fly in, turn around and fly into the Build button (`scripts/reveal.gd`). Whatever opens in a later version gets one too. (Since 0.7.5 they do stop the village: see below.)
- **Since 0.7.5: every new building is an effort** (`scripts/efforts.gd`): somebody asks, the player does it by hand, and learns something they need later. No "make 100 of something" and wait. Good places give four work buildings up to a quarter more, **never a penalty**, and goals never count on it, so nobody has to build in a certain way. Every step (Settlement to City) needs people, happiness and a full chest that pays for it. Happiness matters: it changes taxes a lot, and below 40 nobody new moves in. Title and cards come together, and only a panel with **Continue** closes them, never a click beside it. Red bubbles lead to what is new: ! on the button, a number on the tab, ! on the card. **No "Free Building" mode and no easy mode**, the owner does not want them.
- **Since 0.8:** twelve pieces of land under **clay clouds** around the village, 24 by 24 tiles each: look (a scout), help (whoever lives there has a wish), move in (you pay). Behind every cloud is a place of its own with a person and a small lasting gift. One piece from the Market Village on, 4 from the Town, 8 from the Great Town, all from the City. Old villages must never change: the middle of the land is made with the same dice as before.
- **Wanted later:** a real tutorial for new players, bigger barns or barns that join, and a **kingdom that looks clearly different from the village** (more than stone walls and castles). The empire's look is approved, Roman or not.
- **Next, agreed:** a kingdom (15 hours) and an empire (30 hours) with their own building styles, where the player decides which homes change. Fishing as a second minigame.
- **Every new village gets its own random map**: a river, a lake, forest, rocks, flowers. **Flat land, no cliffs.** Only **one kind of ground** (grass): no patches of sand, mud or gravel.
- Water must look like **real water**: see-through, moving, reflecting, with smooth shores (see `desktop/look-test/nature-2/`).
- One day is about 10 minutes: 7 of day, 3 of evening and night.
- The game gets its own folder on the owner's PC, because it is made in Godot.
- One price and a free demo, no ads. Perhaps paid packs later: pretty, but never making you stronger. Nothing you bet or win can be bought.

## How games are hosted
- GitHub Pages serves branch `claude/brave-feynman-didhm2` at https://ar96tgp.github.io/The-boldifier/
- Each game is a folder there (`tough-guy/`, `cubeguard/`, `glam-dash/`, `unmix/`, `hearthwood/`), played at `https://ar96tgp.github.io/The-boldifier/<folder>/`.
- To publish: build the game, copy the built files into its folder on that branch, push, and give the link.
- Hearthwood shows its version number on the start page: raise `version` in `game/package.json` with every publish and tell the owner which number to look for.
- Each game folder needs `manifest.webmanifest` (`display: fullscreen`, `orientation: landscape`, `scope: ./`), `apple-touch-icon.png`, the `apple-mobile-web-app-*` meta tags (status bar `black-translucent`) and a service worker for offline play.

## Skills
- `.claude/skills/game-visual-polish/`: the owner's skill for better graphics with named techniques, layer by layer with before and after pictures. Use it for looks.

## Games in this repo
- `game/`: **Hearthwood**, a cozy isometric pixel-art village builder (Vite + TypeScript). See `game/README.md`.
