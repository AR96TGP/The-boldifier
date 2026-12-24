class_name Village
# The rules, without any drawing, so they can be tested alone.
signal built(b); signal grew(b); signal removed(b); signal moved(b, before); signal roads(tiles); signal cleared(tiles); signal said(text, good); signal ranked(rank); signal changed
const M := Defs.MAP
var seed: int; var land: Land
var road := PackedByteArray(); var bld := PackedInt32Array(); var bare := PackedByteArray()
var b := {}; var next := 1; var res := {}; var pop := 0; var happy := 60; var rank := 0; var goal := 0; var upgrades := 0
var clock := .08; var played := 0.0; var bread_ok := true; var hungry := false; var broke := false
var made := {}; var used := {}; var work := {}; var _a := 0.0; var _g := 0; var _quiet := {}
func _init(s: int) -> void:
	seed = s; land = Land.new(s); res = Defs.START.duplicate(); road.resize(M * M); bld.resize(M * M); bare.resize(M * M)
	for k in Defs.RES: made[k] = 0.0; used[k] = 0.0
static func inside(x: int, y: int) -> bool: return x >= 0 and y >= 0 and x < M and y < M
func is_road(x: int, y: int) -> bool: return inside(x, y) and road[y * M + x] == 1
func is_water(x: int, y: int) -> bool: return inside(x, y) and land.water[y * M + x] == 1
func level(o: Dictionary) -> Dictionary: return Defs.B[o.type].levels[o.lv - 1]
func has_all(c: Dictionary) -> bool:
	for k in c: if res[k] < c[k]: return false
	return true
func pay(c: Dictionary) -> void: for k in c: res[k] -= c[k]
func tiles(x: int, y: int, w: int, d: int) -> Array:
	var o := []
	for j in d: for i in w: o.append(Vector2i(x + i, y + j))
	return o
func stat(o: Dictionary, k: String) -> float: return level(o).get(k, Defs.B[o.type].get(k, 0.0))
func count(t: String, on := true) -> int:
	var n := 0
	for o in b.values(): if o.type == t and (not on or active(o)): n += 1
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
func spot(t: String, x: int, y: int, moving := 0) -> String:
	var f: Dictionary = Defs.B[t]; var wet := false
	for q in tiles(x, y, f.w, f.d):
		if not inside(q.x, q.y): return "This is outside your land"
		if is_water(q.x, q.y): return "You can't build on water"
		if road[q.y * M + q.x]: return "There is a road here"
		if bld[q.y * M + q.x] != 0 and bld[q.y * M + q.x] != moving: return "Something already stands here"
	if f.get("water", false):
		for j in range(-1, f.d + 1):
			for i in range(-1, f.w + 1):
				if (i == -1 or i == f.w) != (j == -1 or j == f.d): wet = wet or is_water(x + i, y + j)
		if not wet: return "It must stand next to water"
	return ""
func place(t: String, x: int, y: int) -> Dictionary:
	if why_not(t) != "" or spot(t, x, y) != "": return {}
	var f: Dictionary = Defs.B[t]; pay(f.cost); var o := {"id": next, "type": t, "x": x, "y": y, "w": f.w, "d": f.d, "lv": 1, "var": (next * 7 + seed) % int(f.get("variants", 1))}; next += 1; b[o.id] = o; _stand(o); built.emit(o); _after(); return o
func _stand(o: Dictionary) -> void:
	for q in tiles(o.x, o.y, o.w, o.d): bld[q.y * M + q.x] = o.id; bare[q.y * M + q.x] = 1
func move(o: Dictionary, x: int, y: int) -> bool:
	if spot(o.type, x, y, o.id) != "": return false
	var before := tiles(o.x, o.y, o.w, o.d)
	for q in before: bld[q.y * M + q.x] = 0
	o.x = x; o.y = y; _stand(o); moved.emit(o, before); _after(); return true
func remove(o: Dictionary) -> void:
	for q in tiles(o.x, o.y, o.w, o.d): bld[q.y * M + q.x] = 0
	b.erase(o.id); var c: Dictionary = Defs.B[o.type].cost
	for k in c: res[k] += floorf(c[k] * .5)
	pop = mini(pop, homes().room); removed.emit(o); _after()
func road_cost(x: int, y: int) -> Dictionary: return {"gold": 10, "wood": 4} if is_water(x, y) else {"gold": 2}
func can_road(x: int, y: int) -> bool: return inside(x, y) and road[y * M + x] == 0 and bld[y * M + x] == 0
func build_roads(l: Array) -> int:
	var done := []
	for q in l: if can_road(q.x, q.y) and has_all(road_cost(q.x, q.y)): pay(road_cost(q.x, q.y)); road[q.y * M + q.x] = 1; bare[q.y * M + q.x] = 1; done.append(q)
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
	if r.size(): roads.emit(r)
	if done.size(): cleared.emit(done); _after()
	return done.size()
