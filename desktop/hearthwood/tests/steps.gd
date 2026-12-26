extends "res://tests/play.gd"
# A new village from the first tent to its hall: what is open, what is locked, and that you can always touch what you put down
func _beside(cy: int, cx: int, t: String) -> Dictionary: # the first free place at the first road
	var v: Village = m.v
	for y in range(cy - 3, cy + 3): for x in range(cx - 7, cx + 7): var o := v.fresh(t, x, y); if v.fits(o) == "" and (v.on_road(o) or not Defs.B[t].road): return o
	return {}
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; seed(7); await press("Start a village" if words(m.ui).contains("Start a village") else "New village"); var v: Village = m.v; m.ui.set_process(true)
	ok(v.step and v.count("camp", false) == 1 and v.phase == 0, "it begins as a camp"); await shot("s-camp"); await press("Build"); var l := words(m.ui.shelf); ok(l.contains("House") and not l.contains("Crafts") and not l.contains("Decorate") and not l.contains("Lumber"), "only houses and roads: " + l); await shot("s-shelf")
	var c := View.middle(v.the("camp")); m.view.jump(c, 8); await press("Done"); await wait(2); await click(m.view.cam.unproject_position(c + Vector3(0, .1, 0))); ok(m.ui.on_page() and words(m.ui).contains("Your chest"), "a click on the camp opens the chest"); await shot("s-chest"); await press("Close")
	await press("The way of your settlement"); ok(words(m.ui).contains("Hamlet") and words(m.ui).contains("Empire"), "the way is a page"); await shot("s-way"); await press("Close")
	var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); v.build_roads(range(-6, 7).map(func(i): return Vector2i(cx + i, cy)))
	ok(v.why_not("veg") == Defs.OPENS.veg[2] and v.taxes() == 0, "no farm before a house, and no gold out of nothing"); v.put(_beside(cy, cx, "house")); grow(1.5); ok(v.pop == 2 and v.taxes() == 0 and v.made.gold == 0, "two people without work pay nothing: %s" % v.taxes()); ok(v.opened("veg") and not v.opened("lumber"), "a house opens the farm")
	var o: Dictionary = _beside(cy, cx, "house"); o.x = v.b.values()[-1].x + 1; ok(v.mates(v.fresh("house", v.b.values()[-1].x + 1, v.b.values()[-1].y)).is_empty(), "houses can't join yet"); v.put(_beside(cy, cx, "veg")); grow(.5); ok(v.taxes() > 0, "work brings gold: %.1f" % v.taxes()); ok(v.opened("lumber"), "the farm opens the camp for wood"); ok(v.book.is_empty(), "nothing is found by accident"); await wait(3); await shot("s-first")
	v.res.merge({"gold": 900.0, "wood": 900.0, "stone": 300.0}, true); v.put(_beside(cy, cx, "lumber")); for i in 4: v.put(_beside(cy, cx, "house"))
	grow(3); ok(v.phase == 1 and v.opened("well") and v.opened("fishing"), "a Settlement with %d people" % v.pop); v.res.merge({"gold": 900.0, "wood": 150.0, "stone": 150.0}, true); v.put(_beside(cy, cx, "well")); v.put(_beside(cy, cx, "quarry")); for i in 6: v.put(_beside(cy, cx, "house"))
	grow(4); ok(v.phase == 2 and v.opened("hall") and v.opened("barn"), "a Hamlet with %d people, phase %d" % [v.pop, v.phase]); await wait(4); await press("Build"); await press("Crafts"); await shot("s-shelf-hamlet"); await press("Done")
	v.goal = 0; v._next_goal(); v.goal = Defs.GOALS.map(func(q): return q.id).find("hall"); m.ui.refresh(); ok(words(m.ui).contains("of 240"), "the goal says how far it is"); await shot("s-goal"); m.ui.hall(); v.res.gold = 500.0; m.ui.hall(); await shot("s-fill"); await press("Put it in"); ok(v.safe.gold >= 240 and v.safe.wood >= 170, "you can fill the chest yourself"); await press("Close")
	v.put(_beside(cy, cx, "hall")); ok(v.rank == 1 and v.phase == 3 and v.count("camp", false) == 0, "the camp makes room for the hall"); ok(v.may_join() and v.deco_open("pot") and not v.deco_open("lamp"), "homes can join, and the first decorations are open"); await wait(80)
	# a decoration: on the grid, straight, and you can touch it from the street
	v.res.gold = 900.0; m.view.jump(View.spot(cx, cy + 3), 8); await press("Build"); await press("Decorate"); await shot("s-deco"); await press("Rose Hedge"); m._aim_deco(m.view.cam.unproject_position(Vector3(m.view.at.x + .13, 0, m.view.at.z + .09))); ok(is_zero_approx(fposmod(m.trinket.rot, PI / 2)) and is_zero_approx(fposmod(m.trinket.x, .25)), "a hedge lies straight on the grid"); var was: float = m.trinket.rot
	await key(KEY_R); ok(is_equal_approx(m.trinket.rot - was, PI / 2), "R turns it a quarter"); var e := InputEventKey.new(); e.keycode = KEY_R; e.shift_pressed = true; e.pressed = true; root.push_input(e); e = e.duplicate(); e.pressed = false; root.push_input(e); await wait(1); ok(is_equal_approx(m.trinket.rot, was), "Shift and R turns it back")
	e = e.duplicate(); e.shift_pressed = false; e.pressed = true; root.push_input(e); slide(Vector2(800, 400), Vector2(600, 400)); await wait(1); ok(m.trinket.rot < was - 1, "R and the mouse turns it to the left"); slide(Vector2(600, 400), Vector2(1000, 400)); await wait(1); ok(m.trinket.rot > was, "and to the right"); e = e.duplicate(); e.pressed = false; root.push_input(e); await wait(1)
	var spot := Vector2.INF
	for y in range(-12, 13): for x in range(-12, 13): var q := Vector2(m.view.at.x + x * .5, m.view.at.z + y * .5).snapped(Vector2.ONE * .25); var p: Vector2 = m.view.cam.unproject_position(Vector3(q.x, 0, q.y)); if spot == Vector2.INF and m.view.deco_ok({"type": "hedge", "x": q.x, "z": q.y}) and p.y > 200 and p.y < 520 and p.x > 340 and p.x < 1080 and [Vector2.ZERO, Vector2(.5, .5)].all(func(w): return m.view.pick(m.view.cam.unproject_position(Vector3(q.x + w.x, .15, q.y + w.y))).is_empty()): spot = q
	var on := func(q: Vector2, h := 0.0) -> Vector2: return m.view.cam.unproject_position(Vector3(q.x, h, q.y))
	var paid: float = v.res.gold; slide(on.call(spot), on.call(spot)); m._aim_deco(on.call(spot)); await shot("s-landing"); await click(on.call(spot)); ok(v.deco.size() == 1 and v.res.gold == paid - 12, "it stands there"); await key(KEY_ESCAPE); await press("Done"); ok(m.mode == "look", "back to looking"); await wait(20); await click(on.call(spot, .15)); ok(m.ui.side.visible and words(m.ui.side).contains("Rose Hedge"), "a click on the street finds it"); await shot("s-small"); await press("Move"); ok(m.trinket.get("id", 0) == 1, "and it is in your hand")
	await click(on.call(spot + Vector2(.5, .5))); ok(v.deco.size() == 1 and m.mode == "look" and Vector2(v.deco[1].x, v.deco[1].z).distance_to(spot + Vector2(.5, .5)) < .01, "moved, and back in the village"); await wait(20); await click(on.call(spot + Vector2(.5, .5), .15)); await press("Take away"); ok(v.deco.is_empty() and v.res.gold == paid, "gone, and everything paid back")
	# a road: first the squares, then Build
	await press("Build"); await press("Roads & Tools"); await press("Road"); m._over = Vector2i(cx, cy + 2); m._mark = ""; m._marks(); await shot("s-road"); ok(m.plan.is_empty(), "pointing alone marks nothing"); await press("Done")
	# the book comes later, and so do pairs
	v.pop = 70; v.res.bread = 50.0; v.res.merge({"gold": 900.0, "wood": 900.0, "stone": 300.0, "planks": 200.0}, true); v.open.merge({"market": true, "sawmill": true}); var mk: Dictionary = _beside(cy, cx, "market"); if mk.is_empty(): v.build_roads(range(-6, 7).map(func(i): return Vector2i(cx + i, cy + 6))); mk = v.fresh("market", cx - 2, cy + 7)
	v.put(mk); v._after(); ok(v.phase == 4 and v.has_book(), "a Market Village, phase %d" % v.phase); v.rank = 2; ok(v.why_no_hall() == "First become a Great Town", "the way counts: " + v.why_no_hall()); v.rank = 1; for i in 300: if not m.ui.talk.visible: await wait(1)
	ok(m.ui.talk.visible and words(m.ui.talk).contains("mother's book"), "Grandmother Ilse brings the book"); await shot("s-book"); await press("Open the book"); await shot("s-recipes"); await press("Close"); m.ui.village_page(); await shot("s-village"); await press("Close")
	var said := {}; for k in Defs.RECIPES: said[m.ui._riddle(k)] = true
	ok(said.size() == Defs.RECIPES.size(), "every recipe has its own riddle")
	# the dice: keeping all of them costs no roll, and you can let one go
	var r := Roofs.new("fiddler", 10, [], 3); r.turn = 0; r.begin(); r.roll(); for i in r.dice.size(): r.dice[i].face = 0; r.dice[i].keep = false; r.keep(i)
	var left: int = r.rolls; for i in 3: r.roll()
	ok(r.rolls == left, "rolling nothing costs nothing"); r.keep(0); ok(not r.dice[0].keep and r.roll().size() == 1, "let one go, and roll again")
	# happiness fades without care, and nobody runs away at once
	v.pop = 40; v.res.food = 9000.0; v.glad = []; for i in 60: v.tick()
	var high: int = v.happy; v.played += 2600; for i in 200: v.res.food = 900.0; v.tick()
	ok(v.happy < high - 5 and v.worn() > .8, "people get used to nice places: %d, then %d" % [high, v.happy]); v.res.merge({"gold": 900.0, "wood": 900.0}, true); ok(v.look_after() and v.worn() < .05, "a little love helps"); var had: int = v.pop; v.mood = 10.0; for i in 6: v._slow_tick(v.homes(), 1.0)
	ok(v.pop >= had, "nobody leaves at once")
	m.save(); var again := Village.unpack(m.peek(m.slot)); ok(JSON.stringify(again.pack()) == JSON.stringify(v.pack()), "all of it is saved"); print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
