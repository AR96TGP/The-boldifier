class_name Defs
# Every number of the game in one place. All makes, uses, taxes and costs to run are per minute at normal speed.
const MAP := 48
const RES := ["gold", "food", "wood", "stone", "planks", "wheat", "flour", "bread"]
const RES_NAMES := {"gold": "Gold", "food": "Food", "wood": "Wood", "stone": "Stone", "planks": "Planks", "wheat": "Wheat", "flour": "Flour", "bread": "Bread"}
const BAR := ["gold", "food", "wood", "stone", "planks", "bread"] # wheat and flour are on the village page
const RES_RANK := {"gold": 0, "food": 0, "wood": 0, "stone": 0, "planks": 1, "wheat": 1, "flour": 1, "bread": 1}
const START := {"gold": 220.0, "food": 80.0, "wood": 120.0, "stone": 40.0, "planks": 0.0, "wheat": 0.0, "flour": 0.0, "bread": 0.0}
const DAY_SECONDS := 600.0   # one round of day and night: 7 minutes of light, 3 of evening and night
const EAT := 1.0             # food for each villager
const BREAD_EACH := 0.24     # bread for everyone in homes with 2 stories or more
const RANKS := [
	{"name": "Hamlet", "pop": 0, "houses": 0, "text": "A handful of cottages in a clearing."},
	{"name": "Village", "pop": 30, "houses": 0, "text": "Millers, bakers and sawyers are moving in."},
	{"name": "Town", "pop": 80, "houses": 6, "text": "People come from all around to sit in your tavern."},
	{"name": "City", "pop": 180, "houses": 14, "text": "Hearthwood is known far beyond the forest."}]