# ---- what a building has around it
func on_road(o: Dictionary) -> bool:
	for i in o.w: if is_road(o.x + i, o.y - 1) or is_road(o.x + i, o.y + o.d): return true
	for j in o.d: if is_road(o.x - 1, o.y + j) or is_road(o.x + o.w, o.y + j): return true
	return false
func active(o: Dictionary) -> bool: return not Defs.B[o.type].road or on_road(o)
func near(o: Dictionary, t: String) -> bool:
	for a in b.values(): if a.type == t and active(a) and maxi(maxi(a.x - (o.x + o.w - 1), o.x - (a.x + a.w - 1)), maxi(a.y - (o.y + o.d - 1), o.y - (a.y + a.d - 1))) <= stat(a, "reach"): return true
	return false
func homes() -> Dictionary:
	var room := 0; var fine := 0; var houses := 0
	for o in b.values():
		if o.type == "cottage" and active(o):
			room += level(o).people
			if o.lv > 1: fine += level(o).people; houses += 1
	return {"room": room, "fine": fine, "houses": houses}
func checks(o: Dictionary) -> Array: # what a home needs to grow, as [text, done]
	if o.type != "cottage" or o.lv > 2: return []
	var c: Dictionary = Defs.B.cottage.levels[o.lv].cost; var l := [["A road beside it", on_road(o)], ["You are a " + Defs.RANKS[o.lv].name, rank >= o.lv]]
	if o.lv == 1: l.append_array([["A Village Well nearby", near(o, "well")], ["A Market nearby", near(o, "market")]])
	else: l.append(["A Tavern nearby", near(o, "tavern")])
	l.append(["Bread for everyone who lives here", bread_ok and res.bread >= 5 and made.bread >= (homes().fine + 7) * Defs.BREAD_EACH])
	for k in c: l.append(["%d %s" % [c[k], k], res[k] >= c[k]])
	return l
func why_no_upgrade(o: Dictionary) -> String:
	var l: Array = Defs.B[o.type].levels
	if o.lv >= l.size(): return "This is the highest level"
	if l[o.lv].get("rank", 0) > rank: return "Opens when you are a " + Defs.RANKS[l[o.lv].rank].name
	return missing(l[o.lv].cost)
func upgrade(o: Dictionary) -> bool:
	if o.type == "cottage" or why_no_upgrade(o) != "": return false
	pay(Defs.B[o.type].levels[o.lv].cost); o.lv += 1; upgrades += 1; grew.emit(o); _after(); return true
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
	for o in b.values(): n += Defs.B[o.type].get("keep", 0.0) * (1 + .5 * (o.lv - 1))
	return n * clampf(pop / 90.0, .12, 1.0)
func market_bonus() -> float: # the best three markets count
	var l := []; var n := 0.0
	for o in b.values(): if o.type == "market" and active(o): l.append(stat(o, "tax"))
	l.sort()
	for v in l.slice(-3): n += v
	return n
func taxes() -> float: # every villager pays by the home they live in
	var room := homes().room as int; var t := 0.0
	if room == 0: return 0.0
	for o in b.values(): if o.type == "cottage" and active(o): t += level(o).people * (level(o).tax if bread_ok else 1.6)
	return t * pop / room * (1 + market_bonus()) * (.8 + happy / 250.0)
