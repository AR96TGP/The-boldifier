class_name View
extends Node3D
signal landed(weight)
# Draws a village: the land, the water, everything that stands and walks on it, and the light of the day.
const LEVEL := -.09
const TALL := ["pine", "oak_", "birc", "blos", "rock", "bush", "log_", "stum"]
const LEAVES := ["leaf", "leaf2", "leafg", "pine", "pine2", "birchleaf", "birchleaf2", "blossom", "blossom2", "mosscol", "needle"]
const THIN := ["reed", "fernc", "lily"]
const SWAY := {"gras": 1.6, "reed": .32, "fern": .7, "fl_w": 1.6, "fl_y": 1.6, "fl_l": 1.6, "fl_r": 1.6, "oak_": .03, "pine": .03, "birc": .03, "blos": .03, "bush": .03}
const SMOKE := {"bakery": Vector3(-.56, 1.4, -.14), "tavern": Vector3(-.66, 1.7, -.6)}
var v: Village; var cam: Camera3D; var at := Vector3.ZERO; var size := 9.0; var goto := Vector3.ZERO; var zoom := 9.0; var t := 0.0; var light := false
var clay: ShaderMaterial; var ground: ShaderMaterial; var water: ShaderMaterial; var sun: DirectionalLight3D; var env: Environment; var menv: Environment; var mirror: SubViewport; var cam2: Camera3D
var stage: Node3D; var nodes := {}; var bridges := {}; var wild := {}; var tuft := {}; var paint: Image; var paint_tex: ImageTexture; var marks: Image; var marks_tex: ImageTexture; var ghost: Node3D; var ghost_type := ""
var building := false; var _build := 0.0; var walkers := []; var crowd: Array[MultiMesh] = []; var puffs: MultiMesh; var lamps: Array[OmniLight3D] = []; var flies: MultiMesh; var fly_mat: StandardMaterial3D; var fly_at := []; var grass_nodes: Array[MultiMeshInstance3D] = []; var night := 0.0; var _dust := []; var dust: MultiMesh; var _lamp_wait := 0.0
const ROOFS := [Color("#D9735A"), Color("#6C92C6"), Color("#7FA98A"), Color("#DDA94E"), Color("#A8799B"), Color("#E88FA6"), Color("#3F4A86"), Color("#E9B43A")]
const SHUTTERS := [0, 1, 2, 0, 2, 0, 2, 1]
const WEIGHT := {"bench": .25, "garden": .25, "well": .45, "fishing": .65, "lumber": .6, "bakery": .75, "windmill": .8, "sawmill": .75, "veg": .6, "farm": .7, "quarry": 1.0, "market": .85, "tavern": 1.0, "millbakery": 1.0, "inn": 1.0, "farmstead": .9, "beergarden": .95, "townsquare": 1.0, "bakershouse": 1.0, "piekitchen": .9, "timberyard": .95, "hall": 1.0, "port": .7, "embassy": .95, "teahouse": .7, "boatbuilder": .8, "teagarden": .85, "harbour": 1.0, "barn": .85, "embassy_forest": .95, "greenhouse": .75, "beekeeper": .65, "embassy_mountain": 1.0, "smithy": .9, "bathhouse": .85, "goldenmill": 1.0, "farmersmarket": .9, "stonecutter": .9, "forester": .8, "rosefountain": .55, "nightmarket": 1.0, "orchidhouse": .85, "gingerbread": .85, "sculptor": .95, "hotspringinn": 1.0, "elder": 1.0, "moonfountain": 1.0, "startower": 1.0}
# what turns by itself at the buildings of the empire: [model, where, round which axis, how fast]
const TURNS := {"millhouse": [["p_millsails", Vector3(.52, 1.12, -.02), Vector3.FORWARD, .7]], "windpump": [["p_pump", Vector3(-.52, 1.22, .58), Vector3.FORWARD, 1.1]], "fairground": [["p_merry", Vector3(-.72, 0, -.16), Vector3.UP, .35], ["p_wheel", Vector3(.78, .8, -.19), Vector3.FORWARD, .22]]}
const SAILS := {"windmill": Vector3(-.42, 1.12, .35), "millbakery": Vector3(-.5, 1.42, .12), "goldenmill": Vector3(-1, 1.42, .12)}
# where people sit and dance in the evening
const DANCE := {"beergarden": [Vector3(-.95, 0, .2), Vector3(-.3, 0, .72), Vector3(.35, 0, .3), Vector3(.7, 0, .75), Vector3(1.25, 0, .25), Vector3(-1.2, 0, .62), Vector3(.05, 0, .28), Vector3(1.0, 0, .5)], "townsquare": [Vector3(-.45, 0, .12), Vector3(-.2, 0, .6), Vector3(.3, 0, .68), Vector3(.72, 0, .3), Vector3(.62, 0, -.18), Vector3(.12, 0, -.38), Vector3(-.4, 0, -.24), Vector3(-1.0, 0, .3)],
	"teagarden": [Vector3(-1.35, 0, .85), Vector3(-.82, 0, .72), Vector3(-.62, 0, .92), Vector3(-.12, 0, .55), Vector3(.88, 0, .72), Vector3(1.38, 0, .5), Vector3(-.8, .1, -.1), Vector3(-1.05, .1, -.42)],
	"nightmarket": [Vector3(-1.2, 0, .82), Vector3(-.45, 0, .55), Vector3(-.1, 0, .85), Vector3(.45, 0, .5), Vector3(.75, 0, .25), Vector3(1.05, 0, .82), Vector3(1.3, 0, -.05), Vector3(.7, 0, -.4)], "hotspringinn": [Vector3(-.35, 0, .72), Vector3(-.1, 0, .2), Vector3(1.1, 0, .72), Vector3(1.2, 0, .05), Vector3(-.4, 0, .3)]}
const LAMPS := ["house", "tavern", "bakery", "bench", "market", "hall", "port", "embassy", "teahouse", "boatbuilder", "embassy_forest", "greenhouse", "beekeeper", "embassy_mountain", "smithy", "bathhouse", "elder", "moonfountain", "startower"]
const HOVER := .42
const EDGE := 90.0 # how far the ground goes on under the clouds
var yaw := 0.0; var yaw_to := 0.0; var tilt := .98; var tilt_to := .98; var under := 0 # the building under the mouse
var _hidden := []; var _lean := Vector3.ZERO; var _was := Vector3.ZERO; var _bump := Vector4.ZERO; var _shake := 0.0; var focus_at := Vector3.ZERO; var focus_wide := 2.0; var focusing := false; var _focus := 0.0
var trinkets := {}; var hand: Node3D; var hand_type := ""; var hidden_deco := 0; var lanes_img: Image; var lanes_tex: ImageTexture; var avenue: Node3D; var shine := []; var sky_lights: MultiMesh; var tables: MultiMesh; var light_clock := -1.0; var lowest := .60; var _under := 0; var glowing := []; var _lit := []; var sparks: MultiMesh; var _facts := {}; var lane := PackedVector2Array(); var _lane_for := ""; var boats := {}; var guest_walk := {}
static var _mesh := {}
func _ready() -> void:
	clay = ShaderMaterial.new(); clay.shader = load("res://shaders/clay.gdshader"); clay.set_shader_parameter("noise", load("res://shaders/noise.res")); clay.set_shader_parameter("carpet", load("res://shaders/leaves.res")); ground = ShaderMaterial.new(); ground.shader = load("res://shaders/ground.gdshader"); water = ShaderMaterial.new(); water.shader = load("res://shaders/water.gdshader"); water.render_priority = -1
	sun = DirectionalLight3D.new(); sun.shadow_enabled = true; sun.light_angular_distance = 0; sun.shadow_blur = 1.4; sun.shadow_bias = .04; sun.shadow_normal_bias = 2.0; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; add_child(sun)
	env = Environment.new(); env.background_mode = Environment.BG_COLOR; env.background_color = Color(.33, .42, .22); env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ssao_radius = .25; env.ssao_intensity = 2.4; env.ssao_light_affect = .12; env.glow_enabled = true; env.glow_hdr_threshold = 1.0
	var we := WorldEnvironment.new(); we.environment = env; add_child(we); cam = Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; add_child(cam); cam.current = true
	mirror = SubViewport.new(); mirror.transparent_bg = true; mirror.msaa_3d = Viewport.MSAA_DISABLED; add_child(mirror); cam2 = Camera3D.new(); cam2.projection = Camera3D.PROJECTION_ORTHOGONAL; cam2.cull_mask = 2; menv = Environment.new(); menv.background_mode = Environment.BG_CLEAR_COLOR; menv.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; cam2.environment = menv; mirror.add_child(cam2); cam2.current = true
	water.set_shader_parameter("mirror", mirror.get_texture()); set_light(light)
func set_light(on: bool) -> void: # lighter graphics for computers without a big graphics card
	light = on; clay.set_shader_parameter("rich", 0.0 if on else 1.0); env.ssao_enabled = not on; RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_LOW if on else RenderingServer.SHADOW_QUALITY_SOFT_HIGH); get_viewport().scaling_3d_scale = .75 if on else 1.0; get_viewport().mesh_lod_threshold = 3.0 if on else 2.0; mirror.mesh_lod_threshold = 6; mirror.render_target_update_mode = SubViewport.UPDATE_DISABLED if on else SubViewport.UPDATE_ALWAYS; water.set_shader_parameter("reflect_on", 0.0 if on else 1.0); RenderingServer.directional_shadow_atlas_set_size(2048 if on else 4096, true)
	for g in grass_nodes: g.multimesh.visible_instance_count = g.multimesh.instance_count / 2 if on else -1
	if clouds and is_instance_valid(clouds) and clouds.light != on: clouds.queue_free(); clouds = Clouds.new(v, on); stage.add_child(clouds)
# ---- models: all their colours in one mesh, with simpler versions for when they are small on the screen
func model(k: String) -> Mesh:
	if not _mesh.has(k): var out := plain(k); out.surface_set_material(0, clay); _mesh[k] = out
	return _mesh[k]
static func plain(k: String) -> ArrayMesh: return load(baked(k)) if ResourceLoader.exists(baked(k)) else cook(k)
static func baked(k: String) -> String: return "res://models/baked/%s.res" % k # made by art/bake.gd, so nothing has to be put together while you play
static func cook(k: String) -> ArrayMesh:
	var src: Node = (load("res://models/%s.glb" % k) as PackedScene).instantiate(); var mesh: Mesh = (src.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh
	var vs := PackedVector3Array(); var ns := PackedVector3Array(); var cs := PackedColorArray(); var uv := PackedVector2Array(); var ix := PackedInt32Array(); var g0 := PackedFloat32Array(); var g1 := PackedFloat32Array(); var tall := 10.0 if k.left(4) in TALL else 0.0
	for s in mesh.get_surface_count():
		var a := mesh.surface_get_arrays(s); var m := mesh.surface_get_material(s) as BaseMaterial3D; var nm := m.resource_name; var kind := 0.0
		if nm in LEAVES: kind = 1.0
		elif nm in THIN: kind = 2.0
		elif nm == "blade": kind = 3.0
		elif nm == "glow": kind = 4.0
		elif nm.begins_with("roof"): kind = 5.0
		elif nm == "trim": kind = 6.0
		elif nm.begins_with("shine"): kind = 7.0
		elif nm == "stained": kind = 8.0
		var o := vs.size(); var n: int = a[Mesh.ARRAY_VERTEX].size(); vs.append_array(a[Mesh.ARRAY_VERTEX]); ns.append_array(a[Mesh.ARRAY_NORMAL])
		var c := PackedColorArray(); c.resize(n); c.fill(m.albedo_color); if a[Mesh.ARRAY_COLOR] != null: c = a[Mesh.ARRAY_COLOR]; for i in n: c[i] = c[i].linear_to_srgb() # a tree has its own shades
		cs.append_array(c); var place := PackedVector3Array(); if nm in ["treebark", "birchbark"]: for i in n: place.append(Vector3(a[Mesh.ARRAY_TEX_UV][i].x, a[Mesh.ARRAY_TEX_UV][i].y, a[Mesh.ARRAY_TEX_UV2][i].x) - Vector3.ONE * .5)
		var g := Grain.of(a[Mesh.ARRAY_VERTEX], a[Mesh.ARRAY_INDEX], nm, place); g0.append_array(g[0]); g1.append_array(g[1]); var u := PackedVector2Array(); u.resize(n); u.fill(Vector2(SWAY.get(k.left(4), 0.0), kind + tall)); uv.append_array(u)
		for i in a[Mesh.ARRAY_INDEX]: ix.append(i + o)
	src.free(); var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = vs; arr[Mesh.ARRAY_NORMAL] = ns; arr[Mesh.ARRAY_COLOR] = cs; arr[Mesh.ARRAY_TEX_UV] = uv; arr[Mesh.ARRAY_INDEX] = ix; arr[Mesh.ARRAY_CUSTOM0] = Grain.small(g0); arr[Mesh.ARRAY_CUSTOM1] = Grain.small(g1)
	var im := ImporterMesh.new()
	if k.get_slice("_", 0) in ["oak", "pine", "birch", "blossom"]: im.add_surface(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, null, "", Grain.HALF | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); im.generate_lods(25, 60, []); return im.get_mesh() # a skin without gaps: Godot does it well
	arr = Far.melt(arr, Far.TINY, true); var lods := Far.add(arr); im.add_surface(Mesh.PRIMITIVE_TRIANGLES, arr, [], lods, null, "", Grain.HALF | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); return im.get_mesh()
# ---- the kingdom: the same buildings, another kit
var ways: Waterways; var era := 0; var royal: bool: get = _royal # 0 village, 1 kingdom, 2 empire
const DIRS := ["", "royal/", "empire/"]; var front := 999.0; var heart := Vector3.ZERO; var _dress := 0; var _wait := []; var _warm := []; static var _fine := {}; static var _stone_facts := {}
func _royal() -> bool: return era > 0
static func dressed(k: String, e: int) -> String: # the model of that age, or of the one before it
	for i in range(e, 0, -1):
		var d: String = DIRS[i] + k; if not _fine.has(d): _fine[d] = ResourceLoader.exists("res://models/baked/%s.res" % d)
		if _fine[d]: return d
	return k
func look(k: String) -> String: return dressed(k, maxi(_dress, 1) if k in ["hall_4", "dock_1"] else _dress) # only a kingdom has these two
func age(p: Vector3) -> int: return era if era == 0 or Vector2(p.x - heart.x, p.z - heart.z).length() <= front else era - 1 # how far the change has come
func base_age() -> int: return era if front > 45 or era == 0 else era - 1 # canals and floors change all together
static func age_of(v_: Village) -> int: return 2 if v_.phase >= 9 else (1 if v_.phase >= 8 else 0)
func warm() -> void: # have the stone models ready before the big moment, one now and then
	var seen_ := {}; _warm = []; var next := age_of(v)
	for o in v.b.values():
		var l := ["home_%s_%d" % [o.shape, o.lv]] + (["home_%s_garden" % o.shape] if o.garden else []) if o.type == "house" else ["%s_%d" % [o.type, o.lv]]
		for k in l: if not seen_.has(k) and dressed(k, next) != k: seen_[k] = true; _warm.append(dressed(k, next))
	for k in ["hall_4", "bridge", "d_lamp", "sails"]: _warm.append(dressed(k, next))
func crown() -> void: # it begins at the palace, and runs through every street
	era = age_of(v); front = 0.0; ground.set_shader_parameter("age", era); heart = middle(v.the("hall")) if not v.the("hall").is_empty() else goto; warm()
func _crowning(dt: float) -> void:
	if not _warm.is_empty() and Engine.get_process_frames() % 6 == 0: model(_warm.pop_back())
	if not royal or front > 500: return
	var was := base_age(); front += dt * (3.2 + front * .22); if was != base_age(): ways.old = true; loft.old = true
	ground.set_shader_parameter("royal_far", front); ground.set_shader_parameter("royal_at", Vector2(heart.x, heart.z)); var n := 0
	_wait = nodes.keys().filter(func(i): return v.b.has(i) and nodes[i].get_meta("age", 9) < era) # also what was built, moved or joined a moment ago
	for i in _wait: if n < 4 and age(nodes[i].position) == era: n += 1; _redress(i)
	for q in bridges.keys(): if bridges[q].get_meta("age", 0) < age(bridges[q].position): _road(q)
	if front > 140 and _wait.is_empty(): front = 999.0; ground.set_shader_parameter("royal_far", 999.0); _avenue(); crowned.emit()
signal crowned
func _redress(i: int) -> void:
	var o: Dictionary = v.b[i]; var c: String = Defs.B[o.type].cat; if c in ["land", "wonder", "start"]: return
	var n: Node3D = nodes[i]; for m in n.get_children(): n.remove_child(m); m.queue_free()
	fill(n, o); _puff(middle(o), 5); n.scale = Vector3(1.06, .82, 1.06); var w := n.create_tween(); w.tween_property(n, "scale", Vector3.ONE, .75).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_ELASTIC)
