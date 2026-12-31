# Hearthwood for desktop
Made with Godot 4.8. Open this folder in Godot (Import, choose `project.godot`) and press F5.

- `scripts/defs.gd`: every number of the game (prices, what things make, halls, laws, neighbours, hints). All amounts are per minute.
- `scripts/village.gd`: the rules, without any drawing. `scripts/land.gd`: a random land from one number.
- `scripts/homes.gd`: the shapes one to four houses can make. `village.gd` has the rules for joining (`mates`, `melted`, `join`), stories and gardens, and for recipes (`pairs`, `ways`, `glow`, `transform`) and wishes (`stage`, `help`, `wants`). What two buildings become, and the wish that comes first, is in `Defs.RECIPES`. The hall (`safe`, `grow_hall`, `set_law`), the boat (`send`, `_come_home`), guests (`_guest`, `loves`) trade (`_trade`), wide roads (`lane`, `square_at`), decorations (`put_deco`), festivals (`_feasts`) and the merchant (`_open_shop`, `buy`) are there too. `Defs.DECO` lists every decoration. The three peoples are in `Defs.FOLKS` and `Village.folk`, their journeys in `send`, `fork` and `answer`, and the wonders in `Defs.WONDERS`, `grow_wonder` and `give`.
- `scripts/view.gd`: draws it all. `scripts/ui.gd`: bar, shelf, side panel and windows; `scripts/enamel.gd`: the painted buttons. `scripts/main.gd`: mouse, keys, joining, saving. `scripts/sound.gd`: what you hear. `scripts/preview.gd`: a building turning on a page.
- `shaders/`: one clay material for everything that stands on the land, the ground with its roads, the water, and the dark glass of the interface.
- `art/`: Blender scripts that make every model and picture (Python 3.13, `pip install bpy==5.3.1`): `python plants.py`, `python buildings.py`, then `python icons.py 0 1` for photos of every building. `python deco.py` makes the decorations, `python friends.py` the forest and mountain people, ten recipes and the wonders, `python river.py` the halls, the port and everything of the river people. `python recipes.py` makes the eight buildings that two others turn into. `python homes.py` makes all homes (11 shapes, 1 to 4 stories, gardens) by rules, plus `models/homes.json`; with `0 3`, `1 3`, `2 3` it runs in three parts and the json files must be put together.
- `icons/` and `ui/`: painted with Magnific after those photos. `python art/cut.py <folder>` cuts the sheets into pieces; running `icons.py` again writes over them.
- `sounds/`: made with ElevenLabs (sound effects and music), then cut and levelled by `art/sounds.py`.
- Saved villages are in `%APPDATA%/Godot/app_userdata/Hearthwood/villages`.

## Tests (run after every change)
- `python3 tests/dangling.py`: an `else` that Godot would give to the wrong `if`.
- `tests/quick.sh <godot> res://tests/rules.gd`: an hour in three villages (`PART=0`, `42`, `7`, `501` runs one part). `play.gd`: every button with a real mouse, and nothing sticks out of its box. `SEED=1 ... monkey.gd`: a random player. `speed.gd`: script speed. `merge.gd`: can players really join each pair, wherever they put them?
- `SHOTS=folder PART=0..13 tests/run.sh <godot> res://tests/look.gd`: pictures. Delete the old ones first.
- Windows: `<godot> --headless --path . --export-release Windows Hearthwood.exe`

## The tavern and the hard economy (0.7)
`scripts/roofs.gd` holds the rules of the dice game Five Roofs, without pictures; `tests/dice.gd` plays it hundreds of times (PART=0..4, one for each opponent) and checks that the dice are honest and nobody always wins. `scripts/tavern.gd` is the room, the people and the buttons; the models come from `art/tavern.py` (`t_*.glb`, people in pieces that can move). Prices rise in `Village.price`, stores fill in `_stores`, and `HOURS=9.5 PART=42` lets a robot play `rules.gd` for a long time and prints when it reached everything.

## Sound (0.7.1)
- `scripts/sound.gd` plays everything. `play` is now, `soon` is in a moment, `rise` builds up first and calls you at the top (the hall grows, a wonder is finished), `voice` is what a new building says.
- Music belongs to the place: start page, village (morning, afternoon, evening, night), festival, tavern. When a big tune plays, the music steps back (`QUIET`).
- New sounds: put the mp3s in a folder, `python3 art/sounds.py <folder>` cuts and levels them. Then `python3 tests/sounds.py` (nothing missing, nothing unused) and `tests/music.gd`.
- **The empire (0.10.1)** has 31 sounds and four songs of its own: `HELLO` (what each new building says), `PUT` (heavy marble, tiles, fire), the loops `city` and `falls` (a canal falling from a floor, near the camera), and `_tune` from phase 9 on.

