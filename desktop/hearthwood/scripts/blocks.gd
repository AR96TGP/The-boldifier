class_name Blocks
# Houses of any shape, the stone floors on their roofs, and how you get up there.
# The upper levels are more rows of the same map. A band is a height: band 3 lies three steps above the grass, and its rows begin at 3 * 128.
# So whatever looks for its neighbours finds only what stands equally high, and nothing else had to learn about height.
const PITCH := 128; const BANDS := 11; const ROWS := PITCH * BANDS
const RISE := .45 # one band, one story
const HANG := 2 # so far a floor reaches out from what holds it: from both sides that makes four
const WIDE := 4 # as wide as this has to be for a flat roof
const N4: Array[Vector2i] = [Vector2i(0, -1), Vector2i(1, 0), Vector2i(0, 1), Vector2i(-1, 0)]
const FLOOR := {"gold": 25, "stone": 6}; const DECK := {"gold": 60, "stone": 15}; const STAIR := {"gold": 60, "stone": 20} # for every tile; a stair for every band
const PACE := 2.5 # seconds for one block of one story
const LAYING := 60.0 # seconds until a stone floor is ready
const HURRY := 5 # gold for every second you do not want to wait. Gold from the game, never money
const RUN := [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5] # how many tiles a straight stair needs for so many bands
const NO_ROOF := ["veg", "farm", "garden", "windmill", "farmstead", "greenhouse", "orchidhouse", "goldenmill", "millbakery", "teagarden", "rosefountain", "beekeeper"] # these want the sun
const ON_EARTH := ["quarry", "lumber", "fishing", "port", "harbour", "boatbuilder", "stonecutter", "forester", "camp", "dock"] # and these want the ground
static func band(y: int) -> int: return y >> 7
static func fold(y: int) -> int: return y & 127
static func down(q: Vector2i) -> Vector2i: return Vector2i(q.x, q.y & 127)
static func up(q: Vector2i, b: int) -> Vector2i: return Vector2i(q.x, (q.y & 127) + b * PITCH)
static func high(b: int) -> float: return b * RISE
static func at(q: Vector2i) -> int: return q.y * Defs.MAP + q.x
static func set_of(l: Array) -> Dictionary:
	var d := {}; for q in l: d[q] = true
	return d
# ---- one house, whatever its shape
static func parts(o: Dictionary) -> bool: return o.get("shape", "") == "free"
static func cells(o: Dictionary) -> Array: return o.cells.map(func(c): return Vector2i(c[0] + o.x, c[1] + o.y))
static func todo(o: Dictionary) -> Array: return o.todo.cells.map(func(c): return Vector2i(c[0], c[1])) if o.has("todo") else []
static func arches(o: Dictionary) -> Array: return o.get("arch", []).map(func(c): return Vector2i(c[0] + o.x, c[1] + o.y))
static func frame(o: Dictionary, l: Array, arch := []) -> void: # gives a house these blocks
	var lo := Vector2i(9999, 9999); var hi := Vector2i(-9999, -9999)
	for q in l + todo(o): lo = lo.min(q); hi = hi.max(q)
	o.x = lo.x; o.y = lo.y; o.w = hi.x - lo.x + 1; o.d = hi.y - lo.y + 1; o.cells = l.map(func(q): return [q.x - lo.x, q.y - lo.y]); o.arch = arch.map(func(q): return [q.x - lo.x, q.y - lo.y])
static func loosen(v: Village, o: Dictionary) -> void: # one of the old shapes becomes one made of parts
	if parts(o): return
	var l := v.house_tiles(o); v._leave(o)
	if o.garden: for k in Defs.GARDEN: v.res[k] += Defs.GARDEN[k] * Homes.garden(o.shape, o.turn).size()
	if not o.has("cost"): o.cost = v.worth(o)
	o.garden = false; o.shape = "free"; o.turn = 0; o.clear = 1; frame(o, l); v._stand(o)
static func inner(l: Array) -> int: var d := set_of(l); return l.filter(func(q): return N4.all(func(s): return d.has(q + s))).size()
static func beds(o: Dictionary) -> int: # rooms: two for every block and story, one in the middle without an outside wall
	var l := cells(o); var d := set_of(l); var arch := set_of(arches(o)); var n := 0
	for q in l: n += (o.lv - (o.get("clear", 1) if arch.has(q) else 0)) * (1 if N4.all(func(s): return d.has(q + s)) else 2)
	return n
