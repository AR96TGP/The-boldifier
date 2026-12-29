# Hearthwood — Game Design

*Working title.* A cozy, slow-paced, 2.5D isometric pixel-art medieval village builder for **mobile in landscape**, with a light touch of fantasy.

## Pillars
- **Cozy, not stressful.** No bankruptcy (unpaid costs only slow workshops), no deaths, no raids. Shortages only pause growth or lower taxes. Nothing is ever lost.
- **Slow and relaxing.** A day lasts 15 seconds at normal speed, a season is 8 days, a year is 32 days.
- **Light fantasy.** A medieval village with gentle magic: a wizard tower, fairy shrines, sparkles. No monsters.
- **Hand-made look.** All art is 16-bit-style pixel art, drawn procedurally in code. No image files.
- **Mobile, landscape only.** In portrait, a full-screen "turn your phone sideways" page appears. When you start or continue the game on Android, it goes full screen and locks to landscape. The web-app manifest also asks for landscape when the game is installed to the home screen. iOS ignores orientation locks, so the rotate page covers iPhones. Desktop browsers work too.

## The land: clearing the forest
- The map is 48×48 tiles, split into a 6×6 grid of 8×8-tile **plots**.
- You start with the four middle plots cleared. Every other plot is **dense forest**.
- **Signposts** at the forest edge, or tapping forest next to your land, open the Wild Forest page. Clearing a plot costs gold and wood, and each one costs more than the last (120 gold × 1.25 per plot, 40 wood × 1.16). Felled timber gives back some wood.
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
| Stone | Quarry (anywhere: trees and rocks on the map are only for looks, and buildings can go on top of them) |
| Gold | Taxes |

- Workplaces are staffed from the population. If there are more jobs than villagers, every workplace runs at reduced capacity.
- Converters only work when their input is in stock. They run in chain order each day, so fresh wheat can be milled the same day.
- Everyone eats 0.25 food a day. Houses also need bread and Manors need cloth. A shortage drops their taxes back to Cottage level. Nobody leaves.

## Homes grow by themselves
| Level | Housing | Tax per person | Grows into the next level when |
|---|---|---|---|
| Cottage | 4 | 0.5 | Village rank, a well within 4 tiles, a market within 6, bread in stock, and 10 planks + 5 stone |
| House | 7 | 0.9 | Town rank, a chapel and a tavern within 6, bread and cloth in stock, and 20 planks + 15 stone + 5 cloth |
| Manor | 12 | 1.4 | You choose a path (see Building upgrades) |

At most two homes upgrade per day, with a puff of dust and a message. Each home's page shows its checklist for the next level.

## What each building is for
Every build card shows one line saying what the building does, not only its jobs.
- **Cattle Farm** (Village): 3 wheat → 5 meat a day, all year. Meat with vegetables or fish is a varied diet: happiness +10.
- **Greenhouse** (Town): vegetable farms within 4 tiles (more when upgraded) grow at full speed in winter.
- **Trading Post** (Village, one only): sells up to 10 a day of each good the player allows, always keeping 150.
- **Builder's Yard** (Town, one only): all buildings and upgrades cost 15% less.
- **Chapel** (one only): every 4th day, 0.5 gold donated per villager and a wedding (+2 villagers) if there is room. Manors need one anywhere in the village.
- **Longhouse → Courtyard House → Estate** (Village, 2×2): homes for 20, 34, 56. Grows like a cottage and counts as four homes for ranks.
- **Wool → cloth**: 5 cloth turns a House (7 people, 0.9 gold each) into a Manor (12 people, 1.4 gold each).

## Hall and laws
Village Hall (Village rank) → Town Hall → City Hall, one only. One law at a time, changed once every 8 days. See `LAWS` in `src/world/defs.ts`. City Kitchens buy missing food for 8 gold each.

## Merchant, caravans, treasures and dice
- Offers are sized to the village: a week of food, barter for the biggest pile, and prices that vary by luck and by how rich the player is.
- Mystery crates (40% junk), caravans (30% lost, 4 days, up to 10 gold for each villager), and seven one-off treasures for 5,000 to 40,000 gold with permanent effects.
- Dice at the Tavern: 5 rolls a day, returns about 83% on average. In-game gold only.

## Wonders
City rank, 3×3 tiles, one of each. A foundation, then four paid stages of 4 days. The Trading Post never sells what the next stage needs.
- **Great Cathedral** (61,000 gold): pilgrims bring 40 food a day, happiness +20 and never below 70.
- **Royal Castle** (77,000 gold): running costs −40%, and robbed caravans still bring home half.
- **Elder Tree** (53,000 gold): farms work at full speed all year and make 20% more.

## Running costs
Every building except homes costs gold daily (`UPKEEP` × `UPKEEP_RANK`). Upgrading a building does not raise it. A Hamlet pays nothing and a City the most. If the gold runs out, everything except food and bread works at half speed and happiness drops by 10. Nothing is ever lost.

