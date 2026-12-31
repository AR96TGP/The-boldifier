
extends Node3D
# the light, mist, camera and textures of the five test pictures, put on top of the game's own evening
var w: View; var fog: FogVolume; var sheets := []
func e_(k: String, d: float) -> float: return float(OS.get_environment(k)) if OS.has_environment(k) else d
func look(n: int) -> void:
	for k in [w.cam, w.cam2]: k.projection = Camera3D.PROJECTION_ORTHOGONAL
	if n == 1: return
	for k in sheets: k.queue_free()
	sheets = []; golden(); if n >= 3: mist()
	if n == 4: lens()
	if n == 5: texture()
func golden() -> void:
	var env := w.env; var az := deg_to_rad(e_("AZ", -135)); var el := deg_to_rad(e_("EL", 20)) # where the sun stands: angle from the camera, height over the land
	var b := w.cam.global_basis.z; var flat := Vector3(b.x, 0, b.z).normalized().rotated(Vector3.UP, az); var d := (flat * cos(el) + Vector3.UP * sin(el)).normalized()
	w.sun.look_at_from_position(d * 12, Vector3.ZERO); w.sun.light_color = Color(1, e_("SG", .66), e_("SB", .40)); w.sun.light_energy = e_("SUN", 2.7); w.sun.shadow_blur = 2.0
	var sky := Sky.new(); var sm := ShaderMaterial.new(); sm.shader = load("res://atmo/sky.gdshader"); sm.set_shader_parameter("to_sun", d); sky.sky_material = sm; sky.radiance_size = Sky.RADIANCE_SIZE_64
	env.sky = sky; env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.ambient_light_sky_contribution = 1.0; env.ambient_light_energy = e_("AMB", .42); env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.tonemap_white = 3.0; env.tonemap_exposure = e_("EXP", 1.0); env.ssao_intensity = 2.8; env.ssao_radius = .35; env.ssao_light_affect = .0
	env.glow_intensity = .55; env.glow_bloom = .04; env.glow_hdr_threshold = .95; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT if e_("SOFT", 0) > 0 else Environment.GLOW_BLEND_MODE_SCREEN
	env.adjustment_enabled = true; env.adjustment_saturation = e_("SAT", 1.0); env.adjustment_contrast = 1.05; var g := Gradient.new(); g.interpolation_mode = Gradient.GRADIENT_INTERPOLATE_CUBIC # blue-violet in the darks, honey in the lights
	g.offsets = [0.0, .25, .5, .75, 1.0]; g.colors = [Color(.02, .015, .05), Color(.215, .20, .265), Color(.49, .465, .46), Color(.79, .745, .69), Color(1, .965, .90)]; var gt := GradientTexture1D.new(); gt.gradient = g; env.adjustment_color_correction = gt
	w.clay.set_shader_parameter("night", e_("WIN", .42))
	w.water.set_shader_parameter("sky", Color(1.0, .74, .50)); w.water.set_shader_parameter("light_tint", Vector3(.92, .74, .66))
func mist() -> void:
	var n := int(e_("SHEETS", 24)); var d := w.sun.global_basis.z; var a := -w.cam.global_basis.z; a.y = 0; var q := QuadMesh.new(); q.size = Vector2.ONE
	for i in n:
		var sm := ShaderMaterial.new(); sm.shader = load("res://atmo/mist.gdshader"); sm.render_priority = 20 + n - i
		var set_ := {"index": float(i), "count": float(n), "to_sun": d, "look_": -w.cam.global_basis.z, "middle": w.at, "ahead": a.normalized(), "field": w.clay.get_shader_parameter("field"), "half_size": Land.HALF, "dense": e_("DENSE", .0095), "top": e_("TOP", 3.6), "beam": e_("BEAM", 2.6), "haze": e_("HAZE", .42), "cool_k": e_("COOL", .34), "comb": e_("COMB", .92)}
		for k in set_: sm.set_shader_parameter(k, set_[k])
		var mi := MeshInstance3D.new(); mi.mesh = q; mi.material_override = sm; mi.extra_cull_margin = 16000; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.layers = 1; mi.position = w.at; add_child(mi); sheets.append(mi)
func lens() -> void: # the same place, seen by a camera that stands closer
	var f := e_("FOV", 15); var dist := w.size * .5 / tan(deg_to_rad(f) * .5); var z := w.cam.global_basis.z
	for k in [w.cam, w.cam2]: k.projection = Camera3D.PROJECTION_PERSPECTIVE; k.fov = f; k.near = 2.0; k.far = dist * 3.2
	w.cam.position = w.at + z * dist; w.sun.directional_shadow_max_distance = dist * 2.4; var b := w.cam.global_basis
	w.cam2.global_transform = Transform3D(Basis(b.x, -Vector3(b.y.x, -b.y.y, b.y.z), Vector3(b.z.x, -b.z.y, b.z.z)), Vector3(w.cam.position.x, 2 * View.LEVEL - w.cam.position.y, w.cam.position.z))
func texture() -> void:
	var G = load("res://atmo/grain.gd"); var t0 := Time.get_ticks_msec(); var made := {}
	for k in View._mesh:
		if not ResourceLoader.exists("res://models/%s.glb" % k): continue
		var at_ := "res://atmo/cooked/%s.res" % k.replace("/", "_"); if not FileAccess.file_exists(at_): DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://atmo/cooked")); ResourceSaver.save(G.cook(k), at_)
		var m: ArrayMesh = load(at_); m.surface_set_material(0, w.clay); made[View._mesh[k]] = m
	for n in w.find_children("*", "MeshInstance3D", true, false): if made.has(n.mesh): n.mesh = made[n.mesh]
	for n in w.find_children("*", "MultiMeshInstance3D", true, false): if made.has(n.multimesh.mesh): n.multimesh.mesh = made[n.multimesh.mesh]
	w.clay.shader = load("res://atmo/clay_rich.gdshader"); w.ground.shader = load("res://atmo/ground_rich.gdshader"); print("models: ", made.size(), " ", Time.get_ticks_msec() - t0, " ms")
