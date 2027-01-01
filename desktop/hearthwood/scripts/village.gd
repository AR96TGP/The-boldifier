class_name Village
# The rules, without any drawing, so they can be tested alone.
signal canals(tiles); signal ringed; signal built(b); signal joined(b, gone); signal glowed(key); signal learned(key); signal asked(key); signal helping(key); signal grew(b); signal removed(b); signal moved(b, before); signal roads(tiles); signal cleared(tiles); signal said(text, good); signal ranked(rank); signal changed; signal sailed; signal landed_boat(tale); signal visit(on); signal praised(line, liked); signal friends(who, step); signal letter; signal wondered(k); signal starfall(k, n); signal decorated(d, there); signal widened(kind); signal feasting(on); signal feasted(kind, stars, prize, gold); signal merchant(on); signal bought(what, text); signal phased(p); signal opens(l); signal tasked(t); signal worked(t, at, last); signal scouting(i); signal scout_back(i); signal dared; signal seen_land(i, kind); signal helped_land(i, kind); signal won_land(i, kind); signal planned(b); signal brick(b); signal finished(b); signal raised(b); signal floored(b); signal decked(tiles); signal stepped
const M := Defs.MAP
const ALL := M * Blocks.ROWS
# the upper levels (scripts/blocks.gd): where a stone floor lies and on which level, floors that hang in the air, stairs, and what the builders still have to do
var stone := PackedByteArray(); var decks := {}; var posts := []; var steps := []; var plans := []; var lofts := 0; var _on_steps := {}; var _climbs := {}; var _gated := {}; var _builders := 0.0; var floor_due := INF
func may_free() -> bool: return phase >= 8 # houses of any shape begin in the kingdom
func may_climb() -> bool: return phase >= 9 and (not step or open.has("floor")) # and floors on the roofs in the empire
var seed: int; var land: Land
var road := PackedByteArray(); var bld := PackedInt32Array(); var bare := PackedByteArray()
var b := {}; var next := 1; var res := {}; var pop := 0; var rank := 0; var goal := 0; var merges := 0; var book := {} # the recipes: 1 = a shadow and its story, 2 = known
var mood := 60.0; var happy: int: # moves slowly, up and down, towards what people feel
	get: return roundi(mood)
	set(x): mood = x
var step := false; var phase := 0; var open := {} # step: this village began as a camp, and one thing opens the next
var glad := []; var tidy := 0.0; var _sad := 0.0; var _hunger := 0.0 # glad: good news that fades. tidy: when streets and decorations were looked after
var quests := {}; var found := {} # wishes you said yes to, and when a recipe was found
var safe := {}; var laws := []; var hall_due := 0 # an old village that has earned its hall already
var trip := {}; var trips := 0; var tales := []; var heard := {}; var guest := {}; var keep := {}; var sold := {} 
var folk := {"river": {"step": 0, "likes": [], "trips": 0}, "forest": {"step": 0, "likes": [], "trips": 0}, "mountain": {"step": 0, "likes": [], "trips": 0}} # step: 0 not met, 1 they visit, 2 they ask for a home, 3 they live here
var friend: int: # the river people came first, so they have a short name
	get: return folk.river.step
	set(x): folk.river.step = x
var likes: Array:
	get: return folk.river.likes
	set(x): folk.river.likes = x
var last_star := -1; var full := {}; var treasure := {"river": 0, "forest": 0, "mountain": 0}
var acorns := 0; var skins := []; var dice := ""; var games := {} # dice: the ones you play with; dice you own and roofs you may paint; for every opponent: [played, won]
var done := []; var deco := {}; var next_deco := 1; var own := {}; var seen := {}; var feast := {}; var feasts := 0; var last_feast := -9999.0; var last_stars := 0; var prizes := []; var shop := {}; var last_shop := -9999.0
var clock := .08; var played := 0.0; var bread_ok := true; var hungry := false; var broke := false
var before := {} # only in the review build: what you had before you switched to unlimited
var made := {}; var used := {}; var work := {}; var _a := 0.0; var _g := 0; var _quiet := {}
static var _lands := [] # the last two lands: the same village is often opened again
static func _land_of(s: int, old: bool) -> Land:
	for l in _lands: if l.seed == s and l.old == old: return l
	_lands.push_front(Land.new(s, old)); if _lands.size() > 2: _lands.pop_back()
	return _lands[0]
func _init(s: int, old := false) -> void:
	seed = s; land = _land_of(s, old); res = Defs.START.duplicate(); road.resize(ALL); bld.resize(ALL); bare.resize(ALL); stone.resize(ALL)
	for k in Defs.RES: made[k] = 0.0; used[k] = 0.0
	for k in ["gold"] + Defs.TITHE: safe[k] = 0.0
	for k in Defs.PRICES: keep[k] = 200
	mine.resize(16); for i in 16: mine[i] = 3 if Land.is_core(i) else 0
	canal.resize(ALL); _find_river()
# ---- twelve pieces of land lie under the clouds. Look: a scout goes there. Help: somebody has a wish. Move in: you pay, and it is yours
var mine := PackedByteArray(); var scout := {} # mine: 0 under clouds, 1 you can see it, 2 you have helped, 3 yours
func owns(x: int, y: int) -> bool: return x >= 0 and y >= 0 and x < M and (mine[Land.piece(x, y)] == 3 if y < M else y < Blocks.ROWS and y & 127 < M and stone[y * M + x] > 0)
func kind_of(i: int) -> String:
	for k in land.finds: if land.finds[k][0] == i: return k
	return ""
func pieces() -> int: return mine.count(3) - 4
func reach() -> int: return Defs.LANDS_AT.filter(func(n): return pop >= n).size() if phase >= 4 else 0 # behind so many clouds your people dare to look
static func beside(i: int) -> Array: return [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)].map(func(s): return Vector2i(i % 4, i / 4) + s).filter(func(q): return q.x >= 0 and q.y >= 0 and q.x < 4 and q.y < 4).map(func(q): return q.y * 4 + q.x)
func can_see(i: int) -> bool: return mine[i] == 0 and beside(i).any(func(j): return mine[j] == 3) # a cloud right beside your land
func why_no_look(i: int) -> String:
	if mine[i]: return "The clouds are gone already"
	if not can_see(i): return "Too far away. First win the land in between"
	if reach() == 0: return "Your people dare to go there once you are a " + Defs.PHASES[4].name
	var n := 0; for q in mine: n += int(q > 0)
	if n - 4 >= reach(): return "Your people dare to go further once %d of them live here. Now it is %d" % [Defs.LANDS_AT[mini(11, n - 4)], pop]
	if not scout.is_empty(): return "The scout is still away"
	return missing(Defs.LOOK)
func look_at(i: int) -> bool:
	if why_no_look(i) != "": return false
	pay(Defs.LOOK); scout = {"to": i, "from": played, "back": played + Defs.LOOK_TIME * (.5 if has_find("tower") else 1.0)}; scouting.emit(i); _after(); return true
var auto := true # without a window the clouds open at once
func _scouts() -> void:
	if scout.is_empty() or played < scout.back or scout.get("home", false): return
	if auto: uncover(scout.to)
	else: scout.home = true; scout_back.emit(scout.to)
func uncover(i: int) -> void: # the clouds open, and there is something behind them
	scout = {}; if mine[i]: return
	mine[i] = 1; _good.clear(); _enough.clear(); var k := kind_of(i); var o := fresh("find_" + k, land.finds[k][1], land.finds[k][2]); o.id = next; next += 1; o.born = played; b[o.id] = o; _stand(o); built.emit(o); Efforts.start(self, "find_" + k); tasks["find_" + k].by = o.id; seen_land.emit(i, k); _after()
func land_cost() -> Dictionary: var n := pieces(); var c := {"gold": roundi(350 * pow(1.28, n) / 10) * 10, "wood": roundi(120 * pow(1.12, n) / 5) * 5, "stone": roundi(80 * pow(1.12, n) / 5) * 5}; return c
func why_no_move_in(i: int) -> String: return "First help whoever lives there" if mine[i] < 2 else ("It is yours already" if mine[i] == 3 else missing(land_cost()))
func move_in(i: int) -> bool:
	if why_no_move_in(i) != "": return false
	pay(land_cost()); mine[i] = 3; _good.clear(); _enough.clear(); cheer("New land", 8); won_land.emit(i, kind_of(i)); _after(); return true
const CHANGES := ["oak", "spring", "ponies", "orchard", "giant"] # these look different once you have helped
func _land_done(i: int, k: String, quiet: bool) -> void:
	mine[i] = 2; open["find_" + k] = true; var o := the("find_" + k)
	if k in CHANGES and not o.is_empty(): o.lv = 2; if not quiet: grew.emit(o)
	if not quiet: helped_land.emit(i, k)
func more_people() -> float: return 1 + pop / Defs.LAND_GROWS # what lies behind the clouds grows with the village
func smiles() -> int: # what the places behind the clouds do for happiness right now, exactly as their cards say
	var n := 0; var when := "eve" if clock > .66 and clock < .92 else ("morn" if clock > .05 and clock < .25 else "")
	for k in land.finds: if has_find(k): var f: Dictionary = Defs.B["find_" + k]; n += f.get("smile", 0) + f.get(when, 0)
	return n
func gift_of(k: String) -> String: # in words, and with the number of today
	var f: Dictionary = Defs.B["find_" + k]; var s: String = f.gives + "."; for g in f.get("makes", {}): s += " Now %d %s a minute." % [roundi(f.makes[g] * more_people()), g]
	return s
var _dared := -1
func _dare() -> void: # more people, more courage: now and then the scout wants to go further
	var r := reach(); if _dared < 0: _dared = r
	if r <= _dared: return
	_dared = r; if r > 1 and range(16).any(func(i): return can_see(i) and why_no_look(i) in ["", "The scout is still away", missing(Defs.LOOK)]): dared.emit()
func has_find(k: String) -> bool: return mine[land.finds[k][0]] == 3
# ---- efforts, good places and what you have not looked at yet
var tasks := {}; var unseen := {}; var known := {}; var _grows := {}; var _good := {}; var _enough := {}; var _wind := PackedFloat32Array(); var _damp := PackedFloat32Array()
func wind(x: int, y: int) -> float: # 0 deep in the forest, 1 where it blows best on this land. It never changes
	if _wind.is_empty():
		var raw := PackedFloat32Array(); raw.resize(M * M); var g := Efforts.grows(self); var l := []
		for i in M * M: raw[i] = .55 * land.water[i]
		for q in g: if inside(q.x, q.y): raw[q.y * M + q.x] -= g[q][0]
		for turn in 2: # twice along the rows and twice along the columns: trees and water count for everything around them
			for way in [1, M]:
				var out := PackedFloat32Array(); out.resize(M * M)
				for j in M:
					var from: int = j * (M if way == 1 else 1); var sum := 0.0
					for i in range(-3, M): sum += (raw[from + (i + 3) * way] if i + 3 < M else 0.0) - (raw[from + (i - 4) * way] if i > 3 else 0.0); if i >= 0: out[from + i * way] = sum / 7
				raw = out
		for i in M * M: raw[i] += (i % 97) * .00001; if not land.water[i]: l.append(raw[i])
		l.sort(); _wind.resize(M * M)
		for i in M * M: _wind[i] = l.bsearch(raw[i]) / float(l.size())
	return _wind[(y & 127) * M + x] if inside(x, y) else 0.0
func _news() -> void: # new things get a small bubble until you have looked at them
	for t in Defs.B:
		var f: Dictionary = Defs.B[t]
		if known.has(t) or Defs.RECIPES.has(t) or not f.cat in ["homes", "food", "crafts", "village"] or not opened(t) or f.rank > rank or f.has("folk") and f.friend > maxi(0, folk[f.folk].step - 1): continue
		known[t] = true; unseen[t] = true
	for k in Defs.DECO: if not known.has(k) and (deco_open(k) if not Defs.DECO[k].has("rare") else own.get(k, 0) > 0): known[k] = true; unseen[k] = true
	for q in [["join", may_join()], ["laws", rank >= 1]]: if q[1] and not known.has(q[0]): known[q[0]] = true; unseen[q[0]] = true
func see(l: Array) -> void: for k in l: unseen.erase(k)
func begin() -> void: # a new village: a tent, a fire and a chest
	step = true; var best := {}; var top := 1e9; var cx := int(land.start.x + Defs.MID); var cy := int(land.start.y + Defs.MID)
	for y in range(cy - 9, cy + 9): for x in range(cx - 9, cx + 9):
		if y <= cy and y + 1 >= cy: continue # the first road usually runs here
		var o := fresh("camp", x, y); var far := Vector2(x + 1 - cx, (y + 1 - cy) * 1.2 + 2.5).length(); if far < top and fits(o) == "": top = far; best = o
	if not best.is_empty(): best.id = next; next += 1; best.born = played; b[best.id] = best; _stand(best)
	_news(); unseen.clear(); _next_goal()
# ---- step by step: what is open, and the way from a camp to a city
func have(k: String) -> int:
	match k:
		"pop": return pop
		"phase": return phase
		"pages": return pages()
		"trips": return trips
		"bread": return int(res.bread >= 1 if before.is_empty() else made.bread > 0) # unlimited bread is not your own
		"hall": return rank
		"pieces": return pieces()
		"canals": return dug.size()
		"wonder": return Defs.WONDERS.keys().filter(wonder).size()
		"great": return b.values().filter(func(o): return Blocks.parts(o) and not Blocks.flat(Blocks.cells(o)).is_empty()).size()
	return count(k, false) if not k in ["house", "well"] else b.values().filter(func(o): return o.type == k or k in Defs.B[o.type].get("also", [])).size()