## Screen layout
- One thin row of resources at the top, always on one row (it shrinks to fit). Tap it for the Village page.
- Small icons at the edges: goal or wonder (left), visitor (left), news bell (right).
- Nothing pops up over the map by itself. Events go to the **News** page and light up the bell: a number for new things, a red ! for problems. Routine news (seasons, donations) is listed but does not light the bell.
- Only the answer to something the player just tapped shows as a short line under the top row.
- Pages are HTML text in Alegreya, so words wrap by themselves; the pixel font is only for the logo, page titles and the numbers on the map (`fitText` in `ui/dom.ts` keeps those in place).

## Reading the stats
- Tap any number in the top row for its own page: is there enough, what adds and takes on an average day, how it is made and what holds it up, what to do (with a button that goes there), and what it is for.
- The numbers come from a ledger (`World.ledger`, last 8 days) that every change goes through with a reason, so the page always adds up. New ways to gain or use a resource must call `flow()`.
- The answers and advice live in `world/report.ts`. Advice follows the chain back to the step that is really short.
- Happiness has its own page built from `joyParts()`, the same list the game uses to work it out.

## Building upgrades
Level 2 is one simple upgrade: producers make 60-75% more with the same workers, the Well, Market and Tavern reach further, the Chapel becomes a Church, the Library speeds workshops up by 15%, the Wizard Tower and Greenhouse reach 6 tiles (`UPGRADES` in `src/world/defs.ts`).

From level 3 to 5 every home, food, craft and village building takes one of **two paths** (homes: from level 4, after Manor). All of it is data in `src/world/paths.ts`; the drawings are in `src/gfx/looks.ts`.

| Building | First path | Second path |
|---|---|---|
| Cottage | Row House: more people | Mansion: more tax |
| Longhouse | Grand Court: more people | Palace: more tax |
| Vegetable Farm | Great Garden: more food | Herb Garden: sells herbs |
| Fishing Hut | Fishing Fleet: more fish | Smokehouse: sells fish, no bad seasons |
| Wheat Farm | Golden Fields: more wheat | Winter Wheat: no bad seasons |
| Cattle Farm | Ranch: more meat | Dairy: sells cheese |
| Windmill | Tall Mill: more flour | Stone Mill: little wheat needed |
| Bakery | Bread Hall: more bread | Pastry Shop: sells cakes |
| Lumber Camp | Timber Yard: more wood | Forest Keeper: a little less wood, happiness 6 / 12 / 20 |
| Stone Quarry | Great Quarry: more stone | Gem Mine: sells gems |
| Sawmill | Great Sawmill: more planks | Carpenter: sells furniture |
| Sheep Pasture | Wool Farm: more wool | Fine Fleece: sells soft wool |
| Weaver | Cloth Hall: more cloth | Tailor: sells fine clothes |
| Alchemist | Gold Maker: more gold | Potion Shop: farms nearby grow faster |
| Well | Bath House: happiness 20 / 35 / 55 | Water Tower: reaches 9 / 11 / 13 tiles, farms there +10 / 15 / 20% |
| Market | Grand Bazaar: taxes +22 / 25 / 30% (best three markets count) | Merchants' Guild: prices 10 / 20 / 35% better, visitors 15 / 30 / 50% sooner |
| Tavern | Theatre: happiness 30 / 50 / 80 | Grand Inn: guests pay 12 / 32 / 62 gold a day |
| Church | Minster: donations 2.5 / 3 / 4 times a Chapel's | Monastery: 10 / 20 / 35 food and 5 / 10 / 18 bread a day, all year |
| Library | University: workshops +20 / 27 / 35% | Farm School: all farms +10 / 16 / 25% |
| Wizard Tower | Harvest Magic: farms in 6 / 7 / 8 tiles +35 / 45 / 60% | Moon Magic: a free blessing of 3 / 4 / 6 days every season |
| Greenhouse | Glass Garden: 8 / 10 / 12 tiles, vegetables +5 / 10 / 15% | Orangery: 8 / 14 / 22 food a day, all year |

Rules:
- Any mix is fine. Nothing locks a village into a style.
- Changing path costs the path's first step again and keeps the level.
- The building page can pay for all buildings of the same kind, level and path at once. The full price shows first; the second tap pays.
- "Sells" paths earn 12 / 32 / 62 gold a day and keep making their level 2 goods.
- A path keeps everything the building did at level 2. Of helpers of the same kind only the best one counts for a farm or the village.
- Prices never rise with the number of buildings. In gold, a level pays itself back in about 10, 30 and 75 minutes.

