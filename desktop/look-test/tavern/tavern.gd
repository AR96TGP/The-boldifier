extends SceneTree
# Draws the tavern table with the engine of the game. godot --path ../../hearthwood -s <this file>   (OUT= where the picture goes, UI=1 with buttons, SIZE=1920x1080)
var here: String = (get_script() as Script).resource_path.get_base_dir(); var root3: Node3D; var bump: NoiseTexture2D; var mats := {}
func _initialize() -> void: go()
func mat(nm: String, c: Color) -> StandardMaterial3D:
	if mats.has(nm): return mats[nm]
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = .72; m.metallic_specular = .32
	if nm in ["glow", "flame", "fire", "shine"]: m.emission_enabled = true; m.emission = {"flame": Color(1, .72, .30), "fire": Color(1, .36, .07), "glow": Color(1, .62, .22)}.get(nm, c); m.emission_energy_multiplier = {"flame": 2.2, "fire": 1.25, "glow": 1.1}.get(nm, 1.0)
	else: m.normal_enabled = true; m.normal_texture = bump; m.uv1_triplanar = true; m.uv1_scale = Vector3.ONE * 3.2; m.normal_scale = .34
	if nm in ["gold", "gold2", "brass"]: m.metallic = .55; m.roughness = .34
	if nm in ["iris", "bottle", "bottle2", "honey"]: m.roughness = .16; m.normal_enabled = false
	if nm.left(4) == "skin" or nm == "cheek": m.subsurf_scatter_enabled = true; m.subsurf_scatter_strength = .25; m.normal_scale = .16
	mats[nm] = m; return m
func put(path: String, at := Vector3.ZERO, s := 1.0, turn := 0.0, roof := Color.BLACK) -> Node3D:
	var n: Node3D
	if path.begins_with("res://"): n = (load(path) as PackedScene).instantiate()
	else: var d := GLTFDocument.new(); var st := GLTFState.new(); d.append_from_file(path, st); n = d.generate_scene(st)
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		for i in mi.mesh.get_surface_count():
			var o: BaseMaterial3D = mi.mesh.surface_get_material(i); var nm: String = o.resource_name; var c: Color = o.albedo_color
			if nm.begins_with("roof") and roof != Color.BLACK: mi.set_surface_override_material(i, mat(nm + roof.to_html(), roof.lerp(c, .12)))
			else: mi.set_surface_override_material(i, mat(nm, c))
	root3.add_child(n); n.position = at; n.scale = Vector3.ONE * s; n.rotation.y = turn; return n
func light(at: Vector3, c: Color, e: float, far: float, shadow := false) -> OmniLight3D: var o := OmniLight3D.new(); o.position = at; o.light_color = c; o.light_energy = e; o.omni_range = far; o.omni_attenuation = 1.2; o.shadow_enabled = shadow; o.shadow_blur = 1.6; o.light_size = .05; root3.add_child(o); return o
func picture(icon: String, size: float, up: Basis, at: Vector3, to: Node3D) -> void:
	var q := MeshInstance3D.new(); var m := QuadMesh.new(); m.size = Vector2.ONE * size; var a := StandardMaterial3D.new(); a.albedo_texture = load("res://icons/%s.png" % icon); a.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; a.roughness = .7; a.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC; m.material = a; q.mesh = m; q.transform = Transform3D(up, at); q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; to.add_child(q)
