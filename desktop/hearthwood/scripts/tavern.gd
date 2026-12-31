class_name Tavern
extends CanvasLayer
# You sit at a table in the tavern. A room of its own with its own light, while the village outside goes on.
const Z := .752; const SEAT := Vector3(0, 0, -.74); const PIECES := {"head": Vector3(0, 1.06, 0), "arm_l": Vector3(-.17, 1.0, 0), "arm_r": Vector3(.17, 1.0, 0)}
const SIZE := .074; const SKINS := {"": Color("f8ebd2"), "night": Color("34406f"), "honey": Color("e9a233"), "cherry": Color("c2403c")}
var g: Node; var ui: UI; var v: Village; var game: Roofs; var state := "seat"; var who := "fiddler"; var bet := 10; var mine := []; var fast := false # fast: for the tests
var _all: Control; var _sub: SubViewport; var _box: TextureRect; var _r: Node3D; var _cam: Camera3D; var _env: Environment; var _mats := {}; var _shade: ColorRect; var _t := 0.0
var _man: Node3D; var _part := {}; var _mood := "smile"; var _blink := 2.0; var _throw := -1.0; var _react := 0.0; var _lights := []; var _guests := []; var _sky: Gradient; var _dusk: DirectionalLight3D; var _win: SpotLight3D
var dice := []; var _cup := Vector3(.60, 1.0, .42); var _town := [[], []]; var _coins := []; var _top: Control; var _low: Control; var _say: Label; var _news: PanelContainer; var _seen := ""; var _news_t := 0.0; var _wait := 0.0; var _todo := []; var _cheat := -1; var _hover := -1; var _over := false
func _init(g_: Node) -> void: g = g_; ui = g.ui; v = g.v; layer = 5
func _ready() -> void:
	_all = Control.new(); _all.theme = ui.look; _all.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(_all); _box = TextureRect.new(); _box.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; _box.stretch_mode = TextureRect.STRETCH_SCALE; _box.set_anchors_preset(Control.PRESET_FULL_RECT); _all.add_child(_box); _box.gui_input.connect(_table_input); _box.mouse_filter = Control.MOUSE_FILTER_STOP
	_sub = SubViewport.new(); _sub.own_world_3d = true; _sub.msaa_3d = Viewport.MSAA_2X if g.opt.light else Viewport.MSAA_4X; _sub.positional_shadow_atlas_size = 4096; _sub.scaling_3d_scale = .75 if g.opt.light else 1.0; _sub.size = get_window().size; _sub.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(_sub); _box.texture = _sub.get_texture(); _r = Node3D.new(); _sub.add_child(_r); _room()
	_top = Control.new(); _low = Control.new()
	for c in [_top, _low]: c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; _all.add_child(c)
	_news = ui.panel(12, 14, 6); _news.visible = false; _all.add_child(_news); _shade = ColorRect.new(); _shade.color = Color(.06, .03, .02); _shade.set_anchors_preset(Control.PRESET_FULL_RECT); _shade.mouse_filter = Control.MOUSE_FILTER_IGNORE; _all.add_child(_shade); _shade.create_tween().tween_property(_shade, "color:a", 0.0, .7).set_delay(.15)
	mine = v.my_helpers().slice(0, 3); seat(who)
# ---- the room
var _clay: ShaderMaterial
func _mat(nm: String, c: Color) -> Material:
	if _mats.has(nm): return _mats[nm]
	if nm in ["flame", "fire"]: var f := ShaderMaterial.new(); f.shader = load("res://shaders/flame.gdshader"); f.set_shader_parameter("strong", 2.1 if nm == "flame" else 1.55); _mats[nm] = f; return f
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = .72; m.metallic_specular = .32
	if nm == "wax": m.emission_enabled = true; m.emission = Color(1, .62, .30); m.emission_energy_multiplier = .28; m.roughness = .5 # the light shines through
	if nm in ["gold", "gold2", "brass"]: m.metallic = .55; m.roughness = .34
	if nm.left(4) == "iris" or nm == "eyew": m.roughness = .12; m.metallic_specular = .6; m.vertex_color_use_as_albedo = true; m.vertex_color_is_srgb = true; m.albedo_color = Color.WHITE
	if nm in ["bottle", "bottle2", "honey"]: m.roughness = .10; m.metallic_specular = .7; m.rim_enabled = true; m.rim = .5
	_mats[nm] = m; return m
const OWN := ["flame", "fire", "iris", "irisb", "irisg", "irisu", "eyew", "bottle", "bottle2", "honey", "wax"] # everything else is clay, like the village
static func baked(k: String) -> String: return "res://models/baked/t_%s.scn" % k # made by art/bake.gd
static func cook(k: String) -> PackedScene: # a model for in here: seen from close by, so there are no simpler versions, and every piece that moves stays a piece
	var src: Node = (load("res://models/t_%s.glb" % k) as PackedScene).instantiate(); var all := Node3D.new(); all.name = k
	for mi: MeshInstance3D in src.find_children("*", "MeshInstance3D", true, false):
		var mesh := mi.mesh; var vs := PackedVector3Array(); var ns := PackedVector3Array(); var cs := PackedColorArray(); var uv := PackedVector2Array(); var ix := PackedInt32Array(); var g0 := PackedFloat32Array(); var g1 := PackedFloat32Array(); var rest := []
		for s in mesh.get_surface_count():
			var a := mesh.surface_get_arrays(s); var o := mesh.surface_get_material(s) as BaseMaterial3D; var nm := o.resource_name; var n: int = a[Mesh.ARRAY_VERTEX].size(); var c := PackedColorArray(); c.resize(n); c.fill(o.albedo_color)
			if a[Mesh.ARRAY_COLOR] != null: c = a[Mesh.ARRAY_COLOR]; for i in n: c[i] = c[i].linear_to_srgb()
			if nm in OWN: var r := []; r.resize(Mesh.ARRAY_MAX); r[Mesh.ARRAY_VERTEX] = a[Mesh.ARRAY_VERTEX]; r[Mesh.ARRAY_NORMAL] = a[Mesh.ARRAY_NORMAL]; r[Mesh.ARRAY_COLOR] = c; r[Mesh.ARRAY_INDEX] = a[Mesh.ARRAY_INDEX]; var m := StandardMaterial3D.new(); m.resource_name = nm; m.albedo_color = o.albedo_color; rest.append([r, m]); continue
			var at := vs.size(); vs.append_array(a[Mesh.ARRAY_VERTEX]); ns.append_array(a[Mesh.ARRAY_NORMAL]); cs.append_array(c); var g := Grain.of(a[Mesh.ARRAY_VERTEX], a[Mesh.ARRAY_INDEX], nm); g0.append_array(g[0]); g1.append_array(g[1]); var u := PackedVector2Array(); u.resize(n); u.fill(Vector2(0, 7.0 if nm.begins_with("shine") else 0.0)); uv.append_array(u)
			for i in a[Mesh.ARRAY_INDEX]: ix.append(i + at)
		var out := ArrayMesh.new()
		if vs.size(): var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = vs; arr[Mesh.ARRAY_NORMAL] = ns; arr[Mesh.ARRAY_COLOR] = cs; arr[Mesh.ARRAY_TEX_UV] = uv; arr[Mesh.ARRAY_INDEX] = ix; arr[Mesh.ARRAY_CUSTOM0] = Grain.small(g0); arr[Mesh.ARRAY_CUSTOM1] = Grain.small(g1); arr = Far.melt(arr, .0006, true); Far.round_off(arr, 8.0); out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, Grain.HALF | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); var m := StandardMaterial3D.new(); m.resource_name = "clay"; out.surface_set_material(0, m)
		for r in rest: out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, r[0]); out.surface_set_material(out.get_surface_count() - 1, r[1])
		var to := MeshInstance3D.new(); to.mesh = out; all.add_child(to); to.name = str(mi.name).split("_0")[0].rstrip("0123456789"); to.owner = all
	src.free(); var pack := PackedScene.new(); pack.pack(all); all.free(); return pack
