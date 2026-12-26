class_name Canals
# Canals of the kingdom: which tiles carry water, where it comes from, and which quarters hang together by road, canal and dock.
const N4: Array[Vector2i] = [Vector2i(0, -1), Vector2i(1, 0), Vector2i(0, 1), Vector2i(-1, 0)] # north, east, south, west
const COST := {"gold": 40, "stone": 6}
const TIME_NEW := 1200.0 # two days to connect everything, when the village becomes a kingdom
const TIME_CUT := 300.0 # and half a day, when you take away a road or a canal
static func can(v: Village, x: int, y: int, way := 0) -> bool: # way: 0 here it begins, 1 the line runs left and right, 2 up and down, 3 whatever fits
	var i := y * Defs.MAP + x
	if not v.owns(x, y) or v.canal[i] or v.is_water(x, y) or v.bld[i] != 0 or v.wharf.has(Vector2i(x, y)): return false
	for d in v.deco.values(): if floori(d.x + Defs.MID) == x and floori(d.z + Defs.MID) == y: return false # nobody digs away your flower pots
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
		if can(v, q.x, q.y, ways.get(q, way_of(q, here))) and v.has_all(COST): v.pay(COST); v.canal[q.y * Defs.MAP + q.x] = 1; v.dug.append(q.y * Defs.MAP + q.x); v.bare[q.y * Defs.MAP + q.x] = 1; done.append(q)
	if done.is_empty(): return 0
	changed(v); v.canals.emit(done)
	if sources(v).values().count("ring") > rings and not v.seen.has("ring"): v.seen.ring = true; v.ringed.emit()
	v._after(); return done.size()
static func fill_in(v: Village, x: int, y: int) -> void: # the stone comes back
	v.canal[y * Defs.MAP + x] = 0; v.dug.erase(y * Defs.MAP + x); v.res.stone += COST.stone
static func changed(v: Village) -> void: v._from_where = {}; v._net_old = true; v._lanes_old = true; v._roadside.clear()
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
# ---- where the water comes from
static func sources(v: Village) -> Dictionary: # first tile of every canal -> its spring as a tile, "ring" or "river"
	if not v._from_where.is_empty() or v.dug.is_empty(): return v._from_where
	v._stream = {}; var seen := {}
	for i in v.dug:
		var a := Vector2i(i % Defs.MAP, i / Defs.MAP); if seen.has(a): continue
		var l := [a]; seen[a] = a; var k := 0; var edges := 0; var full := 0; var river := false
		while k < l.size():
			var q: Vector2i = l[k]; k += 1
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
	for most in [1, 3, 4]:
		for i in v.dug:
			var q := Vector2i(i % Defs.MAP, i / Defs.MAP)
			if here.has(q) and not v.is_road(q.x, q.y) and N4.filter(func(s): return v.is_canal(q.x + s.x, q.y + s.y)).size() <= most: return q
	return l[0]
static func spring_of(v: Village, q: Vector2i) -> Vector2i: # where the water of this canal rises, or nowhere
	var f = sources(v).get(v._stream.get(q, Vector2i(-9, -9))); return f if f is Vector2i else Vector2i(-9, -9)