func many(k: Mesh, n: int, shadow := true, layers := 3) -> MultiMeshInstance3D:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = k; mm.instance_count = n; var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.layers = layers; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(mi); return mi
static func spot(x: float, y: float) -> Vector3: var b := floori(y / 128.0); return Vector3(x - Defs.MID, b * Blocks.RISE, y - b * 128 - Defs.MID) if b > 0 else Vector3(x - Defs.MID, 0, y - Defs.MID) # the rows from 128 on are the upper levels
static func middle(o: Dictionary) -> Vector3: var b: int = o.y >> 7 if o.y > 0 else 0; return Vector3(o.x + o.w * .5 - Defs.MID, b * Blocks.RISE, o.y - b * 128 + o.d * .5 - Defs.MID)
# ---- a whole village
func show_village(nv: Village) -> void:
	if stage: stage.queue_free(); ways = null
	spot_mark = null; squares = []; border = null; own_img = Image.create(4, 4, false, Image.FORMAT_R8); own_tex = ImageTexture.create_from_image(own_img); ground.set_shader_parameter("owned", own_tex)
	v = nv; era = age_of(v); front = 999.0; ground.set_shader_parameter("age", era); _wait = []; _warm = []; ground.set_shader_parameter("royal_far", 999.0 if royal else 0.0); stage = Node3D.new(); add_child(stage); nodes = {}; bridges = {}; wild = {}; tuft = {}; walkers = []; grass_nodes = []; crowd = []; lamps = []; _dust = []; ghost = null; ghost_type = ""; _hidden = []; focusing = false
	var L := v.land; var raw := PackedFloat32Array(); var n := Land.N; raw.resize(n * n * 4)
	for i in n * n: raw[i * 4] = L.d[i]; raw[i * 4 + 1] = L.fx[i]; raw[i * 4 + 2] = L.fz[i]; raw[i * 4 + 3] = L.h[i]
	var img := Image.create_from_data(n, n, false, Image.FORMAT_RGBAF, raw.to_byte_array()); img.convert(Image.FORMAT_RGBAH); var field := ImageTexture.create_from_image(img)
	paint = Image.create(Defs.MAP * 6, Defs.MAP * 6, false, Image.FORMAT_R8); paint.fill(Color.WHITE); paint_tex = ImageTexture.create_from_image(paint); marks = Image.create(Defs.MAP, Blocks.ROWS, false, Image.FORMAT_RGBA8); marks_tex = ImageTexture.create_from_image(marks)
	for m in [clay, ground, water]: m.set_shader_parameter("field", field); m.set_shader_parameter("half_size", Land.HALF)
	lanes_img = Image.create(Defs.MAP, Blocks.ROWS, false, Image.FORMAT_R8); lanes_tex = ImageTexture.create_from_image(lanes_img); ground.set_shader_parameter("lanes", lanes_tex); trinkets = {}; hand = null; hand_type = ""; hidden_deco = 0; avenue = null; shine = []
	ground.set_shader_parameter("paint", paint_tex); ground.set_shader_parameter("marks", marks_tex); _ground(); _plants()
	for i in v.b.values(): _add(i, false)
	var all := []
	loft = Loft.new(self); stage.add_child(loft); var at_ := v.road.find(1)
	while at_ >= 0: all.append(Vector2i(at_ % Defs.MAP, at_ / Defs.MAP)); at_ = v.road.find(1, at_ + 1)
	_roads(all, true); _hide_all()
	for d in v.deco.values(): _deco(d, true, false)
	var sl := many(model("d_skylight"), 48, false, 1); var lm := StandardMaterial3D.new(); lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; lm.albedo_color = Color(1.32, .78, .34); sl.material_override = lm; sky_lights = sl.multimesh; sky_lights.visible_instance_count = 0; tables = many(model("d_picnic"), 12).multimesh; tables.visible_instance_count = 0; v.decorated.connect(func(d, there): _deco(d, there, true))
	ways = Waterways.new(self); stage.add_child(ways); places = Places.new(self); stage.add_child(places); v.trees = wild_at; v.raised.connect(_raised); v.planned.connect(_planned); v.brick.connect(func(o): _raised(o, true)); v.floored.connect(_raised)
	v.roads.connect(_new_doors); v.stepped.connect(func(): _roads(v._on_steps.keys(), true)); petals = null; falling = null
	for i in 15: crowd.append(many(model("villager_%d" % i if i < 8 else "folk_%d" % (i - 8)), 40).multimesh); crowd[i].visible_instance_count = 0 # from 8 on: three of the river people, two of the forest, two of the mountains
	boats = {}; lane = PackedVector2Array(); _lane_for = ""; guest_walk = {}
	var ball := SphereMesh.new(); ball.radius = .085; ball.height = .17; ball.radial_segments = 10; ball.rings = 5; var pm := StandardMaterial3D.new(); pm.albedo_color = Color(.97, .95, .92, .42); pm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; pm.roughness = 1; ball.material = pm; puffs = many(ball, 240, false, 1).multimesh; dust = many(ball, 60, false, 1).multimesh; puffs.visible_instance_count = 0; dust.visible_instance_count = 0
	var fb := SphereMesh.new(); fb.radius = .02; fb.height = .04; fb.radial_segments = 6; fb.rings = 3; fly_mat = StandardMaterial3D.new(); fly_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; fb.material = fly_mat; flies = many(fb, 220, false, 1).multimesh; var sb := SphereMesh.new(); sb.radius = .026; sb.height = .052; sb.radial_segments = 6; sb.rings = 3; var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; sm.albedo_color = Color(2.2, 1.6, .55); sb.material = sm; sparks = many(sb, 60, false, 1).multimesh; sparks.visible_instance_count = 0; glowing = []; _lit = []; fly_at = []; var r := RandomNumberGenerator.new(); r.seed = v.seed
	while fly_at.size() < 220: var x := r.randf_range(-48, 48); var z := r.randf_range(-48, 48); if L.at(L.d, x, z) > 0.0 and L.at(L.d, x, z) < 1.6 or r.randf() < .02: fly_at.append(Vector4(x, r.randf_range(.12, .5), z, r.randf() * 6))
	for i in 28: var o := OmniLight3D.new(); o.light_color = Color(1, .72, .36); o.omni_range = 1.9; o.omni_attenuation = 1.3; o.visible = false; stage.add_child(o); lamps.append(o)
	v.built.connect(func(o): _add(o, true)); v.grew.connect(_part); v.removed.connect(_gone); v.moved.connect(_moved); v.joined.connect(_joined); v.roads.connect(_roads); v.cleared.connect(func(l): for q in l: _nature(q.x, q.y); _puff(spot(q.x + .5, q.y + .5), 3))
	scout_fig = null; works = {}; tool = null; tool_type = ""; v.worked.connect(_worked); v.tasked.connect(func(_t): show_works()); v.opens.connect(func(_l): show_works()); v.built.connect(func(_o): show_works()); v.moved.connect(func(_o, _b): show_works()); show_works(); clouds = Clouds.new(v, light); stage.add_child(clouds); _pieces(); v.won_land.connect(func(_i, _k): _pieces())
	set_light(light)
func _ground() -> void: # fine where the shore bends, plain squares everywhere else; in pieces of 12 by 12, so what is off the screen costs nothing
	var L := v.land; var n := Land.N; var q := 20
	for gz in 9: for gx in 9:
		var ps := PackedVector3Array(); var pn := PackedVector3Array(); var pi := PackedInt32Array()
		for cz in range(gz * 4, gz * 4 + 4): for cx in range(gx * 4, gx * 4 + 4):
			var x0 := cx * q; var z0 := cz * q; var wet := false
			for z in range(z0, mini(z0 + q + 1, n)): for x in range(x0, mini(x0 + q + 1, n)): if L.h[z * n + x] != 0.0: wet = true
			var step := 1 if wet else q; var k := q / step + 1; var o := ps.size()
			for j in k:
				for i in k:
					var x := mini(x0 + i * step, n - 1); var z := mini(z0 + j * step, n - 1); ps.append(Vector3((x + .5) * Land.CELL - Land.HALF, L.h[z * n + x], (z + .5) * Land.CELL - Land.HALF))
					pn.append(Vector3(L.h[z * n + maxi(x - 1, 0)] - L.h[z * n + mini(x + 1, n - 1)], 2 * Land.CELL, L.h[maxi(z - 1, 0) * n + x] - L.h[mini(z + 1, n - 1) * n + x]).normalized())
			for j in k - 1: for i in k - 1: var a := o + j * k + i; pi.append_array([a, a + 1, a + k, a + 1, a + k + 1, a + k])
		var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = ps; arr[Mesh.ARRAY_NORMAL] = pn; arr[Mesh.ARRAY_INDEX] = pi; var gm := ArrayMesh.new(); gm.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr); var g := MeshInstance3D.new(); g.mesh = gm; g.material_override = ground; g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(g); squares.append([g, Rect2(gx * 12 - Land.HALF, gz * 12 - Land.HALF, 12, 12)])
	_beyond(); var pl := PlaneMesh.new(); pl.size = Vector2.ONE * EDGE * 2; var w := MeshInstance3D.new(); w.mesh = pl; w.position.y = LEVEL; w.material_override = water; w.layers = 4; w.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(w)
# ---- which land you can see
var squares := []; var clouds: Clouds; var own_img: Image; var own_tex: ImageTexture; var border: MultiMeshInstance3D; var most := 19.0; var seen_box := Rect2(-24, -24, 48, 48)
func _pieces() -> void: # what lies deep under the clouds is not drawn, and the camera stays where there is something to see
	var l := []; for i in 16: if v.mine[i] > 0: l.append(Rect2((i % 4) * 24 - 48, (i / 4) * 24 - 48, 24, 24))
	seen_box = l[0]; for q in l: seen_box = seen_box.merge(q)
	for q in squares: (q[0] as Node3D).visible = l.any(func(a): return a.grow(7).intersects(q[1]))
	for i in 16: own_img.set_pixel(i % 4, i / 4, Color.WHITE if v.mine[i] == 3 else Color.BLACK)
	own_tex.update(own_img); most = 19.0 + minf(7.0, v.pieces() * 1.4); _lane_for = ""; _border()