static var _cooked := {}
func _put(k: String, at := Vector3.ZERO, s := 1.0, turn := 0.0, to: Node3D = null) -> Node3D:
	k = k.trim_prefix("t_"); if not _cooked.has(k): _cooked[k] = load(baked(k)) if ResourceLoader.exists(baked(k)) else cook(k)
	var n: Node3D = _cooked[k].instantiate()
	for mi: MeshInstance3D in n.get_children(): for i in mi.mesh.get_surface_count(): var o: BaseMaterial3D = mi.mesh.surface_get_material(i); mi.set_surface_override_material(i, _clay if o.resource_name == "clay" else _mat(o.resource_name, o.albedo_color))
	(to if to else _r).add_child(n); n.position = at; n.scale = Vector3.ONE * s; n.rotation.y = turn; return n
func _far(k: String, at: Vector3, s: float, turn := 0.0, roof := 0, to: Node3D = null) -> MeshInstance3D: # what stands in the village: outside the window, and small on the table
	var m := MeshInstance3D.new(); m.mesh = g.view.model(k); var c: Color = View.ROOFS[roof]; m.set_instance_shader_parameter("paint", Vector4(c.r, c.g, c.b, View.SHUTTERS[roof])); (to if to else _r).add_child(m); m.position = at; m.scale = Vector3.ONE * s; m.rotation.y = turn; return m
func _lamp(at: Vector3, c: Color, e: float, far: float, shadow := false) -> void: var o := OmniLight3D.new(); o.position = at; o.light_color = c; o.light_energy = e; o.omni_range = far; o.omni_attenuation = 1.2; o.shadow_enabled = shadow and not g.opt.light; o.shadow_blur = 1.6; _r.add_child(o); o.set_meta("e", e); _lights.append(o)
func _room() -> void:
	_clay = g.view.clay.duplicate(); for q in [["night", 1.0], ["near", 2.2], ["duck", 0.0], ["bump", Vector4.ZERO], ["focus", Vector4.ZERO]]: _clay.set_shader_parameter(q[0], q[1])
	var e := Environment.new(); _env = e; e.background_mode = Environment.BG_COLOR; e.background_color = Color(.30, .26, .42); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.70, .60, .74); e.ambient_light_energy = .26; e.ssao_enabled = not g.opt.light; e.ssao_radius = .22; e.ssao_intensity = 2.6; e.ssao_light_affect = .2; e.glow_enabled = true; e.glow_intensity = .5; e.glow_bloom = .015; e.glow_hdr_threshold = 1.15; e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = .98; e.tonemap_white = 4.0; e.adjustment_enabled = true; e.adjustment_saturation = 1.12; e.adjustment_contrast = 1.05
	var we := WorldEnvironment.new(); we.environment = e; _r.add_child(we); _cam = Camera3D.new(); _r.add_child(_cam); _cam.position = Vector3(0, 1.55, 1.12); _cam.look_at(Vector3(0, .935, -.30)); _cam.fov = 53; _cam.current = true
	if not g.opt.light: var ca := CameraAttributesPractical.new(); ca.dof_blur_far_enabled = true; ca.dof_blur_far_distance = 2.1; ca.dof_blur_far_transition = 1.6; ca.dof_blur_amount = .028; _cam.attributes = ca
	_lamp(Vector3(-.95, .55, -2.2), Color(1, .47, .17), 1.55, 4.0, true); _lamp(Vector3(.35, 1.88, -1.75), Color(1, .72, .42), .78, 4.2); _lamp(Vector3(-.66, .98, -.02), Color(1, .70, .36), .30, 1.3); _lamp(Vector3(1.8, 1.35, -1.75), Color(1, .72, .4), .25, 1.4); _lamp(Vector3(-1.75, 1.05, -1.4), Color(1, .72, .4), .5, 1.5)
	var key_ := SpotLight3D.new(); key_.position = Vector3(-.55, 2.35, .55); _r.add_child(key_); key_.look_at(Vector3(.05, .8, -.25)); key_.light_color = Color(1, .86, .66); key_.light_energy = 1.75; key_.spot_range = 4; key_.spot_angle = 44; key_.spot_angle_attenuation = .7; key_.shadow_enabled = true; key_.shadow_blur = 1.8
	_win = SpotLight3D.new(); _win.position = Vector3(1.6, 2.3, -4.2); _r.add_child(_win); _win.look_at(Vector3(.2, .8, -.6)); _win.spot_range = 6; _win.spot_angle = 30
	# outside the window: houses of the game, and the same time of day as in your village
	var sky := MeshInstance3D.new(); var sq := QuadMesh.new(); sq.size = Vector2(40, 16); _sky = Gradient.new(); _sky.add_point(.55, Color.WHITE); var gt := GradientTexture2D.new(); gt.gradient = _sky; gt.width = 8; gt.height = 128; gt.fill_to = Vector2(0, 1); var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; sm.albedo_texture = gt; sq.material = sm; sky.mesh = sq; sky.position = Vector3(4, 6.6, -17); _r.add_child(sky)
	var ground := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(40, 14); pm.material = _mat("lawn", Color(.36, .47, .25)); ground.mesh = pm; ground.position = Vector3(4, -.05, -10.2); _r.add_child(ground); var out := [ground]
	for q in [["home_one_2", 1.75, -11.6, 1.6, .25, 1], ["home_one_1", 3.9, -11.0, 1.6, -.35, 0], ["home_two_2", .1, -13.0, 2.0, .1, 3], ["home_one_3", 6.4, -12.6, 2.0, -.2, 2]]: out.append(_far(q[0], Vector3(q[1], 0, q[2]), q[3], q[4], q[5]))
	for q in [["oak_a", 3.15, -9.4, 1.7], ["pine_a", 1.0, -9.6, 1.9], ["oak_b", 5.4, -9.0, 1.7], ["d_lamp", 2.15, -7.2, 2.1]]: out.append(_far(q[0], Vector3(q[1], 0, q[2]), q[3]))
	_lamp(Vector3(2.15, 1.6, -7.1), Color(1, .72, .4), 2.2, 3.6); _dusk = DirectionalLight3D.new(); _dusk.light_cull_mask = 1 << 5; _r.add_child(_dusk); _dusk.look_at_from_position(Vector3(-4, 5, -2), Vector3(0, 0, -8))
	for n in out: for mi in ([n] if n is MeshInstance3D else []) + n.find_children("*", "MeshInstance3D", true, false): mi.layers = 1 | 1 << 5
	_put("t_room"); _put("t_table"); _guests = [_put("t_guest_a", Vector3(-2.12, -.02, -1.62), 1, .75), _put("t_guest_b", Vector3(-1.50, -.02, -1.92), 1, -.25), _put("t_guest_c", Vector3(2.12, .12, -1.62), 1, -PI / 2 - .1), _put("t_guest_d", Vector3(1.30, .0, -1.45), 1, PI / 2 - .45)]; _put("t_fiddle", Vector3(.50, .47, -.86), 1.0, -.35).rotation.z = -.16; _time()