# ---- what hangs together. Streets with streets, water with water, and a dock joins the two
static func _paint(v: Village) -> void:
	v._net_old = false; var M := Defs.MAP; v._net.resize(M * M * 2); v._net.fill(0); var n := 0; v._home = {}; v._tied = {}; v._palace = not v.the("hall").is_empty()
	for lay in 2:
		for at in M * M:
			if v._net[lay * M * M + at] or (v.road[at] if lay == 0 else v.canal[at]) == 0: continue
			n += 1; var l := PackedInt32Array([at]); v._net[lay * M * M + at] = n; var k := 0
			while k < l.size():
				var i := l[k]; k += 1; var x := i % M; var y := i / M
				for d in 4:
					var a := x + N4[d].x; var b := y + N4[d].y; if a < 0 or b < 0 or a >= M or b >= M: continue
					var j := b * M + a; if lay == 1 and v.canal[i] != v.canal[j] and v.land.water[j if v.canal[i] else i] and (mouth(v, Vector2i(x, y), d) if v.canal[i] else mouth(v, Vector2i(a, b), (d + 2) % 4)).is_empty(): continue
					if v._net[lay * M * M + j] == 0 and (v.road[j] if lay == 0 else v.canal[j] or v.land.water[j]): v._net[lay * M * M + j] = n; l.append(j) # rivers carry boats too
	var h := v.the("hall"); if h.is_empty(): return
	for k in touches(v, h): v._home[k] = true
	var docks := v.b.values().filter(func(o): return Defs.B[o.type].get("quay", false)).map(func(o): return touches(v, o)); var more := true
	while more:
		more = false
		for d in docks:
			if d.any(func(k): return v._home.has(k)) and not d.all(func(k): return v._home.has(k)): more = true; for k in d: v._home[k] = true
static func touches(v: Village, o: Dictionary) -> Array: # the streets and the canals beside it
	var l := []; var M := Defs.MAP
	for q in Village.around(v.ground(o)):
		if not Village.inside(q.x, q.y): continue
		var i: int = q.y * M + q.x
		if v.road[i] and not v._net[i] in l: l.append(v._net[i])
		if v.canal[i] and not v._net[M * M + i] in l: l.append(v._net[M * M + i])
	return l
static func home(v: Village, x: int, y: int) -> bool: # does this street or canal lead to the palace?
	if v.phase < 8: return true
	if v._net_old: refresh(v)
	if not v._palace: return true
	var i := y * Defs.MAP + x; return v._home.has(v._net[i]) or v._home.has(v._net[Defs.MAP * Defs.MAP + i])
static func linked(v: Village, o: Dictionary) -> bool:
	if v.phase < 8: return v.on_road(o)
	if v._net_old: refresh(v)
	if not v._palace: return v.on_road(o)
	if o.type == "hall": return true
	if not v.b.has(o.get("id", 0)) or not is_same(v.b[o.id], o): return touches(v, o).any(func(k): return v._home.has(k))
	if not v._tied.has(o.id): v._tied[o.id] = touches(v, o).any(func(k): return v._home.has(k))
	return v._tied[o.id]
static func refresh(v: Village) -> void: # who lost the way, and since when
	_paint(v); if v.phase < 8 or not v._palace: return
	for o in v.b.values():
		if not Defs.B[o.type].road: continue
		if linked(v, o): o.tied = true; v.late.erase(o.id)
		elif not o.get("tied", false) or touches(v, o).is_empty(): o.erase("tied"); v.late.erase(o.id)
		elif not v.late.has(o.id): v.late[o.id] = v.played + TIME_CUT
	for i in v.late.keys(): if not v.b.has(i): v.late.erase(i)
static func crown(v: Village) -> void: # nothing stops on the first day of the kingdom
	for o in v.b.values(): if Defs.B[o.type].road and v.on_road(o): o.tied = true
	v._net_old = true; refresh(v); for i in v.late: v.late[i] = v.played + TIME_NEW
static func works(v: Village, o: Dictionary) -> bool: return linked(v, o) or v.late.get(o.id, 0.0) > v.played
static func lost(v: Village) -> Array: # buildings that have no way to the palace
	return [] if v.phase < 8 else v.b.values().filter(func(o): return Defs.B[o.type].road and o.type != "hall" and not linked(v, o))
static func trouble(v: Village, o: Dictionary) -> String: # in words, or ""
	if linked(v, o): return ""
	if v.phase < 8: return "It has no road beside it"
	if touches(v, o).is_empty(): return "It has no road and no canal beside it"
	var t: float = v.late.get(o.id, 0.0) - v.played; return "No road and no canal leads from here to the palace" + (". It goes on for %d more minutes" % ceili(t / 60) if t > 0 else "")
