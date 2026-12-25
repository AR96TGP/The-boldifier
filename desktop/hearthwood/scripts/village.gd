class_name Village
# The rules, without any drawing, so they can be tested alone.
signal built(b); signal joined(b, gone); signal glowed(key); signal learned(key); signal grew(b); signal removed(b); signal moved(b, before); signal roads(tiles); signal cleared(tiles); signal said(text, good); signal ranked(rank); signal changed
const M := Defs.MAP
var seed: int; var land: Land
var road := PackedByteArray(); var bld := PackedInt32Array(); var bare := PackedByteArray()
var b := {}; var next := 1; var res := {}; var pop := 0; var happy := 60; var rank := 0; var goal := 0; var merges := 0; var book := {} # the recipes: 1 = a shadow and its story, 2 = known
var clock := .08; var played := 0.0; var bread_ok := true; var hungry := false; var broke := false
var made := {}; var used := {}; var work := {}; var _a := 0.0; var _g := 0; var _quiet := {}
func _init(s: int) -> void:
	seed = s; land = Land.new(s); res = Defs.START.duplicate(); road.resize(M * M); bld.resize(M * M); bare.resize(M * M)
	for k in Defs.RES: made[k] = 0.0; used[k] = 0.0
static func inside(x: int, y: int) -> bool: return x >= 0 and y >= 0 and x < M and y < M
func is_road(x: int, y: int) -> bool: return inside(x, y) and road[y * M + x] == 1
func is_water(x: int, y: int) -> bool: return inside(x, y) and land.water[y * M + x] == 1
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
	return Defs.B[o.type].get(k, 0.0)
func name_of(o: Dictionary) -> String: return Homes.NAMES[o.shape] if o.type == "house" else Defs.B[o.type].name
static func counts_as(o: Dictionary, t: String) -> bool: return o.type == t or t in Defs.B[o.type].get("also", [])
func ground(o: Dictionary) -> Array: # every tile it stands on, the garden too
	if o.type != "house": return tiles(o.x, o.y, o.w, o.d)
	return house_tiles(o) + (garden_tiles(o) if o.garden else [])
func house_tiles(o: Dictionary) -> Array: return Homes.cells(o.shape, o.turn).map(func(q): return q + Vector2i(o.x, o.y))
func garden_tiles(o: Dictionary) -> Array: return Homes.garden(o.shape, o.turn).map(func(q): return q + Vector2i(o.x, o.y))
func fresh(t: String, x := -99, y := 0, turn := 0) -> Dictionary: # a new one to hold in your hand, not standing anywhere yet
	var f: Dictionary = Defs.B[t]; var o := {"id": 0, "type": t, "x": x, "y": y, "w": f.d if turn % 2 else f.w, "d": f.w if turn % 2 else f.d, "lv": 1, "turn": turn, "born": played, "var": (next * 7 + seed) % int(f.get("variants", 1))}
	if t == "house": o.shape = "one"; o.garden = false
	return o
func turned(o: Dictionary) -> Dictionary: # a quarter turn, round its middle
	var n := o.duplicate(); n.turn = (o.turn + 1) % 4
	if o.type == "house": var z := Homes.size(o.shape, n.turn); n.w = z.x; n.d = z.y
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
	if f.rank > rank: return "Opens when you are a " + Defs.RANKS[f.rank].name
	return missing(f.cost)
func missing(c: Dictionary) -> String:
	var l := []
	for k in c: if res[k] < c[k]: l.append("%d %s" % [ceili(c[k] - res[k]), k])
	return "" if l.is_empty() else "You need %s more" % " and ".join(l)
func spot(t: String, x: int, y: int, turn := 0) -> String: return fits(fresh(t, x, y, turn))
func fits(o: Dictionary) -> String: # why it can't stand here
	var l := ground(o)
	for q in l:
		if not inside(q.x, q.y): return "This is outside your land"
		if is_water(q.x, q.y): return "You can't build on water"
		if road[q.y * M + q.x]: return "There is a road here"
		if bld[q.y * M + q.x] != 0 and bld[q.y * M + q.x] != o.id: return "Something already stands here"
	if Defs.B[o.type].get("water", false) and not around(l).any(func(q): return is_water(q.x, q.y)): return "It must stand next to water"
	return ""
static func around(l: Array) -> Array: # the tiles that touch these
	var o := {}
	for q in l: for s in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]: if not (q + s) in l: o[q + s] = true
	return o.keys()