func _time() -> void: # the window knows what time it is
	var k: float = v.clock; var eve := smoothstep(.62, .72, k) * (1 - smoothstep(.80, .86, k)) + (1 - smoothstep(.0, .07, k)); var night := smoothstep(.80, .87, k) * (1 - smoothstep(.97, 1.0, k)); var mix_ := func(d: Color, s: Color, n: Color) -> Color: return d.lerp(s, clampf(eve, 0, 1)).lerp(n, night)
	_sky.set_color(0, mix_.call(Color(.36, .60, .90), Color(.27, .25, .52), Color(.05, .07, .20))); _sky.set_color(1, mix_.call(Color(.58, .78, .96), Color(.72, .45, .62), Color(.10, .13, .32))); _sky.set_color(2, mix_.call(Color(.86, .93, .98), Color(.98, .60, .48), Color(.20, .24, .46)))
	_dusk.light_color = mix_.call(Color(1, .95, .85), Color(.86, .62, .80), Color(.45, .55, 1)); _dusk.light_energy = lerpf(lerpf(1.5, .9, clampf(eve, 0, 1)), .45, night); _win.light_color = mix_.call(Color(.95, .97, 1), Color(.62, .62, 1), Color(.40, .50, 1)); _win.light_energy = lerpf(lerpf(3.4, 1.5, clampf(eve, 0, 1)), .9, night); _env.ambient_light_energy = lerpf(.36, .26, maxf(clampf(eve, 0, 1), night))
# ---- the one opposite you
func seat(k: String) -> void:
	who = k; if _man: _man.queue_free()
	_man = Node3D.new(); _man.position = SEAT; _r.add_child(_man); _part = {}; var n := _put("t_" + k, Vector3.ZERO, 1, 0, _man)
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		var nm: String = str(mi.name).split("_0")[0]; nm = nm.rstrip("0123456789"); var joint: Vector3 = PIECES.get(nm if nm in PIECES else ("head" if nm != "body" else ""), Vector3.ZERO); var at := Node3D.new(); at.position = joint; _man.add_child(at); mi.get_parent().remove_child(mi); at.add_child(mi); mi.position = -joint; _part[nm] = at
	n.queue_free(); mood("calm"); _part.lids.visible = false; bet = mini(bet, Roofs.PEOPLE[k].bet); state = "seat"; _draw()
func mood(k: String) -> void:
	_mood = k
	for q in ["smile", "calm", "sad", "oh"]: if _part.has(q): _part[q].visible = q == k
func _alive(dt: float) -> void: # breathing, blinking, looking, cheering
	if _part.is_empty(): return
	_blink -= dt; if _blink < 0: _blink = randf_range(1.6, 5.0)
	_part.lids.visible = _blink < .13 or (_cheat >= 0 and fmod(_t, 1.1) < .22); _react = move_toward(_react, 0, dt * .55); if _throw >= 0: _throw += dt * 1.7; if _throw > 1: _throw = -1.0
	var busy := state == "play" and game and not game.over; var nod := .10 if busy else .0; var up: float = _react if _mood == "smile" else 0.0; var down: float = _react if _mood == "sad" else 0.0
	var head := Vector3(nod + .025 * sin(_t * 1.3) + down * .22 - up * .10, .06 * sin(_t * .47) + (.12 * sin(_t * .9) if busy and game.turn == 0 else 0.0), .03 * sin(_t * .8) + up * .10 * sin(_t * 11)); var lift := up * .035 * absf(sin(_t * 9)) + .004 * sin(_t * 1.6)
	for k in _part: if not k in ["body", "arm_l", "arm_r"]: _part[k].rotation = _part[k].rotation.lerp(head, minf(1, dt * 9)); _part[k].position.y = PIECES.head.y + lift
	_part.body.scale.y = 1 + .006 * sin(_t * 1.6); var th := sin(clampf(_throw, 0, 1) * PI) if _throw >= 0 else 0.0
	_part.arm_r.rotation.x = -th * .8 - up * (1.5 + .2 * sin(_t * 12)); _part.arm_l.rotation.x = -up * (1.5 + .2 * sin(_t * 12 + 1)) + .02 * sin(_t); _part.arm_l.position.y = 1.0 + lift; _part.arm_r.position.y = 1.0 + lift
	for i in _guests.size(): _guests[i].rotation.z = .025 * sin(_t * (1.1 + i * .23) + i * 2); _guests[i].position.y = [-.02, -.02, .12, 0.0][i] + .008 * sin(_t * (1.7 + i * .3))