func _border() -> void: # a golden line round land that you have seen, but that is not yours yet
	if border: border.queue_free(); border = null
	var at_ := []
	for i in 16:
		if v.mine[i] == 0 or v.mine[i] == 3: continue
		var a := Vector2((i % 4) * 24 - 48, (i / 4) * 24 - 48)
		for j in 16: var k := .75 + j * 1.5; at_.append_array([[a + Vector2(k, 0), 0], [a + Vector2(k, 24), 0], [a + Vector2(0, k), 1], [a + Vector2(24, k), 1]])
	at_ = at_.filter(func(q): return v.land.at(v.land.d, q[0].x, q[0].y) > .1); if at_.is_empty(): return
	var bm := CapsuleMesh.new(); bm.radius = .085; bm.height = .95; bm.radial_segments = 8; bm.rings = 2; var g := StandardMaterial3D.new(); g.albedo_color = Color("e8b13c"); g.emission_enabled = true; g.emission = Color("ffb52e"); g.emission_energy_multiplier = .55; bm.material = g; border = many(bm, at_.size(), false, 1)
	for i in at_.size(): border.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.RIGHT, PI / 2) if at_[i][1] else Basis(Vector3.BACK, PI / 2), Vector3(at_[i][0].x, .06, at_[i][0].y)))
func open_land(i: int) -> void: clouds.open(i); _pieces(); goto = Vector3((i % 4) * 24 - 36, 0, (i / 4) * 24 - 36); zoom = minf(most, 17.0)
func _beyond() -> void: # the river flows on and the forest goes on, so you never see the end of the world
	var L := v.land; var n := Land.N; var H := Land.HALF - Land.CELL * .5; var ps := PackedVector3Array(); var pi := PackedInt32Array()
	for side in 4: # a strip along each side, with the same shore as the edge of the land
		var o := ps.size()
		for i in n:
			var a := (i + .5) * Land.CELL - Land.HALF; var x: float = [a, H, a, -H][side]; var z: float = [-H, a, H, a][side]; var h := L.at(L.h, x, z); ps.append(Vector3(x, h, z)); ps.append(Vector3([a, EDGE, a, -EDGE][side], h, [-EDGE, a, EDGE, a][side]))
		for i in n - 1: var q := o + i * 2; pi.append_array([q, q + 1, q + 2, q + 1, q + 3, q + 2] if side in [0, 1] else [q, q + 2, q + 1, q + 1, q + 2, q + 3])
	for c in [Vector2(1, 1), Vector2(-1, 1), Vector2(-1, -1), Vector2(1, -1)]:
		var o := ps.size(); for q in [Vector2(H, H), Vector2(EDGE, H), Vector2(EDGE, EDGE), Vector2(H, EDGE)]: ps.append(Vector3(q.x * c.x, 0, q.y * c.y))
		pi.append_array([o, o + 1, o + 2, o, o + 2, o + 3] if c.x * c.y > 0 else [o, o + 2, o + 1, o, o + 3, o + 2])
	var pn := PackedVector3Array(); pn.resize(ps.size()); pn.fill(Vector3.UP); var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = ps; arr[Mesh.ARRAY_NORMAL] = pn; arr[Mesh.ARRAY_INDEX] = pi
	var gm := ArrayMesh.new(); gm.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr); var g := MeshInstance3D.new(); g.mesh = gm; var m: ShaderMaterial = ground; g.material_override = m; g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(g)
func _plants() -> void: # in squares of 12 by 12, so what is off the screen costs nothing
	var by := {}
	for q in v.land.things: by.get_or_add([q[0], floori(q[1] / 12), floori(q[2] / 12)], []).append(q)
	for k in by:
		var l: Array = by[k]; var node := many(model(k[0]), l.size()); var mm := node.multimesh; squares.append([node, Rect2(k[1] * 12, k[2] * 12, 12, 12)]); var big: bool = k[0].left(4) in TALL
		for i in l.size():
			var q: Array = l[i]; var y := -.082 if k[0] == "lily" else v.land.at(v.land.h, q[1], q[2]); mm.set_instance_transform(i, Transform3D((Basis(Vector3.UP, q[3]) * Basis(Vector3.RIGHT, q[5])).scaled(Vector3.ONE * q[4]), Vector3(q[1], y, q[2])))
			wild.get_or_add(Vector2i(floori(q[1] + Defs.MID), floori(q[2] + Defs.MID)), []).append([mm, i, q[0], q[1] + Defs.MID, q[2] + Defs.MID, .2 if big else .02])
	var gb := {}; var T := v.land.tufts
	for i in T.size() / 4: gb.get_or_add(Vector2i(floori(T[i * 4] / 12), floori(T[i * 4 + 1] / 12)), []).append(i)
	for k in gb:
		var l: Array = gb[k]; var mi := many(model("grass"), l.size(), false, 1); grass_nodes.append(mi); squares.append([mi, Rect2(k.x * 12, k.y * 12, 12, 12)])
		for j in l.size(): var i: int = l[j] * 4; mi.multimesh.set_instance_transform(j, Transform3D(Basis(Vector3.UP, T[i + 2]).scaled(Vector3.ONE * T[i + 3]), Vector3(T[i], v.land.at(v.land.h, T[i], T[i + 1]), T[i + 1]))); tuft.get_or_add(Vector2i(floori(T[i] + Defs.MID), floori(T[i + 1] + Defs.MID)), []).append([mi.multimesh, j, mi.multimesh.get_instance_transform(j)])
func wild_at(x: int, y: int) -> String: # what grows on this tile
	var out := ""
	for q in wild.get(Vector2i(x, y), []):
		var k: String = q[2].left(4)
		if k in ["pine", "oak_", "birc", "blos"]: return "tree"
		if k == "rock": out = "rock"
		elif k != "lily" and out == "": out = "bush"
	return out
func _nature(x: int, y: int) -> void: # take away what grows here
	for j in range(-1, 2):
		for i in range(-1, 2):
			var key := Vector2i(x + i, y + j); if not wild.has(key): continue
			var stay := []
			for q in wild[key]:
				var here: bool = q[3] > x - q[5] and q[3] < x + 1 + q[5] and q[4] > y - q[5] and q[4] < y + 1 + q[5]
				if here: q[0].set_instance_transform(q[1], Transform3D(Basis().scaled(Vector3.ONE * .0001), Vector3(q[3] - Defs.MID, -3, q[4] - Defs.MID)))
				else: stay.append(q)
			wild[key] = stay
	_grass(x, y)
func _grass(x: int, y: int) -> void: # grass comes back when a house or a road goes
	var i := y * Defs.MAP + x; var gone := v.bld[i] != 0 or v.road[i] != 0 or v.canal[i] != 0 or ways != null and ways.on.has(Vector2i(x, y))
	for q in tuft.get(Vector2i(x, y), []): q[0].set_instance_transform(q[1], Transform3D(Basis().scaled(Vector3.ONE * .0001), Vector3(0, -3, 0)) if gone else q[2])
func _hide_all() -> void: for y in Defs.MAP: for x in Defs.MAP: if v.bare[y * Defs.MAP + x]: _nature(x, y)
# ---- roads
func _roads(l: Array, _all := false) -> void:
	var todo := {}
	for q in l: for j in range(-3, 4): for i in range(-3, 4): if Village.inside(q.x + i, q.y + j): todo[q + Vector2i(i, j)] = true
	v.lane(0, 0)
	for q in todo: lanes_img.set_pixel(q.x, q.y, Color8(v.lane(q.x, q.y), 0, 0))
	lanes_tex.update(lanes_img); _avenue()
	for q in todo: _road(q)
	for q in l: _nature(q.x, q.y); if not _all: _puff(spot(q.x + .5, q.y + .5), 2)
	paint_tex.update(paint); if l.any(func(q): return q.y > 127): loft.tex.update(loft.paint)
func _broad_bridge(q: Vector2i) -> bool: # a main street goes on over the canal
	if not v.is_road(q.x, q.y): return false
	return v.lane(q.x - 1, q.y) + v.lane(q.x + 1, q.y) > 0 if Canals.over(v, q.x, q.y) else v.lane(q.x, q.y - 1) + v.lane(q.x, q.y + 1) > 0
func _road(q: Vector2i) -> void:
	var segs := []; var wides := []; var thin := []
	for j in range(-1, 2): for i in range(-1, 2): (wides if v.lane(q.x + i, q.y + j) > 0 or v.is_canal(q.x + i, q.y + j) and _broad_bridge(q + Vector2i(i, j)) else thin).append([Vector2(q.x + i, q.y + j)])
	for j in range(-1, 2):
		for i in range(-1, 2):
			var c := q + Vector2i(i, j); if not v.is_road(c.x, c.y) or v.is_water(c.x, c.y) or v._on_steps.has(c): continue
			var m := Vector2(c) + Vector2(.5, .5); segs.append([m, m])
			for s in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]: if v.is_road(c.x + s.x, c.y + s.y): segs.append([m, m + Vector2(s) * .5])
	var full := []; for c in [q, q + Vector2i(1, 0), q + Vector2i(0, 1), q + Vector2i(1, 1)]: if [Vector2i(0, 0), Vector2i(-1, 0), Vector2i(0, -1), Vector2i(-1, -1)].all(func(s): return v.is_road(c.x + s.x, c.y + s.y) and not v.is_water(c.x + s.x, c.y + s.y)): full.append(Vector2(c)) # four tiles in a block have no hole in the middle
	for y in 6:
		for x in 6:
			var p := Vector2(q) + Vector2(x + .5, y + .5) / 6.0; var d := 1.0; var inside := false
			for w in wides: if p.x > w[0].x and p.x < w[0].x + 1 and p.y > w[0].y and p.y < w[0].y + 1: inside = true
			if not wides.is_empty(): # a wide place is one surface: only its rim has an edge
				var e := 9.0
				for w in (thin if inside else wides): var k: Vector2 = (p - w[0]).clamp(Vector2.ZERO, Vector2.ONE) + w[0]; e = minf(e, p.distance_to(k))
				d = .07 - minf(e, 1.0) if inside else minf(d, e + .07)
			for c in full: d = minf(d, p.distance_to(p.clamp(c - Vector2(.5, .5), c + Vector2(.5, .5))) - .36)
			for s in segs: d = minf(d, p.distance_to(Geometry2D.get_closest_point_to_segment(p, s[0], s[1])) - .36)
			var k := Color(clampf(d * .5 + .5, 0, 1), 0, 0); if q.y < 128: paint.set_pixel(q.x * 6 + x, q.y * 6 + y, k)
			else: loft.paint.set_pixel(q.x * 6 + x, ((q.y & 127) + (Blocks.band(q.y) - 1) * Defs.MAP) * 6 + y, k)
	var need := v.is_road(q.x, q.y) and v.is_water(q.x, q.y); if bridges.has(q): bridges[q].queue_free(); bridges.erase(q)
	if need: var b := MeshInstance3D.new(); b.layers = 3; b.position = spot(q.x + .5, q.y + .5); _dress = age(b.position); b.set_meta("age", _dress); b.mesh = model(look("bridge")); _dress = 0; var ns := v.is_road(q.x, q.y - 1) or v.is_road(q.x, q.y + 1); var we := v.is_road(q.x - 1, q.y) or v.is_road(q.x + 1, q.y); b.rotation.y = PI / 2 if ns and not we else 0.0; stage.add_child(b); bridges[q] = b
func _avenue() -> void: # trees and lamps along a main street, always between two doors
	if avenue: avenue.queue_free()
	avenue = Node3D.new(); stage.add_child(avenue); var trees := [[], [], []]; var posts := [[], [], []]; shine = []; _glass_for = ""
	v.lane(0, 0); var at_ := v._lanes.find(1)
	while at_ >= 0:
		var x := at_ % Defs.MAP; var y := at_ / Defs.MAP; at_ = v._lanes.find(1, at_ + 1)
		for s in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var along := Vector2i(absi(s.y), absi(s.x)); var n := Vector2i(x, y) + along
			if v.is_road(x + s.x, y + s.y) or v.is_road(n.x + s.x, n.y + s.y) or v.lane(n.x, n.y) != 1 or v.soaked(x + s.x, y + s.y): continue
			var p := spot(x + .5, y + .5) + Vector3(s.x * .33 + along.x * .5, 0, s.y * .33 + along.y * .5); var a: int = x if along.x else y
			var up_ := Blocks.level(v, Vector2i(x, y)); if a % 4 == 0: trees[up_].append(p)
			elif a % 4 == 2: posts[up_].append(p); shine.append(p + Vector3(0, .62, 0))
	for q in [["d_streettree", trees[0], 0], ["d_lamp", posts[0], 0], ["d_streettree", trees[1], 1], ["d_lamp", posts[1], 1], ["d_streettree", trees[2], 2], ["d_lamp", posts[2], 2]]:
		if q[1].is_empty(): continue
		var mi := many(model(dressed(q[0], era) if q[0] == "d_lamp" else q[0]), q[1].size()); mi.reparent(avenue); mi.set_meta("lv", q[2])
		for i in q[1].size(): mi.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, i * 2.4), q[1][i]))
# ---- decorations
func height_at(x: float, z: float, up := 0) -> float: # how high a building is here: 0 on the grass, a little on a terrace, a lot in a wall
	var tx := floori(x + Defs.MID); var tz := floori(z + Defs.MID); if not Village.inside(tx, tz): return 0.0
	tz += up * Blocks.PITCH
	var o: Dictionary = v.b.get(v.bld[tz * Defs.MAP + tx], {}); if o.is_empty() or not nodes.has(o.id): return 0.0
	var stand := Transform3D(Basis(Vector3.UP, o.turn * PI / 2), middle(o)); var high := 0.0
	for m in nodes[o.id].get_children():
		if not m is MeshInstance3D: continue
		var inv: Transform3D = (stand * m.transform).affine_inverse(); var a := inv * Vector3(x, Blocks.high(up) + 6, z); var d := inv.basis * Vector3(0, -1, 0)
		if not _solid.has(m.mesh): _solid[m.mesh] = m.mesh.generate_triangle_mesh()
		var hit: Dictionary = _solid[m.mesh].intersect_ray(a, d); if not hit.is_empty(): high = maxf(high, hit.position.y)
	return high