func facing(o: Dictionary) -> int: # the turn that puts the door on a road, if there is one
	var l := ground(o)
	for t in [0, 1, 3, 2]: var s: Vector2i = [Vector2i(0, 1), Vector2i(1, 0), Vector2i(0, -1), Vector2i(-1, 0)][t]; if l.any(func(q): return is_road(q.x + s.x, q.y + s.y) and not (q + s) in l): return t
	return o.turn
func place(t: String, x: int, y: int, turn := 0) -> Dictionary: return put(fresh(t, x, y, turn))
func put(o: Dictionary) -> Dictionary: # pays for it and builds it
	if why_not(o.type) != "" or fits(o) != "": return {}
	pay(Defs.B[o.type].cost); o = o.duplicate(); o.id = next; o.born = played; next += 1; b[o.id] = o; _stand(o); built.emit(o); _after(); return o
func _stand(o: Dictionary) -> void:
	_roadside.erase(o.id)
	for q in ground(o): bld[q.y * M + q.x] = o.id; bare[q.y * M + q.x] = 1
func _leave(o: Dictionary) -> void: for q in ground(o): bld[q.y * M + q.x] = 0
func move(o: Dictionary, to: Dictionary) -> bool: # to: where and how it should stand
	if fits(to) != "": return false
	var before := ground(o); _leave(o)
	for k in ["x", "y", "w", "d", "turn"]: o[k] = to[k]
	_stand(o); moved.emit(o, before); _after(); return true
func remove(o: Dictionary) -> void:
	_leave(o); b.erase(o.id); give_back(worth(o), o); pop = mini(pop, homes().room); removed.emit(o); _after()
func worth(o: Dictionary) -> Dictionary: # everything that was ever paid for it
	var c := {}; var plus := func(d: Dictionary, n: int): for k in d: c[k] = c.get(k, 0) + d[k] * n
	if o.type == "house":
		plus.call(Defs.B.house.cost, Homes.squares(o.shape))
		for i in range(2, o.lv + 1): plus.call(Defs.STORY[i].cost, Homes.rising(o.shape, i))
		if o.garden: plus.call(Defs.GARDEN, Homes.garden(o.shape, o.turn).size())
	elif o.has("paid"): return o.paid
	else: plus.call(Defs.B[o.type].cost, 1)
	return c
func is_new(o: Dictionary) -> bool: return played - o.born < Defs.DAY_SECONDS
func give_back(c: Dictionary, o: Dictionary) -> void: for k in c: res[k] += c[k] if is_new(o) else floorf(c[k] * .5)
# ---- homes that grow together
func mates(o: Dictionary) -> Array: # with whom this house could join here: a list of choices, each a list of ids
	if o.type != "house" or o.lv > 1: return []
	var ids := {}; var n := Homes.squares(o.shape); var out := []
	for q in around(house_tiles(o)):
		if not inside(q.x, q.y): continue
		var a: Dictionary = b.get(bld[q.y * M + q.x], {})
		if a.is_empty() or a.id == o.id or a.type != "house" or a.lv > 1 or not q in house_tiles(a): continue
		if n + Homes.squares(a.shape) <= Homes.MOST: ids[a.id] = Homes.squares(a.shape)
	var l := ids.keys(); l.sort()
	if l.size() > 1 and n + l.reduce(func(s, i): return s + ids[i], 0) <= Homes.MOST: out.append(l)
	for i in l: out.append([i])
	return out
func melted(o: Dictionary, ids: Array, pick := 0) -> Dictionary: # the home they would become; pick is which way round, when there is more than one
	var l := house_tiles(o); var c := Vector2i(99, 99)
	for i in ids: l.append_array(house_tiles(b[i]))
	for q in l: c = c.min(q)
	var ways := Homes.find(l); var best := []
	for w in ways: var h := {"type": "house", "shape": w[0], "turn": w[1], "garden": false, "x": c.x, "y": c.y}; best.append([_door_on_road(h), h])
	best.sort_custom(func(p, q): return p[0] > q[0]); var n: Dictionary = best[pick % best.size()][1]; var z := Homes.size(n.shape, n.turn)
	n.merge({"id": 0, "lv": 1, "w": z.x, "d": z.y, "var": b[ids[0]].var, "born": played, "ways": ways.size()}); return n
