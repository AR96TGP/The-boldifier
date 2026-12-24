extends Node3D
func _ready() -> void:
	var night := OS.has_environment("NIGHT"); var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://layout.json")); var by := {}
	for t in d.things:
		if not by.has(t[0]): by[t[0]] = []
		by[t[0]].append(t)
	add_child(load("res://land.glb").instantiate())
	# every kind of plant is drawn in one go, however many there are
	for k in by:
		var src: Node = load("res://%s.glb" % k).instantiate(); var mi: MeshInstance3D = src.find_children("*", "MeshInstance3D", true, false)[0]
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mi.mesh; mm.instance_count = by[k].size()
		for i in by[k].size(): var t = by[k][i]; mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, t[4]).scaled(Vector3.ONE * float(t[5])), Vector3(t[1], t[3], -t[2])))
		var m := MultiMeshInstance3D.new(); m.multimesh = mm; add_child(m)
	var c := Camera3D.new(); c.projection = Camera3D.PROJECTION_ORTHOGONAL; c.size = 9.4 * 9 / 16; c.far = 80; add_child(c)
	var at := Vector3(.1, .1, -.55); c.position = at + Vector3(1, .98, 1).normalized() * 30; c.look_at(at); c.current = true
	var s := DirectionalLight3D.new(); s.shadow_enabled = true; s.light_angular_distance = 4; s.shadow_blur = 1.0; s.shadow_bias = .03; s.shadow_normal_bias = 1.2; s.directional_shadow_max_distance = 48; s.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; add_child(s)
	s.light_color = Color(1, .9, .76); s.light_energy = 1.28; s.look_at_from_position(Vector3(-.55, .95, .75) * 10, Vector3.ZERO)
	var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color("#A6C374"); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.86, .86, .95); e.ambient_light_energy = .56; e.ssao_enabled = true; e.ssao_radius = .35; e.ssao_intensity = 2.6; e.ssao_light_affect = .15
	if night:
		s.light_color = Color(.56, .68, 1); s.light_energy = .62; s.look_at_from_position(Vector3(-.8, .9, -.2) * 10, Vector3.ZERO); e.ambient_light_color = Color(.36, .44, .86); e.ambient_light_energy = .5; e.glow_enabled = true; e.glow_intensity = .8; e.glow_hdr_threshold = .9
		var bm := StandardMaterial3D.new(); bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; bm.albedo_color = Color(2.4, 2.0, .9); var sp := SphereMesh.new(); sp.radius = .02; sp.height = .04; sp.radial_segments = 8; sp.rings = 4; sp.material = bm
		for i in d.flies.size():
			var f = d.flies[i]; var p := Vector3(f[0], f[2], -f[1]); var b := MeshInstance3D.new(); b.mesh = sp; b.position = p; b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(b)
			if i % 3 == 0: var o := OmniLight3D.new(); o.light_color = Color(1, .86, .4); o.light_energy = .2; o.omni_range = .75; o.position = p; add_child(o)
	var w := WorldEnvironment.new(); w.environment = e; add_child(w)
	for i in 6: await get_tree().process_frame
	print("draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	get_viewport().get_texture().get_image().save_png("res://night.png" if night else "res://day.png"); get_tree().quit()
