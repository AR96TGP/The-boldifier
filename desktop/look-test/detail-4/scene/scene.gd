extends SceneTree
# the same village as tests/look.gd (PART=1), without the interface
var m: Node; var v: Village; var c: Vector3
func _initialize() -> void: go()
func shot(k: String) -> void:
	for i in 4: await process_frame
	if OS.has_environment("TIME"):
		var t0 := Time.get_ticks_usec(); for i in 6: await process_frame
		print("TIME ", k, " ", (Time.get_ticks_usec() - t0) / 6000)
	root.get_texture().get_image().save_png("%s/%s.png" % [OS.get_environment("SHOTS"), k]); print(k, " ", Time.get_ticks_msec())
func village() -> void:
	seed(4); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true
	v = Village.new(int(OS.get_environment("SEED")) if OS.has_environment("SEED") else 42); var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); v.rank = 2; v.goal = 13; v.res = {"gold": 9e4, "food": 640.0, "wood": 9e4, "stone": 9e4, "planks": 9e4, "bread": 320.0, "wheat": 210.0, "flour": 140.0}
	for y in [-7, 0, 5, 10]: v.build_roads(range(-11, 12).map(func(i): return Vector2i(cx + i, cy + y)))
	for x in [-11, -3, 5, 11]: v.build_roads(range(-7, 11).map(func(i): return Vector2i(cx + x, cy + i)))
	var plan := ["house", "house", "house", "market", "house", "house", "tavern", "house", "house", "house", "house", "well", "bakery", "house", "house", "garden", "house", "house", "house", "house", "windmill", "house", "house", "house", "veg", "house", "house", "bench", "house", "house", "farm", "house", "house", "house", "house", "sawmill", "house", "house", "garden", "house", "house", "house", "lumber", "house", "house", "bench", "house", "house", "house", "fishing", "house", "house", "quarry", "house", "house", "house", "house", "well", "house", "house"]
	var r := RandomNumberGenerator.new(); r.seed = 9; var many := 0
	for t in plan:
		var top := 1e9; var best := {}
		for y in range(maxi(1, cy - 12), cy + 14):
			for x in range(maxi(1, cx - 14), cx + 14):
				var q := Vector2(x + 1 - cx, y - cy - 1).length() + r.randf() * 2; if q > top: continue
				var o := v.fresh(t, x, y); if v.fits(o) != "": continue
				var on := v.on_road(o); var ma := v.mates(o) if t == "house" else []
				if t == "house" and many % 4 != 0 and ma.is_empty(): q += 50
				if not on and ma.is_empty(): q += 1.5 if Defs.B[t].w == 1 and t != "house" else 99.0
				if q < top: top = q; best = o
		if best.is_empty(): continue
		var m2 := v.mates(best)
		if t == "house" and many % 4 != 0 and not m2.is_empty(): v.join(best, m2[0], r.randi() % 2)
		else:
			best.turn = v.facing(best) if best.w == best.d else 0; v.put(best)
		if t == "house": many += 1
	for o in v.b.values():
		if o.type != "house": continue
		var n := Homes.squares(o.shape); o.lv = 1 + r.randi() % (4 if n > 1 else 3)
		if v.why_no_garden(o) == "" and not Homes.garden(o.shape, o.turn).is_empty() and r.randf() < .8: v.plant_garden(o)
	v.pop = 150; v.happy = 84; v.tick(); v.clock = .3; m._show(v); m.slot = 0; m.resume()
	for i in 90: m.view._spawn()
	for w in m.view.walkers: w.p = r.randf() * (w.path.size() - 1.2)
	c = View.spot(cx + .5, cy + 1.5); m.ui.hud.visible = false; m.ui.visible = false
	if m.ui.get("reveal"): m.ui.reveal.visible = false
var view_at := [-2.0, 2.2, 7.0, .6, .62]; var kit: Node
func go() -> void:
	await village(); var w: View = m.view; m.set_process(false); root.msaa_3d = Viewport.MSAA_4X
	if OS.has_environment("AT"): view_at = Array(OS.get_environment("AT").split_floats(","))
	w.jump(c + Vector3(view_at[0], 0, view_at[1]), view_at[2]); w.yaw = view_at[3]; w.yaw_to = w.yaw; w.tilt = view_at[4]; w.tilt_to = w.tilt; w.size = view_at[2]; w.at = w.goto
	kit = load("res://atmo/atmo.gd").new(); kit.w = w; root.add_child(kit)
	for q in OS.get_environment("LOOKS").split(" "):
		v.clock = .72; w._lamp_wait = 0; w.frame(.001, 0); kit.look(int(q)); await shot("p" + q)
	quit()