func _door_on_road(o: Dictionary) -> int:
	var d: Array = Homes.info(o.shape + "_1").door; var q := Vector2i(int(d[0]), -int(d[1])); var s := Vector2i(0, 1)
	for i in o.turn: q = Vector2i(q.y, -q.x); s = Vector2i(s.y, -s.x)
	q += s - Homes.corner(o.shape, o.turn) + Vector2i(o.x, o.y); return 2 if is_road(q.x, q.y) else 0
func join(o: Dictionary, ids: Array, pick := 0) -> Dictionary: # o may be new, or a home that was picked up
	if o.id == 0 and why_not("house") != "": return {}
	if fits(o) != "" or not ids in mates(o): return {}
	var n := melted(o, ids, pick); n.erase("ways"); var gone := []
	if o.id == 0: pay(Defs.B.house.cost)
	for i in ids + ([o.id] if o.id else []):
		var a: Dictionary = b[i]
		if a.garden: for k in Defs.GARDEN: res[k] += Defs.GARDEN[k] * Homes.garden(a.shape, a.turn).size()
		_leave(a); gone.append(a); b.erase(i)
	n.id = next; next += 1; b[n.id] = n; _stand(n); merges += 1; joined.emit(n, gone); _after(); return n
# ---- two different buildings that become a new one
static func recipe_of(a: String, c: String) -> String:
	for k in Defs.RECIPES: if (Defs.RECIPES[k].of[0] == a and Defs.RECIPES[k].of[1] == c) or (Defs.RECIPES[k].of[0] == c and Defs.RECIPES[k].of[1] == a): return k
	return ""
func simple(o: Dictionary) -> bool: return Defs.B[o.type].cat != "recipe" and (o.type != "house" or (o.shape == "one" and o.lv == 1))
func pairs(o: Dictionary) -> Array: # [recipe, id] of every building beside this one that it could become something with
	var out := []; var seen := {}
	if not simple(o): return out
	for q in around(ground(o)):
		if not inside(q.x, q.y): continue
		var a: Dictionary = b.get(bld[q.y * M + q.x], {})
		if a.is_empty() or a.id == o.id or seen.has(a.id) or not simple(a): continue
		seen[a.id] = true; var k := recipe_of(o.type, a.type)
		if k != "": out.append([k, a.id])
	return out
func ways(o: Dictionary, k: String, id: int) -> Array: # where the new building could stand: over the two old ones, and never far from them
	var old := {}; var f: Dictionary = Defs.B[k]; var out := []; var lo := Vector2i(99, 99); var hi := Vector2i(-99, -99)
	for q in ground(o) + ground(b[id]): old[q] = true; lo = lo.min(q); hi = hi.max(q)
	for t in 4:
		var w: int = f.d if t % 2 else f.w; var d: int = f.w if t % 2 else f.d
		for y in range(lo.y - d + 1, hi.y + 1):
			for x in range(lo.x - w + 1, hi.x + 1):
				var on := 0; var ok := true
				for q in tiles(x, y, w, d):
					if old.has(q): on += 1
					elif not inside(q.x, q.y) or is_water(q.x, q.y) or road[q.y * M + q.x] or (bld[q.y * M + q.x] != 0 and bld[q.y * M + q.x] != o.id): ok = false; break
				if not ok or on < mini(old.size(), w * d) - 1: continue
				var n := {"id": 0, "type": k, "x": x, "y": y, "w": w, "d": d, "turn": t, "lv": 1, "var": 0, "born": played}; var near_road := around(tiles(x, y, w, d)); var s: Vector2i = [Vector2i(0, 1), Vector2i(1, 0), Vector2i(0, -1), Vector2i(-1, 0)][t]
				if f.get("water", false) and not near_road.any(func(q): return is_water(q.x, q.y)): continue
				var front := near_road.any(func(q): return is_road(q.x, q.y) and not (q - s) in near_road and (q - s).x >= x and (q - s).x < x + w and (q - s).y >= y and (q - s).y < y + d); out.append([on * 4 + (4 if front else 0) + (5 if t < 2 else 0), n])
	out.sort_custom(func(p, q): return p[0] > q[0]); return out.map(func(p): return p[1]).slice(0, 8)
func glow(k: String) -> void: # it was held beside its partner for the first time: a shadow, and a story
	if book.has(k): return
	book[k] = 1; glowed.emit(k); _after()
