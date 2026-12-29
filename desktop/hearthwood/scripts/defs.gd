class_name Defs
# Every number of the game in one place. All makes, uses, taxes and costs to run are per minute at normal speed.
const MAP := 96 # tiles on each side since 0.8; the middle 48 are where every village begins
const MID := 48 # from tiles to the world: the middle of the map lies at 0
const RES := ["gold", "food", "wood", "stone", "planks", "wheat", "flour", "bread"]
const RES_NAMES := {"gold": "Gold", "food": "Food", "wood": "Wood", "stone": "Stone", "planks": "Planks", "wheat": "Wheat", "flour": "Flour", "bread": "Bread"}
const BAR := ["gold", "food", "wood", "stone", "planks", "bread"] # wheat and flour are on the village page
const RES_RANK := {"gold": 0, "food": 0, "wood": 0, "stone": 0, "planks": 1, "wheat": 1, "flour": 1, "bread": 1}
const START := {"gold": 220.0, "food": 80.0, "wood": 120.0, "stone": 40.0, "planks": 0.0, "wheat": 0.0, "flour": 0.0, "bread": 0.0}
const DAY_SECONDS := 600.0   # one round of day and night: 7 minutes of light, 3 of evening and night
const EAT := 1.0             # food for each villager
const BREAD_EACH := 0.24     # bread for everyone in homes with 2 stories or more
# the hall gives the village its rank. safe: what must lie in the chest or the safe; recipes: how many pages must be filled
const RANKS := [
	{"name": "Hamlet", "hall": "", "safe": {}, "recipes": 0, "text": "A handful of cottages in a clearing."},
	{"name": "Village", "hall": "Village Hall", "safe": {"gold": 450, "wood": 180, "stone": 99}, "recipes": 0, "text": "Millers, bakers and sawyers are moving in.", "gives": ["Homes with 2 stories", "Bread, planks and a market", "A Tavern with a table for dice", "A port for your first boat"]},
	{"name": "Town", "hall": "Town Hall", "safe": {"gold": 3000, "wood": 1200, "stone": 660, "planks": 360}, "recipes": 2, "text": "People come from all around to sit in your tavern.", "gives": ["Homes with 3 stories", "Two laws at the same time", "Much more room in your stores"]},
	{"name": "City", "hall": "City Hall", "safe": {"gold": 18000, "wood": 7200, "stone": 3960, "planks": 2160}, "recipes": 5, "text": "Hearthwood is known far beyond the forest.", "gives": ["Homes with 4 stories", "Three laws at the same time", "The plans for the wonders"]},
	{"name": "Kingdom", "hall": "Royal Palace", "safe": {"gold": 40000, "wood": 16000, "stone": 10000, "planks": 5000}, "recipes": 8, "text": "From the highest spire you can see all your land at once.", "gives": ["All your homes, workshops and roads in grey-blue stone", "Canals", "Royal decorations", "Four laws at the same time"]}]
const HALL_PHASE := [0, 3, 5, 7, 8] # which step comes with which hall
# ---- what makes things worth something: prices rise with every building of the same kind, and there is only so much room for goods
const RISE := {"house": .02, "garden": .06, "bench": .06, "well": .10} # so much more for each one that stands already
const RISES := .2 # and for every other building
const KNEE := {"house": 100, "garden": 30, "bench": 30, "well": 18}; const KNEES := 8 # from the kingdom on the price only climbs like this up to so many of a kind
const SLOW := {"house": .004, "garden": .02, "bench": .02, "well": .03}; const SLOWS := .10 # and after that so much for each one more
const STORE := [160, 320, 560, 900, 1600] # room for each kind of goods, by the rank of the village; gold always finds a pocket
const BARN := 260 # and so much more with every barn
const TENTH := 0.1 # the part of the taxes, and of the wood, stone and planks you make, that goes into the safe by itself
const TITHE := ["wood", "stone", "planks"]
# every law gives something and asks for something
const LAWS := {
	"hearths": {"name": "Warm hearths", "good": "Everybody is happier (+8)", "bad": "Every villager burns a little wood", "icon": "wood"},
	"fair": {"name": "Gentle taxes", "good": "Everybody is happier (+10)", "bad": "Taxes are 15% lower", "icon": "joy"},
	"crafts": {"name": "Long workshop days", "good": "Workshops make 20% more", "bad": "People are less happy (-6)", "icon": "c_crafts"},
	"fields": {"name": "Fields for everyone", "good": "Farms and fishers make 20% more", "bad": "Taxes are 10% lower", "icon": "food"},
	"care": {"name": "Caretakers", "good": "Nice places always stay fresh", "bad": "Costs a little gold every minute", "icon": "broom"},
	"saving": {"name": "Saving together", "good": "Twice as much goes into the safe", "bad": "So you keep a little less", "icon": "safe"}}