static func is_garden(v: Village, q: Vector2i) -> bool: var o: Dictionary = v.b.get(v.bld[at(q)], {}); return o.get("garden", false) and not q in v.house_tiles(o) # it goes when its house gets a free shape, so you can build there
static func unbuilt(v: Village, l: Array) -> Array: return l.filter(func(q): return v.bld[at(q)] == 0 or is_garden(v, q)) # what the builders would have to make
static func one_piece(l: Array) -> bool: return l.is_empty() or reach([l[0]], set_of(l)).size() == l.size()
static func reach(from: Array, d: Dictionary) -> Dictionary:
	var seen := set_of(from); var line := from.duplicate()
	while not line.is_empty():
		var q: Vector2i = line.pop_back()
		for s in N4: if d.has(q + s) and not seen.has(q + s): seen[q + s] = true; line.append(q + s)
	return seen
static func flat(l: Array) -> Array: # the part of a roof where a square of four by four fits
	var d := set_of(l); var out := {}
	if l.size() < WIDE * WIDE: return []
	for q in l:
		var all := true
		for j in WIDE: for i in WIDE: if all and not d.has(q + Vector2i(i, j)): all = false
		if all: for j in WIDE: for i in WIDE: out[q + Vector2i(i, j)] = true
	return out.keys()
static func floor_band(o: Dictionary) -> int: return band(o.y) + o.lv + 1
static func floor_tiles(o: Dictionary) -> Array: var b := floor_band(o); return flat(cells(o)).map(func(q): return up(q, b)) if parts(o) else []
static func tall(o: Dictionary) -> int: # how many bands it fills
	if o.type == "house": return maxi(o.lv, o.todo.lv if o.has("todo") else 0) + 1 + (0 if o.has("floor") else 1)
	if Defs.B[o.type].cat in ["land", "wonder"]: return BANDS
	return {"hall": [4, 4, 5, 6, 10, 10][mini(o.lv, 5)], "bench": 2, "well": 2, "garden": 2, "inn": 5, "townsquare": 6}.get(o.type, 4)
# ---- what lies above and below
static func level(v: Village, q: Vector2i) -> int: return 0 if q.y < PITCH else v.stone[at(q)] # 0 the grass, 1 and 2 the floors
static func over(v: Village, q: Vector2i) -> int: # the band of the next floor or building above, or a high number
	if v.lofts == 0: return 99
	for b in range(band(q.y) + 1, BANDS): var i := at(up(q, b)); if v.stone[i] or v.bld[i]: return b
	return 99
static func under(v: Village, q: Vector2i) -> int: # the band where the next thing below ends
	for b in range(band(q.y) - 1, -1, -1):
		var p := up(q, b); var o: Dictionary = v.b.get(v.bld[at(p)], {}); if not o.is_empty(): return b + tall(o)
		if v.stone[at(p)] or v.road[at(p)]: return b + 2
	return 0
static func head_room(v: Village, l: Array, bands: int) -> bool: return v.lofts == 0 or l.all(func(q): return over(v, q) - band(q.y) >= bands)
# ---- plans: you draw a house, and the builders make it block by block
static func why_no_plan(v: Village, l: Array, lv: int, clear := 0) -> String: # l: every block you drew, on free land or on houses of yours
	if l.is_empty(): return "Draw a few blocks first"
	var hold := houses(v, l); var all := set_of(l); var fresh := unbuilt(v, l)
	if fresh.is_empty() and hold.size() == 1 and lv <= hold[0].lv: return "This is all there already"
	for o in hold:
		if o.has("todo"): return "The builders are still busy with this house"
		for q in v.house_tiles(o): all[q] = true
		if o.lv != lv and locked(v, o) != "": return locked(v, o) + ", so it keeps its height"
		if o.lv > lv: return "One house has the same height everywhere. This one has %d stories already" % o.lv
	if not one_piece(all.keys()): return "All blocks have to touch"
	for q in fresh: var why := "" if is_garden(v, q) else why_no_block(v, q, lv, clear); if why != "": return why
	if lv > 1 and v.rank < lv - 1: return "So high needs a %s first" % Defs.RANKS[lv - 1].hall
	var probe := {"x": l[0].x, "y": l[0].y, "w": 1, "d": 1, "type": "house", "id": 0}; for q in all: var hi := Vector2i(maxi(probe.x + probe.w, q.x + 1), maxi(probe.y + probe.d, q.y + 1)); probe.x = mini(probe.x, q.x); probe.y = mini(probe.y, q.y); probe.w = hi.x - probe.x; probe.d = hi.y - probe.y
	for i in range(2, lv + 1): if not v.near(probe, Defs.STORY[i].near): return "%d stories need a %s nearby" % [i, Defs.B[Defs.STORY[i].near].name]
	if not head_room(v, all.keys(), lv + 2): return "Something hangs above it, so it can't be this high"
	return ""