func go() -> void:
	var size := Vector2i(1920, 1080); if OS.has_environment("SIZE"): var p := OS.get_environment("SIZE").split("x"); size = Vector2i(int(p[0]), int(p[1]))
	root.content_scale_size = Vector2i.ZERO; root.mode = Window.MODE_WINDOWED; root.size = size; root.msaa_3d = Viewport.MSAA_4X; root.positional_shadow_atlas_size = 8192; RenderingServer.positional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_HIGH); root3 = Node3D.new(); root.add_child(root3)
	var fn := FastNoiseLite.new(); fn.frequency = .012; fn.fractal_octaves = 3; bump = NoiseTexture2D.new(); bump.seamless = true; bump.as_normal_map = true; bump.bump_strength = 5; bump.width = 512; bump.height = 512; bump.noise = fn; await bump.changed
	# the light of a late evening
	var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(.30, .26, .42); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.70, .60, .74); e.ambient_light_energy = .26; e.ssao_enabled = true; e.ssao_radius = .22; e.ssao_intensity = 2.6; e.ssao_light_affect = .2; e.glow_enabled = true; e.glow_intensity = .5; e.glow_bloom = .015; e.glow_hdr_threshold = 1.15; e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = .98; e.tonemap_white = 4.0; e.adjustment_enabled = true; e.adjustment_saturation = 1.12; e.adjustment_contrast = 1.05
	var we := WorldEnvironment.new(); we.environment = e; root3.add_child(we)
	var cam := Camera3D.new(); root3.add_child(cam); cam.position = Vector3(0, 1.55, 1.12); cam.look_at(Vector3(0, .935, -.30)); cam.fov = 53; cam.current = true; var ca := CameraAttributesPractical.new(); ca.dof_blur_far_enabled = true; ca.dof_blur_far_distance = 2.1; ca.dof_blur_far_transition = 1.6; ca.dof_blur_amount = .045; cam.attributes = ca; RenderingServer.camera_attributes_set_dof_blur_quality(RenderingServer.DOF_BLUR_QUALITY_HIGH, false)
	light(Vector3(-.95, .55, -2.2), Color(1, .47, .17), 1.55, 4.0, true); light(Vector3(.35, 1.88, -1.75), Color(1, .72, .42), .78, 4.2, true); light(Vector3(-.66, .98, -.02), Color(1, .70, .36), .30, 1.3); light(Vector3(1.8, 1.35, -1.75), Color(1, .72, .4), .25, 1.4); light(Vector3(-1.75, 1.05, -1.4), Color(1, .72, .4), .5, 1.5)
	var key_ := SpotLight3D.new(); key_.position = Vector3(-.55, 2.35, .55); root3.add_child(key_); key_.look_at(Vector3(.05, .8, -.25)); key_.light_color = Color(1, .86, .66); key_.light_energy = 1.75; key_.spot_range = 4; key_.spot_angle = 44; key_.spot_angle_attenuation = .7; key_.shadow_enabled = true; key_.shadow_blur = 1.8; key_.light_size = .06
	var blue := SpotLight3D.new(); blue.position = Vector3(1.6, 2.3, -4.2); root3.add_child(blue); blue.look_at(Vector3(.2, .8, -.6)); blue.light_color = Color(.62, .62, 1); blue.light_energy = 1.5; blue.spot_range = 6; blue.spot_angle = 30; blue.shadow_enabled = true
	# outside: our own village, a real part of the game
	var sky := MeshInstance3D.new(); var sq := QuadMesh.new(); sq.size = Vector2(40, 16); var g := Gradient.new(); g.set_color(0, Color(.27, .25, .52)); g.set_color(1, Color(.98, .60, .48)); g.add_point(.55, Color(.72, .45, .62)); var gt := GradientTexture2D.new(); gt.gradient = g; gt.fill_from = Vector2(0, 0); gt.fill_to = Vector2(0, 1); var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; sm.albedo_texture = gt; sq.material = sm; sky.mesh = sq; sky.position = Vector3(4, 6.6, -17); root3.add_child(sky)
	var ground := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(40, 14); pm.material = mat("lawn", Color(.36, .47, .25)); ground.mesh = pm; ground.position = Vector3(4, -.05, -10.2); root3.add_child(ground)
	for q in [["home_one_2", 1.75, -11.6, 1.6, .25, "6c92c6"], ["home_one_1", 3.9, -11.0, 1.6, -.35, "d9735a"], ["home_two_2", .1, -13.0, 2.0, .1, "e2b04a"], ["home_one_3", 6.4, -12.6, 2.0, -.2, "7fa98a"]]: put("res://models/%s.glb" % q[0], Vector3(q[1], 0, q[2]), q[3], q[4], Color(q[5]))
	for q in [["oak_a", 3.15, -9.4, 1.7], ["pine_a", 1.0, -9.6, 1.9], ["oak_b", 5.4, -9.0, 1.7], ["d_lamp", 2.15, -7.2, 2.1]]: put("res://models/%s.glb" % q[0], Vector3(q[1], 0, q[2]), q[3])
	light(Vector3(2.15, 1.6, -7.1), Color(1, .72, .4), 2.2, 3.6); var dusk := DirectionalLight3D.new(); dusk.light_color = Color(.86, .62, .80); dusk.light_energy = .9; dusk.light_cull_mask = 1 << 5; root3.add_child(dusk); dusk.look_at_from_position(Vector3(-4, 5, -2), Vector3(0, 0, -8))
	for n in root3.get_children(): if n is Node3D and n.position.z < -4.5: for mi in ([n] if n is MeshInstance3D else []) + n.find_children("*", "MeshInstance3D", true, false): mi.layers = 1 | 1 << 5
	# the room, the table and everybody in it
	put(here + "/models/room.glb"); put(here + "/models/table.glb"); put(here + "/models/fiddler.glb", Vector3(0, 0, -.74)); put(here + "/models/fiddle.glb", Vector3(.50, .47, -.86), 1.0, -.35).rotation.z = -.16
	put(here + "/models/guest_a.glb", Vector3(-2.12, -.02, -1.62), 1, .75); put(here + "/models/guest_b.glb", Vector3(-1.50, -.02, -1.92), 1, -.25); put(here + "/models/guest_c.glb", Vector3(2.12, .12, -1.62), 1, -PI / 2 - .1); put(here + "/models/guest_d.glb", Vector3(1.30, .0, -1.45), 1, PI / 2 - .45)
	var Z := .771; var roofs := ["d9735a", "6c92c6", "7fa98a", "e2b04a", "b07fb0"]
	for i in 3: put("res://models/home_one_%d.glb" % [1, 2, 1][i], Vector3(-.30 + i * .15, Z, .329), .098, 0, Color(roofs[i]))
	for i in 4: put("res://models/home_one_%d.glb" % [2, 1, 1, 2][i], Vector3(-.30 + i * .15, Z, -.281), .098, 0, Color(roofs[(i + 2) % 5]))
	var kinds := ["wood", "stone", "wheat", "c_crafts", "p_lantern", "d_fox"]; var place := [[-.225, .055, .3], [-.125, -.028, -.5], [-.045, .088, .9], [.055, -.012, .15], [.135, .085, -.35], [.228, .015, .6]]; var tops := [0, 0, 3, 5, 2, 4]
	for i in 6:
		var d := put(here + "/models/die.glb", Vector3(place[i][0], .752 + .031, place[i][1]), .062, place[i][2]); var k: int = tops[i]; var f := .506
		for q in [[k, Basis(Vector3.RIGHT, -PI / 2), Vector3(0, f, 0)], [(k + 1) % 6, Basis(), Vector3(0, 0, f)], [(k + 2) % 6, Basis(Vector3.UP, PI / 2), Vector3(f, 0, 0)], [(k + 4) % 6, Basis(Vector3.UP, -PI / 2), Vector3(-f, 0, 0)]]: picture(kinds[q[0]], .74, q[1], q[2], d)
	for i in 3:
		var t := put(here + "/models/token.glb", Vector3(-.70 + i * .098, .745, .30 - i * .008), 1.0, .1 * (i - 1)); t.scale = Vector3(.09, .014, .09); picture(["w_bakershouse", "w_piekitchen", "w_stonecutter"][i], .80, Basis(Vector3.RIGHT, -PI / 2), Vector3(0, 1.06, 0), t)
	if OS.has_environment("UI"): _ui()
	for i in 6: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(OS.get_environment("OUT")); print("saved"); quit()