func long(k: String) -> Vector3: # long pieces are stretched a little, so they meet on the small grid
	return Vector3(Defs.LINES[k] / (2 * Defs.DECO[k].long), 1, 1) if Defs.LINES.has(k) else Vector3.ONE
func deco_ok(d: Dictionary) -> bool: return v.deco_fits(d) and height_at(d.x, d.z, int(d.get("up", 0))) < .2
func _deco(d: Dictionary, there: bool, fresh: bool) -> void:
	if trinkets.has(d.id): trinkets[d.id].queue_free(); trinkets.erase(d.id)
	if not there: _puff(Vector3(d.x, Blocks.high(int(d.get("up", 0))), d.z), 3); return
	var m := MeshInstance3D.new(); m.mesh = model("d_" + d.type); m.layers = 3; m.position = Vector3(d.x, Blocks.high(int(d.get("up", 0))) + height_at(d.x, d.z, int(d.get("up", 0))), d.z); m.rotation.y = d.rot; m.scale = long(d.type); stage.add_child(m); trinkets[d.id] = m
	if fresh: var y := m.position.y; m.position.y = y + .3; var w := m.create_tween(); w.tween_property(m, "position:y", y, .13).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD); w.tween_callback(func(): _puff(Vector3(d.x, Blocks.high(int(d.get("up", 0))), d.z), 3); landed.emit(.2)); w.tween_property(m, "scale", Vector3(1.08, .86, 1.08) * long(d.type), .05); w.tween_property(m, "scale", long(d.type), .25).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
func sweep(l: Array) -> int: # after something was built or moved here: what is inside a wall now goes back to the player
	var n := 0
	for d in v.deco.values():
		if not Village.deco_tile(d) in l: continue
		var h := height_at(d.x, d.z, int(d.get("up", 0)))
		if h >= .2: v.take_deco(d.id); n += 1
		elif trinkets.has(d.id): trinkets[d.id].position.y = Blocks.high(int(d.get("up", 0))) + h
	return n
func pick_deco(screen: Vector2) -> int: # the decoration under the mouse, or 0
	var from := cam.project_ray_origin(screen); var ray := cam.project_ray_normal(screen); var near := INF; var best := 0
	for id in trinkets:
		var m: MeshInstance3D = trinkets[id]; var inv := m.global_transform.affine_inverse(); var a := inv * from; var b := inv.basis * ray; if m.mesh.get_aabb().grow(.05).intersects_ray(a, b) == null: continue
		var d: float = (inv.basis.inverse() * ((m.mesh.get_aabb().grow(.05).intersects_ray(a, b) as Vector3) - a)).length(); if d < near: near = d; best = id
	deco_far = near; return best
var deco_far := INF; var pick_far := INF # how far away the last things were that you pointed at
func show_hand(d: Dictionary, good: bool, dt: float) -> void: # the small thing in your hand
	if hand_type != d.type:
		if hand: hand.queue_free()
		var m := MeshInstance3D.new(); m.mesh = model("d_" + d.type); m.layers = 3; stage.add_child(m); hand = m; hand.scale = long(d.type); hand_type = d.type; hand.position = Vector3(d.x, .3, d.z); hand.rotation.y = d.rot
	var to := Vector3(d.x, Blocks.high(int(d.get("up", 0))) + (minf(height_at(d.x, d.z, int(d.get("up", 0))), .2) if good else 0.0) + .13 + .015 * sin(t * 3), d.z); hand.position = hand.position.lerp(to, 1 - exp(-dt * 26)); hand.rotation.y = lerp_angle(hand.rotation.y, d.rot, 1 - exp(-dt * 18)); (hand as MeshInstance3D).set_instance_shader_parameter("tint", Color(.75, 1, .6, .06) if good else Color(1, .25, .15, .5))
	_where(d, good); var id: int = d.get("id", 0); if id != hidden_deco: _unhide(); hidden_deco = id; if trinkets.has(id): trinkets[id].visible = false
func _where(d: Dictionary, good: bool) -> void: # the place where it will land, on its own small grid
	if spot_mark == null:
		var pm := PlaneMesh.new(); pm.size = Vector2(3.5, 3.5); var sm := ShaderMaterial.new(); sm.shader = load("res://shaders/landing.gdshader"); sm.render_priority = 2; pm.material = sm; spot_mark = MeshInstance3D.new(); spot_mark.mesh = pm; spot_mark.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(spot_mark)
	var box: AABB = model("d_" + d.type).get_aabb(); var h := Vector2(box.size.x * long(d.type).x, box.size.z) * .5 + Vector2(.05, .05); if absf(sin(d.rot)) > .7: h = Vector2(h.y, h.x)
	spot_mark.position = Vector3(d.x, Blocks.high(int(d.get("up", 0))) + .035, d.z); var sm2: ShaderMaterial = spot_mark.mesh.material; sm2.set_shader_parameter("half_box", h.clamp(Vector2(.1, .1), Vector2(1.2, 1.2))); sm2.set_shader_parameter("colour", Color(.62, .98, .42) if good else Color(1, .36, .24)); sm2.set_shader_parameter("middle", Vector2(d.x, d.z))
var spot_mark: MeshInstance3D
func _unhide() -> void: if trinkets.has(hidden_deco): trinkets[hidden_deco].visible = true
func drop_hand() -> void:
	_unhide(); hidden_deco = 0; hand_type = ""
	if spot_mark: spot_mark.queue_free(); spot_mark = null
	if hand: hand.queue_free(); hand = null
# ---- an evening on the square
func _feast(n: Array) -> void:
	var up := 0; var set_ := 0; feast_spots = []; var friends_ := folk_kinds()
	if v.feast.get("on", false):
		var l: Array = _feast_tiles(); var c := Vector3.ZERO
		for q in l: c += spot(q.x + .5, q.y + .5) / l.size()
		var k: String = v.feast.kind; var come := smoothstep(.69, .72, v.clock) * (1 - smoothstep(.885, .90, v.clock)); var many_ := mini(mini(int(l.size() * 2.2), 90), ceili(v.pop * .7)); feast_spots = [c + Vector3(-.8, .8, -.8), c + Vector3(.9, .8, .7), c + Vector3(.8, .8, -.9)]
		if k == "harvest": for q in l: if (q.x + q.y) % 3 == 0 and set_ < 12: tables.set_instance_transform(set_, Transform3D(Basis(Vector3.UP, (q.x % 2) * .3).scaled(Vector3.ONE * maxf(come, .01)), spot(q.x + .5, q.y + .5))); set_ += 1
		for i in many_:
			var q: Vector2i = l[(i * 7) % l.size()]; var p := spot(q.x + .5 + .3 * sin(i * 2.4), q.y + .5 + .3 * cos(i * 3.1)); var yaw_ := atan2(c.x - p.x, c.z - p.z) + sin(t * .7 + i) * .5; var beat := t * 5.6 + i * 1.3
			if k == "dance" and i % 3 != 0 and l.size() >= 9: var ring := .75 + .42 * (i % 2); var a := t * (.5 if i % 2 else -.42) + i * TAU / many_ * 1.5; p = c + Vector3(cos(a) * ring, 0, sin(a) * ring); yaw_ = -a + (0.0 if i % 2 else PI)
			var kind: int = friends_[i % friends_.size()] if i % 5 == 4 and not friends_.is_empty() else i % 8; if n[kind] >= 40 or _blocked(p): continue
			crowd[kind].set_instance_transform(n[kind], Transform3D((Basis(Vector3.UP, yaw_) * Basis(Vector3.BACK, sin(beat) * .12)).scaled(Vector3.ONE * maxf(come * (1.0 if i % 6 else .7), .001)), p + Vector3(0, absf(sin(beat)) * (.06 if k == "dance" else .035), 0))); n[kind] += 1
		up = 48 if k == "lanterns" else 14
		for i in up: var f := fmod(t * .035 + i * .137, 1.0); var q: Vector2i = l[(i * 5) % l.size()]; sky_lights.set_instance_transform(i, Transform3D(Basis(Vector3.UP, i).scaled(Vector3.ONE * maxf(.01, 1.7 * smoothstep(0, .06, f) * (1 - smoothstep(.85, 1, f)) * come)), spot(q.x + .5, q.y + .5) + Vector3(sin(t * .3 + i) * .4 + f * 1.6, .4 + f * 7.5, cos(t * .25 + i * 2) * .4 - f * 1.1)))
	sky_lights.visible_instance_count = up; tables.visible_instance_count = set_
var feast_spots := []; var _feast_l := []; var _feast_for := Vector3i(-1, -1, -1)
func _feast_tiles() -> Array:
	var key := Vector3i(v.feast.x, v.feast.y, v.road_count()); if key != _feast_for: _feast_for = key; _feast_l = v.square_at(Vector2i(v.feast.x, v.feast.y)); if _feast_l.is_empty(): _feast_l = [Vector2i(v.feast.x, v.feast.y)]
	return _feast_l
var petals: MultiMesh; var falling: MeshInstance3D
func folk_kinds() -> Array: # who of the neighbours lives here
	var l := []
	for k in v.folk: if v.folk[k].step == 3: l += Defs.FOLKS[k].kinds
	return l
var _near_deco := []; var _near_when := -9.0
func _blocked(p: Vector3) -> bool: # nobody stands inside a statue
	if t - _near_when > .5 or t < _near_when: _near_when = t; var l := _feast_tiles(); _near_deco = v.deco.values().filter(func(d): return l.any(func(q): return absf(q.x - Defs.MID + .5 - d.x) < 1.2 and absf(q.y - Defs.MID + .5 - d.z) < 1.2))
	for d in _near_deco: if absf(d.x - p.x) + absf(d.z - p.z) < (.62 if Defs.DECO[d.type].get("big", false) else .2): return true
	return false
# ---- buildings
func _spin(o: Dictionary) -> void: # without a road everything stands still, nearly
	var n: Node3D = nodes[o.id]; var k: float = t * (1.0 if v.active(o) else .08) + o.id
	for i in TURNS[o.type].size(): var q: Array = TURNS[o.type][i]; n.get_node("part%d" % i).basis = Basis(q[2], k * q[3])
	if n.has_node("seat0"): var q: Array = TURNS[o.type][1]; for i in 8: var a: float = i * TAU / 8 - k * q[3]; n.get_node("seat%d" % i).position = q[1] + Vector3(cos(a), sin(a), 0) * .56 # the seats always hang straight down
func weight(o: Dictionary) -> float: return minf(1.0, .35 + .06 * Homes.many(o) * o.lv) if o.type == "house" else WEIGHT.get(o.type, .5)
func _mi(k: String, up: Node3D, o := {}) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = model(look(k)); m.layers = 3; up.add_child(m)
	if o.has("shape"): var c: Color = ROOFS[o.var % ROOFS.size()]; m.set_instance_shader_parameter("paint", Vector4(c.r, c.g, c.b, SHUTTERS[o.var % ROOFS.size()]))
	return m
func home_offset(o: Dictionary) -> Vector3: # from the middle of its ground to the first square of the model, before turning
	var c := Homes.corner(o.shape, o.turn); return Basis(Vector3.UP, -o.turn * PI / 2) * (spot(o.x + .5 - c.x, o.y + .5 - c.y) - middle(o))
