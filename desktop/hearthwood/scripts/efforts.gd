class_name Efforts
# Every new building is earned with your own hands. Somebody asks, you do it, and you learn something you need later.
# spots: work at marked places. seek: find good places with something in your hand. give: hand something over. fill, goods, evening: the village has to manage it.
const ALL := {
	"veg": {"kind": "spots", "at": "flowers", "n": 3, "hits": 1, "tool": "e_seeds", "sound": "seeds", "who": "The gardener", "face": "w_gardener", "short": "Gather wild seeds",
		"ask": "I could grow vegetables here! But I need seeds. Look for the wild flowers around your camp, they are full of them.", "end": "Look at them all! Now choose a good place for a farm."},
	"lumber": {"kind": "spots", "at": "tree", "n": 5, "hits": 3, "tool": "e_axe", "sound": "chop", "last": "timber", "gift": {"wood": 5}, "who": "The woodcutter", "face": "w_woodcutter", "short": "Chop down trees",
		"ask": "So you want a camp for wood? Then show me that you can swing an axe. Three good hits for every tree, and you keep the wood.", "end": "Not bad at all! A camp works best close to the forest, by the way."},
	"well": {"kind": "seek", "field": "damp", "n": 3, "far": 3, "tool": "e_shovel", "sound": "dig", "last": "spring", "who": "The well digger", "face": "w_digger", "short": "Dig where the ground is damp",
		"ask": "Everybody carries water from the river. Let's dig a well! Find me three places where the ground is damp. Try close to the river or a pond.", "end": "There it is, cold and clear! Homes near a well can grow taller later."},
	"quarry": {"kind": "spots", "at": "rock", "n": 4, "hits": 3, "tool": "e_pick", "sound": "rock", "last": "rock", "gift": {"stone": 4}, "who": "The stone breaker", "face": "w_mason", "short": "Break rocks",
		"ask": "I need to know what kind of stone we have here. Break four rocks for me. What falls off is yours.", "end": "Good, hard stone! Build the quarry where many rocks lie, and you get a little more."},
	"fishing": {"kind": "spots", "at": "shore", "n": 1, "hits": 6, "tool": "e_hammer", "sound": "hammer", "last": "sail", "pay": {"wood": 20}, "who": "The fisher", "face": "w_fisher", "short": "Repair the old boat",
		"ask": "An old boat lies on the shore, with a hole as big as a pumpkin. Bring 20 wood and a hammer, and we will go fishing again.", "end": "She floats! The more water there is around a hut, the more fish we catch."},
	"barn": {"kind": "fill", "what": "wood", "n": 1, "tool": "wood", "who": "The barn keeper", "face": "w_barnkeeper", "short": "Fill your store of wood to the top",
		"ask": "A barn? You still have so much room. Fill your store of wood right to the top once, then I believe that you need me. And the cat.", "end": "Full to the roof! All right, we are coming."},
	"sawmill": {"kind": "give", "cost": {"wood": 60}, "n": 1, "tool": "wood", "who": "The travelling sawyer", "face": "w_sawyer", "short": "Give the sawyer 60 wood",
		"ask": "My cart is broken, and so is my saw. With 60 wood I can mend both. And then I will show you how to make planks, if you like.", "end": "You are a friend! Now watch what a good saw can do."},
	"windmill": {"kind": "seek", "field": "wind", "n": 3, "far": 7, "tool": "e_pin", "sound": "deco", "last": "gust", "who": "The miller", "face": "w_miller", "short": "Find three windy places",
		"ask": "My sails need wind! Take my little pinwheel for a walk. Forests hold the wind back. Over open meadows and by the water it blows best. Find me three good places.", "end": "Feel that breeze! A mill in a windy place makes more flour. But it turns anywhere, so build it where you like it."},
	"bakery": {"kind": "give", "cost": {"flour": 15}, "n": 1, "tool": "flour", "who": "Grandmother Ilse", "face": "w_farmstead", "short": "Bring Grandmother Ilse 15 flour",
		"ask": "Do I smell flour, my dear? Bring me 15 of it, and I bake the first bread this village has ever seen.", "end": "Take a slice while it is warm! Now we need a proper oven."},
	"market": {"kind": "goods", "n": 4, "each": 40, "tool": "food", "who": "The trader", "face": "w_trader", "short": "Have 40 each of four goods",
		"ask": "A market needs something to sell! Show me four different goods, 40 of each, all in your stores at the same time.", "end": "Look at all these colours! People will come from far away."},
	"tavern": {"kind": "evening", "n": 1, "happy": 68, "tool": "joy", "who": "The innkeeper", "face": "w_innkeeper", "short": "One evening with happy people",
		"ask": "I only open a tavern where people sing. Keep happiness at 68 or more for two minutes in the evening, any time between sunset and midnight. Gardens help, and so does a clean street.", "end": "They sang under my window until midnight! I'm staying."},
	"port": {"kind": "spots", "at": "river", "n": 3, "hits": 3, "tool": "e_post", "sound": "hammer", "last": "hammer", "pay": {"planks": 20}, "who": "The harbour master", "face": "w_harbour", "short": "Build a small jetty",
		"ask": "Boats pass by, but nobody can stop here. Take 20 planks and drive three posts into the river. Then we will see who comes.", "end": "Did you hear the horn? Somebody has seen us!"},
	"dock": {"kind": "spots", "at": "canal", "n": 4, "hits": 2, "tool": "e_post", "sound": "hammer", "last": "hammer", "pay": {"planks": 60}, "who": "The ferry master", "face": "w_ferry", "short": "Set mooring posts along your canal",
		"ask": "Such lovely water, and nowhere to tie up a boat! Take 60 planks and set four good posts along your canal. Then I will build you a dock, if you like.", "end": "Now we can stop where we like! You will see, people love to watch the boats come in."},
	# ---- in the empire
	"floor": {"kind": "spots", "at": "roof", "n": 4, "hits": 3, "tool": "e_hammer", "sound": "tap", "last": "drop_heavy", "who": "The master builder", "face": "w_floor", "short": "Test a flat roof with the hammer",
		"ask": "I have built up all my life, never only wide. That flat roof over there, do you see it? If it is strong enough, a whole street could stand on it! Climb up with me and hit it in four places. If nothing falls down, we begin.", "end": "Not one crack! From today on, every flat roof is new ground. Click the house and lay a stone floor on it. The rest is like down on the grass."},
	"vineyard": {"kind": "spots", "at": "around", "n": 6, "hits": 2, "tool": "e_shovel", "sound": "vine", "last": "b_wine", "pay": {"wood": 200}, "who": "The wine farmer", "face": "w_vineyard", "short": "Plant six young vines",
		"ask": "I carried these six vines over two mountains, on my own back. Help me to plant them, and give me 200 wood for the posts. Then you will see what this soil can do!", "end": "They stand up straight already! In autumn we all dance in the big tub."},
	"orchard": {"kind": "seek", "field": "damp", "n": 4, "far": 5, "tool": "e_apple", "sound": "seeds", "last": "spring", "who": "The gardener from the south", "face": "w_orangegrove", "short": "Find four good places for orange trees",
		"ask": "Oranges love the sun, but their feet like it damp. Take this one along and find me four places where the ground is not too dry. Try close to water.", "end": "Here they will feel at home. You will be the first to taste one, I promise."},
	"glass": {"kind": "spots", "at": "shore", "n": 5, "hits": 3, "tool": "e_shovel", "sound": "sand", "last": "b_glass", "who": "The glassblower", "face": "w_glass", "short": "Dig fine sand at the shore",
		"ask": "Do you know what glass is? Sand that got very, very hot! Dig some for me at the shore, in five places. The finest lies right beside the water.", "end": "As fine as flour! Stand back a little, now it gets hot."},
	"aqueduct": {"kind": "spots", "at": "canal", "n": 6, "hits": 2, "tool": "e_pick", "sound": "chisel", "last": "b_flow", "pay": {"stone": 400}, "who": "The water builder", "face": "w_aqueduct", "short": "Check six places in your canals",
		"ask": "Water always wants to go down, and I want it to go up. First I have to know how strong it is. Take 400 stone, and set six measuring stones into your canals.", "end": "Strong and clean! With enough arches it goes wherever we want."},
	"library": {"kind": "spots", "at": "around", "n": 6, "hits": 1, "away": 9.0, "tool": "book", "sound": "page", "last": "b_book", "who": "The librarian", "face": "w_library", "short": "Find the six lost books",
		"ask": "My donkey was startled by a duck, and now my best books are all over your meadows! There are six of them. Please find them before it rains.", "end": "All six! One has a bite in it, but only in the boring chapter."},
	"theatre": {"kind": "evening", "n": 1, "happy": 82, "tool": "joy", "who": "The theatre director", "face": "w_theatre", "short": "One evening with a very happy city",
		"ask": "Tragedies, comedies, everything I have! But my actors need an audience in a good mood. Keep happiness at 82 or more for two minutes in the evening, any time between sunset and midnight.", "end": "They laughed even at the sad part. We need a stage, a big one, made of stone!"},
	# ---- behind the clouds
	"find_oak": {"first": "Birds fly in there with twigs. A lot of birds. That must be some tree.", "rumour": "I saw a green crown as big as a hill, right above the clouds.", "kind": "spots", "at": "around", "n": 5, "hits": 2, "tool": "clear", "sound": "chop", "who": "The old forester", "face": "w_forester", "short": "Cut the ivy off the old oak",
		"ask": "This oak was here before the river found its way. But the ivy chokes it. Cut it off on all sides, and it will breathe again.", "end": "Listen! It creaks with joy. It is yours, if you want to live here."},
	"find_stones": {"first": "Sometimes my dog sits here and listens. I hear nothing. The dog hears something.", "rumour": "At night I hear humming from there. Nobody hums that low.", "kind": "song", "n": 3, "tool": "note", "who": "The stargazer", "face": "w_stargazer", "short": "Sing along with the stones",
		"ask": "Shh! These stones sing, but nobody ever sang back. Listen to their song, and then touch them in the same order. Three times, and they will trust you.", "end": "I have waited forty years for this. They like you!"},
	"find_spring": {"first": "In the cold mornings a little steam comes out there. Somebody is cooking, perhaps?", "rumour": "It is warm over there, and it smells a little of eggs.", "kind": "spots", "at": "around", "n": 4, "hits": 3, "tool": "e_shovel", "sound": "dig", "last": "spring", "who": "The bather", "face": "w_bather", "short": "Dig out the hot spring",
		"ask": "Warm water, right out of the ground! But half of it is full of mud. Dig it free, and nobody here will ever have cold feet again.", "end": "Aaah. Come in, come in! There is room for the whole village."},
	"find_glow": {"first": "The frogs over there never sleep. Something keeps them awake.", "rumour": "At night something shines through the clouds, blue and pink.", "kind": "spots", "at": "flowers", "n": 6, "hits": 1, "away": 4.0, "night": true, "tool": "e_glow", "sound": "seeds", "who": "The mushroom gatherer", "face": "w_mushroom", "short": "Find glowing mushrooms at night",
		"ask": "By day they are only mushrooms. But at night! Six small ones got lost in the grass. Find them for me when it is dark, and I will plant them back into the ring.", "end": "The ring is whole again. Come and dance here in the evening!"},
	"find_bees": {"first": "Every bee I meet flies the same way: right in there.", "rumour": "It smells of honey, and the wind buzzes.", "kind": "seek", "field": "bloom", "n": 3, "far": 4, "tool": "e_hive", "sound": "deco", "last": "buzz", "who": "The bee friend", "face": "w_bees", "short": "Find three places full of flowers",
		"ask": "My bees are fussy. They only move in where many flowers grow close together. Take this small hive along and find them three good places.", "end": "Do you hear how they hum? That is the sound of happy bees."},
	"find_tower": {"first": "I waved at the clouds once. Something waved back, from high up.", "rumour": "Every hour somebody shouts: all is well! But who?", "kind": "give", "cost": {"stone": 150}, "n": 1, "tool": "stone", "who": "The old guard", "face": "w_guard", "short": "Bring the old guard 150 stone",
		"ask": "Halt! Forty years I guard this tower, and nobody has relieved me. The stairs are broken, too. With 150 stone I can mend them, and go home at last.", "end": "From up there you see every cloud and every boat. I hand it over to you. Attention!"},
	"find_stage": {"first": "I found a paper crown in the grass. And a wooden turnip.", "rumour": "I heard clapping. And somebody died very loudly, three times.", "kind": "evening", "n": 1, "happy": 70, "tool": "joy", "who": "The travelling actor", "face": "w_actor", "short": "A happy evening for the first show",
		"ask": "We only play for people who laugh easily! Keep happiness at 70 or more for two minutes in the evening, any time between sunset and midnight. Then we unpack our costumes.", "end": "What an audience! We stay, and we play every evening."},
	"find_ponies": {"first": "There are little round hoof marks here. They go in, and none come out.", "rumour": "Something ate my sandwich. It had hooves.", "kind": "spots", "at": "flowers", "n": 4, "hits": 1, "away": 5.0, "pay": {"food": 60}, "tool": "e_apple", "sound": "pony", "who": "The pony keeper", "face": "w_pony", "short": "Bring the ponies home",
		"ask": "The gate was open for one minute! Now my four ponies are all over the meadow. Take 60 food with you. For an apple they follow anybody.", "end": "All four, and none of them is sorry. They will pull your carts, if you like."},
	"find_orchard": {"first": "Some mornings the wind brings white petals from there, like snow.", "rumour": "I found an apple core. We don't have any apples!", "kind": "spots", "at": "around", "n": 6, "hits": 2, "tool": "bucket", "sound": "pour", "who": "The orchard farmer", "face": "w_orchard", "short": "Water the old apple trees",
		"ask": "Nobody has watered these trees since my grandfather. They still try so hard! Give each of them two buckets of water.", "end": "Look, the first blossoms! There will be apples for everybody."},
	"find_crystals": {"first": "When the sun is low, a small rainbow sits on that cloud.", "rumour": "It rings when it rains there. Like tiny bells.", "kind": "spots", "at": "around", "n": 5, "hits": 3, "tool": "e_pick", "sound": "rock", "last": "chime", "gift": {"stone": 10}, "who": "The little miner", "face": "w_miner", "short": "Free the crystals",
		"ask": "There is something blue in these rocks! I am too small to break them. Hit them carefully, and keep the stone.", "end": "They shine even at night! I will dig here for ever and ever."},
	"find_giant": {"first": "There is a very long hill in there. I could swear it was on the other side last week.", "rumour": "Somebody snores so deep that the grass shakes.", "kind": "spots", "at": "around", "n": 1, "hits": 8, "tool": "e_feather", "sound": "tickle", "last": "giant", "who": "The child with the feather", "face": "w_child", "short": "Tickle the stone giant",
		"ask": "He has been asleep for a hundred years. My grandma says that he wakes up if you tickle his foot. I don't dare! Will you?", "end": "He laughed! Did you feel it, too? Now he watches over us."},
	"find_balloon": {"first": "A sandbag fell out of the sky, right beside me. Nobody said sorry.", "rumour": "I saw stripes in the sky. Red, white and yellow!", "kind": "seek", "field": "wind", "n": 2, "far": 6, "tool": "e_pin", "sound": "deco", "last": "gust", "who": "The balloon pilot", "face": "w_pilot", "short": "Find two windy places to take off",
		"ask": "I landed here in a storm, and now there is no wind at all. Take the pinwheel and find me two windy places on this meadow. Then I can fly again!", "end": "Up, up and away! I will bring you guests from everywhere."}}