func _ui() -> void: # only a sketch of the buttons, in the style of the game
	var c := CanvasLayer.new(); root.add_child(c); var all := Control.new(); all.set_anchors_preset(Control.PRESET_FULL_RECT); c.add_child(all); all.scale = Vector2.ONE * root.size.y / 900.0; var W := root.size.x * 900.0 / root.size.y; var fonts := DirAccess.get_files_at("res://fonts"); var find := func(s: String) -> Font:
		for f in fonts: if f.contains(s) and not f.ends_with(".import"): return load("res://fonts/" + f)
		return null
	var bold: Font = find.call("book-700"); var text: Font = find.call("book-400")
	var lab := func(s: String, px: int, col: Color, f: Font) -> Label: var l := Label.new(); l.text = s; l.add_theme_font_override("font", f); l.add_theme_font_size_override("font_size", px); l.add_theme_color_override("font_color", col); l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; return l
	var pic := func(k: String, px: int) -> TextureRect: var t := TextureRect.new(); t.texture = load("res://icons/%s.png" % k); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(px, px); t.size_flags_vertical = Control.SIZE_SHRINK_CENTER; return t
	var panel := func() -> HBoxContainer: var p := PanelContainer.new(); var s := StyleBoxFlat.new(); s.bg_color = Color(.11, .07, .05, .62); s.set_corner_radius_all(13); s.set_border_width_all(2); s.border_color = Color(.78, .58, .30, .85); s.set_content_margin_all(12); s.content_margin_left = 18; s.content_margin_right = 18; p.add_theme_stylebox_override("panel", s); all.add_child(p); var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 12); p.add_child(h); return h
	var ink := Color("f6e9cf"); var gold := Color("f3c667"); var a: HBoxContainer = panel.call(); a.add_child(pic.call("w_beergarden", 62)); var v := VBoxContainer.new(); v.add_theme_constant_override("separation", -4); a.add_child(v); v.add_child(lab.call("The fiddler", 25, gold, bold)); v.add_child(lab.call("4 of 5 houses", 19, ink, text)); a.get_parent().position = Vector2(18, 18)
	var b: HBoxContainer = panel.call(); b.add_child(pic.call("gold", 44)); b.add_child(lab.call("40", 28, ink, bold)); b.add_child(lab.call("in the bowl", 20, Color(ink, .8), text)); b.get_parent().position = Vector2(W - 238, 18)
	var btn := func(s: String, k: String, wide: float) -> Control: var n := NinePatchRect.new(); n.texture = load("res://ui/%s.png" % k); n.patch_margin_left = 26; n.patch_margin_right = 26; n.patch_margin_top = 22; n.patch_margin_bottom = 22; n.custom_minimum_size = Vector2(wide, 58); var l: Label = lab.call(s, 24, Color("fff6e2") if k != "gold" else Color("40270f"), bold); l.set_anchors_preset(Control.PRESET_FULL_RECT); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; n.add_child(l); return n
	var d: HBoxContainer = panel.call(); var three := VBoxContainer.new(); three.add_theme_constant_override("separation", 8); d.add_child(three); three.add_child(btn.call("Roll again (2 left)", "green", 250)); three.add_child(btn.call("Build a house", "gold", 250)); three.add_child(btn.call("End my turn", "brown", 250)); d.get_parent().position = Vector2(W - 250 - 58, 900 - 234)
