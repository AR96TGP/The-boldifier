extends "res://tests/high.gd"
# Takes the pictures of the guide, all from the game itself: SHOTS=folder VILLAGES=folder of the ready villages (look-test/review/villages) P=around,roads,... [DRAFT=1 is quick and rough]
# Then art/pages.py makes them into guide/<id>.jpg.
var v: Village; var X: int; var Y: int; var mid: Vector3
func over(q: Vector2i) -> void: m._over = q; m._mark = ""; if m.draft: m.draft.over = q
func tap(q: Vector2i) -> void: over(q); m._tap(q)
func size_(wide: bool) -> void: root.size = Vector2i(1792, 672) if wide else Vector2i(1600, 900)
func ready_(i: int, clock := .33) -> void:
	v = Village.unpack(JSON.parse_string(FileAccess.get_file_as_string("%s/%d.json" % [OS.get_environment("VILLAGES"), i]))); await show_(clock)
func show_(clock := .33) -> void:
	m.stop_building(); m.ui.close(); m.ui.close_side(); m.ui.close_talk(); v.clock = clock; v.tick(); v.clock = clock; m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear(); m.ui.reveal.visible = false
	folk(70)
func folk(n: int) -> void:
	for i in n: m.view._spawn()
	for w in m.view.walkers: w.p = randf() * maxf(0, w.path.size() - 1.2)
func cam(p: Vector3, z: float, yaw := 0.0, tilt := .8) -> void:
	m.view.lowest = .3; m.view.yaw_to = yaw; m.view.yaw = yaw; m.view.tilt_to = tilt; m.view.tilt = tilt; m.view.jump(p, z)
func take(k: String, bare := true) -> void:
	m.ui.visible = not bare; m.view._lamp_wait = 0; await wait(10)
	for w in m.view.walkers: w.p = minf(w.p, maxf(0, w.path.size() - 1.2))
	await _shot(k); m.ui.visible = true
func nice(list: Array, lv := 0, seed_ := 7) -> void: # a small town that somebody built with care: a square in the middle and streets around it
	var r := RandomNumberGenerator.new(); r.seed = 5; var w := Village.new(seed_); v = w; w.phase = 7; w.rank = 3; w.pop = 190; w.goal = 30; w.happy = 90; w.step = false; rich(w); for t in Defs.OPENS: w.open[t] = true
	X = int(w.land.start.x + Defs.MID); Y = int(w.land.start.y + Defs.MID); mid = View.spot(X + .5, Y - 1.5)
	for y in [0, 1]: w.build_roads(range(-11, 12).map(func(i): return Vector2i(X + i, Y + y)))
	for y in range(-4, 2): w.build_roads(range(-2, 3).map(func(i): return Vector2i(X + i, Y + y)))
	for x in [-9, 8]: w.build_roads(range(-6, 9).map(func(i): return Vector2i(X + x, Y + i)))
	w.build_roads(range(-9, 9).map(func(i): return Vector2i(X + i, Y + 7)))
	var n := 0
	for k in list:
		var near := 99.0; var best := {}
		for y in range(Y - 22, Y + 22): for x in range(X - 22, X + 22):
			var o := w.fresh(k, x, y, 0); if w.fits(o) != "": continue
			var d := Vector2(x + o.w * .5 - X, y + o.d * .5 - Y).length() + (0.0 if w.on_road(o) else 6.0)
			if d < near: near = d; best = o
		if best.is_empty(): print("no room for ", k); continue
		best.turn = w.facing(best) if best.w == best.d else 0; best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best)
		if k == "house": best.shape = "one"; best.lv = lv if lv else 1 + n % 3; best["var"] = n % 5; n += 1
		elif k == "hall": best.lv = 3