const EVENING := 120.0 # so many happy seconds after sunset. They don't have to be in one piece, and the next evening goes on where this one stopped
const BONUS := .25 # a good place gives up to a quarter more, and a bad one never gives less
const GOOD := {"windmill": ["e_wind", "windy", "flour"], "fishing": ["e_drop", "good for fish", "food"], "lumber": ["clear", "close to trees", "wood"], "quarry": ["stone", "full of rocks", "stone"]}
# ---- one effort from start to end. In the village: tasks[building] = {n: how much is done, spots: [[x, y, hits]], finds: [[x, y, how good]]}
static func start(v: Village, t: String) -> void:
	var here := v.b.keys().filter(func(i): return Defs.B[v.b[i].type].cat != "land") # beside which building they wait
	v.tasks[t] = {"n": 0, "spots": [], "finds": [], "paid": false, "new": true, "on": false, "by": (here[(v.next * 7 + v.tasks.size() * 3) % here.size()] if here.size() else 0)}; if ALL[t].kind == "spots": _places(v, t)
static func open(v: Village, t: String) -> bool: return v.tasks.has(t) and not v.open.has(t) # somebody is waiting for you to do it
static func need(v: Village, t: String) -> int: return maxi(1, mini(ALL[t].n, v.tasks[t].spots.size())) if ALL[t].kind == "spots" else ALL[t].n
static func have(v: Village, t: String) -> int:
	if ALL[t].kind == "goods" and v.tasks[t].n < ALL[t].n: return mini(ALL[t].n, Defs.RES.filter(func(k): return k != "gold" and v.res[k] >= ALL[t].each).size())
	return v.tasks[t].n