const CATS := [["homes", "Homes"], ["food", "Food"], ["crafts", "Crafts"], ["village", "Village"], ["deco", "Decorate"], ["tools", "Roads & Tools"]]
# also: what else it counts as; people: who lives there; quiet things like joy and reach work for every kind
const B := {
	"house": {"name": "House", "cat": "homes", "w": 1, "d": 1, "rank": 0, "cost": {"wood": 10, "gold": 5}, "road": true, "gives": "A home for 2", "variants": 5,
		"text": "Hold one beside another house and they grow into one home, up to four together. Later you can add stories."},
	"veg": {"name": "Vegetable Farm", "cat": "food", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 15, "gold": 15}, "road": true, "workers": 2, "makes": {"food": 24}, "keep": 3, "job": 0, "gives": "Makes food for 24",
		"text": "Rows of cabbages, pumpkins and carrots. The main food of the village."},
	"fishing": {"name": "Fishing Hut", "cat": "food", "w": 2, "d": 1, "rank": 0, "cost": {"wood": 25, "gold": 15}, "road": true, "water": true, "workers": 1, "makes": {"food": 16}, "keep": 3, "job": 0, "gives": "Makes food for 16",
		"text": "It must stand next to water. The more water around it, the more fish."},
	"farm": {"name": "Wheat Farm", "cat": "food", "w": 2, "d": 2, "rank": 1, "cost": {"wood": 15, "gold": 20}, "road": true, "workers": 2, "makes": {"wheat": 32}, "keep": 3, "job": 1, "gives": "Makes wheat for the Windmill",
		"text": "Golden fields. Wheat becomes flour, and flour becomes bread."},
	"windmill": {"name": "Windmill", "cat": "food", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 40, "stone": 10, "gold": 30}, "road": true, "workers": 1, "uses": {"wheat": 24}, "makes": {"flour": 24}, "keep": 4, "job": 1, "gives": "Turns wheat into flour",
		"text": "It works anywhere. In a windy place it makes a little more."},
	"bakery": {"name": "Bakery", "cat": "food", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 20, "stone": 15, "gold": 40}, "road": true, "workers": 2, "uses": {"flour": 16}, "makes": {"bread": 24}, "keep": 6, "job": 1, "gives": "Turns flour into bread",
		"text": "Homes need bread for their third story. When food runs out, people eat spare bread."},
	"barn": {"name": "Barn", "cat": "crafts", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 60, "stone": 30, "gold": 45}, "road": true, "keep": 1.0, "gives": "Room for 260 more wood, food, stone and everything else",
		"text": "Dry, tidy, and guarded by two cats. When your stores are full, nobody makes more."},
	"lumber": {"name": "Lumber Camp", "cat": "crafts", "w": 2, "d": 1, "rank": 0, "cost": {"gold": 25}, "road": true, "workers": 2, "makes": {"wood": 28}, "keep": 4, "job": 2, "gives": "Makes wood",
		"text": "It works anywhere. Close to many trees it makes a little more."},
	"quarry": {"name": "Stone Quarry", "cat": "crafts", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 20, "gold": 30}, "road": true, "workers": 3, "makes": {"stone": 20}, "keep": 6, "job": 2, "gives": "Makes stone",
		"text": "It works anywhere. Where many rocks lie it makes a little more."},
	"sawmill": {"name": "Sawmill", "cat": "crafts", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 30, "stone": 10, "gold": 40}, "road": true, "workers": 2, "uses": {"wood": 16}, "makes": {"planks": 12}, "keep": 6, "job": 3, "gives": "Turns wood into planks",
		"text": "Planks are for finer buildings and for the third story of homes. It always leaves you 40 wood."},
	"well": {"name": "Village Well", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"stone": 15, "gold": 5}, "road": false, "joy": 4, "reach": 5, "keep": 1, "gives": "Lets homes grow to 2 stories",
		"text": "Fresh water and a place to share gossip. Homes need a well nearby for their second story."},
	"market": {"name": "Market", "cat": "village", "w": 2, "d": 2, "rank": 1, "cost": {"planks": 15, "wood": 20, "gold": 50}, "road": true, "workers": 2, "joy": 3, "reach": 7, "tax": 0.15, "keep": 10, "job": 4, "gives": "Taxes +15%, homes grow to 3 stories",
		"text": "Colourful stalls. Homes need a market nearby for their third story. The best three count for taxes."},
	"tavern": {"name": "Tavern", "cat": "village", "w": 2, "d": 2, "rank": 1, "cost": {"planks": 30, "stone": 20, "gold": 80}, "road": true, "workers": 2, "joy": 8, "reach": 7, "keep": 12, "job": 4, "gives": "A table for dice, and homes grow to 4 stories",
		"text": "Warm hearth, cheerful songs and honey mead. Click it, sit down and play Five Roofs."},
	"garden": {"name": "Flower Garden", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"gold": 10}, "road": false, "joy": 2, "keep": 0.4, "gives": "Makes people happy", "text": "A riot of colour. Bees approve."},
	"bench": {"name": "Bench & Lantern", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"wood": 5, "gold": 5}, "road": false, "joy": 1, "keep": 0.2, "gives": "Light in the evening", "text": "A cosy spot to sit and watch the village go by."},
	"find_oak": {"name": "The Old Oak", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "smile": 6, "gives": "Everybody loves to sit under it: happiness +6", "text": "It is older than the river, people say."},
	"find_stones": {"name": "The Singing Stones", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "eve": 4, "gives": "Every evening the stones sing: happiness +4", "text": "Nobody knows who put them here. They know, but they only sing it."},
	"find_spring": {"name": "The Hot Spring", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "morn": 4, "gives": "Every morning starts with a warm bath: happiness +4", "text": "It smells a little of eggs. You get used to it."},
	"find_glow": {"name": "The Glowing Ring", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "eve": 4, "gives": "Every evening its light warms every heart: happiness +4", "text": "Do not eat them. You would only talk about colours all day."},
	"find_bees": {"name": "The Bee Meadow", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "makes": {"food": 20}, "gives": "Honey, without any workers. The bigger your village, the more it is", "text": "Forty thousand helpers, and all they want is flowers."},
	"find_tower": {"name": "The Watchtower", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "gives": "Boats come home a quarter sooner, and scouts in half the time", "text": "From the top you see tomorrow's weather."},
	"find_stage": {"name": "The Travelling Stage", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "eve": 4, "gives": "Every evening there is a show: happiness +4", "text": "Tonight: The Prince and the Turnip. Again."},
	"find_ponies": {"name": "The Pony Meadow", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "gives": "Ponies pull your carts: everything you run costs 15% less", "text": "The small one bites. But only on Mondays."},
	"find_orchard": {"name": "The Old Orchard", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "makes": {"food": 26}, "gives": "Apples, without any workers. The bigger your village, the more there are", "text": "Apple pie, apple juice, apple soup. The children ask for bread."},
	"find_crystals": {"name": "The Crystal Rocks", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "makes": {"stone": 10}, "gives": "Stone, without any workers. The bigger your village, the more you find", "text": "They hum when it rains."},
	"find_giant": {"name": "The Stone Giant", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "smile": 6, "gives": "He makes everybody smile: happiness +6", "text": "He turns over once in a hundred years. Better not build on his left side."},
	"find_balloon": {"name": "The Balloon Meadow", "cat": "land", "w": 3, "d": 3, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "job": 0, "makes": {"gold": 16}, "gives": "Guests bring gold from far away. The bigger your village, the more of them come", "text": "The pilot says that from above your village looks like a cake."},
	"camp": {"name": "Your Camp", "cat": "start", "w": 2, "d": 2, "rank": 0, "cost": {}, "one": true, "road": false, "keep": 0, "gives": "The chest for your next big step", "text": "Everything begins here. A tenth of all you earn goes into the chest, and it pays for every step on your way."},
	"hall": {"name": "Village Hall", "cat": "village", "w": 3, "d": 2, "rank": 0, "cost": {}, "one": true, "road": true, "joy": 5, "keep": 2, "job": 4, "gives": "The heart of the village, and the only building that grows",
		"text": "Its bell calls everyone together. It is paid from the savings of the village, not from your own gold."},
	"dock": {"name": "Dock", "cat": "village", "w": 1, "d": 1, "rank": 4, "cost": {"stone": 90, "planks": 80, "gold": 900}, "road": true, "quay": true, "joy": 2, "keep": 4, "job": 4, "gives": "The boats on your canals stop here",
		"text": "A small roof, a crane and a lantern at the water. Nobody needs it, but everybody likes to watch the boats come in. Put its crane at a canal."},
	"port": {"name": "Port", "cat": "village", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 40, "stone": 10, "gold": 60}, "one": true, "road": true, "dock": true, "joy": 2, "keep": 2, "job": 4, "gives": "Send a boat on a journey",
		"text": "Its jetty reaches over the river. Who knows who lives up there?"},
	# ---- what the river people bring
	"embassy": {"name": "River Embassy", "cat": "village", "w": 3, "d": 2, "rank": 1, "friend": 1, "folk": "river", "cost": {}, "one": true, "road": true, "water": true, "people": 4, "joy": 6, "keep": 0, "job": 4, "gives": "The river people live here, and buy what you have too much of",
		"text": "A home by the water for your friends. They build it themselves, and bring their lanterns."},
	"teahouse": {"name": "Tea House", "cat": "village", "w": 2, "d": 2, "rank": 1, "friend": 2, "folk": "river", "cost": {"planks": 20, "stone": 15, "gold": 60}, "road": true, "workers": 1, "joy": 9, "keep": 5, "job": 4, "gives": "Tea under a round roof makes people happy",
		"text": "The river people say: whoever hurries has not tasted the tea."},
	"boatbuilder": {"name": "Boat Builder", "cat": "crafts", "w": 2, "d": 2, "rank": 1, "friend": 2, "folk": "river", "cost": {"wood": 40, "planks": 20, "gold": 50}, "road": true, "water": true, "workers": 2, "uses": {"planks": 8}, "makes": {"gold": 20}, "keep": 6, "job": 3, "gives": "Turns planks into boats, and boats into gold",
		"text": "Every hull gets a name before it touches the water."},
	# ---- what the forest people bring
	"embassy_forest": {"name": "Forest Embassy", "cat": "village", "w": 3, "d": 2, "rank": 1, "friend": 1, "folk": "forest", "cost": {}, "one": true, "road": true, "people": 4, "joy": 6, "keep": 0, "job": 4, "gives": "The forest people live here, and teach every garden to grow food",
		"text": "They did not build around the tree. They asked it first."},
	"greenhouse": {"name": "Greenhouse", "cat": "food", "w": 2, "d": 2, "rank": 1, "friend": 2, "folk": "forest", "cost": {"planks": 20, "stone": 20, "gold": 60}, "road": true, "workers": 1, "makes": {"food": 34}, "joy": 2, "keep": 4, "job": 0, "gives": "Makes food for 34 with one worker",
		"text": "At night it glows like a lantern full of cabbages."},
	"beekeeper": {"name": "Beekeeper", "cat": "food", "w": 2, "d": 2, "rank": 1, "friend": 2, "folk": "forest", "cost": {"wood": 25, "planks": 10, "gold": 40}, "road": true, "workers": 1, "makes": {"gold": 13}, "joy": 4, "keep": 2.5, "job": 0, "gives": "Sells honey, and people love it",
		"text": "Four hives, and about forty thousand villagers who never complain."},
	# ---- what the mountain people bring
	"embassy_mountain": {"name": "Mountain Embassy", "cat": "village", "w": 3, "d": 2, "rank": 1, "friend": 1, "folk": "mountain", "cost": {}, "one": true, "road": true, "people": 4, "joy": 6, "keep": 0, "job": 4, "gives": "The mountain people live here, and all your buildings cost less gold to run",
		"text": "When the horn sounds, it is time for soup."},
	"smithy": {"name": "Smithy", "cat": "crafts", "w": 2, "d": 2, "rank": 1, "friend": 2, "folk": "mountain", "cost": {"stone": 40, "planks": 20, "gold": 70}, "road": true, "workers": 2, "uses": {"stone": 10}, "makes": {"gold": 29}, "keep": 7, "job": 3, "gives": "Turns stone into tools, and tools into gold",
		"text": "You hear it before you see it."},
	"bathhouse": {"name": "Bath House", "cat": "village", "w": 2, "d": 2, "rank": 1, "friend": 2, "folk": "mountain", "cost": {"stone": 35, "planks": 15, "gold": 70}, "road": true, "workers": 1, "joy": 11, "keep": 6, "job": 4, "gives": "A warm pool makes people happy",
		"text": "The water comes hot out of the ground. Nobody knows why, and nobody asks."},
	# ---- what the empire brings
	"floor": {"name": "Stone Floor", "cat": "roof", "w": 1, "d": 1, "rank": 4, "phase": 9, "cost": {}, "road": false, "gives": "Build on your flat roofs, just like on the grass", "text": "Click a big house with a flat roof, and lay a floor on it."},
	"vineyard": {"name": "Vineyard", "cat": "food", "w": 2, "d": 2, "rank": 4, "phase": 9, "cost": {"wood": 900, "stone": 500, "gold": 2600}, "road": true, "workers": 2, "makes": {"food": 60, "gold": 34}, "joy": 6, "keep": 9, "job": 0, "gives": "Food, and wine for the whole land",
		"text": "Three rows of vines and an old press. Everybody helps in autumn, and nobody walks straight home."},
	"orchard": {"name": "Orange Grove", "cat": "food", "w": 2, "d": 2, "rank": 4, "phase": 9, "cost": {"wood": 700, "stone": 600, "gold": 2400}, "road": true, "workers": 1, "makes": {"food": 70}, "joy": 10, "keep": 7, "job": 0, "gives": "Makes food, and people love to walk there",
		"text": "On warm evenings you can smell it three streets away."},
	"glass": {"name": "Glassblower", "cat": "crafts", "w": 2, "d": 1, "rank": 4, "phase": 9, "cost": {"stone": 900, "planks": 400, "gold": 3200}, "road": true, "workers": 2, "uses": {"wood": 26}, "makes": {"gold": 74}, "joy": 3, "keep": 12, "job": 3, "gives": "Turns wood into glass, and glass into gold",
		"text": "One breath too many, and it is a very large bottle."},
	"aqueduct": {"name": "Aqueduct", "cat": "village", "w": 3, "d": 1, "rank": 4, "phase": 9, "cost": {"stone": 2200, "gold": 3000}, "road": false, "also": ["well"], "joy": 8, "reach": 24, "keep": 5, "gives": "A well for every home far around",
		"text": "The water walks over it all day, and never looks down."},
	"library": {"name": "Library", "cat": "village", "w": 2, "d": 2, "rank": 4, "phase": 9, "cost": {"stone": 1800, "planks": 900, "gold": 4500}, "road": true, "workers": 2, "joy": 18, "reach": 14, "dawn": 8, "keep": 14, "job": 4, "gives": "Quiet, books, and very happy people",
		"text": "The owls on the roof have read everything. Twice."},
	"theatre": {"name": "Theatre", "cat": "village", "w": 3, "d": 2, "rank": 4, "phase": 9, "cost": {"stone": 2600, "planks": 1200, "gold": 6000}, "road": true, "workers": 3, "joy": 16, "reach": 14, "party": 16, "makes": {"gold": 40}, "keep": 20, "job": 4, "gives": "Every evening makes your whole city happier",
		"text": "On the highest step you see the least and laugh the most."},
	# ---- wonders: one of each, in three steps, paid from the safe of the City Hall (see WONDERS)
	"moonfountain": {"name": "Moon Fountain", "cat": "wonder", "w": 3, "d": 3, "rank": 3, "folk": "river", "cost": {}, "one": true, "road": false, "also": ["well"], "joy": 10, "reach": 99, "keep": 0, "gives": "A well for every home, and festivals bring twice as much gold", "text": "The river people say the moon comes here to drink."},
	"elder": {"name": "Elder Tree", "cat": "wonder", "w": 3, "d": 3, "rank": 3, "folk": "forest", "cost": {}, "one": true, "road": false, "joy": 10, "keep": 0, "gives": "It blooms day and night, and everybody is happier", "text": "It remembers every village that ever stood here."},
	"startower": {"name": "Star Tower", "cat": "wonder", "w": 3, "d": 3, "rank": 3, "folk": "mountain", "cost": {}, "one": true, "road": false, "joy": 10, "keep": 0, "gives": "Journeys take half the time, and every morning you find a fallen star", "text": "Up there the stars are close enough to count. Somebody is at four thousand and twelve."},
	# ---- what two buildings can become (see RECIPES)
	"millbakery": {"name": "Mill Bakery", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "uses": {"wheat": 32}, "makes": {"bread": 60}, "keep": 8, "job": 1, "gives": "Turns wheat straight into bread",
		"text": "The mill grinds and the oven bakes under one roof. It needs no flour from anyone."},
	"inn": {"name": "Inn", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "makes": {"gold": 28}, "joy": 12, "reach": 10, "also": ["tavern"], "keep": 12, "job": 4, "gives": "Travellers stay the night and pay",
		"text": "A warm bed, a full plate, and stories from far away. It is still a tavern for everyone nearby."},
	"farmstead": {"name": "Farmstead", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "people": 4, "makes": {"food": 44}, "keep": 3, "job": 0, "gives": "Makes food, and needs no workers",
		"text": "Grandmother's fields. The family lives here, works here, and always has something left for the neighbours."},
	"beergarden": {"name": "Beer Garden", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "joy": 14, "reach": 10, "party": 12, "also": ["tavern", "garden"], "keep": 12, "job": 4, "gives": "Every evening makes the whole village happier",
		"text": "When it gets dark, the lanterns light up under the old tree and everybody comes. It is still a tavern too."},
	"townsquare": {"name": "Town Square", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "joy": 14, "reach": 14, "tax": 0.25, "party": 6, "also": ["market", "well"], "keep": 10, "job": 4, "gives": "A market and a well for the whole village",
		"text": "The heart of the village. All homes within 14 tiles have their well and their market here, and people meet at the fountain in the evening."},
	"bakershouse": {"name": "Baker's House", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "people": 4, "uses": {"flour": 20}, "makes": {"bread": 36}, "keep": 6, "job": 1, "gives": "Bakes bread, and needs no workers",
		"text": "The shop is downstairs and the family lives above, so the bread is always on time."},
	"piekitchen": {"name": "Pie Kitchen", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "water": true, "workers": 2, "uses": {"flour": 8}, "makes": {"food": 64}, "keep": 6, "job": 0, "gives": "Fish pies feed many more people",
		"text": "One fish and a handful of flour make a pie for a whole family. The smell crosses the river."},
	"timberyard": {"name": "Timber Yard", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "makes": {"planks": 26, "wood": 18}, "keep": 9, "job": 2, "gives": "From tree to plank in one place",
		"text": "Logs go in at one side and planks come out at the other. It uses none of your wood."},
	"teagarden": {"name": "Tea Garden", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 1, "joy": 16, "dawn": 10, "also": ["garden"], "keep": 6, "job": 4, "gives": "Every morning makes the whole village happier",
		"text": "The day starts here, with a cup of tea beside the lilies and nobody in a hurry."},
	"harbour": {"name": "Harbour", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "dock": true, "workers": 3, "makes": {"food": 40, "gold": 22}, "trade": 2.0, "keep": 9, "job": 0, "gives": "Fish, boats, and twice as much trade with the river people",
		"text": "The light on the tower brings every boat home, and brings new ones too."},
	"goldenmill": {"name": "Golden Mill", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "makes": {"flour": 40}, "keep": 6, "job": 1, "gives": "Grows its own wheat and makes flour",
		"text": "The wind goes through the field first, and then it does the work."},
	"farmersmarket": {"name": "Farmers' Market", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "makes": {"food": 40}, "joy": 6, "reach": 9, "tax": 0.2, "also": ["market"], "keep": 9, "job": 0, "gives": "Food and a market in one place, taxes +20%",
		"text": "Nothing on the tables was in the ground longer ago than breakfast."},
	"stonecutter": {"name": "Stonecutter", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "people": 4, "makes": {"stone": 26}, "keep": 4.5, "job": 2, "gives": "Makes stone, and needs no workers",
		"text": "The whole family has strong arms and very clean windows."},
	"forester": {"name": "Forester's Lodge", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "people": 4, "makes": {"wood": 38}, "joy": 3, "keep": 3, "job": 2, "gives": "Makes wood, and needs no workers",
		"text": "For every tree that falls, two small ones move in."},
	"rosefountain": {"name": "Rose Fountain", "cat": "recipe", "w": 2, "d": 1, "rank": 0, "cost": {}, "road": false, "joy": 10, "reach": 9, "also": ["well", "garden"], "keep": 1, "gives": "A well with a bigger reach, and everybody loves it",
		"text": "More people have fallen in love here than anybody wants to admit."},
	"nightmarket": {"name": "Night Market", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "makes": {"gold": 24}, "joy": 9, "reach": 10, "tax": 0.15, "party": 8, "also": ["market", "tavern"], "keep": 13, "job": 4, "gives": "A market and a tavern that wake up in the evening",
		"text": "It opens when the first star is out, and sells things nobody needs and everybody wants."},
	"orchidhouse": {"name": "Orchid House", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 1, "makes": {"food": 30, "gold": 15}, "joy": 13, "also": ["garden"], "keep": 5, "job": 4, "gives": "Food, gold from visitors, and joy",
		"text": "Some of these flowers bloom for one night only. People queue with blankets."},
	"gingerbread": {"name": "Gingerbread House", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "uses": {"flour": 16}, "makes": {"bread": 34, "gold": 12}, "joy": 9, "keep": 6, "job": 1, "gives": "Bread, honey cakes, and very happy children",
		"text": "Please do not eat the windows."},
	"sculptor": {"name": "Sculptor's Yard", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "makes": {"stone": 24, "gold": 26}, "joy": 7, "keep": 8, "job": 3, "gives": "Stone for you, and statues for the whole world",
		"text": "She says the fox was always in there. She only let it out."},
	"hotspringinn": {"name": "Hot Spring Inn", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "makes": {"gold": 22}, "joy": 16, "reach": 10, "party": 8, "also": ["tavern"], "keep": 12, "job": 4, "gives": "A tavern with a warm pool, guests come from far away",
		"text": "You arrive with cold feet and leave with new friends."},
	# ---- twenty more, from the empire on
	"millhouse": {"name": "Mill House", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "people": 6, "uses": {"wheat": 44}, "makes": {"flour": 52}, "keep": 7, "job": 1, "gives": "Grinds flour, and needs no workers",
		"text": "The family sleeps where the wind works. On quiet days everybody talks louder."},
	"lanternhouse": {"name": "Lantern House", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "people": 8, "joy": 16, "reach": 9, "party": 6, "keep": 4, "job": 3, "gives": "A home that lights up the whole street",
		"text": "They have never bought a candle. Nobody around them has, either."},
	"wineestate": {"name": "Wine Estate", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "people": 8, "makes": {"food": 80, "gold": 52}, "joy": 8, "keep": 9, "job": 0, "gives": "Food and wine, and needs no workers",
		"text": "Four generations, one recipe, and nobody agrees on it."},
	"scholar": {"name": "Scholar's House", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "people": 6, "joy": 20, "reach": 12, "dawn": 6, "keep": 6, "job": 4, "gives": "A quiet home that makes everybody around it happier",
		"text": "Please knock. Then knock again. She is reading."},
	"orangecourt": {"name": "Orange Court", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "people": 10, "makes": {"food": 64}, "joy": 14, "reach": 8, "keep": 5, "job": 0, "gives": "A home around a court full of oranges",
		"text": "You wake up, you reach out of the window, and breakfast is ready."},
	"granary": {"name": "Granary", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 3, "makes": {"wheat": 110}, "also": ["barn"], "keep": 10, "job": 1, "gives": "A lot of wheat, and room for it",
		"text": "Two towers of wheat, and one cat who thinks that they are hers."},
	"brewery": {"name": "Brewery", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 3, "uses": {"wheat": 36}, "makes": {"gold": 88}, "joy": 10, "reach": 10, "party": 10, "also": ["tavern"], "keep": 16, "job": 4, "gives": "Turns wheat into beer, and evenings into festivals",
		"text": "The copper kettles are polished every day. The benches are polished by the guests."},
	"breadhall": {"name": "Bread Hall", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 4, "uses": {"flour": 60}, "makes": {"bread": 110, "gold": 30}, "tax": 0.2, "reach": 10, "joy": 6, "also": ["market"], "keep": 15, "job": 1, "gives": "Turns flour into bread for the whole city",
		"text": "A table so long that the bread gets cold on the way."},
	"cakehouse": {"name": "Cake House", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 2, "uses": {"flour": 26}, "makes": {"gold": 66, "food": 30}, "joy": 22, "reach": 12, "dawn": 8, "keep": 11, "job": 1, "gives": "Cakes, and very happy people",
		"text": "No, you still may not eat the walls."},
	"marmalade": {"name": "Marmalade Kitchen", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 2, "makes": {"food": 84, "gold": 44}, "joy": 8, "keep": 9, "job": 0, "gives": "Turns oranges into food and gold",
		"text": "The spoon is as tall as the cook."},
	"windpump": {"name": "Wind Pump", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": false, "also": ["well"], "joy": 12, "reach": 18, "makes": {"food": 20}, "keep": 3, "gives": "A well with a big reach that everybody loves",
		"text": "It drinks from deep below and shares it with the ducks."},
	"butterflies": {"name": "Butterfly Garden", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": false, "also": ["garden"], "joy": 26, "reach": 12, "dawn": 10, "keep": 4, "gives": "Everybody comes out smiling",
		"text": "If you stand still for long enough, you are a flower."},
	"rockbaths": {"name": "Rock Baths", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 2, "makes": {"stone": 30, "gold": 44}, "joy": 22, "reach": 12, "party": 6, "keep": 13, "job": 4, "gives": "Warm pools in the rock, and guests who pay",
		"text": "The stone is warm, the water is warmer, and nobody remembers what day it is."},
	"clockmaker": {"name": "Clockmaker", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 3, "uses": {"stone": 20, "planks": 8}, "makes": {"gold": 118}, "joy": 9, "reach": 12, "keep": 16, "job": 3, "gives": "Clocks for the whole world",
		"text": "At noon three little figures come out. The third one is always late."},
	"lampbazaar": {"name": "Lamp Bazaar", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 3, "makes": {"gold": 92}, "tax": 0.25, "joy": 14, "reach": 12, "party": 8, "also": ["market"], "keep": 17, "job": 4, "gives": "A market in every colour of light",
		"text": "You come for one lamp. You leave with four, and a carpet."},
	"winecellar": {"name": "Wine Cellar", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 2, "makes": {"gold": 84, "food": 40}, "joy": 16, "reach": 12, "party": 12, "also": ["tavern"], "keep": 15, "job": 4, "gives": "Wine from below, songs from above",
		"text": "Eleven steps down, and quite a few more on the way up."},
	"greatbaths": {"name": "Great Baths", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 3, "makes": {"gold": 60}, "joy": 28, "reach": 18, "party": 10, "also": ["well"], "keep": 18, "job": 4, "gives": "The whole city meets in warm water",
		"text": "Everything important in the empire is decided here, up to the neck in water."},
	"musichall": {"name": "Music Hall", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 3, "makes": {"gold": 76}, "joy": 20, "reach": 16, "party": 20, "also": ["tavern"], "keep": 20, "job": 4, "gives": "Music that everybody in the city can hear",
		"text": "The first violin and the second violin are married. You can hear it."},
	"fairground": {"name": "Fairground", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": true, "workers": 4, "makes": {"gold": 104}, "joy": 24, "reach": 16, "party": 14, "tax": 0.15, "also": ["market"], "keep": 21, "job": 4, "gives": "Every day is a festival",
		"text": "The ponies go round, the wheel goes up, and the grandmothers go first."},
	"healing": {"name": "Healing Garden", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "phase": 9, "cost": {}, "road": false, "also": ["garden"], "joy": 30, "reach": 16, "dawn": 12, "keep": 6, "gives": "A garden that makes the whole city feel better",
		"text": "For every pain there is a leaf, and for every leaf there is a book."},
}
# ---- step by step (since 0.7.3): a village begins as a camp, and one thing opens the next. [what, how many], and what to tell the player
const OPENS := {
	"veg": ["house", 1, "First build a House"], "lumber": ["veg", 1, "First build a Vegetable Farm"], "well": ["phase", 1, "Opens with your Settlement"], "fishing": ["pop", 26, "Opens with 26 people"],
	"quarry": ["well", 1, "First build a Village Well"], "bench": ["pop", 36, "Opens with 36 people"], "garden": ["phase", 2, "Opens with your Hamlet"], "barn": ["pop", 30, "Opens with 30 people"], "hall": ["phase", 2, "First become a Hamlet"],
	"sawmill": ["phase", 3, "Opens with your Village"], "farm": ["phase", 3, "Opens with your Village"], "windmill": ["farm", 1, "First build a Wheat Farm"], "bakery": ["windmill", 1, "First build a Windmill"],
	"market": ["sawmill", 1, "First build a Sawmill"], "tavern": ["market", 1, "First build a Market"], "port": ["phase", 4, "Opens with your Market Village"], "dock": ["canals", 10, "First build a canal of 10 tiles"],
	"floor": ["great", 1, "First build a house of 4 by 4 blocks"], "vineyard": ["phase", 9, "Opens with your Empire"], "orchard": ["phase", 9, "Opens with your Empire"], "aqueduct": ["canals", 20, "First build a canal of 20 tiles"], "glass": ["vineyard", 1, "First build a Vineyard"], "library": ["glass", 1, "First build a Glassblower"], "theatre": ["library", 1, "First build a Library"]}
