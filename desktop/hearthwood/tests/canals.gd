extends "res://tests/play.gd"
# Canals: drawn with the mouse, springs and rings, edges, bridges, the dock, and the one rule: a road or a canal beside a building
var v: Village; var X: int; var Y: int
func over(x: int, y: int) -> void: var p := at(x + .5, y + .5); slide(p, p); m._over = Vector2i(x, y); m._mark = ""; m._marks(); await wait(1)
func tap(x: int, y: int) -> void: await over(x, y); await click(at(x + .5, y + .5)); m._over = Vector2i(x, y)
func rich() -> void: for k in v.res: v.res[k] = 90000.0
func upto(ax: int, ay: int, bx: int, by: int) -> Array:
	var l := []; for i in maxi(absi(bx - ax), absi(by - ay)) + 1: l.append(Vector2i(ax + i * signi(bx - ax), ay + i * signi(by - ay)))
	return l
func put_(t: String, x: int, y: int, turn := 0) -> Dictionary: rich(); var o := v.fresh(t, x, y, turn); var why := v.fits(o); ok(why == "", "%s fits at %d %d: %s" % [t, x - X, y - Y, why]); return v.put(o) if why == "" else {}
func kinds(x: int, y: int) -> Array: m.view.ways.build(); return m.view.ways.edges[Vector2i(x, y)]
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; seed(7); m.new_village(); v = m.v; m.ui.reveal.clear(); m.ui.reveal.quick = true; rich()
	for i in 16: v.mine[i] = 3 if v.kind_of(i) == "" or Land.is_core(i) else v.mine[i]
	var c := Vector2i.ZERO; for y in range(31, 64): for x in range(31, 64): if c == Vector2i.ZERO and range(-7, 8).all(func(j): return range(-7, 8).all(func(i): return v.can_road(x + i, y + j) and not v.is_water(x + i, y + j))): c = Vector2i(x, y)
	ok(c != Vector2i.ZERO, "a free meadow"); X = c.x; Y = c.y; m.view.jump(View.spot(X, Y), 11); await wait(3)
	m.start_building(); m.ui.cat = "tools"; m.ui.show_shelf(); await wait(1); ok(not words(m.ui.shelf).contains("Canal"), "no canals before the kingdom"); m.stop_building()
	for t in Defs.OPENS: if t != "dock": v.open[t] = true
	v.phase = 8; v.rank = 4; v.hall_due = 4; v = Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); m._show(v); await wait(3); m.ui.reveal.quick = true; m.view.jump(View.spot(X, Y), 11); m.start_building(); m.ui.cat = "tools"; m.pick("canal"); await wait(2); ok(words(m.ui.shelf).contains("Canal") and words(m.ui.shelf).contains("Click where the canal begins"), "now there is a tool: " + words(m.ui.shelf).left(200))
	# drawn exactly like a road
	await tap(X - 4, Y - 4); await tap(X + 1, Y - 4); ok(m.plan.size() == 6, "six tiles: %d" % m.plan.size()); await over(X + 1, Y - 1); ok(words(m.ui.shelf).contains("3 tiles, 120 gold"), "it tells the price: " + words(m.ui.shelf)); await tap(X + 1, Y - 1); ok(m.plan_cost() == {"gold": 360, "stone": 54}, "360 gold and 54 stone"); ok(v.dug.is_empty(), "nothing before Build"); await press("Build 9"); ok(v.dug.size() == 9, "nine tiles: %d" % v.dug.size())
	var first := Vector2i(X - 4, Y - 4); ok(Canals.spring_of(v, first) == first and Canals.spring_of(v, Vector2i(X + 1, Y - 1)) == first, "the fountain stands at the beginning"); ok("spring" in kinds(X - 4, Y - 4), "and you see it")
	await tap(X + 1, Y - 1); await tap(X - 4, Y - 1); await tap(X - 4, Y - 3); await press("Build 7"); ok(v.dug.size() == 16 and Canals.sources(v).values() == ["ring"], "closed into a ring: %d %s" % [v.dug.size(), Canals.sources(v)]); ok(m.view.ways.springs.is_empty() or not "spring" in kinds(X - 4, Y - 4), "the fountain is gone")
	await wait(3); ok(v.seen.has("ring") and (m.ui.reveal.busy() or not m.ui.reveal.shown.is_empty()), "a moment for the ring"); m.ui.reveal.clear(); m.stop_building(); v.clear([Vector2i(X, Y - 4)], m.view.wild_at); ok(Canals.sources(v).values()[0] is Vector2i and v.dug.size() == 15, "opened again, the fountain is back"); var st: float = v.res.stone; ok(Canals.build(v, [Vector2i(X, Y - 4)]) == 1 and roundi(st - v.res.stone) == 6 and Canals.sources(v).values() == ["ring"], "and closed")
	ok(Canals.build(v, [Vector2i(X - 4, Y - 1)]) == 0, "never twice")
	# edges
	ok(kinds(X, Y - 1)[2] == "low", "grass beside it: a low edge"); v.build_roads([Vector2i(X, Y)]); ok(kinds(X, Y - 1)[2] == "rail", "a road: a railing"); v.clear([Vector2i(X, Y)], m.view.wild_at); ok(kinds(X, Y - 1)[2] == "low", "the road goes, and the railing too"); var h := put_("house", X, Y); ok(kinds(X, Y - 1)[2] == "quay", "a house: a quay"); v.remove(h); ok(kinds(X, Y - 1)[2] == "low", "low again")
	ok(v.fits(v.fresh("house", X, Y - 1)) == "There is a canal here", "nobody builds in the water"); ok(not v.deco_fits({"id": 0, "type": "d_pot", "x": X + .5 - 48, "z": Y - .5 - 48, "rot": 0.0}), "no flower pots either"); v.put_deco({"id": 0, "type": "pot", "x": X + 2.5 - 48, "z": Y - .5 - 48, "rot": 0.0}) if Defs.DECO.has("pot") else null; ok(v.deco.is_empty() or not Canals.can(v, X + 2, Y - 1), "and nobody digs one away"); for i in v.deco.keys(): v.take_deco(i)
	# bridges, both ways
	ok(v.can_road(X - 1, Y - 1, 2) and not v.can_road(X - 1, Y - 1, 1), "a road may cross, but not run along"); ok(v.build_roads(upto(X - 1, Y - 2, X - 1, Y + 2)) == 5 and not Canals.over(v, X - 1, Y - 1), "a road over the canal"); ok(kinds(X - 1, Y - 1)[0] == "wall" and m.view.ways.lift(X - .5, Y - .5) > .2 and m.view.ways.lift(X - .5, Y - .99) < .05, "a round bridge: %s" % [kinds(X - 1, Y - 1)])
	var street := upto(X - 7, Y + 3, X + 6, Y + 3) + upto(X - 7, Y + 4, X + 6, Y + 4); v.build_roads(street); ok(Canals.can(v, X + 4, Y + 3, 2) and not Canals.can(v, X + 4, Y + 3, 1), "a canal goes under a main street, not along it"); ok(Canals.build(v, upto(X + 4, Y + 1, X + 4, Y + 6)) == 6 and Canals.over(v, X + 4, Y + 3), "under the main street"); ok(v.path([Vector2i(X - 7, Y + 3)], [Vector2i(X + 6, Y + 4)]).size() > 12, "and people still walk over it")
	v.clear(upto(X + 4, Y + 2, X + 4, Y + 3), m.view.wild_at, {Vector2i(X + 4, Y + 3): 2, Vector2i(X + 4, Y + 2): 2}); ok(v.is_road(X + 4, Y + 3) and not v.is_canal(X + 4, Y + 3), "clearing along the canal leaves the street"); Canals.build(v, upto(X + 4, Y + 2, X + 4, Y + 3)); v.clear([Vector2i(X + 4, Y + 3)], m.view.wild_at, {Vector2i(X + 4, Y + 3): 1}); ok(not v.is_road(X + 4, Y + 3) and v.is_canal(X + 4, Y + 3), "clearing along the street takes the bridge"); v.build_roads([Vector2i(X + 4, Y + 3)])
	# a road or a canal beside it, nothing else
	var a := put_("house", X, Y + 5); ok(v.connected(a) and v.active(a), "on a street"); v.build_roads([Vector2i(X - 3, Y - 7), Vector2i(X - 2, Y - 7), Vector2i(X - 1, Y - 7)]); var b := put_("house", X - 2, Y - 6); ok(v.active(b), "a street that leads nowhere is enough")
	v.clear([Vector2i(X - 2, Y - 7)], m.view.wild_at); ok(not v.active(b) and Canals.trouble(v, b) == "It has no road and no canal beside it", "without it the house stops at once: " + Canals.trouble(v, b)); m.stop_building(); m.ui.building(b); await wait(2); ok(words(m.ui.side).contains("no road and no canal beside it"), "and tells you when you click it"); m.ui.close_side(); m.ui.refresh(); await wait(1); ok(not words(m.ui).contains("cut off") and not words(m.ui).contains("minutes left"), "no countdown anywhere")
	Canals.build(v, [Vector2i(X - 1, Y - 6)]); ok(v.active(b) and not v.on_road(b), "a canal does the same as a road, at once"); v.clear([Vector2i(X - 1, Y - 6)], m.view.wild_at); ok(not v.active(b), "the canal goes, and it stops at once")
	var room: int = v.homes().room; var w := put_("house", X + 2, Y - 3); ok(v.active(w) and not v.on_road(w) and v.homes().room > room, "people live beside a canal without a road")
	# the dock: somebody asks, and nobody needs it
	Canals.build(v, upto(X, Y - 6, X, Y - 5)); ok(v.near_open("dock"), "the ferry master is interested"); ok(v.tasks.has("dock") and v.tasks.dock.spots.size() == 4, "and has work for you: %s" % [v.tasks.get("dock", {})]); ok(not Defs.GOALS.any(func(g): return g.id == "dock"), "but it is never a goal")
	rich(); for i in 4: for n in 2: Efforts.hit(v, "dock", i)
	ok(v.opened("dock"), "four posts, and the dock is open: " + v.why_not("dock")); var no := v.fresh("dock", X + 3, Y - 7); ok(v.fits(no).begins_with("Its crane must reach a canal"), "a dock needs a canal: " + v.fits(no)); var d1 := put_("dock", X - 1, Y - 6, 1); ok(v.facing(v.fresh("dock", X - 1, Y - 6)) == 1 and v.facing(v.fresh("house", X - 1, Y - 5)) == 0 and v.facing(v.fresh("house", X - 1, Y - 6)) == 2, "doors and cranes turn to the canal by themselves, a door first to a road"); ok(v.active(d1) and not v.active(b), "it stands at the water, and changes nothing for the house beside it")
	var s := v.pack(); ok(not s.has("late"), "nothing left of the old rule"); s.late = [[b.id, 99999.0]]; for q in s.b: q.tied = true
	var u := Village.unpack(JSON.parse_string(JSON.stringify(s))); ok(u.dug == v.dug and not u.active(u.b[b.id]) and not u.b[b.id].has("tied"), "a village from 0.9 opens with the new rule")
	# anything goes, a thousand times: what is remembered is always what is there
	seed(11); var t0 := Time.get_ticks_msec(); for n in 700:
		var x := X + randi_range(-7, 6); var y := Y + randi_range(-7, 6); var l := upto(x, y, clampi(x + randi_range(-5, 5), X - 7, X + 6), y) if randf() < .5 else upto(x, y, x, clampi(y + randi_range(-5, 5), Y - 7, Y + 6)); if n % 40 == 0: rich()
		match randi() % 5:
			0: v.build_roads(l)
			1, 2: Canals.build(v, l)
			3: v.clear(l, m.view.wild_at, {l[0]: randi() % 3} if randf() < .5 else {})
			4: var o := v.fresh(["house", "house", "well", "dock"].pick_random(), x, y, randi() % 4); if v.fits(o) == "": v.put(o)
		if n % 60 == 0: for o in v.b.values(): if o.type != "hall" and randf() < .3: v.remove(o)
		check(n); if bad > 6: break
	print("700 rounds in %d ms, %d tiles of canal, %d sources" % [Time.get_ticks_msec() - t0, v.dug.size(), Canals.sources(v).size()]); await wait(20)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func check(n: int) -> void:
	var M := Defs.MAP; if v.canal.count(1) != v.dug.size(): ok(false, "round %d: %d and %d" % [n, v.canal.count(1), v.dug.size()])
	var f := Canals.sources(v)
	for i in v.dug:
		var q := Vector2i(i % M, i / M)
		if not v._stream.has(q): ok(false, "round %d: %s has no source" % [n, q])
		elif f[v._stream[q]] is Vector2i and v._stream.get(f[v._stream[q]]) != v._stream[q]: ok(false, "round %d: a strange spring" % n)
	if n % 10 == 0: m.view.ways.build(); for i in v.dug: for s in 4: var q := Vector2i(i % M, i / M); var p := q + Canals.N4[s]; if (m.view.ways.edges[q][s] == "") != v.is_canal(p.x, p.y): ok(false, "round %d: a wrong edge" % n)
	if n % 7: return
	for o in v.b.values(): var by := Village.around(v.ground(o)).any(func(q): return v.is_road(q.x, q.y) or v.is_canal(q.x, q.y)); if Defs.B[o.type].road and by != v.active(o): ok(false, "round %d: %s at %d %d works %s, really %s" % [n, o.type, o.x - X, o.y - Y, v.active(o), by]); return