static func sung(v: Village, t: String) -> void: if open(v, t) and ALL[t].kind == "song": v.tasks[t].n += 1; v._after() # the stones heard their song
static func done(v: Village, t: String) -> bool: return v.tasks.has(t) and v.tasks[t].n >= need(v, t)
static func short(v: Village, t: String) -> String: return "First: %s" % (ALL[t].short.left(1).to_lower() + ALL[t].short.substr(1))
# ---- where the work is
static func home(v: Village, t: String) -> int: return v.land.finds[t.substr(5)][0] if t.begins_with("find_") else -1 # the piece of land where this has to happen, or -1: anywhere on yours
static func _free(v: Village, x: int, y: int, at := -1) -> bool: return (v.owns(x, y) if at < 0 else Village.inside(x, y) and Land.piece(x, y) == at) and not v.soaked(x, y) and v.bld[y * Defs.MAP + x] == 0 and v.road[y * Defs.MAP + x] == 0
static func grows(v: Village) -> Dictionary: # tile -> [trees, rocks, flowers], from the land as it was at the beginning
	if v._grows.is_empty():
		for q in v.land.things:
			var k: String = q[0].left(4); var i := 0 if k in ["pine", "oak_", "birc", "blos"] else (1 if k == "rock" else (2 if k.left(3) == "fl_" else -1)); if i < 0: continue
			var p := Vector2i(floori(q[1] + Defs.MID), floori(q[2] + Defs.MID)); if not v._grows.has(p): v._grows[p] = [0, 0, 0]
			v._grows[p][i] += 1
	return v._grows
