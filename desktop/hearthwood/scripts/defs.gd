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
# the hall gives the village its rank. safe: what must lie in the chest or the safe; recipes: how many pages must be filled
const RANKS := [
	{"name": "Hamlet", "hall": "", "safe": {}, "recipes": 0, "text": "A handful of cottages in a clearing."},
	{"name": "Village", "hall": "Village Hall", "safe": {"gold": 60, "wood": 40}, "recipes": 0, "text": "Millers, bakers and sawyers are moving in.", "gives": ["Homes with 2 stories", "Bread, planks and a market", "A port for your first boat", "One village law"]},
	{"name": "Town", "hall": "Town Hall", "safe": {"gold": 330, "wood": 150, "stone": 60}, "recipes": 2, "text": "People come from all around to sit in your tavern.", "gives": ["Homes with 3 stories", "The Tavern", "Two laws at the same time"]},
	{"name": "City", "hall": "City Hall", "safe": {"gold": 1400, "wood": 450, "stone": 350, "planks": 150}, "recipes": 5, "text": "Hearthwood is known far beyond the forest.", "gives": ["Homes with 4 stories", "Three laws at the same time"]}]
const TENTH := 0.1 # the part of the taxes, and of the wood, stone and planks you make, that goes into the safe by itself
const TITHE := ["wood", "stone", "planks"]
# every law gives something and asks for something
const LAWS := {
	"hearths": {"name": "Warm hearths", "good": "Everybody is happier (+8)", "bad": "Every villager burns a little wood", "icon": "wood"},
	"fair": {"name": "Gentle taxes", "good": "Everybody is happier (+10)", "bad": "Taxes are 15% lower", "icon": "joy"},
	"crafts": {"name": "Long workshop days", "good": "Workshops make 20% more", "bad": "People are less happy (-6)", "icon": "c_crafts"},
	"fields": {"name": "Fields for everyone", "good": "Farms and fishers make 20% more", "bad": "Taxes are 10% lower", "icon": "food"},
	"saving": {"name": "Saving together", "good": "Twice as much goes into the safe", "bad": "So you keep a little less", "icon": "safe"}}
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
	"hall": {"name": "Village Hall", "cat": "village", "w": 3, "d": 2, "rank": 0, "cost": {}, "one": true, "road": true, "joy": 5, "keep": 4.0, "job": 4, "gives": "The heart of the village, and the only building that grows",
		"text": "Its bell calls everyone together. It is paid from the village chest, not from your own gold."},
	"port": {"name": "Port", "cat": "village", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 40, "stone": 10, "gold": 60}, "one": true, "road": true, "dock": true, "joy": 2, "keep": 4.0, "job": 4, "gives": "Send a boat up the river",
		"text": "Its jetty reaches over the river. Who knows who lives up there?"},
	# ---- what the river people bring
	"embassy": {"name": "River Embassy", "cat": "village", "w": 3, "d": 2, "rank": 1, "friend": 1, "cost": {}, "one": true, "road": true, "water": true, "people": 4, "joy": 6, "keep": 0.0, "job": 4, "gives": "The river people live here, and buy what you have too much of",
		"text": "A home by the water for your friends. They build it themselves, and bring their lanterns."},
	"teahouse": {"name": "Tea House", "cat": "village", "w": 2, "d": 2, "rank": 1, "friend": 2, "cost": {"planks": 20, "stone": 15, "gold": 60}, "road": true, "workers": 1, "joy": 9, "keep": 10.0, "job": 4, "gives": "Tea under a round roof makes people happy",
		"text": "The river people say: whoever hurries has not tasted the tea."},
	"boatbuilder": {"name": "Boat Builder", "cat": "crafts", "w": 2, "d": 2, "rank": 1, "friend": 2, "cost": {"wood": 40, "planks": 20, "gold": 50}, "road": true, "water": true, "workers": 2, "uses": {"planks": 8}, "makes": {"gold": 40}, "keep": 12.0, "job": 3, "gives": "Turns planks into boats, and boats into gold",
		"text": "Every hull gets a name before it touches the water."},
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
	"teagarden": {"name": "Tea Garden", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "workers": 1, "joy": 16, "dawn": 10, "also": ["garden"], "keep": 12.0, "job": 4, "gives": "Every morning makes the whole village happier",
		"text": "The day starts here, with a cup of tea beside the lilies and nobody in a hurry."},
	"harbour": {"name": "Harbour", "cat": "recipe", "w": 3, "d": 2, "rank": 0, "cost": {}, "road": true, "dock": true, "workers": 3, "makes": {"food": 40, "gold": 45}, "trade": 2.0, "keep": 18.0, "job": 0, "gives": "Fish, boats, and twice as much trade with the river people",
		"text": "The light on the tower brings every boat home, and brings new ones too."},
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
	"teagarden": {"of": ["teahouse", "garden"], "when": "morning", "who": "The tea master", "quest": "The tea master wants her first cup where she sees only flowers. Put three flower gardens around your Tea House, and wait for the morning."},
	"harbour": {"of": ["boatbuilder", "fishing"], "when": "", "who": "The old captain", "quest": "The old captain wants to see the river once more before he settles down. Send your boat on three journeys."},
}
# ---- the river people. likes: what a guest can fall in love with, and the hint they give while it is missing
const LIKES := {
	"bridge": ["What a fine bridge! At home we build them just as carefully.", "How do you visit your friends on the other side? I saw no real bridge."],
	"bench": ["Two seats by the water, and nobody in a hurry. I could stay here.", "Such a lovely river, and nowhere to sit and watch it."],
	"lights": ["So many little lanterns. From the boat it looked like stars.", "It gets dark so early here. We hang a light at every corner."],
	"fish": ["It smells of fresh fish. That smells like home!", "Does nobody here go fishing? The river is full."],
	"music": ["There was singing and laughing. I even danced a little.", "It is so quiet in the evening. Does nobody play music here?"],
	"flowers": ["Flowers right at the shore. The ducks must love you.", "Your shore is a little bare. We always plant something by the water."],
	"happy": ["Everyone said good evening to me. What kind people!", "Some people looked tired. I hope they are all right."]}