## Step by step (0.7.3)
- A new village is made with `Village.new(seed)` and then `begin()`: that puts the camp on the land and sets `step`, and one thing opens the next (`Defs.OPENS`, `opened`). Villages from before 0.7.3 have `step` off and know everything.
- `Defs.PHASES` is the way from Camp to City (`phase`, `needs`); the halls are the big steps in between (`rank`). Kingdom and empire are only shown.
- Taxes need work: one worker feeds a family of four (`busy`). Happiness (`mood`) moves slowly towards `joy_parts`; nice places wear out (`care`, `worn`, `look_after`), good news fades (`cheer`). Nobody leaves before five sad minutes or a minute and a half of hunger.
- Decorations stand on a grid of a quarter square (`Defs.STEP`), turn in quarters, get a price that rises, and remember what was paid (`cost`). `shaders/landing.gdshader` shows where they land.
- `tests/steps.gd` plays the first hour with a real mouse.

## Big moments (0.7.4, 0.7.5)
`scripts/reveal.gd` shows titles (`ui.reveal.title(top, big, sub, icon, sound, note)`) and cards that turn around (`ui.reveal.cards([[name, picture, text]], top, note)`). What is asked for in the same frame is shown together. They wait while a page, a talk, the tavern or the camera is open. Then the village stands still, the mouse is caught, and a panel with the note (`[picture, text]`) and Continue comes 0.8 seconds after everything has landed. Tests can set `ui.reveal.quick = true` to skip them all. `shaders/rays.gdshader` is the light behind them, `shaders/dusk.gdshader` the dark cloud that keeps words readable.

## Efforts, steps and bubbles (0.7.5)
- `scripts/efforts.gd` holds every effort (`Efforts.ALL`): `spots` (work at marked places), `seek` (find good places with something in your hand), `give`, `fill`, `goods`, `evening`. `Defs.OPENS` says when somebody comes and asks, `v.tasks` keeps how far it is, `Village._look_around` opens the building when it is done. A new effort is one entry there, a face `w_*` and a tool `e_*` in `icons/`.
- `Village.wind(x, y)` and `Efforts.damp` are fields of the land, worked out once. `Efforts.bonus` is what a good place gives (at most `BONUS`).
- `Defs.PHASES` has the people, the happiness and the cost of every step; halls take their cost from `RANKS[].safe`. `v.unseen` is what the red bubbles count, `ui.bubble()` draws one.
- `art/efforts.py` makes the pinwheel, the flag, the holes, the boat, the posts and the seeds.
- `tests/exp.gd` is a player with a purpose who prints when every step comes: `A=10` seconds for every move, `LAZY=1` never looks after anything, `BLIND=1` ignores good places, `NEGLECT=60` forgets everything for an hour and then recovers, `HOURS`, `SEED`. `tests/rules.gd` proves on seven maps that every effort can be done.

## New land under the clouds (0.8)
- The map is 96 by 96 tiles (`Defs.MAP`, `Defs.MID` is the middle), in 16 pieces of 24. `scripts/land.gd` makes the middle exactly as before 0.8, with the same dice in the same order, and everything around it with dice of its own. `Land.new(seed, old)`: `old` keeps the ring of forest in villages from before 0.8. `Village._bigger` moves such a save over by 24 tiles.
- `v.mine[piece]`: 0 under clouds, 1 seen, 2 helped, 3 yours. `look_at` sends the scout, `uncover` opens the clouds, `move_in` pays. What waits there are twelve `find_*` buildings (`Defs.B`), their wishes are efforts (`Efforts.ALL`), the models come from `art/finds.py` (`_1` before you helped, `_2` after).
- `scripts/clouds.gd` and `shaders/clouds.gdshader`: about 2,000 clay balls, small ones near your land, big ones deep inside. Every ball knows its size before and after, so one number (`k`) rolls them away. Only the outer ones throw shadows. `View._pieces` hides everything that lies deep under the clouds.
- Since 0.8.1 the clouds open one by one, with the number of people (`Defs.LANDS_AT`, `v.reach()`; `dared` when the scout wants to go further). The first piece costs 350 gold, every next one 28% more.
- What a place gives is exactly what its card says: `smile` always, `eve` in the evening, `morn` in the morning, straight to happiness (`v.smiles()`, never shared out over the people), and `makes` grows with the village (`v.more_people()`). `v.gift_of(kind)` puts it into words. `tests/rules.gd` compares the card with the real change.
- Every cloud answers from the first minute: `first` is the early rumour, `rumour` the one when the scout is ready to go.
- **Two kinds of villages:** those from before 0.7.3 have `step` off. Whatever is not about opening buildings has to work there, too: until 0.9.3 the wishes behind the clouds could never end in them (`_look_around` stopped too early). `tests/finds.gd` plays all twelve wishes with what you can see and click, one cloud after the other: `OLD=1` in such an old village, `KING=1` in a kingdom, `SAVE=file` in any saved village.
- `tests/land.gd` plays all of it with a real mouse, `PART=100 tests/rules.gd` wins all twelve pieces on three maps. The bigger land costs about as many triangles and draw calls as 0.7.6 did.

