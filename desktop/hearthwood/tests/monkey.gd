extends "res://tests/play.gd"
var joins := 0; var last_m := 0; var asked := 0
# clicks, drags and types at random, and checks the village after every step: SEED=1
func sound() -> void:
	var v: Village = m.v; var seen := 0
	for k in v.res: ok(v.res[k] >= -.001 and is_finite(v.res[k]), "%s is %s" % [k, v.res[k]])
	for o in v.b.values(): for q in v.ground(o): seen += 1; ok(v.bld[q.y * Defs.MAP + q.x] == o.id and (o.type == "house" and not o.get("arch", []).is_empty() or v.road[q.y * Defs.MAP + q.x] == 0 and not v.soaked(q.x, q.y)), o.type + " stands right")
	ok(seen == v.bld.size() - v.bld.count(0), "no ghosts on the map"); ok(m.view.nodes.size() == v.b.size(), "every building is drawn once"); ok(m.ui.on_page() or m.running, "the game goes on when no page is open"); ok(m.ui.hud.visible != (m.ui.on_page() or m.photo or (m.tavern != null and m.tavern.is_inside_tree())), "either the map or a window: hud %s page %s photo %s tavern %s %s running %s talk %s" % [m.ui.hud.visible, m.ui.on_page(), m.photo, m.tavern, m.tavern.state if m.tavern else "", m.running, m.ui.talk.visible]); ok(not m.ui.side.visible or m.v.b.has(m.ui.side_of.get("id", 0)) or m.v.deco.has(m.ui.side_of.get("deco", 0)), "the panel belongs to something"); ok(int(m.ui.side.visible) + int(m.ui.shelf.visible) + int(m.ui.talk.visible) <= 1, "one thing at a time"); ok(v.quests.keys().all(func(q): return v.book.get(q, 0) == 1), "only wishes that are open"); ok(v.b.values().filter(func(o): return o.type == "hall").size() <= 1 and v.b.values().filter(func(o): return o.type == "port").size() <= 1, "one hall, one port"); ok(v.wharf.keys().all(func(q): return v.b.has(v.wharf[q]) and not v.is_road(q.x, q.y)), "boats have room"); ok(v.laws.size() <= maxi(v.rank, 0), "not too many laws"); ok((m.mode == "look") != m.ui.shelf.visible, "the shelf is open while building"); ok(m.view.trinkets.size() == v.deco.size(), "every decoration is drawn once"); ok(m.trinket.is_empty() or m.mode == "deco", "small things only while decorating"); ok(v.own.values().all(func(n): return n >= 0), "nobody owns less than nothing")
	for o in v.b.values(): ok(m.view.nodes[o.id].get_child_count() == ((2 if o.garden else 1) if o.type == "house" else 1 + (1 if View.SAILS.has(o.type) or o.type in ["find_oak", "find_balloon"] else (4 if o.type == "find_ponies" and o.lv > 1 else 0))) and m.view.nodes[o.id].get_meta("lv") == o.lv, o.type + " shows its level"); ok(m.view.nodes[o.id].visible or o.id in m.view._hidden, o.type + " can be seen"); ok(o.type != "house" or Homes.find(v.house_tiles(o)).size() > 0, "a home has a shape")
	ok(m.join.is_empty() or not m.held.is_empty(), "joining needs a house in the hand"); ok(m.view.focusing == not m.join.is_empty(), "quiet only while joining")
