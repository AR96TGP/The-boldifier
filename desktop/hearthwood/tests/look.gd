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
	var plan := ["cottage", "cottage", "market", "tavern", "bakery", "cottage", "well", "veg", "windmill", "cottage", "farm", "garden", "sawmill", "cottage", "lumber", "cottage", "bench", "quarry", "cottage", "fishing", "cottage", "veg", "garden", "cottage", "farm", "bench", "cottage", "bakery", "cottage", "garden", "cottage", "market", "cottage", "bench", "cottage", "windmill", "cottage", "well", "cottage", "tavern", "garden", "cottage", "cottage", "bench", "cottage", "cottage"]
	var r := RandomNumberGenerator.new(); r.seed = 9
	for t in plan:
		var top := 1e9; var best := Vector2i(-1, 0); var f: Dictionary = Defs.B[t]
		for y in range(1, 46): for x in range(1, 46): if v.spot(t, x, y) == "": var on := v.on_road({"x": x, "y": y, "w": f.w, "d": f.d}); var q := Vector2(x + 1 - cx, y - cy - 1).length() + (0.0 if on else (1.5 if f.w == 1 else 99.0)) + r.randf() * 2; if q < top: top = q; best = Vector2i(x, y)
		if best.x > 0: var o := v.place(t, best.x, best.y); if not o.is_empty(): o.lv = mini(Defs.B[t].levels.size(), 1 + r.randi() % 3)
	v.pop = 150; v.res.gold = 1280.0; v.res.wood = 460.0; v.res.stone = 388.0; v.res.planks = 215.0; v.happy = 84; v.tick(); v.clock = .3; m._show(v); m.slot = 0; m.resume()
	for i in 90: m.view._spawn()
	for w in m.view.walkers: w.p = r.randf() * (w.path.size() - 1.2)
	var c := View.spot(cx + .5, cy + 1.5); for i in 30: m.view._sky(.3)
	if part == 4: m.slot = 1; v.clock = .3; m.save(); m.set_opt("light", true); quit(); return
	if part == 1: m.view.jump(c, 9); await shot("village"); m.view.jump(c, 17); await shot("far"); m.view.jump(c + Vector3(-2, 0, 1), 5); await shot("near")
	if part == 2:
		v.clock = .73; m.view.jump(c, 9); await shot("evening"); v.clock = .82; m.view._lamp_wait = 0; await shot("night"); v.clock = .3; m.start_building(); m.ui.cat = "village"; m.pick("tavern"); m.view._build = 1; m.view.jump(c + Vector3(4, 0, 2), 9); await process_frame; var best := Vector2i(cx + 6, cy + 1)
		for y in range(cy - 4, cy + 9): for x in range(cx, cx + 9): if v.spot("tavern", x, y) == "" and v.on_road({"x": x, "y": y, "w": 2, "d": 2}): best = Vector2i(x, y)
		m.view.jump(View.spot(best.x, best.y + 1), 9); await process_frame; var p: Vector2 = m.view.cam.unproject_position(View.spot(best.x + 1, best.y + 1)); Input.warp_mouse(p); var e := InputEventMouseMotion.new(); e.position = p; e.global_position = p; root.push_input(e, true); m._aim(p); await shot("building")
	if part == 3:
		for b in v.b.values():
			if b.type == "bakery": b.lv = 2; m.ui.building(b); await shot("page-bakery"); break
		for b in v.b.values():
			if b.type == "cottage" and b.lv == 1: m.ui.building(b); await shot("page-home"); break
		m.ui.village_page(); await shot("page-village"); m.ui.villages(); await shot("page-villages")
	quit()