static func roofs(v: Village) -> Array: # every tile of every flat roof that has no floor yet
	var l := []; for o in v.b.values(): if Blocks.parts(o) and not o.has("floor") and not o.has("todo"): l += Blocks.flat(Blocks.cells(o))
	return l
static func stand(v: Village, at: String, s: Array) -> Vector3: # where a place is in the world: on a roof it is up there
	var q := Vector2i(s[0], s[1]); if at == "roof": var o: Dictionary = v.b.get(v.bld[Blocks.at(q)], {}); q = Blocks.up(q, o.get("lv", 0) + 1)
	return View.spot(q.x + .5, q.y + .5)
static func fits(v: Village, at: String, x: int, y: int, where := -1) -> bool:
	var g: Array = grows(v).get(Vector2i(x, y), [0, 0, 0]); var wild: bool = Village.inside(x, y) and v.bare[y * Defs.MAP + x] == 0
	match at:
		"tree": return _free(v, x, y, where) and wild and g[0] > 0
		"rock": return _free(v, x, y, where) and wild and g[1] > 0
		"flowers": return _free(v, x, y, where) and wild and g[0] == 0 and g[1] == 0
		"shore": return _free(v, x, y, where) and [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)].any(func(s): return v.is_water(x + s.x, y + s.y))
		"around": return _free(v, x, y, where) and wild
		"roof": return roofs(v).has(Vector2i(x, y))
		"canal": return v.is_canal(x, y) and not v.is_road(x, y) and Canals.spring_of(v, Vector2i(x, y)) != Vector2i(x, y)
		"river": return v.owns(x, y) and v.is_river(Vector2i(x, y)) and not v.is_road(x, y) and [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)].any(func(s): return Village.inside(x + s.x, y + s.y) and not v.is_water(x + s.x, y + s.y))
	return false
