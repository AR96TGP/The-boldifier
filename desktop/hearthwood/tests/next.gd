extends SceneTree
# What changed in 0.12: evenings, the Village Hall, good places, building time, blocks that join. Without a window
var bad := 0
func ok(yes: bool, what: String) -> void: print(("ok   " if yes else "WRONG ") + what); if not yes: bad += 1
func rect(x: int, y: int, w: int, d: int) -> Array: return range(w * d).map(func(i): return Vector2i(x + i % w, y + i / w))
func city() -> Village: return Village.unpack(JSON.parse_string(FileAccess.get_file_as_string("res://tests/city.json")))
func again(v: Village) -> Village: return Village.unpack(JSON.parse_string(JSON.stringify(v.pack())))
func space(v: Village, w: int, d: int) -> Vector2i: # free land, with a road below and a well above
	for y in range(1, Defs.MAP - d - 3): for x in range(1, Defs.MAP - w - 2):
		if not rect(x, y - 1, w + 2, d + 3).all(func(q): return Blocks.why_no_block(v, q, 1) == ""): continue
		v.build_roads(rect(x, y + d, w + 2, 1)); var o := v.fresh("well", x + 5, y - 1); o.id = v.next; v.next += 1; v.b[o.id] = o; v._stand(o); return Vector2i(x, y)
	return Vector2i(-1, -1)
func evening(t: String, old: bool) -> void:
	var v := city(); if old: v.step = false
	v.tasks.erase(t); v.open.erase(t); Efforts.start(v, t); var need: int = Efforts.ALL[t].happy; var run := func(n: int, mood: float): for i in n: v.mood = mood; v.clock = fmod(v.clock + 5.0 / 600, 1.0); v.played += 5; Efforts.tick(v)
	v.clock = .3; run.call(20, 95.0); ok(v.tasks[t].get("t", 0.0) == 0.0 and not Efforts.done(v, t), t + ": by day nothing counts")
	v.clock = .80; run.call(8, 95.0); ok(absf(v.tasks[t].t - 40) < .1, t + ": late in the evening it counts"); run.call(2, need - 1.0); ok(absf(v.tasks[t].t - 40) < .1, t + ": a sad moment takes nothing away")
	v = again(v); v.clock = .70; for i in 16: v.mood = need; v.clock += 5.0 / 600; Efforts.tick(v)
	ok(Efforts.done(v, t), t + ": the next evening goes on, also after saving")