# the way of a settlement. need: [what, how many]; a hall is the big step in between.
const PHASES := [
	{"name": "Camp", "icon": "camp_1", "rank": 0, "need": [], "text": "A tent, a fire, and a chest that is nearly empty.", "gives": ["Houses and roads", "Your first farm", "A Lumber Camp"]},
	{"name": "Settlement", "icon": "p_settlement", "rank": 0, "cost": {"gold": 60, "wood": 24}, "need": [["pop", 8], ["veg", 1], ["lumber", 1]], "text": "A few roofs, and everybody knows everybody.", "gives": ["A Village Well", "A Stone Quarry"]},
	{"name": "Hamlet", "icon": "p_hamlet", "rank": 0, "cost": {"gold": 160, "wood": 64, "stone": 35}, "happy": 50, "need": [["pop", 20], ["well", 1], ["quarry", 1]], "text": "Smoke from many chimneys, and children in the street.", "gives": ["Flower gardens", "A Fishing Hut", "A Barn", "The plan for a Village Hall"]},
	{"name": "Village", "icon": "hall_1", "rank": 1, "happy": 55, "need": [["hall", 1], ["pop", 45]], "text": "Millers, bakers and sawyers are moving in.", "gives": ["Houses can join", "Wheat, bread and planks", "The first decorations", "Laws"]},
	{"name": "Market Village", "icon": "market_1", "rank": 1, "cost": {"gold": 1100, "wood": 440, "stone": 242}, "happy": 60, "need": [["pop", 90], ["market", 1], ["bread", 1]], "text": "On market days you can hear it from far away.", "gives": ["A Port and your first boat", "A scout for the land under the clouds", "More decorations", "The old recipe book"]},
	{"name": "Town", "icon": "hall_2", "rank": 2, "happy": 65, "need": [["hall", 2], ["pop", 170]], "text": "People come from all around to sit in your tavern.", "gives": ["Homes with 3 stories", "All decorations", "Much more room in your stores"]},
	{"name": "Great Town", "icon": "p_greattown", "rank": 2, "cost": {"gold": 7500, "wood": 3000, "stone": 1650, "planks": 900}, "happy": 68, "need": [["pop", 290], ["pages", 4], ["trips", 2]], "text": "Nobody knows everybody any more, but everybody says hello.", "gives": ["The plan for a City Hall"]},
	{"name": "City", "icon": "hall_3", "rank": 3, "happy": 70, "need": [["hall", 3], ["pop", 450]], "text": "Hearthwood is known far beyond the forest.", "gives": ["Homes with 4 stories", "The plans for the wonders"]},
	{"name": "Kingdom", "icon": "hall_4", "rank": 4, "happy": 72, "need": [["hall", 4], ["pop", 650], ["pieces", 6]], "text": "Spires, banners and coloured glass. And everybody still says hello.", "gives": ["Your whole town in grey-blue stone", "Houses of any shape", "Canals", "Royal decorations"]},
	{"name": "Empire", "icon": "p_empire", "rank": 4, "cost": {"gold": 120000, "wood": 48000, "stone": 30000, "planks": 15000}, "happy": 75, "need": [["pop", 1200], ["pieces", 12], ["pages", 14], ["wonder", 1], ["great", 1]], "text": "White marble, golden roofs, and streets above the streets.", "gives": ["Your whole land in white marble", "Stone floors: build on your roofs", "Stairs, bridges and floors in the air", "New buildings and recipes"]}]