# ---- dice
func _die(i: int) -> Node3D:
	var n := Node3D.new(); _r.add_child(n); var m := _put("t_die", Vector3.ZERO, 1, 0, n); var skin: String = v.dice if game.turn == 0 else ""; var a := StandardMaterial3D.new(); a.albedo_color = SKINS[skin]; a.roughness = .42 if skin == "" else .22; if skin == "honey": a.emission_enabled = true; a.emission = Color(.55, .28, .04); a.emission_energy_multiplier = .35
	for mi in m.find_children("*", "MeshInstance3D", true, false): mi.set_surface_override_material(0, a)
	for f in 6: var q := MeshInstance3D.new(); var qm := QuadMesh.new(); qm.size = Vector2.ONE * .76; var p := StandardMaterial3D.new(); p.albedo_texture = load("res://icons/%s.png" % Roofs.ICONS[Roofs.FACES[f]]); p.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; p.roughness = .7; p.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC; qm.material = p; q.mesh = qm; q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; q.transform = Transform3D(_side(f), _side(f).z * .506); n.add_child(q)
	var ring := MeshInstance3D.new(); var rm := TorusMesh.new(); rm.inner_radius = .80; rm.outer_radius = .94; rm.rings = 28; rm.ring_segments = 8; rm.material = _mat("gold", Color("e2b04a")); ring.mesh = rm; ring.name = "ring"; ring.visible = false; _r.add_child(ring); n.set_meta("ring", ring); n.tree_exiting.connect(ring.queue_free)
	n.scale = Vector3.ONE * SIZE; n.visible = false; return n
static func _side(f: int) -> Basis: # where this picture sits on a die: z looks out, y is its top
	var z: Vector3 = [Vector3.UP, Vector3.DOWN, Vector3.BACK, Vector3.FORWARD, Vector3.RIGHT, Vector3.LEFT][f]; var y: Vector3 = [Vector3.FORWARD, Vector3.BACK, Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP][f]; return Basis(y.cross(z), y, z)
static func up(f: int, yaw: float) -> Basis: return Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP) * _side(f).inverse() # this picture lies on top, readable from your chair
func _new_dice() -> void:
	for d in dice: d.n.queue_free()
	dice = []; for i in game.dice.size(): dice.append(_fresh(i))
func _fresh(i: int) -> Dictionary: return {"n": _die(i), "f": -1, "yaw": 0.0, "u": 1.0, "from": Vector3.ZERO, "to": Vector3.ZERO, "axis": Vector3.UP, "wait": 0.0}
func _spots() -> Array: # kept dice stand in a row in front of whoever rolls, the others lie on the cloth
	var out := []; var held := []; var free := []; var mine_ := game.turn == 0
	for i in game.dice.size(): (held if game.dice[i].keep or game.dice[i].face == 5 else free).append(i)
	out.resize(game.dice.size())
	for j in held.size(): out[held[j]] = Vector3((j - (held.size() - 1) * .5) * .098, Z + .037, .098 if mine_ else -.105)
	for j in free.size(): out[free[j]] = Vector3((j - (free.size() - 1) * .5) * .106 + .012 * sin(j * 5.1), Z + .037, (-.040 if mine_ else .030) + .020 * cos(j * 2.7))
	return out
func _throw_dice(l: Array) -> void:
	var to := _spots(); var from := _cup if game.turn == 0 else SEAT + Vector3(.24, 1.02, .42); var lead := 0.0 if fast else .34; if game.turn == 1: _throw = 0.0 # first you hear the cup
	for j in l.size():
		var i: int = l[j]; var d: Dictionary = dice[i]; d.f = game.dice[i].face; d.yaw = randf_range(-.32, .32); d.u = 0.0; d.wait = lead + j * .055 + (.0 if game.turn == 0 else .16); d.from = from; d.to = to[i]; d.axis = Vector3(randf_range(-1, 1), randf_range(-.3, .3), randf_range(-1, 1)).normalized(); d.spin = randf_range(9, 15); d.hit = 0
	for i in dice.size(): if not i in l: dice[i].to = to[i]
	g.sound.play("shake", .5 + .08 * l.size()); g.sound.soon(lead + .3, "dice_1" if randf() < .5 else "dice_2", .3 + .1 * l.size()); _busy(1.15 + lead + l.size() * .055)