func opened(t: String) -> bool: return phase >= Defs.B[t].get("phase", 0) and (not step or not Defs.OPENS.has(t) or open.has(t) or (not Efforts.ALL.has(t) and near_open(t)))
func near_open(t: String) -> bool: return tasks.has(t) or phase >= Defs.B[t].get("phase", 0) and have(Defs.OPENS[t][0]) >= Defs.OPENS[t][1] and (t != "hall" or rank > 0 or why_no_step(3) == "") # nobody hears of the hall before it can be built. Everything is there, only the effort may be missing
func may_join() -> bool: return not step or rank >= 1
func cost_of(p: int) -> Dictionary: return {} if p >= Defs.PHASES.size() else (Defs.RANKS[Defs.PHASES[p].rank].safe if Defs.PHASES[p].need[0][0] == "hall" else Defs.PHASES[p].get("cost", {})) # what this step takes out of the chest
func next_cost() -> Dictionary: return cost_of(phase + 1) if step else (Defs.RANKS[rank + 1].safe if rank < 4 else {})
func why_no_step(p: int) -> String: # what the people still miss before this step
	if not step: return safe_lacks(cost_of(p))
	var n: int = Defs.PHASES[p].need.reduce(func(a, q): return q[1] if q[0] == "pop" else a, 0); if pop < n: return "First grow to %d people" % n
	if happy < Defs.PHASES[p].get("happy", 0): return "People should be happier first: %d of %d" % [happy, Defs.PHASES[p].happy]
	return safe_lacks(cost_of(p))
func has_book() -> bool: return not step or phase >= 4
func needs(p: int) -> Array: # [picture, name, have, need] of everything that leads to this phase
	var out := []
	for q in Defs.PHASES[p].need:
		if q[0] == "hall": out.append(["hall_%d" % q[1], Defs.RANKS[q[1]].hall, mini(rank, q[1]) - q[1] + 1 if rank >= q[1] else 0, 1]); if Defs.RANKS[q[1]].recipes: out.append(["book", "Recipes", mini(pages(), Defs.RANKS[q[1]].recipes), Defs.RANKS[q[1]].recipes])
		if q[0] == "hall": continue
		var n: Array = Defs.NEEDS.get(q[0], [q[0] + "_1", Defs.B.get(q[0], {}).get("name", "")]); out.append([n[0], n[1], mini(have(q[0]), q[1]), q[1]])
	if step and Defs.PHASES[p].get("happy", 0): out.append(["joy", "Happiness", mini(happy, Defs.PHASES[p].happy), Defs.PHASES[p].happy])
	if step: var c := cost_of(p); for k in c: out.append([k, Defs.RES_NAMES[k] + " in the chest", mini(int(safe[k]), c[k]), c[k]])
	return out
func _look_around(quiet := false) -> void: # does something new open?
	while phase < Defs.PHASES.size() - 1 and Defs.PHASES[phase + 1].need.all(func(q): return have(q[0]) >= q[1]) and (Defs.PHASES[phase + 1].need[0][0] == "hall" or why_no_step(phase + 1) == "") or phase < Defs.PHASES.size() - 1 and rank > Defs.PHASES[phase].rank and rank >= Defs.PHASES[phase + 1].rank:
		phase += 1; if step and Defs.PHASES[phase].need[0][0] != "hall": var c := cost_of(phase); for k in c: safe[k] = maxf(0, safe[k] - c[k])
		if not quiet: cheer("Your %s is growing" % Defs.PHASES[phase].name, 8); phased.emit(phase)
	for k in land.finds: var i: int = land.finds[k][0]; if mine[i] == 1 and Efforts.done(self, "find_" + k): _land_done(i, k, quiet) # in every village, also in those from before 0.7.3 that know everything else already
	Efforts.look(self)
	if not step: return
	var l := []
	for t in Defs.OPENS:
		if open.has(t) or not near_open(t): continue
		if Efforts.ALL.has(t) and not Efforts.done(self, t):
			if not tasks.has(t): Efforts.start(self, t); if not quiet: tasked.emit(t)
			continue
		open[t] = true; l.append(t); if tasks.has(t) and not quiet and phase >= 1: into_safe(Defs.EFFORT_SAFE)
	if not l.is_empty() and not quiet: opens.emit(l)
func cheer(t: String, n: int, minutes := 10.0) -> void: # good news makes everybody happier for a while, and then it is an old story
	glad = glad.filter(func(q): return q[0] != t and q[2] > played); glad.append([t, n, played + minutes * 60, minutes * 60])
static func inside(x: int, y: int) -> bool: return x >= 0 and y >= 0 and x < M and y < Blocks.ROWS and y & 127 < M
func is_road(x: int, y: int) -> bool: return inside(x, y) and road[y * M + x] == 1
# canals: which tiles, in the order they were dug, and what follows from it (scripts/canals.gd)
var canal := PackedByteArray(); var dug := []; var _from_where := {}; var _stream := {};
func is_canal(x: int, y: int) -> bool: return inside(x, y) and canal[y * M + x] == 1
func soaked(x: int, y: int) -> bool: return inside(x, y) and (y < M and land.water[y * M + x] == 1 or canal[y * M + x] == 1)
var river := PackedByteArray() # the water that leads out of the valley, not the ponds
func _find_river() -> void:
	river.resize(M * M); var line := []
	for i in M: for q in [Vector2i(i, 0), Vector2i(i, M - 1), Vector2i(0, i), Vector2i(M - 1, i)]: if is_water(q.x, q.y) and not river[q.y * M + q.x]: river[q.y * M + q.x] = 1; line.append(q)
	while not line.is_empty():
		var q: Vector2i = line.pop_back()
		for y in range(-1, 2): for x in range(-1, 2): if is_water(q.x + x, q.y + y) and not river[(q.y + y) * M + q.x + x]: river[(q.y + y) * M + q.x + x] = 1; line.append(q + Vector2i(x, y))
func is_river(q: Vector2i) -> bool: return q.y < M and inside(q.x, q.y) and river[q.y * M + q.x] == 1
static func front(o: Dictionary) -> Array: # the tiles before its door
	var out := []
	match int(o.turn):
		0: for i in o.w: out.append(Vector2i(o.x + i, o.y + o.d))
		1: for i in o.d: out.append(Vector2i(o.x + o.w, o.y + i))
		2: for i in o.w: out.append(Vector2i(o.x + i, o.y - 1))
		3: for i in o.d: out.append(Vector2i(o.x - 1, o.y + i))
	return out
func docked(o: Dictionary) -> bool: # the middle of its front, where the jetty is, reaches into the river
	var l := front(o); return (l if l.size() == 2 else [l[1]]).all(func(q): return (is_river(q) if o.type == "port" else is_water(q.x, q.y)) and not is_road(q.x, q.y) and land.at(land.d, q.x - Defs.MID + .5, q.y - Defs.MID + .5) < (-.08 if o.type == "port" else -.02))
func is_water(x: int, y: int) -> bool: return x >= 0 and y >= 0 and x < M and y < M and land.water[y * M + x] == 1
func has_all(c: Dictionary) -> bool:
	for k in c: if res[k] < c[k]: return false
	return true
func pay(c: Dictionary) -> void: for k in c: res[k] -= c[k]
func tiles(x: int, y: int, w: int, d: int) -> Array:
	var o := []
	for j in d: for i in w: o.append(Vector2i(x + i, y + j))
	return o
func stat(o: Dictionary, k: String) -> float:
	if o.type == "house": return float(Homes.garden(o.shape, o.turn).size()) if k == "joy" and o.garden else 0.0
	if Defs.B[o.type].cat == "wonder" and o.lv < 3: return 0.0 # it is still growing
	return Defs.B[o.type].get(k, 0.0)
func name_of(o: Dictionary) -> String: return Homes.name_of(o) if o.type == "house" else (("Imperial Palace" if phase >= 9 and o.lv >= 4 else Defs.RANKS[o.lv].hall) if o.type == "hall" else Defs.B[o.type].name)
static func counts_as(o: Dictionary, t: String) -> bool: return o.type == t or t in Defs.B[o.type].get("also", [])
func ground(o: Dictionary) -> Array: # every tile it stands on, the garden too
	if o.type != "house": return tiles(o.x, o.y, o.w, o.d)
	return house_tiles(o) + (garden_tiles(o) if o.garden else []) + Blocks.todo(o)
func house_tiles(o: Dictionary) -> Array: return Blocks.cells(o) if o.shape == "free" else Homes.cells(o.shape, o.turn).map(func(q): return q + Vector2i(o.x, o.y))
func garden_tiles(o: Dictionary) -> Array: return Homes.garden(o.shape, o.turn).map(func(q): return q + Vector2i(o.x, o.y))
func fresh(t: String, x := -99, y := 0, turn := 0) -> Dictionary: # a new one to hold in your hand, not standing anywhere yet
	var f: Dictionary = Defs.B[t]; var o := {"id": 0, "type": t, "x": x, "y": y, "w": f.d if turn % 2 else f.w, "d": f.w if turn % 2 else f.d, "lv": 1, "turn": turn, "born": played, "var": (next * 7 + seed) % int(f.get("variants", 1))}
	if t == "house": o.shape = "one"; o.garden = false
	if t == "hall": o.lv = maxi(1, hall_due)
	return o
func turned(o: Dictionary) -> Dictionary: # a quarter turn, round its middle
	var n := o.duplicate(); n.turn = (o.turn + 1) % 4
	if o.get("shape", "") == "free": n.turn = 0; n.w = o.d; n.d = o.w; for k in ["cells", "arch"]: n[k] = o[k].map(func(c): return [c[1], o.w - 1 - c[0]])
	elif o.type == "house": var z := Homes.size(o.shape, n.turn); n.w = z.x; n.d = z.y
	else: n.w = o.d; n.d = o.w
	return n
func count(t: String, on := true) -> int:
	var n := 0
	for o in b.values(): if counts_as(o, t) and (not on or active(o)): n += 1
	return n
func road_count() -> int: return road.count(1)
# ---- building
func why_not(t: String) -> String: # what stops you from building this at all
	var f: Dictionary = Defs.B[t]
	if f.cat == "wonder": return why_no_wonder(t)
	if f.has("folk") and f.friend > maxi(0, folk[f.folk].step - 1): return "%s bring this %s" % [Defs.FOLKS[f.folk].name, "when you are friends" if f.friend == 1 else "once they live here"]
	if t == "hall" and rank == 0 and phase == 2 and not opened(t): return why_no_step(3)
	if not opened(t): return Efforts.short(self, t) if Efforts.open(self, t) else Defs.OPENS[t][2]
	if f.rank > rank: return "Opens with your " + Defs.RANKS[f.rank].hall
	if f.get("one", false) and count(t, false) > 0: return "You already have one"
	if t == "hall" and not hall_due: return why_no_step(3)
	return missing(price(t))
func price(t: String, more := 0) -> Dictionary: # what one more of these costs now. From the kingdom on it rises slowly and steadily
	var c := {}; var n := more; var rise: float = Defs.RISE.get(t, Defs.RISES)
	for o in b.values(): n += Homes.many(o) if o.type == "house" and t == "house" else int(o.type == t or (Defs.RECIPES.has(o.type) and t in Defs.RECIPES[o.type].of))
	var knee: int = Defs.KNEE.get(t, Defs.KNEES) if may_free() else 99999; var times: float = pow(1 + rise, mini(n, knee)) * (1 + maxi(0, n - knee) * (Defs.SLOW.get(t, Defs.SLOWS)))
	for k in Defs.B[t].cost: c[k] = ceili(Defs.B[t].cost[k] * times)
	return c
func room_for(k: String) -> int: return int(Review.LOTS) if before else 999999999 if k == "gold" else Defs.STORE[rank] + Defs.BARN * count("barn") # how much of it fits in your stores
func lacks(to: int) -> String: # what the safe still needs for this hall
	return safe_lacks(Defs.RANKS[to].safe)
func safe_lacks(c: Dictionary) -> String:
	var l := []
	for k in c: if safe[k] < c[k]: l.append("%d %s" % [ceili(c[k] - safe[k]), k])
	return "" if l.is_empty() else "The savings still need " + " and ".join(l)
func chest_gap() -> Dictionary: # what you could put into the chest from your own things, but never your last coins
	var c := {}; var n := next_cost()
	for k in n: var x := mini(ceili(n[k] - safe[k]), int(res[k]) - (20 if k == "gold" else 10)); if x > 0 and (k != "stone" or not step or count("quarry", false) > 0): c[k] = x # never the stone you still need for your first well
	return c
func fill_chest(part := 1.0) -> bool:
	var c := chest_gap(); if c.is_empty(): return false
	for k in c: var x := ceilf(c[k] * part); res[k] -= x; safe[k] += x
	_after(); return true
func pages() -> int: return book.values().count(2)
func why_no_hall() -> String: # why the hall can't grow yet
	if rank >= 4: return "A Royal Palace is as big as it gets"
	var to: int = Defs.HALL_PHASE[rank + 1]; if step and rank and phase < to - 1: return "First become a " + Defs.PHASES[to - 1].name # Market Village, then Great Town
	var land_: int = Defs.PHASES[to].need.reduce(func(a, q): return q[1] if q[0] == "pieces" else a, 0) - pieces(); if land_ > 0: return "A kingdom needs more land: win %d more piece%s" % [land_, "" if land_ == 1 else "s"]
	var w := why_no_step(to) if step and rank else lacks(rank + 1); var n: int = Defs.RANKS[rank + 1].recipes - pages()
	if n > 0: w += (", and you need " if w != "" else "You need ") + "%d more recipe%s in your book" % [n, "" if n == 1 else "s"]
	return w
func grow_hall() -> bool:
	var h := the("hall"); if h.is_empty() or why_no_hall() != "": return false
	for k in Defs.RANKS[rank + 1].safe: safe[k] -= Defs.RANKS[rank + 1].safe[k]
	h.lv = rank + 1; rank = h.lv; grew.emit(h); ranked.emit(rank); _after(); return true
func the(t: String) -> Dictionary: # the only one of its kind
	for o in b.values(): if o.type == t: return o
	return {}
func into_safe(c: Dictionary, times := 1.0) -> void: for k in c: if safe.has(k): safe[k] += c[k] * times
func law(k: String) -> bool: return k in laws
func set_law(k: String, on: bool) -> bool:
	if on and laws.size() >= rank: return false
	if on: laws.append(k)
	else: laws.erase(k)
	_after(); return true