func fill(n: Node3D, o: Dictionary) -> void: # puts the models of this building under a node that stands in the middle of its ground
	n.rotation.y = o.turn * PI / 2; var turn := Basis(Vector3.UP, n.rotation.y); var c := middle(o); var smoke := []; _dress = age(c); n.set_meta("glass", false); _filled += 1
	if Blocks.parts(o):
		n.rotation.y = 0; var h := Mason.house(v, o, maxi(_dress, 1)); var m := MeshInstance3D.new(); m.mesh = h.mesh; m.layers = 3; if h.mesh.get_surface_count(): m.material_override = clay
		n.add_child(m); m.name = "home"; var r_: Color = ROOFS[o.var % ROOFS.size()]; m.set_instance_shader_parameter("paint", Vector4(r_.r, r_.g, r_.b, SHUTTERS[o.var % ROOFS.size()])); smoke = h.smoke.map(func(p): return c + p); n.set_meta("lamp", c + h.lamp)
	elif o.type == "house":
		var off := home_offset(o); var m := _mi("home_%s_%d" % [o.shape, o.lv], n, o); m.position = off; m.name = "home"
		if o.garden: var g := _mi("home_%s_garden" % o.shape, n); g.position = off; g.name = "garden"
		var f := Homes.info("%s_%d" % [o.shape, o.lv]); for p in Homes.smoke("%s_%d" % [o.shape, o.lv], _dress > 0): smoke.append(c + turn * (off + Vector3(p[0], p[2], -p[1])))
		var d := Vector3([0, 1, 0, -1][int(f.door[2])], 0, [1, 0, -1, 0][int(f.door[2])]); n.set_meta("lamp", c + turn * (off + Vector3(f.door[0], .44, -f.door[1]) + d * .62))
	else:
		_mi("%s_%d" % [o.type, o.lv], n)
		if SAILS.has(o.type): var s := _mi("sails", n); s.position = SAILS[o.type]; s.name = "sails"
		if TURNS.has(o.type):
			for i in TURNS[o.type].size(): var q: Array = TURNS[o.type][i]; var s := _mi(q[0], n); s.position = q[1]; s.name = "part%d" % i
			if o.type == "fairground": for i in 8: var s := _mi("p_seat_%d" % (i % 4), n); s.name = "seat%d" % i
		if SMOKE.has(o.type): smoke.append(c + turn * SMOKE[o.type])
		if _facts.is_empty(): _facts = JSON.parse_string(FileAccess.get_file_as_string("res://models/recipes.json"))
		var fact: Dictionary = _facts.get(o.type, _facts.get("%s_%d" % [o.type, o.lv], {}))
		if _dress: if _stone_facts.is_empty(): _stone_facts = JSON.parse_string(FileAccess.get_file_as_string("res://models/royal/recipes.json")); _stone_facts.merge(JSON.parse_string(FileAccess.get_file_as_string("res://models/empire/new.json")))
		if _dress: fact = _stone_facts.get("%s_%d" % [o.type, o.lv], {})
		if not fact.is_empty():
			for p in fact.smoke: smoke.append(c + turn * Vector3(p[0], p[2], -p[1]))
		if o.type == "find_oak": var s := _mi("oak_swing", n); s.position = Vector3(.95, 1.75, .38); s.name = "swing"
		if o.type == "find_balloon": var s := _mi("balloon_air", n); s.name = "air"
		if o.type == "find_ponies" and o.lv > 1: for i in 4: var s := _mi("pony_%d" % (i % 3), n); s.name = "pony%d" % i; s.position = Places.HERD[i]; s.rotation.y = i * 1.9; s.scale = Vector3.ONE * (.8 if i == 2 else 1.0)
		if o.type == "find_spring": for q in [Vector3(-.3, .16, .1), Vector3(.2, .16, -.2), Vector3(.98, .12, -.72)]: smoke.append(c + turn * q)
		var f: Dictionary = Defs.B[o.type]; n.set_meta("lamp", c + turn * (Places.LAMP.get(o.type.substr(5), Vector3.ZERO) if f.cat == "land" else Vector3(.42, .5, 0) if o.type == "bench" else Vector3(-.3 * (f.w - 1), .42, f.d * .5 + .12)))
	n.set_meta("age", 9 if Defs.B[o.type].cat in ["land", "wonder", "start"] else _dress); _dress = 0; n.set_meta("smoke", smoke); n.set_meta("lv", o.lv); n.set_meta("garden", o.get("garden", false))
func _add(o: Dictionary, fresh: bool, from := HOVER) -> void:
	var n := Node3D.new(); n.position = middle(o); stage.add_child(n); nodes[o.id] = n; fill(n, o)
	for q in v.ground(o): _nature(q.x, q.y)
	if fresh: _drop(n, o, from)
func _drop(n: Node3D, o: Dictionary, from: float) -> void: # it falls in one go, and hits the ground
	var low := middle(o).y; n.position.y = low + from; n.scale = Vector3.ONE; var w := n.create_tween(); w.tween_property(n, "position:y", low, .10 + from * .16).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD); w.tween_callback(_hit.bind(n, o))
func _hit(n: Node3D, o: Dictionary) -> void:
	var k := weight(o); var c := middle(o); _bump = Vector4(c.x, c.z, 0, k if c.y < .1 else 0.0); _shake = maxf(_shake, k * k * .055); landed.emit(k)
	var w := n.create_tween(); w.tween_property(n, "scale", Vector3(1 + .07 * k, 1 - .16 * k, 1 + .07 * k), .05); w.tween_property(n, "scale", Vector3(1 - .025 * k, 1 + .06 * k, 1 - .025 * k), .10).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD); w.tween_property(n, "scale", Vector3.ONE, .30).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	for q in Village.around(v.ground(o)): if randf() < .35 + k * .6: _puff(spot(q.x + .5, q.y + .5).lerp(c, .28), 1 + int(k * 2.2))
var loft: Loft
func _raised(o: Dictionary, quiet := false) -> void: # a house of any shape has changed
	if not nodes.has(o.id): return
	var n: Node3D = nodes[o.id]; for m in n.get_children(): n.remove_child(m); m.queue_free()
	n.position = middle(o); fill(n, o); for q in v.ground(o): _nature(q.x, q.y)
	if quiet: var u := Blocks.unit(o, o.todo.n - 1); _puff(spot(u[0].x + .5, u[0].y + .5) + Vector3(0, Mason.top(u[1]), 0), 2)
	elif not o.has("todo"): _pop(n); for q in v.ground(o): if randf() < .4: _puff(spot(q.x + .5, q.y + .5), 2)
func _new_doors(l: Array) -> void: # a new street beside a house of parts: its doors look at it
	var ids := {}; for q in l: for s in Blocks.N4: if Village.inside(q.x + s.x, q.y + s.y): ids[v.bld[Blocks.at(q + s)]] = true
	for i in ids:
		var o: Dictionary = v.b.get(i, {}); if o.is_empty() or not Blocks.parts(o) or not nodes.has(i): continue
		var n: Node3D = nodes[i]; for m in n.get_children(): n.remove_child(m); m.queue_free()
		fill(n, o)
func _planned(o: Dictionary) -> void:
	if nodes.has(o.id): _raised(o)
	else: _add(o, false)
func _pop(n: Node3D) -> void: n.scale = Vector3(1.05, .82, 1.05); var w := n.create_tween(); w.tween_property(n, "scale", Vector3.ONE, .45).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_ELASTIC)
func _part(o: Dictionary) -> void: # something was added to it, or taken off
	var n: Node3D = nodes[o.id]; var was: int = n.get_meta("lv"); var green: bool = n.get_meta("garden")
	if o.type == "hall" or Defs.B[o.type].cat == "wonder": # the old hall goes up in dust, and the new one falls into its place
		for m in n.get_children(): n.remove_child(m); m.queue_free()
		fill(n, o); _puff(middle(o), 16); _drop(n, o, HOVER * 1.6); return
	if Defs.B[o.type].cat == "land": # you have helped: the ivy is off, the water is warm, the ponies are home, the giant is awake
		for m in n.get_children(): n.remove_child(m); m.queue_free()
		fill(n, o); for i in 5: _puff(middle(o) + Vector3(cos(i * 1.26), 0, sin(i * 1.26)) * .95, 4)
		var w := n.create_tween(); n.scale = Vector3(1.04, .90, 1.04); w.tween_property(n, "scale", Vector3.ONE, .7).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_ELASTIC); return
	if o.type == "house": # only homes grow
		for m in n.get_children(): n.remove_child(m); m.queue_free()
		fill(n, o)
		for q in v.ground(o): _nature(q.x, q.y)
		if o.lv > was: # the new story hangs in the air, falls, and the whole house feels it
			var m: MeshInstance3D = n.get_node("home"); var cut: float = .1 + .54 + .45 * (o.lv - 2) - .015; m.set_instance_shader_parameter("grow", Vector4(cut, .8, 0, 0)); var w := m.create_tween(); w.tween_method(func(h: float): m.set_instance_shader_parameter("grow", Vector4(cut, h, 0, 0)), .8, 0.0, .24).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD); w.tween_callback(_hit.bind(n, o))
		elif o.garden and not green:
			var g: Node3D = n.get_node("garden"); g.scale = Vector3(1, .02, 1); g.create_tween().tween_property(g, "scale", Vector3.ONE, .6).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_ELASTIC)
			for q in v.garden_tiles(o): _puff(spot(q.x + .5, q.y + .5), 5)
		else: _pop(n); _puff(middle(o), 8)
		return
func _gone(o: Dictionary) -> void:
	nodes[o.id].queue_free(); nodes.erase(o.id); _puff(middle(o), 12)
	for q in v.ground(o): _grass(q.x, q.y)
func _moved(o: Dictionary, before: Array) -> void:
	for q in before: _grass(q.x, q.y)
	var n: Node3D = nodes[o.id]; for m in n.get_children(): n.remove_child(m); m.queue_free()
	n.position = middle(o); fill(n, o); n.visible = true; _hidden.erase(o.id); _drop(n, o, HOVER)
	for q in v.ground(o): _nature(q.x, q.y)
func _joined(o: Dictionary, gone: Array) -> void: # the old houses are gone, one home falls into their place
	for a in gone:
		nodes[a.id].queue_free(); nodes.erase(a.id); _hidden.erase(a.id)
		for q in v.ground(a): _grass(q.x, q.y)
	_add(o, true, .2)
func show_ghost(o: Dictionary, good: bool, dt := .016, melt := false, hide := []) -> void: # what you hold floats, leans when you move it, and melts into a home beside it
	var key: String = "%s%d%d%s%s" % [o.type, o.lv, o.var, o.get("shape", ""), o.get("garden", false)]
	if hide != _hidden:
		for i in _hidden: if not i in hide and nodes.has(i): nodes[i].visible = true
		for i in hide: if nodes.has(i): nodes[i].visible = false
		_hidden = hide.duplicate()
	var to := middle(o) + Vector3(0, (.10 + .015 * sin(t * 4.5)) if melt else (HOVER + .035 * sin(t * 2.7)), 0)
	if ghost_type != key or (melt and ghost.has_meta("melt") and ghost.get_meta("melt") != o.turn):
		var from := ghost.position if ghost else to - Vector3(0, .3, 0); var yaw: float = ghost.rotation.y if ghost else o.turn * PI / 2
		if ghost: ghost.queue_free()
		ghost_type = key; ghost = Node3D.new(); stage.add_child(ghost); fill(ghost, o); ghost.position = to if melt else from; ghost.rotation = Vector3(0, o.turn * PI / 2 if melt else yaw, 0); _was = ghost.position
		if melt: ghost.set_meta("melt", o.turn); ghost.scale = Vector3(1.08, .86, 1.08)
	var k := 1 - exp(-dt * 24); ghost.position = ghost.position.lerp(to, k); ghost.scale = ghost.scale.lerp(Vector3.ONE * (1 + (.008 * sin(t * 4.5) if melt else 0.0)), 1 - exp(-dt * 9)); var speed := (ghost.position - _was) / maxf(dt, .001); _was = ghost.position; speed.y = 0
	_lean = _lean.lerp((speed * .045).limit_length(.24) if not melt else Vector3.ZERO, 1 - exp(-dt * 9)); var yaw2 := lerp_angle(ghost.rotation.y, o.turn * PI / 2, 1 - exp(-dt * 18)); ghost.basis = Basis(Vector3.RIGHT, _lean.z) * Basis(Vector3.BACK, -_lean.x) * Basis(Vector3.UP, yaw2).scaled(ghost.scale)
	for m in ghost.get_children(): m.set_instance_shader_parameter("tint", (Color(1, .95, .7, .10 + .05 * sin(t * 4.5)) if melt else Color(.75, 1, .6, .05)) if good else Color(1, .25, .15, .5))
func hide_ghost() -> void:
	for i in _hidden: if nodes.has(i): nodes[i].visible = true; _pop(nodes[i])
	_hidden = []; _lean = Vector3.ZERO
	if ghost: ghost.queue_free(); ghost = null; ghost_type = ""
func let_go() -> void: # it was placed: the real one takes over from the one in the hand
	for i in _hidden: if nodes.has(i): nodes[i].visible = true
	_hidden = []; _lean = Vector3.ZERO
	if ghost: ghost.queue_free(); ghost = null; ghost_type = ""
func mark(l: Dictionary) -> void: # tile -> colour
	marks.fill(Color(0, 0, 0, 0))
	for q in l: if Village.inside(q.x, q.y): marks.set_pixel(q.x, q.y, l[q])
	marks_tex.update(marks)
# ---- what you do with your own hands: seeds, trees, rocks, a boat, holes and little flags
var works := {}; var tool: Node3D; var tool_type := ""; var held_wind := -1.0; var _spin_ := 0.0; var _leaf_t := 0.0; var leaves: CPUParticles3D
func show_works() -> void: # everything that stands on the map for an effort
	var want := {}
	for t in v.tasks:
		if not Efforts.open(v, t): continue
		var e: Dictionary = Efforts.ALL[t]; var q: Dictionary = v.tasks[t]
		for s in q.spots:
			var full: bool = s[2] >= e.hits; var k: String = {"flowers": "e_seeds" if not full else "", "shore": "e_boat" if not full else "", "river": "e_post" if full else ""}.get(e.at, ""); if t.begins_with("find_"): k = {"find_glow": "e_glow", "find_ponies": "pony_%d" % (s[0] % 3)}.get(t, "") if not full else ""; if k != "": want["%s %d %d" % [k, s[0], s[1]]] = [k, s[0], s[1], 0.0]
		for f in q.finds:
			if e.field == "bloom" and f[2] < Efforts.enough(v, t): continue
			var k := "e_hive" if e.field == "bloom" else "e_pole" if e.field == "wind" else ("e_spring" if f[2] >= Efforts.enough(v, t) else "e_hole"); want["%s %d %d" % [k, f[0], f[1]]] = [k, f[0], f[1], f[2]]
	for k in works.keys(): if not want.has(k): var n: Node3D = works[k]; works.erase(k); var w := n.create_tween(); w.tween_interval(2.5 if k.begins_with("e_p") or k.begins_with("e_s") else .05); w.tween_property(n, "scale", Vector3.ONE * .01, .35).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_BACK); w.tween_callback(n.queue_free)
	for k in want:
		if works.has(k): continue
		var q: Array = want[k]; var n := Node3D.new(); stage.add_child(n); n.position = spot(q[1] + .5, q[2] + .5); n.rotation.y = float((q[1] * 7 + q[2] * 3) % 6); works[k] = n; var mi := _mi(q[0], n)
		if q[0] == "e_post": n.position.y = -.28
		if q[0] == "e_pole": n.rotation.y = 0; var c := _mi("e_cloth", n); c.name = "cloth"; c.position = Vector3(0, .58, 0); n.set_meta("wind", q[3])
		mi.name = "it"; _pop(n)
