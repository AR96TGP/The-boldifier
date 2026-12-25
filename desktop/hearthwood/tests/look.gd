extends SceneTree
# Pictures of a finished village: SHOTS=folder PART=0..3
var m: Node
func shot(k: String) -> void:
	for i in 3: await process_frame
	root.get_texture().get_image().save_png("%s/%s.png" % [OS.get_environment("SHOTS"), k])
func _initialize() -> void: go()
func go() -> void:
	seed(4); var part := int(OS.get_environment("PART")); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true; m.view.v.clock = .3
	if part == 0: await shot("start"); m.ui.help(); await shot("help"); m.ui.settings(); await shot("settings"); quit(); return
	var v := Village.new(int(OS.get_environment("SEED")) if OS.has_environment("SEED") else 42); var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); v.rank = 2; v.goal = 13; v.res = {"gold": 9e4, "food": 640.0, "wood": 9e4, "stone": 9e4, "planks": 9e4, "bread": 320.0, "wheat": 210.0, "flour": 140.0}
	for y in [-7, 0, 5, 10]: v.build_roads(range(-11, 12).map(func(i): return Vector2i(cx + i, cy + y)))
	for x in [-11, -3, 5, 11]: v.build_roads(range(-7, 11).map(func(i): return Vector2i(cx + x, cy + i)))
	var plan := ["house", "house", "house", "market", "house", "house", "tavern", "house", "house", "house", "house", "well", "bakery", "house", "house", "garden", "house", "house", "house", "house", "windmill", "house", "house", "house", "veg", "house", "house", "bench", "house", "house", "farm", "house", "house", "house", "house", "sawmill", "house", "house", "garden", "house", "house", "house", "lumber", "house", "house", "bench", "house", "house", "house", "fishing", "house", "house", "quarry", "house", "house", "house", "house", "well", "house", "house"]
	var r := RandomNumberGenerator.new(); r.seed = 9; var many := 0
	for t in plan:
		var top := 1e9; var best := {}
		for y in range(maxi(1, cy - 12), mini(46, cy + 14)):
			for x in range(maxi(1, cx - 14), mini(46, cx + 14)):
				var q := Vector2(x + 1 - cx, y - cy - 1).length() + r.randf() * 2; if q > top: continue
				var o := v.fresh(t, x, y); if v.fits(o) != "": continue
				var on := v.on_road(o); var m := v.mates(o) if t == "house" else []
				if t == "house" and many % 4 != 0 and m.is_empty(): q += 50
				if not on and m.is_empty(): q += 1.5 if Defs.B[t].w == 1 and t != "house" else 99.0
				if q < top: top = q; best = o
		if best.is_empty(): continue
		var m2 := v.mates(best)
		if t == "house" and many % 4 != 0 and not m2.is_empty(): v.join(best, m2[0], r.randi() % 2)
		else:
			best.turn = v.facing(best) if best.w == best.d else 0; var o := v.put(best)
			if not o.is_empty() and t != "house": o.lv = mini(Defs.B[t].levels.size(), 1 + r.randi() % 3)
		if t == "house": many += 1
	for o in v.b.values():
		if o.type != "house": continue
		var n := Homes.squares(o.shape); o.lv = 1 + r.randi() % (4 if n > 1 else 3)
		if part == 2 and n < 4: o.lv = 1
		elif v.why_no_garden(o) == "" and not Homes.garden(o.shape, o.turn).is_empty() and r.randf() < .8: v.plant_garden(o)
	v.pop = 150; v.res.gold = 1280.0; v.res.wood = 460.0; v.res.stone = 388.0; v.res.planks = 215.0; v.happy = 84; v.tick(); v.clock = .3; m._show(v); m.slot = 0; m.resume()
	for i in 90: m.view._spawn()
	for w in m.view.walkers: w.p = r.randf() * (w.path.size() - 1.2)
	var c := View.spot(cx + .5, cy + 1.5); for i in 30: m.view._sky(.3)
	if part == 4: m.slot = 1; v.clock = .3; m.save(); m.set_opt("light", true); quit(); return
	if part == 1: m.view.jump(c, 9); await shot("village"); m.view.jump(c, 17); await shot("far"); m.view.jump(c + Vector3(-2, 0, 1), 5); await shot("near")
	if part == 2:
		v.clock = .73; m.view.jump(c, 9); await shot("evening"); v.clock = .82; m.view._lamp_wait = 0; await shot("night"); v.clock = .3; m.view.walkers = []; m.start_building(); m.ui.cat = "homes"; v.res.gold = 900.0; m.pick("house"); m.view._build = 1; var spot := {}
		for y in range(cy - 6, cy + 9): for x in range(cx - 8, cx + 9): var o := v.fresh("house", x, y); if v.fits(o) == "": for q in v.mates(o): var h := v.melted(o, q); if Homes.squares(h.shape) >= 3 and (spot.is_empty() or Homes.squares(h.shape) > 3): spot = o
		var to := func() -> Vector2: return m.view.cam.unproject_position(View.spot(spot.x + .5, spot.y + .5))
		var lone := {}; for y in range(cy + 2, cy + 9): for x in range(cx - 8, cx + 9): var o := v.fresh("house", x, y); if v.fits(o) == "" and v.on_road(o) and v.mates(o).is_empty(): lone = o
		m.view.jump(View.spot(lone.x, lone.y), 5.5); await process_frame; Input.warp_mouse(m.view.cam.unproject_position(View.spot(lone.x + .5, lone.y + .5))); m._aim(m.view.cam.unproject_position(View.spot(lone.x + .5, lone.y + .5))); await shot("carry")
		m.view.jump(View.spot(spot.x, spot.y), 5.5); await process_frame; Input.warp_mouse(to.call()); m._aim(to.call()); m._click(Vector2i(spot.x, spot.y)); m.view._focus = 1; m.ui.show_shelf(); await shot("joining")
	if part == 3:
		for b in v.b.values():
			if b.type == "bakery": b.lv = 2; m.ui.building(b); await shot("page-bakery"); break
		for b in v.b.values():
			if b.type == "house" and Homes.squares(b.shape) == 4 and b.lv == 2 and not Homes.garden(b.shape, b.turn).is_empty(): b.garden = false; m.ui.building(b); await shot("page-home"); break
		m.ui.settings(); await shot("settings")
		m.ui.village_page(); await shot("page-village"); m.ui.villages(); await shot("page-villages")
	quit()
