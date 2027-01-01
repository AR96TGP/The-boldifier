class_name Canals
# Canals of the kingdom: which tiles carry water, and where it comes from.
const N4: Array[Vector2i] = [Vector2i(0, -1), Vector2i(1, 0), Vector2i(0, 1), Vector2i(-1, 0)] # north, east, south, west
const COST := {"gold": 40, "stone": 6}
static func can(v: Village, x: int, y: int, way := 0) -> bool: # way: 0 here it begins, 1 the line runs left and right, 2 up and down, 3 whatever fits
	var i := y * Defs.MAP + x
	if not v.owns(x, y) or v.canal[i] or v.is_water(x, y) or v.bld[i] != 0 and Blocks.why_no_gate(v, Vector2i(x, y)) != "" or v._on_steps.has(Vector2i(x, y)) or v.wharf.has(Vector2i(x, y)): return false
	for d in v.deco.values(): if Village.deco_tile(d) == Vector2i(x, y): return false # nobody digs away your flower pots
	if v.road[i] == 0: return true
	return way & 1 and v.is_road(x, y - 1) and v.is_road(x, y + 1) or way & 2 and v.is_road(x - 1, y) and v.is_road(x + 1, y) # straight under a street, never along it
static func can_bridge(v: Village, x: int, y: int, way := 3) -> bool: # a road goes straight over a canal
	var up := v.is_canal(x, y - 1) or v.is_canal(x, y + 1); var side := v.is_canal(x - 1, y) or v.is_canal(x + 1, y)
	return Vector2i(x, y) != spring_of(v, Vector2i(x, y)) and up != side and (way & 1 and up or way & 2 and side)
static func way_of(q: Vector2i, l) -> int: return (1 if l.has(q + N4[1]) or l.has(q + N4[3]) else 0) | (2 if l.has(q + N4[0]) or l.has(q + N4[2]) else 0)
static func build(v: Village, l: Array, ways := {}) -> int:
	var done := []; var here := {}; for q in l: here[q] = true
	var rings := sources(v).values().count("ring")
	for q in l:
		if not can(v, q.x, q.y, ways.get(q, way_of(q, here))) or not v.has_all(COST): continue
		v.pay(COST); if v.bld[q.y * Defs.MAP + q.x]: Blocks.open_gate(v, q)
		v.canal[q.y * Defs.MAP + q.x] = 1; v.dug.append(q.y * Defs.MAP + q.x); v.bare[q.y * Defs.MAP + q.x] = 1; done.append(q)
	if done.is_empty(): return 0
	Blocks.gate_done(v); v._gated = {}; changed(v); v.canals.emit(done)
	if sources(v).values().count("ring") > rings and not v.seen.has("ring"): v.seen.ring = true; v.ringed.emit()
	v._after(); return done.size()
static func fill_in(v: Village, x: int, y: int) -> void: # the stone comes back
	v.canal[y * Defs.MAP + x] = 0; v.dug.erase(y * Defs.MAP + x); v.res.stone += COST.stone
static func changed(v: Village) -> void: v._from_where = {}; v._lanes_old = true; v._roadside.clear(); v._canalside.clear()
static func over(v: Village, x: int, y: int) -> bool: # a bridge: does its road run from west to east?
	var s := 0
	for i in 4: var q := Vector2i(x, y) + N4[i]; var k := 1 if i % 2 else -1; s += k * int(v.is_road(q.x, q.y)) - k * int(v.is_canal(q.x, q.y))
	return s >= 0
static func mouth(v: Village, q: Vector2i, i: int) -> Array: # does this end run into a river or a lake? The tiles in between, up to three, and then the one that is really wet
	var d := N4[i]; var back := q - d; var p := q + d; if not v.is_water(p.x, p.y) or v.is_road(q.x, q.y): return []
	if not v.is_canal(back.x, back.y) and N4.any(func(s): return v.is_canal(q.x + s.x, q.y + s.y)): return [] # only straight ahead
	var l := []
	for n in 4:
		if not v.is_water(p.x, p.y) or v.is_canal(p.x, p.y): return []
		l.append(p); var edge := Vector2(p) + Vector2(.5, .5) - Vector2(d) * .45 - Vector2(Defs.MID, Defs.MID); if v.land.at(v.land.d, edge.x, edge.y) < -.10: return l
		p += d
	return []