func transform(o: Dictionary, k: String, id: int, pick := 0) -> Dictionary:
	if book.get(k, 0) < 2 or not [k, id] in pairs(o) or fits(o) != "" or (o.id == 0 and why_not(o.type) != ""): return {}
	var l := ways(o, k, id); if l.is_empty(): return {}
	var n: Dictionary = l[pick % l.size()]; var gone := []; n.paid = worth(b[id])
	var other := worth(o)
	for c in other: n.paid[c] = n.paid.get(c, 0) + other[c]
	if o.id == 0: pay(Defs.B[o.type].cost)
	for i in [id] + ([o.id] if o.id else []): _leave(b[i]); gone.append(b[i]); b.erase(i)
	n.id = next; next += 1; b[n.id] = n; _stand(n); joined.emit(n, gone); _after(); return n
func by(o: Dictionary, t: String, far: int) -> int: # how many of these stand close to it
	var n := 0
	for a in b.values(): if a.id != o.id and counts_as(a, t) and maxi(maxi(a.x - (o.x + o.w - 1), o.x - (a.x + a.w - 1)), maxi(a.y - (o.y + o.d - 1), o.y - (a.y + a.d - 1))) <= far: n += 1
	return n
func story(k: String) -> Array: # how far this quest is: [have, need]
	var best := 0; var need := 1
	match k:
		"millbakery": return [mini(int(res.bread), maxi(pop, 1)), maxi(pop, 1)]
		"townsquare": return [mini(happy, 80), 80]
		"timberyard":
			for o in b.values(): if o.type == "house": best = maxi(best, o.lv)
			return [mini(best, 3), 3]
		"beergarden":
			for o in b.values(): if counts_as(o, "tavern"): best = maxi(best, mini(by(o, "bench", 3), 2) + mini(by(o, "garden", 3), 2))
			return [best, 4]
		"bakershouse":
			for o in b.values(): if o.type == "bakery": best = maxi(best, by(o, "house", 3))
			return [mini(best, 3), 3]
		"piekitchen":
			for o in b.values(): if o.type == "fishing": best = maxi(best, by(o, "bench", 4))
			return [mini(best, 2), 2]
		"inn":
			need = 3
			for t in b.values(): if counts_as(t, "tavern"): best = maxi(best, b.values().filter(func(o): return o.type == "house" and o.lv > 1 and Vector2(o.x - t.x, o.y - t.y).length() < 9).size())
		"farmstead":
			need = 2
			for t in b.values(): if t.type == "veg": best = maxi(best, b.values().filter(func(o): return o.type == "house" and o.garden and Vector2(o.x - t.x, o.y - t.y).length() < 9).size())
	return [mini(best, need), need]
func _stories() -> void:
	for k in book:
		var w: String = Defs.RECIPES[k].when
		if book[k] != 1 or (w == "morning" and (clock < .03 or clock > .16)) or (w == "evening" and (clock < .68 or clock > .86)): continue
		var h := story(k)
		if h[0] >= h[1]: book[k] = 2; learned.emit(k)
func parties() -> int: # evenings at the beer garden and on the town square
	var n := 0.0
	if clock > .66 and clock < .92: for o in b.values(): if active(o): n = maxf(n, stat(o, "party"))
	return int(n)
func story_cost(o: Dictionary) -> Dictionary: # for every square that rises
	var c := {}; var n := Homes.rising(o.shape, o.lv + 1)
	for k in Defs.STORY[o.lv + 1].cost: c[k] = Defs.STORY[o.lv + 1].cost[k] * n
	return c
func why_no_story(o: Dictionary) -> String:
	if o.lv >= 4: return "Four stories is as high as it can be"
	var t: String = Defs.STORY[o.lv + 1].near
	if not near(o, t): return "It needs a %s nearby" % Defs.B[t].name
	if o.lv == 2 and (res.bread < 5 or not bread_ok): return "The people want bread first"
	return missing(story_cost(o))
func add_story(o: Dictionary) -> bool:
	if why_no_story(o) != "": return false
	pay(story_cost(o)); o.lv += 1; grew.emit(o); _after(); return true
func take_story(o: Dictionary) -> bool:
	if o.lv < 2: return false
	o.lv -= 1; give_back(story_cost(o), o); pop = mini(pop, homes().room); grew.emit(o); _after(); return true