## Living places (0.8.2)
- `scripts/places.gd` (a child of the view): the twelve people (`models/who_*`, made after their portraits), what moves (swing, balloon, ponies, bees, birds, the breath of the giant, coloured sparks), and the visitors. It only works for places you can see.
- `AT`: where somebody stands while they wait for help, and afterwards. `STAYS`: the seats in the theatre and in the warm water. Guests come from the nearest road or meadow (`_way`), go round the place and to their spot (`_along`). Where they are follows from the clock alone, so nothing has to be saved.
- `LAMP`: light on the grass only where a lantern or a window of the model really shines.
- Parts that move are models of their own (`oak_swing`, `balloon_air`, `pony_*`); with `ICON=1` `art/finds.py` puts them back into the picture for the card.
- `tests/places.gd` watches every place for a whole day on three maps: who is there, when, and that nobody walks through a house, over water or under the clouds.

## Drawing roads (0.8.4)
`_tap`, `line_to` and `undo_leg` in `scripts/main.gd`: the first click is the beginning (`_from`), `line_to(mouse)` is the one straight line that follows it and stops in front of whatever stands in the way, every click adds a leg to `_legs`, and only `do_plan` builds. The last tile clicked once more, Esc or a right click ends the line; Undo takes back one click. `tests/roads.gd` plays it with a real mouse, wild movements included.

## The painted map (0.8.5)
`scripts/map.gd` (class LandMap) and `shaders/map.gdshader`: the shader washes paper, water and grass from the same field as the real ground, and the script draws streets, trees, houses with their roof colours and clouds once, with little brushes it paints itself. `spot` and `ground` go from the land to the paper and back, turned like the view. `_marks` are the round pictures, they push each other apart. `ui.land_map()` opens it, `g.fresh_map` is its bubble. `_track` in `scripts/ui.gd` sorts who waits at the side: what you can finish now, the scout, what is new, the rest. `tests/map.gd` plays the map, clearing and the side with a real mouse.

## The kingdom (0.9)
- `Defs.RANKS[4]` and `Defs.PHASES[8]`: 650 people, happiness 72, eight recipes, six pieces of land, and a chest for the Royal Palace (`hall_4`). `Defs.HALL_PHASE` says which step comes with which hall. The City Hall page has two sides: the palace and the wonders.
- **The look:** `art/gothic.py` changes the clay kit before any building is made, so the same shapes come out in grey-blue stone (`models/royal/`). `View.look(k)` picks the stone version, `View.stone(p)` says how far the change has come, `View.crown()` lets it run from the palace through every street. Places behind the clouds, wonders and decorations have no stone version. Small colours of the streets are in `shaders/ground.gdshader` (`fine`).
- **After every change of a model:** `<godot> --headless --path . -s art/bake.gd`. It puts every model together once (`models/baked/`), so villages open quickly and nothing stutters. `CHECK=1` only tells what is old.
- **Canals:** the rules are in `scripts/canals.gd`, the pictures in `scripts/waterways.gd`, the pieces in `art/canals.py`, the water in `shaders/canal.gdshader`. `v.canal` are the tiles, `v.dug` the order they were dug in. `sources`: every canal has a spring at its oldest end, or is a `ring`, or runs into a `river` (`mouth`). `_kind` picks the edge of every side: `low`, `quay`, `rail`, `wall`, `spring`. A tile with a road and a canal is a bridge (`over`: which way the road goes).
- **Icons (0.9.2):** in a kingdom `ui.pic(k)` shows `icons/royal/<k>.png` when there is one; `as_village` keeps the old picture (the way page, the start page, the dice game). `art/royalphotos.gd` takes the photos, `art/cut.py` cuts the sheets `K0` to `K6` and `W1`.
- **The one rule (0.9.1):** a building needs a road or a canal beside it (`Village.connected`), wherever they lead. Without both it stops at once, and starts again at once. There are no quarters, no way to the palace and no countdown: the owner did not want that system from 0.9. The Dock is optional: boats stop there, and people like it.
- `art/royaldeco.py`: eight decorations. `tests/canals.gd` draws canals with a real mouse and then builds and clears 700 times at random, `tests/crown.gd` turns a city of 750 people (`tests/city.json`, built by a robot) into a kingdom.