static func why_no_block(v: Village, q: Vector2i, lv: int, clear := 0) -> String:
	if not v.owns(q.x, q.y): return "This is outside your land" if q.y < PITCH else "There is no floor here"
	if v.is_water(q.x, q.y) and not v.is_road(q.x, q.y): return "You can't build on water"
	if v.wharf.has(q): return "The boats need this place"
	if v.bld[at(q)]: return "Something already stands here"
	if v._on_steps.has(q): return "A stair stands here"
	if v.road[at(q)] or v.canal[at(q)]:
		if lv <= maxi(1, clear): return "To hang over a street or a canal it needs %d stories" % (maxi(1, clear) + 1)
	return ""
static func houses(v: Village, l: Array) -> Array: # which of your houses these tiles belong to
	var ids := {}; for q in l: var o: Dictionary = v.b.get(v.bld[at(q)], {}) if Village.inside(q.x, q.y) else {}; if o.get("type", "") == "house": ids[o.id] = o
	return ids.values()
static func plan(v: Village, l: Array, lv: int, clear := 0) -> Dictionary: # clear: how many stories stay open where a street or a canal goes through; above the grass too when it is more than 0
	if not v.may_free() or why_no_plan(v, l, lv, clear) != "": return {}
	var fresh := unbuilt(v, l); var hold := houses(v, l); var o: Dictionary
	if hold.is_empty():
		o = v.fresh("house"); o.shape = "free"; o.cells = []; o.arch = []; o.clear = maxi(1, clear); o.id = v.next; v.next += 1; o.cost = {}; o.lv = 1; v.b[o.id] = o; o.x = l[0].x; o.y = l[0].y; o["var"] = (o.id * 7 + v.seed) % 5
	else: o = _melt(v, hold); v._leave(o)
	var open := fresh.filter(func(q): return clear > 0 or v.road[at(q)] or v.canal[at(q)]); if not open.is_empty(): o.clear = maxi(o.get("clear", 1), clear)
	var had := cells(o); var was := arches(o); o.todo = {"cells": fresh.map(func(q): return [q.x, q.y]), "open": open.map(func(q): return [q.x, q.y]), "lv": lv, "n": 0, "paid": {}}; frame(o, had, was); v._stand(o); v.plans.append(o.id); v.planned.emit(o); v._after(); return o
static func _melt(v: Village, l: Array) -> Dictionary: # several houses that a plan touches are one from now on
	for o in l: loosen(v, o)
	var a: Dictionary = l[0]; var low: int = l.reduce(func(n, o): return mini(n, o.lv), 9)
	for o in l: for k in o.get("cost", {}): o.cost[k] = int(o.cost[k])
	for o in l: for i in range(low + 1, o.lv + 1): for k in Defs.STORY[i].cost: var back: int = Defs.STORY[i].cost[k] * o.cells.size(); v.res[k] += back; o.cost[k] = maxi(0, o.get("cost", {}).get(k, 0) - back) # they build these stories again, so nobody pays twice
	for o in l.slice(1):
		var all := cells(a) + cells(o); var arch := arches(a) + arches(o); v._leave(o); v._leave(a); v.b.erase(o.id); a.lv = mini(a.lv, o.lv); for k in o.get("cost", {}): a.cost[k] = a.cost.get(k, 0) + o.cost[k]
		if a.has("floor") and o.has("floor"): v.lofts -= 1
		floors(a, o); frame(a, all, arch); v._stand(a); v.removed.emit(o)
	return a
static func floors(a: Dictionary, o: Dictionary) -> void: # two houses with a floor become one: it stays, and what it cost, too
	if not o.has("floor"): return
	if not a.has("floor"): a.floor = o.floor; a.laid = o.get("laid", false); a.due = o.get("due", 0.0); a.floor_paid = o.get("floor_paid", {}).duplicate(); return
	a.laid = a.get("laid", false) and o.get("laid", false); a.floor = maxi(a.floor, o.floor); a.due = maxf(a.get("due", 0.0), o.get("due", 0.0)); var paid: Dictionary = a.get("floor_paid", {}).duplicate(); for k in o.get("floor_paid", {}): paid[k] = paid.get(k, 0) + o.floor_paid[k]
	a.floor_paid = paid