const CATS := [["homes", "Homes"], ["food", "Food"], ["crafts", "Crafts"], ["village", "Village"], ["tools", "Roads & Tools"]]
# also: what else it counts as; people: who lives there; quiet things like joy and reach work for every kind
const B := {
	"house": {"name": "House", "cat": "homes", "w": 1, "d": 1, "rank": 0, "cost": {"wood": 10, "gold": 5}, "road": true, "gives": "A home for 2", "variants": 5,
		"text": "Hold one beside another house and they grow into one home, up to four together. Later you can add stories."},
	"veg": {"name": "Vegetable Farm", "cat": "food", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 15, "gold": 15}, "road": true, "workers": 2, "makes": {"food": 24}, "keep": 6.0, "job": 0, "gives": "Makes food for 24",
		"text": "Rows of cabbages, pumpkins and carrots. The main food of the village."},
	"fishing": {"name": "Fishing Hut", "cat": "food", "w": 2, "d": 1, "rank": 0, "cost": {"wood": 25, "gold": 15}, "road": true, "water": true, "workers": 1, "makes": {"food": 16}, "keep": 6.0, "job": 0, "gives": "Makes food for 16",
		"text": "Needs only one worker. It must stand next to water."},
	"farm": {"name": "Wheat Farm", "cat": "food", "w": 2, "d": 2, "rank": 1, "cost": {"wood": 15, "gold": 20}, "road": true, "workers": 2, "makes": {"wheat": 32}, "keep": 6.0, "job": 1, "gives": "Makes wheat for the Windmill",
		"text": "Golden fields. Wheat becomes flour, and flour becomes bread."},
	"windmill": {"name": "Windmill", "cat": "food", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 40, "stone": 10, "gold": 30}, "road": true, "workers": 1, "uses": {"wheat": 24}, "makes": {"flour": 24}, "keep": 8.0, "job": 1, "gives": "Turns wheat into flour",
		"text": "Its sails never stop turning."},
	"bakery": {"name": "Bakery", "cat": "food", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 20, "stone": 15, "gold": 40}, "road": true, "workers": 2, "uses": {"flour": 16}, "makes": {"bread": 24}, "keep": 12.0, "job": 1, "gives": "Turns flour into bread",
		"text": "Homes need bread for their third story. When food runs out, people eat spare bread."},
	"lumber": {"name": "Lumber Camp", "cat": "crafts", "w": 2, "d": 1, "rank": 0, "cost": {"gold": 25}, "road": true, "workers": 2, "makes": {"wood": 28}, "keep": 8.0, "job": 2, "gives": "Makes wood",
		"text": "Works just as well anywhere. The trees on your map are only for looks."},
	"quarry": {"name": "Stone Quarry", "cat": "crafts", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 20, "gold": 30}, "road": true, "workers": 3, "makes": {"stone": 20}, "keep": 12.0, "job": 2, "gives": "Makes stone",
		"text": "Works just as well anywhere. The rocks on your map are only for looks."},
	"sawmill": {"name": "Sawmill", "cat": "crafts", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 30, "stone": 10, "gold": 40}, "road": true, "workers": 2, "uses": {"wood": 16}, "makes": {"planks": 12}, "keep": 12.0, "job": 3, "gives": "Turns wood into planks",
		"text": "Planks are for finer buildings and for the third story of homes. It always leaves you 40 wood."},
	"well": {"name": "Village Well", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"stone": 15, "gold": 5}, "road": false, "joy": 4, "reach": 5, "keep": 2.0, "gives": "Lets homes grow to 2 stories",
		"text": "Fresh water and a place to share gossip. Homes need a well nearby for their second story."},
	"market": {"name": "Market", "cat": "village", "w": 2, "d": 2, "rank": 1, "cost": {"planks": 15, "wood": 20, "gold": 50}, "road": true, "workers": 2, "joy": 3, "reach": 7, "tax": 0.15, "keep": 20.0, "job": 4, "gives": "Taxes +15%, homes grow to 3 stories",
		"text": "Colourful stalls. Homes need a market nearby for their third story. The best three count for taxes."},
	"tavern": {"name": "Tavern", "cat": "village", "w": 2, "d": 2, "rank": 2, "cost": {"planks": 30, "stone": 20, "gold": 80}, "road": true, "workers": 2, "joy": 8, "reach": 7, "keep": 24.0, "job": 4, "gives": "Lets homes grow to 4 stories",
		"text": "Warm hearth, cheerful songs and honey mead. The best place to be after dark."},
	"garden": {"name": "Flower Garden", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"gold": 10}, "road": false, "joy": 2, "keep": 0.8, "gives": "Makes people happy", "text": "A riot of colour. Bees approve."},
	"bench": {"name": "Bench & Lantern", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"wood": 5, "gold": 5}, "road": false, "joy": 1, "keep": 0.4, "gives": "Light in the evening", "text": "A cosy spot to sit and watch the village go by."},
	# ---- what two buildings can become (see RECIPES)
	"millbakery": {"name": "Mill Bakery", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "uses": {"wheat": 32}, "makes": {"bread": 60}, "keep": 16.0, "job": 1, "gives": "Turns wheat straight into bread",
		"text": "The mill grinds and the oven bakes under one roof. It needs no flour from anyone."},
	"inn": {"name": "Inn", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "makes": {"gold": 55}, "joy": 12, "reach": 10, "also": ["tavern"], "keep": 24.0, "job": 4, "gives": "Travellers stay the night and pay",
		"text": "A warm bed, a full plate, and stories from far away. It is still a tavern for everyone nearby."},
	"farmstead": {"name": "Farmstead", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "people": 4, "makes": {"food": 44}, "keep": 6.0, "job": 0, "gives": "Makes food, and needs no workers",
		"text": "Grandmother's fields. The family lives here, works here, and always has something left for the neighbours."},
	"beergarden": {"name": "Beer Garden", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "joy": 14, "reach": 10, "party": 12, "also": ["tavern", "garden"], "keep": 24.0, "job": 4, "gives": "Every evening makes the whole village happier",
		"text": "When it gets dark, the lanterns light up under the old tree and everybody comes. It is still a tavern too."},
	"townsquare": {"name": "Town Square", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 2, "joy": 14, "reach": 14, "tax": 0.25, "party": 6, "also": ["market", "well"], "keep": 20.0, "job": 4, "gives": "A market and a well for the whole village",
		"text": "The heart of the village. All homes within 14 tiles have their well and their market here, and people meet at the fountain in the evening."},
	"bakershouse": {"name": "Baker's House", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "people": 4, "uses": {"flour": 20}, "makes": {"bread": 36}, "keep": 12.0, "job": 1, "gives": "Bakes bread, and needs no workers",
		"text": "The shop is downstairs and the family lives above, so the bread is always on time."},
	"piekitchen": {"name": "Pie Kitchen", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "water": true, "workers": 2, "uses": {"flour": 8}, "makes": {"food": 64}, "keep": 12.0, "job": 0, "gives": "Fish pies feed many more people",
		"text": "One fish and a handful of flour make a pie for a whole family. The smell crosses the river."},
	"timberyard": {"name": "Timber Yard", "cat": "recipe", "w": 2, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 3, "makes": {"planks": 26, "wood": 18}, "keep": 18.0, "job": 2, "gives": "From tree to plank in one place",
		"text": "Logs go in at one side and planks come out at the other. It uses none of your wood."},
}
# two different buildings, what they become, and the little story that has to happen first. when: "morning", "evening" or any time
const RECIPES := {
	"millbakery": {"of": ["windmill", "bakery"], "when": "morning", "who": "The old baker", "quest": "The old baker dreams of one morning when the whole village has fresh bread. Have a loaf for everybody when the sun comes up."},
	"inn": {"of": ["house", "tavern"], "when": "evening", "who": "A tired traveller", "quest": "A tired traveller looks for a spare bed. Have three homes with two stories close to your tavern when the evening comes."},
	"farmstead": {"of": ["house", "veg"], "when": "", "who": "Grandmother Ilse", "quest": "Grandmother Ilse misses her garden. Give two homes near a Vegetable Farm a garden of their own."},
	"beergarden": {"of": ["tavern", "garden"], "when": "evening", "who": "The fiddler", "quest": "The fiddler only plays where it is pretty. Put two lanterns and two flower gardens around your tavern, and wait for the evening."},
	"townsquare": {"of": ["market", "well"], "when": "evening", "who": "The children", "quest": "The children want to dance around the well. When the evening comes, let the village be happy: 80 or more."},
	"bakershouse": {"of": ["house", "bakery"], "when": "morning", "who": "The sleepy baker", "quest": "The baker is always late, because everyone lives so far away. Have three homes right by the bakery when the morning comes."},
	"piekitchen": {"of": ["fishing", "bakery"], "when": "evening", "who": "The fisherman's wife", "quest": "The fisherman's wife knows the best pie, but she only tells it at sunset by the water. Put two benches near your fishing hut and wait for the evening."},
	"timberyard": {"of": ["lumber", "sawmill"], "when": "", "who": "The old carpenter", "quest": "The old carpenter wants to see something tall before he shares his secret. Build a home with three stories."},
}
const TOOLS := {
	"road": {"name": "Road", "gives": "2 gold each, bridges 10 gold and 4 wood", "text": "Drag to mark a road, then press Build. Over water it becomes a bridge."},
	"clear": {"name": "Clear", "gives": "Takes away roads, trees and rocks", "text": "Drag to mark, then press Clear. Trees give 2 wood, rocks give 2 stone."},
	"move": {"name": "Move", "gives": "Free, as often as you like", "text": "Click a building to pick it up, then click where it should stand."},
}
# homes: what the next story costs for each square that rises, and what must be nearby
const STORY := {2: {"cost": {"wood": 10, "gold": 10}, "near": "well"}, 3: {"cost": {"planks": 10, "gold": 20}, "near": "market"}, 4: {"cost": {"planks": 10, "stone": 10, "gold": 40}, "near": "tavern"}}
const GARDEN := {"wood": 5, "gold": 10} # for each square
const HOME_TAX := [0.0, 1.6, 2.0, 2.4, 2.8]  # what one villager pays, by the number of stories
const GARDEN_TAX := 0.4                      # and more with a garden
const GOALS := [
	{"text": "Build a road, 4 tiles or longer", "gift": {"gold": 20}}, {"text": "Build a House beside the road", "gift": {"wood": 20}}, {"text": "Build a Vegetable Farm", "gift": {"gold": 20}}, {"text": "Build a Lumber Camp", "gift": {"gold": 25}},
	{"text": "Join two houses: hold one beside another", "gift": {"wood": 30}}, {"text": "Build a Village Well near your homes", "gift": {"stone": 15}}, {"text": "Click a home and add a second story", "gift": {"gold": 30}}, {"text": "Build a Stone Quarry", "gift": {"gold": 30}},
	{"text": "Reach 30 villagers to become a Village", "gift": {"gold": 80}}, {"text": "Build a Sawmill", "gift": {"planks": 15}}, {"text": "Make bread: Wheat Farm, Windmill, Bakery", "gift": {"gold": 80}}, {"text": "Build a Market near your homes", "gift": {"planks": 20}},
	{"text": "Hold a Windmill beside a Bakery and see what happens", "gift": {"gold": 60}}, {"text": "Reach 80 villagers and 6 homes with 2 stories to become a Town", "gift": {"planks": 40}}, {"text": "Build a Tavern", "gift": {"gold": 150}}, {"text": "Finish a story from your recipe book", "gift": {"planks": 40}}, {"text": "Reach 180 villagers and 14 homes with 2 stories to become a City", "gift": {"gold": 500}}]