func missing(c: Dictionary) -> String:
	var l := []
	for k in c: if res[k] < c[k]: l.append("%d %s" % [ceili(c[k] - res[k]), k])
	return "" if l.is_empty() else "You need %s more" % " and ".join(l)
func spot(t: String, x: int, y: int, turn := 0) -> String: return fits(fresh(t, x, y, turn))
func fits(o: Dictionary) -> String: # why it can't stand here
	var l := ground(o)
	for q in l:
		if not owns(q.x, q.y): return "There is no floor here" if q.y >= M else "This is outside your land" if not inside(q.x, q.y) or mine[Land.piece(q.x, q.y)] else "Nobody knows what lies under these clouds"
		if is_water(q.x, q.y): return "You can't build on water"
		if is_canal(q.x, q.y): return "There is a canal here"
		if _on_steps.has(q): return "A stair stands here"
		if road[q.y * M + q.x]: return "There is a road here"
		if bld[q.y * M + q.x] != 0 and bld[q.y * M + q.x] != o.id: return "Something already stands here"
	if o.y >= M and o.type in Blocks.ON_EARTH: return "It needs the ground below it"
	if lofts: for q in l: var top := Blocks.over(self, q); if top < 99 and (o.type in Blocks.NO_ROOF or top - Blocks.band(q.y) < Blocks.tall(o)): return "It needs the open sky" if o.type in Blocks.NO_ROOF else "Something hangs too low above it"
	if Defs.B[o.type].get("dock", false) and not docked(o): return "Its jetty must reach into the river. Turn it with R"
	if Defs.B[o.type].get("water", false) and not around(l).any(func(q): return is_water(q.x, q.y)): return "It must stand next to water"
	if Defs.B[o.type].get("quay", false) and not front(o).any(func(q): return is_canal(q.x, q.y)): return "Its crane must reach a canal. Turn it with R"
	return ""
static func around(l: Array) -> Array: # the tiles that touch these
	var o := {}
	for q in l: for s in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]: if not (q + s) in l: o[q + s] = true
	return o.keys()
func facing(o: Dictionary) -> int: # the turn that puts the door on a road, or else on a canal (a dock: always on the canal)
	var l := ground(o)
	if Defs.B[o.type].get("dock", false): return o.turn
	for by in ([is_canal] if Defs.B[o.type].get("quay", false) else [is_road, is_canal]): for t in [0, 1, 3, 2]: var s: Vector2i = [Vector2i(0, 1), Vector2i(1, 0), Vector2i(0, -1), Vector2i(-1, 0)][t]; if l.any(func(q): return by.call(q.x + s.x, q.y + s.y) and not (q + s) in l): return t
	return o.turn
func place(t: String, x: int, y: int, turn := 0) -> Dictionary: return put(fresh(t, x, y, turn))
func put(o: Dictionary) -> Dictionary: # pays for it and builds it
	if why_not(o.type) != "" or fits(o) != "": return {}
	var cost := price(o.type); pay(cost); o = o.duplicate(); o.cost = cost; o.id = next; o.born = played; next += 1; b[o.id] = o; _stand(o)
	if o.type == "hall":
		if hall_due == 0: for k in Defs.RANKS[1].safe: safe[k] -= Defs.RANKS[1].safe[k]
		rank = maxi(rank, o.lv); hall_due = 0; built.emit(o); var c := the("camp"); if not c.is_empty(): _leave(c); b.erase(c.id); removed.emit(c) # the chest moves into the hall
		ranked.emit(rank); _after(); return o
	if Defs.B[o.type].get("friend", 0) == 1: folk[Defs.B[o.type].folk].step = 3; friends.emit(Defs.B[o.type].folk, 3)
	if Defs.B[o.type].cat == "wonder": o.day = day(); pay_safe(Defs.WONDERS[o.type].steps[0]); treasure[Defs.B[o.type].folk] -= Defs.TREASURE[0]
	if count(o.type, false) == 1 and Defs.B[o.type].cat != "homes": cheer("Your first " + Defs.B[o.type].name, 3)
	built.emit(o); _after(); return o
var wharf := {} # the water in front of a jetty stays free for boats
func _stand(o: Dictionary) -> void:
	_good.clear(); _enough.clear()
	if Defs.B[o.type].get("dock", false): for q in front(o): wharf[q] = o.id
	_roadside.erase(o.id); _canalside.erase(o.id)
	for q in ground(o): bld[q.y * M + q.x] = o.id; bare[q.y * M + q.x] = 1
	Blocks.stamp(self, o, true)
func _leave(o: Dictionary) -> void:
	_good.clear(); _enough.clear()
	if Defs.B[o.type].get("dock", false): for q in front(o): wharf.erase(q)
	for q in ground(o): bld[q.y * M + q.x] = 0
	Blocks.stamp(self, o, false)
func move(o: Dictionary, to: Dictionary) -> bool: # to: where and how it should stand
	if Defs.B[o.type].cat == "land" or fits(to) != "" or why_no_move(o) != "": return false
	var before := ground(o); _leave(o)
	for k in ["x", "y", "w", "d", "turn"] + (["cells", "arch"] if o.has("cells") else []): o[k] = to[k]
	_stand(o); moved.emit(o, before); _after(); return true
func why_no_move(o: Dictionary) -> String: # a house with something on it, below it or still growing stays where it is
	if o.type != "house": return ""
	if o.has("todo"): return "The builders are still busy with it"
	if Blocks.locked(self, o) != "": return Blocks.locked(self, o)
	return "A street or a canal goes through it" if o.has("cells") and not o.arch.is_empty() else ("Take its floor away first" if o.has("floor") else "")
func why_no_remove(o: Dictionary) -> String: return Blocks.locked(self, o)
func remove(o: Dictionary) -> void:
	if why_no_remove(o) != "": return
	if o.has("todo"): for k in o.todo.paid: res[k] += o.todo.paid[k]
	plans.erase(o.id); if o.has("floor"): Blocks.lift(self, o)
	_leave(o); b.erase(o.id); give_back(worth(o), o); pop = mini(pop, homes().room); removed.emit(o); _after()
func worth(o: Dictionary) -> Dictionary: # everything that was ever paid for it
	var c := {}; var plus := func(d: Dictionary, n: int): for k in d: c[k] = c.get(k, 0) + d[k] * n
	if o.type == "house":
		if o.shape == "free": plus.call(o.cost, 1); return c
		if o.has("cost"): plus.call(o.cost, 1)
		else: plus.call(Defs.B.house.cost, Homes.many(o))
		for i in range(2, o.lv + 1): plus.call(Defs.STORY[i].cost, Homes.grows(o, i))
		if o.garden: plus.call(Defs.GARDEN, Homes.garden(o.shape, o.turn).size())
	elif o.has("paid"): return o.paid
	else: plus.call(o.get("cost", Defs.B[o.type].cost), 1)
	return c
func is_new(o: Dictionary) -> bool: return played - o.born < Defs.DAY_SECONDS
func give_back(c: Dictionary, o: Dictionary) -> void: # new things come back to you, old things go to the hall
	for k in c:
		if is_new(o): res[k] += c[k]
		elif safe.has(k): safe[k] += floorf(c[k] * .5)
# ---- homes that grow together
func mates(o: Dictionary) -> Array: # with whom this house could join here: a list of choices, each a list of ids
	if not may_join(): return []
	if o.type != "house" or o.lv > 1 or o.has("todo") or o.has("floor") or o.has("arch") and not o.arch.is_empty(): return []
	var most := 9999 if may_free() else Homes.MOST
	var ids := {}; var n := Homes.many(o); var out := []
	for q in around(house_tiles(o)):
		if not inside(q.x, q.y): continue
		var a: Dictionary = b.get(bld[q.y * M + q.x], {})
		if a.is_empty() or a.id == o.id or a.type != "house" or a.lv > 1 and not may_free() or a.has("todo") or not q in house_tiles(a): continue
		if may_free() and why_no_mate(o, a) != "": continue
		if n + Homes.many(a) <= most: ids[a.id] = Homes.many(a)
	var l := ids.keys(); l.sort()
	if l.size() > 1 and n + l.reduce(func(s, i): return s + ids[i], 0) <= most and l.all(func(i): return b[i].lv == b[l[0]].lv and Blocks.locked(self, b[i]) == ""): out.append(l)
	for i in l: out.append([i])
	return out
func why_no_mate(o: Dictionary, a: Dictionary) -> String: # one house has the same height everywhere, so whoever joins a tall one grows with it
	if a.lv > 1 and (o.id or Homes.many(o) > 1): return "Both need the same number of stories"
	return "" if Blocks.head_room(self, house_tiles(o), a.lv + 2) else "Something hangs above it"
func melted(o: Dictionary, ids: Array, pick := 0) -> Dictionary: # the home they would become; pick is which way round, when there is more than one
	var l := house_tiles(o); var c := Vector2i(99, 99)
	for i in ids: l.append_array(house_tiles(b[i]))
	for q in l: c = c.min(q)
	if l.size() > Homes.MOST or ids.any(func(i): return b[i].lv > 1 or Blocks.parts(b[i])): # any shape, made of parts
		var a: Dictionary = b[ids[0]]; var n2 := {"type": "house", "shape": "free", "turn": 0, "garden": false, "id": 0, "lv": a.lv, "var": a.var, "born": played, "ways": 1, "clear": a.get("clear", 1)}; var arch := []; for i in ids: if Blocks.parts(b[i]): arch.append_array(Blocks.arches(b[i]))
		for i in ids: Blocks.floors(n2, b[i])
		Blocks.frame(n2, l, arch); return n2
	var ways := Homes.find(l); var best := []
	for w in ways: var h := {"type": "house", "shape": w[0], "turn": w[1], "garden": false, "x": c.x, "y": c.y}; best.append([_door_on_road(h), h])
	best.sort_custom(func(p, q): return p[0] > q[0]); var n: Dictionary = best[pick % best.size()][1]; var z := Homes.size(n.shape, n.turn)
	n.merge({"id": 0, "lv": 1, "w": z.x, "d": z.y, "var": b[ids[0]].var, "born": played, "ways": ways.size()}); return n
func _door_on_road(o: Dictionary) -> int:
	var d: Array = Homes.info(o.shape + "_1").door; var q := Vector2i(int(d[0]), -int(d[1])); var s := Vector2i(0, 1)
	for i in o.turn: q = Vector2i(q.y, -q.x); s = Vector2i(s.y, -s.x)
	q += s - Homes.corner(o.shape, o.turn) + Vector2i(o.x, o.y); return 2 if is_road(q.x, q.y) else 0
func join_cost(ids: Array) -> Dictionary: # the new block gets as many stories as the others have
	var c := {}; for s in range(2, b[ids[0]].lv + 1): for k in Defs.STORY[s].cost: c[k] = c.get(k, 0) + Defs.STORY[s].cost[k]
	return c
func join(o: Dictionary, ids: Array, pick := 0) -> Dictionary: # o may be new, or a home that was picked up
	if o.id == 0 and why_not("house") != "": return {}
	if fits(o) != "" or not ids in mates(o): return {}
	var lift := join_cost(ids) if o.id == 0 else {}; if missing(lift) != "": return {}
	var n := melted(o, ids, pick); n.erase("ways"); var gone := []
	n.cost = {}; for a in ids.map(func(i): return b[i]) + ([o] if o.id else []): var had: Dictionary = a.get("cost", {}); for k in Defs.B.house.cost: n.cost[k] = n.cost.get(k, 0) + had.get(k, Defs.B.house.cost[k] * Homes.many(a))
	if o.id == 0: var cost := price("house"); for c in [cost, lift]: pay(c); for k in c: n.cost[k] = n.cost.get(k, 0) + c[k]
	if n.shape == "free": for i in ids: for s in range(2, b[i].lv + 1): if not Blocks.parts(b[i]): for k in Defs.STORY[s].cost: n.cost[k] = n.cost.get(k, 0) + Defs.STORY[s].cost[k] * Homes.grows(b[i], s)
	for i in ids + ([o.id] if o.id else []):
		var a: Dictionary = b[i]
		if a.garden: for k in Defs.GARDEN: res[k] += Defs.GARDEN[k] * Homes.garden(a.shape, a.turn).size()
		_leave(a); gone.append(a); b.erase(i)
	n.id = next; next += 1; b[n.id] = n; _stand(n); lofts = b.values().filter(func(q): return q.has("floor")).size() + int(not decks.is_empty()); merges += 1; joined.emit(n, gone); _after(); return n
# ---- two different buildings that become a new one
static func recipe_of(a: String, c: String) -> String:
	for k in Defs.RECIPES: if (Defs.RECIPES[k].of[0] == a and Defs.RECIPES[k].of[1] == c) or (Defs.RECIPES[k].of[0] == c and Defs.RECIPES[k].of[1] == a): return k
	return ""
func simple(o: Dictionary) -> bool: return Defs.B[o.type].cat != "recipe" and not Defs.B[o.type].get("one", false) and (o.type != "house" or (o.shape == "one" and o.lv == 1))
func pairs(o: Dictionary) -> Array: # [recipe, id] of every building beside this one that it could become something with
	var out := []; var seen := {}
	if not simple(o): return out
	for q in around(ground(o)):
		if not inside(q.x, q.y): continue
		var a: Dictionary = b.get(bld[q.y * M + q.x], {})
		if a.is_empty() or a.id == o.id or seen.has(a.id) or not simple(a): continue
		seen[a.id] = true; var k := recipe_of(o.type, a.type)
		if k != "" and phase >= Defs.B[k].get("phase", 0): out.append([k, a.id])
	return out