static func units(o: Dictionary) -> int: # how many blocks of one story there are to make
	if not o.has("todo"): return 0
	return o.todo.cells.size() * o.todo.lv + o.cells.size() * (o.todo.lv - o.lv)
static func unit(o: Dictionary, i: int) -> Array: # which block comes next: [tile, story]
	var a := todo(o); var n: int = a.size() * o.lv; if i < n: return [a[i % a.size()], i / a.size() + 1]
	var all := cells(o) + a; i -= n; return [all[i % all.size()], o.lv + 1 + i / all.size()]
static func unit_cost(v: Village, o: Dictionary, i: int) -> Dictionary: var s: int = unit(o, i)[1]; return v.price("house") if s == 1 else Defs.STORY[s].cost
static func plan_cost(v: Village, l: Array, lv: int) -> Dictionary: # about how much all of it will take
	var c := {}; var add := func(d: Dictionary, n: int): for k in d: c[k] = c.get(k, 0) + d[k] * n
	var fresh := unbuilt(v, l).size(); add.call(v.price("house", fresh / 2), fresh); var hold := houses(v, l)
	for i in range(2, lv + 1): add.call(Defs.STORY[i].cost, fresh + hold.reduce(func(n, o): return n + (v.house_tiles(o).size() if o.lv < i else 0), 0))
	return c
static func work(v: Village, dt: float) -> void: # one team of builders, and the first plan that can go on
	if v.played >= v.floor_due: dry(v)
	if v.plans.is_empty(): return
	v._builders += dt
	while v._builders >= PACE and not v.plans.is_empty():
		v._builders -= PACE; var went := false
		for id in v.plans:
			var o: Dictionary = v.b[id]; var c := unit_cost(v, o, o.todo.n); o.todo.wait = v.missing(c)
			if o.todo.wait != "": continue
			v.pay(c); for k in c: o.todo.paid[k] = o.todo.paid.get(k, 0) + c[k]
			o.todo.n += 1; went = true; if o.todo.n >= units(o): finish(v, o)
			else: v.brick.emit(o)
			break
		if not went: v._builders = 0.0
	if v.plans.is_empty(): v._builders = 0.0
static func finish(v: Village, o: Dictionary) -> void:
	var t: Dictionary = o.todo; var l := cells(o) + todo(o); var arch: Array = arches(o) + t.open.map(func(c): return Vector2i(c[0], c[1])); v._leave(o); o.erase("todo"); v.plans.erase(o.id); o.lv = t.lv
	for k in t.paid: o.cost[k] = o.cost.get(k, 0) + t.paid[k]
	frame(o, l, arch); v._stand(o); v.raised.emit(o); v.finished.emit(o); v._after()
static func drop(v: Village, o: Dictionary) -> void: # you change your mind: what the builders used comes back
	if not o.has("todo"): return
	v._leave(o); for k in o.todo.paid: v.res[k] += o.todo.paid[k]
	var had := cells(o); var arch := arches(o); o.erase("todo"); v.plans.erase(o.id)
	if had.is_empty(): v.b.erase(o.id); v.removed.emit(o); v._after(); return
	var one: Array = reach([had[0]], set_of(had)).keys(); var rest := had.filter(func(q): return not q in one); var all := had.size(); var cost: Dictionary = o.get("cost", {}).duplicate()
	var part := func(e: Dictionary, l: Array): e.cost = {}; for k in cost: e.cost[k] = int(cost[k] * l.size() / float(all))
	if not rest.is_empty(): part.call(o, one)
	frame(o, one, arch.filter(func(q): return q in one)); v._stand(o); v.raised.emit(o)
	while not rest.is_empty(): # the blocks between two houses were never made, so they are two houses again
		var l: Array = reach([rest[0]], set_of(rest)).keys(); rest = rest.filter(func(q): return not q in l)
		var e := v.fresh("house"); e.shape = "free"; e.cells = []; e.arch = []; e.clear = o.get("clear", 1); e.id = v.next; v.next += 1; e.lv = o.lv; e.x = l[0].x; e.y = l[0].y; e.born = o.get("born", 0.0); e["var"] = (e.id * 7 + v.seed) % 5; part.call(e, l)
		v.b[e.id] = e; frame(e, l, arch.filter(func(q): return q in l)); v._stand(e); v.placed.emit(e)
	v._after()
