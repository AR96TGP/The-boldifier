extends "res://tests/high.gd"
# A wild builder in the empire: big houses, floors, floors in the air, stairs, gates, taking blocks off, moving and tearing down, all at random, with a check after every step. SEED=1, OLD=1 a village from before 0.7.3
var wrong_ := 0; var did := {}
func no(t: String) -> void: wrong_ += 1; print("WRONG step ", did.get("steps", 0), ": ", t)
func count(k: String) -> void: did[k] = did.get(k, 0) + 1
func check(v: Village, last: String) -> void:
	var seen := 0
	for k in v.res: if not (v.res[k] >= -.001 and is_finite(v.res[k])): no("%s %s after %s" % [k, v.res[k], last])
	for o in v.b.values():
		for q in v.ground(o):
			seen += 1; if v.bld[q.y * Defs.MAP + q.x] != o.id: no("%s is not on its tile after %s" % [o.type, last]); return
		if Blocks.parts(o):
			if not o.has("todo") and not Blocks.one_piece(Blocks.cells(o)): no("a house in two pieces after " + last)
			if o.lv < 1 and not o.has("todo"): no("a house without a story after " + last)
		if o.y > 127: for q in v.ground(o): if v.stone[Blocks.at(q)] == 0 and not (o.has("arch") and not o.arch.is_empty()): no("%s hangs in the air after %s" % [o.type, last]); return
	if seen != v.bld.size() - v.bld.count(0): no("ghosts on the map after " + last)
	if did.steps % 12 == 0: for i in range(Blocks.PITCH * Defs.MAP, v.road.size()): if v.road[i] and v.stone[i] == 0: no("a road in the air after " + last); return
	for s in v.steps: for q in s.tiles: if v.bld[Blocks.at(Vector2i(int(q[0]), int(q[1])))]: no("a house on a stair after " + last); return
	if m.view.nodes.size() != v.b.size(): no("%d drawn, %d there after %s" % [m.view.nodes.size(), v.b.size(), last])
func ask(d: Draft) -> String: var w := d.why(); why_[w] = why_.get(w, 0) + 1; return w
var why_ := {}
func rich(v: Village) -> void: for k in v.res: v.res[k] = 950000.0
func differ(a: Dictionary, b: Dictionary) -> String:
	var t := ""
	for k in a: if k != "clock" and JSON.stringify(a[k]) != JSON.stringify(b.get(k)):
		var x := JSON.stringify(a[k]); var y := JSON.stringify(b.get(k)); var i := 0; while i < mini(x.length(), y.length()) and x[i] == y[i]: i += 1
		t += "%s ..%s | ..%s  " % [k, x.substr(maxi(0, i - 60), 120), y.substr(maxi(0, i - 60), 120)]
	return t