const HEARTS := 4 # so many things they love, and they are friends
const CREW := {
	"fisher": {"name": "The old fisherman", "icon": "w_fisher", "text": "Knows the river, so he is back sooner."},
	"fiddler": {"name": "The fiddler", "icon": "w_beergarden", "text": "Makes friends wherever he plays."},
	"children": {"name": "The children", "icon": "w_townsquare", "text": "Find the most, and bring more home."}}
const PACK := {
	"bread": {"name": "Fresh bread", "icon": "p_bread", "cost": {"bread": 10}}, "lantern": {"name": "A lantern", "icon": "p_lantern", "cost": {"gold": 15}},
	"flowers": {"name": "Flowers", "icon": "p_flowers", "cost": {"gold": 10}}, "basket": {"name": "A full basket", "icon": "food", "cost": {"food": 30}}}
const TRIP := 540.0 # seconds: a little less than a day
# after the first journey: a small story and what came home with it
const TALES := [
	["The river makes a wide bend there, and in the bend stood an old quarry. Nobody wanted the stones.", {"stone": 60}],
	["A trader's cart had lost a wheel at the ford. We helped, and he would not let us go without a gift.", {"gold": 70}],
	["Beavers had built a dam. They kept the lake, and we got the logs that were in the way.", {"wood": 80}],
	["We slept under a mill that has no miller any more. The planks were still dry.", {"planks": 30}],
	["Somebody left apples on every doorstep of an empty village. We never found out who.", {"food": 90}],
	["We raced a swan. The swan won. An old lady laughed so hard that she bought our whole basket.", {"gold": 85}]]
# what the river people pay for each thing they buy, and the choices for how much you keep
const PRICES := {"food": .22, "wood": .25, "stone": .35, "planks": .8, "wheat": .12, "flour": .25, "bread": .4}
const KEEP := [100, 200, 400, 800, -1]
const TRADE := 24.0 # of each kind, every minute at most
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
	{"text": "Join two houses: hold one beside another", "gift": {"wood": 30}}, {"text": "Build a Village Well near your homes", "gift": {"stone": 15}}, {"text": "Build a Stone Quarry", "gift": {"gold": 30}}, {"text": "The chest is filling up: build a Village Hall", "gift": {"gold": 80}},
	{"text": "Click a home and add a second story", "gift": {"gold": 30}}, {"text": "Build a Sawmill", "gift": {"planks": 15}}, {"text": "Make bread: Wheat Farm, Windmill, Bakery", "gift": {"gold": 80}}, {"text": "Build a Market near your homes", "gift": {"planks": 20}},
	{"text": "Hold a Windmill beside a Bakery and see what happens", "gift": {"gold": 60}}, {"text": "Fill the safe and 2 recipe pages, then let your hall grow", "gift": {"planks": 40}}, {"text": "Build a Tavern", "gift": {"gold": 150}}, {"text": "Finish a story from your recipe book", "gift": {"planks": 40}}, {"text": "Build a Port and send out your first boat", "gift": {"gold": 80}}, {"text": "Make friends with the river people", "gift": {"gold": 150}}, {"text": "Let your hall grow into a City Hall", "gift": {"gold": 500}}]
const GOAL_SAFE := {"gold": 9, "wood": 6} # every finished goal also puts a little into the chest
const STORY_SAFE := {"gold": 40, "wood": 15, "stone": 10} # and every filled page of the recipe book
# what upgrades cost before version 0.3, so old villages get it back
const OLD_UPGRADES := {"veg": [{"planks": 10, "stone": 15, "gold": 50}, {"planks": 30, "stone": 35, "gold": 160}], "fishing": [{"planks": 15, "gold": 50}, {"planks": 30, "stone": 30, "gold": 150}], "farm": [{"planks": 10, "stone": 10, "gold": 50}, {"planks": 30, "stone": 30, "gold": 150}], "windmill": [{"planks": 20, "stone": 15, "gold": 60}, {"planks": 35, "stone": 35, "gold": 170}], "bakery": [{"planks": 15, "stone": 20, "gold": 70}, {"planks": 35, "stone": 40, "gold": 200}], "lumber": [{"planks": 10, "stone": 10, "gold": 50}, {"planks": 30, "stone": 25, "gold": 150}], "quarry": [{"planks": 20, "gold": 60}, {"planks": 40, "wood": 60, "gold": 170}], "sawmill": [{"stone": 25, "planks": 10, "gold": 70}, {"stone": 45, "planks": 30, "gold": 180}], "well": [{"stone": 30, "gold": 40}], "market": [{"planks": 30, "stone": 15, "gold": 110}, {"planks": 50, "stone": 40, "gold": 260}], "tavern": [{"planks": 40, "stone": 30, "gold": 160}, {"planks": 70, "stone": 60, "gold": 360}]}
static func a(name: String) -> String: return ("an " if name.left(1) in "AEIOU" else "a ") + name
static func wishes(k: String) -> String: return "have a wish" if RECIPES[k].who.ends_with("children") else "has a wish"