static func first(v: Village, id: int) -> void: v.plans.erase(id); v.plans.push_front(id); v.changed.emit()
static func why_no_off(v: Village, o: Dictionary, l: Array) -> String: # taking single blocks away
	if o.has("todo"): return "The builders are still busy with this house"
	var d := set_of(l); var rest := v.house_tiles(o).filter(func(q): return not d.has(q)); if rest.is_empty(): return "To take all of it away, click the house and choose Demolish"
	if not one_piece(rest): return "Then the house would fall into two pieces"
	if o.has("floor"):
		var stay := set_of(flat(rest).map(func(q): return up(q, floor_band(o))))
		if stay.is_empty(): return "Its floor needs four by four blocks. Take the floor away first"
		for q in floor_tiles(o): if not stay.has(q) and used(v, q): return "Something stands above these blocks"
	return ""
static func take_off(v: Village, o: Dictionary, l: Array) -> bool:
	if why_no_off(v, o, l) != "": return false
	loosen(v, o); var d := set_of(l); var n: int = o.cells.size(); var off := cells(o).filter(func(q): return d.has(q)); if off.is_empty(): return false
	var back := {}; for k in o.cost: back[k] = floori(o.cost[k] * off.size() / float(n)); o.cost[k] -= back[k]
	v._leave(o); frame(o, cells(o).filter(func(q): return not d.has(q)), arches(o).filter(func(q): return not d.has(q))); v._stand(o); v.give_back(back, o); v.pop = mini(v.pop, v.homes().room); v.raised.emit(o); v._after(); return true
# ---- gates: a street or a canal goes through a house
static func why_no_gate(v: Village, q: Vector2i) -> String:
	var o: Dictionary = v.b.get(v.bld[at(q)], {}) if Village.inside(q.x, q.y) else {}; if o.get("type", "") != "house" or not v.may_free(): return "Something already stands here"
	if o.has("todo"): return "The builders are still busy with this house"
	if q in arches(o) if parts(o) else false: return ""
	return "This house needs a second story first" if o.lv < 2 else ("" if q in v.house_tiles(o) else "Something already stands here")
static func open_gate(v: Village, q: Vector2i) -> void:
	var o: Dictionary = v.b[v.bld[at(q)]]; loosen(v, o); var l := arches(o); if q in l: return
	l.append(q); frame(o, cells(o), l); if not v._gated.has(o.id): v._gated[o.id] = o
static func gate_done(v: Village) -> void: for o in v._gated.values(): v._roadside.erase(o.id); v._canalside.erase(o.id); v.raised.emit(o)
static func shut(v: Village, o: Dictionary, q: Vector2i) -> bool: # nothing goes through here any more, so it gets its rooms back
	if v.road[at(q)] or v.canal[at(q)]: return false
	frame(o, cells(o), arches(o).filter(func(p): return p != q)); v._roadside.erase(o.id); v.raised.emit(o); v._after(); return true
static func through(v: Village, o: Dictionary, by: Callable) -> bool: return parts(o) and arches(o).any(func(q): return by.call(q.x, q.y))
# ---- the stone floor
static func used(v: Village, q: Vector2i) -> bool: return v.bld[at(q)] != 0 or v.road[at(q)] != 0 or v.canal[at(q)] != 0 or v.deco.values().any(func(d): return Village.deco_tile(d) == q)
static func hangs_on(v: Village, o: Dictionary) -> bool: return floor_tiles(o).any(func(q): return N4.any(func(s): return v.decks.has(q + s)))
static func locked(v: Village, o: Dictionary) -> String: # "" when nothing holds it
	if o.type != "house" or not o.has("floor"): return ""
	if floor_tiles(o).any(func(q): return used(v, q)): return "Something stands on its roof"
	return "A floor in the air hangs on it" if hangs_on(v, o) else ""
static func why_no_floor(v: Village, o: Dictionary) -> String:
	if not v.may_climb(): return "Floors on roofs come with the Empire"
	if o.has("floor"): return "It has a floor already"
	if o.has("todo"): return "The builders are still busy with this house"
	if not parts(o) or flat(cells(o)).is_empty(): return "A floor needs a roof of four by four blocks"
	if level_of(v, o) >= 2: return "Three levels is as high as it can be"
	return v.missing(floor_cost(o))
static func level_of(v: Village, o: Dictionary) -> int: return level(v, Vector2i(o.x + (o.cells[0][0] if o.has("cells") and not o.cells.is_empty() else 0), o.y + (o.cells[0][1] if o.has("cells") and not o.cells.is_empty() else 0)))
static func floor_cost(o: Dictionary) -> Dictionary: var n := flat(cells(o)).size(); return {"gold": FLOOR.gold * n, "stone": FLOOR.stone * n}
static func lay(v: Village, o: Dictionary) -> bool: # ready in a minute
	if not v.may_climb() or why_no_floor(v, o) != "": return false
	v.pay(floor_cost(o)); o.floor = v.day(); o.floor_paid = floor_cost(o); o.due = v.played + LAYING; v.floor_due = minf(v.floor_due, o.due); v.lofts += 1; v.raised.emit(o); v._after(); return true