func ways(o: Dictionary, k: String, id: int) -> Array: # where the new building could stand: over the two old ones, and never far from them
	var old := {}; var f: Dictionary = Defs.B[k]; var out := []; var lo := Vector2i(99, 99); var hi := Vector2i(-99, -99)
	var wet: bool = f.get("dock", false) or f.get("water", false); var one := {}
	for q in ground(o): one[q] = true
	for q in ground(o) + ground(b[id]): old[q] = true; lo = lo.min(q); hi = hi.max(q)
	for t in 4:
		var w: int = f.d if t % 2 else f.w; var d: int = f.w if t % 2 else f.d
		var far := 5 if f.get("dock", false) else 0 # a jetty may look for deeper water a few steps along the shore
		for y in range(lo.y - d + 1 - far, hi.y + 1 + far):
			for x in range(lo.x - w + 1 - far, hi.x + 1 + far):
				var on := 0; var ok := true; var mine := 0
				for q in tiles(x, y, w, d):
					if old.has(q): on += 1; mine += int(one.has(q))
					elif not inside(q.x, q.y) or q.y >= M and stone[q.y * M + q.x] == 0 or soaked(q.x, q.y) or road[q.y * M + q.x] or (bld[q.y * M + q.x] != 0 and bld[q.y * M + q.x] != o.id): ok = false; break
				if not ok or (on < (0 if far else 1) if wet else (mine == 0 or mine == on or on * 2 < mini(old.size(), w * d))): continue # it stands on a piece of both; at the river it only has to touch the old place
				var n := {"id": 0, "type": k, "x": x, "y": y, "w": w, "d": d, "turn": t, "lv": 1, "var": 0, "born": played}; var near_road := around(tiles(x, y, w, d)); var s: Vector2i = [Vector2i(0, 1), Vector2i(1, 0), Vector2i(0, -1), Vector2i(-1, 0)][t]
				if f.get("dock", false) and not docked(n): continue
				if f.get("water", false) and not near_road.any(func(q): return is_water(q.x, q.y)): continue
				var front := near_road.any(func(q): return is_road(q.x, q.y) and not (q - s) in near_road and (q - s).x >= x and (q - s).x < x + w and (q - s).y >= y and (q - s).y < y + d); out.append([on * 4 + (4 if front else 0) + (5 if t < 2 else 0) - 2.0 * Vector2(x + w * .5 - (lo.x + hi.x + 1) * .5, y + d * .5 - (lo.y + hi.y + 1) * .5).length(), n])
	out.sort_custom(func(p, q): return p[0] > q[0]); return out.map(func(p): return p[1]).slice(0, 8)
func glow(k: String) -> void: # it was held beside its partner for the first time: a shadow in the book, and nothing else yet
	if book.has(k) or not has_book(): return
	book[k] = 1; found[k] = played; glowed.emit(k); _after()
func transform(o: Dictionary, k: String, id: int, pick := 0) -> Dictionary:
	if book.get(k, 0) < 2 or not [k, id] in pairs(o) or fits(o) != "" or (o.id == 0 and why_not(o.type) != ""): return {}
	var l := ways(o, k, id); if l.is_empty(): return {}
	var n: Dictionary = l[pick % l.size()]; var gone := []; n.paid = worth(b[id]).duplicate()
	var now := price(o.type) if o.id == 0 else {}; var other := now if o.id == 0 else worth(o)
	for c in other: n.paid[c] = n.paid.get(c, 0) + other[c]
	if o.id == 0: pay(now)
	for i in [id] + ([o.id] if o.id else []): _leave(b[i]); gone.append(b[i]); b.erase(i)
	n.id = next; next += 1; b[n.id] = n; _stand(n); joined.emit(n, gone); _after(); return n
static func gap(a: Dictionary, o: Dictionary) -> int: var ay: int = a.y & 127; var oy: int = o.y & 127; return maxi(maxi(a.x - (o.x + o.w - 1), o.x - (a.x + a.w - 1)), maxi(ay - (oy + o.d - 1), oy - (ay + a.d - 1))) # tiles between them, seen from above
func by(o: Dictionary, t: String, far: int) -> int: # how many of these stand close to it
	var n := 0
	for a in b.values(): if a.id != o.id and counts_as(a, t) and gap(a, o) <= far: n += 1
	return n
# ---- wishes: found -> somebody asks -> you say yes -> helped
func stage(k: String) -> String: # "", "found", "asks", "helping" or "known"
	if book.get(k, 0) == 0: return ""
	if book[k] == 2: return "known"
	if quests.has(k): return "helping"
	return "asks" if played - found.get(k, -999.0) >= Defs.COMES else "found"
func _much(what: String) -> int: # how much of it there is in the village now
	var all := b.values(); var near_ := func(t: String, by_: Array, far: int): return all.filter(func(o): return counts_as(o, t) and by_.any(func(q): return by(o, q, far) > 0))
	if what.begins_with("s_") and what != "s_happy": return int(res[what.substr(2)])
	match what:
		"bread": return int(res.bread)
		"s_happy": return happy
		"floor": return all.reduce(func(n, o): return n + (Blocks.cells(o).size() if o.get("laid", false) else 0), decks.size())
		"great": return have("great")
		"orchard", "glass": return count(what, false)
		"canal": return dug.size()
		"garden_high": return all.filter(func(o): return counts_as(o, "garden") and o.y >= M).size()
		"high": return all.reduce(func(n, o): return n + (Homes.many(o) if o.type == "house" and o.y >= M else 0), 0)
		"stairs": return steps.size()
		"gate": return all.filter(func(o): return not o.get("arch", []).is_empty()).size()
		"grand": return int(seen.get("grand", 0))
		"happy": return happy
		"trips": return trips
		"stories": return all.reduce(func(n, o): return n + (o.lv - 1 if o.type == "house" else 0), 0)
		"green": return all.filter(func(o): return o.type == "house" and o.garden).size()
		"tall": return all.filter(func(o): return o.type == "house" and o.lv >= mini(3, maxi(2, rank + 1))).size()
		"lantern_tavern": return near_.call("bench", ["tavern"], 4).size()
		"garden_tavern": return near_.call("garden", ["tavern"], 4).size()
		"garden_square": return near_.call("garden", ["market", "well"], 4).size()
		_ when Defs.DECO.has(what): return deco.values().filter(func(d): return d.type == what).size()
		"feasts": return feasts
		"paved": lane(0, 0); return _lanes.count(2)
		"veg_market": return near_.call("veg", ["market"], 4).size()
		"garden_bees": return near_.call("garden", ["beekeeper", "gingerbread"], 4).size()
		"garden_tea": return near_.call("garden", ["teahouse", "teagarden"], 4).size()
		"home_bakery": return near_.call("house", ["bakery", "bakershouse", "millbakery"], 4).reduce(func(n, o): return n + Homes.many(o), 0)
		"bench_water": return all.filter(func(o): return o.type == "bench" and tiles(o.x - 1, o.y - 1, 3, 3).any(func(q): return is_water(q.x, q.y))).size()
	return 0
func _now(when: String) -> bool: return when == "" or (when == "morning" and clock > .03 and clock < .16) or (when == "evening" and clock > .68 and clock < .86)
func help(k: String) -> void: # you say yes: from here on it counts
	if stage(k) != "asks": return
	var q := {"base": {}, "wait": _now(Defs.RECIPES[k].when) and Defs.RECIPES[k].when != "", "tall": mini(3, maxi(2, rank + 1))}
	for w in Defs.RECIPES[k].wants: q.base[w[0]] = _much(w[0]) if w[1] and not w[0].begins_with("s_") else 0
	quests[k] = q; helping.emit(k); _after()
func wants(k: String) -> Array: # every part of the wish: [picture, name, have, need]
	var out := []
	for w in Defs.RECIPES[k].wants:
		var need: int = w[1] if w[1] else (80 if w[0] == "happy" else maxi(pop, 1)); var have := 0
		if quests.has(k): have = clampi(_much(w[0]) - quests[k].base[w[0]], 0, need)
		var name_: String = Defs.WANTS[w[0]][1]; out.append([Defs.WANTS[w[0]][0], name_ % (quests[k].tall if quests.has(k) else mini(3, maxi(2, rank + 1))) if "%d" in name_ else name_, have, need])
	return out
func ready(k: String) -> bool: return quests.has(k) and wants(k).all(func(w): return w[2] >= w[3]) # everything is there, only the time of day may be missing
func asker(k: String) -> Dictionary: # beside which building they wait for you
	for t in Defs.RECIPES[k].of: for o in b.values(): if o.type == t and (simple(o) or t != "house"): return o
	return {}
func _stories() -> void:
	for k in book:
		if stage(k) == "asks" and not found.get(k + "!", false): found[k + "!"] = true; asked.emit(k)
	for k in quests.keys():
		if not _now(Defs.RECIPES[k].when): quests[k].wait = false; continue
		if not quests[k].wait and ready(k): quests.erase(k); book[k] = 2; cheer("A wish came true", 6); into_safe(Defs.STORY_SAFE); learned.emit(k)
func parties() -> int: # evenings at the beer garden and on the town square
	var n := 0.0
	if clock > .66 and clock < .92: for o in b.values(): if active(o): n = maxf(n, stat(o, "party"))
	if clock > .05 and clock < .25: for o in b.values(): if active(o): n = maxf(n, stat(o, "dawn"))
	return int(n)
# ---- the boat, and the peoples along the way
func open_to(to: String) -> bool: return to == "river" or folk[{"forest": "river", "mountain": "forest"}[to]].step >= 2 or folk[to].step > 0
func trip_time(who: String, to := "river") -> float: return Defs.FOLKS[to].time * (.75 if has_find("tower") else 1.0) * (.6 if who == "fisher" else 1.0) * (.5 if wonder("startower") else 1.0)
func why_no_trip(who: String, with: Array, to := "river") -> String:
	if the("port").is_empty(): return "You need a port"
	if not active(the("port")): return "The port needs a road beside it"
	if not trip.is_empty(): return "The boat is still away"
	if not open_to(to): return "Nobody knows the way yet"
	if who == "": return "Choose who goes"
	if with.size() != 2: return "Pack two things"
	var c := {}
	for k in with: for q in Defs.PACK[k].cost: c[q] = c.get(q, 0) + Defs.PACK[k].cost[q]
	return missing(c)
func send(who: String, with: Array, to := "river") -> bool:
	if why_no_trip(who, with, to) != "": return false
	for k in with: pay(Defs.PACK[k].cost)
	trip = {"who": who, "with": with, "to": to, "back": played + trip_time(who, to), "from": played, "fork": -1, "way": -1, "asked": false}
	if Defs.FORKS.has(to) and folk[to].step > 0: trip.fork = (folk[to].trips + seed) % Defs.FORKS[to].size() # every fork once, before one comes back
	sailed.emit(); _after(); return true
func fork() -> Dictionary: return Defs.FORKS[trip.to][trip.fork] if not trip.is_empty() and trip.fork >= 0 and trip.asked and trip.way < 0 else {} # the letter that waits for an answer
func answer(i: int) -> void: if not fork().is_empty(): trip.way = i; changed.emit()
func _gifts(t: Dictionary) -> String: # what they had with them, or who went, can touch a heart
	var out := ""
	for q in Defs.FOLKS[t.to].gifts: if (q[1] in t.with if q[0] == "with" else t.who == q[1]) and folk[t.to].step == 1 and _like(t.to, q[2]): out += " " + q[3]
	return out
func _come_home() -> void:
	var t := trip; trip = {}; trips += 1; folk[t.to].trips += 1; var tale := {"who": t.who, "to": t.to, "gift": {}}
	var more := (1.5 if t.who == "children" else 1.0) * (1.2 if "basket" in t.with else 1.0); var gift := {}
	treasure[t.to] += 2 if t.who == "children" else 1; tale.found = 2 if t.who == "children" else 1
	if folk[t.to].step == 0: folk[t.to].step = 1; tale.text = Defs.FOLKS[t.to].meet + _gifts(t)
	elif t.fork >= 0:
		var alone: bool = t.way < 0; var w: Array = Defs.FORKS[t.to][t.fork].ways[(trips + seed) % 2 if alone else t.way]; tale.text = ("Your answer never came, so we tossed a coin. " if alone else "") + w[1]; gift = w[2]
		if w[3] != "": own[w[3]] = own.get(w[3], 0) + 1; tale.deco = w[3]
		tale.text += _gifts(t)
	else: var q: Array = Defs.TALES[(trips * 5 + seed) % Defs.TALES.size()]; tale.text = q[0]; gift = q[1]; tale.text += _gifts(t)
	for k in gift: tale.gift[k] = roundi(gift[k] * more); res[k] += tale.gift[k]
	tales.push_front(tale); if tales.size() > 6: tales.pop_back()
	landed_boat.emit(tale); _friends(); _after()
func _like(who: String, k: String) -> bool:
	if k in folk[who].likes: return false
	folk[who].likes.append(k); return true
func _friends() -> void:
	for who in folk: if folk[who].step == 1 and folk[who].likes.size() >= Defs.HEARTS: folk[who].step = 2; friends.emit(who, 2)
func loves(k: String) -> bool: # is this in the village for a guest to find?
	var n := 0; var wet := func(o: Dictionary, far: int): return tiles(o.x - far, o.y - far, o.w + far * 2, o.d + far * 2).any(func(q): return is_water(q.x, q.y))
	var some := func(l: Array) -> int: return b.values().filter(func(o): return o.type in l and active(o)).size()
	var small := func(l: Array) -> int: return deco.values().filter(func(d): return d.type in l).size()
	match k:
		"bridge":
			for i in M * M: if road[i] and land.water[i]: n += 1
			return n >= 4
		"bench": return b.values().filter(func(o): return o.type == "bench" and wet.call(o, 1)).size() >= 2
		"lights": return b.values().filter(func(o): return o.type == "bench").size() >= 6
		"fish": return some.call(["fishing", "piekitchen", "harbour"]) > 0
		"music": return b.values().any(func(o): return counts_as(o, "tavern") and active(o))
		"flowers": return b.values().filter(func(o): return counts_as(o, "garden") and wet.call(o, 2)).size() >= 2
		"trees": return near_trees() >= 18
		"greens": return b.values().filter(func(o): return o.type == "house" and o.garden).size() >= 3
		"beds": return b.values().filter(func(o): return counts_as(o, "garden")).size() >= 6
		"soft": return small.call(["lamp", "moonlamp", "lanterntree", "mushroomlamp", "crystals"]) + b.values().filter(func(o): return o.type == "bench").size() >= 6
		"hedges": return small.call(["hedge", "flowerarch"]) >= 6 or some.call(["rosefountain"]) > 0
		"birds": return small.call(["birdbath"]) > 0
		"calm": return happy >= 80
		"square": lane(0, 0); return _lanes.count(2) >= 9 or some.call(["townsquare"]) > 0
		"tall": return b.values().filter(func(o): return o.type == "house" and o.lv >= 3).size() >= 3
		"ovens": return some.call(["bakery", "bakershouse", "millbakery", "piekitchen", "gingerbread"]) >= 2
		"stone": return some.call(["quarry", "stonecutter", "sculptor"]) > 0
		"feast": return feasts > 0 and played - last_feast < Defs.DAY_SECONDS * 4
		"statue": return small.call(["fox", "sundial", "birdbath"]) > 0
		"proud": return rank >= 2
	return happy >= 75