func _busy(t: float) -> void: _wait = maxf(_wait, t * (.05 if fast else 1.0))
func _move_dice(dt: float) -> void:
	for i in dice.size():
		var d: Dictionary = dice[i]; var n: Node3D = d.n; if d.f < 0: continue
		var ring: MeshInstance3D = n.get_meta("ring"); ring.visible = d.u >= 1 and game != null and i < game.dice.size() and game.dice[i].keep; ring.position = Vector3(n.position.x, Z + .006, n.position.z); ring.scale = Vector3(SIZE, SIZE * .5, SIZE)
		if d.wait > 0: d.wait -= dt; continue
		n.visible = true
		if d.u < 1: # flies out of the cup, bounces twice, and comes to rest with its picture up
			d.u = minf(1, d.u + dt / (.95 if not fast else .02)); var u: float = d.u; var e := 1 - pow(1 - u, 2.2); var p: Vector3 = d.from.lerp(d.to, e); var h := 0.0
			if u < .55: h = .16 * sin(u / .55 * PI)
			elif u < .82: h = .055 * sin((u - .55) / .27 * PI)
			else: h = .015 * sin((u - .82) / .18 * PI)
			p.y = lerpf(d.from.y, d.to.y, minf(1, u / .55)) + h; n.position = p; n.basis = (Basis(d.axis, (1 - e) * d.spin) * up(d.f, d.yaw)).scaled(Vector3.ONE * SIZE)
			if d.hit == 0 and u > .55: d.hit = 1; g.sound.play("die", .55, .95)
			elif d.hit == 1 and u > .82: d.hit = 2; g.sound.play("die", .25, 1.1)
		else:
			var lift: float = .012 if i == _hover and game and game.turn == 0 else 0.0; n.position = n.position.lerp(d.to + Vector3(0, lift, 0), 1 - exp(-dt * 14)); n.basis = Basis(n.basis.get_rotation_quaternion().slerp(up(d.f, d.yaw * (.3 if game and i < game.dice.size() and game.dice[i].keep else 1.0)).get_rotation_quaternion(), 1 - exp(-dt * 10))).scaled(Vector3.ONE * SIZE)
func die_at(p: Vector2) -> int: # the die under the mouse
	var best := -1; var near := 50.0 * _all.size.y / 900.0
	for i in dice.size(): if dice[i].f >= 0 and dice[i].u >= 1: var q := on_screen(dice[i].n.position).distance_to(p); if q < near: near = q; best = i
	return best
func on_screen(p: Vector3) -> Vector2: return _cam.unproject_position(p) * _all.size / Vector2(_sub.size)
func _table_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion: _hover = die_at(e.position)
	elif e is InputEventMouseButton and e.pressed and e.button_index == 1:
		var i := die_at(e.position); if i < 0 or state != "play": return
		if _cheat >= 0 and game.turn == 1: _catch(i); return
		if game.turn == 0 and _wait <= 0 and game.rolls > 0 and game.dice[i].face != 5: game.keep(i); g.sound.play("die"); _settle(); _draw()
func _settle() -> void: var to := _spots(); for i in dice.size(): dice[i].to = to[i]
# ---- the little streets
func _build(side: int, n: int) -> void:
	while _town[side].size() > n: # the wind takes one
		var h: Node3D = _town[side].pop_back(); var w := h.create_tween(); w.tween_property(h, "position", h.position + Vector3(.5, .5, 0), .5).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD); w.parallel().tween_property(h, "rotation", Vector3(2, 1, 3), .5); w.tween_callback(h.queue_free)
	while _town[side].size() < n:
		var i: int = _town[side].size(); var h := Node3D.new(); _r.add_child(h); var m := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(.126, .004, .102); bm.material = _mat("plot", Color(.47, .62, .33)); m.mesh = bm; h.add_child(m); _far("home_one_%d" % [1, 2, 1, 2, 3][(i + side) % 5], Vector3(0, .002, 0), .098, 0, (i * 2 + side * 3) % 5, h); h.scale = Vector3.ONE * (1.0 if side == 0 else .97)
		var to := Vector3(-.30 + i * .15, Z + .0205, .329 if side == 0 else -.281); h.position = to + Vector3(0, .34, 0); _town[side].append(h); var w := h.create_tween(); w.tween_interval(.02 if fast else .28 * (i % 2)); w.tween_property(h, "position", to, .22).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD); w.tween_callback(func(): g.sound.play("roof", 1.0, .94 + .05 * i)); w.tween_property(h, "scale", Vector3(1.1, .8, 1.1), .05); w.tween_property(h, "scale", Vector3.ONE, .25).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
func _bowl(n: int) -> void: # coins for the bet, from both of you
	for c in _coins: c.queue_free()
	_coins = []; var k := clampi(ceili(sqrt(n) * 1.5), 0, 30)
	for i in k: var j := i % 3; _coins.append(_put("t_coin", Vector3([.535, .592, .565][j] + .004 * sin(i * 7.0), Z + .033 + (i / 3) * .0075, [-.012, -.02, .036][j] + .004 * cos(i * 5.0))))
# ---- a game
func start() -> void:
	if not v.stake(who, bet): g.sound.play("nope"); return
	game = Roofs.new(who, bet, mine.slice(0, 3), 11 if fast else -1); state = "play"; _over = false; _cheat = -1; _todo = []; g.sound.play("bowl"); _build(0, 0); _build(1, 0); _bowl(bet * 2); mood("smile"); _new_dice(); speak("You begin!" if game.turn == 0 else "I begin!"); _busy(1.2); _draw()
func roll() -> void:
	if state != "play" or game.turn != 0 or _wait > 0 or game.rolls <= 0 or game.lost(): return
	var l := game.roll(); if l.is_empty(): speak("You are keeping all of them. Let one go, or stop here."); g.sound.play("nope"); return
	_throw_dice(l); _draw(); if game.lost(): _after(1.65, _foxes)
func stop() -> void: if state == "play" and game.turn == 0 and _wait <= 0 and game.rolled(): _end_turn()
func helper(k: String) -> void:
	if state != "play" or game.turn != 0 or _wait > 0: return
	var why := game.can_help(k); if why != "": speak(why + "."); g.sound.play("nope"); return
	_help(k); _draw()
func _help(k: String) -> void:
	var i := game.help(k); g.sound.play("helper"); speak("%s helps%s. %s" % [Roofs.HELPERS[k].name, "" if game.turn == 0 else " " + Roofs.PEOPLE[who].name.to_lower(), Roofs.HELPERS[k].text])
	while dice.size() < game.dice.size(): dice.append(_fresh(dice.size()))
	if i >= 0: dice[i].f = game.dice[i].face; dice[i].n.position.y += .09
	_settle(); _busy(1.0)