static func ready(v: Village, o: Dictionary) -> bool: return o.has("floor") and o.get("laid", false)
static func laying(o: Dictionary) -> bool: return o.has("floor") and not o.get("laid", false)
static func dry(v: Village) -> void: # every floor whose minute is over
	for o in v.b.values(): if laying(o) and v.played >= o.get("due", 0.0): v._leave(o); o.laid = true; v._stand(o); v.floored.emit(o); v._after()
	look_due(v)
static func look_due(v: Village) -> void: v.floor_due = v.b.values().reduce(func(n, o): return minf(n, o.get("due", 0.0)) if laying(o) else n, INF)
# ---- how long it takes, and what it costs not to wait
static func own_time(v: Village, o: Dictionary) -> float: # seconds of work on this one alone
	return (units(o) - o.todo.n) * PACE if o.has("todo") else (maxf(0.0, o.due - v.played) if laying(o) else 0.0)
static func time_left(v: Village, o: Dictionary) -> float: # until it is ready: the team makes one house after the other, but never stands still beside one that waits for goods
	if not o.has("todo"): return own_time(v, o)
	var t := 0.0; for id in v.plans.slice(0, maxi(0, v.plans.find(o.id))): if v.b[id].todo.get("wait", "") == "": t += own_time(v, v.b[id])
	return maxf(0.0, t + own_time(v, o) - v._builders)
static func hurry_cost(v: Village, o: Dictionary) -> Dictionary: # all that is still to be paid for anyway, and some gold for the time
	var c := {}; if o.has("todo"):
		var fresh: int = o.todo.cells.size(); var all: int = fresh + o.cells.size(); var first_: Dictionary = v.price("house"); var per := {}
		for i in range(o.todo.n, units(o)): var s: int = i / fresh + 1 if i < fresh * o.lv else o.lv + 1 + (i - fresh * o.lv) / all; per[s] = per.get(s, 0) + 1
		for s in per: var one: Dictionary = first_ if s == 1 else Defs.STORY[s].cost; for k in one: c[k] = c.get(k, 0) + one[k] * per[s]
	c.gold = c.get("gold", 0) + ceili(own_time(v, o)) * HURRY; return c
static func hurry(v: Village, o: Dictionary) -> bool: # ready at once
	if not o.has("todo") and not laying(o): return false
	var c := hurry_cost(v, o); if v.missing(c) != "": return false
	v.pay(c); if not o.has("todo"): o.due = v.played; dry(v); return true
	c.gold -= ceili(own_time(v, o)) * HURRY; for k in c: o.todo.paid[k] = o.todo.paid.get(k, 0) + c[k] # the house is worth what it is made of, not the hurry
	o.todo.n = units(o); finish(v, o); return true
static func why_no_lift(v: Village, o: Dictionary) -> String: return locked(v, o)
static func lift(v: Village, o: Dictionary) -> bool: # the tiles come back
	if not o.has("floor") or locked(v, o) != "": return false
	v._leave(o); v.give_back(o.get("floor_paid", {}), {"born": -9e9 if o.laid else v.played} if o.has("laid") else {"born": v.played}); o.erase("floor"); o.erase("laid"); o.erase("due"); o.erase("floor_paid"); v.lofts -= 1; v._stand(o); v.raised.emit(o); v._after(); return true
static func stamp(v: Village, o: Dictionary, on: bool) -> void: # its floor in the map of the levels
	if not ready(v, o): return
	var n := level_of(v, o) + 1; for q in floor_tiles(o): v.stone[at(q)] = n if on else 0
# ---- floors that hang in the air, from one roof to the other
static func why_no_deck(v: Village, q: Vector2i) -> String: # one tile of it
	if q.y < PITCH or not Village.inside(q.x, q.y): return "This is only for the upper levels"
	if v.stone[at(q)]: return "There is a floor already"
	var g := down(q); if v.mine[Land.piece(g.x, g.y)] != 3: return "This is outside your land"
	if v.bld[at(q)]: return "Something already stands here"
	for b in range(band(q.y) - 1, -1, -1):
		var o: Dictionary = v.b.get(v.bld[at(up(q, b))], {}); if o.is_empty(): continue
		if o.type in NO_ROOF or Defs.B[o.type].cat in ["land", "wonder"]: return "%s needs the open sky" % v.name_of(o)
		if b + tall(o) > band(q.y): return "%s is too high to build over it" % v.name_of(o)
		break
	return "" if over(v, q) - band(q.y) >= 3 else "There is not enough room below the next floor"