func garden_cost(o: Dictionary) -> Dictionary:
	var c := {}
	for k in Defs.GARDEN: c[k] = Defs.GARDEN[k] * Homes.garden(o.shape, o.turn).size()
	return c
func why_no_garden(o: Dictionary) -> String:
	for q in garden_tiles(o):
		if not inside(q.x, q.y) or is_water(q.x, q.y): return "There is water in the corner"
		if road[q.y * M + q.x] or bld[q.y * M + q.x]: return "Something stands in the corner"
	return missing(garden_cost(o))
func plant_garden(o: Dictionary) -> bool:
	if o.garden or Homes.garden(o.shape, o.turn).is_empty() or why_no_garden(o) != "": return false
	pay(garden_cost(o)); o.garden = true; _stand(o); grew.emit(o); _after(); return true
func road_cost(x: int, y: int) -> Dictionary: return {"gold": 10, "wood": 4} if is_water(x, y) else {"gold": 2}
func can_road(x: int, y: int) -> bool: return inside(x, y) and road[y * M + x] == 0 and bld[y * M + x] == 0
func build_roads(l: Array) -> int:
	var done := []
	for q in l: if can_road(q.x, q.y) and has_all(road_cost(q.x, q.y)): pay(road_cost(q.x, q.y)); road[q.y * M + q.x] = 1; bare[q.y * M + q.x] = 1; done.append(q)
	_roadside.clear()
	if done.size(): roads.emit(done); _after()
	return done.size()
func can_clear(x: int, y: int, wild: Callable) -> bool: return inside(x, y) and bld[y * M + x] == 0 and (road[y * M + x] == 1 or (bare[y * M + x] == 0 and wild.call(x, y) != ""))
func clear(l: Array, wild: Callable) -> int:
	var done := []; var r := []
	for q in l:
		if not can_clear(q.x, q.y, wild): continue
		if road[q.y * M + q.x]: road[q.y * M + q.x] = 0; r.append(q)
		else:
			var w: String = wild.call(q.x, q.y); bare[q.y * M + q.x] = 1
			if w == "tree": res.wood += 2
			elif w == "rock": res.stone += 2
		done.append(q)
	_roadside.clear()
	if r.size(): roads.emit(r)
	if done.size(): cleared.emit(done); _after()
	return done.size()
# ---- what a building has around it
var _roadside := {} # what stands on a road, remembered until something changes
func on_road(o: Dictionary) -> bool:
	if not b.has(o.get("id", 0)) or not is_same(b[o.id], o): return around(ground(o)).any(func(q): return is_road(q.x, q.y))
	if not _roadside.has(o.id): _roadside[o.id] = around(ground(o)).any(func(q): return is_road(q.x, q.y))
	return _roadside[o.id]
func active(o: Dictionary) -> bool: return not Defs.B[o.type].road or on_road(o)
func near(o: Dictionary, t: String) -> bool:
	for a in b.values(): if counts_as(a, t) and active(a) and maxi(maxi(a.x - (o.x + o.w - 1), o.x - (a.x + a.w - 1)), maxi(a.y - (o.y + o.d - 1), o.y - (a.y + a.d - 1))) <= stat(a, "reach"): return true
	return false
func room(o: Dictionary) -> int: return 2 * Homes.rooms(o.shape, o.lv) if o.type == "house" else int(Defs.B[o.type].get("people", 0))
func pays(o: Dictionary) -> float:
	if o.type != "house": return 2.0
	return (Defs.HOME_TAX[o.lv] if bread_ok else 1.6) + (Defs.GARDEN_TAX if o.garden else 0.0) # each villager, each minute
func homes() -> Dictionary:
	var all := 0; var fine := 0; var high := 0
	for o in b.values():
		if room(o) > 0 and active(o):
			all += room(o)
			if o.type != "house" or o.lv > 1: fine += room(o); high += 1
	return {"room": all, "fine": fine, "houses": high}
# ---- people and work
func staff() -> Dictionary:
	var l := b.values().filter(func(o): return Defs.B[o.type].get("workers", 0) > 0 and active(o)); l.sort_custom(func(p, q): var i: int = Defs.B[p.type].job; var j: int = Defs.B[q.type].job; return i < j if i != j else p.id < q.id); var left := pop; var out := {}
	for o in l: var n := mini(left, Defs.B[o.type].workers); left -= n; out[o.id] = n
	return out