func _foxes() -> void: speak("Three foxes! They run off with everything."); mood("smile" if game.turn == 0 else "oh"); _react = 1.0 if game.turn == 0 else 0.0; g.sound.play("foxes"); g.sound.soon(.9, "laugh", .9 if game.turn == 1 else .4); _busy(1.6); _after(1.6, _end_turn)
func _end_turn() -> void:
	var side := game.turn; _cheat = -1; var q := game.stop(); _build(side, game.houses[side] + int(q.wind)); var l := []
	if q.houses: l.append("%s house%s" % [["", "One", "Two"][q.houses], "" if q.houses == 1 else "s"])
	if q.lantern: l.append("a lantern")
	if q.foxes: l.append("%s" % ("a fox runs over" if q.foxes == 1 else "two foxes run over"))
	if not q.lost: speak("Nothing this time." if l.is_empty() else ", ".join(l).left(1).to_upper() + ", ".join(l).substr(1) + ("!" if q.houses else "."))
	mood(("smile" if q.houses else "calm") if side == 1 else ("oh" if q.houses == 2 else "calm")); if side == 1 and q.houses == 2: _react = .8
	if q.lantern: g.sound.soon(.35, "lantern")
	if q.foxes and not q.lost: g.sound.soon(.5, "fox")
	if q.houses == 2: g.sound.soon(.8, "laugh", .8)
	if q.wind: _after(1.3, func(): speak("Both streets are full! A gust of wind takes one roof from each. On we go!"); g.sound.play("gust"); _build(0, game.houses[0]); _build(1, game.houses[1]); _busy(1.4))
	_busy(1.3 + .3 * q.houses); _draw(); if q.over: _after(1.5, _finish)
	else: _after(1.4 + (1.5 if q.wind else 0.0), func(): _new_dice(); _draw())
func _finish() -> void:
	var won := game.winner == 0; state = "over"; _over = true; var got := v.played_roofs(who, bet, won); mood("sad" if won else "smile"); _react = 1.0; _bowl(0); g.sound.play("win" if won else "lose"); if won: g.sound.soon(1.0, "bowl"); g.sound.soon(3.6, "acorns")
	_draw(got)
func _catch(i: int) -> void: # you looked closely at Grandmother's hands
	if i != _cheat: speak("That one is all right, my dear."); return
	game.caught(i); dice[i].f = game.dice[i].face; dice[i].n.position.y += .08; _cheat = -1; mood("oh"); _react = .6; g.sound.play("caught"); speak("Oh! How did that happen? You have good eyes, my dear."); _todo = []; _busy(1.8); _after(1.8, _end_turn)
func _after(t: float, f: Callable) -> void: _todo.append([t * (.05 if fast else 1.0), f])
func _think() -> void: # the other one moves, not too fast, so you can see what happens
	var q := game.think()
	if game.rolls == 0 and q.do != "help":
		_cheat = game.trick(); if _cheat >= 0: dice[_cheat].f = game.dice[_cheat].face; dice[_cheat].n.position.y += .03; speak("Look, is that a bird at the window?"); _busy(2.6); _after(2.6, _end_turn); return
	match q.do:
		"help": _help(q.who); _draw(); _busy(1.4)
		"stop": _end_turn()
		"roll":
			for i in game.dice.size(): game.dice[i].keep = game.rolled() and i in q.keep
			_settle(); if game.rolled(): _busy(.55); _after(.55, _their_roll)
			else: _their_roll()
func _their_roll() -> void: var l := game.roll(); _throw_dice(l); _draw(); _busy(2.2); if game.lost(): _after(1.75, _foxes)
func speak(s: String) -> void: if _say and is_instance_valid(_say): _say.text = s; _quiet()
func _process(dt: float) -> void:
	if _sub.size != get_window().size and get_window().size.x > 0: _sub.size = get_window().size; _draw.call_deferred()
	_hold(); _t += dt; _alive(dt); _move_dice(dt)
	for i in _lights.size(): _lights[i].light_energy = _lights[i].get_meta("e") * (1 + (.16 if i == 0 else .05) * (sin(_t * 9.1 + i) * .5 + sin(_t * 14.3 + i * 2) * .3 + sin(_t * 23.0) * .2))
	if _mats.has("fire"): _mats.fire.set_shader_parameter("strong", 1.55 + .16 * sin(_t * 8) + .1 * sin(_t * 17))
	if int(_t * 2) != int((_t - dt) * 2): _time()
	if ui._news_t > 0 and ui.news.text != _seen: _seen = ui.news.text; _tell()
	if _news_t > 0: _news_t -= dt; if _news_t <= 0: _news.visible = false
	var due := []; for q in _todo.duplicate(): q[0] -= dt; if q[0] <= 0: _todo.erase(q); due.append(q[1])
	for f in due: f.call()
	if _wait > 0:
		_wait -= dt; if _wait <= 0: _draw()
	elif state == "play" and _todo.is_empty() and not game.over and game.turn == 1: _think()
func _tell() -> void: # news from the village, in one small line
	for c in _news.get_children(): _news.remove_child(c); c.queue_free()
	var h := ui.row(9); _news.add_child(h); if ui.news_pic.visible: h.add_child(ui.low(ui.pic("house_1", 28)))
	h.add_child(ui.low(ui.lab("In your village: " + _seen, 17, UI.SOFT, ui.book))); _news.visible = true; _news_t = 6.0; _news.reset_size(); _news.position = Vector2((_all.size.x - _news.get_combined_minimum_size().x) * .5, 84)
# ---- what you can press
func esc() -> void: (_leave_box if state == "play" else leave).call()
func leave() -> void:
	if state == "gone": return
	state = "gone"; var w := _shade.create_tween(); w.tween_property(_shade, "color:a", 1.0, .02 if fast else .35); w.tween_callback(func(): g.stand_up())
func _clear(c: Control) -> void: for n in c.get_children(): c.remove_child(n); n.queue_free()
func _corner(p: Control, x: float, y: float) -> void: # x and y: 0 left or top, 1 right or bottom
	_held = _held.filter(func(q): return is_instance_valid(q[0]) and q[0].is_inside_tree()); _held.append([p, x, y]); _hold()
var _held := [] # panels grow when their text finds its lines, so their corners are held in place all the time
func _hold() -> void:
	for q in _held:
		if not is_instance_valid(q[0]) or not q[0].is_inside_tree(): continue
		var m: Vector2 = q[0].get_combined_minimum_size(); var at := Vector2(lerpf(16, _all.size.x - m.x - 16, q[1]), lerpf(16, _all.size.y - m.y - 16, q[2]))
		if q[0].size != m or q[0].position != at: q[0].size = m; q[0].position = at