func _initialize() -> void: go()
func go() -> void:
	for old in [false, true]: for t in ["tavern", "theatre", "find_stage"]: evening(t, old)
	# the Village Hall
	var v := Village.new(7); v.begin(); v.phase = 2; v.pop = 45; v.mood = 60.0; v._after(); ok(not v.opened("hall") and v.why_not("hall") != "", "a Hamlet hears nothing of the hall"); var got := []; v.opens.connect(func(l): got.append_array(l))
	ok(v.needs(3).size() == 6, "all it needs at once: %s" % str(v.needs(3).map(func(q): return q[1]))); for k in Defs.RANKS[1].safe: v.safe[k] = Defs.RANKS[1].safe[k]
	v._after(); ok("hall" in got and v.why_not("hall") == "", "when all is there, it opens"); var s: Dictionary = JSON.parse_string(JSON.stringify(v.pack())); s.v = 13; s.safe.gold = 5; ok(not Village.unpack(s.duplicate(true)).opened("hall"), "an old Hamlet forgets it again"); s.v = 14; ok(Village.unpack(s).opened("hall"), "a new one keeps it")
	# building time
	v = city(); v.phase = 9; v.rank = 4; v.open.floor = true; for k in v.res: v.res[k] = 900000.0
	print("taxes a minute: city %d people %d" % [v.taxes(), v.pop]); var p := space(v, 14, 9); var a := Blocks.plan(v, rect(p.x, p.y, 4, 5), 2); var b := Blocks.plan(v, rect(p.x + 6, p.y, 2, 2), 1)
	if a.is_empty() or b.is_empty(): print(p, Blocks.why_no_plan(v, rect(p.x, p.y, 4, 5), 2), Blocks.why_no_plan(v, rect(p.x + 6, p.y, 2, 2), 1)); quit(1); return
	ok(absf(Blocks.time_left(v, a) - 100) < .1 and absf(Blocks.time_left(v, b) - 110) < .1, "40 blocks take 1:40, and the next house waits for them"); Blocks.work(v, 26); ok(a.todo.n == 10 and absf(Blocks.time_left(v, a) - 74) < .1, "it counts down: %s" % UI.span(Blocks.time_left(v, a)))
	var c := Blocks.hurry_cost(v, a); var sum := {"gold": 75 * Blocks.HURRY}; for i in range(10, 40): var u := Blocks.unit_cost(v, a, i); for k in u: sum[k] = sum.get(k, 0) + u[k]
	ok(c == sum, "Finish now costs what is missing and the time: %s" % c); var had := v.res.duplicate(); v.res.gold = c.gold - 1.0; ok(not Blocks.hurry(v, a), "not without the gold"); v.res = had.duplicate(); ok(Blocks.hurry(v, a) and not a.has("todo") and a.lv == 2 and v.res.gold == had.gold - c.gold, "and it stands"); ok(v.plans == [b.id], "the other one is next")
	v.res.wood = 0.0; Blocks.work(v, 3); ok(b.todo.wait != "" and not Blocks.hurry(v, b), "without wood nobody can hurry"); v.res.wood = 9e5; Blocks.work(v, 100); ok(not b.has("todo"), "it goes on")
	ok(Blocks.lay(v, a) and Blocks.laying(a) and absf(Blocks.time_left(v, a) - 60) < .1, "a floor takes a minute"); var w := again(v); ok(Blocks.laying(w.b[a.id]) and w.floor_due == a.due, "also after saving"); for i in 62: w.update(1.0)
	ok(Blocks.ready(w, w.b[a.id]), "and then it is there"); ok(Blocks.hurry_cost(v, a) == {"gold": 60 * Blocks.HURRY} and Blocks.hurry(v, a) and Blocks.ready(v, a), "or at once"); s = JSON.parse_string(JSON.stringify(v.pack())); s.v = 13; for o in s.b: if int(o.id) == a.id: o.erase("due"); o.laid = false
	w = Village.unpack(s); ok(Blocks.laying(w.b[a.id]), "a floor ordered in an old version"); for i in 62: w.update(1.0)
	ok(Blocks.ready(w, w.b[a.id]), "comes in a minute, too")
	# blocks that join
	v = city(); v.phase = 8; v.rank = 4; for k in v.res: v.res[k] = 900000.0
	p = space(v, 16, 14); a = Blocks.plan(v, rect(p.x, p.y, 3, 9), 2); Blocks.work(v, 5000); var g := {"v": v}; var holder = Holder.new(); holder.v = v; var d := Draft.new(holder, "big", a)
	for q in rect(p.x + 3, p.y + 4, 5, 5): d.cells[q] = true
	ok(d.why() == "" and d.fresh() == 25, "blocks beside the house may join it"); ok(d.make() == "" and d.of.id == a.id, "they are the same house"); Blocks.work(v, 5000); ok(a.cells.size() == 52 and v.b.has(a.id), "one house of 52 blocks")
	d = Draft.new(holder, "big", a); for q in rect(p.x + 10, p.y, 2, 2): d.cells[q] = true
	ok(d.why().begins_with("These blocks don't touch"), "apart from it they get a message: " + d.why()); d = Draft.new(holder, "big"); for q in rect(p.x + 8, p.y + 4, 2, 2): d.cells[q] = true
	d.tall = 1; var n := v.b.size(); ok(d.make() == "" and v.b.size() == n + 1, "a new Big House stays a house of its own")
	p = space(v, 9, 9); var h: Dictionary = v.fresh("house", p.x, p.y); h.shape = "corner"; h.garden = true; var z := Homes.size("corner", 0); h.w = z.x; h.d = z.y; h.id = v.next; v.next += 1; v.b[h.id] = h; v._stand(h); var gar: Vector2i = v.garden_tiles(h)[0]; var out: Array = Village.around(v.ground(h)).filter(func(q): return Blocks.N4.any(func(s_): return q + s_ == gar)); d = Draft.new(holder, "big", h); d.cells[out[0]] = true; d.cells[gar] = true; ok(d.why() == "" and d.fresh() == 2, "a garden makes room: " + d.why()); d.make(); Blocks.work(v, 5000); ok(h.cells.size() == 5 and Blocks.one_piece(Blocks.cells(h)), "and the house is in one piece"); holder.free()
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(mini(bad, 1))
class Holder extends Node: var v: Village