static func fall_to(v: Village, q: Vector2i, i: int) -> Vector2i: # a canal that runs straight to the edge of a floor falls down here: on which tile? Or nowhere
	var none := Vector2i(-9, -9); if q.y < Blocks.PITCH or not v.is_canal(q.x, q.y) or v.is_road(q.x, q.y): return none
	var p := q + N4[i]; var back := q - N4[i]; if not v.is_canal(back.x, back.y) or not Village.inside(p.x, p.y) or v.stone[Blocks.at(p)]: return none
	for b in range(Blocks.band(q.y) - 1, -1, -1):
		var t := Blocks.up(p, b); if v.bld[Blocks.at(t)]: return none
		if v.is_canal(t.x, t.y): return t
		if b == 0 or v.stone[Blocks.at(t)]: return none if v.is_road(t.x, t.y) or v._on_steps.has(t) or b == 0 and not v.owns(t.x, t.y) else t
	return none
static func landings(v: Village) -> Dictionary: # canals that get their water from above
	var d := {}
	for i in v.dug: if i >= Blocks.PITCH * Defs.MAP: for n in 4: var t := fall_to(v, Vector2i(i % Defs.MAP, i / Defs.MAP), n); if t.x >= 0 and v.is_canal(t.x, t.y): d[t] = true
	return d
# ---- where the water comes from
static func sources(v: Village) -> Dictionary: # first tile of every canal -> its spring as a tile, "ring" or "river"
	if not v._from_where.is_empty() or v.dug.is_empty(): return v._from_where
	v._stream = {}; var seen := {}; var wet := landings(v)
	for i in v.dug:
		var a := Vector2i(i % Defs.MAP, i / Defs.MAP); if seen.has(a): continue
		var l := [a]; seen[a] = a; var k := 0; var edges := 0; var full := 0; var river := false
		while k < l.size():
			var q: Vector2i = l[k]; k += 1; if wet.has(q): river = true
			for n in 4:
				var s := N4[n]; var p := q + s; if v.is_water(p.x, p.y) and not river: river = not mouth(v, q, n).is_empty()
				if v.is_canal(p.x, p.y): edges += 1; if not seen.has(p): seen[p] = a; l.append(p)
			if v.is_canal(q.x + 1, q.y) and v.is_canal(q.x, q.y + 1) and v.is_canal(q.x + 1, q.y + 1): full += 1
		var from = "ring" if 1 - l.size() + edges / 2 - full > 0 else null # the hole in the middle: a broad canal alone is not a ring
		if river: from = "river"
		if from == null: from = _spring(v, l)
		v._from_where[a] = from; for q in l: v._stream[q] = a
	return v._from_where
static func _spring(v: Village, l: Array) -> Vector2i: # the oldest end
	var here := {}; for q in l: here[q] = true
	for most in [1, 3, 4]: # never where the water falls over an edge
		for i in v.dug:
			var q := Vector2i(i % Defs.MAP, i / Defs.MAP)
			if here.has(q) and not v.is_road(q.x, q.y) and (q.y < Blocks.PITCH or most == 4 or range(4).all(func(n): return fall_to(v, q, n).x < 0)) and N4.filter(func(s): return v.is_canal(q.x + s.x, q.y + s.y)).size() <= most: return q
	return l[0]
static func spring_of(v: Village, q: Vector2i) -> Vector2i: # where the water of this canal rises, or nowhere
	var f = sources(v).get(v._stream.get(q, Vector2i(-9, -9))); return f if f is Vector2i else Vector2i(-9, -9)
# ---- a building needs a road or a canal beside it, nothing else. Where they lead does not matter
static func trouble(v: Village, o: Dictionary) -> String: return "" if v.connected(o) else ("It has no road beside it" if v.phase < 8 else "It has no road and no canal beside it") # in words, or ""