func joy_parts() -> Array:
	var joy := 0.0
	for o in b.values(): if active(o): joy += stat(o, "joy")
	var l := [["Just living here", 35], ["Nice places", roundi(52 * minf(1.25, joy / (4 + pop * .2)))]]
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
		var w: float = st.get(o.id, 0) / float(t.workers) * (slow if t.job > 1 else 1.0); var mult: float = level(o).get("mult", 1.0); var why := "" if on_road(o) else "road"
		if why == "" and w <= 0: why = "people"
		for k in t.get("uses", {}): var need: float = t.uses[k] * mult * w * f; var left: float = maxf(0, res[k] - (40.0 if k == "wood" else 0.0)); if need > left: w *= left / need; if left < .5: why = k
		for k in t.get("uses", {}): res[k] -= t.uses[k] * mult * w * f; used[k] += t.uses[k] * mult * w
		for k in t.makes: res[k] += t.makes[k] * mult * w * f; made[k] += t.makes[k] * mult * w
		work[o.id] = {"w": w, "why": why}
	var H := homes(); var bn: float = pop * (H.fine / float(maxi(1, H.room))) * Defs.BREAD_EACH; bread_ok = res.bread >= bn * f; var eatb := minf(res.bread, bn * f); res.bread -= eatb; used.bread += eatb / f
	var tax := taxes(); var run := running(); res.gold += (tax - run) * f; made.gold = tax; used.gold = run; broke = res.gold < 0
	if broke: res.gold = 0.0; say("You can't pay the wages. Workshops slow down until there is gold again. More homes bring more taxes.", false, "broke", 90)
	var eat: float = pop * Defs.EAT; used.food += eat; res.food -= eat * f
	if res.food < 0: var spare := minf(maxf(0, res.bread - bn), -res.food); res.bread -= spare; res.food += spare; used.bread += spare / f
	hungry = res.food < -.01; res.food = maxf(res.food, 0)
	if not bread_ok and H.fine > 0: say("Houses are out of bread, so they pay less.", false, "bread", 120)
	_g += 1
	if _g % 3 == 0: _slow_tick(H, eat)
	var sum := 0; for p in joy_parts(): sum += p[1]
	happy = clampi(sum, 0, 100); changed.emit()
func _slow_tick(H: Dictionary, eat: float) -> void: # every 15 seconds
	pop = mini(pop, H.room); var spare: float = made.food - eat * 1.15 + res.food / 4.0
	if hungry:
		if pop > 4: pop = maxi(4, pop - maxi(1, roundi((eat - made.food) * .2))); say("Not enough food, so some people left. Build a Vegetable Farm or a Fishing Hut.", false, "hunger", 60)
	elif pop < H.room and (spare >= 1 or pop < 6): pop += clampi(roundi((H.room - pop) * .3 * (.5 + happy / 100.0)), 1, maxi(1, floori(spare)) if pop >= 6 else 6); pop = mini(pop, H.room)
	var n := 0
	for o in b.values(): if n < 2 and o.type == "cottage" and o.lv < 3 and checks(o).all(func(c): return c[1]): pay(Defs.B.cottage.levels[o.lv].cost); o.lv += 1; n += 1; grew.emit(o); say("A home grew into a %s." % level(o).name, true)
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
		1: return count("cottage") >= 1
		2: return count("veg") >= 1
		3: return count("lumber") >= 1
		4: return count("cottage") >= 3
		5: return count("well") >= 1
		6: return count("quarry") >= 1
		7: return rank >= 1
		8: return count("sawmill") >= 1
		9: return res.bread > 0
		10: return count("market") >= 1
		11: return upgrades > 0
		12: return rank >= 2
		13: return count("tavern") >= 1
	return rank >= 3
# ---- saving
func pack() -> Dictionary: return {"v": 1, "seed": seed, "road": Marshalls.raw_to_base64(road), "bare": Marshalls.raw_to_base64(bare), "b": b.values(), "next": next, "res": res, "pop": pop, "happy": happy, "rank": rank, "goal": goal, "upgrades": upgrades, "clock": clock, "played": played, "rates": [made, used], "bread": bread_ok}
static func unpack(s: Dictionary) -> Village:
	var v := Village.new(int(s.seed)); v.road = Marshalls.base64_to_raw(s.road); v.bare = Marshalls.base64_to_raw(s.bare)
	for o in s.b: for k in ["id", "x", "y", "w", "d", "lv", "var"]: o[k] = int(o[k])
	for o in s.b: v.b[o.id] = o; for q in v.tiles(o.x, o.y, o.w, o.d): v.bld[q.y * M + q.x] = o.id
	for k in Defs.RES: v.res[k] = float(s.res.get(k, 0)); v.made[k] = float(s.rates[0].get(k, 0)); v.used[k] = float(s.rates[1].get(k, 0))
	v.next = int(s.next); v.pop = int(s.pop); v.happy = int(s.happy); v.rank = int(s.rank); v.goal = int(s.goal); v.upgrades = int(s.upgrades); v.clock = s.clock; v.played = s.played; v.bread_ok = s.bread; return v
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
func doors(o: Dictionary) -> Array:
	var l := []
	for i in o.w: l.append_array([Vector2i(o.x + i, o.y + o.d), Vector2i(o.x + i, o.y - 1)])
	for j in o.d: l.append_array([Vector2i(o.x + o.w, o.y + j), Vector2i(o.x - 1, o.y + j)])
	return l.filter(func(q): return is_road(q.x, q.y))
