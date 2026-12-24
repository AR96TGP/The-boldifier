extends Node3D
func _ready() -> void:
	var layout: Array = JSON.parse_string(FileAccess.get_file_as_string("res://layout.json"))
	var kinds := {}
	for l in layout + [["road", 0, 0, 0, 1]]:
		if not kinds.has(l[0]): kinds[l[0]] = load("res://%s.glb" % l[0])
		var n: Node3D = kinds[l[0]].instantiate()
		n.position = Vector3(l[1], 0, -l[2]); n.rotation.y = l[3]; n.scale = Vector3.ONE * float(l[4]); add_child(n)
	var g := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(40, 40); g.mesh = pm
	var gm := StandardMaterial3D.new(); gm.albedo_color = Color("#A2BF70"); gm.roughness = .8; g.material_override = gm; add_child(g)
	var c := Camera3D.new(); c.projection = Camera3D.PROJECTION_ORTHOGONAL; c.size = 7.0 * 9 / 16; c.far = 80; add_child(c)
	var t := Vector3(.35, .35, 0); c.position = t + Vector3(1, .98, 1).normalized() * 30; c.look_at(t); c.current = true
	var s := DirectionalLight3D.new(); s.light_color = Color(1, .9, .76); s.light_energy = 1.28; s.shadow_enabled = true; s.light_angular_distance = 4; s.shadow_blur = 1.0; s.shadow_bias = .03; s.shadow_normal_bias = 1.2; s.directional_shadow_max_distance = 45; s.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; add_child(s)
	s.look_at_from_position(Vector3(-.55, .95, .75) * 10, Vector3.ZERO)
	var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color("#A2BF70"); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.86, .86, .95); e.ambient_light_energy = .56
	e.ssao_enabled = true; e.ssao_radius = .35; e.ssao_intensity = 2.6; e.ssao_light_affect = .15; e.tonemap_mode = Environment.TONE_MAPPER_LINEAR; e.sdfgi_enabled = false
	if OS.has_environment('EVE'):
		s.light_color = Color(1, .62, .42); s.light_energy = .5; s.look_at_from_position(Vector3(-.9, .55, .5) * 10, Vector3.ZERO); e.ambient_light_color = Color(.46, .5, .86); e.ambient_light_energy = .42; e.glow_enabled = true; e.glow_intensity = .9; e.glow_hdr_threshold = .95
		for l in layout:
			if l[0] in ['well', 'oak', 'pine', 'farm', 'windmill']: continue
			var o := OmniLight3D.new(); o.light_color = Color(1, .72, .36); o.light_energy = 1.1; o.omni_range = 1.25; o.position = Vector3(l[1], .32, -l[2]) + (Vector3(.1, .02, 0) if l[0] == 'lantern' else Vector3(.1, 0, .62)); add_child(o)
	var w := WorldEnvironment.new(); w.environment = e; add_child(w)
	for i in 12: await get_tree().process_frame
	var t0 := Time.get_ticks_usec()
	for i in 10: await get_tree().process_frame
	print("driver ", RenderingServer.get_video_adapter_name(), " ms/frame ", (Time.get_ticks_usec() - t0) / 10000.0, " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	get_viewport().get_texture().get_image().save_png('res://eve.png' if OS.has_environment('EVE') else 'res://day.png'); get_tree().quit()