var scout_fig: Node3D; var places: Places
func edge_of(i: int) -> Array: # from which place on your land a scout walks in there: [on your side, under the clouds]
	for j in Village.beside(i): if v.mine[j] == 3: var a := Vector2((j % 4) * 24 - 36, (j / 4) * 24 - 36); var b := Vector2((i % 4) * 24 - 36, (i / 4) * 24 - 36); return [a.lerp(b, .30), a.lerp(b, .72)]
	return [Vector2.ZERO, Vector2.ZERO]
func _scout_walk() -> void: # you see the scout go in, and come out again
	if v.scout.is_empty():
		if scout_fig: scout_fig.queue_free(); scout_fig = null
		return
	if scout_fig == null: scout_fig = Node3D.new(); stage.add_child(scout_fig); _mi("folk_3", scout_fig); scout_fig.scale = Vector3.ONE * 1.25
	var e := edge_of(v.scout.to); var f := clampf((v.played - v.scout.from) / (v.scout.back - v.scout.from), 0, 1); var there := f < .5; var k := smoothstep(0.0, .30, f) if there else 1 - smoothstep(.70, 1.0, f); var p: Vector2 = e[0].lerp(e[1], k); var way: Vector2 = (e[1] - e[0]) * (1.0 if there else -1.0)
	scout_fig.position = Vector3(p.x, .02 + absf(sin(v.played * 9)) * .05, p.y); scout_fig.rotation.y = atan2(way.x, way.y)
func stone_at(i: int) -> Vector3: var o := v.the("find_stones"); var a := TAU * i / 7.0 + .25; return middle(o) + Vector3(cos(a), 0, -sin(a)) if not o.is_empty() else Vector3.ZERO
func ring_stone(i: int) -> void: # it glows for a moment
	var l := OmniLight3D.new(); l.light_color = Color(1, .82, .45); l.omni_range = 1.6; l.position = stone_at(i) + Vector3(0, .7, 0) + (cam.position - at).normalized() * .5; l.light_energy = 0; stage.add_child(l); var w := l.create_tween(); w.tween_property(l, "light_energy", 3.2, .08); w.tween_property(l, "light_energy", 0.0, .6); w.tween_callback(l.queue_free); _puff(stone_at(i) + Vector3(0, .2, 0), 2)
func _flags() -> void:
	for k in works: if k.begins_with("pony"): var a: float = t * .9 + k.hash() % 7; works[k].get_node("it").rotation = Vector3(maxf(0, sin(a)) * .10, sin(a * .31) * 1.2, 0); works[k].get_node("it").position.y = absf(sin(a * 4)) * .03 * float(sin(a * .5) > .6) # they graze, and hop
	for k in works: if works[k].has_meta("wind"): var w: float = works[k].get_meta("wind"); var c: Node3D = works[k].get_node("cloth"); c.rotation = Vector3(.12 * w * sin(t * 9.0 * w + 1), .5 + (.10 + .30 * w) * sin(t * (1.5 + 9.0 * w)), -.9 * (1 - w) + .12 * w * sin(t * 12.0 * w)); c.scale.x = .8 + .3 * w
func _worked(k: String, q: Vector2i, last: bool) -> void:
	var e: Dictionary = Efforts.ALL[k]; var p := spot(q.x + .5, q.y + .5)
	if e.get("at", "") in ["tree", "rock"]: _hit_wild(q, last, e.at == "tree")
	elif last and e.get("at", "") == "flowers": _nature(q.x, q.y)
	_puff(p, 3 if last else 2); if last: _bump = Vector4(p.x, p.z, 0.0, .5)
	show_works(); var id := "%s %d %d" % [{"shore": "e_boat", "river": "e_post"}.get(e.get("at", ""), ""), q.x, q.y]; if works.has(id): _pop(works[id])
func _hit_wild(q: Vector2i, last: bool, tree: bool) -> void: # it shakes, and in the end the tree falls over
	for w in wild.get(q, []):
		var kind: String = w[2].left(4); if not (kind in ["pine", "oak_", "birc", "blos"] if tree else kind in ["rock", "ston"]): continue
		if w.size() < 7: w.append(w[0].get_instance_transform(w[1]))
		var base: Transform3D = w[6]; var axis := Vector3(cos(w[1] * 2.4), 0, sin(w[1] * 2.4)); var mm: MultiMesh = w[0]; var i: int = w[1]; var tw := create_tween()
		var falls := last and tree; tw.tween_method(_tilt.bind(mm, i, base, axis, falls), 0.0, 1.0, .75 if falls else .5).set_ease(Tween.EASE_IN if falls else Tween.EASE_IN_OUT).set_trans(Tween.TRANS_QUAD if falls else Tween.TRANS_LINEAR)
	if last: get_tree().create_timer(.85 if tree else .12).timeout.connect(func(): if v and v.bare[q.y * Defs.MAP + q.x]: _nature(q.x, q.y); _puff(spot(q.x + .5, q.y + .5), 5))
func _tilt(x: float, mm: MultiMesh, i: int, base: Transform3D, axis: Vector3, falls: bool) -> void: mm.set_instance_transform(i, Transform3D(Basis(axis, x * 1.5 if falls else .13 * sin(x * 22) * (1 - x)) * base.basis, base.origin))
func show_tool(k: String, p: Vector3, power: float, dt: float, to := Vector2.INF) -> void: # the pinwheel: the faster it turns, the windier it is
	if tool_type != k:
		drop_tool(); tool_type = k; tool = Node3D.new(); stage.add_child(tool); tool.position = p + Vector3(0, .3, 0); _mi("e_pin", tool); var b := _mi("e_blades", tool); b.name = "blades"; b.position = Vector3(0, .6, .05); tool.scale = Vector3.ONE * 1.5
		leaves = CPUParticles3D.new(); var q := QuadMesh.new(); q.size = Vector2(.09, .05); var m := StandardMaterial3D.new(); m.albedo_color = Color(.62, .84, .36); m.cull_mode = BaseMaterial3D.CULL_DISABLED; q.material = m; leaves.mesh = q; leaves.amount = 34; leaves.lifetime = 1.5; leaves.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; leaves.emission_box_extents = Vector3(1.1, .45, 1.1); leaves.gravity = Vector3(0, -.25, 0); leaves.spread = 12; leaves.angular_velocity_min = -300; leaves.angular_velocity_max = 300; leaves.scale_amount_min = .6; leaves.scale_amount_max = 1.2; leaves.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; leaves.local_coords = false; tool.add_child(leaves); leaves.position.y = .4
	tool.position = tool.position.lerp(p + Vector3(0, .12 + .02 * sin(t * 3), 0), 1 - exp(-dt * 20)); tool.rotation.y = lerp_angle(tool.rotation.y, yaw + PI / 4, 1 - exp(-dt * 8)); tool.rotation.z = .05 * power * sin(t * 7)
	_spin_ = lerpf(_spin_, power * power * 17.0 + .15, 1 - exp(-dt * 3)); tool.get_node("blades").rotate_object_local(Vector3.BACK, -_spin_ * dt)
	var way := Vector3(1, .06, .35) if not to.is_finite() else (spot(to.x, to.y) - p).normalized() + Vector3(0, .06, 0); leaves.direction = way; leaves.initial_velocity_min = .5 + 2.0 * power if not to.is_finite() else 2.2; leaves.initial_velocity_max = .8 + 3.6 * power if not to.is_finite() else 3.0; leaves.emitting = power > .3 or to.is_finite()
func drop_tool() -> void:
	if tool: tool.queue_free()
	tool = null; tool_type = ""; leaves = null
# ---- every frame
func cloudy(q: Vector2i) -> bool: return v.mine[Land.piece(q.x, q.y)] == 0 if Village.inside(q.x, q.y) else maxi(absi(q.x - 48), absi(q.y - 48)) > 49 # over the clouds, those behind the last land too
var only := -1 # how high you look: 0 only the grass, 1 the first floors too, -1 everything. What lies above turns into glass, and the mouse goes through it
var tunnels := false; var glassy: ShaderMaterial; var _filled := 0; var _glass_for := ""
func in_glass(o: Dictionary) -> bool: return only >= 0 and v.lofts > 0 and Blocks.level_of(v, o) > only or tunnels and (not o.get("arch", []).is_empty() or into.has(o.id))
var into := {} # houses your line goes through right now
func _glass() -> void:
	var key := "%d %s %d %d %s" % [only, tunnels, _filled, v.lofts, into.keys()]; if key == _glass_for: return
	_glass_for = key; if glassy == null: glassy = ShaderMaterial.new(); glassy.shader = load("res://shaders/see.gdshader")
	for id in nodes: if v.b.has(id): var on := in_glass(v.b[id]); if on != nodes[id].get_meta("glass", false): nodes[id].set_meta("glass", on); _to_glass(nodes[id], on)
	for id in trinkets: if v.deco.has(id): trinkets[id].visible = id != hidden_deco and not _too_high(Village.deco_tile(v.deco[id]))
	if avenue: for m in avenue.get_children(): m.visible = only < 0 or m.get_meta("lv", 0) <= only
	if loft: loft.glass()
	if ways: ways.see()
func _to_glass(n: Node, on: bool) -> void:
	for m in n.find_children("*", "MeshInstance3D", true, false):
		if on: m.set_meta("was", m.material_override); m.material_override = glassy; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		else: m.material_override = m.get_meta("was", null); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
func _too_high(q: Vector2i) -> bool: return only >= 0 and q.y > 127 and Village.inside(q.x, q.y) and v.stone[Blocks.at(q)] > only
func tile_on(screen: Vector2, b: int) -> Vector2i: var p := plane_at(screen, b); return Vector2i(floori(p.x + Defs.MID), floori(p.z + Defs.MID) + b * 128)
var _line: MeshInstance3D
func plumb(p: Vector3) -> void: # a thin line from what you hold down to the ground
	if _line == null: _line = MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(.035, 1, .035); var lm := StandardMaterial3D.new(); lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; lm.albedo_color = Color(1, .87, .45); lm.no_depth_test = true; lm.render_priority = 3; bm.material = lm; _line.mesh = bm; _line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(_line)
	_line.visible = p.is_finite() and p.y > .3; if _line.visible: _line.position = Vector3(p.x, p.y / 2, p.z); _line.scale = Vector3(1, p.y, 1)
var _draft: MultiMeshInstance3D; var _draft_for := 0
func show_draft(l: Array, tall: int, open: int, good: bool) -> void: # tall 0: only a slab # see-through blocks where you draw
	var h := hash([l, tall, open, good]); if h == _draft_for and is_instance_valid(_draft): return
	_draft_for = h; if is_instance_valid(_draft): _draft.queue_free()
	_draft = null; if l.is_empty(): return
	var bm := BoxMesh.new(); bm.size = Vector3(.94, 1, .94); var dm := ShaderMaterial.new(); dm.shader = load("res://shaders/see.gdshader"); dm.set_shader_parameter("colour", Color(.70, 1, .62) if good else Color(1, .52, .40)); dm.set_shader_parameter("strong", 1.7); bm.material = dm; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = bm; mm.instance_count = l.size()
	for i in l.size():
		var q: Vector2i = l[i]; var low := Mason.top(open) if open else (Mason.top(1) if v.road[Blocks.at(q)] or v.canal[Blocks.at(q)] else 0.0); var high := maxf(Mason.top(tall), low + .1); if tall == 0: low = -.26; high = .02
		mm.set_instance_transform(i, Transform3D(Basis().scaled(Vector3(1, high - low, 1)), spot(q.x + .5, q.y + .5) + Vector3(0, (high + low) / 2, 0)))
	_draft = MultiMeshInstance3D.new(); _draft.multimesh = mm; _draft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(_draft)
func tile(screen: Vector2) -> Vector2i: # the highest ground under the mouse
	if v.lofts and only != 0: for b in range(Blocks.BANDS - 1, 0, -1): var p := plane_at(screen, b); var q := Vector2i(floori(p.x + Defs.MID), floori(p.z + Defs.MID) + b * 128); if Village.inside(q.x, q.y) and v.stone[Blocks.at(q)] and (only < 0 or v.stone[Blocks.at(q)] <= only): return q
	var p := ground_at(screen); return Vector2i(floori(p.x + Defs.MID), floori(p.z + Defs.MID))
func plane_at(screen: Vector2, b: int) -> Vector3: var o := cam.project_ray_origin(screen); var n := cam.project_ray_normal(screen); return o - n * ((o.y - Blocks.high(b)) / n.y)
func ground_at(screen: Vector2) -> Vector3: var o := cam.project_ray_origin(screen); var n := cam.project_ray_normal(screen); return o - n * (o.y / n.y)
func turn_view(dx: float, dy: float) -> void: yaw_to -= dx; tilt_to = clampf(tilt_to + dy, lowest, 2.8)
func turn_back() -> void: yaw_to = roundf(yaw_to / TAU) * TAU; tilt_to = .98
func pick(screen: Vector2) -> Dictionary: # the building you really see there, also when a tall one stands in front
	var from := cam.project_ray_origin(screen); var ray := cam.project_ray_normal(screen); var near := INF; var best := {}
	for id in nodes:
		var n: Node3D = nodes[id]; if not n.visible or not v.b.has(id) or n.get_meta("glass", false): continue
		for m in n.get_children():
			if not m is MeshInstance3D: continue
			var inv: Transform3D = m.global_transform.affine_inverse(); var a := inv * from; var b := inv.basis * ray; if m.mesh.get_aabb().intersects_ray(a, b) == null: continue
			if not _solid.has(m.mesh): _solid[m.mesh] = m.mesh.generate_triangle_mesh()
			var hit: Dictionary = _solid[m.mesh].intersect_ray(a, b)
			if not hit.is_empty(): var d: float = (m.global_transform * hit.position).distance_to(from); if d < near: near = d; best = v.b[id]
	pick_far = near; if best.is_empty(): var q := tile(screen); if Village.inside(q.x, q.y): best = v.b.get(v.bld[q.y * Defs.MAP + q.x], {})
	return best
