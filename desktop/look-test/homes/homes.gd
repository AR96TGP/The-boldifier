extends SceneTree
var m: Node
func shot(k: String) -> void:
	for i in 3: await process_frame
	root.get_texture().get_image().save_png("%s/%s.png" % [OS.get_environment("SHOTS"), k])
func _initialize() -> void: go()
func go() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true; m.opt.perf = false
	var v := Village.new(1234); var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); v.rank = 0; v.goal = 99; v.pop = 120
	for k in v.res: v.res[k] = 9e4
	for y in [-6, 0, 6]: v.build_roads(range(-12, 13).map(func(i): return Vector2i(cx + i, cy + y)))
	for x in [-7, 0, 7]: v.build_roads(range(-8, 9).map(func(i): return Vector2i(cx + x, cy + i)))
	v.rank = 2; m._show(v); m.slot = 0; m.resume(); m.ui.hud.visible = false; var L: Array = JSON.parse_string(FileAccess.get_file_as_string("res://models/homes.json")); var lights := []
	for i in L.size():
		var top := 1e9; var best := Vector2i(-1, 0)
		for y in range(3, 45): for x in range(2, 44):
			var free := true; var road := false
			for c in L[i][0]:
				var q := Vector2i(x + int(c[0]), y - int(c[1])); free = free and Village.inside(q.x, q.y) and not v.is_water(q.x, q.y) and v.road[q.y * 48 + q.x] == 0 and v.bld[q.y * 48 + q.x] == 0
				if c[1] == 0 and v.is_road(q.x, q.y + 1): road = true
			if not free: continue
			var d: float = Vector2(x + 1 - cx, y - cy).length() + (0.0 if road else 30.0)
			if d < top: top = d; best = Vector2i(x, y)
		for c in L[i][0]: v.bld[(best.y - int(c[1])) * 48 + best.x + int(c[0])] = -5
		for c in L[i][0]: m.view._nature(best.x + int(c[0]), best.y - int(c[1]))
		var n := MeshInstance3D.new(); n.mesh = m.view.model("home_%d" % i); n.layers = 3; n.position = View.spot(best.x + .5, best.y + .5); m.view.stage.add_child(n); lights.append(n.position)
	for t in ["bench", "garden", "well", "garden", "bench"]:
		var top := 1e9; var best := Vector2i(-1, 0)
		for y in range(3, 45): for x in range(2, 44): if v.spot(t, x, y) == "": var d := Vector2(x - cx, y - cy).length(); if d < top: top = d; best = Vector2i(x, y)
		v.place(t, best.x, best.y)
	for i in 60:
		var r := range(-11, 12).map(func(k): return Vector2i(cx + k, cy + [-6, 0, 6][i % 3])); if i % 2: r.reverse()
		m.view.walkers.append({"path": r, "p": randf() * 20, "speed": .7, "dir": 0.0, "side": randf_range(-.2, .2), "kind": i % 8, "tall": 1.0})
	var c := View.spot(cx + .5, cy + .5); v.clock = .3; m.view.jump(c, 8.5); await shot("godot-day"); m.view.jump(c + Vector3(-3, 0, 2), 5); await shot("godot-near")
	for p in lights: var o := OmniLight3D.new(); o.light_color = Color(1, .72, .36); o.omni_range = 1.9; o.light_energy = .5; o.position = p + Vector3(0, .42, .62); m.view.stage.add_child(o)
	v.clock = .73; m.view.jump(c, 8.5); await shot("godot-evening"); v.clock = .82; await shot("godot-night"); quit()