func here(k: String, x: float, z: float, rot := 0.0) -> void: var d := {"type": k, "x": mid.x + x, "z": mid.z + z, "rot": rot}; v.own[k] = 9; if m.view.deco_ok(d): v.put_deco(d)
func trim_() -> void: # the square with everything on it
	here("fox", 0, -.3); here("carousel", -1.5, -1.4); here("tulipcart", 1.7, -1.7, -.4); here("organ", 1.9, .2, -.9); here("lanterntree", -2.0, .9); here("maypole", 1.2, 1.1)
	for i in 4: here("pot", -2.2 + i * .28, -2.3); here("bunting", -1.6 + i * 1.6, 1.75)
	for i in 9: here(["pot", "planter", "lamp", "crates", "sign", "barrow", "washing", "birdbath", "picnic"][i], -5 + i * 1.2, 2.9 + .2 * (i % 2), i * .4)
	for i in 5: here("hedge", -7.5 + i * .92, 3.4); here("fencing", 3.5 + i * .84, -3.2)
func first(t: String) -> Vector3: return View.middle(v.the(t))
const TOWN := ["hall", "tavern", "townsquare", "market", "house", "inn", "house", "bakery", "house", "house", "house", "house", "beergarden", "house", "house", "well", "house", "garden", "house", "house", "barn", "house", "house", "house", "garden", "house"]
func go() -> void:
	seed(4); size_(true); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true; root.msaa_3d = Viewport.MSAA_4X
	if OS.has_environment("DRAFT"): m.set_opt("light", true); root.msaa_3d = Viewport.MSAA_DISABLED; root.scaling_3d_scale = .5
	for p in OS.get_environment("P").split(","): seed(4); size_(true); await call("p_" + p); print(p)
	m.queue_free(); quit()
# ---- one for every page
func p_around() -> void: nice(TOWN); await show_(.30); trim_(); cam(mid + Vector3(0, 0, 1), 11, .35, .75); await take("around")
func p_roads() -> void:
	await ready_(4); var q := _meadow(9, 6); m.start_building(); m.ui.cat = "tools"; m.pick("road"); m.view._build = 1.0; cam(View.spot(q.x + 4, q.y + 1.5), 6); tap(q + Vector2i(0, 5)); tap(q + Vector2i(4, 5)); tap(q + Vector2i(4, 1)); over(q + Vector2i(8, 1)); m._marks(); m.set_process(false); m.view.frame(.1, 1); await take("roads"); m.set_process(true)
func _meadow(w: int, d: int) -> Vector2i: return place_for(v, w, d)
func p_homes() -> void: nice(TOWN, 1); await show_(.33); folk(60); cam(mid + Vector3(3.5, 0, 1), 5, .2, .75); await take("homes")
func p_steps() -> void:
	for a in [[1, "camp", 4.0, .5], [4, "hall", 6.5, .2], [10, "hall", 9.5, .2], [12, "hall", 9.5, .2]]: await ready_(a[0]); root.size = Vector2i(672, 1008); m.view.front = 99; cam(first(a[1]), a[2], a[3], .8); await take("steps%d" % a[0])
func p_help() -> void:
	await ready_(2); size_(false); cam(first("camp") + Vector3(1.5, 0, 1.5), 9, .1, .8); m.ui.talk_effort("well"); await take("help", false)
func p_work() -> void: nice(["hall", "farm", "windmill", "house", "house", "bakery", "house", "house", "farm", "sawmill", "market", "house", "veg", "house"]); await show_(.28); cam(first("farm").lerp(first("windmill"), .5), 9, .2, .75); await take("work")
func p_happy() -> void: nice(["well", "garden", "house", "garden", "house", "bench", "house", "house", "house", "garden", "house", "house", "tavern"]); await show_(.33); trim_(); cam(first("well").lerp(first("garden"), .5) + Vector3(1.5, 0, -1), 4.8, .1, .75); await take("happy")
func p_evening() -> void: nice(TOWN); await show_(.735); trim_(); cam(mid + Vector3(0, 0, 1), 6, .1, .65); await take("evening")
func p_stores() -> void: nice(["barn", "house", "barn", "house", "market", "house", "barn", "farm", "sawmill", "house"]); await show_(.3); cam(first("barn") + Vector3(1, 0, 0), 4.6, .1, .75); await take("stores")
func p_laws() -> void: await ready_(8); size_(false); m.ui.hall(); await take("laws", false)
func p_places() -> void:
	await ready_(4); v.open.windmill = true; size_(false); Guide._shelf(m.ui, "food", "windmill"); Guide._good_place(m, "windmill"); var g: Vector3 = m.view.goto; m.view.jump(g, 9); await wait(2); var n: Vector2 = m.view.cam.unproject_position(g); var to: Vector3 = m.view.ground_at(n - Vector2(560, 230)); m.view.jump(to, 9); await wait(2); var p: Vector2 = m.view.cam.unproject_position(g); m._aim(p); slide(p, p); Input.warp_mouse(p); await take("places", false)