const LIVING := [46, 43, 38, 34, 32, 30, 30, 30, 30, 30] # a tent is an adventure, but the bigger the place, the more people expect
const LOOK := {"food": 40} # what a scout takes along
const LANDS_AT := [0, 150, 200, 250, 300, 350, 400, 450, 490, 530, 570, 610] # with so many people they dare to look behind the next cloud (the first one: as a Market Village)
const LAND_GROWS := 250.0 # with so many people a place behind the clouds makes twice as much as in the beginning
const LOOK_TIME := 75.0 # so many seconds until the scout is back
const LATER := [] # what is still behind the clouds
const NEEDS := {"pop": ["people", "People"], "bread": ["bread", "Bread in the store"], "pages": ["book", "Recipes in your book"], "trips": ["boat", "Journeys"], "pieces": ["newland", "New pieces of land"], "hall": ["hall_1", ""], "wonder": ["startower_3", "A finished wonder"], "great": ["bighouse_1", "A house of 4 by 4 blocks"]}
const FAMILY := 4.0 # one worker brings home enough for so many people
const USED_TO := [600.0, 2400.0, .6] # after a day people begin to get used to nice places, and after four days this much of the joy is gone
const PER := {"garden": 3.0, "home": 2.0} # food that a flower garden, and each square of a garden at a home, grows for the forest people
const CHEAPER := 0.75 # what running everything costs with the mountain people
# two different buildings and what they become. First they are found, then somebody comes with a wish, and when it is fulfilled the player can make them.
# when: "morning", "evening" or any time. wants: [what, how many more], counted from the moment you say yes, so a wish always asks for something new
const RECIPES := {
	"millbakery": {"of": ["windmill", "bakery"], "when": "morning", "who": "The old baker", "wants": [["bread", 0]], "riddle": "One grinds, one bakes.",
		"wish": "I dream of one morning when the whole village has fresh bread. Will you have a loaf for everybody when the sun comes up?", "thanks": "Just smell that! Now I know how the mill and the bakery belong together."},
	"inn": {"of": ["house", "tavern"], "when": "evening", "who": "A tired traveller", "wants": [["stories", 2]], "riddle": "A full mug needs a soft pillow.",
		"wish": "I have walked all day, and every bed is taken. If two of your homes were one story higher, there would be room for me this evening.", "thanks": "I slept like a stone! A tavern with beds, that is what every traveller needs."},
	"farmstead": {"of": ["house", "veg"], "when": "", "who": "Grandmother Ilse", "wants": [["green", 2]], "riddle": "Home is where the cabbages are.",
		"wish": "I miss my garden so much. Would you plant a garden at two more homes? It would do all of us good.", "thanks": "Look at them bloom! Now I know where I want to live: right beside my fields."},
	"beergarden": {"of": ["tavern", "garden"], "when": "evening", "who": "The fiddler", "wants": [["lantern_tavern", 1], ["garden_tavern", 2]], "riddle": "Songs sound best between flowers.",
		"wish": "I only play where it is pretty. Put a lantern and two more flower gardens around a tavern, and I play for you this evening.", "thanks": "What an evening! From now on, taverns and flowers belong together."},
	"townsquare": {"of": ["market", "well"], "when": "evening", "who": "The children", "wants": [["garden_square", 2], ["happy", 0]], "riddle": "Where people buy, and where they drink.",
		"wish": "We want to dance around the well! But it needs two more flower gardens near a well or a market, and everybody has to be in a good mood.", "thanks": "Again, again! We want to dance in the middle of the village every evening!"},
	"bakershouse": {"of": ["house", "bakery"], "when": "morning", "who": "The sleepy baker", "wants": [["home_bakery", 2]], "riddle": "Who sleeps above the oven is never late.",
		"wish": "I am always late, because everyone lives so far away. Could two more houses stand close to a bakery by tomorrow morning?", "thanks": "I was on time! But you know what would be even better? Living right above the oven."},
	"piekitchen": {"of": ["fishing", "bakery"], "when": "evening", "who": "The fisherman's wife", "wants": [["bench_water", 2]], "riddle": "What swims meets what rises.",
		"wish": "I know the best pie on the river. I tell you the recipe at sunset, if there are two more benches by the water to sit on.", "thanks": "So, listen: a little flour, a fresh fish, and a very hot oven. That is the whole secret."},
	"timberyard": {"of": ["lumber", "sawmill"], "when": "", "who": "The old carpenter", "wants": [["tall", 1]], "riddle": "The axe would like to meet the saw.",
		"wish": "Before I share my secret, I want to see that you can build. Show me one more tall home!", "thanks": "Not bad at all. Logs in on one side, planks out on the other: that is how it is done."},
	"goldenmill": {"of": ["windmill", "farm"], "when": "", "who": "The miller", "wants": [["scarecrow", 2]], "riddle": "The wind plays in the gold before it works.",
		"wish": "The ravens eat half of my wheat, and the other half laughs at me. Two more scarecrows would help. Handsome ones, please.", "thanks": "Not one raven! And I noticed something: why carry the wheat to the mill, when the mill could stand in the field?"},
	"farmersmarket": {"of": ["market", "veg"], "when": "morning", "who": "The market woman", "wants": [["veg_market", 1]], "riddle": "Out of the bed, onto the table.",
		"wish": "My salad is tired when it gets here, and so am I. Could one more Vegetable Farm stand close to a market by tomorrow morning?", "thanks": "It still has dew on it! Closer. We have to go even closer."},
	"stonecutter": {"of": ["house", "quarry"], "when": "evening", "who": "The stonecutter's girl", "wants": [["lamp", 3]], "riddle": "Dust on the doorstep, and proud of it.",
		"wish": "Father always comes home in the dark, and he can't find the door. With three more street lamps I could see him from far away.", "thanks": "I saw him! He walked into a lamp, but he was laughing. We should just live at the quarry."},
	"forester": {"of": ["house", "lumber"], "when": "", "who": "The forester", "wants": [["birdbath", 2]], "riddle": "Who fells trees should live beneath them.",
		"wish": "For every tree I take, I want to give something back. Two more bird baths, and the finches and I are friends again.", "thanks": "They are singing! You know, I would hear them better if I lived where I work."},
	"rosefountain": {"of": ["well", "garden"], "when": "", "who": "The rose gardener", "wants": [["hedge", 6]], "riddle": "Roses are always thirsty.",
		"wish": "I am eighty-one, and I have only one wish: roses, wherever I look. Six more pieces of rose hedge would be a start.", "thanks": "Oh, how they smell! And do you see it? They all lean towards the well."},
	"nightmarket": {"of": ["market", "tavern"], "when": "", "who": "The lamplighter", "wants": [["feasts", 1]], "riddle": "Some shops only open when the stars do.",
		"wish": "I light every lamp in this village, and then everybody goes to bed. What a waste! Celebrate one more festival on a square, and I show you something.", "thanks": "Did you see them? Nobody wanted to go home. So let us give them a reason to stay up."},
	"teagarden": {"of": ["teahouse", "garden"], "when": "morning", "who": "The tea master", "wants": [["garden_tea", 2]], "riddle": "Every cup wants something in bloom.",
		"wish": "I want to drink my first cup where I see only flowers. Two more flower gardens around the Tea House, and I wait for the morning.", "thanks": "Do you hear it? Nothing. Only water and bees. This is how tea should taste."},
	"harbour": {"of": ["boatbuilder", "fishing"], "when": "", "who": "The old captain", "wants": [["trips", 1]], "riddle": "One makes the boats, one knows the fish.",
		"wish": "I want to see the river once more before I settle down. Send your boat on one more journey, and take my old map along.", "thanks": "They saw the lighthouse of my youth! Let us build one here."},
	"orchidhouse": {"of": ["greenhouse", "garden"], "when": "", "who": "The plant collector", "wants": [["trips", 1]], "riddle": "Flowers that have never felt the wind.",
		"wish": "Somewhere out there grows a flower that opens only at night. Send your boat on one more journey, and tell them to look everywhere!", "thanks": "They found it! It was behind a waterfall, of course. Now it needs a house of glass."},
	"gingerbread": {"of": ["beekeeper", "bakery"], "when": "morning", "who": "The honey girl", "wants": [["garden_bees", 3]], "riddle": "What hums meets what smells so good.",
		"wish": "My bees fly so far that they come home asleep. Three more flower gardens close to the hives, and tomorrow morning you taste the difference!", "thanks": "Try it! Honey, flour, and a secret. The secret is more honey."},
	"sculptor": {"of": ["smithy", "quarry"], "when": "", "who": "The sculptor", "wants": [["paved", 9]], "riddle": "The hammer looks for a rock with a face.",
		"wish": "I have a queen here, and she refuses to stand in the mud. Pave nine more tiles of a square, and she will smile. Maybe.", "thanks": "Look, she is smiling! Now give me a hammer and a good quarry, and I will never stop."},
	"hotspringinn": {"of": ["bathhouse", "tavern"], "when": "evening", "who": "A tired mountaineer", "wants": [["picnic", 2]], "riddle": "Warm outside, warm inside.",
		"wish": "First a bath, then something to eat, that is all I need. Two more picnic tables, and I tell you this evening how we do it at home.", "thanks": "At home nobody walks from the bath to the tavern. Why should they? It is the same house."},
	"millhouse": {"of": ["house", "windmill"], "when": "", "who": "The miller's daughter", "wants": [["s_flour", 300]], "riddle": "Somebody lives inside the wind.",
		"wish": "My father says that nobody here needs so much flour. Prove him wrong! Show me 300 flour, all at once.", "thanks": "Ha! He has not said a word since. And you know what? We could just live in the mill."},
	"lanternhouse": {"of": ["house", "glass"], "when": "evening", "who": "The lamp girl", "wants": [["firebowl", 3]], "riddle": "A home that glows from the inside.",
		"wish": "I am a little afraid of the dark, but don't tell anybody. Three more fire bowls, and I come out in the evening and show you something.", "thanks": "Look how it dances on the walls! With coloured glass it would be even better."},
	"wineestate": {"of": ["house", "vineyard"], "when": "", "who": "The old vintner", "wants": [["floor", 16]], "riddle": "The grapes grow up to the bedroom window.",
		"wish": "I like a view with my wine. Lay 16 more tiles of stone floor on your roofs, so there is a place to sit up there.", "thanks": "From up here I can see my grapes! I should live beside them."},
	"scholar": {"of": ["house", "library"], "when": "", "who": "The scholar", "wants": [["great", 1]], "riddle": "Who reads until morning needs no way home.",
		"wish": "I count the stars, but your chimneys are in the way. One more house with a flat roof, 4 by 4 blocks, and I can start.", "thanks": "Four thousand and thirteen! There was one more. I need a room beside my books, quickly!"},
	"orangecourt": {"of": ["house", "orchard"], "when": "morning", "who": "The orange seller", "wants": [["orangetree", 4]], "riddle": "Breakfast grows in front of the door.",
		"wish": "I sell oranges, but I would rather give everybody a tree. Four more orange trees in pots, and tomorrow morning we eat together!", "thanks": "Sweet, aren't they? One day I want a house with the trees in the middle."},
	"granary": {"of": ["farm", "barn"], "when": "", "who": "The grain keeper", "wants": [["s_wheat", 500]], "riddle": "Where the gold of the fields sleeps.",
		"wish": "My grandmother always said: whoever has 500 wheat sleeps well. I have never slept well. Can you help?", "thanks": "I slept until noon! Let us build a house for all that wheat, and nobody has to worry again."},
	"brewery": {"of": ["farm", "tavern"], "when": "evening", "who": "The brewer", "wants": [["marblebench", 4]], "riddle": "The field wants to be drunk.",
		"wish": "My beer has to rest for a while, and so do the people who drink it. Four more marble benches, and this evening the first round is on me.", "thanks": "To the benches! And now a bigger kettle, right beside the field."},
	"breadhall": {"of": ["bakery", "market"], "when": "morning", "who": "The baker's twins", "wants": [["s_bread", 400]], "riddle": "The longest table smells the best.",
		"wish": "We bet that you can't have 400 bread in your store in the morning. If you win, we tell you a secret. If you lose, we get the bread.", "thanks": "We lost, and we are still hungry! All right, the secret: put the oven in the market hall."},
	"cakehouse": {"of": ["bakery", "teahouse"], "when": "", "who": "The cake baker", "wants": [["s_happy", 85]], "riddle": "Tea alone is only wet.",
		"wish": "Cake for sad people is a waste. Bring your city to a happiness of 85, and I unpack my grandmother's recipe.", "thanks": "Now that is a city that deserves cake! With three floors. And a cherry."},
	"marmalade": {"of": ["orchard", "bakery"], "when": "", "who": "The marmalade cook", "wants": [["orchard", 1]], "riddle": "The sun in a jar.",
		"wish": "One tree is a snack, two trees are a jam, and a whole grove more is a beginning. Would you plant one more Orange Grove?", "thanks": "Do you smell that? Now I need an oven, a pot, and a very long spoon."},
	"windpump": {"of": ["windmill", "well"], "when": "", "who": "The canal keeper", "wants": [["canal", 12]], "riddle": "The wind is thirsty.",
		"wish": "I have looked after water all my life, and there is never enough of it. Dig 12 more tiles of canal for me, wherever you like.", "thanks": "How nicely it runs! And if the wind helped, it would even run uphill."},
	"butterflies": {"of": ["beekeeper", "garden"], "when": "morning", "who": "The butterfly catcher", "wants": [["garden_high", 3]], "riddle": "The bees invite their prettier cousins.",
		"wish": "I have never caught one. They always fly up! Plant three flower gardens on a stone floor, high up, and tomorrow I wait for them there.", "thanks": "They came down to look at me! I don't want to catch them any more. I want to build them a house."},
	"rockbaths": {"of": ["quarry", "bathhouse"], "when": "", "who": "The mountain guide", "wants": [["stairs", 2]], "riddle": "The rock has a warm heart.",
		"wish": "At home we climb before we bathe, and here everything is so flat! Two more stairs up to a floor, and my legs feel at home.", "thanks": "Ahh, my knees! Now a bath. Best of all right inside the rock."},
	"clockmaker": {"of": ["smithy", "glass"], "when": "", "who": "The clockmaker", "wants": [["high", 2]], "riddle": "The hammer learns to whisper.",
		"wish": "Up there the hours are longer, I am sure of it. Build two more houses on a stone floor, and I will measure it.", "thanks": "Exactly the same! What a disappointment. But what a place for a clock tower."},
	"lampbazaar": {"of": ["glass", "market"], "when": "evening", "who": "The lamp seller", "wants": [["glass", 1]], "riddle": "Shopping between a thousand little suns.",
		"wish": "I have sold every lamp I own, and people are still queueing! One more Glassblower in your city, and I open again this evening.", "thanks": "Red, blue, green, all of them! We need a roof over this, a very long one."},
	"winecellar": {"of": ["vineyard", "tavern"], "when": "", "who": "The cellar master", "wants": [["gate", 1]], "riddle": "The best songs come from below.",
		"wish": "Good wine likes it dark and cool, like under a house. Make one more passage through a big house for me. Draw a road through it, that is all.", "thanks": "Cool, dark, and it echoes when you sing. Exactly what a cellar needs!"},
	"greatbaths": {"of": ["aqueduct", "bathhouse"], "when": "", "who": "The bath master", "wants": [["mosaic", 4]], "riddle": "A river comes to take a bath.",
		"wish": "Cold feet on a plain floor, that is no way to live. Lay four more mosaics in your city, and I believe that you have taste.", "thanks": "I walked over every single one, without shoes. Now the big plan: a river, into the bath!"},
	"musichall": {"of": ["theatre", "tavern"], "when": "", "who": "The singer", "wants": [["grand", 1]], "riddle": "The songs from the table get a stage.",
		"wish": "I only sing where people know how to celebrate. Show me a festival with three stars! For that you need eight different decorations around the square.", "thanks": "Three stars, and my shoes are ruined! This city needs a hall just for music."},
	"fairground": {"of": ["theatre", "market"], "when": "", "who": "The ringmaster", "wants": [["feasts", 2]], "riddle": "Buy an apple, ride a horse.",
		"wish": "My wheel only turns for people who can't get enough. Celebrate two more festivals, and I park my wagons right here.", "thanks": "Again! That is what I wanted to hear. Bring out the ponies!"},
	"healing": {"of": ["library", "garden"], "when": "morning", "who": "The herb woman", "wants": [["marblecolumn", 4]], "riddle": "For everything there is a leaf, and a page about it.",
		"wish": "My ivy heals coughs, but it needs something to climb. Four more marble columns, please, and tomorrow I brew you a tea.", "thanks": "Bitter? Then it works! Every herb should stand beside its book, don't you think?"},
}
# each thing somebody can wish for: its picture and its name
const WANTS := {"bread": ["bread", "Bread for everybody"], "stories": ["home_ell_3", "New stories on your homes"], "green": ["p_flowers", "New gardens at your homes"], "lantern_tavern": ["bench_1", "New lanterns near a tavern"], "garden_tavern": ["garden_1", "New flower gardens near a tavern"], "garden_square": ["garden_1", "New flower gardens near a well or market"], "happy": ["joy", "Happiness of the village"], "home_bakery": ["house_1", "New houses near a bakery"], "bench_water": ["bench_1", "New benches by the water"], "tall": ["home_manor_4", "Home with %d stories"], "garden_tea": ["garden_1", "New flower gardens near the Tea House"], "trips": ["boat", "Journey of your boat"],
	"scarecrow": ["d_scarecrow", "New scarecrows"], "lamp": ["d_lamp", "New street lamps"], "birdbath": ["d_birdbath", "New bird baths"], "hedge": ["d_hedge", "New pieces of rose hedge"], "picnic": ["d_picnic", "New picnic tables"], "veg_market": ["veg_1", "New Vegetable Farm near a market"], "feasts": ["skylight", "A festival on a square"], "garden_bees": ["garden_1", "New flower gardens near a Beekeeper"], "paved": ["road", "New tiles of a paved square"],
	"s_flour": ["flour", "Flour in your store"], "s_wheat": ["wheat", "Wheat in your store"], "s_bread": ["bread", "Bread in your store"], "s_happy": ["joy", "Happiness of your city"], "firebowl": ["d_firebowl", "New fire bowls"], "orangetree": ["d_orangetree", "New orange trees in pots"], "marblebench": ["d_marblebench", "New marble benches"], "mosaic": ["d_mosaic", "New mosaics"], "marblecolumn": ["d_marblecolumn", "New marble columns"],
	"floor": ["floor_1", "New tiles of stone floor"], "great": ["bighouse_1", "New house of 4 by 4 blocks"], "orchard": ["orchard_1", "New Orange Grove"], "glass": ["glass_1", "New Glassblower"], "canal": ["canal", "New tiles of canal"], "garden_high": ["garden_1", "New flower gardens on a stone floor"], "stairs": ["d_balustrade", "New stairs"], "high": ["floor_1", "New houses on a stone floor"], "gate": ["bighouse_1", "New passage through a big house"], "grand": ["star", "A festival with three stars"]} # s_: what you have right now, not what is new