static func why_no_decks(v: Village, l: Array) -> String:
	for q in l: var why := why_no_deck(v, q); if why != "": return why
	var all := v.decks.duplicate(); for q in l: all[q] = true
	var piece := reach(l.slice(0, 1), all); if l.any(func(q): return not piece.has(q)): return "Draw one piece at a time"
	var who := {}; var ways := {}
	for q in piece: for i in 4: var p: Vector2i = q + N4[i]; if v.stone[at(p)] and not all.has(p): who[v._floor_of(p)] = true; ways[i] = true
	if who.size() < 2 and not (ways.has(0) and ways.has(2) or ways.has(1) and ways.has(3)): return "It has to touch a floor on both sides"
	if pillars(v, piece) == null: return "So long needs pillars, and there is no free spot below for one"
	return v.missing(deck_cost(l))
static func deck_cost(l: Array) -> Dictionary: return {"gold": DECK.gold * l.size(), "stone": DECK.stone * l.size()}
static func pillars(v: Village, piece: Dictionary): # where they stand, or null when there is no place for them
	var out := []; var far := {}; var line := []
	for q in piece: if N4.any(func(s): return v.stone[at(q + s)] and not piece.has(q + s)): far[q] = 1; line.append(q)
	while true:
		var i := 0
		while i < line.size():
			var q: Vector2i = line[i]; i += 1; if far[q] >= HANG: continue
			for s in N4: if piece.has(q + s) and far.get(q + s, 99) > far[q] + 1: far[q + s] = far[q] + 1; line.append(q + s)
		var rest := piece.keys().filter(func(q): return not far.has(q)); if rest.is_empty(): return out
		var edge := rest.filter(func(q): return N4.any(func(s): return far.has(q + s))); var spot := edge.filter(func(q): return stands(v, q)); if spot.is_empty(): spot = rest.filter(func(q): return stands(v, q))
		if spot.is_empty(): return null
		far[spot[0]] = 0; line = [spot[0]]; out.append(spot[0])
	return out
static func stands(v: Village, q: Vector2i) -> bool: # a pillar needs a free tile below
	for b in range(band(q.y) - 1, -1, -1):
		var p := up(q, b); if b > 0 and v.stone[at(p)] == 0: continue
		return v.bld[at(p)] == 0 and v.road[at(p)] == 0 and not v.soaked(p.x, p.y)
	return false
static func under_floor(v: Village, q: Vector2i) -> float: # how high the ground is where a pillar stands
	for b in range(band(q.y) - 1, 0, -1): if v.stone[at(up(q, b))]: return high(b)
	return 0.0
static func deck(v: Village, l: Array) -> bool:
	if not v.may_climb() or why_no_decks(v, l) != "": return false
	v.pay(deck_cost(l)); var n := 1
	for q in l: for s in N4: n = maxi(n, v.stone[at(q + s)])
	for q in l: v.decks[q] = n; v.stone[at(q)] = n
	v.lofts += 1; _pillars(v); v.decked.emit(l); v._after(); return true
static func undeck(v: Village, q: Vector2i) -> bool: # the whole piece goes, when it is empty
	var l := reach([q], v.decks).keys(); if not v.decks.has(q) or l.any(func(p): return used(v, p)): return false
	for p in l: v.decks.erase(p); v.stone[at(p)] = 0
	var c := deck_cost(l); for k in c: v.safe[k] += c[k]
	_pillars(v); v.decked.emit(l); v._after(); return true
static func _pillars(v: Village) -> void:
	v.posts = []; var left := v.decks.duplicate()
	while not left.is_empty():
		var piece := reach([left.keys()[0]], left); var l = pillars(v, piece); if l != null: v.posts.append_array(l)
		for q in piece: left.erase(q)
