extends SceneTree
func _initialize() -> void: go()
func shot(k: String) -> void:
	RenderingServer.render_loop_enabled = true
	for i in 3: await process_frame
	root.get_texture().get_image().save_png("%s/%s.png" % [OS.get_environment("SHOTS"), k]); RenderingServer.render_loop_enabled = false
func go() -> void:
	seed(4); var m = load("res://main.tscn").instantiate(); root.add_child(m); RenderingServer.render_loop_enabled = false; await process_frame; m.opt.chosen = true; m.opt.light = OS.has_environment("LIGHT"); var w := Village.new(7); w.rank = 3; w.acorns = 23; w.clock = float(OS.get_environment("CLOCK")) if OS.has_environment("CLOCK") else .74; m._show(w); m.slot = 0; m.resume()
	m.tavern = Tavern.new(m); m.ui.hud.visible = false; m.add_child(m.tavern); root.disable_3d = true; var t: Tavern = m.tavern; for i in 8: await process_frame
	var bare := OS.has_environment("BARE")
	if OS.has_environment("FOV"): t._cam.fov = float(OS.get_environment("FOV")); t._cam.attributes = null
	if OS.has_environment("LOOK"): var l := Array(OS.get_environment("LOOK").split(",")).map(func(q): return float(q)); t._cam.look_at(Vector3(l[0], l[1], l[2]))
	for k in OS.get_environment("WHO").split(","):
		var q := k.split(":"); t.seat(q[0]); if q.size() > 1: t.mood(q[1])
		if bare: t._top.visible = false; t._low.visible = false
		t._shade.visible = false; await shot(k.replace(":", "-"))
	quit()