# what upgrades cost before version 0.3, so old villages get it back
const OLD_UPGRADES := {"veg": [{"planks": 10, "stone": 15, "gold": 50}, {"planks": 30, "stone": 35, "gold": 160}], "fishing": [{"planks": 15, "gold": 50}, {"planks": 30, "stone": 30, "gold": 150}], "farm": [{"planks": 10, "stone": 10, "gold": 50}, {"planks": 30, "stone": 30, "gold": 150}], "windmill": [{"planks": 20, "stone": 15, "gold": 60}, {"planks": 35, "stone": 35, "gold": 170}], "bakery": [{"planks": 15, "stone": 20, "gold": 70}, {"planks": 35, "stone": 40, "gold": 200}], "lumber": [{"planks": 10, "stone": 10, "gold": 50}, {"planks": 30, "stone": 25, "gold": 150}], "quarry": [{"planks": 20, "gold": 60}, {"planks": 40, "wood": 60, "gold": 170}], "sawmill": [{"stone": 25, "planks": 10, "gold": 70}, {"stone": 45, "planks": 30, "gold": 180}], "well": [{"stone": 30, "gold": 40}], "market": [{"planks": 30, "stone": 15, "gold": 110}, {"planks": 50, "stone": 40, "gold": 260}], "tavern": [{"planks": 40, "stone": 30, "gold": 160}, {"planks": 70, "stone": 60, "gold": 360}]}
static func a(name: String) -> String: return ("an " if name.left(1) in "AEIOU" else "a ") + name
static func wishes(k: String) -> String: return "have a wish" if RECIPES[k].who.ends_with("children") else "has a wish"