# until their own portraits are painted, somebody else stands in for them
const STAND_IN := {"w_millhouse": "w_child", "w_lanternhouse": "w_nightmarket", "w_wineestate": "w_orchard", "w_scholar": "w_stargazer", "w_orangecourt": "w_farmersmarket", "w_granary": "w_barnkeeper", "w_brewery": "w_innkeeper", "w_breadhall": "w_bakershouse", "w_cakehouse": "w_gingerbread", "w_marmalade": "w_piekitchen", "w_windpump": "w_ferry", "w_butterflies": "w_bees", "w_rockbaths": "w_hotspringinn", "w_clockmaker": "w_sculptor", "w_lampbazaar": "w_trader", "w_winecellar": "w_beergarden", "w_greatbaths": "w_bather", "w_musichall": "w_beergarden", "w_fairground": "w_actor", "w_healing": "w_rosefountain", "w_floor": "w_mason", "w_vineyard": "w_gardener", "w_orangegrove": "w_orchard", "w_glass": "w_nightmarket", "w_aqueduct": "w_mason", "w_library": "w_stargazer", "w_theatre": "w_actor"}
const COMES := 25.0 # so many seconds after you find a recipe, somebody comes with a wish
# ---- the three peoples. Each shows you the way to the next, and becomes a friend because of what your village is like
const FOLKS := {
	"river": {"name": "The river people", "from": "from the river", "icon": "w_guest", "map": "map_river", "place": "Up the river", "far": "", "time": 540.0, "embassy": "embassy", "kinds": [8, 9, 10],
		"meet": "Behind the third bend there were lanterns on the water. People with hats of lily leaves waved at us. They live on the river, and they want to see where we come from. One of them visits us soon, in the evening!",
		"ask": "We are friends now, and we would love to live here with you! May we have a place by the water? We build the house ourselves.", "good": "They buy what you have too much of, all by themselves.", "good_icon": "gold",
		"hope": "Fill the four hearts, and they move in and buy your extras. Each hint shows you how.", "brings": "a Tea House and a Boat Builder", "next": "They also know the way into the great forest. Ask at your port!",
		"gifts": [["with", "lantern", "gift_lantern", "They loved our lantern."], ["who", "fiddler", "gift_song", "The fiddler played until midnight, and nobody wanted us to leave."]]},
	"forest": {"name": "The forest people", "from": "from the forest", "icon": "w_forest", "map": "map_forest", "place": "Into the great forest", "far": "The river people know the way, once you are friends.", "time": 720.0, "embassy": "embassy_forest", "kinds": [11, 12],
		"meet": "The trees were as wide as houses, and then we saw that they were houses! Somebody in a red mushroom hat asked why we walk so loudly. They want to hear how quiet it is at our place. One of them visits us soon, in the evening!",
		"ask": "Your village is a good place. The birds told us. May we plant our house here? It needs a road, and a little patience.", "good": "They teach your gardens to grow food, at homes and everywhere else.", "good_icon": "food",
		"hope": "Fill the four hearts, and they move in and teach your gardens to grow food. Each hint shows you how.", "brings": "a Greenhouse and a Beekeeper", "next": "They also know a path up to the blue mountains. Ask at your port!",
		"gifts": [["with", "flowers", "gift_flowers", "They put our flowers into the ground at once, and said thank you to them."], ["who", "children", "gift_children", "The children taught them hide-and-seek. We found the last one after two hours."]]},
	"mountain": {"name": "The mountain people", "from": "from the mountains", "icon": "w_mountain", "map": "map_mountain", "place": "Up to the blue mountains", "far": "The forest people know the path, once you are friends.", "time": 900.0, "embassy": "embassy_mountain", "kinds": [13, 14],
		"meet": "First we heard a horn, and then we smelled soup. The mountain people live where the clouds sleep, and they laugh so loudly that stones roll down. They want to know if anybody down here can build. One of them visits us soon, in the evening!",
		"ask": "Good walls, warm ovens, loud laughter. We like it here! Give us a place beside a road, and we carry our house down the mountain.", "good": "They mend everything, so all your buildings cost less gold to run.", "good_icon": "clear",
		"hope": "Fill the four hearts, and they move in. Then everything costs less gold to run. Each hint shows you how.", "brings": "a Smithy and a Bath House", "next": "",
		"gifts": [["with", "bread", "gift_bread", "Our bread was gone before we had put it on the table."], ["who", "fisher", "gift_fisher", "The old fisherman and their chief sat by the fire all night and said nothing. They are best friends now."]]}}