## Moving and good neighbours
- **Move** any building for free, as often as you like: Build, Tools, Move Buildings, or "Move it" on its page. It keeps its level, path and builders.
- **Good neighbours** (`src/world/friends.ts`) are 25 pairs that help each other side by side or with one tile between them: 10% more goods, 5% more tax from a home, or happiness. Each kind counts once.
- It is only ever a bonus. Nothing needs a certain place, so the map never forces a layout.
- While a building is held, hearts show the good neighbours of that spot. The Village Book lists every pair.

## Ranks
| Rank | Needs | Unlocks |
|---|---|---|
| Hamlet | — | Cottage, Vegetable Farm, Fishing Hut, Lumber Camp, Quarry, Well, Garden, Bench & Lantern, Trees, Roads |
| Village | 30 villagers | Wheat Farm, Windmill, Bakery, Sawmill, Market, Chapel, Fairy Shrine |
| Town | 80 villagers, 8 Houses | Sheep Pasture, Weaver, Tavern, Wizard Tower, Fountain |
| City | 180 villagers, 8 Manors | Library (+10% to all workshops, one is enough), Alchemist (stone → gold), Hero Statue |
| Great City | 400 villagers, 6 requests done, 10 buildings at level 4 or 5 | Bank (0.5% of saved gold a day, at most 0.25 per villager), Explorers' Guild, Triumph Arch |
| Capital | 900 villagers, 18 requests, 20 buildings at level 5, 1 wonder | Embassy (requests come daily and pay 50% more), Clock Tower |
| Kingdom | 1500 villagers, 36 requests, 50 buildings at level 5, 2 wonders | Skyship Dock (every 4th day a load of the scarcest goods), Moon Gate |

Which buildings and which wonders is always the player's choice. Running costs do not go up after City.

Each rank-up opens a full-screen celebration page that shows the new buildings. Locked buildings appear in the build catalogue with a padlock.

## Requests and thank-you gifts
- They start when the nine getting-started goals are done and never end. Up to three villagers ask for something at a time; a new one comes two days after the last (every day with an Embassy).
- They ask for goods, a building, a building at a higher level (either path), planted trees or more happiness. Nothing runs out of time, and "Not now" has no penalty.
- The gold is worth more than what was asked, about 10% on top of a village's income.
- Every fifth thank-you is a gift to choose: taxes, workshops or farms +2%, or happiness +2, each up to ten times.
- The crown on the map opens the page (`src/world/requests.ts`), with the next rank beside it. It shows a mark when somebody can be helped.

## Expeditions
- The Explorers' Guild (Great City) sends explorers to nine faraway places, three for each rank from Great City to Kingdom, for 20,000 to 800,000 gold and some food.
- On the way they write four letters. The **safe** answer costs about 5% of the trip in gold or goods; the **brave** one is free, finds 6 to 12% of the price in gold when it works (50 to 70%), and costs a heart when it does not. With both hearts gone they turn back, and the next try costs half.
- Letters wait for an answer for ever. Always safe always arrives; always brave arrives a bit less than half the time.
- Each place hides one rare thing, placed for free, that works while it stands in the village: farms, workshops or taxes +10%, 10% cheaper building, more visitors, better rewards, gold or happiness.
- After all nine, trips beyond the map bring stars: each makes everything 1% better and costs 25% more than the last. This keeps gold useful for as long as anyone plays.
- Rules in `src/world/journeys.ts`, pictures in `src/gfx/places.ts`.

## Seasons
- They change how much you produce: wheat is ×1.3 in summer and ×0.15 in winter, vegetables stop in winter, and fish slow down.
- They also change the look of the world, sweeping across the map when a new season begins:
  - **Spring:** fresh grass, more flowers, blossom on the oaks, drifting petals.
  - **Summer:** lush green, apples on the oaks, golden wheat.
  - **Autumn:** golden grass, orange and red oaks, falling leaves.
  - **Winter:** snow on the ground, roofs, trees, fields and roads, plus icy riverbanks and falling snow.

## Events (gentle, never harmful)
- **Travelling Merchant:** a covered wagon parks on a road for 4 days. Tap it for a full-screen trading page with 3 offers, each usable twice. Offers grow with your rank (wood, food, stone, planks, bread, cloth).
- **Wandering Wizard:** from Village rank. Visits for 3 days and offers a choice of 2 blessings, each lasting 6 days: Bountiful Harvest (+50% food), Golden Touch (+30% taxes), Swift Hands (+40% workshops) or Joyful Hearts (+15 happiness).
- **Harvest Festival:** every autumn on day 4, once the village has 10 people. +12 happiness for 3 days, warmer evenings and fireworks at dusk.
- **Travellers:** when there are empty homes, a family of up to 5 moves in.
- An event happens every 7–12 days. While a visitor is in town, a glowing chip in the HUD shows them and a bubble floats over the wagon or the wizard.