static var _solid := {}
func jump(p: Vector3, z := 0.0) -> void: goto = p; at = p; if z > 0: zoom = z; size = z
func frame(dt: float, speed: float) -> void:
	if v == null: return
	_glass(); t += dt; zoom = clampf(zoom, 4.0, most); yaw = lerpf(yaw, yaw_to, 1 - exp(-dt * 16)); tilt = lerpf(tilt, tilt_to, 1 - exp(-dt * 16)); _stay(); at = at.lerp(goto, 1 - exp(-dt * 14)); size = lerpf(size, zoom, 1 - exp(-dt * 12)); _build = lerpf(_build, 1.0 if building else 0.0, 1 - exp(-dt * 9))
	var dir := Vector3(sin(PI / 4 + yaw) * sqrt(2), tilt, cos(PI / 4 + yaw) * sqrt(2)).normalized(); cam.size = size; _shake *= exp(-dt * 11); cam.position = at + dir * 60; cam.look_at(at); if _shake > .001: cam.position += cam.basis.y * sin(t * 71) * _shake + cam.basis.x * sin(t * 53) * _shake * .5
	_bump.z += dt; if _bump.z > 1.6: _bump.w = 0.0
	_focus = lerpf(_focus, 1.0 if focusing else 0.0, 1 - exp(-dt * 7)); for m in [clay, ground, water]: m.set_shader_parameter("bump", _bump); m.set_shader_parameter("focus", Vector4(focus_at.x, focus_at.z, focus_wide, _focus))
	var deep := size * maxf(1.3, .72 * sqrt(2) / maxf(tilt, .3) + .15); cam.near = maxf(1, 60 - deep - 4); cam.far = 60 + deep + 3; sun.directional_shadow_max_distance = cam.far
	if not light: mirror.size = Vector2i(get_viewport().get_visible_rect().size * .5); cam2.size = size; cam2.near = cam.near; cam2.far = cam.far; var b := cam.global_basis; cam2.global_transform = Transform3D(Basis(b.x, -Vector3(b.y.x, -b.y.y, b.y.z), Vector3(b.z.x, -b.z.y, b.z.z)), Vector3(cam.position.x, 2 * LEVEL - cam.position.y, cam.position.z))
	_sky(light_clock if light_clock >= 0 else v.clock); for m in [clay, ground, water]: m.set_shader_parameter("t", t); m.set_shader_parameter("night", night)
	clay.set_shader_parameter("duck", _build); ground.set_shader_parameter("building", _build)
	for o in v.b.values(): if TURNS.has(o.type) and nodes.has(o.id) and nodes[o.id].has_node("part0"): _spin(o)
	for o in v.b.values(): if SAILS.has(o.type) and nodes.has(o.id): nodes[o.id].get_node("sails").rotation.z = -t * ((.6 + 4.0 * Efforts.bonus(v, o)) if v.active(o) else .1) + o.id
	for id in trinkets: if v.deco.has(id): var kind_: String = v.deco[id].type; if kind_ == "carousel": trinkets[id].rotation.y = t * .45
	for id in trinkets: if v.deco.has(id) and v.deco[id].type == "balloon": var d: Dictionary = v.deco[id]; trinkets[id].position = Vector3(d.x + .22 * sin(t * .23 + id), Blocks.high(int(d.get("up", 0))) + 1.75 + .14 * sin(t * .5 + id), d.z + .22 * cos(t * .19 + id)); trinkets[id].rotation = Vector3(.03 * sin(t * .6), d.rot + .2 * sin(t * .11), .03 * cos(t * .5))
	if ghost and ghost.has_node("sails") and held_wind >= 0: ghost.get_node("sails").rotation.z -= dt * (.3 + 5.0 * held_wind * held_wind)
	_flags(); _scout_walk(); _crowning(dt); places.frame(dt, dt * speed); ways.frame(dt, dt * speed); loft.frame(); _walk(dt * speed); _boats(); _smoke(); _night(dt); _glow()
func _stay() -> void: # the corners of the screen always lie in the forest or in the village
	var s := get_viewport().get_visible_rect().size; var up := tilt / sqrt(2 + tilt * tilt); var hw := size * .5 * s.x / maxf(s.y, 1); var hh := size * .5 / up; var c := absf(cos(PI / 4 + yaw)); var n := absf(sin(PI / 4 + yaw))
	goto.x = clampf(goto.x, seen_box.position.x + 2, seen_box.end.x - 2); goto.z = clampf(goto.z, seen_box.position.y + 2, seen_box.end.y - 2)
static func mix3(k: float, a: Variant, b: Variant, c: Variant) -> Variant: return lerp(a, b, k * 2) if k < .5 else lerp(b, c, k * 2 - 1)
func _sky(c: float) -> void: # 0 dawn, .06 to .66 day, evening, then night until 1
	var k := 0.0 # 0 day, .5 golden light, 1 night
	if c < .07: k = .5 * (1 - smoothstep(.0, .07, c))
	elif c > .64 and c < .84: k = .5 * smoothstep(.64, .73, c) + .5 * smoothstep(.75, .84, c)
	elif c >= .84: k = 1 - .5 * smoothstep(.95, 1.0, c)
	if clouds: clouds.frame(get_process_delta_time(), smoothstep(.45, .95, k), 1 - absf(k - .5) * 2 if k < .5 else 1.0, sun.global_basis.z)
	night = smoothstep(.36, .9, k); var turn := (c - .35) * .9 if c < .75 else (c - .9) * .8
	sun.light_color = mix3(k, Color(1, .92, .79), Color(1, .62, .38), Color(.56, .72, 1)); sun.light_energy = mix3(k, 1.25, 1.0, .8); var d: Vector3 = mix3(k, Vector3(-.55, .95, .75), Vector3(-1, .62, .62), Vector3(-.75, .95, .1)); sun.look_at_from_position(d.rotated(Vector3.UP, turn) * 12, Vector3.ZERO)
	env.ambient_light_color = mix3(k, Color(.86, .88, .97), Color(.80, .66, .82), Color(.29, .39, .86)); env.ambient_light_energy = mix3(k, .56, .52, .52); menv.ambient_light_color = env.ambient_light_color; menv.ambient_light_energy = env.ambient_light_energy; env.glow_intensity = lerpf(.25, 1.0, night)
	water.set_shader_parameter("sky", mix3(k, Color(.74, .87, .96), Color(.98, .72, .58), Color(.20, .29, .56))); water.set_shader_parameter("light_tint", mix3(k, Vector3(1, 1, 1), Vector3(.86, .70, .66), Vector3(.17, .25, .52))); clay.set_shader_parameter("dim", smoothstep(.84, .9, c) * (1 - smoothstep(.95, 1.0, c)) * .8)
func _foot(q: Vector2i) -> float: return spot(q.x, q.y).y + Blocks.height(v, q.x + .5, q.y + .5)
func _walk(dt: float) -> void:
	var want := mini(110, ceili(v.pop * .55 * (1 - .7 * night)))
	if walkers.size() < want and randf() < .25: _spawn()
	var n := []; n.resize(15); n.fill(0); _guest_walks(dt)
	if not guest_walk.is_empty(): walkers.append(guest_walk)
	for w in walkers.duplicate():
		w.p += dt * w.speed; var i := int(w.p); var l: Array = w.path
		if w.has("guest"): walkers.erase(w)
		if i >= l.size() - 1 or not v.is_road(l[i].x, l[i].y) or not v.is_road(l[i + 1].x, l[i + 1].y): walkers.erase(w); if w.has("guest"): w.path = []
		if i >= l.size() - 1 or w.path.is_empty(): continue
		var a := Vector2(l[i]); var b := Vector2(l[i + 1]); var f: float = w.p - i; var d := (b - a); var p := a.lerp(b, f); w.dir = lerp_angle(w.dir, atan2(d.x, d.y), minf(1, dt * 8)); var side: Vector2 = Vector2(cos(w.dir), -sin(w.dir)) * float(w.side); var hop := absf(sin(w.p * 11))
		var here := spot(a.x + .5, a.y + .5).lerp(spot(b.x + .5, b.y + .5), f); var y := ways.lift(p.x + .5, p.y + .5)
		if absf(d.x) + absf(d.y) > 1.5: d = Vector2(d.x, fposmod(d.y + 64, 128) - 64); w.dir = atan2(d.x, d.y); y = 0.0
		if not v._on_steps.is_empty(): here.y = lerpf(_foot(l[i]), _foot(l[i + 1]), f)
		var edge := minf(minf(w.p, l.size() - 1 - w.p) * 4, 1.0); if n[w.kind] < 40 and not _too_high(l[i]): crowd[w.kind].set_instance_transform(n[w.kind], Transform3D((Basis(Vector3.UP, w.dir) * Basis(Vector3.BACK, sin(w.p * 11) * .09)).scaled(Vector3.ONE * maxf(edge * w.tall, .01)), here + Vector3(side.x, y + hop * .025, side.y))); n[w.kind] += 1
	if (v.clock > .66 and v.clock < .92) or (v.clock > .05 and v.clock < .25): # the evening belongs to the lanterns: people sit, sway and dance
		for o in v.b.values():
			if not DANCE.has(o.type) or not v.active(o) or (o.type == "teagarden") != (v.clock < .5): continue
			var turn := Basis(Vector3.UP, o.turn * PI / 2); var c := middle(o); var some := mini(DANCE[o.type].size(), ceili(v.pop / 8.0))
			for i in some:
				var k: int = (i + o.id) % 8; if n[k] >= 40: continue
				var beat := t * 5.2 + i * 1.7; var yaw: float = o.turn * PI / 2 + i * 2.1 + (t * .9 if i % 3 == 0 else sin(t * .8 + i) * .7); crowd[k].set_instance_transform(n[k], Transform3D((Basis(Vector3.UP, yaw) * Basis(Vector3.BACK, sin(beat) * .13)).scaled(Vector3.ONE * (smoothstep(.66, .69, v.clock) * (1 - smoothstep(.9, .92, v.clock)) if v.clock > .5 else smoothstep(.05, .08, v.clock) * (1 - smoothstep(.22, .25, v.clock))) + Vector3.ONE * .001), c + turn * DANCE[o.type][i] + Vector3(0, .02 + absf(sin(beat)) * .045, 0))); n[k] += 1
	places.people(n)
	_feast(n)
	for k in 15: crowd[k].visible_instance_count = n[k]
# ---- boats
func _find_lane(o: Dictionary) -> void: # from the jetty up the river, as far as you can see
	var R := int(maxf(maxf(-seen_box.position.x, seen_box.end.x), maxf(-seen_box.position.y, seen_box.end.y))) * 2 + 10; var key := "%d %d %d %d" % [o.x, o.y, o.turn, R]; if key == _lane_for: return
	_lane_for = key; lane = PackedVector2Array(); var g := AStarGrid2D.new(); g.region = Rect2i(-R, -R, R * 2 + 1, R * 2 + 1); g.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES; g.update(); var L := v.land; var ends := []
	for z in range(-R, R + 1): for x in range(-R, R + 1):
		var d := L.at(L.d, x * .5, z * .5); var q := Vector2i(x, z)
		if d > -.04: g.set_point_solid(q)
		else: g.set_point_weight_scale(q, 1 + 5 * smoothstep(-.6, -.04, d))
		if d < -.15 and maxi(absi(x), absi(z)) == R - 1: ends.append([L.at(L.fx, x * .5, z * .5) * -x + L.at(L.fz, x * .5, z * .5) * -z, q])
	ends.sort_custom(func(a, b): return a[0] > b[0]); var turn := Basis(Vector3.UP, o.turn * PI / 2); var tip := middle(o) + turn * Vector3(0, 0, 1.75); var from := Vector2i(roundi(tip.x * 2), roundi(tip.z * 2)); var near := 99.0; var best := from
	for z in range(-4, 5): for x in range(-4, 5):
		var q := from + Vector2i(x, z); if g.region.has_point(q) and not g.is_point_solid(q) and Vector2(x, z).length() < near: near = Vector2(x, z).length(); best = q
	if near > 90: return
	for e in ends:
		var l := g.get_id_path(best, e[1]); if l.is_empty(): continue
		var raw := PackedVector2Array(); for q in l: raw.append(Vector2(q) * .5)
		var last := raw[raw.size() - 1]; var way := Vector2(signf(last.x), 0) if absf(last.x) > absf(last.y) else Vector2(0, signf(last.y))
		for i in 34: raw.append(last + way * .5 * (i + 1)) # the river flows on beyond the land
		for k in 6: var was := raw.duplicate(); for i in range(1, raw.size() - 1): raw[i] = was[i] * .5 + (was[i - 1] + was[i + 1]) * .25
		lane = raw; return