static func _places(v: Village, t: String) -> void: # the nearest good ones, but not all in one heap
	var e: Dictionary = ALL[t]; var where := home(v, t); var c := v.land.start + Vector2(Defs.MID, Defs.MID); if where >= 0: c = Vector2(v.land.finds[t.substr(5)][1] + 1.5, v.land.finds[t.substr(5)][2] + 1.5)
	var l := []; var spots: Array = v.tasks[t].spots
	if e.at == "roof": for q in roofs(v): l.append([Vector2(q.x + .5, (q.y & 127) + .5).distance_to(c), q.x, q.y])
	else: for y in Defs.MAP: for x in Defs.MAP:
		if where >= 0 and Land.piece(x, y) != where or not fits(v, e.at, x, y, where): continue
		var far := Vector2(x + .5, y + .5).distance_to(c); if far < (2.2 if where >= 0 else 3.0) or e.has("away") and far < e.away: far += 20
		l.append([far - (2.5 * mini(3, grows(v).get(Vector2i(x, y), [0, 0, 0])[2]) if e.at == "flowers" else 0.0), x, y])
	l.sort_custom(func(a, b): return a[0] < b[0])
	if t == "find_giant": spots.append([v.land.finds.giant[1] + 1, v.land.finds.giant[2] + 3, 0]); return # right at his feet
	for apart in [{"flowers": 4.0, "rock": 2.5, "river": 1.9, "canal": 2.0, "around": 2.1, "roof": 2.6}.get(e.at, 1.4), .5]:
		for q in l:
			if spots.size() >= e.n: return
			if spots.all(func(s): return Vector2(s[0], s[1]).distance_to(Vector2(q[1], q[2])) >= apart): spots.append([q[1], q[2], 0])
