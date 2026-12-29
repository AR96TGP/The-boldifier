extends "res://tests/steps.gd"
# The land under the clouds with a real mouse: the scout, all twelve wishes, the song of the stones, and moving in
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; seed(7); m.new_village(); var v: Village = m.v; m.ui.reveal.clear(); m.ui.set_process(true); var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID)
	# the first minute: every cloud already has a rumour, and says what it takes
	var e0: Array = m.view.edge_of(7); m.view.jump(Vector3(e0[1].x - 3, 0, e0[1].y), 12); await wait(4); var said := {}
	for z in [Vector3(e0[1].x + 1, 0, e0[1].y + 2), Vector3(36, 0, 36)]:
		m.view.jump(z - Vector3(3, 0, 0), 12); await wait(4); await click(m.view.cam.unproject_position(z)); ok(m.ui.talk.visible and not words(m.ui.talk).contains("Go and look"), "a rumour in the first minute: " + words(m.ui.talk)); said[words(m.ui.talk)] = true; if said.size() == 1: await shot("l-first")
		await press("All right")
	ok(said.size() == 2 and said.keys()[0].contains("once you are a Market Village") and said.keys()[1].contains("Too far away"), "every cloud has its own: %s" % [said.keys()]); m.ui.talk_scout(-1); await wait(2); await shot("l-outer"); await press("How strange!"); ok(m.view.cloudy(Vector2i(120, 40)) and m.view.cloudy(Vector2i(80, 40)) and not m.view.cloudy(Vector2i(48, 48)), "clouds are where you see them")
	v.build_roads(range(-6, 7).map(func(i): return Vector2i(cx + i, cy))); v.place("house", cx - 2, cy - 1); v.rank = 1; for t in Defs.OPENS: v.open[t] = true
	v.phase = 4; v.pop = 60; v.res.food = 900.0; v.done = Defs.GOALS.map(func(g): return g.id).filter(func(k): return not k in ["look", "land", "lands"]); v._next_goal(); m.ui.refresh(); m.ui.reveal.clear(); ok(m.view.clouds.count > 500 and m.view.clouds.count < 6000, "there are clouds: %d" % m.view.clouds.count)
	# you can't leave your land, nor build under the clouds
	m.view.goto = Vector3(400, 0, 400); await wait(3); ok(m.view.goto.x <= 24 and m.view.goto.z <= 24, "the view stays where there is something to see"); m.start_building(); m.pick("house"); m.held.x = 80; m.held.y = 60; await click(Vector2(5, 5)) if false else null; ok(v.fits(m.held).contains("clouds"), "not under the clouds: " + v.fits(m.held)); m.stop_building()
	# the scout: a spyglass over the clouds, a rumour, and off you go
	var i := 6 + 1; var e: Array = m.view.edge_of(i); m.view.jump(Vector3(e[1].x - 3, 0, e[1].y), 12); await wait(4); await press("What lies under these clouds?"); ok(m.ui.talk.visible and words(m.ui.talk).contains("The scout"), "the scout talks: " + words(m.ui.talk)); await shot("l-scout"); await press("Later")
	await click(m.view.cam.unproject_position(Vector3(e[1].x + 1, 0, e[1].y + 2))); ok(m.ui.talk.visible, "a click on the clouds works, too"); await press("Go and look"); ok(not v.scout.is_empty() and v.res.food == 860 and m.sound.log.has("whistle"), "the scout sets off"); await wait(3); ok(m.view.scout_fig != null and words(m.ui).contains("back in 1:"), "you see the scout and the time"); await shot("l-away")
	v.played = v.scout.back + 1; v.tick(); for q in 200: if v.mine[i] == 0: await wait(1)
	var k := v.kind_of(i); var t := "find_" + k; ok(v.mine[i] == 1 and m.view.clouds.moving < 1 and m.sound.log.has("clouds"), "the clouds roll away"); await _ready_to_go(); ok(m.view.clouds.moving >= 1 and m.ui.reveal.shown[-1] == Defs.B[t].name, "and there is %s" % [m.ui.reveal.shown]); await shot("l-behind"); await _on(); ok(m.view.border != null, "a golden line")
	# more people, more courage
	v._dared = v.reach(); v.pop = 150; v._dare(); for q in 1500: if not m.ui.news.text.contains("another cloud"): await wait(1)
	ok(m.ui.news.text.contains("another cloud"), "the scout speaks up: " + m.ui.news.text)
	# every wish, one after the other
	v.phase = 7; m.ui.reveal.quick = true; for q in 16: if v.mine[q] == 0: v.uncover(q)
	await wait(5); ok(range(16).all(func(q): return v.mine[q] > 0), "all clouds are gone from the middle"); var n := 0
	for kind in v.land.finds:
		var f: String = "find_" + kind; var ef: Dictionary = Efforts.ALL[f]; var q: Dictionary = v.tasks[f]; var o := v.the(f); m.view.jump(View.middle(o), 13); await wait(4); await press("%s needs your help" % ef.who); ok(m.ui.talk.visible, kind + ": somebody asks"); await shot("l-ask-" + kind); for g in ["food", "stone", "planks"]: v.res[g] = 900.0
		var n0: Node3D = m.view.nodes[o.id]; var before: Mesh = n0.get_child(0).mesh; ok(m.view.places.who[kind].visible and m.view.places.who[kind].position.distance_to(View.middle(o)) < 1.7, kind + ": whoever asks stands there")
		match ef.kind:
			"spots":
				await press("Show me where"); if ef.get("night", false): v.clock = .3; await wait(3); ok(not m.ui.badges.has("work_%s_0" % f) or not m.ui.badges["work_%s_0" % f].visible, "nothing glows by day"); v.clock = .82
				for j in q.spots.size():
					for h in ef.hits:
						m.view.jump(View.spot(q.spots[j][0], q.spots[j][1]), 8); await wait(2)
						if kind == "giant" and h == 0: await press(ef.short)
						else: m.ui.work(f, j)
				v.clock = .3
			"give": await press("Here you are")
			"seek":
				await press("Take the " + {"wind": "pinwheel", "bloom": "hive"}[ef.field]); ok(m.mode == "seek", "something in your hand")
				for j in ef.n: var h := Efforts.hint(v, f, o.x, o.y); m.view.jump(View.spot(h.x, h.y), 9); await wait(2); await click(at(h.x, h.y)); if j == 0: await shot("l-seek-" + kind)
			"evening": await press("All right"); v.clock = .67; for j in 40: v.mood = 80.0; v.tick(); v.clock += .008
			"song":
				await press("Listen"); ok(m.mode == "song" and m.hearing, "the stones sing"); await _song(); var first: Array = m.song.duplicate(); await shot("l-song"); await _sing((m.song[0] + 1) % 7); for j in 200: if not m.hearing or m.sung: await wait(1)
				ok(m.song == first and q.n == 0, "a wrong stone only sings it again")
				for r in 3:
					await _song(); ok(m.song.size() == 3 + r, "song %d has %d notes" % [r + 1, m.song.size()]); for w in m.song.duplicate(): await _sing(w)
					for j in 90: if q.n == r: await wait(1)
				ok(q.n == 3 and m.mode == "look", "three songs: %d %s" % [q.n, m.mode])
		v.tick(); await wait(3); ok(v.mine[Land.piece(o.x, o.y)] == 2, "%s: you have helped" % kind); ok((n0.get_child(0).mesh != before) == (kind in Village.CHANGES), kind + " looks different at once"); if m.mode != "look": m.stop_building()
		for j in 260: if not m.ui.talk.visible: await wait(1)
		ok(m.ui.talk.visible and words(m.ui.talk).contains("Do you want to live here?"), kind + ": do you want to live here? %s %s %s %s" % [m.ui.talk.visible, words(m.ui.talk).left(120), m.mode, m.ui.reveal.busy()]); if n == 0: await shot("l-movein")
		v.res.merge({"gold": 90000.0, "wood": 900.0, "stone": 900.0}, true); m.ui.close_talk(); m.ui.talk_land(Land.piece(o.x, o.y)); await wait(2); await press("Move in"); n += 1; ok(v.pieces() == n, "%s is yours, piece %d" % [kind, n]); await wait(4); m.ui.show_side(o); ok(m.ui.side.visible and not words(m.ui.side).contains("Move |") and not words(m.ui.side).contains("Demolish"), kind + " stays where it is"); if n < 4: await shot("l-side-" + kind)
		m.ui.close_side()
	ok("lands" in v.done and m.view.border == null and m.view.most > 25, "all twelve are yours")
	# and now you build there
	v.res.merge({"gold": 900.0, "wood": 900.0, "stone": 900.0}, true); var spot := {}; for y in range(74, 92): for x in range(74, 92): if spot.is_empty() and v.fits(v.fresh("house", x, y)) == "" and v.can_road(x, y + 1) and v.fits(v.fresh("house", x, y + 1)) == "": spot = v.fresh("house", x, y)
	m.view.jump(View.middle(spot), 9); await wait(2); m.start_building(); m.pick("house"); await wait(2); await click(at(spot.x + .5, spot.y + .5)); ok(v.bld[spot.y * Defs.MAP + spot.x] > 0, "a house on the new land: " + m.ui.news.text); m.stop_building(); ok(v.build_roads([Vector2i(spot.x, spot.y + 1)]) == 1, "and a road")
	m.save(); var again := Village.unpack(m.peek(m.slot)); ok(JSON.stringify(again.pack()) == JSON.stringify(v.pack()), "all of it is saved"); m._load(m.slot); await wait(3); ok(m.v.pieces() == 12 and m.view.nodes.size() == m.v.b.size(), "and opens again"); print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func _song() -> void: for j in 400: if m.hearing: await wait(1)
func _sing(i: int) -> void: var b: Control = m.ui.badges["song_%d" % i]; ok(b.visible, "stone %d can be touched" % i); await click(b.get_global_rect().get_center()); await wait(3)