# likes: what a guest can fall in love with, and the hint they give while it is missing
const LIKES := {
	"river": {
	"bridge": ["What a fine bridge! At home we build them just as carefully.", "How do you visit your friends on the other side? I saw no real bridge."],
	"bench": ["Two seats by the water, and nobody in a hurry. I could stay here.", "Such a lovely river, and nowhere to sit and watch it."],
	"lights": ["So many little lanterns. From the boat it looked like stars.", "It gets dark so early here. We hang a light at every corner."],
	"fish": ["It smells of fresh fish. That smells like home!", "Does nobody here go fishing? The river is full."],
	"music": ["There was singing and laughing. I even danced a little.", "It is so quiet in the evening. Does nobody play music here?"],
	"flowers": ["Flowers right at the shore. The ducks must love you.", "Your shore is a little bare. We always plant something by the water."],
	"happy": ["Everyone said good evening to me. What kind people!", "Some people looked tired. I hope they are all right."]},
	"forest": {
	"trees": ["You left the trees between the houses. That was kind.", "Where do your birds sleep? I saw hardly any trees near the homes."],
	"greens": ["Every home with its own little garden! I counted them twice.", "So many homes, and so few gardens beside them."],
	"beds": ["Flowers, and flowers behind them. I nearly missed my boat.", "A village can't have too many flower gardens. Yours has too few."],
	"soft": ["Such soft light at night. The moths and I are very pleased.", "Your streets are dark. A few lamps, not too bright, would be nice."],
	"hedges": ["You make walls out of roses! We must tell everybody at home.", "Why build a wall, when a hedge does it too, and smells better?"],
	"birds": ["A bath, only for birds! Now I know that you are good people.", "I met a finch who had nowhere to wash."],
	"calm": ["Everybody here is in a good mood. Even the cats.", "Some people looked worried. A forest can't grow on worries."]},
	"mountain": {
	"square": ["You could dance on these stones for a hundred years!", "No paved square? Where do you put your feet when there is music?"],
	"tall": ["Tall homes! You can almost see our mountain from up there.", "The homes are so low. Did you run out of ladders?"],
	"ovens": ["Two warm ovens! One for bread, and one for more bread.", "Only one oven, or none? How do you warm your hands?"],
	"stone": ["I heard hammers on stone, and I got a little homesick.", "No quarry at work? A village needs a good echo."],
	"feast": ["They told me about your festival. Next time, invite us earlier!", "When was your last festival? We celebrate even when the soup is good."],
	"statue": ["Something made of stone, only because it is beautiful. We understand that.", "All your stones do useful things. Do you have none that is just pretty?"],
	"proud": ["That hall! We heard its bell from the second bend.", "Your hall is still small. We like to look up at things."]}}
const HEARTS := 4 # so many things they love, and they are friends
const CREW := {
	"fisher": {"name": "The old fisherman", "icon": "w_fisher", "text": "Knows the river, so he is back sooner."},
	"fiddler": {"name": "The fiddler", "icon": "w_beergarden", "text": "Makes friends wherever he plays."},
	"children": {"name": "The children", "icon": "w_townsquare", "text": "Bring home two treasures, not one."}}
const PACK := {
	"bread": {"name": "Fresh bread", "icon": "p_bread", "cost": {"bread": 10}}, "lantern": {"name": "A lantern", "icon": "p_lantern", "cost": {"gold": 15}},
	"flowers": {"name": "Flowers", "icon": "p_flowers", "cost": {"gold": 10}}, "basket": {"name": "A full basket", "icon": "food", "cost": {"food": 30}}}
# after the first journey: a small story and what came home with it
const TALES := [
	["The river makes a wide bend there, and in the bend stood an old quarry. Nobody wanted the stones.", {"stone": 60}],
	["A trader's cart had lost a wheel at the ford. We helped, and he would not let us go without a gift.", {"gold": 70}],
	["Beavers had built a dam. They kept the lake, and we got the logs that were in the way.", {"wood": 80}],
	["We slept under a mill that has no miller any more. The planks were still dry.", {"planks": 30}],
	["Somebody left apples on every doorstep of an empty village. We never found out who.", {"food": 90}],
	["We raced a swan. The swan won. An old lady laughed so hard that she bought our whole basket.", {"gold": 85}]]
# on a far journey a letter comes from the way: two choices, and what each of them brings. deco: a souvenir you can put anywhere
const FORKS := {
	"forest": [
		{"text": "The path splits. On the left it smells of honey, and on the right something glows between the trees. Where should we go?", "ways": [["Follow the honey", "A bear was faster than we were. But what he left was still a lot.", {"food": 170}, ""], ["Follow the light", "Mushrooms as big as umbrellas, and all of them glowing! One of them wanted to come along.", {}, "mushroomlamp"]]},
		{"text": "An old tree lies across the stream. Do we saw it up, or do we climb over it?", "ways": [["Saw it up", "It took all day, and it was worth it. The boat is so low in the water that we can touch the fish.", {"planks": 75}, ""], ["Climb over it", "Behind it sat a man who carves owls, and only owls. He gave us his favourite.", {}, "owl"]]},
		{"text": "Somebody is singing, but nobody is there. Should we sing along, or be quiet and listen?", "ways": [["Sing along", "Soon half the forest was singing. In the end they paid us, for more songs or for silence. We are not sure.", {"gold": 190}, ""], ["Be quiet and listen", "It was the wind in hollow trunks. The woodcutter who lives there is glad when somebody listens, and he gave us a whole pile.", {"wood": 210}, ""]]},
		{"text": "An old woman asks for our basket. She doesn't say why. Do we give it to her, or carry it for her?", "ways": [["Give her the basket", "In the morning it stood beside our tent again, full to the top.", {"food": 110, "gold": 70}, ""], ["Carry it for her", "She lives very, very far away. But you should see her bread oven!", {"bread": 130}, ""]]}],
	"mountain": [
		{"text": "There are two ways up. The bridge swings, and the tunnel hums. Which one do we take?", "ways": [["Over the bridge", "From the middle we could see our own chimneys! On the other side a trader was waiting for somebody brave. He bought everything.", {"gold": 260}, ""], ["Through the tunnel", "It hums because of the crystals. We sang with them, and one came home with us.", {}, "crystals"]]},
		{"text": "A goat has eaten our map. Should we follow the goat, or ask the echo?", "ways": [["Follow the goat", "She knew exactly where she was going: to a quarry where nobody works any more. We have never carried so much.", {"stone": 240}, ""], ["Ask the echo", "The echo was wrong every time. But it came from a very fine bell, and nobody was using it.", {}, "bigbell"]]},
		{"text": "It gets cold up here at night! Do we make a big fire, or knock at the little hut?", "ways": [["Make a big fire", "Five hungry climbers saw our smoke. They paid well for the soup, and even better for the second plate.", {"gold": 210}, ""], ["Knock at the hut", "Grandfather Urs was just baking. He says he always bakes for forty, just in case.", {"bread": 150}, ""]]},
		{"text": "The smith has dropped his hammer into the lake. Do we dive for it, or try with a fishing line?", "ways": [["Dive for it", "Brrr! But he was so happy that he emptied his whole workshop into our boat.", {"planks": 60, "stone": 110}, ""], ["Try with a line", "We caught the hammer, an anchor, and eleven very surprised trout.", {"food": 200}, ""]]}]}