func jobs() -> int:
	var n := 0
	for o in b.values(): if active(o): n += Defs.B[o.type].get("workers", 0)
	return n
func running() -> float:
	var n := 0.0
	for o in b.values(): n += Defs.B[o.type].get("keep", 0.0)
	return n * clampf(pop / 90.0, .12, 1.0)
func market_bonus() -> float: # the best three markets count
	var l := []; var n := 0.0
	for o in b.values(): if o.type == "market" and active(o): l.append(stat(o, "tax"))
	l.sort()
	for v in l.slice(-3): n += v
	return n
func taxes() -> float: # every villager pays by the home they live in
	var all := homes().room as int; var t := 0.0
	if all == 0: return 0.0
	for o in b.values(): if active(o): t += room(o) * pays(o)
	return t * pop / all * (1 + market_bonus()) * (.8 + happy / 250.0)
func joy_parts() -> Array:
	var joy := 0.0
	for o in b.values(): if active(o): joy += stat(o, "joy")
	var l := [["Just living here", 35], ["Nice places", roundi(52 * minf(1.25, joy / (4 + pop * .2)))]]
	if parties(): l.append(["An evening under the lanterns", parties()])
	if hungry: l.append(["Not enough food", -15])
	if broke: l.append(["Wages are not paid", -10])
	if bread_ok and homes().fine > 0: l.append(["Fresh bread every morning", 8])
	return l
func say(t: String, good := false, key := "", wait := 60.0) -> void:
	if key != "": if _quiet.get(key, -999.0) + wait > played: return
	if key != "": _quiet[key] = played
	said.emit(t, good)
func update(dt: float) -> void: # dt is already times the speed
	clock = fmod(clock + dt / Defs.DAY_SECONDS, 1.0); played += dt; _a += dt
	while _a >= 5.0: _a -= 5.0; tick()
func tick() -> void:
	var f := 1 / 12.0; var st := staff(); var slow := .5 if broke else 1.0; var before := broke
	for k in Defs.RES: made[k] = 0.0; used[k] = 0.0
	work.clear(); var order := [] # wheat before flour before bread, so it can all happen on the same morning
	for t in Defs.B: if Defs.B[t].has("makes"): for o in b.values(): if o.type == t: order.append(o)
	for o in order:
		var t: Dictionary = Defs.B[o.type]
		var w: float = (st.get(o.id, 0) / float(t.workers) if t.has("workers") else (1.0 if active(o) else 0.0)) * (slow if t.job > 1 else 1.0); var why := "" if on_road(o) else "road"
		if why == "" and w <= 0: why = "people"
		for k in t.get("uses", {}): var need: float = t.uses[k] * w * f; var left: float = maxf(0, res[k] - (40.0 if k == "wood" else 0.0)); if need > left: w *= left / need; if left < .5: why = k
		for k in t.get("uses", {}): res[k] -= t.uses[k] * w * f; used[k] += t.uses[k] * w
		for k in t.makes: res[k] += t.makes[k] * w * f; made[k] += t.makes[k] * w
		work[o.id] = {"w": w, "why": why}
	var H := homes(); var bn: float = pop * (H.fine / float(maxi(1, H.room))) * Defs.BREAD_EACH; bread_ok = res.bread >= bn * f; var eatb := minf(res.bread, bn * f); res.bread -= eatb; used.bread += eatb / f
	var tax := taxes(); var run := running(); res.gold += (tax - run) * f; made.gold += tax; used.gold = run; broke = res.gold < 0
	if broke: res.gold = 0.0; say("You can't pay the wages. Workshops slow down until there is gold again. More homes bring more taxes.", false, "broke", 90)
	var eat: float = pop * Defs.EAT; used.food += eat; res.food -= eat * f
	if res.food < 0: var spare := minf(maxf(0, res.bread - bn), -res.food); res.bread -= spare; res.food += spare; used.bread += spare / f
	hungry = res.food < -.01; res.food = maxf(res.food, 0)
	if not bread_ok and H.fine > 0: say("Tall homes are out of bread, so they pay less.", false, "bread", 120)
	_g += 1
	if _g % 3 == 0: _slow_tick(H, eat)
	var sum := 0; for p in joy_parts(): sum += p[1]
	happy = clampi(sum, 0, 100); _stories(); changed.emit()
