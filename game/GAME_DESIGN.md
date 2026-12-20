# Hearthwood — Game Design

*Working title.* A cozy, slow-paced, 2.5D isometric pixel-art medieval village builder for mobile, with a light touch of fantasy.

## Pillars
- **Cozy, not stressful.** No bankruptcy, no starvation deaths, no raids. When food runs out the village stops growing; nothing is lost.
- **Slow and relaxing.** A day lasts 15 seconds at normal speed, a season is 8 days, a year is 32 days.
- **Light fantasy.** A medieval village with gentle magic: a wizard tower, fairy shrines, sparkles. No monsters.
- **Hand-made look.** All art is 16-bit-style pixel art, drawn procedurally in code. No image files.
- **Mobile first.** Built for touch and portrait phones, and also works in landscape, on tablets and on desktop.

## The land: clearing the forest
- The map is 48×48 tiles, split into a 6×6 grid of 8×8-tile **plots**.
- You start with the four middle plots cleared (16×16 tiles). Every other plot is **dense forest**.
- A **signpost** stands at the edge of each plot that borders your land. Tap it, or any forest tile next to your land, to open the plot page.
- Clearing a plot costs gold and wood, and each one costs more than the last. The felled timber gives back some wood. Some trees, boulders and water stay on the new land.
- A river runs through the map, and there are a few ponds. Roads over water become wooden bridges.

## Core loop
Build homes → villagers move in → they pay taxes and work → resources → more buildings and happiness → clear more forest → more space.

## Resources
| Resource | Source |
|---|---|
| Gold | Taxes from villagers (more with markets and happiness) |
| Wood | Lumber camps (more trees nearby means more wood), felling trees, clearing plots |
| Stone | Quarries next to boulders, breaking boulders |
| Food | Wheat farms (seasonal: summer ×1.3, autumn ×0.8, winter ×0.15) |

Villagers eat 0.25 food a day. Jobs are filled from the population; if there are more jobs than villagers, every workplace runs at reduced capacity.

## Buildings (milestone 1)
| Category | Buildings |
|---|---|
| Homes | Cottage (4), Townhouse (10) |
| Food | Wheat Farm (2×2 field), Windmill (+25% for farms within 4 tiles) |
| Industry | Lumber Camp, Stone Quarry |
| Village | Well, Market (+15% tax each, up to 3), Chapel, Wizard Tower (+20% for farms within 4 tiles) |
| Decor | Flower Garden, Bench & Lantern, Fairy Shrine, Plant a Tree |
| Tools | Dirt Road / Bridge, Clear Land (bulldoze) |

Most buildings need a road next to them to work. Decor and wells don't.

## Happiness
Wells, gardens, shrines, chapels and similar buildings add *joy*. Happiness compares joy with what the population needs, which grows as the village grows. Higher happiness means faster growth and higher taxes. An empty pantry lowers it.

## UI rules
- **No pop-ups.** Every page is a **full-screen** page with a back button: Build, Building details, Wild Forest (plot), Village overview, Menu, How to play and New village. The HUD only shows small toasts that fade out.
- HUD: a resource bar at the top (tap it for the village overview), a season and day panel, and a bottom bar with Menu, Speed and Build.
- **Placing a building:** a green or red ghost shows where it will go. Tap or drag to move it, ✓ to place, ✗ to stop. You stay in placement mode so you can place several in a row.
- **Roads and other tools:** drag with one finger to paint. Two fingers pan and pinch to zoom.
- Zoom levels are whole-number steps so pixels always stay crisp.
- The game autosaves every in-game day and whenever the app goes to the background.

## Roadmap
1. **Playable base** ✅ map, camera, forest plots, roads and bridges, place and demolish, walking villagers, simple economy, seasons, save and load, full-screen UI.
2. **Production chains:** wheat → mill → bakery → bread; lumber → sawmill → planks; iron, smithy and tools; storage barns; workers who walk to their jobs.
3. **Population tiers:** peasants → townsfolk → merchants → nobles; homes upgrade on their own when their needs are met.
4. **Seasons and events:** snow, autumn colours and spring blossom; gentle events like travelling merchants, festivals and the wizard's visits; town ranks (Hamlet → Village → Town → City) that unlock buildings.
5. **More land and fantasy content:** special plots (crystal glade, old ruins), more magical buildings.
6. **Polish:** animations, sound and music, settings, and installing the game as an app (PWA).