## Getting started goals
A goal tracker under the calendar guides the first minutes with nine small goals: lay a road, build a cottage, a vegetable farm, a lumber camp, 3 cottages, a fishing hut and a well, reach 20 villagers, and clear a patch of forest. Each gives a small gift. The Build button pulses until the first few are done. After that, the tracker becomes a crown that opens the requests and the next rank. The full-screen Goals page lists everything along with a hint for the current goal. Saves from before goals existed skip them if the village is already under way.

## Sound
- Everything is synthesised with the Web Audio API. There are no audio files.
- **Music:** a soft chiptune that changes with the season:
  - spring in C major, bouncy
  - summer in D major, warm
  - autumn in A minor, wistful
  - winter in E minor, slow with bells

  Melodies are generated from a seed with an A A' B A structure and vary every few loops.
- **Sound effects:** placing buildings, roads, digging, coins, home upgrades, rank-up fanfare, forest clearing, the season chime, the merchant's bell, the wizard's magic, goals, errors and UI clicks.
- Birdsong plays in spring and summer.
- **Settings:** music and sounds each have an on/off toggle, remembered on the device. Audio starts on the first tap (Begin or Continue) and pauses when the app is in the background.

## Feedback
- **Thought bubbles** over buildings show what they are missing: a road, an input good, bread or cloth. Shortages that affect every home only show on some homes, so the view stays calm.
- **Villagers** walk real routes along the roads between homes and workplaces, found with path-finding, then step inside. Sheep graze in pastures, and chimneys, bakeries and taverns smoke.
- Toast messages announce seasons, upgrades and shortages.

## UI rules
- **One calm sheet per page** (`open`, `sec`, `line`, `item`, `panel`, `groups` in `src/ui/screens.ts`): a slim title bar, a panel or a list of groups on the left, and one sheet with thin lines. No frames in frames. Things of the same kind have the same size.
- **One main button** on a page is gold or green; the others are quiet. A button that can not be used says why, with a link to what is missing.
- **What matters comes first:** what is wrong, then what you can do, then the numbers.
- **Fonts:** Alegreya for reading, Alegreya Sans for numbers and labels (both SIL Open Font License, in `public/fonts`).
- **No pop-ups.** Every page is full screen with a back button: Title, Building details, Locked building info, Wild Forest, Village overview (all resources with daily change, plus rank progress), Rank-up, Menu, How to play and New village. Pages use two columns in landscape.
- **Village Book:** one page for every building: what it is, what it does, tips, facts, every level and path with pictures and prices, and what it works together with. The words are in `src/world/book.ts`; all prices and amounts are read from `defs.ts` and `paths.ts`. Opens from the Menu, the book on the Build page, "Read about it" on a building's page, and by tapping a locked building. A new building needs an entry in `BOOK`.
- **HUD:**
  - The resource bar at the top shows only resources that matter at your current rank. Tap it for the overview.
  - A calendar panel shows the rank, season and day.
  - The bottom bar has Menu, Speed and Build.
- **Controls:**
  - **The building shelf** (`src/ui/hud.ts`) sits at the bottom of the map: groups as tabs, one small card for each building. One tap picks another building and keeps the place on the map; it slides down for more view. The line above it says what is good about the spot, what is missing, or why something is locked, and opens the page in the Village Book.
  - After placing, the next free spot (beside a road, if it needs one) is ready at once. Tap or drag to move the green or red ghost, ✓ to place, ✗ to stop.
  - **The back arrow goes one step back** (`trail` in `src/ui/screens.ts`), to where you were on that page. Turning from page to page in the book counts as one step. Pages do not jump to the top when something on them is tapped.
  - Tools such as roads paint by dragging. Two fingers pan and pinch to zoom.
  - Zoom levels are whole-number steps so pixels always stay crisp.
- **Version:** the number on the start page and in the Menu comes from `package.json`. At every start and every time the app comes back to the front, `src/update.ts` compares it with `version.json` online. On the start page a newer version loads by itself; while playing, the bell and the Menu offer it.
- **Saving:** five villages, each in its own place (`src/store.ts`), with names, pictures and backup files (share sheet → Save to Files on iPhone). The game autosaves every day and when the app goes to the background, and says so when the phone refuses. The single save from before becomes village 1. Saves from earlier versions are upgraded automatically.

## Roadmap
1. **Playable base** ✅
2. **Production chains** ✅ (wheat, bread, planks, cloth)
3. **Home levels and ranks** ✅
4. **Seasons** ✅ visual and economic, plus **events** ✅ (merchant, wizard, festival, travellers)
5. **City rank buildings** ✅. *Next:* special forest plots (crystal glade, old ruins) with their own resources, and seasonal decorations.
6. **Polish:** sound and music ✅, settings ✅, getting-started goals ✅, offline play after one visit (service worker, file list written by the build) ✅. *Next:* hosting and more music variety.
