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
		"ask": "I only open a tavern where people sing. Keep happiness at 68 or more for one whole evening, from sunset to midnight. Gardens help, and so does a clean street.", "end": "They sang under my window until midnight! I'm staying."},
	"port": {"kind": "spots", "at": "river", "n": 3, "hits": 3, "tool": "e_post", "sound": "hammer", "last": "hammer", "pay": {"planks": 20}, "who": "The harbour master", "face": "w_harbour", "short": "Build a small jetty",
		"ask": "Boats pass by, but nobody can stop here. Take 20 planks and drive three posts into the river. Then we will see who comes.", "end": "Did you hear the horn? Somebody has seen us!"}}
const BONUS := .25 # a good place gives up to a quarter more, and a bad one never gives less
const GOOD := {"windmill": ["e_wind", "windy", "flour"], "fishing": ["e_drop", "good for fish", "food"], "lumber": ["clear", "close to trees", "wood"], "quarry": ["stone", "full of rocks", "stone"]}
# ---- one effort from start to end. In the village: tasks[building] = {n: how much is done, spots: [[x, y, hits]], finds: [[x, y, how good]]}
static func start(v: Village, t: String) -> void:
	v.tasks[t] = {"n": 0, "spots": [], "finds": [], "paid": false, "new": true, "on": false, "by": (v.b.keys()[(v.next * 7) % v.b.size()] if v.b.size() else 0)}; if ALL[t].kind == "spots": _places(v, t)
static func open(v: Village, t: String) -> bool: return v.tasks.has(t) and not v.open.has(t) # somebody is waiting for you to do it
static func need(v: Village, t: String) -> int: return maxi(1, mini(ALL[t].n, v.tasks[t].spots.size())) if ALL[t].kind == "spots" else ALL[t].n
static func have(v: Village, t: String) -> int:
	if ALL[t].kind == "goods" and v.tasks[t].n < ALL[t].n: return mini(ALL[t].n, Defs.RES.filter(func(k): return k != "gold" and v.res[k] >= ALL[t].each).size())
	return v.tasks[t].n
static func done(v: Village, t: String) -> bool: return v.tasks.has(t) and v.tasks[t].n >= need(v, t)
static func short(v: Village, t: String) -> String: return "First: %s" % (ALL[t].short.left(1).to_lower() + ALL[t].short.substr(1))
# ---- where the work is
static func _free(v: Village, x: int, y: int) -> bool: return Village.inside(x, y) and not v.is_water(x, y) and v.bld[y * 48 + x] == 0 and v.road[y * 48 + x] == 0
static func grows(v: Village) -> Dictionary: # tile -> [trees, rocks, flowers], from the land as it was at the beginning
	if v._grows.is_empty():
		for q in v.land.things:
			var k: String = q[0].left(4); var i := 0 if k in ["pine", "oak_", "birc", "blos"] else (1 if k == "rock" else (2 if k.left(3) == "fl_" else -1)); if i < 0: continue
			var p := Vector2i(floori(q[1] + 24), floori(q[2] + 24)); if not v._grows.has(p): v._grows[p] = [0, 0, 0]
			v._grows[p][i] += 1
	return v._grows
static func fits(v: Village, at: String, x: int, y: int) -> bool:
	var g: Array = grows(v).get(Vector2i(x, y), [0, 0, 0]); var wild: bool = Village.inside(x, y) and v.bare[y * 48 + x] == 0
	match at:
		"tree": return _free(v, x, y) and wild and g[0] > 0
		"rock": return _free(v, x, y) and wild and g[1] > 0
		"flowers": return _free(v, x, y) and wild and g[0] == 0 and g[1] == 0
		"shore": return _free(v, x, y) and [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)].any(func(s): return v.is_water(x + s.x, y + s.y))
		"river": return v.is_river(Vector2i(x, y)) and not v.is_road(x, y) and [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)].any(func(s): return Village.inside(x + s.x, y + s.y) and not v.is_water(x + s.x, y + s.y))
	return false
static func _places(v: Village, t: String) -> void: # the nearest good ones, but not all in one heap
	var e: Dictionary = ALL[t]; var c := v.land.start + Vector2(24, 24); var l := []; var spots: Array = v.tasks[t].spots
	for y in 48: for x in 48:
		if not fits(v, e.at, x, y): continue
		var far := Vector2(x + .5, y + .5).distance_to(c); if far < 3.0: far += 20
		l.append([far - (2.5 * mini(3, grows(v).get(Vector2i(x, y), [0, 0, 0])[2]) if e.at == "flowers" else 0.0), x, y])
	l.sort_custom(func(a, b): return a[0] < b[0])
	for apart in [{"flowers": 4.0, "rock": 2.5, "river": 1.9}.get(e.at, 1.4), .5]:
		for q in l:
			if spots.size() >= e.n: return
			if spots.all(func(s): return Vector2(s[0], s[1]).distance_to(Vector2(q[1], q[2])) >= apart): spots.append([q[1], q[2], 0])
static func look(v: Village) -> void: # something was built where you wanted to work: another place will do
	for t in v.tasks:
		if not open(v, t) or ALL[t].kind != "spots" or done(v, t): continue
		var l: Array = v.tasks[t].spots; var stay := l.filter(func(s): return s[2] >= ALL[t].hits or fits(v, ALL[t].at, s[0], s[1]))
		if stay.size() < l.size(): v.tasks[t].spots = stay; _places(v, t)
		if v.tasks[t].spots.is_empty(): v.tasks[t].n = 1 # nothing like that is left on this land
