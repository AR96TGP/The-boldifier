extends "res://tests/land.gd"
# The wishes behind the clouds the way a person plays them: one cloud after the other, and only what you can see and click. OLD=1: a village from before 0.7.3 (it knows everything already), KING=1: a kingdom, SAVE=file: any saved village
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true
	var f := OS.get_environment("SAVE"); var s: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(f if f != "" else "res://tests/city.json")); var v := Village.unpack(s)
	if f == "": # nothing behind the clouds is known yet
		if OS.get_environment("KING") != "": v.phase = 8; v.rank = 4; v.the("hall").lv = 4
		for o in v.b.values(): if Defs.B[o.type].cat == "land": v.b.erase(o.id); v.tasks.erase(o.type); v.open.erase(o.type)
		for i in 16: v.mine[i] = 3 if Land.is_core(i) else 0
		v.scout = {}; v.step = OS.get_environment("OLD") == ""; s = JSON.parse_string(JSON.stringify(v.pack())); v = Village.unpack(s)
	m._show(v); m.slot = 0; m.resume(); await wait(4); var won := 0
	for turn in 12:
		for g in Defs.RES: v.res[g] = 90000.0 if g == "gold" else 900.0
		var open_: Array = range(16).filter(func(i): return v.mine[i] in [1, 2]); if open_.is_empty(): open_ = range(16).filter(func(i): return v.can_see(i))
		if open_.is_empty(): break
		var i: int = open_[turn % open_.size()]; if v.mine[i] == 0: v.uncover(i)
		await wait(20); var k := v.kind_of(i); var t := "find_" + k; var e: Dictionary = Efforts.ALL[t]; var o := v.the(t)
		if v.mine[i] == 1: await _wish(v, t, e, o)
		v.tick(); await wait(3); ok(v.mine[i] == 2, "%s: you have helped (%s, %d of %d)" % [k, e.kind, v.tasks[t].n, Efforts.need(v, t)])
		if v.mine[i] != 2: v._land_done(i, k, true)
		else:
			for j in 300: if not m.ui.talk.visible: await wait(1)
			await press("Move in"); ok(v.mine[i] == 3, k + " is yours")
		v.mine[i] = 3; won += 1; m.view._pieces(); m.stop_building(); m.ui.close_talk(); m.ui.close_side(); await wait(3)
	if OS.get_environment("OLD") != "" and f == "": # a village that got stuck before 0.9.3: every wish done, and nobody noticed
		for k in v.land.finds: v.mine[v.land.finds[k][0]] = 1; v.open.erase("find_" + k); v.the("find_" + k).lv = 1
		var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(range(16).all(func(i): return u.mine[i] >= 2), "a stuck village is free again: %s" % [Array(u.mine)])
		m._show(u); m.resume(); await wait(4); var o: Dictionary = u.the("find_ponies"); m.view.jump(View.middle(o), 9); await wait(4); u.res.merge({"gold": 90000.0, "wood": 900.0, "stone": 900.0}, true); await press("Move in here"); await press("Move in"); ok(u.has_find("ponies"), "and you can move in")
	print("%d places" % won); print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func _ask(e: Dictionary, o: Dictionary) -> void: # a click on the place itself
	m.stop_building(); m.ui.close_talk(); m.ui.close_side(); m.view.jump(View.middle(o), 13); await wait(4); m.ui.talk_find(o); await wait(2); ok(m.ui.talk.visible, "%s talks" % e.who)
func _wish(v: Village, t: String, e: Dictionary, o: Dictionary) -> void:
	await _ask(e, o); var q: Dictionary = v.tasks[t]
	match e.kind:
		"spots":
			v.clock = .8 if e.get("night", false) else .3
			for tries in 40:
				if q.n >= Efforts.need(v, t) or not Efforts.open(v, t): break
				await _ask(e, o); await press("Show me where"); await wait(60); var hits := 0
				for h in e.hits:
					var l: Array = m.ui.badges.keys().filter(func(k): return k.begins_with("work_" + t) and m.ui.badges[k].visible); if l.is_empty(): break
					var c := root.get_visible_rect().size / 2; l.sort_custom(func(a, b): return m.ui.badges[a].get_global_rect().get_center().distance_to(c) < m.ui.badges[b].get_global_rect().get_center().distance_to(c))
					var was: int = q.spots.reduce(func(a, x): return a + x[2], 0); await click(m.ui.badges[l[0]].get_global_rect().get_center()); await wait(2); hits += int(q.spots.reduce(func(a, x): return a + x[2], 0) > was)
				if hits == 0: ok(false, "%s: nothing to click, or a click does nothing: %s" % [t, m.ui.news.text]); await _shot("f-" + t); break
		"give": await press("Here you are")
		"seek":
			await press("Take the " + {"wind": "pinwheel", "bloom": "hive"}[e.field]); await wait(30)
			for j in e.n:
				var h := Efforts.hint(v, t, o.x, o.y); if not h.is_finite(): ok(false, "%s: no place left that would count" % t); break
				m.view.goto = View.spot(h.x, h.y); await wait(60); await click(at(h.x, h.y)); ok(q.n == j + 1, "%s: place %d counts: %s" % [t, j + 1, words(m.ui.shelf)])
		"evening": await press("All right"); v.clock = .67; for j in 40: v.mood = 80.0; v.tick(); v.clock += .008
		"song":
			await press("Listen")
			for r in 3:
				await _song(); for w in m.song.duplicate(): await _sing(w)
				for j in 90: if q.n == r: await wait(1)