## The empire (0.10)
- **Rows are levels.** The map is 96 wide and 128 rows a level (`Blocks.PITCH`): `y >> 7` is the band, a band is 0.45 high (`RISE`). A house on band b with n stories carries its floor on band b + n + 1. `Blocks.up/down/band/at/level` go between them, `View.spot/middle` give the place in the picture.
- **Free houses:** `shape == "free"`, `cells`, `arch` (blocks with a way through), `clear` (stories left open), `todo` (what the builders still make), `floor`, `laid`. `Blocks.plan`, `work`, `finish`, `drop`, `take_off`, `open_gate`, `lay`, `lift`, `deck`, `climb`. `scripts/mason.gd` builds the mesh from the parts of `art/blocks.py`, `scripts/loft.gd` the floors, stairs and pillars.
- **Ages:** `View.era` is 0 village, 1 kingdom, 2 empire; `View.DIRS` are the folders of the models. `art/imperial.py` dresses the old kit in marble, `art/marble.py` makes the 26 new models (one full run a minute, `python3.13 art/marble.py name,name`), `art/empiredeco.py` the decorations. Then `art/bake.gd`.
- **Icons:** `art/royalphotos.gd` with `ERA=2 OUT=folder PART=0..3 ONLY=names`. `ui.pic` looks in `icons/empire/`, then `icons/royal/`, then `icons/`. All painted since 0.10.1: sheets `M0` to `M9` (marble) and `F0` to `F2` (faces) in `art/cut.py`.
- `Defs.B[...].phase = 9` means empire only; `Defs.LATE` and `pages_in` cut the recipe book.
- **Tests:** `blocks` (rules), `shapes`, `high` and `marble` (pictures), `build` (the real mouse), `empire` (the change), `late` (all that opens with the empire; `PAGES=1 SHOTS=folder ONLY=p1,p3` for the pages), `builder` (a wild builder, `SEED=1`, `OLD=1`), `exp` with `FROM=res://tests/city.json GOAL=9` (how long from a City to the Empire).
- **Review build:** `exp` with `KEEP=folder` saves the village at every step, `tests/sample.gd` the small city on three levels. Five of them go into `res://review/1..5.json` of a copy whose `config/name` is "Hearthwood Review" (so it has its own save folder), and `main.gd` copies them to `user://villages` on the first start. This never goes into the real game.

## The opening (0.10.2)
- The game starts with `opening.tscn` (`scripts/opening.gd`), not with `main.tscn`. In this order: the studio's animation (`rembe.ogv`), a painting with the loading bar (`loading_1..3.jpg`, the next one at every start, `opt.starts`), the film (`film.ogv`, only while `opt.film` is false), the calm logo with Play, then the start page of `main.tscn`. A key or a click skips the studio and the film.
- **`main.tscn` still works alone**, and all tests start it directly. With an opening in front of it (`door`), `_ready` takes a breath between its bigger pieces (`_breath`), so the bar can move. `made` says it is ready. Behind the film and the logo the 3D picture is switched off (`disable_3d`).
- `g.watch()` plays only the film again (Settings, "The opening film").
- Godot only plays Ogg Theora: `ffmpeg -i in.mp4 -vf "scale=1280:720:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,format=yuv420p" -c:v libtheora -q:v 9 -g 24 -c:a libvorbis -q:a 6 film.ogv`. Without the two colour words the blue of the studio is wrong. A new film only replaces `opening/film.ogv`.
- The calm logo is one picture of the 3D model (`logo.png`) and a second one that says which way the metal looks (`logo_light.png`); `shaders/bronze.gdshader` lets a light walk over it. `city.jpg` is the blurred evening city from the film.
- `config/name` stays "Hearthwood" for now: Godot names the save folder after it, so changing it alone would hide every old village.
- `tests/opening.gd` plays all of it: first start, second start, old settings, skipping, and the film from the settings. `SHOTS=folder` takes pictures.