func _draw(got := {}) -> void:
	if _top == null or state == "gone": return
	_clear(_top); _clear(_low); var f: Dictionary = Roofs.PEOPLE[who]; var words := _say.text if _say and is_instance_valid(_say) else ""; var a: PanelContainer = ui.panel(13, 14, 9); _top.add_child(a); var h: HBoxContainer = ui.row(12); a.add_child(h); h.add_child(ui.low(ui.pic(f.icon, 74))); var c: VBoxContainer = ui.low(ui.col(1)); h.add_child(c); c.add_child(ui.lab(f.name, 24, UI.GOLD, ui.bold))
	if state == "play" and game: c.add_child(_score(1))
	else: var w: Label = ui.para(f.text, 17, UI.SOFT); w.custom_minimum_size.x = 210; c.add_child(w)
	_corner(a, 0, 0); var b: PanelContainer = ui.panel(13, 14, 9); _top.add_child(b); var q: HBoxContainer = ui.row(8); b.add_child(q)
	if state == "play": q.add_child(ui.pic("gold", 36)); q.add_child(ui.low(ui.lab("%d in the bowl" % (bet * 2), 20, UI.INK, ui.textb))); q.add_child(ui.gap(6))
	else: q.add_child(ui.pic("gold", 32)); q.add_child(ui.low(ui.lab(UI.short(v.res.gold), 20, UI.INK, ui.textb))); q.add_child(ui.gap(6))
	q.add_child(ui.pic("acorn", 34)); q.add_child(ui.low(ui.lab(str(v.acorns), 20, UI.INK, ui.textb))); q.add_child(ui.gap(6)); q.add_child(ui.key("?", "", "How to play", _rules, 40)); q.add_child(ui.key("", "no", "Get up", esc, 40)); _corner(b, 1, 0)
	match state:
		"seat": _seat_box()
		"play": _play_box()
		"over": _over_box(got)
	if words != "" and _say and _say.text == "": _say.text = words
	_quiet()
func _quiet() -> void: if _bubble and is_instance_valid(_bubble): _bubble.visible = _say.text != "" # nobody needs an empty bubble
var _bubble: PanelContainer
func _score(side: int) -> HBoxContainer: # houses, lantern and foxes of one player
	var h: HBoxContainer = ui.row(4)
	for i in Roofs.WIN: var p: TextureRect = ui.pic("house_1", 25, true); p.modulate = Color.WHITE if i < game.houses[side] else Color(.2, .16, .14, .8); h.add_child(p)
	if game.lantern[side]: h.add_child(ui.pic("p_lantern", 28))
	for i in game.foxes[side]: h.add_child(ui.pic("f_fox", 27))
	return h
func _line(to: Control) -> void: _say = ui.para("", 21); _say.custom_minimum_size.x = 420; to.add_child(_say)
func _seat_box() -> void: # who, how much, and who helps you
	var f: Dictionary = Roofs.PEOPLE[who]; var p: PanelContainer = ui.panel(14, 20, 14); _low.add_child(p); var c: VBoxContainer = ui.col(10); p.add_child(c); var t: Label = ui.para("“%s”" % f.hello, 21); t.custom_minimum_size.x = 860; c.add_child(t); c.add_child(ui.rule()); var h: HBoxContainer = ui.row(26); c.add_child(h)
	var a: VBoxContainer = ui.col(6); h.add_child(a); a.add_child(ui.head("Play with", 20)); var l: HBoxContainer = ui.row(7); a.add_child(l)
	for k in Roofs.ORDER:
		var yes := v.may_play(k); var b: Button = ui.key("", Roofs.PEOPLE[k].icon, Roofs.PEOPLE[k].name if yes else "Comes when %s are your friends" % Defs.FOLKS[Roofs.PEOPLE[k].folk].name.to_lower(), func(): seat(k), 62); ui.lit(b, k == who); l.add_child(b)
		if not yes: b.disabled = true; (b.get_child(0) as TextureRect).modulate = Color(.12, .09, .07, .9)
	h.add_child(ui.rule(true)); var d: VBoxContainer = ui.col(6); h.add_child(d); d.add_child(ui.head("Your bet", 20)); var m: HBoxContainer = ui.row(7); d.add_child(m)
	for n in Roofs.BETS: if n <= f.bet: m.add_child(_bet_key(n))
	h.add_child(ui.rule(true)); var e: VBoxContainer = ui.col(6); h.add_child(e); e.add_child(ui.head("Your helpers", 20)); var o: HBoxContainer = ui.row(7); e.add_child(o); var have := v.my_helpers()
	for k in Roofs.HELPERS:
		var q: Dictionary = Roofs.HELPERS[k]; var b: Button = ui.key("", q.icon, "%s. %s" % [q.name, q.text] if k in have else "Needs %s" % Defs.a(Defs.B[q.of[0]].name), func(): _choose(k), 52); ui.lit(b, k in mine); o.add_child(b)
		if not k in have: b.disabled = true; (b.get_child(0) as TextureRect).modulate = Color(.12, .09, .07, .9)
	c.add_child(ui.rule()); var z: HBoxContainer = ui.row(12); c.add_child(z); z.add_child(ui.pic("acorn", 30)); z.add_child(ui.low(ui.wide(ui.lab("Win and get %d acorn%s%s, and the whole bowl." % [f.acorns, "" if f.acorns == 1 else "s", " and 3 more for the first time" if v.games.get(who, [0, 0])[1] == 0 else ""], 18, UI.SOFT, ui.book)))); var go: Button = ui.but("Play for %d gold" % bet, start, "gold", 23, "dice"); go.disabled = v.res.gold < bet; z.add_child(go); _corner(p, .5, 1)
func _bet_key(n: int) -> Button: var b: Button = ui.key(str(n), "", "%d gold" % n, func(): bet = n; _draw(), 52); ui.lit(b, n == bet); b.disabled = v.res.gold < n; b.modulate = Color(1, 1, 1, .45) if b.disabled else Color.WHITE; return b
func _choose(k: String) -> void:
	if k in mine: mine.erase(k)
	else: mine.append(k); if mine.size() > 3: mine.pop_front()
	_draw()
