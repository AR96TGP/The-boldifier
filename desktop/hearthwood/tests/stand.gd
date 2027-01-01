extends SceneTree
# models in a row in the light of the game: SHOTS=folder K="a b c" SIZE=2.4 YAW=.6 TILT=.7 GAP=1.6 [OUT=name] [CLOCK=.3]
func e(k: String, d: String) -> String: return OS.get_environment(k) if OS.has_environment(k) else d
func _initialize() -> void: go()
func go() -> void:
	seed(4); var m: Node = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true
	var v := Village.new(42); v.clock = float(e("CLOCK", ".3")); m._show(v); m.slot = 0; m.resume(); await process_frame; m.set_process(false); m.ui.visible = false; root.msaa_3d = Viewport.MSAA_4X; if m.ui.get("reveal"): m.ui.reveal.visible = false
	for c in m.get_children(): if c is CanvasLayer: c.visible = false
	var w: View = m.view; var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); var c := View.spot(cx + .5, cy + .5); w.clay.set_shader_parameter("rich", float(e("RICH", "1")))
	for n in w.stage.get_children(): if n is MultiMeshInstance3D and n not in w.grass_nodes: n.visible = false
	var l := e("K", "home_one_1").split(" "); var gap := float(e("GAP", "1.6")); var yaw := float(e("YAW", ".6")); var x := -gap * (l.size() - 1) * .5
	for k in l:
		var o := MeshInstance3D.new(); o.mesh = w.model(k); o.layers = 3; w.stage.add_child(o); o.position = c + Vector3(cos(yaw), 0, -sin(yaw)) * x; o.rotation.y = float(e("TURN", "0")); x += gap
	w.jump(c, float(e("SIZE", "2.4"))); w.yaw = yaw; w.yaw_to = yaw; w.tilt = float(e("TILT", ".7")); w.tilt_to = w.tilt; w.size = float(e("SIZE", "2.4")); w.at = w.goto + Vector3(0, float(e("UP", ".5")), 0)
	for i in 20: w._sky(.3)
	w.frame(.001, 0); if OS.has_environment("LOD"): root.mesh_lod_threshold = float(OS.get_environment("LOD"))
	for i in 4: await process_frame
	root.get_texture().get_image().save_png("%s/%s.png" % [e("SHOTS", "/tmp/t/out"), e("OUT", "stand")]); print("ok"); quit()