func _friends_(r: RandomNumberGenerator) -> void: for w in m.v.folk: m.v.treasure[w] = 20; m.v.folk[w].step = maxi(m.v.folk[w].step, r.randi() % 3)
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(3); m.opt.chosen = true; var r := RandomNumberGenerator.new(); r.seed = int(OS.get_environment("SEED")); seed(r.seed); m.new_village(); var n := 0; var t0 := Time.get_ticks_msec()
	while Time.get_ticks_msec() - t0 < 45000 and bad < 5:
		n += 1; var k := r.randf(); var p := Vector2(r.randf() * 1600, r.randf() * 900); if n % 40 == 0: for g in m.v.res: m.v.res[g] += r.randf() * (400 if n < 4000 else 9000)
		if n % 60 == 0: await wait(1); fits("step %d" % n)
		if n % 400 == 0: m.v.rank = mini(4, m.v.rank + 1); var rk: String = Defs.RECIPES.keys()[r.randi() % 20]; m.v.book[rk] = 2; m.v.quests.erase(rk); _friends_(r); m.v.safe.gold = 99999.0; m.v.safe.wood = 99999.0; m.v.safe.stone = 99999.0; m.v.safe.planks = 99999.0
		if n % 500 == 0 and m.tavern == null and not m.ui.on_page(): for q in m.v.b.values(): if Village.counts_as(q, "tavern"): m.sit(q); break
		if n % 90 == 0 and m.v.phase >= 8 and m.tavern == null and not m.ui.on_page() and not m.photo and not m.ui.reveal.busy() and m.mode != "song": m.start_building(); m.ui.cat = "tools"; m.pick(["canal", "canal", "road", "clear"][r.randi() % 4])
		if m.mode in m.LINES and r.randf() < .5 and not m.ui.on_page(): var a := Vector2i(int(m.view.at.x) + 48 + r.randi_range(-6, 6), int(m.view.at.z) + 48 + r.randi_range(-6, 6)); m._over = a; m._tap(a); if r.randf() < .3: m.do_plan()
		if n % 200 == 0: m.v.own[Defs.DECO.keys()[15 + r.randi() % 10]] = 2
		var no := ["quit", "menu", "new village", "my villages", "take the photo", "open the folder"] if r.randf() < .93 else ["quit", "take the photo", "open the folder"]; var in_: bool = m.tavern != null and m.tavern.is_inside_tree(); if in_: m.tavern.fast = true; no = []
		var l := buttons(m.tavern if in_ else m.ui).filter(func(b): return not b.disabled and not no.any(func(w): return (b.text + b.tooltip_text).to_lower().contains(w)))
		if m.mode in ["place", "move"] and m.join.is_empty() and r.randf() < .5 and not m.held.is_empty(): # a place that is really free, beside a road if there is one
			for i in 60:
				var x := r.randi() % 46 + 24; var y := r.randi() % 46 + 24
				var o: Dictionary = m.held.duplicate(); o.x = x; o.y = y
				if m.v.fits(o) == "" and (i > 45 or m.v.on_road(o) or not m.v.mates(o).is_empty() or not m.v.pairs(o).is_empty()): m.view.jump(View.spot(x, y)); await wait(2); await click(at(x + m.held.w * .5, y + m.held.d * .5)); break
		elif not m.join.is_empty() and k < .4: await key([KEY_ENTER, KEY_ENTER, KEY_R, KEY_ESCAPE][r.randi() % 4])
		elif k < .45:
			if l.size(): await click(l[r.randi() % l.size()].get_global_rect().get_center())
		elif k < .6:
			if not buttons(m.ui).any(func(b): return b.text.to_lower().contains("quit") and b.get_global_rect().has_point(p)): await click(p, 1 if r.randf() < .85 else 2)
		elif k < .8:
			var q := p + Vector2(r.randf_range(-400, 400), r.randf_range(-300, 300))
			if not m.ui.on_page():
				var b := 2 if r.randf() < .4 else 1; mouse(p, true, b); for i in 5: slide(p.lerp(q, i / 5.0), p.lerp(q, (i + 1) / 5.0), b)
				mouse(q, false, b)
		elif k < .83: mouse(p, true, 4 if r.randf() < .5 else 5)
		elif k < .93: await key([KEY_ESCAPE, KEY_B, KEY_R, KEY_ENTER, KEY_ENTER, KEY_SPACE, KEY_1, KEY_3, KEY_H, KEY_K, KEY_HOME, KEY_P][r.randi() % 12])
		else: m.v.update(5); m.v.clock = r.randf(); m.v.played += r.randf() * (20 if r.randf() < .9 else 500)
		await wait(1); sound(); if m.v.merges > last_m: joins += m.v.merges - last_m
		last_m = m.v.merges; asked += int(not m.join.is_empty())
	print(n, " steps, ", m.v.b.size(), " buildings, ", m.v.road_count(), " roads, ", m.v.dug.size(), " canals, ", m.v.pop, " people, ", joins, " joined (asked ", asked, "), ", m.v.b.values().filter(func(o): return Defs.RECIPES.has(o.type)).size(), " transformed, rank ", m.v.rank, ", friends ", m.v.folk.values().map(func(q): return q.step), ", wonders ", Defs.WONDERS.keys().map(func(q): return m.v.the(q).get("lv", 0)), ", trips ", m.v.trips, ", ", m.v.deco.size(), " decorations, ", m.v.feasts, " festivals, dice ", m.v.games, " acorns ", m.v.acorns, ": ", "ALL GOOD" if bad == 0 else "WRONG"); quit()