var trees := Callable() # who stands where: only the picture knows, so the view tells us
func near_trees() -> int: # trees close to homes
	if not trees.is_valid(): return 0
	var seen_ := {}
	for o in b.values(): if o.type == "house": for q in tiles(o.x - 3, o.y - 3, o.w + 6, o.d + 6): if inside(q.x, q.y) and not seen_.has(q) and bare[q.y * M + q.x] == 0 and bld[q.y * M + q.x] == 0 and trees.call(q.x, q.y) == "tree": seen_[q] = true
	return seen_.size()
func _visitor() -> String: # one guest every evening, and they take turns
	var l := folk.keys().filter(func(k): return folk[k].step == 1); if l.is_empty(): return ""
	return l[(l.find(heard.get("who", "")) + 1) % l.size()]
func _guest() -> void: # comes in the evening, says what they liked and what they missed, and leaves before midnight
	if guest.is_empty():
		if clock <= .66 or clock >= .70 or the("port").is_empty() or not active(the("port")) or heard.get("day", -1) == int(played / Defs.DAY_SECONDS + .3): return
		var next_ := _visitor(); if next_ != "": guest = {"who": next_, "said": 0, "came": played}; heard.day = int(played / Defs.DAY_SECONDS + .3); heard.who = next_; visit.emit(true)
		return
	if clock > .95 or clock < .6: guest = {}; visit.emit(false); return
	if folk[guest.who].step != 1 or guest.said > 2 or played < guest.came + 40 + 28 * guest.said: return
	var L: Dictionary = Defs.LIKES[guest.who]; var likes_: Array = folk[guest.who].likes; guest.said += 1; var new := L.keys().filter(func(k): return not k in likes_); var good := new.filter(loves); var not_yet := new.filter(func(k): return not loves(k))
	if guest.said < 3 and not good.is_empty(): _like(guest.who, good[0]); guest.line = L[good[0]][0]; praised.emit(guest.line, true)
	elif not not_yet.is_empty(): guest.line = L[not_yet[(int(played / 60) + guest.said) % not_yet.size()]][1]; praised.emit(guest.line, false)
	_friends()
func here(who: String) -> bool: return folk[who].step == 3 and not the(Defs.FOLKS[who].embassy).is_empty() and active(the(Defs.FOLKS[who].embassy)) # they live here, and people can walk to them
func garden_food() -> float: # what the gardens grow since the forest people showed them how
	if not here("forest"): return 0.0
	var n := 0.0
	for o in b.values(): n += (Homes.garden(o.shape, o.turn).size() * Defs.PER.home if o.garden else 0.0) if o.type == "house" else (Defs.PER.garden if counts_as(o, "garden") else 0.0)
	return n
# ---- lucky acorns
func why_not_shelf(i: int) -> String:
	var q: Array = Defs.SHELF[i]; var cost: int = Defs.DECO[q[0]].acorns if q[1] == "deco" else q[2]
	if q[1] != "deco" and q[0] in skins: return "It is yours"
	return "" if acorns >= cost else "%d more acorn%s" % [cost - acorns, "" if cost - acorns == 1 else "s"]
func take_shelf(i: int) -> bool:
	if why_not_shelf(i) != "": return false
	var q: Array = Defs.SHELF[i]
	if q[1] == "deco": acorns -= Defs.DECO[q[0]].acorns; own[q[0]] = own.get(q[0], 0) + 1
	else: acorns -= q[2]; skins.append(q[0])
	_after(); return true
func may_paint(i: int) -> bool: return not Defs.ROOF_SKINS.has(i) or Defs.ROOF_SKINS[i] in skins
func paint(o: Dictionary, i: int) -> bool: # another colour for the roof, free, as often as you like
	if o.type != "house" or not may_paint(i) or o["var"] == i: return false
	o["var"] = i; grew.emit(o); return true
# ---- the tavern table
func may_play(who: String) -> bool: return not Roofs.PEOPLE[who].has("folk") or folk[Roofs.PEOPLE[who].folk].step >= 2
func my_helpers() -> Array: return Roofs.HELPERS.keys().filter(func(k): return b.values().any(func(o): return o.type in Roofs.HELPERS[k].of and active(o)))
func stake(who: String, bet: int) -> bool: # your gold goes into the bowl
	if not may_play(who) or bet > Roofs.PEOPLE[who].bet or res.gold < bet: return false
	res.gold -= bet; var q: Array = games.get(who, [0, 0]); games[who] = [q[0] + 1, q[1]]; _after(); return true
func played_roofs(who: String, bet: int, won: bool) -> Dictionary: # the bowl is yours, or it is not. Acorns are never lost
	if not won: return {"gold": 0, "acorns": 0, "first": false}
	var first: bool = games[who][1] == 0; games[who][1] += 1; var n: int = Roofs.PEOPLE[who].acorns + (3 if first else 0); acorns += n; res.gold += bet * 2; _after(); return {"gold": bet * 2, "acorns": n, "first": first}
# ---- wonders
func day() -> int: return int(played / Defs.DAY_SECONDS + .08) # a new one begins with the sunrise
func wonder(k: String) -> bool: return the(k).get("lv", 0) == 3
func dreams() -> Array: return Defs.WONDERS.keys().filter(func(k): return folk[Defs.B[k].folk].step == 3 and not wonder(k)) if rank >= 3 else [] # what the safe can save for
func why_no_wonder(k: String) -> String: # the next step of it, or the first
	if rank < 3: return "Wonders need a City Hall"
	if folk[Defs.B[k].folk].step < 3: return "%s bring the plans once they live here" % Defs.FOLKS[Defs.B[k].folk].name
	var o := the(k); var at: int = o.get("lv", 0)
	if at >= 3: return "It is finished"
	if at and o.day == day(): return "The builders sleep until tomorrow morning"
	var gone: int = Defs.TREASURE[at] - treasure[Defs.B[k].folk]; var what: Array = Defs.TREASURES[Defs.B[k].folk]
	if gone > 0: return "You need %d more %s. %s" % [gone, what[1].to_lower().trim_suffix("s") if gone == 1 else what[1].to_lower(), what[2].trim_suffix(".")]
	return safe_lacks(Defs.WONDERS[k].steps[at])
func grow_wonder(k: String) -> bool:
	var o := the(k); if o.is_empty() or why_no_wonder(k) != "": return false
	pay_safe(Defs.WONDERS[k].steps[o.lv]); treasure[Defs.B[k].folk] -= Defs.TREASURE[o.lv]; o.lv += 1; o.day = day(); grew.emit(o)
	if o.lv == 3: wondered.emit(k)
	_after(); return true
func pay_safe(c: Dictionary) -> void: for k in c: safe[k] -= c[k]
func to_give(k: String) -> Dictionary: # what you could add to the safe from your own things
	var c := {}; var at: int = the(k).get("lv", 0); if at >= 3: return c
	for q in Defs.WONDERS[k].steps[at]: var n := mini(ceili(Defs.WONDERS[k].steps[at][q] - safe[q]), int(res[q])); if n > 0: c[q] = n
	return c
func give(k: String) -> void: var c := to_give(k); pay(c); into_safe(c); _after()
func _stars() -> void: # a star falls every night
	if clock > .10 or clock < .02 or last_star == day() or not wonder("startower"): return
	last_star = day(); var q: Array = Defs.STARS[(last_star * 3 + seed) % Defs.STARS.size()]; res[q[0]] += q[1]; starfall.emit(q[0], q[1])
func set_keep(k: String, n: int) -> void: keep[k] = n; changed.emit()
func _trade(f: float) -> void: # the river people take what lies above what you want to keep
	sold.clear(); if not here("river"): return
	var most := Defs.TRADE; for o in b.values(): if active(o) and stat(o, "trade") > 0: most = Defs.TRADE * stat(o, "trade"); break
	for k in Defs.PRICES:
		if keep[k] < 0: continue
		var n := clampf(res[k] - keep[k], 0, most * f); if n <= 0: continue
		res[k] -= n; res.gold += n * Defs.PRICES[k]; sold[k] = n / f; used[k] += n / f; made.gold += n / f * Defs.PRICES[k]
func story_cost(o: Dictionary) -> Dictionary: # for every square that rises
	var c := {}; var n := Homes.grows(o, o.lv + 1)
	for k in Defs.STORY[o.lv + 1].cost: c[k] = Defs.STORY[o.lv + 1].cost[k] * n
	return c
func why_no_story(o: Dictionary) -> String:
	if o.lv >= 4: return "Four stories is as high as it can be"
	if o.has("todo"): return "The builders are still busy with this house"
	if Blocks.locked(self, o) != "": return Blocks.locked(self, o) + ", so it keeps its height"
	if o.has("floor"): return "Take its floor away first"
	if lofts and not Blocks.head_room(self, house_tiles(o), o.lv + 3): return "Something hangs above it"
	if o.lv > rank: return "It needs a %s first" % Defs.RANKS[o.lv].hall
	var t: String = Defs.STORY[o.lv + 1].near
	if not near(o, t): return "It needs a %s nearby" % Defs.B[t].name
	if o.lv == 2 and (res.bread < 5 or not bread_ok): return "The people want bread first"
	return missing(story_cost(o))
func add_story(o: Dictionary) -> bool:
	if why_no_story(o) != "": return false
	pay(story_cost(o)); o.lv += 1; grew.emit(o); _after(); return true
func why_no_drop(o: Dictionary) -> String: return "The builders are still busy with this house" if o.has("todo") else (Blocks.locked(self, o) if Blocks.locked(self, o) != "" else ("Take its floor away first" if o.has("floor") else ("It hangs over a street or a canal" if o.get("arch", []).size() and o.lv <= o.clear + 1 else "")))
func take_story(o: Dictionary) -> bool:
	if o.lv < 2 or why_no_drop(o) != "": return false
	o.lv -= 1; give_back(story_cost(o), o); pop = mini(pop, homes().room); grew.emit(o); _after(); return true
func garden_cost(o: Dictionary) -> Dictionary:
	var c := {}
	for k in Defs.GARDEN: c[k] = Defs.GARDEN[k] * Homes.garden(o.shape, o.turn).size()
	return c
func why_no_garden(o: Dictionary) -> String:
	for q in garden_tiles(o):
		if not inside(q.x, q.y) or soaked(q.x, q.y): return "There is water in the corner"
		if road[q.y * M + q.x] or bld[q.y * M + q.x]: return "Something stands in the corner"
	return missing(garden_cost(o))
func plant_garden(o: Dictionary) -> bool:
	if o.garden or Homes.garden(o.shape, o.turn).is_empty() or why_no_garden(o) != "": return false
	pay(garden_cost(o)); o.garden = true; _stand(o); grew.emit(o); _after(); return true
func road_cost(x: int, y: int) -> Dictionary: return {"gold": 10, "wood": 4} if soaked(x, y) else {"gold": 2}
func can_road(x: int, y: int, way := 3) -> bool: return owns(x, y) and road[y * M + x] == 0 and (bld[y * M + x] == 0 or Blocks.why_no_gate(self, Vector2i(x, y)) == "") and not wharf.has(Vector2i(x, y)) and (canal[y * M + x] == 0 or Canals.can_bridge(self, x, y, way))
func build_roads(l: Array, ways := {}) -> int:
	var done := []
	for q in l:
		if not can_road(q.x, q.y, ways.get(q, 3)) or not has_all(road_cost(q.x, q.y)): continue
		pay(road_cost(q.x, q.y)); if bld[q.y * M + q.x]: Blocks.open_gate(self, q)
		road[q.y * M + q.x] = 1; bare[q.y * M + q.x] = 1; done.append(q)
	Canals.changed(self)
	Blocks.gate_done(self); _gated = {}
	if done.size(): roads.emit(done); _look_at_roads(); _after()
	return done.size()
func can_clear(x: int, y: int, wild: Callable) -> bool: return owns(x, y) and (road[y * M + x] == 1 or canal[y * M + x] == 1 or bld[y * M + x] == 0 and bare[y * M + x] == 0 and wild.call(x, y) != "")
func clear(l: Array, wild: Callable, ways := {}) -> int:
	var done := []; var r := []; var wet := []
	for q in l:
		if not can_clear(q.x, q.y, wild): continue
		if canal[q.y * M + q.x] and (road[q.y * M + q.x] == 0 or ways.get(q, 0) == (2 if Canals.over(self, q.x, q.y) else 1)): Canals.fill_in(self, q.x, q.y); wet.append(q) # along the canal the water goes, across it only the bridge
		elif road[q.y * M + q.x]: Blocks.drop_stair(self, q); road[q.y * M + q.x] = 0; r.append(q)
		else:
			var w: String = wild.call(q.x, q.y); bare[q.y * M + q.x] = 1
			if w == "tree": res.wood += 2
			elif w == "rock": res.stone += 2
		done.append(q)
	Canals.changed(self)
	if r.size(): roads.emit(r)
	if wet.size(): canals.emit(wet)
	for q in done: if bld[q.y * M + q.x] and road[q.y * M + q.x] == 0 and canal[q.y * M + q.x] == 0: Blocks.shut(self, b[bld[q.y * M + q.x]], q)
	if done.size(): cleared.emit(done); _after()
	return done.size()