# ---- wonders: every step is paid from the safe, and between two steps the builders sleep one night
const WONDERS := {
	"moonfountain": {"steps": [{"gold": 10000, "stone": 1500, "wood": 800}, {"gold": 25000, "stone": 2500, "planks": 900}, {"gold": 50000, "stone": 4000, "planks": 1800}], "names": ["a ring of moonstone", "the first water", "the moon"], "done": "The moon was here tonight! She drank a little, and she says thank you. Now every home has water, and our festivals shine twice as bright."},
	"elder": {"steps": [{"gold": 10000, "wood": 1800, "stone": 600}, {"gold": 25000, "wood": 3000, "planks": 900}, {"gold": 50000, "wood": 4500, "planks": 1800}], "names": ["a seed from the oldest tree", "a young tree", "the Elder Tree"], "done": "It is awake. It asked for your name, and I told it. From now on it blooms day and night, and nobody here will ever be sad for long."},
	"startower": {"steps": [{"gold": 12000, "stone": 2000, "wood": 1000}, {"gold": 30000, "stone": 3000, "planks": 1100}, {"gold": 55000, "stone": 4500, "planks": 2200}], "names": ["walls that can carry the sky", "more walls, and a view", "the dome and the telescope"], "done": "Come up, come up! You can see every river and every road. Your boats will never lose their way again. And watch the grass in the morning: stars fall more often than you think."}}
const TREASURE := [2, 4, 7] # and so many things that only come home from journeys
const TREASURES := {"river": ["pearl", "River pearls", "They come home from journeys up the river."], "forest": ["amber", "Forest amber", "It comes home from journeys into the great forest."], "mountain": ["crystal", "Mountain crystals", "They come home from journeys up to the blue mountains."]}
const STARS := [["gold", 60], ["planks", 25], ["stone", 45], ["wood", 60], ["bread", 40]] # what a fallen star turns into
# what the river people pay for each thing they buy, and the choices for how much you keep
const PRICES := {"food": .22, "wood": .25, "stone": .35, "planks": .8, "wheat": .12, "flour": .25, "bread": .4}
const KEEP := [100, 200, 400, 800, -1]
const TRADE := 12.0 # of each kind, every minute at most
const TOOLS := {
	"road": {"name": "Road", "gives": "2 gold each, bridges 10 gold and 4 wood", "text": "Click where it begins, at every corner and at the end, then press Build. Over water it becomes a bridge."},
	"canal": {"name": "Canal", "gives": "40 gold and 6 stone each", "text": "Click where it begins, at every corner and at the end, then press Build. It needs no river. It goes straight under a road, and a bridge comes by itself."},
	"clear": {"name": "Clear", "gives": "Takes away roads, canals, trees and rocks", "text": "Click where to begin, at every corner and at the end, then press Clear. Trees give 2 wood, rocks give 2 stone, canals give their stone back."},
	"move": {"name": "Move", "gives": "Free, as often as you like", "text": "Click a building to pick it up, then click where it should stand."},
	"big": {"name": "Big House", "icon": "bighouse_1", "gives": "A house of any shape", "text": "Click a corner, move the mouse, and click the opposite corner."},
	"deck": {"name": "Floor in the Air", "icon": "deck_1", "gives": "60 gold and 15 stone each", "text": "From one stone floor to the other. Then build on it."},
}
# homes: what the next story costs for each square that rises, and what must be nearby
const STORY := {2: {"cost": {"wood": 10, "gold": 10}, "near": "well"}, 3: {"cost": {"planks": 10, "gold": 20}, "near": "market"}, 4: {"cost": {"planks": 10, "stone": 10, "gold": 40}, "near": "tavern"}}
const GARDEN := {"wood": 5, "gold": 10} # for each square
const HOME_TAX := [0.0, 1.1, 1.4, 1.75, 2.15]  # what one villager pays, by the number of stories
const GARDEN_TAX := 0.2                      # and more with a garden
const GOALS := [
	{"id": "road", "text": "Build a road, 4 tiles or longer", "gift": {"gold": 20}}, {"id": "house", "text": "Build a House beside the road", "gift": {"wood": 20}}, {"id": "veg", "text": "Build a Vegetable Farm", "gift": {"gold": 20}}, {"id": "lumber", "text": "Build a Lumber Camp", "gift": {"gold": 25}},
	{"id": "six", "text": "Grow to 8 people and fill the chest, for a Settlement", "gift": {"wood": 20}}, {"id": "well", "text": "Build a Village Well near your homes", "gift": {"stone": 15}}, {"id": "quarry", "text": "Build a Stone Quarry", "gift": {"gold": 30}}, {"id": "hamlet", "text": "Grow to 20 people and fill the chest, for a Hamlet", "gift": {"gold": 30}},
	{"id": "hall", "text": "Fill the chest for your Village Hall", "gift": {"gold": 80}}, {"id": "join", "text": "Join two houses: hold one beside another", "gift": {"wood": 40}}, {"id": "barn", "text": "Build a Barn, so you have room for more", "gift": {"gold": 40}}, {"id": "sawmill", "text": "Build a Sawmill", "gift": {"planks": 15}},
	{"id": "bread", "text": "Make bread: Wheat Farm, Windmill, Bakery", "gift": {"gold": 80}}, {"id": "story", "text": "Click a home and add a second story", "gift": {"gold": 30}}, {"id": "market", "text": "Build a Market near your homes", "gift": {"planks": 20}}, {"id": "deco", "text": "Put down three different decorations", "gift": {"gold": 60}},
	{"id": "marketvillage", "text": "Grow to 90 people and fill the chest, for a Market Village", "gift": {"gold": 80}}, {"id": "tavern", "text": "Build a Tavern", "gift": {"gold": 150}}, {"id": "dice", "text": "Win a game of Five Roofs: click your Tavern", "gift": {"gold": 80}}, {"id": "find", "text": "Use the old book: carry a Windmill beside your Bakery", "gift": {"gold": 60}},
	{"id": "wish", "text": "Help somebody who has a wish", "gift": {"planks": 40}}, {"id": "port", "text": "Build a Port and send out your first boat", "gift": {"gold": 80}}, {"id": "town", "text": "Fill the safe of your hall and find 2 recipes, for a Town Hall", "gift": {"planks": 40}}, {"id": "wide", "text": "Make a road two tiles wide, and see what happens", "gift": {"stone": 40}},
	{"id": "feast", "text": "Pave a square, 3 by 3 roads or more, and click it", "gift": {"gold": 100}}, {"id": "friends", "text": "Make friends with the river people", "gift": {"gold": 150}}, {"id": "forest", "text": "Send your boat into the great forest", "gift": {"planks": 60}}, {"id": "look", "text": "Send a scout into the clouds", "gift": {"wood": 60}}, {"id": "land", "text": "Win a new piece of land", "gift": {"gold": 200}}, {"id": "greattown", "text": "Become a Great Town", "gift": {"gold": 200}}, {"id": "city", "text": "Let your hall grow into a City Hall", "gift": {"gold": 500}},
	{"id": "mountain", "text": "Send your boat up to the blue mountains", "gift": {"stone": 120}}, {"id": "lands", "text": "Win all twelve pieces of land", "gift": {"gold": 2000}}, {"id": "wonder", "text": "Finish a wonder: the plans are in your City Hall", "gift": {"gold": 1000}},
	{"id": "kingdom", "phase": 7, "text": "Let your City Hall grow into a Royal Palace", "gift": {"gold": 1500}}, {"id": "canals", "phase": 8, "text": "Dig a canal, ten tiles long: under Roads & Tools", "gift": {"stone": 200}}, {"id": "ring", "phase": 8, "text": "Close a canal into a ring", "gift": {"gold": 1000}},
	{"id": "bigroof", "phase": 8, "text": "Draw a Big House, 4 by 4 blocks or more: under Homes", "gift": {"planks": 200}}, {"id": "empire", "phase": 8, "text": "Fill the chest of your Royal Palace, for an Empire", "gift": {"gold": 3000}},
	{"id": "floor", "phase": 9, "text": "Click a house with a flat roof and lay a stone floor", "gift": {"stone": 500}}, {"id": "upstairs", "phase": 9, "text": "Draw a road from the grass up to your stone floor", "gift": {"stone": 500}}, {"id": "skyhome", "phase": 9, "text": "Build a house on a stone floor", "gift": {"gold": 2000}},
	{"id": "vineyard", "phase": 9, "text": "Build a Vineyard", "gift": {"gold": 1000}}, {"id": "laterecipe", "phase": 9, "text": "Find one of the twenty new recipes", "gift": {"planks": 300}}, {"id": "theatre", "phase": 9, "text": "Build a Theatre", "gift": {"gold": 4000}}]
const GOALS_BEFORE := ["road", "house", "veg", "lumber", "join", "well", "quarry", "hall", "story", "sawmill", "bread", "market", "find", "town", "tavern", "wish", "port", "friends", "city"] # their order until version 0.4.1
const GOAL_SAFE := {"gold": 9, "wood": 6} # every finished goal also puts a little into the chest
const EFFORT_SAFE := {"gold": 30, "wood": 10} # and everything you earned with your own hands
const STORY_SAFE := {"gold": 40, "wood": 15, "stone": 10} # and every filled page of the recipe book
# what upgrades cost before version 0.3, so old villages get it back
const OLD_UPGRADES := {"veg": [{"planks": 10, "stone": 15, "gold": 50}, {"planks": 30, "stone": 35, "gold": 160}], "fishing": [{"planks": 15, "gold": 50}, {"planks": 30, "stone": 30, "gold": 150}], "farm": [{"planks": 10, "stone": 10, "gold": 50}, {"planks": 30, "stone": 30, "gold": 150}], "windmill": [{"planks": 20, "stone": 15, "gold": 60}, {"planks": 35, "stone": 35, "gold": 170}], "bakery": [{"planks": 15, "stone": 20, "gold": 70}, {"planks": 35, "stone": 40, "gold": 200}], "lumber": [{"planks": 10, "stone": 10, "gold": 50}, {"planks": 30, "stone": 25, "gold": 150}], "quarry": [{"planks": 20, "gold": 60}, {"planks": 40, "wood": 60, "gold": 170}], "sawmill": [{"stone": 25, "planks": 10, "gold": 70}, {"stone": 45, "planks": 30, "gold": 180}], "well": [{"stone": 30, "gold": 40}], "market": [{"planks": 30, "stone": 15, "gold": 110}, {"planks": 50, "stone": 40, "gold": 260}], "tavern": [{"planks": 40, "stone": 30, "gold": 160}, {"planks": 70, "stone": 60, "gold": 360}]}
static func a(name: String) -> String: return ("an " if name.left(1) in "AEIOU" else "a ") + name
static func wishes(k: String) -> String: return "have a wish" if RECIPES[k].who.ends_with("children") else "has a wish"

