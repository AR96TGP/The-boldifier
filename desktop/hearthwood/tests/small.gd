extends "res://tests/play.gd"
# Small mistakes that were found by playing, so they never come back
func rich(v: Village) -> void: for k in v.res: v.res[k] = 90000.0
func grey(x: float, y: float) -> float: return m.view.paint.get_pixel(int(x * 6), int(y * 6)).r
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true
	# 1. nobody hears of a Dock before there are canals
	var n := Village.new(5); n.begin(); m._show(n); m.slot = 0; m.resume(); n.phase = 2; m.start_building(); m.ui.cat = "village"; m.ui.show_shelf(); await wait(1); ok(not m.ui.shown("dock"), "no Dock in a Hamlet"); n.phase = 7; ok(not m.ui.shown("dock"), "no Dock in a City"); n.phase = 8; ok(m.ui.shown("dock"), "a locked Dock in a kingdom"); m.stop_building()
	# 2. no garden in a canal, and one that is there already goes away
	var s: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://tests/city.json")); var v := Village.unpack(s); rich(v)
	var o := {}; var q := Vector2i.ZERO
	for y in range(94, 1, -1): for x in range(94, 1, -1): if o.is_empty(): var h := v.fresh("house", x, y); h.shape = "corner"; h.w = 2; h.d = 2; if v.fits(h) == "" and v.why_no_garden(h) == "": o = v.put(h); q = v.garden_tiles(o)[0]
	ok(not o.is_empty(), "a home with an empty corner"); if o.garden: v._leave(o); o.garden = false; v._stand(o)
	v.canal[q.y * Defs.MAP + q.x] = 1; v.dug.append(q.y * Defs.MAP + q.x); ok(v.why_no_garden(o).contains("water") and not v.plant_garden(o), "no garden in a canal")
	o.garden = true; v._stand(o); var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(not u.b[o.id].garden and u.can_clear(q.x, q.y, func(_x, _y): return ""), "an old garden in a canal is gone, and the canal can be cleared")
	# 3. and 4. the crowning: what you build in the middle of it turns to stone, and its cards come once and never get lost
	v = Village.unpack(s); v.phase = 7; v.rank = 3; v.the("hall").lv = 3; v.happy = 80; rich(v); v.seen.erase("crowned"); for k in v.safe: v.safe[k] = 99999.0
	m.ui.reveal.quick = false; m._show(v); m.resume(); await wait(2); m.grow_hall(); for i in 900: await wait(1); if m.view.royal and m.view.front > 4: break
	ok(m.view.royal and m.view.front < 60, "the stone is running: %s" % m.view.front); var far := {}; for y in range(94, 1, -1): for x in range(94, 1, -1): if far.is_empty() and v.spot("house", x, y) == "" and not m.view.stone(View.spot(x, y)): far = v.place("house", x, y)
	ok(not far.is_empty() and not m.view.nodes[far.id].get_meta("stone"), "a new house, still made of wood"); var half: Dictionary = JSON.parse_string(JSON.stringify(v.pack()))
	for i in 1500: await wait(1); if m.view.front > 500: break
	ok(m.view.nodes[far.id].get_meta("stone") and m.view.nodes.values().all(func(k): return k.get_meta("stone", true)), "and then of stone, like everything"); ok(v.seen.has("crowned"), "the cards have come")
	m.ui.reveal.clear(); u = Village.unpack(half); ok(not u.seen.has("crowned"), "whoever left in the middle has not seen them"); m._show(u); m.resume(); await wait(100); ok(u.seen.has("crowned") and words(m.ui.reveal).contains("Kingdom"), "they come after loading"); m.ui.reveal.clear()
	u = Village.unpack(JSON.parse_string(JSON.stringify(u.pack()))); m._show(u); m.resume(); await wait(100); ok(not words(m.ui.reveal).contains("Kingdom"), "but only once"); m.view.crowned.get_connections().size(); ok(m.view.crowned.get_connections().size() == 1, "and nobody else is listening")
	# 5. two by two tiles of road have no hole in the middle
	m.ui.reveal.quick = true; rich(u); var c := Vector2i.ZERO; for y in range(26, 68): for x in range(26, 68): if c == Vector2i.ZERO and range(16).all(func(i): return u.can_road(x + i % 4, y + i / 4) and not u.is_water(x + i % 4, y + i / 4)): c = Vector2i(x + 1, y + 1)
	ok(c != Vector2i.ZERO, "a free place"); u.build_roads([c, c + Vector2i(1, 0), c + Vector2i(0, 1), c + Vector2i(1, 1)]); await wait(1); ok(grey(c.x + 1, c.y + 1) < .45 and grey(c.x + .9, c.y + .9) < .45, "paved in the middle: %s" % grey(c.x + 1, c.y + 1)); ok(grey(c.x + .05, c.y - .5) > .5, "and grass beside it")
	u.goal = Defs.GOALS.find_custom(func(g): return g.id == "wonder"); m.ui.refresh(); ok(m.ui.goal.text.contains("Royal Palace"), "the plans lie in the palace: " + m.ui.goal.text)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