func go() -> void:
	RenderingServer.render_loop_enabled = false; m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; var v := city(); rich(v); if OS.has_environment("OLD"): v.step = false; v.open = {}; v.tasks = {} # from before 0.7.3
	m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear(); m.running = true
	var r := RandomNumberGenerator.new(); r.seed = int(OS.get_environment("SEED")); seed(r.seed); var p := place_for(v, 18, 11); var t0 := Time.get_ticks_msec(); v.build_roads(rect(p.x, p.y + 11, 18, 1)); var near_ := []; rich(v)
	for i in 5: # what tall houses need stays there
		var t: String = ["well", "market", "tavern", "well", "bench"][i]; for x in range(p.x + 8, p.x + 12): for y in range(p.y + 4, p.y + 8): var f := v.fresh(t, x, y); if near_.size() == i and v.fits(f) == "": near_.append(v.put(f).id)
	print("helpers ", near_.map(func(i): return [v.b[i].type, v.b[i].x, v.b[i].y] if v.b.has(i) else null), p)
	while Time.get_ticks_msec() - t0 < 45000 and wrong_ < 6:
		count("steps"); rich(v); var k := r.randf(); var last := ""; var b_ := 0 if r.randf() < .4 else r.randi_range(1, 6)
		var fl := [0]; for e in v.b.values(): if Blocks.ready(v, e): fl.append(Blocks.floor_band(e))
		if r.randf() < .8: b_ = fl[r.randi() % fl.size()]
		var spot := func() -> Vector2i: return Blocks.up(p + Vector2i(r.randi_range(0, 18), r.randi_range(0, 10)), b_)
		var big := v.b.values().filter(func(o): return Blocks.parts(o)); var o: Dictionary = big[r.randi() % big.size()] if not big.is_empty() else {}
		if k < .32: # draw a big house, or a floor in the air
			last = "big" if r.randf() < .75 else "deck"; m.start_draft(last); if last == "big": m.set_tall([1, 1, 2, 2, 2, 3, 4][r.randi() % 7]); if r.randf() < .3: m.set_open(true)
			for i in r.randi_range(1, 2): var a: Vector2i = spot.call(); m._tap_area(a); m._tap_area(a + Vector2i(r.randi_range(1, 7), r.randi_range(1, 6)))
			if not m.draft.cells.is_empty() and ask(m.draft) == "": count(last)
			m.make_draft(); m.stop_building()
		elif k < .42 and not o.is_empty():
			last = "floor"; if Blocks.lay(v, o): count(last)
		elif k < .46 and not o.is_empty():
			last = "lift"; if Blocks.why_no_lift(v, o) == "": Blocks.lift(v, o); count(last)
		elif k < .54 and not o.is_empty():
			last = "trim"; var l := Blocks.cells(o); l.shuffle(); if Blocks.take_off(v, o, l.slice(0, r.randi_range(1, maxi(1, l.size() / 3)))): count(last)
		elif k < .60 and not o.is_empty():
			last = "story"; var ll := Blocks.cells(o); if not o.has("todo") and o.lv < 4 and Blocks.why_no_plan(v, ll, o.lv + 1) == "": Blocks.plan(v, ll, o.lv + 1); count(last)
		elif k < .72: # a road, and it climbs
			last = "road"; m.pick("road"); for i in r.randi_range(2, 4): m._tap(spot.call()) if r.randf() < .5 or m._from == m.NOWHERE else m._tap(Blocks.up(m._from + [Vector2i(6, 0), Vector2i(-6, 0), Vector2i(0, 5), Vector2i(0, -5)][r.randi() % 4], r.randi_range(0, 3)))
			var n := v.steps.size(); m.do_plan(); m.stop_building(); if v.steps.size() > n: count("stair")
		elif k < .76:
			last = "gate"; var q: Vector2i = spot.call(); if Blocks.why_no_gate(v, q) == "": Blocks.open_gate(v, q); count(last)
		elif k < .84:
			last = "put"; var t: String = ["house", "tavern", "well", "bench", "garden", "bakery", "library"][r.randi() % 7]; var qq: Vector2i = spot.call(); var nn := v.fresh(t, qq.x, qq.y); if v.fits(nn) == "" and not v.put(nn).is_empty(): count(last)
		elif k < .86 and v.plans.size() > 0:
			last = "drop"; Blocks.drop(v, v.b[v.plans[r.randi() % v.plans.size()]]); count(last)
		elif k < .88:
			last = "clear"; m.pick("clear"); m._tap(spot.call()); m.do_plan(); m.stop_building()
		elif k < .93: # tear something down
			last = "remove"; var near := v.b.values().filter(func(ee): return not ee.id in near_ and Rect2i(p.x - 1, p.y - 1, 21, 13).has_point(Blocks.down(Vector2i(ee.x, ee.y)))); if not near.is_empty(): var ee: Dictionary = near[r.randi() % near.size()]; if v.why_no_remove(ee) == "": v.remove(ee); count(last)
		elif k < .96: # saving and opening again
			last = "save"; var ss := JSON.stringify(v.pack()); var u := Village.unpack(JSON.parse_string(ss)); if differ(v.pack(), u.pack()) != "": no("a saved city comes back different: " + differ(v.pack(), u.pack()))
			v = u; m._show(v); m.resume(); m.ui.reveal.clear(); count(last)
		else:
			last = "turn"; if not o.is_empty() and Blocks.locked(v, o) == "" and not o.has("todo"): var nt := v.turned(o); if v.fits(nt) == "" and v.move(o, nt): count(last)
		v.update(5) if r.randf() < .3 else null; Blocks.work(v, r.randf() * 900); if r.randf() < .2: v.played += 600; Blocks.morning(v)
		if did.steps % 10 == 0: await wait(1)
		check(v, last)
		if did.steps % 30 == 0 and not v.b.is_empty(): var e: Dictionary = v.b.values()[r.randi() % v.b.size()]; m._show_it(e); await wait(1); fits("side of " + e.type); m.stop_building() if m.mode != "look" else null
		if big.size() > 9: for e in big: if v.why_no_remove(e) == "": v.remove(e)
	print(why_); print(did, " levels ", v.lofts); print("ALL GOOD" if wrong_ + bad == 0 else "WRONG: %d" % (wrong_ + bad)); m.queue_free(); quit()