func lane_long() -> float: return maxf(0, (lane.size() - 1) * .5)
func _sail(k: String, model_: String, home: Vector3, yaw: float, far: float, out: bool) -> void: # far: how many steps from the jetty; beyond the end nobody sees it
	if far >= lane_long() - .5 and far > 0:
		if boats.has(k): boats[k].visible = false
		return
	if not boats.has(k): var m := MeshInstance3D.new(); m.mesh = model(model_); m.layers = 3; stage.add_child(m); boats[k] = m
	var b: MeshInstance3D = boats[k]; b.visible = true; var p := home; var way := yaw
	if far > 0:
		var i := mini(int(far * 2), lane.size() - 2); var a := lane[i].lerp(lane[i + 1], far * 2 - i); var d := lane[mini(i + 3, lane.size() - 1)] - lane[maxi(i - 2, 0)]; if not out: d = -d
		var s := smoothstep(0, 1.6, far); p = home.lerp(Vector3(a.x, 0, a.y), s); way = lerp_angle(yaw, atan2(d.x, d.y), s)
	var under := 9.0; for q in bridges: under = minf(under, Vector2(p.x, p.z).distance_to(Vector2(q.x - Defs.MID + .5, q.y - Defs.MID + .5)))
	b.scale = Vector3.ONE * maxf(.01, smoothstep(.25, .85, under)); b.position = Vector3(p.x, LEVEL + .012 * sin(t * 1.7 + p.x), p.z); b.rotation = Vector3(.02 * sin(t * 1.3), way, .035 * sin(t * 1.9 + 1))
func _boats() -> void: # where they are follows from the clock, so it is always right, also after loading
	var o := v.the("port")
	if o.is_empty() or not nodes.has(o.id) or not nodes[o.id].visible:
		for k in boats: boats[k].visible = false
		return
	_find_lane(o); var turn := Basis(Vector3.UP, o.turn * PI / 2); var c := middle(o); var yaw: float = o.turn * PI / 2; var L := lane_long(); var far := 0.0; var out := true
	if not v.trip.is_empty(): var gone: float = v.played - v.trip.from; var left: float = v.trip.back - v.played; far = maxf(.01, minf(gone, left) * .9); out = gone < left
	if v.trip.is_empty() or L > 1: _sail("own", "boat_own", c + turn * Vector3(.56, 0, 1.0), yaw, far, out)
	elif boats.has("own"): boats.own.visible = false
	var g := -1.0; var leave := false
	if not v.guest.is_empty(): leave = v.clock > .88; g = maxf(0, (v.clock - .88) * Defs.DAY_SECONDS * 1.2) if leave else maxf(0, L - (v.played - v.guest.came) * 1.2)
	elif v.shop.is_empty() and v.here("river") and v.clock > .28 and v.clock < .52: var s: float = (v.clock - .28) * Defs.DAY_SECONDS; leave = s > 80; g = maxf(0, (s - 80) * .9) if leave else maxf(0, L - s * .9) # the trade boat
	if not v.shop.is_empty() and L > 1: var gone: bool = v.clock > .55; _sail("shop", "boat_trade", c + turn * Vector3(-.56, 0, 1.0), yaw, maxf(0, (v.clock - .55) * Defs.DAY_SECONDS * 1.4) if gone else maxf(0, L - (v.played - v.shop.came) * 1.4), gone)
	elif boats.has("shop"): boats.shop.visible = false
	if g >= 0 and L > 1: _sail("guest", "boat_river", c + turn * Vector3(-.56, 0, 1.0), yaw, g, leave)
	elif boats.has("guest"): boats.guest.visible = false
func _guest_walks(_dt: float) -> void: # the guest looks at everything, and is back at the boat in time
	if v.guest.is_empty() or v.played - v.guest.came < lane_long() / 1.2 or v.clock > .885: guest_walk = {}; return
	if not guest_walk.is_empty() and not guest_walk.path.is_empty() and guest_walk.p < guest_walk.path.size() - 1.02: return
	var port := v.the("port"); if port.is_empty(): return
	var all := v.b.values().filter(func(o): return Defs.B[o.type].road and v.on_road(o) and o.type != "port"); if all.is_empty(): return
	var from: Array = v.doors(port) if guest_walk.is_empty() or guest_walk.path.is_empty() else [guest_walk.path.back()]; var l: Array = v.path(from, v.doors(port) if v.clock > .84 else v.doors(all.pick_random())); if l.size() < 2: return
	guest_walk = {"path": l, "p": 0.0, "speed": .62, "dir": guest_walk.get("dir", 0.0), "side": .1, "kind": Defs.FOLKS[v.guest.who].kinds[0], "tall": 1.12, "guest": true}
func guest_at() -> Vector3: # for the picture above their head
	if guest_walk.is_empty() or guest_walk.path.is_empty(): return Vector3.INF
	var i := mini(int(guest_walk.p), guest_walk.path.size() - 2); var a := Vector2(guest_walk.path[i]).lerp(Vector2(guest_walk.path[i + 1]), clampf(guest_walk.p - i, 0, 1)); return spot(a.x + .5, a.y + .5)
func _glow() -> void: # two buildings that could become something shine, and sparks rise from them
	for i in _lit: if not i in glowing and nodes.has(i): for m in nodes[i].get_children(): m.set_instance_shader_parameter("tint", Color(1, 1, 1, 0))
	if under != _under: # the building under the mouse lights up a little
		if nodes.has(_under) and not _under in glowing: for m in nodes[_under].get_children(): m.set_instance_shader_parameter("tint", Color(1, 1, 1, 0))
		_under = under
	if nodes.has(under) and not under in glowing: for m in nodes[under].get_children(): m.set_instance_shader_parameter("tint", Color(1, .80, .42, .075))
	_lit = glowing.duplicate(); var n := 0; var gold := Color(1, .80, .30, .20 + .12 * sin(t * 5)); var from := []
	for i in glowing:
		if not nodes.has(i): continue
		from.append([middle(v.b[i]), v.b[i]])
		for m in nodes[i].get_children(): m.set_instance_shader_parameter("tint", gold)
	if not glowing.is_empty() and ghost:
		for m in ghost.get_children(): m.set_instance_shader_parameter("tint", gold)
		from.append([ghost.position, {"w": 1, "d": 1}])
	for q in from:
		for i in 14:
			if n >= 60: break
			var f := fmod(t * .55 + i * .173, 1.0); var a := i * 2.4 + t * .4; sparks.set_instance_transform(n, Transform3D(Basis().scaled(Vector3.ONE * sin(f * PI)), q[0] + Vector3(cos(a) * q[1].w * .55, .1 + f * 1.3, sin(a) * q[1].d * .55))); n += 1
	sparks.visible_instance_count = n
func _spawn() -> void:
	var all := v.b.values().filter(func(o): return Defs.B[o.type].road and v.on_road(o)); var hs := all.filter(func(o): return o.type == "house"); if hs.is_empty() or all.size() < 2: return
	var h: Dictionary = hs.pick_random(); var o: Dictionary = all.pick_random(); if o == h: return
	var l: Array = v.path(v.doors(h), v.doors(o)) if randf() < .55 else v.path(v.doors(o), v.doors(h)); if l.size() < 2: return
	var others := folk_kinds()
	walkers.append({"path": l, "p": 0.0, "speed": randf_range(.55, .85), "dir": 0.0, "side": randf_range(-.2, .2), "kind": randi() % 8 if others.is_empty() or randf() > .2 else others.pick_random(), "tall": 1.0 if randf() < .85 else .7})
func _smoke() -> void:
	var n := 0
	for o in v.b.values():
		if n > 234 or not nodes.has(o.id) or not nodes[o.id].visible or nodes[o.id].get_meta("glass", false) or not v.active(o) and Defs.B[o.type].cat != "land": continue
		var spots: Array = nodes[o.id].get_meta("smoke"); if spots.is_empty(): continue
		var c: Vector3 = spots[0]; if absf(c.x - at.x) + absf(c.z - at.z) > size * 2.4: continue
		if spots.size() == 3 and n < 220: for i in 9: var f := fmod(t * .16 + i / 9.0, 1.0); puffs.set_instance_transform(n, Transform3D(Basis().scaled(Vector3.ONE * smoothstep(0.0, .2, f) * (1 - f) * 1.5), spots[i % 3] + Vector3(sin(t * .7 + i) * .12, f * .75, cos(t * .6 + i * 2) * .1))); n += 1
		if spots.size() == 3: continue
		for i in 3: var f := fmod(t * .22 + i / 3.0 + o.id * .37, 1.0); puffs.set_instance_transform(n, Transform3D(Basis().scaled(Vector3.ONE * smoothstep(0.0, .15, f) * (1 - f) * (.7 + f * 1.1)), c + Vector3(f * .14 + sin(t + i * 2 + o.id) * .02, f * .48, f * -.05))); n += 1
	puffs.visible_instance_count = n; n = 0
	for q in _dust.duplicate():
		var f: float = (t - q[2]) / .7; if f >= 1: _dust.erase(q); continue
		if n < 60: dust.set_instance_transform(n, Transform3D(Basis().scaled(Vector3.ONE * (1 - f) * 1.5), q[0] + q[1] * (1 - pow(1 - f, 3)) + Vector3(0, .1 + f * .2, 0))); n += 1
	dust.visible_instance_count = n
func _magic_night(_dt: float) -> void: # petals fall from the Elder Tree, and stars fall over the Star Tower
	var o := v.the("elder")
	if o.get("lv", 0) == 3 and nodes.has(o.id):
		if petals == null: var q := SphereMesh.new(); q.radius = .035; q.height = .02; q.radial_segments = 6; q.rings = 2; var m := StandardMaterial3D.new(); m.albedo_color = Color(1, .80, .88); m.emission_enabled = true; m.emission = Color(1, .62, .75); m.emission_energy_multiplier = .35; q.material = m; petals = many(q, 40, false, 1).multimesh
		var c := middle(o)
		for i in 40: var f := fmod(t * (.05 + .011 * (i % 5)) + i * .137, 1.0); var a := i * 2.4 + f * 2.0; var far := .5 + .85 * fmod(i * .618, 1.0) + f * .5; petals.set_instance_transform(i, Transform3D(Basis(Vector3(1, 0, .4).normalized(), t * 1.3 + i).scaled(Vector3.ONE * maxf(.01, smoothstep(0, .08, f) * (1 - smoothstep(.93, 1, f)))), c + Vector3(cos(a) * far, 2.3 * (1 - f) + .05, sin(a) * far)))
	elif petals: petals.visible_instance_count = 0
	o = v.the("startower"); if o.get("lv", 0) < 3 or not nodes.has(o.id): return
	if falling == null: falling = MeshInstance3D.new(); var q := CapsuleMesh.new(); q.radius = .035; q.height = 1.5; q.radial_segments = 6; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(4, 3.4, 1.9); q.material = m; falling.mesh = q; falling.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; stage.add_child(falling)
	var turn_ := int(t / 11.0); var f := fmod(t, 11.0) / 1.1; falling.visible = night > .5 and f < 1; if not falling.visible: return
	var a := turn_ * 2.4; var way := Vector3(cos(a), -.55, sin(a)).normalized(); falling.position = middle(o) + Vector3(sin(turn_ * 1.7) * 2.5, 4.6, cos(turn_ * 1.3) * 2.5) + way * (f * 6 - 3); falling.basis = Basis(Quaternion(Vector3.UP, way)).scaled(Vector3.ONE * maxf(.01, sin(f * PI)))
func _puff(p: Vector3, n: int) -> void: for i in n: var a := randf() * TAU; _dust.append([p, Vector3(cos(a), 0, sin(a)) * randf_range(.4, 1.1), t])
func _night(dt: float) -> void:
	fly_mat.albedo_color = Color(5, 3.9, 1.3) * night; flies.visible_instance_count = 220 if night > .3 else 0
	if night > .3: for i in 220: var f: Vector4 = fly_at[i]; var on := clampf(sin(t * 1.1 + f.w * 3) * 1.6 + .5, .01, 1) * smoothstep(.3, .8, night); flies.set_instance_transform(i, Transform3D(Basis().scaled(Vector3.ONE * on), Vector3(f.x + .3 * sin(t * .4 + f.w), f.y + .07 * sin(t * .9 + f.w * 2), f.z + .3 * cos(t * .33 + f.w * 1.7))))
	_magic_night(dt); _lamp_wait -= dt; var max_n := 10 if light else 28
	if _lamp_wait <= 0: # the lights nearest to where you look
		_lamp_wait = .4; var l := []
		for o in v.b.values(): if (o.type in LAMPS or Defs.RECIPES.has(o.type) or Places.LAMP.has(o.type.substr(5)) and Defs.B[o.type].cat == "land") and (v.active(o) or Defs.B[o.type].cat == "land") and nodes.has(o.id): l.append([nodes[o.id].get_meta("lamp"), 1.9 if o.type in ["tavern", "beergarden", "townsquare", "inn", "hall", "embassy", "embassy_forest", "embassy_mountain", "greenhouse", "nightmarket", "orchidhouse", "hotspringinn"] else 1.0])
		for k in Defs.WONDERS: var o := v.the(k); if o.get("lv", 0) == 3: for h in [Vector3(.9, .9, 1.0), Vector3(-1.0, 1.0, .8), Vector3(0, 1.7, 1.1)]: l.append([middle(o) + h, 2.4])
		for d in v.deco.values(): if Defs.DECO[d.type].get("lamp", false): l.append([Vector3(d.x, .6, d.z), 1.0])
		for p in shine: l.append([p, .9])
		l.sort_custom(func(p, q): return p[0].distance_squared_to(at) < q[0].distance_squared_to(at))
		for p in feast_spots: l.push_front([p, 2.6])
		for i in lamps.size():
			lamps[i].visible = i < mini(l.size(), max_n) and night > .02
			if i < l.size(): lamps[i].position = l[i][0]; lamps[i].set_meta("e", l[i][1])
	for o in lamps: o.light_energy = .55 * night * float(o.get_meta("e", 1.0)) * (1 + .06 * sin(t * 7 + o.position.x * 9))
