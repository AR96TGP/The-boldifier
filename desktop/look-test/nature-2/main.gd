extends Node3D
# Everything that moves depends only on `t`, so the same moment always gives the same picture.
var mats: Array[ShaderMaterial] = []; var sun: DirectionalLight3D; var env: Environment; var menv: Environment; var cam: Camera3D; var cam2: Camera3D; var water: ShaderMaterial; var flies: MultiMeshInstance3D; var fly_at: Array; var lamps: Array[OmniLight3D] = []; var glow_mat: StandardMaterial3D
const LEVEL := -.09
func ev(k: String, d: String) -> String: return OS.get_environment(k) if OS.has_environment(k) else d
func shader(path: String) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = load(path); mats.append(m); return m
func _ready() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://layout.json")); var n: int = d.n; var half: float = d.half
	var raw := FileAccess.get_file_as_bytes("res://field.bin"); var img := Image.create_from_data(n, n, false, Image.FORMAT_RGBAF, raw); img.flip_y(); var field := ImageTexture.create_from_image(img)
	# the ground: a net that is fine near the water and carries smooth normals
	var step := 2; var c := (n - 1) / step + 1; var vs := PackedVector3Array(); var ns := PackedVector3Array(); var ix := PackedInt32Array(); var cell := 2.0 * half / n
	for j in c: for i in c: var x: int = mini(i * step, n - 1); var y: int = mini(j * step, n - 1); var hh := img.get_pixel(x, y).a; vs.append(Vector3((x + .5) * cell - half, hh, (y + .5) * cell - half)); ns.append(Vector3(img.get_pixel(maxi(x - 1, 0), y).a - img.get_pixel(mini(x + 1, n - 1), y).a, 2.0 * cell, img.get_pixel(x, maxi(y - 1, 0)).a - img.get_pixel(x, mini(y + 1, n - 1)).a).normalized())
	for j in c - 1: for i in c - 1: var a := j * c + i; ix.append_array([a, a + 1, a + c, a + 1, a + c + 1, a + c])
	var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = vs; arr[Mesh.ARRAY_NORMAL] = ns; arr[Mesh.ARRAY_INDEX] = ix; var gm := ArrayMesh.new(); gm.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	var g := MeshInstance3D.new(); g.mesh = gm; g.material_override = shader("res://ground.gdshader"); add_child(g)
	water = shader("res://water.gdshader"); water.render_priority = -1; var wp := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(2 * half, 2 * half); wp.mesh = pm; wp.position.y = LEVEL; wp.material_override = water; wp.layers = 4; wp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(wp)
	var by := {}
	for q in d.things: by.get_or_add(q[0], []).append(q)
	by["grass"] = []
	for q in d.grass: by["grass"].append(["grass", q[0], q[1], q[2], q[3], q[4], 0.0])
	for k in by: plant(k, by[k])
	fly_at = d.flies; glow_mat = StandardMaterial3D.new(); glow_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; var sp := SphereMesh.new(); sp.radius = .016; sp.height = .032; sp.radial_segments = 8; sp.rings = 4; sp.material = glow_mat; var fm := MultiMesh.new(); fm.transform_format = MultiMesh.TRANSFORM_3D; fm.mesh = sp; fm.instance_count = fly_at.size(); flies = MultiMeshInstance3D.new(); flies.multimesh = fm;
	for i in 24: var o := OmniLight3D.new(); o.light_color = Color(1, .82, .38); o.omni_range = .9; add_child(o); lamps.append(o)
	flies.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(flies)
	sun = DirectionalLight3D.new(); sun.shadow_enabled = true; sun.light_angular_distance = 3; sun.shadow_blur = 1.0; sun.shadow_bias = .03; sun.shadow_normal_bias = 1.2; sun.directional_shadow_max_distance = 48; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; add_child(sun)
	env = Environment.new(); env.background_mode = Environment.BG_COLOR; env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ssao_enabled = true; env.ssao_radius = .25; env.ssao_intensity = 2.4; env.ssao_light_affect = .12; env.glow_enabled = true; env.glow_hdr_threshold = 1.0
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	cam = Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.size = float(ev("SIZE", "5.29")); cam.far = 80; add_child(cam); var at := Vector3(float(ev("CX", ".1")), LEVEL, float(ev("CZ", "-.3"))); cam.position = at + Vector3(1, .98, 1).normalized() * 30; cam.look_at(at); cam.current = true
	# a second eye below the water sees only plants and trees: that picture is the reflection
	var sv := SubViewport.new(); sv.size = get_viewport().get_visible_rect().size * .6; sv.transparent_bg = true; sv.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(sv); cam2 = Camera3D.new(); cam2.projection = Camera3D.PROJECTION_ORTHOGONAL; cam2.size = cam.size; cam2.far = 80; cam2.cull_mask = 2; menv = Environment.new(); menv.background_mode = Environment.BG_CLEAR_COLOR; menv.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; cam2.environment = menv; sv.add_child(cam2)
	var b := cam.global_basis; cam2.global_transform = Transform3D(Basis(b.x, -Vector3(b.y.x, -b.y.y, b.y.z), Vector3(b.z.x, -b.z.y, b.z.z)), Vector3(cam.position.x, 2.0 * LEVEL - cam.position.y, cam.position.z)); water.set_shader_parameter("mirror", sv.get_texture()); cam2.current = true
	for m in mats: m.set_shader_parameter("field", field); m.set_shader_parameter("half_size", half)
	if OS.has_environment("SHOT"):
		moment(float(ev("T", "3")), float(ev("DAY", ".5")))
		for i in 5: await get_tree().process_frame
		get_viewport().get_texture().get_image().save_png(ev("SHOT", "")); print("draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)); get_tree().quit()
	else: film()
func film() -> void: # FROM and TO are frames, so a film can be made in pieces
	var a := int(ev("FROM", "0")); var z := int(ev("TO", "48")); moment(a / 24.0, .5)
	for i in 3: await get_tree().process_frame
	for i in range(a, z): var s := i / 24.0; moment(s, clampf((s - float(ev("DUSK", "99"))) / 5.0, 0, 1) * .5 + .5); await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg("%s/%04d.jpg" % [ev("OUT", "."), i], .95)
	get_tree().quit()
func plant(k: String, l: Array) -> void:
	var src: Node = load("res://%s.glb" % k).instantiate(); var mesh: Mesh = (src.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh.duplicate()
	for s in mesh.get_surface_count():
		var old := mesh.surface_get_material(s) as BaseMaterial3D; var nm := old.resource_name; var m := shader("res://plant.gdshader"); m.set_shader_parameter("tone", old.albedo_color); var leaf := nm.begins_with("leaf") or nm.begins_with("pine") or nm.begins_with("birchleaf") or nm.begins_with("blossom") or nm in ["reed", "fernc", "blade", "mosscol", "lily"]
		m.set_shader_parameter("leafy", 1.0 if leaf else 0.0); m.set_shader_parameter("flat_leaf", 1.0 if nm in ["reed", "fernc", "lily"] else 0.0); m.set_shader_parameter("blades", 1.0 if nm == "blade" else 0.0); m.set_shader_parameter("sway", {"grass": 1.6, "reed_a": .32, "reed_b": .32, "fern": .7, "lily": 0.0}.get(k, 0.0 if k.begins_with("rock") or k.begins_with("stone") or k.begins_with("log") or k.begins_with("stump") else (.030 if not k.begins_with("fl_") else 1.6))); mesh.surface_set_material(s, m)
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mesh; mm.instance_count = l.size()
	for i in l.size(): var q = l[i]; mm.set_instance_transform(i, Transform3D((Basis(Vector3.UP, q[4]) * Basis(Vector3.RIGHT, q[6])).scaled(Vector3.ONE * float(q[5])), Vector3(q[1], q[3], -q[2])))
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.layers = 1 if k == "grass" else 3; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if k == "grass" else GeometryInstance3D.SHADOW_CASTING_SETTING_ON; add_child(mi)
func mixk(day: float, a: Variant, b: Variant, c: Variant) -> Variant: return lerp(a, b, smoothstep(0, 1, (day - .5) / .25)) if day < .75 else lerp(b, c, smoothstep(0, 1, (day - .75) / .25))
func moment(s: float, day: float) -> void: # day: .5 noon, .75 evening, 1 night
	var dark: float = smoothstep(.68, .95, day); sun.light_color = mixk(day, Color(1, .92, .79), Color(1, .60, .36), Color(.56, .72, 1)); sun.light_energy = mixk(day, 1.25, .95, .85); sun.look_at_from_position((mixk(day, Vector3(-.55, .95, .75), Vector3(-1, .5, .62), Vector3(-.75, .95, -.1)) as Vector3) * 12, Vector3.ZERO)
	env.ambient_light_color = mixk(day, Color(.86, .88, .97), Color(.80, .66, .82), Color(.27, .38, .86)); env.ambient_light_energy = mixk(day, .56, .50, .50); menv.ambient_light_color = env.ambient_light_color; menv.ambient_light_energy = env.ambient_light_energy; env.background_color = Color(.4, .5, .2); env.glow_intensity = lerpf(.25, 1.3, dark)
	water.set_shader_parameter("sky", mixk(day, Color(.74, .87, .96), Color(.98, .72, .58), Color(.20, .29, .56))); water.set_shader_parameter("light_tint", mixk(day, Vector3(1, 1, 1), Vector3(.86, .70, .66), Vector3(.17, .25, .52)))
	for m in mats: m.set_shader_parameter("t", s); m.set_shader_parameter("night", dark)
	glow_mat.albedo_color = Color(5.0, 3.9, 1.3) * dark; flies.visible = dark > .02
	for i in fly_at.size(): var f = fly_at[i]; var k: float = f[3]; var on: float = clampf(sin(s * 1.1 + k * 3.0) * 1.6 + .5, 0.0, 1.0); flies.multimesh.set_instance_transform(i, Transform3D(Basis().scaled(Vector3.ONE * maxf(on, .01)), Vector3(f[0] + .16 * sin(s * .5 + k), f[2] + .07 * sin(s * .9 + k * 2.0), -f[1] + .16 * cos(s * .43 + k * 1.7)))); if i < lamps.size(): lamps[i].position = flies.multimesh.get_instance_transform(i).origin; lamps[i].light_energy = .34 * on * dark; lamps[i].visible = dark > .02