static func look(v: Village) -> void: # something was built where you wanted to work: another place will do
	for t in v.tasks:
		if not open(v, t) or ALL[t].kind != "spots" or done(v, t): continue
		var l: Array = v.tasks[t].spots; var stay := l.filter(func(s): return s[2] >= ALL[t].hits or fits(v, ALL[t].at, s[0], s[1], home(v, t)))
		if stay.size() < l.size(): v.tasks[t].spots = stay; _places(v, t)
		if v.tasks[t].spots.is_empty(): v.tasks[t].n = 1 # nothing like that is left on this land
# ---- doing it
static func why_not(v: Village, t: String) -> String:
	if ALL[t].get("night", false) and (v.clock < .72 or v.clock > .98): return "They only glow at night. Come back in the evening"
	var c: Dictionary = ALL[t].get("cost", ALL[t].get("pay", {}) if not v.tasks[t].paid else {}); return v.missing(c)
static func hit(v: Village, t: String, i: int) -> bool: # one swing at one place
	if not open(v, t) or i >= v.tasks[t].spots.size() or why_not(v, t) != "": return false
	var e: Dictionary = ALL[t]; var q: Dictionary = v.tasks[t]; var s: Array = q.spots[i]; if s[2] >= e.hits: return false
	if not q.paid: v.pay(e.get("pay", {})); q.paid = true
	s[2] += 1; var last: bool = s[2] >= e.hits
	if last:
		q.n += 1; for k in e.get("gift", {}): v.res[k] += e.gift[k]
		if e.at in ["tree", "rock", "flowers"]: v.bare[s[1] * Defs.MAP + s[0]] = 1; v._good.clear()
	v.worked.emit(t, Vector2i(s[0], s[1]), last); if last: v._after()
	return true