func _play_box() -> void:
	var me := game.turn == 0; var idle := _wait <= 0 and _todo.is_empty(); var p: PanelContainer = ui.panel(13, 14, 12); _low.add_child(p); var c: VBoxContainer = ui.col(8); p.add_child(c); c.add_child(ui.mid(ui.lab("Your street", 19, UI.GOLD, ui.bold))); var s := _score(0); s.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(s); var n := game.now() if me and game.rolled() else {}
	var first := me and not game.rolled(); var a: Button = ui.but("Roll the dice" if first else "Roll again (%d left)" % game.rolls, roll, "green", 22, "dice"); var stuck := me and not first and game.rolls > 0 and game.dice.all(func(d): return d.keep or d.face == 5); a.disabled = not me or not idle or game.rolls <= 0 or game.lost() or stuck; a.custom_minimum_size.x = 250; c.add_child(a); if stuck: var tell: Label = ui.para("You keep them all. Click a die to let it go.", 16, UI.SOFT); tell.custom_minimum_size.x = 240; c.add_child(ui.mid(tell))
	var text := "That's it"
	if not n.is_empty(): text = "Nothing, stop" if not n.houses else ("Build a house" if n.houses == 1 else "Build two houses")
	var b: Button = ui.but(text, stop, "gold" if not n.is_empty() and n.houses else "brown", 22); b.disabled = not me or not idle or first or game.lost(); c.add_child(b); _corner(p, 1, 1)
	if not game.helpers[0].is_empty():
		var q: PanelContainer = ui.panel(13, 12, 10); _low.add_child(q); var h: HBoxContainer = ui.row(8); q.add_child(h)
		for k in game.helpers[0]: var w: Dictionary = Roofs.HELPERS[k]; var x: Button = ui.key("", w.icon, "%s. %s" % [w.name, w.text], func(): helper(k), 66); h.add_child(x); if not me or not idle or game.can_help(k) != "": x.modulate = Color(1, 1, 1, .5)
		_corner(q, 0, 1)
	var t: PanelContainer = ui.panel(12, 18, 8); _top.add_child(t); _bubble = t; _line(t); _say.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; if me and idle: _say.text = ("Your turn. %s" % ("Roll!" if game.dice.size() == 6 else "The foxes hide %d of your dice." % (6 - game.dice.size()))) if first else ("Click the dice you want to keep." if game.rolls > 0 and not game.dice.any(func(d): return d.keep) else "")
	_corner(t, .5, 0)
func _over_box(got: Dictionary) -> void:
	var f: Dictionary = Roofs.PEOPLE[who]; var won := game.winner == 0; var p: PanelContainer = ui.panel(14, 22, 16); _low.add_child(p); var c: VBoxContainer = ui.col(12); p.add_child(c); c.add_child(ui.mid(ui.head("You win!" if won else "%s wins" % f.name, 32))); var t: Label = ui.mid(ui.para("“%s”" % (f.lose if won else f.win), 22)); t.custom_minimum_size.x = 520; c.add_child(t)
	if won and not got.is_empty(): var h: HBoxContainer = ui.row(10); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(h); h.add_child(ui.pic("gold", 44)); h.add_child(ui.low(ui.lab("%d" % got.gold, 26, UI.INK, ui.textb))); h.add_child(ui.gap(12)); h.add_child(ui.pic("acorn", 48)); h.add_child(ui.low(ui.lab("%d" % got.acorns, 26, UI.INK, ui.textb))); if got.first: h.add_child(ui.low(ui.lab("for the first time", 18, UI.SOFT, ui.book)))
	var z: HBoxContainer = ui.row(12); z.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(z); var again: Button = ui.but("Play again", func(): state = "seat"; _build(0, 0); _build(1, 0); _drop_dice(); mood("calm"); start(), "green", 22, "dice"); again.disabled = v.res.gold < bet; z.add_child(again); z.add_child(ui.but("Somebody else", func(): state = "seat"; _build(0, 0); _build(1, 0); _drop_dice(); mood("calm"); _draw(), "brown", 20)); z.add_child(ui.but("Get up", leave, "brown", 20)); _corner(p, .5, 1)
func _drop_dice() -> void:
	for d in dice: d.n.queue_free()
	dice = []
func _leave_box() -> void: # the bowl stays on the table
	_clear(_low); var p: PanelContainer = ui.panel(14, 22, 16); _low.add_child(p); var c: VBoxContainer = ui.col(12); p.add_child(c); c.add_child(ui.mid(ui.para("Get up now? Then the gold in the bowl stays here.", 22))); (c.get_child(0) as Label).custom_minimum_size.x = 480; var z: HBoxContainer = ui.row(12); z.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(z); z.add_child(ui.but("Stay", func(): _draw(), "green", 22)); z.add_child(ui.but("Leave the gold", leave, "red", 20)); _corner(p, .5, 1)
func _rules() -> void: # everything on one card
	_clear(_low); var p: PanelContainer = ui.panel(14, 26, 18); _low.add_child(p); var c: VBoxContainer = ui.col(11); p.add_child(c); c.add_child(ui.head("Five Roofs", 28)); c.add_child(ui.para("Whoever has five houses first wins the bowl.", 21))
	for q in [[["wood", "stone", "c_crafts"], "make one house. You can build two in one turn."], [["wheat", "wheat"], "are as good as any one of these three."], [["f_fox"], "stays on the table. It runs to the other player and hides one of their dice."], [["f_fox", "f_fox", "f_fox"], "run off with your whole turn!"], [["p_lantern"], "keeps the next foxes away from you."]]:
		var h: HBoxContainer = ui.row(6); c.add_child(h); var x: HBoxContainer = ui.row(4); x.custom_minimum_size.x = 128; h.add_child(x); for k in q[0]: x.add_child(ui.pic(k, 38, true))
		h.add_child(ui.low(ui.lab(q[1], 20, UI.INK, ui.book)))
	c.add_child(ui.para("You roll up to three times. Click the dice you want to keep, or stop when you like it.", 19, UI.SOFT)); (c.get_child(c.get_child_count() - 1) as Label).custom_minimum_size.x = 640; var z: Button = ui.but("I see", func(): _draw(), "green", 21); z.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; c.add_child(z); _corner(p, .5, 1)