# ---- roads that join: two wide make a main street, three wide make a paved square
var _lanes := PackedByteArray(); var _lanes_old := true
func lane(x: int, y: int) -> int: # 0 a path, 1 a main street, 2 a square
	if _lanes_old:
		_lanes_old = false; _lanes.resize(ALL); _lanes.fill(0); var on := func(i: int, j: int) -> bool: return is_road(i, j) and not soaked(i, j) and not _on_steps.has(Vector2i(i, j)) and bld[j * M + i] == 0
		var at0 := road.find(1)
		while at0 >= 0:
			var x0 := at0 % M; var y0 := at0 / M; at0 = road.find(1, at0 + 1)
			if not on.call(x0, y0): continue
			for z in [[2, 3, 1], [3, 2, 1], [3, 3, 2]]:
				var all := true
				for j in z[1]: for i in z[0]: if all and not on.call(x0 + i, y0 + j): all = false
				if all: for j in z[1]: for i in z[0]: var k: int = (y0 + j) * M + x0 + i; _lanes[k] = maxi(_lanes[k], z[2])
	return _lanes[y * M + x] if inside(x, y) else 0
func square_at(q: Vector2i) -> Array: # every tile of the square this one belongs to
	if lane(q.x, q.y) != 2: return []
	var out := {q: true}; var line := [q]
	while not line.is_empty():
		var a: Vector2i = line.pop_back()
		for t in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]: if lane(a.x + t.x, a.y + t.y) == 2 and not out.has(a + t): out[a + t] = true; line.append(a + t)
	return out.keys()
func _look_at_roads() -> void: # the first time, somebody notices
	lane(0, 0)
	for k in [1, 2]: if not seen.has("lane%d" % k) and _lanes.has(k): seen["lane%d" % k] = true; widened.emit(k)
# ---- decorations: they stand where you put them, not on squares
func deco_open(k: String) -> bool: # a wish brings the plan for what it asks for
	if not step or Defs.DECO[k].has("rare") or phase >= Defs.DECO[k].phase: return true
	for q in book: if book[q] == 1 and stage(q) in ["asks", "helping"] and Defs.RECIPES[q].wants.any(func(w): return w[0] == k): return true
	return false
func deco_price(k: String) -> Dictionary: # one more of the same costs a little more
	var c := {}; var n := 0
	for d in deco.values(): n += int(d.type == k)
	for q in Defs.DECO[k].cost: c[q] = ceili(Defs.DECO[k].cost[q] * pow(1 + Defs.DECO_RISE, n))
	return c
func why_no_deco(k: String) -> String:
	if Defs.DECO[k].has("rare"): return "" if own.get(k, 0) > 0 else "You have none of these left"
	if not deco_open(k): return "Opens with your " + Defs.PHASES[Defs.DECO[k].phase].name
	return missing(deco_price(k))
static func deco_tile(d: Dictionary) -> Vector2i: return Vector2i(floori(d.x + Defs.MID), floori(d.z + Defs.MID) + int(d.get("up", 0)) * Blocks.PITCH) # up: on which band it stands
func deco_fits(d: Dictionary) -> bool: # whether a building is in the way, only the picture knows
	var q := deco_tile(d); if absf(d.x) > Defs.MID - .2 or absf(d.z) > Defs.MID - .2 or not owns(q.x, q.y) or d.get("up", 0) == 0 and land.at(land.d, d.x, d.z) < .06 or is_canal(q.x, q.y) or is_water(q.x, q.y) and is_road(q.x, q.y) or _on_steps.has(q) or bld[q.y * M + q.x] and road[q.y * M + q.x]: return false
	for o in deco.values(): if o.id != d.get("id", 0) and o.get("up", 0) == d.get("up", 0) and Vector2(o.x - d.x, o.z - d.z).length_squared() < .0081: return false
	return true
func put_deco(d: Dictionary) -> Dictionary:
	if why_no_deco(d.type) != "" or not deco_fits(d): return {}
	var cost := {} if Defs.DECO[d.type].has("rare") else deco_price(d.type)
	if Defs.DECO[d.type].has("rare"): own[d.type] -= 1
	else: pay(cost)
	if not deco.values().any(func(q): return q.type == d.type): cheer("Something new to look at", 3)
	var n := {"id": next_deco, "type": d.type, "x": snappedf(d.x, .001), "z": snappedf(d.z, .001), "rot": snappedf(d.rot, .001), "cost": cost, "up": int(d.get("up", 0))}; next_deco += 1; deco[n.id] = n; _count_deco(); decorated.emit(n, true); _after(); return n
func move_deco(id: int, to: Dictionary) -> bool:
	var d: Dictionary = deco[id]; var t := {"id": id, "type": d.type, "x": snappedf(to.x, .001), "z": snappedf(to.z, .001), "rot": snappedf(to.rot, .001), "cost": d.get("cost", {}), "up": int(to.get("up", 0))}; if not deco_fits(t): return false
	decorated.emit(d, false); deco[id] = t; _count_deco(); decorated.emit(t, true); _after(); return true
func take_deco(id: int) -> void: # you always get back what you paid
	var d: Dictionary = deco[id]; deco.erase(id)
	if Defs.DECO[d.type].has("rare"): own[d.type] = own.get(d.type, 0) + 1
	else: for k in d.get("cost", {}): res[k] += d.cost[k]
	_count_deco(); decorated.emit(d, false); _after()
var _in_way := {}; var _pretty := 0.0
func _count_deco() -> void: # different things count, a hundred flower pots hardly do
	var kinds := {}; _in_way = {}
	for d in deco.values():
		kinds[d.type] = true
		if Defs.DECO[d.type].get("big", false): _in_way[deco_tile(d)] = true
	_pretty = kinds.size() * 1.2 + minf(8.0, deco.size() * .1)
func kinds_near(l: Array, far := 4.5) -> int: # different decorations around these tiles; benches and gardens count too
	var kinds := {}
	for d in deco.values(): if not kinds.has(d.type) and l.any(func(q): return absf(q.x - Defs.MID + .5 - d.x) < far and absf((q.y & 127) - Defs.MID + .5 - d.z) < far): kinds[d.type] = true
	for o in b.values(): if o.type in ["bench", "garden"] and not kinds.has(o.type) and l.any(func(q): return absf(q.x - o.x) < far and absi((q.y & 127) - (o.y & 127)) < far): kinds[o.type] = true
	return kinds.size()
# ---- evening festivals
func stars(l: Array) -> int: var n := kinds_near(l); return 0 if l.is_empty() else (3 if n >= Defs.PRETTY[2] else (2 if n >= Defs.PRETTY[1] else 1))
func why_no_feast(k: String) -> String:
	if rank < 1: return "Your village needs its hall first"
	if not feast.is_empty(): return "A festival is planned already"
	if played - last_feast < Defs.DAY_SECONDS * .9: return "Everybody needs a day of rest first"
	return missing(Defs.FEASTS[k].cost)
func plan_feast(k: String, at: Vector2i) -> bool:
	if why_no_feast(k) != "" or square_at(at).is_empty(): return false
	pay(Defs.FEASTS[k].cost); feast = {"kind": k, "x": at.x, "y": at.y, "on": false}; _after(); return true
func _feasts() -> void:
	if feast.is_empty(): return
	var l := square_at(Vector2i(feast.x, feast.y))
	if not feast.on:
		if clock > .69 and clock < .76: feast.on = true; feasting.emit(true)
		return
	if clock > .68 and clock < .90: return
	var k: String = feast.kind; var n := maxi(1, stars(l)); var prize := ""; var gold := 35 * n + mini(120, pop / 2) * n / 3; if wonder("moonfountain"): gold *= 2
	feast = {}; feasts += 1; if n == 3: seen.grand = seen.get("grand", 0) + 1
	last_feast = played; last_stars = n; res.gold += gold
	if n == 3 and not k in prizes: prizes.append(k); prize = Defs.FEASTS[k].prize; own[prize] = own.get(prize, 0) + 1
	feasting.emit(false); feasted.emit(k, n, prize, gold)
# ---- the merchant
func _merchant() -> void:
	var p := the("port"); var ok := not p.is_empty() and active(p)
	if shop.is_empty():
		if ok and clock > .20 and clock < .27 and played - last_shop > Defs.DAY_SECONDS * 1.5: _open_shop()
	elif not ok or clock > .60 or clock < .2: shop = {}; last_shop = played; merchant.emit(false)
func _open_shop() -> void:
	var r := RandomNumberGenerator.new(); r.seed = seed * 7 + int(played); var l := Defs.RARE.duplicate(); var out := []; var have := {}
	for d in deco.values(): have[d.type] = true
	for i in range(l.size() - 1, 0, -1): var j := r.randi() % (i + 1); var t: String = l[i]; l[i] = l[j]; l[j] = t
	l.sort_custom(func(a, c): return int(have.has(a) or own.get(a, 0) > 0) < int(have.has(c) or own.get(c, 0) > 0)) # first what you don't have yet
	for k in l.slice(0, 3): out.append({"what": k, "price": roundi(Defs.DECO[k].rare * r.randf_range(.85, 1.15) / 5) * 5, "sold": false})
	out.append({"what": "box", "price": Defs.BOX, "sold": false}); shop = {"offers": out, "came": played}; merchant.emit(true)
func buy(i: int) -> bool:
	if shop.is_empty() or shop.offers[i].sold or res.gold < shop.offers[i].price: return false
	var o: Dictionary = shop.offers[i]; o.sold = true; res.gold -= o.price; var what: String = o.what; var text := ""
	if what == "box":
		var r := RandomNumberGenerator.new(); r.seed = seed * 13 + int(played) + feasts; var x := r.randf()
		if x < .45: var g: Array = [["wood", 150], ["stone", 120], ["planks", 70], ["gold", 130], ["bread", 100]][r.randi() % 5]; res[g[0]] += g[1]; what = g[0]; text = "In the box: %d %s!" % [g[1], g[0]]
		elif x < .72: what = Defs.RARE[r.randi() % 5]; own[what] = own.get(what, 0) + 1; text = "In the box: %s! What luck!" % Defs.a(Defs.DECO[what].name)
		else: what = "boot"; own.boot = own.get("boot", 0) + 1; text = "In the box: an old boot. Well, flowers will like it."
	else: own[what] = own.get(what, 0) + 1; text = "The %s is yours. You find it under Decorate." % Defs.DECO[what].name
	bought.emit(what, text); _after(); return true
# ---- what a building has around it
var _roadside := {} # what stands on a road, remembered until something changes
func _beside(o: Dictionary, by_: Callable) -> bool: return around(ground(o)).any(func(q): return by_.call(q.x, q.y)) or Blocks.through(self, o, by_)
func on_road(o: Dictionary) -> bool:
	if not b.has(o.get("id", 0)) or not is_same(b[o.id], o): return _beside(o, is_road)
	if not _roadside.has(o.id): _roadside[o.id] = _beside(o, is_road)
	return _roadside[o.id]
var _canalside := {} # and what stands on a canal
func on_canal(o: Dictionary) -> bool:
	if dug.is_empty(): return false
	if not b.has(o.get("id", 0)) or not is_same(b[o.id], o): return _beside(o, is_canal)
	if not _canalside.has(o.id): _canalside[o.id] = _beside(o, is_canal)
	return _canalside[o.id]
func connected(o: Dictionary) -> bool: return on_road(o) or on_canal(o) # the one rule: without either of them it stops at once
func active(o: Dictionary) -> bool: return mine[Land.piece(o.x, o.y)] == 3 if Defs.B[o.type].cat == "land" else not Defs.B[o.type].road or connected(o)
func near(o: Dictionary, t: String) -> bool:
	for a in b.values(): if counts_as(a, t) and active(a) and gap(a, o) <= stat(a, "reach"): return true
	return false
func room(o: Dictionary) -> int: return Homes.beds(o) if o.type == "house" else int(Defs.B[o.type].get("people", 0))
func pays(o: Dictionary) -> float:
	if o.type != "house": return Defs.HOME_TAX[2]
	return (Defs.HOME_TAX[o.lv] if bread_ok else Defs.HOME_TAX[1]) + (Defs.GARDEN_TAX if o.garden else 0.0) # each villager, each minute
func homes() -> Dictionary:
	var all := 0; var fine := 0; var high := 0
	for o in b.values():
		if room(o) > 0 and active(o):
			all += room(o)
			if o.type != "house" or o.lv > 1: fine += room(o); high += 1
	return {"room": all, "fine": fine, "houses": high}
# ---- people and work
var _rev := 0; var _staff := {}; var _staff_at := ""
func staff() -> Dictionary: # who works where: worked out once, until something changes
	var now := "%s %d %d %d" % [played, pop, _rev, b.size()]; if now == _staff_at: return _staff
	_staff = _staff_new(); _staff_at = now; return _staff
func _staff_new() -> Dictionary:
	var l := b.values().filter(func(o): return Defs.B[o.type].get("workers", 0) > 0 and active(o)); l.sort_custom(func(p, q): var i: int = Defs.B[p.type].job; var j: int = Defs.B[q.type].job; return i < j if i != j else p.id < q.id); var left := pop; var out := {}
	for o in l: var n := mini(left, Defs.B[o.type].workers); left -= n; out[o.id] = n
	return out
func jobs() -> int:
	var n := 0
	for o in b.values(): if active(o): n += Defs.B[o.type].get("workers", 0)
	return n
func busy() -> float: # who works brings home enough for the family: 1 when everybody has somebody who works
	if pop == 0: return 1.0
	var n := 0; var st := staff()
	for i in st: n += st[i]
	for o in b.values(): if o.type != "house" and Defs.B[o.type].has("people") and active(o): n += Defs.B[o.type].people
	return minf(1.0, n * Defs.FAMILY / pop)