# ---- stairs: the road climbs by itself
static func stair(v: Village, low: Vector2i, top: Vector2i, back: Array = []) -> Dictionary: # back: the tiles of your line before the last one, the nearest first. With room it is a wide stair, else a small tower
	var n := band(top.y) - band(low.y); var need: int = RUN[mini(n, 10)]; var way := down(top) - down(low); var l := [low]
	for i in range(1, need): var q := low - way * i; if i - 1 < back.size() and back[i - 1] == q and lone(v, q, way) and v.bld[at(q)] == 0 and over(v, q) >= band(top.y) + 2: l.append(q)
	var last: Vector2i = l[-1] - way; if l.size() < need or not lone(v, low, way) or not last in back: l = [low]
	return {"tiles": l.map(func(q): return [q.x, q.y]), "top": [top.x, top.y], "way": [way.x, way.y], "kind": "wide" if l.size() == need and last in back else "tower", "n": n}
static func lone(v: Village, q: Vector2i, way: Vector2i) -> bool: var side := Vector2i(way.y, way.x); return v.owns(q.x, q.y) and not v.soaked(q.x, q.y) and not v.is_road(q.x + side.x, q.y + side.y) and not v.is_road(q.x - side.x, q.y - side.y)
static func why_no_stair(v: Village, low: Vector2i, top: Vector2i) -> String:
	if v._on_steps.has(low): return "A stair stands here already"
	if not v.owns(low.x, low.y) or v.bld[at(low)] or v.soaked(low.x, low.y) or v.wharf.has(low): return "The stair needs a free tile beside the wall"
	return "" if over(v, low) >= band(top.y) + 2 else "There is no room above for a stair"
static func climb(v: Village, s: Dictionary) -> bool:
	var c := {"gold": STAIR.gold * s.n, "stone": STAIR.stone * s.n}; if v.missing(c) != "": return false
	v.pay(c); s.cost = c; v.steps.append(s); links(v); v.stepped.emit(); return true
static func links(v: Village) -> void: # which tile leads to which
	v._on_steps = {}; v._climbs = {}
	for s in v.steps:
		var t := Vector2i(s.top[0], s.top[1]); var a := Vector2i(s.tiles[0][0], s.tiles[0][1]); for q in s.tiles: v._on_steps[Vector2i(q[0], q[1])] = s
		for e in [[a, t], [t, a]]: if not v._climbs.has(e[0]): v._climbs[e[0]] = []
		v._climbs[a].append(t); v._climbs[t].append(a)
	v._lanes_old = true
static func drop_stair(v: Village, q: Vector2i) -> Array: # a stair always goes as a whole; what is left is the street
	var gone := v.steps.filter(func(s): return s.tiles.any(func(p): return p[0] == q.x and p[1] == q.y) or s.top[0] == q.x and s.top[1] == q.y); if gone.is_empty(): return []
	for s in gone: v.steps.erase(s); for k in s.get("cost", {}): v.safe[k] += s.cost[k]
	links(v); v.stepped.emit(); return gone
static func can_step(v: Village, a: Vector2i, b: Vector2i) -> bool: # nobody climbs over the side of a wide stair
	for q in [a, b]: var s: Dictionary = v._on_steps.get(q, {}); if s.get("kind", "") == "wide": var d := b - a; if absi(d.x) != absi(s.way[0]): return false
	if v._on_steps.has(a) and v._on_steps.has(b) and not is_same(v._on_steps[a], v._on_steps[b]): return false
	return true
static func height(v: Village, x: float, y: float) -> float: # how high you walk on a stair here, above its band
	var s: Dictionary = v._on_steps.get(Vector2i(floori(x), floori(y)), {}); if s.get("kind", "") != "wide": return 0.0
	var a := Vector2(s.tiles[0][0] + .5, s.tiles[0][1] + .5); var w := Vector2(s.way[0], s.way[1]); return high(s.n) * clampf(1.0 - (a + w * .5 - Vector2(x, y)).dot(w) / s.tiles.size(), 0, 1)
# ---- saving
static func ints(o: Dictionary) -> void:
	if not parts(o): return
	for k in ["cells", "arch"]: o[k] = o.get(k, []).map(func(c): return [int(c[0]), int(c[1])])
	o.clear = int(o.get("clear", 1)); for k in o.get("cost", {}): o.cost[k] = int(o.cost[k])
	if o.has("floor"): o.floor = int(o.floor)
	if o.has("todo"): o.todo.lv = int(o.todo.lv); o.todo.n = int(o.todo.n); for k in ["cells", "open"]: o.todo[k] = o.todo[k].map(func(c): return [int(c[0]), int(c[1])])
	if o.has("todo"): for k in o.todo.paid: o.todo.paid[k] = int(o.todo.paid[k])
	if o.has("floor_paid"): for k in o.floor_paid: o.floor_paid[k] = int(o.floor_paid[k])