func p_join() -> void:
	await ready_(7); var best := {}
	for y in range(36, 62): for x in range(36, 62): if best.is_empty(): var o := v.fresh("house", x, y); if v.fits(o) == "" and not v.mates(o).is_empty(): best = o
	size_(false); m.start_building(); m.ui.cat = "homes"; m.pick("house"); m.view._build = 1; m.view.jump(View.spot(best.x, best.y), 7); await wait(2); var p: Vector2 = m.view.cam.unproject_position(View.spot(best.x + .5, best.y + .5)); Input.warp_mouse(p); slide(p, p); m._aim(p); m._click(Vector2i(best.x, best.y)); m.view._focus = 1; m.ui.show_shelf(); await take("join", false)
func p_stories() -> void:
	nice([]); v.build_roads(rect(X - 1, Y + 3, 9, 1)); for q in rect(X + 1, Y + 2, 6, 1): v.road[q.y * Defs.MAP + q.x] = 0
	for i in 4: var o := v.fresh("house", X + 1 + i * 2 - (1 if i > 3 else 0), Y - 1 if false else Y + 2); o.turn = 0; o.id = v.next; v.next += 1; v.b[o.id] = o; v._stand(o); o.shape = "one"; o.lv = 1 + i; o["var"] = [0, 2, 1, 3][i]
	await show_(.33); cam(View.spot(X + 4.2, Y + 2) + Vector3(0, .9, 0), 4, .0, .5); await take("stories")
func p_deco() -> void: nice(TOWN); await show_(.33); trim_(); cam(mid + Vector3(0, 0, .2), 5.2, .1, .75); await take("deco")
func p_streets() -> void: nice(TOWN); await show_(.5); trim_(); v.plan_feast("lanterns", Vector2i(X, Y - 2)); v.clock = .70; v.tick(); v.clock = .80; cam(mid, 7, .1, .7); await take("streets")
func p_dice() -> void:
	nice(TOWN); await show_(.74); m.tavern = Tavern.new(m); m.ui.hud.visible = false; m.add_child(m.tavern); root.disable_3d = true; var t: Tavern = m.tavern; await wait(8); t._top.visible = false; t._low.visible = false; t._shade.visible = false; m.set_process(false); t._news.modulate.a = 0; await take("dice", false); m.set_process(true); t.queue_free(); m.tavern = null; root.disable_3d = false; m.ui.hud.visible = true
func p_book() -> void: await ready_(8); size_(false); m.ui.recipes(); await take("book", false)
func p_boat() -> void: await ready_(8, .69); v.trip = {"who": "", "with": [], "to": "river", "back": v.played + 400, "from": v.played - 7, "fork": -1, "way": -1, "asked": false}; v.guest = {"who": "river", "said": 0, "came": v.played - 60}; cam(first("port") + Vector3(0, 0, -.5), 5, .2, .7); await take("boat")
func p_land() -> void: await ready_(5); cam(View.spot(30, 30), 17, 0, .8); await take("land")
func p_wonder() -> void:
	nice(["startower", "moonfountain", "elder", "house", "house", "house", "tavern", "house", "house", "garden", "house", "house"])
	for k in Defs.WONDERS: v.the(k).lv = 3
	await show_(.80); cam(first("startower").lerp(first("moonfountain"), .5).lerp(first("elder"), .33), 9, .1, .65); await take("wonder")