func care(o: Dictionary) -> float: # people get used to nice places: they need a little love now and then
	return 1.0 if law("care") else 1.0 - Defs.USED_TO[2] * smoothstep(Defs.USED_TO[0], Defs.USED_TO[1], played - o.get("cared", o.born))
func _tidy() -> float: return 1.0 if law("care") else 1.0 - Defs.USED_TO[2] * smoothstep(Defs.USED_TO[0], Defs.USED_TO[1], played - tidy)
func worn() -> float: # 0 everything is as good as new, 1 nobody looks any more
	var all := _pretty; var lost := _pretty * (1 - _tidy())
	for o in b.values(): var j := stat(o, "joy"); if j > 0: all += j; lost += j * (1 - care(o))
	return lost / all / Defs.USED_TO[2] if all > 0 else 0.0
func care_cost() -> Dictionary:
	var n := _pretty * (1 - _tidy())
	for o in b.values(): n += stat(o, "joy") * (1 - care(o))
	n *= 1 + pop / 120.0; return {"gold": ceili(n), "wood": ceili(n * .4)}
func look_after() -> bool: # sweep, paint, and new flowers everywhere
	var c := care_cost(); if worn() < .05 or missing(c) != "": return false
	pay(c); tidy = played; for o in b.values(): o.cared = played
	_after(); return true
func may_sell() -> bool: return count("market") > 0 or here("river")
func sell(k: String, n: int) -> int: # what you have too much of, for a little gold
	if not may_sell() or not Defs.PRICES.has(k): return 0
	n = mini(n, int(res[k])); res[k] -= n; res.gold += n * Defs.PRICES[k]; _after(); return roundi(n * Defs.PRICES[k])
func running() -> float:
	var n := 0.0
	for o in b.values(): n += Defs.B[o.type].get("keep", 0.0)
	return n * (.85 if has_find("ponies") else 1.0) * clampf(pop / 90.0, .12, 1.0) * (Defs.CHEAPER if here("mountain") else 1.0) + (pop * .1 if law("care") else 0.0)
func market_bonus() -> float: # the best three markets count
	var l := []; var n := 0.0
	for o in b.values(): if stat(o, "tax") > 0 and active(o): l.append(stat(o, "tax"))
	l.sort()
	for v in l.slice(-3): n += v
	return n
func taxes() -> float: # every villager pays by the home they live in, when somebody in the family has work
	var all := homes().room as int; var t := 0.0
	if all == 0: return 0.0
	for o in b.values(): if active(o): t += room(o) * pays(o)
	return t * pop / all * busy() * (1 + market_bonus()) * (.5 + happy / 120.0) * (.85 if law("fair") else 1.0) * (.9 if law("fields") else 1.0)
func joy_parts() -> Array:
	var joy := 0.0
	for o in b.values(): if active(o): joy += stat(o, "joy") * care(o)
	lane(0, 0); joy += _pretty * _tidy() + minf(6, _lanes.count(1) * .25) + minf(9, _lanes.count(2) * .4) + minf(12, dug.size() * .25)
	var l := [["Just living here", Defs.LIVING[phase] if step else 30], ["Nice places", roundi(44 * minf(1, joy / (6 + pop * .36)))]]
	if pop > 3: var w := busy(); l.append(["Every family has work", 5] if w >= 1 else ["Some families have no work", -ceili(14 * (1 - w))])
	if played - last_feast < Defs.DAY_SECONDS and last_stars: l.append(["Everybody talks about the festival", maxi(1, roundi((5 + last_stars * 4) * (1 - (played - last_feast) / Defs.DAY_SECONDS)))])
	var news := 0.0; var best := ""; var top := 0.0 # all the good news together, and the best of it by name
	for q in glad: if q[2] > played: var x: float = q[1] * (q[2] - played) / q[3]; news += x; if x > top: top = x; best = q[0]
	if news >= .5: l.append(["Good news: " + best.left(1).to_lower() + best.substr(1), roundi(minf(news, 12))])
	if smiles(): l.append(["The places behind the clouds", smiles()])
	if parties(): l.append(["An evening under the lanterns" if clock > .5 else "A morning at the Tea Garden", parties()])
	if wonder("elder"): l.append(["The Elder Tree blooms", 12])
	if law("hearths") and res.wood > 40: l.append(["Warm hearths", 8])
	if law("fair"): l.append(["Gentle taxes", 10])
	if law("crafts"): l.append(["Long workshop days", -6])
	if hungry: l.append(["Not enough food", -15])
	if broke: l.append(["Some workshops rest, there is no gold for wages", -10])
	if bread_ok and homes().fine > 0: l.append(["Fresh bread every morning", 8])
	return l
func say(t: String, good := false, key := "", wait := 60.0) -> void:
	if key != "": if _quiet.get(key, -999.0) + wait > played: return
	if key != "": _quiet[key] = played
	said.emit(t, good)
func update(dt: float) -> void: # dt is already times the speed
	Blocks.work(self, dt); clock = fmod(clock + dt / Defs.DAY_SECONDS, 1.0); played += dt; _a += dt
	while _a >= 5.0: _a -= 5.0; tick()
func tick() -> void:
	var f := 1 / 12.0; var st := staff(); var slow := .5 if broke else 1.0; var before := broke
	for k in Defs.RES: made[k] = 0.0; used[k] = 0.0
	var had := res.duplicate(); work.clear(); var order := [] # wheat before flour before bread, so it can all happen on the same morning
	for t in Defs.B: if Defs.B[t].has("makes"): for o in b.values(): if o.type == t: order.append(o)
	for o in order:
		var t: Dictionary = Defs.B[o.type]
		var w: float = (1.2 if (t.job in [2, 3] and law("crafts")) or (t.job in [0, 1] and law("fields")) else 1.0) * (st.get(o.id, 0) / float(t.workers) if t.has("workers") else (1.0 if active(o) else 0.0)) * (slow if t.job > 1 else 1.0); var why := "" if active(o) else "road"; var more := 1.0 + Efforts.bonus(self, o)
		if why == "" and w <= 0: why = "people"
		for k in t.get("uses", {}): var need: float = t.uses[k] * w * f; var left: float = maxf(0, res[k] - (40.0 if k in ["wood", "planks"] else 0.0)); if need > left: w *= left / need; if left < .5: why = k
		for k in t.get("uses", {}): res[k] -= t.uses[k] * w * f; used[k] += t.uses[k] * w
		if t.cat == "land": more *= more_people()
		for k in t.makes: res[k] += t.makes[k] * w * f * more; made[k] += t.makes[k] * w * more
		work[o.id] = {"w": w, "why": why}
	_dare()
	var green := garden_food(); res.food += green * f; made.food += green
	var H := homes(); var bn: float = pop * (H.fine / float(maxi(1, H.room))) * Defs.BREAD_EACH; bread_ok = res.bread >= bn * f; var eatb := minf(res.bread, bn * f); res.bread -= eatb; used.bread += eatb / f
	var part := Defs.TENTH * (2.0 if law("saving") else 1.0) if rank < 4 or not dreams().is_empty() else 0.0 # a palace has all it needs, until it dreams of a wonder
	if law("hearths") and res.wood > 40: var burn := minf(res.wood - 40, pop * .12 * f); res.wood -= burn; used.wood += burn / f
	for k in Defs.TITHE: var give: float = minf(made[k] * part, maxf(0, res[k]) / f); res[k] -= give * f; safe[k] += give * f; made[k] -= give
	var tax := taxes(); var run := running(); broke = (broke and res.gold < 60) or res.gold + (tax * (1 - part) + made.gold - run) * f < 0
	if broke: part = 0.0; run = minf(run, (tax + made.gold) * .82) # some workshops rest, so there is always a way out
	safe.gold += tax * part * f; tax *= 1 - part; res.gold += (tax - run) * f; made.gold += tax; used.gold = run; _trade(f)
	_stores(had)
	if not trip.is_empty() and trip.fork >= 0 and not trip.asked and played > lerpf(trip.from, trip.back, .4): trip.asked = true; letter.emit()
	if not trip.is_empty() and played >= trip.back: _come_home()
	_guest(); _merchant(); _feasts(); _stars(); Efforts.tick(self)
	res.gold = maxf(0, res.gold)
	if broke: say("There is not enough gold for all the wages, so some workshops rest until you have 60 gold again. More homes bring more taxes.", false, "broke", 120)
	var eat: float = pop * Defs.EAT; used.food += eat; res.food -= eat * f
	if res.food < 0: var spare := minf(maxf(0, res.bread - bn), -res.food); res.bread -= spare; res.food += spare; used.bread += spare / f
	hungry = res.food < -.01; res.food = maxf(res.food, 0)
	if not bread_ok and H.fine > 0: say("Tall homes are out of bread, so they pay less.", false, "bread", 120)
	_scouts(); _g += 1
	if _g % 3 == 0: _slow_tick(H, eat)
	var sum := 0; for p in joy_parts(): sum += p[1]
	sum = clampi(sum, 0, 100); mood = move_toward(mood, sum, .6 if sum > mood else .3); _stories(); changed.emit()
func _stores(had: Dictionary) -> void: # what does not fit is not made. What you had before never gets less
	full.clear(); if before: return
	for k in res:
		var top := room_for(k)
		if res[k] >= top: res[k] = maxf(minf(had[k], res[k]), top); full[k] = true
	for k in ["wood", "stone", "planks"]: if full.has(k): say("Your stores are full of %s, so nobody makes more. A Barn gives you more room." % k, false, "full", 240); break
func _slow_tick(H: Dictionary, eat: float) -> void: # every 15 seconds
	pop = mini(pop, H.room); var spare: float = made.food - eat * 1.15 + res.food / 4.0
	_hunger = _hunger + 15 if hungry else 0.0; _sad = _sad + 15 if happy < 25 and pop > 6 else (0.0 if happy > 34 else _sad)
	if _sad >= 300: pop = maxi(6, pop - maxi(1, pop / 60)); say("People were unhappy for a long time, so some families are leaving. Look at the heart above to see what they miss.", false, "sad2", 90)
	elif _sad >= 45: say("People are unhappy. If that doesn't change, some families will leave. Look at the heart above to see what they miss.", false, "sad", 150)
	if hungry:
		if _hunger < 90: say("Your people are hungry! Build a Vegetable Farm or a Fishing Hut before families leave.", false, "hungry", 60)
		elif pop > 4: pop = maxi(4, pop - maxi(1, roundi((eat - made.food) * .1))); say("Not enough food for a long time, so some families left. Build a Vegetable Farm or a Fishing Hut.", false, "hunger", 60)
	elif pop < H.room and pop >= 8 and happy < 40: say("Nobody new moves in, because people here are not happy. Click the heart above to see what they miss.", false, "unhappy", 180)
	elif pop < H.room and (spare >= 1 or pop < 6): pop += clampi(roundi((H.room - pop) * .3 * (.5 + happy / 100.0)), 1, maxi(1, floori(spare)) if pop >= 6 else 6); pop = mini(pop, H.room)
	_after()
func _after() -> void:
	_rev += 1; if before: Review.fill(self)
	_look_around(); _news()
	for i in Defs.GOALS.size(): # in any order: nobody has to decorate or go to sea
		var q: Dictionary = Defs.GOALS[i]
		if q.id in done or not _goal_done(i): continue
		for k in q.gift: res[k] += q.gift[k]
		into_safe(Defs.GOAL_SAFE); done.append(q.id); goal = i; said.emit("Done! A gift of " + " and ".join(q.gift.keys().map(func(k): return "%d %s" % [q.gift[k], k])) + ".", true)
	_next_goal(); changed.emit()
func _next_goal() -> void: # the first open one after the last that was done, and then the ones you left behind
	for i in Defs.GOALS.size():
		var n := (goal + i) % Defs.GOALS.size()
		if not Defs.GOALS[n].id in done and Defs.GOALS[n].get("phase", 0) <= phase: goal = n; return # a kingdom has goals of its own
	goal = Defs.GOALS.size()
func _goal_done(i: int) -> bool:
	match Defs.GOALS[i].id:
		"road": return road_count() >= 4
		"join": return merges > 0
		"hall": return rank >= 1
		"six": return phase >= 1
		"hamlet": return phase >= 2
		"marketvillage": return phase >= 4
		"greattown": return phase >= 6
		"look": return not scout.is_empty() or range(16).any(func(j): return mine[j] > 0 and not Land.is_core(j))
		"land": return pieces() >= 1
		"lands": return pieces() >= 12
		"story": return homes().houses > 0
		"deco":
			var kinds := {}
			for d in deco.values(): kinds[d.type] = true
			return kinds.size() >= 3
		"bread": return have("bread") > 0
		"find": return not book.is_empty()
		"wide": return seen.has("lane1") or seen.has("lane2")
		"wish": return book.values().has(2)
		"town": return rank >= 2
		"feast": return feasts > 0
		"port": return trips > 0 or not trip.is_empty()
		"friends": return friend >= 2
		"forest", "mountain": return folk[Defs.GOALS[i].id].step >= 1 or trip.get("to", "") == Defs.GOALS[i].id
		"dice": return games.values().any(func(q): return q[1] > 0)
		"wonder": return Defs.WONDERS.keys().any(wonder)
		"city": return rank >= 3
		"kingdom": return rank >= 4
		"canals": return dug.size() >= 10
		"ring": return seen.has("ring")
		"bigroof": return have("great") > 0
		"empire": return phase >= 9
		"floor": return lofts > 0
		"upstairs": return not steps.is_empty()
		"skyhome": return b.values().any(func(o): return o.type == "house" and o.y >= M)
		"laterecipe": return book.keys().any(func(k): return Defs.B[k].has("phase"))
	return count(Defs.GOALS[i].id) >= 1
