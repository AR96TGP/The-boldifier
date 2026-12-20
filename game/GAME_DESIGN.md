# Hearthwood — Game Design

*Working title.* A cozy, slow-paced, 2.5D isometric pixel-art medieval village builder for **mobile in landscape**, with a light touch of fantasy.

## Pillars
- **Cozy, not stressful.** No bankruptcy, no deaths, no raids. Shortages only pause growth or lower taxes. Nothing is ever lost.
- **Slow and relaxing.** A day lasts 15 seconds at normal speed, a season is 8 days, a year is 32 days.
- **Light fantasy.** A medieval village with gentle magic: a wizard tower, fairy shrines, sparkles. No monsters.
- **Hand-made look.** All art is 16-bit-style pixel art, drawn procedurally in code. No image files.
- **Mobile, landscape only.** In portrait, a full-screen "turn your phone sideways" page appears. When you start or continue the game on Android, it goes full screen and locks to landscape. The web-app manifest also asks for landscape when the game is installed to the home screen. iOS ignores orientation locks, so the rotate page covers iPhones. Desktop browsers work too.

## The land: clearing the forest
- The map is 48×48 tiles, split into a 6×6 grid of 8×8-tile **plots**.
- You start with the four middle plots cleared. Every other plot is **dense forest**.
- **Signposts** at the forest edge, or tapping forest next to your land, open the Wild Forest page. Clearing a plot costs gold and wood, and each one costs more than the last. Felled timber gives back some wood.
- A river and ponds run through the map. Roads over water become bridges. Fishing huts must touch water.

## Core loop
Build homes → villagers move in → they pay taxes and staff workplaces → goods → homes upgrade and pay more → the settlement ranks up and unlocks new buildings → clear more forest.

## Resources and production chains
| Chain | Steps |
|---|---|
| Food | Vegetable Farm (rests in winter) · Fishing Hut (works all year, ×0.75 in winter) |
| Bread | Wheat Farm → **wheat** → Windmill → **flour** → Bakery → **bread** |
| Planks | Lumber Camp → **wood** → Sawmill → **planks** |
| Cloth | Sheep Pasture → **wool** → Weaver → **cloth** |
| Stone | Quarry next to boulders |
| Gold | Taxes |

- Workplaces are staffed from the population. If there are more jobs than villagers, every workplace runs at reduced capacity.
- Converters only work when their input is in stock. They run in chain order each day, so fresh wheat can be milled the same day.
- Everyone eats 0.25 food a day. Houses also need bread and Manors need cloth. A shortage drops their taxes back to Cottage level. Nobody leaves.

## Homes grow by themselves
| Level | Housing | Tax per person | Grows into the next level when |
|---|---|---|---|
| Cottage | 4 | 0.5 | Village rank, a well within 4 tiles, a market within 6, bread in stock, and 10 planks + 5 stone |
| House | 7 | 0.9 | Town rank, a chapel and a tavern within 6, bread and cloth in stock, and 20 planks + 15 stone + 5 cloth |
| Manor | 12 | 1.4 | — |

At most two homes upgrade per day, with a puff of dust and a message. Each home's page shows its checklist for the next level.

## Ranks
| Rank | Needs | Unlocks |
|---|---|---|
| Hamlet | — | Cottage, Vegetable Farm, Fishing Hut, Lumber Camp, Quarry, Well, Garden, Bench & Lantern, Trees, Roads |
| Village | 30 villagers | Wheat Farm, Windmill, Bakery, Sawmill, Market, Chapel, Fairy Shrine |
| Town | 80 villagers, 8 Houses | Sheep Pasture, Weaver, Tavern, Wizard Tower, Fountain |
| City | 180 villagers, 8 Manors | (future content) |

Each rank-up opens a full-screen celebration page that shows the new buildings. Locked buildings appear in the build catalogue with a padlock.

## Seasons
- They change how much you produce: wheat is ×1.3 in summer and ×0.15 in winter, vegetables stop in winter, and fish slow down.
- They also change the look of the world, sweeping across the map when a new season begins:
  - **Spring:** fresh grass, more flowers, blossom on the oaks, drifting petals.
  - **Summer:** lush green, apples on the oaks, golden wheat.
  - **Autumn:** golden grass, orange and red oaks, falling leaves.
  - **Winter:** snow on the ground, roofs, trees, fields and roads, plus icy riverbanks and falling snow.

## Feedback
- **Thought bubbles** over buildings show what they are missing: a road, an input good, bread, cloth or boulders. Shortages that affect every home only show on some homes, so the view stays calm.
- **Villagers** walk real routes along the roads between homes and workplaces, found with path-finding, then step inside. Sheep graze in pastures, and chimneys, bakeries and taverns smoke.
- Toast messages announce seasons, upgrades and shortages.

## UI rules
- **No pop-ups.** Every page is full screen with a back button: Title, Build (category sidebar plus grid), Building details, Locked building info, Wild Forest, Village overview (all resources with daily change, plus rank progress), Rank-up, Menu, How to play and New village. Pages use two columns in landscape.
- **HUD:**
  - The resource bar at the top shows only resources that matter at your current rank. Tap it for the overview.
  - A calendar panel shows the rank, season and day.
  - The bottom bar has Menu, Speed and Build.
- **Controls:**
  - Building placement uses a green or red ghost: tap or drag to move it, ✓ to place, ✗ to stop.
  - Tools such as roads paint by dragging. Two fingers pan and pinch to zoom.
  - Zoom levels are whole-number steps so pixels always stay crisp.
- **Saving:** the game autosaves every day and when the app goes to the background. Saves from earlier versions are upgraded automatically.

## Roadmap
1. **Playable base** ✅
2. **Production chains** ✅ (wheat, bread, planks, cloth)
3. **Home levels and ranks** ✅
4. **Seasons** ✅ visual and economic. *Next:* gentle events (travelling merchant, harvest festival, the wizard's visit) and seasonal decorations.
5. **City rank content:** a grand hall, a library and an alchemist; special forest plots (crystal glade, old ruins) with their own resources.
6. **Polish:** sound and music, a settings page, an offline-capable installable app (service worker), and a tutorial for the first few minutes.