static func give(v: Village, t: String) -> bool:
	if not open(v, t) or ALL[t].kind != "give" or why_not(v, t) != "": return false
	v.pay(ALL[t].cost); v.tasks[t].n = 1; v._after(); return true
static func field(v: Village, t: String, x: int, y: int) -> float: return v.wind(x, y) if ALL[t].field == "wind" else (damp(v, x, y) if ALL[t].field == "damp" else bloom(v, x, y))
static func damp(v: Village, x: int, y: int) -> float: # 1 beside the water, 0 eight steps away
	if v._damp.is_empty(): # there and back over the whole map: every tile learns from its neighbours how far the water is
		var M := Defs.MAP; var d := PackedFloat32Array(); d.resize((M + 2) * (M + 2)); d.fill(99.0); var W := M + 2
		for j in M: for i in M: if v.land.water[j * M + i]: d[(j + 1) * W + i + 1] = 0.0
		for j in range(1, M + 1): for i in range(1, M + 1): var k := j * W + i; d[k] = minf(minf(d[k], minf(d[k - 1], d[k - W]) + 1.0), minf(d[k - W - 1], d[k - W + 1]) + 1.41)
		for j in range(M, 0, -1): for i in range(M, 0, -1): var k := j * W + i; d[k] = minf(minf(d[k], minf(d[k + 1], d[k + W]) + 1.0), minf(d[k + W + 1], d[k + W - 1]) + 1.41)
		v._damp.resize(M * M)
		for j in M: for i in M: v._damp[j * M + i] = clampf(1.15 - d[(j + 1) * W + i + 1] / 7.5, 0, 1)
	return v._damp[(y & 127) * Defs.MAP + x] if Village.inside(x, y) else 0.0
static func bloom(v: Village, x: int, y: int) -> float: # how many wild flowers grow around here
	var n := 0.0; var g := grows(v)
	for j in range(-2, 3): for i in range(-2, 3): n += g.get(Vector2i(x + i, y + j), [0, 0, 0])[2]
	return clampf(n / 26.0, 0, 1)
static func enough(v: Village, t: String) -> float: # on a full map a little less wind will do
	if v._enough.has(t): return v._enough[t]
	var l := []
	var at := home(v, t); for y in Defs.MAP: for x in Defs.MAP: if _free(v, x, y, at): l.append(field(v, t, x, y))
	l.sort(); l.reverse(); v._enough[t] = snappedf(floorf(minf(.72, l[mini(l.size() - 1, 60)] if not l.is_empty() else 0.0) * 100) / 100, .01); return v._enough[t]