func p_any() -> void:
	v = city(); v.phase = 8; await show_(.33); var q := _meadow(16, 9); rich(v); v.build_roads(rect(q.x, q.y + 7, 16, 1) + rect(q.x + 8, q.y, 1, 7))
	v.place("well", q.x + 9, q.y + 8); v.place("market", q.x + 6, q.y + 8); print("any: ", Blocks.why_no_plan(v, rect(q.x + 1, q.y + 2, 3, 5) + rect(q.x + 4, q.y + 3, 6, 3), 3), " ", Blocks.why_no_plan(v, rect(q.x + 12, q.y + 2, 3, 5), 3))
	Blocks.plan(v, rect(q.x + 1, q.y + 2, 3, 5) + rect(q.x + 4, q.y + 3, 6, 3), 3); Blocks.work(v, 5000); Blocks.plan(v, rect(q.x + 12, q.y + 2, 3, 5), 3); Blocks.work(v, Blocks.PACE * 21); folk(60); cam(View.spot(q.x + 8, q.y + 4.5) + Vector3(0, 1, 0), 7, .1, .7); await take("any")
func p_canals() -> void:
	await ready_(10); var q := _meadow(13, 8); rich(v); Canals.build(v, rect(q.x, q.y + 4, 13, 1) + rect(q.x + 9, q.y + 5, 1, 3)); v.build_roads(rect(q.x, q.y + 5, 9, 1)); v.build_roads(rect(q.x + 4, q.y, 1, 8)); v.build_roads(rect(q.x + 10, q.y + 5, 3, 1))
	for i in 13: if i != 4: var o := v.put(v.fresh("house", q.x + i, q.y + 3)); o.lv = 1 + i % 3
	for i in [10, 11]: v.put(v.fresh("house", q.x + i, q.y + 6))
	v = Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); await show_(.33); folk(60); cam(View.spot(q.x + 6, q.y + 4.6), 5.5, .1, .8); await take("canals")
func p_floors() -> void: await _high(); cam(mid, 8.5, .1, .7); await take("floors")
func p_stairs() -> void: await _high(); cam(mid + Vector3(-1, 0, 0), 6, 1.6, .7); await take("stairs")
func _high() -> void: # two houses with a floor on top, a street in the air between them, and a stair (the same piece as in tests/high.gd)
	v = city(); rich(v); await show_(.33); var p := place_for(v, 18, 11); v.build_roads(rect(p.x, p.y + 9, 18, 1) + rect(p.x + 8, p.y, 2, 9)); for a in [["well", 7], ["tavern", 10], ["market", 4]]: v.place(a[0], p.x + a[1], p.y + 10)
	var l := [Blocks.plan(v, rect(p.x, p.y + 2, 7, 6) + rect(p.x, p.y, 2, 2), 2)]; Blocks.work(v, 2000); l.append(Blocks.plan(v, rect(p.x + 11, p.y + 2, 6, 6), 2)); Blocks.work(v, 2000); for o in l: Blocks.lay(v, o)
	v.played += 600; Blocks.morning(v); var u := Blocks.up(p, 3); Blocks.deck(v, rect(u.x + 7, u.y + 4, 4, 3)); v.build_roads(rect(u.x, u.y + 6, 17, 1) + rect(u.x + 3, u.y + 2, 1, 4) + rect(p.x + 7, p.y + 6, 1, 1)); v.build_roads(rect(p.x + 7, p.y + 2, 1, 1)); v.build_roads(rect(u.x + 4, u.y + 3, 3, 1)); Blocks.climb(v, Blocks.stair(v, Vector2i(p.x + 7, p.y + 2), Vector2i(u.x + 6, u.y + 2))); v.build_roads(rect(u.x + 4, u.y + 2, 3, 1))
	v.put(v.fresh("tavern", u.x + 8, u.y + 4)); Blocks.plan(v, rect(u.x + 12, u.y + 2, 4, 4), 1); Blocks.work(v, 1000); for q in [[0, 2], [1, 2], [0, 4], [1, 4], [4, 5], [5, 5], [2, 7], [3, 7]]: v.put(v.fresh("house", u.x + q[0], u.y + q[1]))
	folk(60); mid = View.spot(p.x + 8.5, p.y + 5) + Vector3(0, 1, 0)