# ---- doing it
static func why_not(v: Village, t: String) -> String:
	var c: Dictionary = ALL[t].get("cost", ALL[t].get("pay", {}) if not v.tasks[t].paid else {}); return v.missing(c)
static func hit(v: Village, t: String, i: int) -> bool: # one swing at one place
	if not open(v, t) or i >= v.tasks[t].spots.size() or why_not(v, t) != "": return false
	var e: Dictionary = ALL[t]; var q: Dictionary = v.tasks[t]; var s: Array = q.spots[i]; if s[2] >= e.hits: return false
	if not q.paid: v.pay(e.get("pay", {})); q.paid = true
	s[2] += 1; var last: bool = s[2] >= e.hits
	if last:
		q.n += 1; for k in e.get("gift", {}): v.res[k] += e.gift[k]
		if e.at in ["tree", "rock", "flowers"]: v.bare[s[1] * 48 + s[0]] = 1; v._good.clear()
	v.worked.emit(t, Vector2i(s[0], s[1]), last); if last: v._after()
	return true
static func give(v: Village, t: String) -> bool:
	if not open(v, t) or ALL[t].kind != "give" or why_not(v, t) != "": return false
	v.pay(ALL[t].cost); v.tasks[t].n = 1; v._after(); return true
static func field(v: Village, t: String, x: int, y: int) -> float: return v.wind(x, y) if ALL[t].field == "wind" else damp(v, x, y)
static func damp(v: Village, x: int, y: int) -> float: # 1 beside the water, 0 eight steps away
	if v._damp.is_empty():
		v._damp.resize(48 * 48)
		for b in 48: for a in 48:
			var best := 9.0
			for j in range(-8, 9): for i in range(-8, 9): if v.is_water(a + i, b + j): best = minf(best, Vector2(i, j).length())
			v._damp[b * 48 + a] = clampf(1.15 - best / 7.5, 0, 1)
	return v._damp[y * 48 + x] if Village.inside(x, y) else 0.0
static func enough(v: Village, t: String) -> float: # on a full map a little less wind will do
	if v._enough.has(t): return v._enough[t]
	var l := []
	for y in 48: for x in 48: if _free(v, x, y): l.append(field(v, t, x, y))
	l.sort(); l.reverse(); v._enough[t] = minf(.72, l[mini(l.size() - 1, 60)] if not l.is_empty() else 0.0); return v._enough[t]
static func seek(v: Village, t: String, x: int, y: int) -> String: # "" means it counts
	if not open(v, t): return "Done already"
	if not _free(v, x, y): return "Something is in the way here"
	var q: Dictionary = v.tasks[t]; var e: Dictionary = ALL[t]; var k := field(v, t, x, y); var good := enough(v, t)
	if q.finds.any(func(f): return f[2] >= good and Vector2(f[0], f[1]).distance_to(Vector2(x, y)) < e.far): return "Too close to the last one. Try somewhere else"
	if q.finds.size() > 11: q.finds.remove_at(q.finds.find(q.finds.filter(func(f): return f[2] < good)[0]))
	q.finds.append([x, y, snappedf(k, .001) if k < good else maxf(good, snappedf(k, .001))]); var ok := k >= good; if ok: q.n += 1
	v.worked.emit(t, Vector2i(x, y), ok)
	if ok: v._after(); return ""
	if e.field == "wind": return "Hardly a breeze. The trees hold it back" if k < .35 else "A little wind, but not enough yet"
	return "Dry as bread. Try closer to the water" if k < .35 else "Nearly! A few steps closer to the water"
static func hint(v: Village, t: String, x: float, y: float) -> Vector2: # the nearest place that would count
	var best := Vector2.INF; var top := 1e9; var good := enough(v, t); var l: Array = v.tasks[t].finds.filter(func(f): return f[2] >= good)
	for j in range(1, 47): for i in range(1, 47):
		var far := Vector2(i, j).distance_to(Vector2(x, y)); if far >= top or not _free(v, i, j) or field(v, t, i, j) < good or l.any(func(f): return Vector2(f[0], f[1]).distance_to(Vector2(i, j)) < ALL[t].far): continue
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
				if v.clock > .68 and v.clock < .71 and v.happy >= ALL[t].happy: q.on = true
				elif q.on and v.happy < ALL[t].happy: q.on = false
				elif q.on and v.clock > .9: q.on = false; q.n = 1
				elif v.clock < .6: q.on = false
# ---- good places
static func bonus(v: Village, o: Dictionary) -> float: # how much more it makes here: 0 to a quarter
	if not GOOD.has(o.type): return 0.0
	var known: bool = v.b.has(o.id) and is_same(v.b[o.id], o); if known and v._good.has(o.id): return v._good[o.id]
	var n := 0.0; var g := grows(v); var out := 0.0; var all := 0
	match o.type:
		"windmill": for q in v.tiles(o.x, o.y, o.w, o.d): n += v.wind(q.x, q.y) / (o.w * o.d)
		"fishing": for q in v.tiles(o.x - 3, o.y - 3, o.w + 6, o.d + 6): all += 1; n += int(v.is_water(q.x, q.y))
		_: var far := 3 if o.type == "lumber" else 5; var i := 0 if o.type == "lumber" else 1; for q in v.tiles(o.x - far, o.y - far, o.w + far * 2, o.d + far * 2): if not Village.inside(q.x, q.y) or v.bare[q.y * 48 + q.x] == 0 and v.bld[q.y * 48 + q.x] == 0: n += g.get(q, [0, 0])[i]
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