# ---- decorations: small things that stand wherever you put them. long: half its length, so pieces of a fence find each other; big: people walk around it
const DECO := {
	"pot": {"name": "Flower Pot", "cost": {"gold": 15}, "phase": 3, "text": "Right beside the door, where everybody sees it."}, "planter": {"name": "Barrel of Flowers", "cost": {"wood": 10, "gold": 20}, "phase": 4, "text": "Too old for wine, just right for flowers."},
	"hedge": {"name": "Rose Hedge", "cost": {"gold": 12}, "phase": 3, "long": .46, "text": "Pieces find each other by themselves."}, "fencing": {"name": "Fence", "cost": {"wood": 8}, "phase": 3, "long": .42, "text": "Pieces find each other by themselves."},
	"flowerarch": {"name": "Flower Arch", "cost": {"wood": 20, "gold": 45}, "phase": 5, "text": "Every path gets prettier when you walk through roses."}, "barrow": {"name": "Wheelbarrow", "cost": {"wood": 20, "gold": 25}, "phase": 4, "text": "Somebody will need it again next week."},
	"crates": {"name": "Vegetable Crates", "cost": {"food": 30, "gold": 15}, "phase": 4, "text": "Fresh from the field."}, "hay": {"name": "Hay Bales", "cost": {"wheat": 20, "gold": 15}, "phase": 4, "text": "Soft, golden, and full of mice."}, "scarecrow": {"name": "Scarecrow", "cost": {"wood": 15, "gold": 20}, "phase": 4, "text": "The ravens like him very much."},
	"washing": {"name": "Washing Line", "cost": {"wood": 15, "gold": 20}, "phase": 5, "text": "It always rains when it hangs outside."}, "picnic": {"name": "Picnic Table", "cost": {"planks": 15, "gold": 30}, "phase": 5, "big": true, "text": "There is still some pie left."}, "birdbath": {"name": "Bird Bath", "cost": {"stone": 30, "gold": 40}, "phase": 5, "big": true, "text": "Open every morning."},
	"sign": {"name": "Signpost", "cost": {"wood": 20}, "phase": 3, "text": "Two of the three arms are right."}, "lamp": {"name": "Street Lamp", "cost": {"stone": 12, "gold": 30}, "phase": 4, "lamp": true, "text": "It lights up by itself when it gets dark."}, "bunting": {"name": "Pennants", "cost": {"wood": 10, "gold": 35}, "phase": 5, "long": .8, "text": "Hang them over a street, or around a square."},
	"royalbanner": {"name": "Royal Banner", "cost": {"gold": 250, "wood": 40}, "phase": 8, "text": "Gold, with your blue crest. It moves a little when nobody breathes."}, "balustrade": {"name": "Stone Railing", "cost": {"gold": 90, "stone": 30}, "phase": 8, "long": .46, "text": "Pieces find each other by themselves."},
	"royallamp": {"name": "Royal Lantern", "cost": {"gold": 260, "stone": 40}, "phase": 8, "lamp": true, "text": "Three lights, so nobody has to walk in the dark."}, "crownhedge": {"name": "Crown Hedge", "cost": {"gold": 400, "stone": 30}, "phase": 8, "big": true, "text": "The gardener needed eleven years. And a ladder."},
	"lion": {"name": "Stone Lion", "cost": {"gold": 550, "stone": 140}, "phase": 8, "big": true, "text": "He looks strict, but children may sit on him."}, "knight": {"name": "Old Knight", "cost": {"gold": 600, "stone": 90}, "phase": 8, "big": true, "text": "Nobody knows if somebody is inside."},
	"rosegate": {"name": "Rose Gate", "cost": {"gold": 480, "stone": 80}, "phase": 8, "text": "Weddings always seem to end up here."}, "royalfountain": {"name": "Royal Fountain", "cost": {"gold": 1200, "stone": 260}, "phase": 8, "big": true, "text": "Throw in a coin and wish for something good."},
	"emperorbanner": {"name": "Imperial Banner", "cost": {"gold": 900, "planks": 80}, "phase": 9, "text": "Purple, with a golden sun. You see it from every roof."}, "marblecolumn": {"name": "Marble Column", "cost": {"gold": 700, "stone": 260}, "phase": 9, "text": "It holds up nothing, and it does that very well."},
	"orangetree": {"name": "Orange Tree in a Pot", "cost": {"gold": 650, "wood": 120}, "phase": 9, "text": "You may take one. Everybody takes two."}, "firebowl": {"name": "Fire Bowl", "cost": {"gold": 800, "stone": 180}, "phase": 9, "lamp": true, "text": "It lights itself in the evening. Nobody has ever seen how."},
	"mosaic": {"name": "Mosaic", "cost": {"gold": 750, "stone": 200}, "phase": 9, "text": "Four hundred little stones, and one of them is a mistake."}, "marblebench": {"name": "Marble Bench", "cost": {"gold": 600, "stone": 150}, "phase": 9, "text": "Cold in the morning, warm in the evening."},
	"goldhorse": {"name": "Golden Horse", "cost": {"gold": 2400, "stone": 300}, "phase": 9, "big": true, "text": "The sculptor had never seen a horse this proud. The horse had."}, "victoryarch": {"name": "Arch of Friends", "cost": {"gold": 3000, "stone": 700}, "phase": 9, "big": true, "text": "Other empires build it for battles. We built it for the neighbours."},
	"fox": {"name": "Stone Fox", "rare": 300, "big": true, "text": "He was here before the first house, people say."}, "sundial": {"name": "Sundial", "rare": 260, "big": true, "text": "Always right, except at night."}, "moonlamp": {"name": "Moon Lamp", "rare": 380, "lamp": true, "text": "A little bit of moon, for evenings without one."},
	"tulipcart": {"name": "Tulip Cart", "rare": 350, "big": true, "text": "From a country as flat as a table."}, "organ": {"name": "Barrel Organ", "rare": 450, "big": true, "text": "The monkey turns the handle when nobody looks."}, "carousel": {"name": "Merry-go-round", "rare": 800, "big": true, "lamp": true, "text": "It really turns."},
	"boot": {"name": "Old Boot", "rare": 0, "text": "Was in a mysterious box. Now it has flowers."},
	"lanterntree": {"name": "Lantern Tree", "rare": 0, "big": true, "lamp": true, "text": "A memory of a perfect Lantern Night."}, "harvestcrown": {"name": "Harvest Crown", "rare": 0, "big": true, "text": "A memory of a perfect Harvest Feast."}, "maypole": {"name": "Maypole", "rare": 0, "big": true, "text": "A memory of a perfect Big Dance."},
	"mushroomlamp": {"name": "Mushroom Lamp", "rare": 0, "lamp": true, "text": "It came along from the great forest, on its own wish."}, "owl": {"name": "Wooden Owl", "rare": 0, "text": "He looks at everybody who comes home late."},
	"crystals": {"name": "Humming Crystals", "rare": 0, "lamp": true, "text": "If you are very quiet, you can hear them."}, "bigbell": {"name": "Echo Bell", "rare": 0, "big": true, "text": "It answers before you ask."},
	"gnome": {"name": "Garden Gnome", "rare": 0, "acorns": 4, "text": "He moves when you look away. A little."}, "cat": {"name": "Tavern Cat", "rare": 0, "acorns": 6, "text": "She sleeps for twenty hours, and then she is tired."}, "bigdice": {"name": "Giant Dice", "rare": 0, "acorns": 8, "big": true, "text": "Nobody has ever managed to throw them."},
	"swing": {"name": "Garden Swing", "rare": 0, "acorns": 10, "big": true, "text": "For children up to ninety."}, "goldacorn": {"name": "The Golden Acorn", "rare": 0, "acorns": 20, "big": true, "text": "It says: here lives somebody who is really lucky."}, "balloon": {"name": "Hot-air Balloon", "rare": 0, "acorns": 40, "text": "It floats over your village, and it is never in a hurry."}}
const DECO_RISE := .05 # every one more of the same kind costs a little more
const DECO_OLD := {"pot": {"gold": 4}, "planter": {"wood": 3, "gold": 5}, "hedge": {"gold": 3}, "fencing": {"wood": 2}, "flowerarch": {"wood": 4, "gold": 10}, "barrow": {"wood": 5, "gold": 6}, "crates": {"food": 5, "gold": 3}, "hay": {"gold": 4}, "scarecrow": {"wood": 3, "gold": 4}, "washing": {"wood": 3, "gold": 5}, "picnic": {"wood": 8, "gold": 6}, "birdbath": {"stone": 6, "gold": 8}, "sign": {"wood": 4}, "lamp": {"stone": 3, "gold": 8}, "bunting": {"wood": 2, "gold": 8}} # what they cost before 0.7.3
const LINES := {"hedge": 1.0, "fencing": 1.0, "bunting": 1.5, "balustrade": 1.0} # long pieces are stretched to this, so they meet on the small grid
const STEP := .25 # the small grid for decorations: four steps on every square
const LATE := 20 # so many pages the book has before the empire
static func pages_in(phase: int) -> Array: return RECIPES.keys() if phase >= 9 else RECIPES.keys().slice(0, LATE)
const RARE := ["fox", "sundial", "moonlamp", "tulipcart", "organ", "carousel"] # what the merchant can have with her
const BOX := 150 # the price of a mysterious box
# ---- evening festivals on a square
const FEASTS := {
	"lanterns": {"name": "Lantern Night", "icon": "skylight", "cost": {"gold": 60, "wood": 30}, "prize": "lanterntree", "text": "Everybody lets a paper lantern fly, and makes a wish."},
	"harvest": {"name": "Harvest Feast", "icon": "harvest", "cost": {"food": 120, "bread": 30}, "prize": "harvestcrown", "text": "One long table, and nobody goes home hungry."},
	"dance": {"name": "The Big Dance", "icon": "drum", "cost": {"gold": 110}, "prize": "maypole", "text": "The fiddler plays until the last shoe has a hole."}}
const PRETTY := [0, 4, 8] # so many different decorations around the square for one, two and three stars

# ---- lucky acorns: you only win them at the tavern table, and nobody can buy them. What they are good for:
const SHELF := [["gnome", "deco"], ["cat", "deco"], ["bigdice", "deco"], ["swing", "deco"], ["goldacorn", "deco"], ["balloon", "deco"],
	["night", "dice", 5, "Night dice", "Dark blue, with golden edges."], ["honey", "dice", 9, "Honey dice", "You can nearly look through them."], ["cherry", "dice", 14, "Cherry dice", "Red like the innkeeper's nose."],
	["rose", "roof", 8, "Rose roofs", "Any home can have a rose-coloured roof."], ["midnight", "roof", 12, "Midnight roofs", "Any home can have a roof like the night sky."], ["golden", "roof", 25, "Golden roofs", "Any home can have a roof of gold. Everybody will talk."]]
const ROOF_NAMES := ["Red", "Blue", "Green", "Yellow", "Plum", "Rose", "Midnight", "Golden"]
const ROOF_SKINS := {5: "rose", 6: "midnight", 7: "golden"} # these are only for acorns
