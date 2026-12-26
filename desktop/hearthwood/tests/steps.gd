extends "res://tests/play.gd"
func _ready_to_go() -> void: for i in 260: if not m.ui.reveal.ready_(): await wait(1)
func _on() -> void: # through everything that wants to be seen
	for i in 1200:
		if m.ui.reveal.ready_(): m.ui.reveal.next()
		if m.ui.reveal.busy(): await wait(1)
	await wait(12)
func _mark(b: Control) -> String: var p := b.get_node_or_null("new") if b else null; return (p.get_child(0) as Label).text if p and p.visible else ""
func _find_b(t: String) -> Control:
	for b in buttons(m.ui): if b.text == t or b.text == "" and words(b).begins_with(t + " "): return b
	return null
# A new village from the first tent to its hall: what is open, what is locked, and that you can always touch what you put down
func _beside(cy: int, cx: int, t: String) -> Dictionary: # the first free place at the first road
	var v: Village = m.v
	for y in range(cy - 3, cy + 3): for x in range(cx - 7, cx + 7): var o := v.fresh(t, x, y); if v.fits(o) == "" and (v.on_road(o) or not Defs.B[t].road): return o
	return {}
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; seed(7); await press("Start a village" if words(m.ui).contains("Start a village") else "New village"); var v: Village = m.v; m.ui.set_process(true)
	ok(v.step and v.count("camp", false) == 1 and v.phase == 0, "it begins as a camp"); for i in 60: if not m.ui.reveal.showing(): await wait(1)
	# a big moment: nothing goes through before the panel with Continue is there, and the village waits
	ok(m.ui.reveal.shown == ["Your Camp"], "a big title: %s" % [m.ui.reveal.shown]); var t0: float = v.played; await wait(10); await click(Vector2(800, 400)); await key(KEY_B); await key(KEY_ENTER); await wait(6); ok(m.ui.reveal.showing() and not m.ui.reveal.ready_() and m.mode == "look" and v.played == t0, "it can't be skipped, and the village waits"); await _ready_to_go(); await shot("s-camp"); await click(Vector2(800, 200)); ok(m.ui.reveal.showing(), "a click beside the button does nothing"); await press("Continue"); await wait(30)
	ok(not m.ui.reveal.showing() and m.mode == "look" and m.ui.hud.modulate.a > .95, "Continue closes it"); await press("Build"); var l := words(m.ui.shelf); ok(l.contains("House") and not l.contains("Crafts") and not l.contains("Decorate") and not l.contains("Lumber"), "only houses and roads: " + l); await shot("s-shelf")
	var c := View.middle(v.the("camp")); m.view.jump(c, 8); await press("Done"); await wait(2); await click(m.view.cam.unproject_position(c + Vector3(0, .1, 0))); ok(m.ui.on_page() and words(m.ui).contains("Your chest") and words(m.ui).contains("To become a Settlement"), "a click on the camp opens the chest"); await shot("s-chest"); await press("Close")
	await press("The way of your settlement"); ok(words(m.ui).contains("Hamlet") and words(m.ui).contains("Empire"), "the way is a page"); await shot("s-way"); await press("Close")
	var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); v.build_roads(range(-6, 7).map(func(i): return Vector2i(cx + i, cy)))
	ok(v.why_not("veg") == Defs.OPENS.veg[2] and v.taxes() == 0, "no farm before a house, and no gold out of nothing"); v.put(_beside(cy, cx, "house")); grow(1.5); ok(v.pop == 2 and v.taxes() == 0 and v.made.gold == 0, "two people without work pay nothing: %s" % v.taxes()); ok(not v.opened("veg") and Efforts.open(v, "veg"), "a house brings the gardener, but no farm yet")
	# seeds: somebody asks, you go there, and every click does something
	m.view.jump(View.spot(cx, cy), 9); await wait(3); await press("The gardener needs your help"); ok(m.ui.talk.visible and words(m.ui.talk).contains("0 of 3"), "the gardener asks for seeds"); await shot("s-gardener"); await press("Show me where"); ok(not m.ui.talk.visible and not v.tasks.veg.new, "you know where"); await wait(20); await shot("s-seeds")
	for i in 3: m.view.jump(View.spot(v.tasks.veg.spots[i][0], v.tasks.veg.spots[i][1]), 8); await wait(3); await press("Gather wild seeds"); ok(Efforts.have(v, "veg") == i + 1, "seeds %d" % (i + 1))
	ok(v.opened("veg") and v.unseen.has("veg"), "the farm is earned"); await _ready_to_go(); ok(m.ui.reveal.shown[-1] == "Vegetable Farm" and words(m.ui.reveal).contains("choose a good place"), "it comes on a card: %s" % [m.ui.reveal.shown]); await shot("s-card"); await key(KEY_ENTER); await wait(40); ok(not m.ui.reveal.busy(), "Enter goes on, too")
	# the bubbles: from the button to the tab to the card, and then they are gone
	ok(_mark(m.ui.build) == "!", "a bubble on Build: '%s'" % _mark(m.ui.build)); await press("Build"); ok(_mark(_find_b("Food")) == "1" and _mark(_find_b("Homes")) == "", "a number on Food"); await press("Food"); ok(_mark(_find_b("Vegetable Farm")) == "!", "a mark on the card"); await shot("s-bubbles"); await press("Done"); ok(_mark(m.ui.build) == "" and v.unseen.is_empty(), "you have seen it"); await press("Build"); await press("Food"); ok(_mark(_find_b("Food")) == "" and _mark(_find_b("Vegetable Farm")) == "", "and it stays seen"); await press("Done")
	var o: Dictionary = _beside(cy, cx, "house"); o.x = v.b.values()[-1].x + 1; ok(v.mates(v.fresh("house", v.b.values()[-1].x + 1, v.b.values()[-1].y)).is_empty(), "houses can't join yet"); v.put(_beside(cy, cx, "veg")); grow(.5); ok(v.taxes() > 0, "work brings gold: %.1f" % v.taxes())
	# trees: a locked card on the shelf leads you there, three hits each, and you keep the wood
	ok(Efforts.open(v, "lumber"), "the farm brings the woodcutter"); await press("Build"); await press("Crafts"); await press("Lumber Camp"); ok(m.mode == "look" and m.ui.talk.visible, "a locked card lets the woodcutter talk"); await press("Show me where"); var w0: float = v.res.wood; var s0: Array = v.tasks.lumber.spots[0]; m.view.jump(View.spot(s0[0], s0[1]), 5); await wait(3); for i in 3: m.ui.work("lumber", 0); await wait(1)
	ok(s0[2] == 3 and v.res.wood == w0 + 5 and v.bare[s0[1] * Defs.MAP + s0[0]] == 1, "a tree falls"); await shot("s-trees"); await wait(40); ok(m.view.wild_at(s0[0], s0[1]) != "tree", "and is gone"); for i in 5: for k in 3: m.ui.work("lumber", i)
	ok(v.opened("lumber"), "the camp for wood is earned"); await _on(); ok(v.book.is_empty(), "nothing is found by accident"); await shot("s-first")
	v.res.merge({"gold": 900.0, "wood": 900.0, "stone": 40.0}, true); v.put(_beside(cy, cx, "lumber")); for i in 5: v.put(_beside(cy, cx, "house"))
	grow(3); ok(v.phase == 0 and v.why_no_step(1) != "", "people alone are not enough: " + v.why_no_step(1)); m.ui.hall(); await shot("s-fill"); ok(not v.chest_gap().has("stone"), "the stone for the well is safe"); await press("Put it in"); ok(v.phase == 1 and v.safe.gold < 30, "the full chest pays for the Settlement"); m.ui.close(); await _on(); ok(m.ui.reveal.shown[-1] == "Settlement", "and it is a moment: %s" % [m.ui.reveal.shown])
	# a shovel: damp ground counts, dry ground does not
	await press("The well digger needs your help") if false else m.ui.talk_effort("well"); await wait(2); await press("Take the shovel"); ok(m.mode == "seek" and m.seeking == "well" and m.ui.shelf.visible, "a shovel in your hand"); var dry := Vector2i(-1, -1)
	for y in range(32, 64): for x in range(32, 64): if dry.x < 0 and Efforts._free(v, x, y) and Efforts.damp(v, x, y) < .4: dry = Vector2i(x, y)
	if dry.x >= 0: m.view.jump(View.spot(dry.x + .5, dry.y + .5), 7); await wait(2); await click(at(dry.x + .5, dry.y + .5)); ok(v.tasks.well.n == 0 and v.tasks.well.finds.size() == 1 and words(m.ui.shelf).contains("water"), "dry: " + words(m.ui.shelf))
	for i in 3:
		var h := Efforts.hint(v, "well", cx, cy); m.view.jump(View.spot(h.x, h.y), 7); await wait(2); await click(at(h.x, h.y)); ok(v.tasks.well.n == i + 1, "water %d" % (i + 1)); if i == 0: await shot("s-dig")
	ok(v.opened("well") and m.mode == "look" and not m.ui.shelf.visible, "the well is earned"); await _on(); v.put(_beside(cy, cx, "well")); for i in v.tasks.quarry.spots.size(): for k in 3: m.ui.work("quarry", i)
	ok(v.opened("quarry") and v.res.stone > 15, "and the quarry"); v.res.merge({"gold": 900.0, "wood": 150.0, "stone": 100.0}, true); v.put(_beside(cy, cx, "quarry")); for i in 6: v.put(_beside(cy, cx, "house"))
	v.res.wood = 150.0; grow(4); v.res.merge({"gold": 900.0, "wood": 150.0, "stone": 150.0}, true); v.fill_chest(); v.mood = 60.0; v._after(); ok(v.phase == 2 and v.opened("garden") and v.why_not("hall") != "", "a Hamlet with %d people, phase %d: %s" % [v.pop, v.phase, v.why_no_step(2)]); await _on(); await press("Build"); await shot("s-shelf-hamlet"); await press("Done")
	v.goal = 0; v._next_goal(); v.goal = Defs.GOALS.map(func(q): return q.id).find("hall"); m.ui.refresh(); ok(words(m.ui).contains("of 450"), "the goal says how far it is"); await shot("s-goal"); v.res.merge({"gold": 900.0, "wood": 300.0, "stone": 200.0}, true); v.fill_chest(); v.res.wood = 300.0; v.fill_chest(); ok(v.why_not("hall").begins_with("First grow to 45") or v.pop >= 45, "a hall needs people: " + v.why_not("hall")); v.pop = 46; v.mood = 40.0; ok(v.why_not("hall").begins_with("People should be happier"), "and happy ones: " + v.why_not("hall")); v.mood = 70.0; ok(v.why_not("hall") == "", "now: " + v.why_not("hall"))
	v.put(_beside(cy, cx, "hall")); ok(v.rank == 1 and v.phase == 3 and v.count("camp", false) == 0, "the camp makes room for the hall"); ok(v.may_join() and v.deco_open("pot") and not v.deco_open("lamp"), "homes can join, and the first decorations are open"); await _ready_to_go(); ok(m.ui.reveal.shown[-1].begins_with("Village, Joined homes, Laws, Decorations"), "title and cards in one moment: " + m.ui.reveal.shown[-1]); await shot("s-village-moment"); await _on(); ok(v.unseen.has("join") and v.unseen.has("laws") and _mark(m.ui.chest_button) == "!", "the laws are new"); await press("Your hall"); ok(not v.unseen.has("laws"), "and seen"); await shot("s-hall"); await press("Close")
	# the pinwheel
	v.res.merge({"gold": 900.0, "wood": 300.0, "stone": 200.0, "planks": 60.0}, true); v.put(_beside(cy, cx, "farm")); ok(Efforts.open(v, "windmill"), "the miller comes"); await _on(); m.start_seek("windmill"); var h := Efforts.hint(v, "windmill", cx, cy); m.view.jump(View.spot(h.x, h.y), 8); await wait(2); slide(at(h.x, h.y), at(h.x, h.y)); m._seek(at(h.x, h.y), .1); ok(m.view.tool != null and m.sound.breeze > .4, "the pinwheel turns: %.2f" % m.sound.breeze); await click(at(h.x, h.y)); ok(v.tasks.windmill.n == 1 and m.view.works.size() >= 1, "a flag"); await shot("s-wind"); await press("Later"); ok(m.mode == "look" and m.view.tool == null and m.sound.breeze == 0, "you can put it away")
	for i in 2: h = Efforts.hint(v, "windmill", cx, cy); Efforts.seek(v, "windmill", int(h.x), int(h.y))
	ok(v.opened("windmill"), "three windy places"); await _on(); m.start_building(); m.pick("windmill"); var best := {}; for y in range(28, 68): for x in range(28, 68): var q := v.fresh("windmill", x, y); if v.fits(q) == "" and (best.is_empty() or Efforts.bonus(v, q) > Efforts.bonus(v, best)): best = q
	m.held.x = best.x; m.held.y = best.y; m._show_held(.1); ok(words(m.ui.shelf).contains("windy") and words(m.ui.shelf).contains("% more flour"), "a good place says so: " + words(m.ui.shelf)); m.stop_building()
	v.unseen.erase("join"); v.done.append("marketvillage")
	# a decoration: on the grid, straight, and you can touch it from the street
	v.res.gold = 900.0; m.view.jump(View.spot(cx, cy + 3), 8); await press("Build"); await press("Decorate"); await shot("s-deco"); await press("Rose Hedge"); m._aim_deco(m.view.cam.unproject_position(Vector3(m.view.at.x + .13, 0, m.view.at.z + .09))); ok(is_zero_approx(fposmod(m.trinket.rot, PI / 2)) and is_zero_approx(fposmod(m.trinket.x, .25)), "a hedge lies straight on the grid"); var was: float = m.trinket.rot
	await key(KEY_R); ok(is_equal_approx(m.trinket.rot - was, PI / 2), "R turns it a quarter"); var e := InputEventKey.new(); e.keycode = KEY_R; e.shift_pressed = true; e.pressed = true; root.push_input(e); e = e.duplicate(); e.pressed = false; root.push_input(e); await wait(1); ok(is_equal_approx(m.trinket.rot, was), "Shift and R turns it back")
	e = e.duplicate(); e.shift_pressed = false; e.pressed = true; root.push_input(e); slide(Vector2(800, 400), Vector2(600, 400)); await wait(1); ok(m.trinket.rot < was - 1, "R and the mouse turns it to the left"); slide(Vector2(600, 400), Vector2(1000, 400)); await wait(1); ok(m.trinket.rot > was, "and to the right"); e = e.duplicate(); e.pressed = false; root.push_input(e); await wait(1)
	var spot := Vector2.INF
	for y in range(-12, 13): for x in range(-12, 13): var q := Vector2(m.view.at.x + x * .5, m.view.at.z + y * .5).snapped(Vector2.ONE * .25); var p: Vector2 = m.view.cam.unproject_position(Vector3(q.x, 0, q.y)); if spot == Vector2.INF and m.view.deco_ok({"type": "hedge", "x": q.x, "z": q.y}) and p.y > 200 and p.y < 520 and p.x > 340 and p.x < 1080 and [Vector2.ZERO, Vector2(.5, .5)].all(func(w): return m.view.pick(m.view.cam.unproject_position(Vector3(q.x + w.x, .15, q.y + w.y))).is_empty()): spot = q
	var on := func(q: Vector2, h := 0.0) -> Vector2: return m.view.cam.unproject_position(Vector3(q.x, h, q.y))
	var paid: float = v.res.gold; slide(on.call(spot), on.call(spot)); m._aim_deco(on.call(spot)); await shot("s-landing"); await click(on.call(spot)); ok(v.deco.size() == 1 and v.res.gold == paid - 12, "it stands there"); await key(KEY_ESCAPE); await press("Done"); ok(m.mode == "look", "back to looking"); await wait(20); await click(on.call(spot, .15)); ok(m.ui.side.visible and words(m.ui.side).contains("Rose Hedge"), "a click on the street finds it"); await shot("s-small"); await press("Move"); ok(m.trinket.get("id", 0) == 1, "and it is in your hand")
	await click(on.call(spot + Vector2(.5, .5))); ok(v.deco.size() == 1 and m.mode == "look" and Vector2(v.deco[1].x, v.deco[1].z).distance_to(spot + Vector2(.5, .5)) < .01, "moved, and back in the village"); await wait(20); await click(on.call(spot + Vector2(.5, .5), .15)); var g0: float = v.res.gold; await press("Take away"); ok(v.deco.is_empty() and v.res.gold >= g0 + 12, "gone, and everything paid back")
	# a road: first the squares, then Build
	await press("Build"); await press("Roads & Tools"); await press("Road"); m._over = Vector2i(cx, cy + 2); m._mark = ""; m._marks(); await shot("s-road"); ok(m.plan.is_empty(), "pointing alone marks nothing"); await press("Done")
	# the book comes later, and so do pairs
	v.pop = 95; v.mood = 70.0; v.safe.merge({"gold": 1200.0, "wood": 500.0, "stone": 300.0}, true); v.res.bread = 50.0; v.res.merge({"gold": 900.0, "wood": 900.0, "stone": 300.0, "planks": 200.0}, true); v.open.merge({"market": true, "sawmill": true}); var mk: Dictionary = _beside(cy, cx, "market"); if mk.is_empty(): v.build_roads(range(-6, 7).map(func(i): return Vector2i(cx + i, cy + 6))); mk = v.fresh("market", cx - 2, cy + 7)
	v.put(mk); v._after(); ok(v.phase == 4 and v.has_book(), "a Market Village, phase %d" % v.phase); v.rank = 2; ok(v.why_no_hall() == "First become a Great Town", "the way counts: " + v.why_no_hall()); v.rank = 1; await _on(); for i in 1500: if not m.ui.talk.visible: await wait(1)
	ok(m.ui.talk.visible and words(m.ui.talk).contains("mother's book"), "Grandmother Ilse brings the book"); await shot("s-book"); await press("Open the book"); await shot("s-recipes"); await press("Close"); m.ui.village_page(); await shot("s-village"); await press("Close")
	# the jetty: three posts, and then a horn answers from the river
	ok(Efforts.open(v, "port"), "the harbour master comes with the Market Village"); v.res.planks = 200.0; m.sound.log.clear(); for i in v.tasks.port.spots.size(): for k in 3: m.ui.work("port", i)
	ok(v.opened("port") and not m.sound.log.has("horn"), "the jetty stands"); await wait(20); ok(m.sound.log.has("horn"), "and a horn answers: %s" % [m.sound.log]); await _on()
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