func _slow_tick(H: Dictionary, eat: float) -> void: # every 15 seconds
	pop = mini(pop, H.room); var spare: float = made.food - eat * 1.15 + res.food / 4.0
	if hungry:
		if pop > 4: pop = maxi(4, pop - maxi(1, roundi((eat - made.food) * .2))); say("Not enough food, so some people left. Build a Vegetable Farm or a Fishing Hut.", false, "hunger", 60)
	elif pop < H.room and (spare >= 1 or pop < 6): pop += clampi(roundi((H.room - pop) * .3 * (.5 + happy / 100.0)), 1, maxi(1, floori(spare)) if pop >= 6 else 6); pop = mini(pop, H.room)
	_after()
func _after() -> void:
	while rank < 3 and pop >= Defs.RANKS[rank + 1].pop and homes().houses >= Defs.RANKS[rank + 1].houses: rank += 1; ranked.emit(rank)
	while goal < Defs.GOALS.size() and _goal_done(goal):
		var g: Dictionary = Defs.GOALS[goal].gift
		for k in g: res[k] += g[k]
		goal += 1; said.emit("Done! A gift of " + " and ".join(g.keys().map(func(k): return "%d %s" % [g[k], k])) + ".", true)
	changed.emit()
func _goal_done(i: int) -> bool:
	match i:
		0: return road_count() >= 4
		1: return count("house") >= 1
		2: return count("veg") >= 1
		3: return count("lumber") >= 1
		4: return merges > 0
		5: return count("well") >= 1
		6: return homes().houses > 0
		7: return count("quarry") >= 1
		8: return rank >= 1
		9: return count("sawmill") >= 1
		10: return res.bread > 0
		11: return count("market") >= 1
		12: return not book.is_empty()
		13: return rank >= 2
		14: return count("tavern") >= 1
		15: return book.values().has(2)
	return rank >= 3
# ---- saving
func pack() -> Dictionary: return {"v": 3, "book": book, "seed": seed, "merges": merges, "road": Marshalls.raw_to_base64(road), "bare": Marshalls.raw_to_base64(bare), "b": b.values(), "next": next, "res": res, "pop": pop, "happy": happy, "rank": rank, "goal": goal, "clock": clock, "played": played, "rates": [made, used], "bread": bread_ok}
static func unpack(s: Dictionary) -> Village:
	var v := Village.new(int(s.seed)); v.road = Marshalls.base64_to_raw(s.road); v.bare = Marshalls.base64_to_raw(s.bare)
	var old := int(s.v) < 2; v.merges = int(s.get("merges", 1))
	for o in s.b:
		if old: o.turn = 0; o.born = -9999.0 # version 0.1: a cottage was two squares wide, so it becomes a double house
		if o.type == "cottage": o.type = "house"; o.shape = "two"; o.garden = false
		for k in ["id", "x", "y", "w", "d", "lv", "var", "turn"]: o[k] = int(o[k])
		v.b[o.id] = o; v._stand(o)
	if old and int(s.goal) > 5: s.goal = int(s.goal) + 1
	for k in s.get("book", {}): v.book[k] = int(s.book[k])
	if int(s.v) < 3: # before 0.3 buildings had levels: they become simple again, and everything paid for them comes back
		if int(s.goal) > 14: s.goal = int(s.goal) + 1
		for o in v.b.values():
			if o.type == "house": continue
			for i in o.lv - 1: for k in Defs.OLD_UPGRADES[o.type][i]: s.res[k] = float(s.res[k]) + Defs.OLD_UPGRADES[o.type][i][k]
			o.lv = 1
	for o in v.b.values(): if o.has("paid"): for k in o.paid: o.paid[k] = int(o.paid[k])
	for k in Defs.RES: v.res[k] = float(s.res.get(k, 0)); v.made[k] = float(s.rates[0].get(k, 0)); v.used[k] = float(s.rates[1].get(k, 0))
	v.next = int(s.next); v.pop = int(s.pop); v.happy = int(s.happy); v.rank = int(s.rank); v.goal = int(s.goal); v.clock = s.clock; v.played = s.played; v.bread_ok = s.bread; return v
# ---- walking
func path(from: Array, to: Array) -> Array: # the shortest way along the roads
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
		for s in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]: if is_road(q.x + s.x, q.y + s.y) and not prev.has(q + s): prev[q + s] = q; line.append(q + s)
	return []
func doors(o: Dictionary) -> Array: return around(ground(o)).filter(func(q): return is_road(q.x, q.y))