## Detail and textures (since the branch after 0.10.2)
- **Fine parts:** `art/kit.py` has the small things every village building is made of: `beam` (cut by hand, never quite straight), `stones`, `frame`, `door`, `window`, `leaves`, `clump`, `bloom`, `shingle`, `ridge`, `finial`, `peg`, `lamp`. They use their own dice `F`, so the old dice `R` stay the same. The kingdom (`gothic.py`) and the empire (`marble.py`) replace these functions with their own; their shapes are not refined yet, but they have the textures.
- **Textures:** no picture per model. `scripts/grain.gd` tells every beam, tile and stone which way it lies, how big it is and what it is made of (`STUFF`, by the name of the material); `shaders/clay.gdshader` paints the material from `shaders/noise.res` and `shaders/leaves.res` (made by `art/grain.py` and `art/grain.gd`, the second one needs a window, not `--headless`). `rich` 0 switches it off, as the light graphics do.
- **Oaks:** `node grow.js <folder>` (copy it out of the repo first), then `python trees.py <folder>`.
- After any change: `art/bake.gd`, four at a time with `PARTS=4 PART=0..3`. `K="home_one_1 oak_a" SHOTS=folder` with `tests/stand.gd` photographs models in a row.

## Remodelled like the sample palace (in progress, after 0.10.2)
- The owner wants **every model made again at the level of the sample Royal Palace** (`art/sharp.py`, its picture is on branch `claude/project-thread-div34l` in `desktop/look-test/kingdom-sharp/`), not only finer parts and textures. Pictures of the first set: `desktop/look-test/detail-2/`.
- `art/fine.py` is that kit for the village: slim timber frames with braces, brick and curls between them, leaded windows (`stained`, dark by day, lit at night), porches, bay windows, balconies, dormers, small round tiles, brick chimneys. It replaces `wall`, `Wing.build`, `chimney`, `pyramid`, `tower`, `banner` and `block`, so all homes, halls and joined buildings follow. `join` also bakes soft shadows into the colours of the corners. **The program to run is `art/village.py`**: `python village.py part parts folder [names]`.
- Buildings with a plan of their own are drawn one by one and listed in `FINE`. Done (`art/village.py`, pictures in `desktop/look-test/detail-3/`): all buildings of the village, the joined ones, and those of the river, forest and mountain people. `art/props.py` draws the small things (barrels, fences, stalls, lamps, plants, fish) for all of them. Not done: the three wonders in detail, decorations, kingdom, empire, pine, birch, blossom, places, people, animals. When the bakery's model goes into the game, `SMOKE.bakery` in `scripts/view.gd` becomes about (-.61, 1.55, -.16).
- **The models in `models/` are not replaced yet**: `homes_<part>.json` and `recipes_<part>.json` have to be merged into `homes.json` and `recipes.json` with them. A house has 28,000 to 40,000 triangles, a big home 100,000 to 150,000, and a town view 3.2 million instead of 0.7. Simpler far-away versions have to come before a playable version.
- **Decorations and wonders:** `art/ornament.py` (37 decorations, with `sculpt.py` for living shapes: balls and tubes that melt into one skin) and `art/wonders.py`.
- **The kingdom:** `python royal.py part parts folder names` (names with commas). `royal.py` teaches the fine kit stone, so every building of `village.py` follows; `palace.py` is the sample palace. `art/royalparts.py` makes the parts for `scripts/mason.gd` (houses of any shape) and the canals, `art/royalornament.py` the royal decorations and the street lamp. A material whose name begins with `roof` is painted in the colour of the house; for a roof that keeps its colour use `slate`.
- `mason.gd` bends the tiled parts over the four corners of half a roof tile (`bend`) and hands the texture numbers (CUSTOM0, CUSTOM1) on.
- A whole town of the kingdom for pictures: `desktop/look-test/detail-4/scene/town.gd` with `PH=8 AT="x,z,size,yaw,tilt" CLOCK=.3 SHOTS=folder`.

