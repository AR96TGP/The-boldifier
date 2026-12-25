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
# levels: name, cost, what the player gets, mult = times what level 1 makes
const B := {
	"house": {"name": "House", "cat": "homes", "w": 1, "d": 1, "rank": 0, "cost": {"wood": 10, "gold": 5}, "road": true, "gives": "A home for 2", "variants": 5,
		"text": "Hold one beside another house and they grow into one home, up to four together. Later you can add stories.", "levels": [{"name": "House"}]},
	"veg": {"name": "Vegetable Farm", "cat": "food", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 15, "gold": 15}, "road": true, "workers": 2, "makes": {"food": 24}, "keep": 6.0, "job": 0, "gives": "Makes food for 24",
		"text": "Rows of cabbages, pumpkins and carrots. The main food of the village.",
		"levels": [{"name": "Vegetable Farm"}, {"name": "Irrigated Farm", "mult": 1.6, "rank": 1, "cost": {"planks": 10, "stone": 15, "gold": 50}, "gives": "Makes 60% more food"}, {"name": "Garden Estate", "mult": 2.4, "rank": 2, "cost": {"planks": 30, "stone": 35, "gold": 160}, "gives": "Makes 50% more food again"}]},
	"fishing": {"name": "Fishing Hut", "cat": "food", "w": 2, "d": 1, "rank": 0, "cost": {"wood": 25, "gold": 15}, "road": true, "water": true, "workers": 1, "makes": {"food": 16}, "keep": 6.0, "job": 0, "gives": "Makes food for 16",
		"text": "Needs only one worker. It must stand next to water.",
		"levels": [{"name": "Fishing Hut"}, {"name": "Fishing Dock", "mult": 1.75, "rank": 1, "cost": {"planks": 15, "gold": 50}, "gives": "Makes 75% more food"}, {"name": "Old Lighthouse", "mult": 2.6, "rank": 2, "cost": {"planks": 30, "stone": 30, "gold": 150}, "gives": "Makes 50% more food again"}]},
	"farm": {"name": "Wheat Farm", "cat": "food", "w": 2, "d": 2, "rank": 1, "cost": {"wood": 15, "gold": 20}, "road": true, "workers": 2, "makes": {"wheat": 32}, "keep": 6.0, "job": 1, "gives": "Makes wheat for the Windmill",
		"text": "Golden fields. Wheat becomes flour, and flour becomes bread.",
		"levels": [{"name": "Wheat Farm"}, {"name": "Great Wheat Farm", "mult": 1.6, "rank": 1, "cost": {"planks": 10, "stone": 10, "gold": 50}, "gives": "Makes 60% more wheat"}, {"name": "Silo Farm", "mult": 2.4, "rank": 2, "cost": {"planks": 30, "stone": 30, "gold": 150}, "gives": "Makes 50% more wheat again"}]},
	"windmill": {"name": "Windmill", "cat": "food", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 40, "stone": 10, "gold": 30}, "road": true, "workers": 1, "uses": {"wheat": 24}, "makes": {"flour": 24}, "keep": 8.0, "job": 1, "gives": "Turns wheat into flour",
		"text": "Its sails never stop turning.",
		"levels": [{"name": "Windmill"}, {"name": "Great Windmill", "mult": 1.75, "rank": 1, "cost": {"planks": 20, "stone": 15, "gold": 60}, "gives": "Mills 75% more flour"}, {"name": "Master Mill", "mult": 2.6, "rank": 2, "cost": {"planks": 35, "stone": 35, "gold": 170}, "gives": "Mills 50% more flour again"}]},
	"bakery": {"name": "Bakery", "cat": "food", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 20, "stone": 15, "gold": 40}, "road": true, "workers": 2, "uses": {"flour": 16}, "makes": {"bread": 24}, "keep": 12.0, "job": 1, "gives": "Turns flour into bread",
		"text": "Homes need bread for their third story. When food runs out, people eat spare bread.",
		"levels": [{"name": "Bakery"}, {"name": "Grand Bakery", "mult": 1.75, "rank": 1, "cost": {"planks": 15, "stone": 20, "gold": 70}, "gives": "Bakes 75% more bread"}, {"name": "Royal Bakery", "mult": 2.6, "rank": 2, "cost": {"planks": 35, "stone": 40, "gold": 200}, "gives": "Bakes 50% more bread again"}]},
	"lumber": {"name": "Lumber Camp", "cat": "crafts", "w": 2, "d": 1, "rank": 0, "cost": {"gold": 25}, "road": true, "workers": 2, "makes": {"wood": 28}, "keep": 8.0, "job": 2, "gives": "Makes wood",
		"text": "Works just as well anywhere. The trees on your map are only for looks.",
		"levels": [{"name": "Lumber Camp"}, {"name": "Sawing Yard", "mult": 1.6, "rank": 1, "cost": {"planks": 10, "stone": 10, "gold": 50}, "gives": "Makes 60% more wood"}, {"name": "Forester Lodge", "mult": 2.4, "rank": 2, "cost": {"planks": 30, "stone": 25, "gold": 150}, "gives": "Makes 50% more wood again"}]},
	"quarry": {"name": "Stone Quarry", "cat": "crafts", "w": 2, "d": 2, "rank": 0, "cost": {"wood": 20, "gold": 30}, "road": true, "workers": 3, "makes": {"stone": 20}, "keep": 12.0, "job": 2, "gives": "Makes stone",
		"text": "Works just as well anywhere. The rocks on your map are only for looks.",
		"levels": [{"name": "Stone Quarry"}, {"name": "Crane Quarry", "mult": 1.75, "rank": 1, "cost": {"planks": 20, "gold": 60}, "gives": "Makes 75% more stone"}, {"name": "Deep Quarry", "mult": 2.6, "rank": 2, "cost": {"planks": 40, "wood": 60, "gold": 170}, "gives": "Makes 50% more stone again"}]},
	"sawmill": {"name": "Sawmill", "cat": "crafts", "w": 2, "d": 1, "rank": 1, "cost": {"wood": 30, "stone": 10, "gold": 40}, "road": true, "workers": 2, "uses": {"wood": 16}, "makes": {"planks": 12}, "keep": 12.0, "job": 3, "gives": "Turns wood into planks",
		"text": "Planks are for finer buildings and for the third story of homes. It always leaves you 40 wood.",
		"levels": [{"name": "Sawmill"}, {"name": "Timber Yard", "mult": 1.75, "rank": 1, "cost": {"stone": 25, "planks": 10, "gold": 70}, "gives": "Saws 75% more planks"}, {"name": "Water Sawmill", "mult": 2.6, "rank": 2, "cost": {"stone": 45, "planks": 30, "gold": 180}, "gives": "Saws 50% more planks again"}]},
	"well": {"name": "Village Well", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"stone": 15, "gold": 5}, "road": false, "joy": 4, "reach": 5, "keep": 2.0, "gives": "Lets homes grow to 2 stories",
		"text": "Fresh water and a place to share gossip. Homes need a well nearby for their second story.",
		"levels": [{"name": "Village Well"}, {"name": "Well Square", "reach": 8, "joy": 7, "rank": 1, "cost": {"stone": 30, "gold": 40}, "gives": "Reaches 8 tiles instead of 5"}]},
	"market": {"name": "Market", "cat": "village", "w": 2, "d": 2, "rank": 1, "cost": {"planks": 15, "wood": 20, "gold": 50}, "road": true, "workers": 2, "joy": 3, "reach": 7, "tax": 0.15, "keep": 20.0, "job": 4, "gives": "Taxes +15%, homes grow to 3 stories",
		"text": "Colourful stalls. Homes need a market nearby for their third story. The best three count for taxes.",
		"levels": [{"name": "Market"}, {"name": "Big Market", "reach": 9, "tax": 0.2, "joy": 5, "rank": 1, "cost": {"planks": 30, "stone": 15, "gold": 110}, "gives": "Reaches 9 tiles, taxes +20%"}, {"name": "Market Hall", "reach": 12, "tax": 0.25, "joy": 8, "rank": 2, "cost": {"planks": 50, "stone": 40, "gold": 260}, "gives": "Reaches 12 tiles, taxes +25%"}]},
	"tavern": {"name": "Tavern", "cat": "village", "w": 2, "d": 2, "rank": 2, "cost": {"planks": 30, "stone": 20, "gold": 80}, "road": true, "workers": 2, "joy": 8, "reach": 7, "keep": 24.0, "job": 4, "gives": "Lets homes grow to 4 stories",
		"text": "Warm hearth, cheerful songs and honey mead. The best place to be after dark.",
		"levels": [{"name": "Tavern"}, {"name": "Garden Tavern", "reach": 9, "joy": 12, "rank": 2, "cost": {"planks": 40, "stone": 30, "gold": 160}, "gives": "Reaches 9 tiles, happier people"}, {"name": "Coaching Inn", "reach": 12, "joy": 18, "rank": 2, "cost": {"planks": 70, "stone": 60, "gold": 360}, "gives": "Reaches 12 tiles, happier people"}]},
	"garden": {"name": "Flower Garden", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"gold": 10}, "road": false, "joy": 2, "keep": 0.8, "gives": "Makes people happy", "text": "A riot of colour. Bees approve.", "levels": [{"name": "Flower Garden"}]},
	"bench": {"name": "Bench & Lantern", "cat": "village", "w": 1, "d": 1, "rank": 0, "cost": {"wood": 5, "gold": 5}, "road": false, "joy": 1, "keep": 0.4, "gives": "Light in the evening", "text": "A cosy spot to sit and watch the village go by.", "levels": [{"name": "Bench & Lantern"}]},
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
	{"text": "Upgrade any workshop or farm", "gift": {"gold": 60}}, {"text": "Reach 80 villagers and 6 homes with 2 stories to become a Town", "gift": {"planks": 40}}, {"text": "Build a Tavern", "gift": {"gold": 150}}, {"text": "Reach 180 villagers and 14 homes with 2 stories to become a City", "gift": {"gold": 500}}]