# ---- saving
func goal_steps() -> Array: # how far the next goal is: [picture, name, have, need]
	if goal >= Defs.GOALS.size(): return []
	var id: String = Defs.GOALS[goal].id; var out := []
	if Efforts.open(self, id): return [[Efforts.ALL[id].tool, Efforts.ALL[id].short, Efforts.have(self, id), Efforts.need(self, id)]]
	var way := {"six": 1, "hamlet": 2, "hall": 3, "marketvillage": 4, "town": 5, "greattown": 6, "city": 7, "kingdom": 8, "empire": 9}
	if step and way.has(id): return needs(way[id]).filter(func(q): return not q[0].begins_with("hall_"))
	if id in ["hall", "town", "city", "kingdom"]:
		var n: Dictionary = Defs.RANKS[{"hall": 1, "town": 2, "city": 3, "kingdom": 4}[id]]
		for k in n.safe: out.append([k, Defs.RES_NAMES[k], mini(int(safe[k]), n.safe[k]), n.safe[k]])
		if n.recipes: out.append(["book", "Recipes", mini(pages(), n.recipes), n.recipes])
	elif way.has(id): out = needs(way[id])
	return out
func pack() -> Dictionary: return {"v": 14, "decks": decks.keys().map(func(q): return [q.x, q.y, decks[q]]), "steps": steps, "plans": plans, "high": _high_roads(), "dug": dug, "old": land.old, "mine": Array(mine), "scout": scout, "tasks": tasks, "unseen": unseen, "known": known, "step": step, "phase": phase, "open": open, "glad": glad, "mood": mood, "tidy": tidy, "treasure": treasure, "acorns": acorns, "skins": skins, "dice": dice, "games": games, "folk": folk, "last_star": last_star, "done": done, "deco": deco.values(), "next_deco": next_deco, "own": own, "seen": seen, "feast": feast, "feasts": feasts, "last_feast": last_feast, "last_stars": last_stars, "prizes": prizes, "shop": shop, "last_shop": last_shop, "book": book, "quests": quests, "found": found, "safe": safe, "laws": laws, "due": hall_due, "trip": trip, "trips": trips, "tales": tales, "heard": heard, "guest": guest, "keep": keep, "seed": seed, "merges": merges, "road": Marshalls.raw_to_base64(road.slice(0, M * M)), "bare": Marshalls.raw_to_base64(bare.slice(0, M * M)), "b": b.values(), "next": next, "res": res, "pop": pop, "happy": happy, "rank": rank, "goal": goal, "clock": clock, "played": played, "rates": [made, used], "bread": bread_ok}.merged({"before": before} if before else {})
func _high_roads() -> Array: # the streets above the grass
	var l := []; var i := road.find(1, M * M)
	while i >= 0: l.append(i); i = road.find(1, i + 1)
	return l
static func _bigger(s: Dictionary, v: Village) -> void: # before 0.8 the map was only the middle: everything moves over by 24 tiles
	for k in ["road", "bare"]:
		var a: PackedByteArray = v.get(k); var out := PackedByteArray(); out.resize(M * M)
		for y in 48: for x in 48: out[(y + 24) * M + x + 24] = a[y * 48 + x]
		v.set(k, out)
	for o in s.b: o.x = int(o.x) + 24; o.y = int(o.y) + 24
	if not s.get("feast", {}).is_empty(): s.feast.x = int(s.feast.x) + 24; s.feast.y = int(s.feast.y) + 24
	for t in s.get("tasks", {}): for l in [s.tasks[t].spots, s.tasks[t].finds]: for q in l: q[0] = int(q[0]) + 24; q[1] = int(q[1]) + 24
static func unpack(s: Dictionary) -> Village:
	var small: bool = int(s.v) < 11; var v := Village.new(int(s.seed), small or s.get("old", false)); v.road = Marshalls.base64_to_raw(s.road); v.bare = Marshalls.base64_to_raw(s.bare)
	if small: _bigger(s, v)
	else:
		for i in 16: v.mine[i] = int(s.mine[i])
		v.scout = s.scout; if not v.scout.is_empty(): v.scout.to = int(v.scout.to); v.scout.erase("home")
	v.road.resize(ALL); v.bare.resize(ALL)
	for i in s.get("dug", []): v.dug.append(int(i)); v.canal[int(i)] = 1
	var old := int(s.v) < 2; v.merges = int(s.get("merges", 1))
	for o in s.b:
		if old: o.turn = 0; o.born = -9999.0 # version 0.1: a cottage was two squares wide, so it becomes a double house
		if o.type == "cottage": o.type = "house"; o.shape = "two"; o.garden = false
		for k in ["id", "x", "y", "w", "d", "lv", "var", "turn"]: o[k] = int(o[k])
		if o.has("day"): o.day = int(o.day)
		Blocks.ints(o); o.erase("tied"); v.b[o.id] = o; v._stand(o) # tied: only 0.9 had it
	if old and int(s.goal) > 5: s.goal = int(s.goal) + 1
	for k in s.get("book", {}): v.book[k] = int(s.book[k])
	if int(s.v) < 3: # before 0.3 buildings had levels: they become simple again, and everything paid for them comes back
		if int(s.goal) > 14: s.goal = int(s.goal) + 1
		for o in v.b.values():
			if o.type == "house": continue
			for i in o.lv - 1: for k in Defs.OLD_UPGRADES[o.type][i]: s.res[k] = float(s.res[k]) + Defs.OLD_UPGRADES[o.type][i][k]
			o.lv = 1
	if int(s.v) < 4: # before 0.4 villagers made the rank: such a village has earned its hall, and only has to choose where it stands
		v.hall_due = int(s.rank); var g := int(s.goal); s.goal = 6 if g in [6, 7] else (7 if g == 8 else mini(g, 16))
	else:
		for k in s.safe: v.safe[k] = float(s.safe[k])
		for k in s.keep: v.keep[k] = int(s.keep[k])
		v.laws = s.laws; v.hall_due = int(s.due); v.trip = s.trip; v.trips = int(s.trips); v.tales = s.tales; v.heard = s.heard; v.guest = s.guest
		if int(s.v) < 7: # before 0.6 there were only the river people
			v.likes = s.likes; v.friend = int(s.friend); v.folk.river.trips = v.trips
			if not v.trip.is_empty(): v.trip.merge({"to": "river", "fork": -1, "way": -1, "asked": false})
			if not v.guest.is_empty(): v.guest.who = "river"
			for t in v.tales: t.to = "river"
		else:
			for k in s.folk: v.folk[k] = {"step": int(s.folk[k].step), "likes": s.folk[k].likes, "trips": int(s.folk[k].trips)}
			v.last_star = int(s.last_star)
			if not v.trip.is_empty(): v.trip.fork = int(v.trip.fork); v.trip.way = int(v.trip.way)
		if v.guest.has("said"): v.guest.said = int(v.guest.said); v.guest.came = float(v.guest.get("came", v.played))
		if v.heard.has("day"): v.heard.day = int(v.heard.day)
		for t in v.tales: for k in t.gift: t.gift[k] = int(t.gift[k])
	if int(s.v) >= 5:
		v.quests = s.quests; v.found = s.found
		for k in v.quests: v.quests[k].tall = int(v.quests[k].tall); for w in v.quests[k].base: v.quests[k].base[w] = int(v.quests[k].base[w])
	for o in v.b.values(): if o.has("paid"): for k in o.paid: o.paid[k] = int(o.paid[k])
	for k in Defs.RES: v.res[k] = float(s.res.get(k, 0)); v.made[k] = float(s.rates[0].get(k, 0)); v.used[k] = float(s.rates[1].get(k, 0))
	v.next = int(s.next); v.pop = int(s.pop); v.happy = int(s.happy); v.rank = int(s.rank); v.goal = int(s.goal); v.clock = s.clock; v.played = s.played; v.bread_ok = s.bread
	if int(s.v) < 6: v.done = Defs.GOALS_BEFORE.slice(0, v.goal); v.goal = 0; v._next_goal()
	else:
		v.done = s.done
		for d in s.deco: d.id = int(d.id); d.up = int(d.get("up", 0)); v.deco[d.id] = d
		for k in s.own: v.own[k] = int(s.own[k])
		v.next_deco = int(s.next_deco); v.seen = s.seen; if v.seen.has("grand"): v.seen.grand = int(v.seen.grand)
		v.feast = s.feast; v.feasts = int(s.feasts); v.last_feast = float(s.last_feast); v.last_stars = int(s.last_stars); v.prizes = s.prizes; v.shop = s.shop; v.last_shop = float(s.last_shop)
		if not v.feast.is_empty(): v.feast.x = int(v.feast.x); v.feast.y = int(v.feast.y)
		for o in v.shop.get("offers", []): o.price = int(o.price)
	if int(s.v) < 8: # who has travelled before 0.7 has brought something home, too
		for k in v.folk: v.treasure[k] = v.folk[k].trips
	else:
		for k in s.treasure: v.treasure[k] = int(s.treasure[k])
		v.acorns = int(s.acorns); v.skins = s.skins; v.dice = s.dice
		for k in s.games: v.games[k] = [int(s.games[k][0]), int(s.games[k][1])]
	for o in v.b.values(): if o.has("cost"): for k in o.cost: o.cost[k] = int(o.cost[k])
	for t in v.tales: if t.has("found"): t.found = int(t.found)
	if int(s.v) < 8: v._next_goal() # the list of goals has grown
	if int(s.v) >= 9:
		v.step = s.step; v.phase = int(s.phase); v.open = s.open; v.tidy = float(s.tidy); v.mood = float(s.mood)
		for q in s.glad: v.glad.append([q[0], int(q[1]), float(q[2]), float(q[3])])
		for d in v.deco.values(): for k in d.get("cost", {}): d.cost[k] = int(d.cost[k])
	else: # older villages know everything already, and what is nice there counts as new
		v.tidy = v.played; for o in v.b.values(): o.cared = v.played
		for d in v.deco.values(): d.cost = Defs.DECO_OLD.get(d.type, {}).duplicate()
		v._look_around(true); for q in [["six", 1], ["hamlet", 2], ["marketvillage", 4]]: if v.phase >= q[1] and not q[0] in v.done: v.done.append(q[0])
		v.goal = 0; v._next_goal()
	if int(s.v) >= 10:
		v.tasks = s.tasks; v.unseen = s.unseen; v.known = s.known
		for t in v.tasks: v.tasks[t].n = int(v.tasks[t].n); v.tasks[t].by = int(v.tasks[t].by); v.tasks[t].spots = v.tasks[t].spots.map(func(q): return [int(q[0]), int(q[1]), int(q[2])]); v.tasks[t].finds = v.tasks[t].finds.map(func(q): return [int(q[0]), int(q[1]), float(q[2])])
	if int(s.v) >= 13:
		for i in s.high: v.road[int(i)] = 1; v.bare[int(i)] = 1
		for q in s.decks: var t := Vector2i(int(q[0]), int(q[1])); v.decks[t] = int(q[2]); v.stone[Blocks.at(t)] = int(q[2])
		for q in s.steps: for k in q.get("cost", {}): q.cost[k] = int(q.cost[k])
		for q in s.steps: q.n = int(q.n); q.top = [int(q.top[0]), int(q.top[1])]; q.way = [int(q.way[0]), int(q.way[1])]; q.tiles = q.tiles.map(func(c): return [int(c[0]), int(c[1])]); v.steps.append(q)
		for i in s.plans: if v.b.has(int(i)) and v.b[int(i)].has("todo"): v.plans.append(int(i))
		v.lofts = v.b.values().filter(func(o): return o.has("floor")).size() + int(not v.decks.is_empty()); for n in 2: for o in v.b.values(): Blocks.stamp(v, o, true) # twice: the second floor stands on the first
		Blocks.links(v); Blocks._pillars(v); for o in v.b.values(): if Blocks.laying(o) and not o.has("due"): o.due = v.played + Blocks.LAYING # until 0.11 a floor took until the morning
		Blocks.look_due(v)
	for o in v.b.values(): if o.type == "house" and o.garden and v.garden_tiles(o).any(func(q): return v.is_canal(q.x, q.y)): v._leave(o); o.garden = false; v._stand(o); for k in Defs.GARDEN: v.res[k] += Defs.GARDEN[k] * Homes.garden(o.shape, o.turn).size() # until 0.9.3 a garden could grow in a canal
	if int(s.v) < 12 and v.phase >= 8: v.seen.crowned = true # who was a kingdom before 0.9.4 has seen it
	v.before = s.get("before", {})
	if int(s.v) < 14 and v.step and v.rank == 0 and v.why_no_step(3) != "": for d in [v.open, v.known, v.unseen]: d.erase("hall") # until 0.11 a Hamlet heard of the hall long before it could build it
	v._count_deco(); v._look_around(true); v._news(); if int(s.v) < 10: v.unseen.clear()
	return v
# ---- walking
func path(from: Array, to: Array) -> Array: var l := _path(from, to, true); return l if not l.is_empty() or _in_way.is_empty() else _path(from, to, false)
func _path(from: Array, to: Array, around_: bool) -> Array: # the shortest way along the roads, around statues and tables
	var goal_ := {}; for q in to: goal_[q] = true
	var prev := {}; var line := []
	for q in from: prev[q] = q; line.append(q)
	var i := 0
	while i < line.size():
		var q: Vector2i = line[i]; i += 1
		if goal_.has(q):
			var out := [q]
			while prev[q] != q: q = prev[q]; out.push_front(q)
			return out
		for p in _climbs.get(q, []): if not prev.has(p): prev[p] = q; line.append(p)
		for s in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]: if is_road(q.x + s.x, q.y + s.y) and (_on_steps.is_empty() or Blocks.can_step(self, q, q + s)) and not prev.has(q + s) and not (around_ and _in_way.has(q + s) and not goal_.has(q + s)): prev[q + s] = q; line.append(q + s)
	return []
func doors(o: Dictionary) -> Array: return around(ground(o)).filter(func(q): return is_road(q.x, q.y)) + (Blocks.arches(o).filter(func(q): return is_road(q.x, q.y)) if Blocks.parts(o) else [])
func _floor_of(q: Vector2i) -> int: # which house carries this floor
	for y in range(Blocks.band(q.y) - 1, -1, -1): var o: Dictionary = b.get(bld[Blocks.at(Blocks.up(q, y))], {}); if o.has("floor") and Blocks.floor_band(o) == Blocks.band(q.y): return o.id
	return 0