static func seek(v: Village, t: String, x: int, y: int) -> String: # "" means it counts
	if not open(v, t): return "Done already"
	if not _free(v, x, y, home(v, t)): return "Something is in the way here" if home(v, t) < 0 or Village.inside(x, y) and Land.piece(x, y) == home(v, t) else "It has to be on the new land"
	var q: Dictionary = v.tasks[t]; var e: Dictionary = ALL[t]; var k := field(v, t, x, y); var good := enough(v, t)
	if q.finds.any(func(f): return f[2] >= good and Vector2(f[0], f[1]).distance_to(Vector2(x, y)) < e.far): return "Too close to the last one. Try somewhere else"
	if q.finds.size() > 11: q.finds.remove_at(q.finds.find(q.finds.filter(func(f): return f[2] < good)[0]))
	q.finds.append([x, y, snappedf(k, .001) if k < good else maxf(good, snappedf(k, .001))]); var ok := k >= good; if ok: q.n += 1
	v.worked.emit(t, Vector2i(x, y), ok)
	if ok: v._after(); return ""
	if e.field == "wind": return "Hardly a breeze. The trees hold it back" if k < .35 else "A little wind, but not enough yet"
	if e.field == "bloom": return "Only grass here. The bees shake their heads" if k < .35 else "Some flowers, but the bees want more"
	return "Dry as bread. Try closer to the water" if k < .35 else "Nearly! A few steps closer to the water"
static func hint(v: Village, t: String, x: float, y: float) -> Vector2: # the nearest place that would count
	var best := Vector2.INF; var top := 1e9; var good := enough(v, t); var l: Array = v.tasks[t].finds.filter(func(f): return f[2] >= good)
	var at := home(v, t); for j in range(1, Defs.MAP - 1): for i in range(1, Defs.MAP - 1):
		var far := Vector2(i, j).distance_to(Vector2(x, y)); if far >= top or not _free(v, i, j, at) or field(v, t, i, j) < good or l.any(func(f): return Vector2(f[0], f[1]).distance_to(Vector2(i, j)) < ALL[t].far): continue
		top = far; best = Vector2(i + .5, j + .5)
	return best
static func tick(v: Village) -> void: # what the village has to manage
	for t in v.tasks:
		if not open(v, t) or done(v, t): continue
		var q: Dictionary = v.tasks[t]
		match ALL[t].kind:
			"fill": if v.res[ALL[t].what] >= v.room_for(ALL[t].what) - .01: q.n = 1
			"goods": if have(v, t) >= ALL[t].n: q.n = ALL[t].n
			"evening":
				q.on = v.clock >= .68 and v.happy >= ALL[t].happy
				if q.on: q.t = q.get("t", 0.0) + 5.0; if q.t >= EVENING: q.on = false; q.n = 1
# ---- good places
static func bonus(v: Village, o: Dictionary) -> float: # how much more it makes here: 0 to a quarter
	if not GOOD.has(o.type): return 0.0
	var known: bool = v.b.has(o.id) and is_same(v.b[o.id], o); if known and v._good.has(o.id): return v._good[o.id]
	var n := 0.0; var g := grows(v); var out := 0.0; var all := 0
	match o.type:
		"windmill": for q in v.tiles(o.x, o.y, o.w, o.d): n += v.wind(q.x, q.y) / (o.w * o.d)
		"fishing": for q in v.tiles(o.x - 3, o.y - 3, o.w + 6, o.d + 6): all += 1; n += int(v.is_water(q.x, q.y))
		_: var far := 3 if o.type == "lumber" else 5; var i := 0 if o.type == "lumber" else 1; for q in v.tiles(o.x - far, o.y - far, o.w + far * 2, o.d + far * 2): if not Village.inside(q.x, q.y) or v.bare[q.y * Defs.MAP + q.x] == 0 and v.bld[q.y * Defs.MAP + q.x] == 0: n += g.get(q, [0, 0])[i]
	match o.type:
		"windmill": out = smoothstep(.45, .92, n)
		"fishing": out = smoothstep(.12, .5, n / maxi(1, all))
		"lumber": out = smoothstep(1, 14, n)
		"quarry": out = smoothstep(0, 5, n)
	out = snappedf(out * BONUS, .01); if known: v._good[o.id] = out
	return out
static func praise(v: Village, o: Dictionary) -> String:
	var k := bonus(v, o); if not GOOD.has(o.type): return ""
	return ("This place is %s: %d%% more %s." % [GOOD[o.type][1], roundi(k * 100), GOOD[o.type][2]]) if k >= .01 else ""
