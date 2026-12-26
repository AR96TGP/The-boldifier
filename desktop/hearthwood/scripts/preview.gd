class_name Preview
extends SubViewportContainer
# A building on its own, slowly turning, for the pages.
var g: Node; var _v: SubViewport; var _n: Node3D; var _cam: Camera3D; var _t := .0
func _ready() -> void:
	stretch = true; mouse_filter = Control.MOUSE_FILTER_IGNORE; _v = SubViewport.new(); _v.own_world_3d = true; _v.transparent_bg = true; _v.msaa_3d = Viewport.MSAA_4X; add_child(_v)
	_cam = Camera3D.new(); _cam.projection = Camera3D.PROJECTION_ORTHOGONAL; _cam.far = 60; var e := Environment.new(); e.background_mode = Environment.BG_CLEAR_COLOR; e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.86, .88, .97); e.ambient_light_energy = .62; _cam.environment = e; _v.add_child(_cam)
	var s := DirectionalLight3D.new(); s.light_color = Color(1, .92, .79); s.light_energy = 1.2; s.shadow_enabled = true; s.directional_shadow_max_distance = 50; s.shadow_normal_bias = 2; _v.add_child(s); s.look_at_from_position(Vector3(-.35, .95, .85) * 10, Vector3.ZERO); _n = Node3D.new(); _v.add_child(_n)
func show_it(o: Dictionary) -> void:
	for c in _n.get_children(): _n.remove_child(c); c.queue_free()
	var q := o.duplicate(); q.x = 0; q.y = 0; var body := Node3D.new(); _n.add_child(body); g.view.fill(body, q); var high: float = .1 + .54 + .45 * (o.lv - 1) + .75 if o.type == "house" else {"millbakery": 2.1, "townsquare": 2.6, "inn": 2.2, "bakershouse": 2.1, "windmill": 1.7, "tavern": 1.6, "hall": [0, 1.9, 2.6, 2.8, 4.4][mini(o.lv, 4)], "port": 1.3, "embassy": 1.9, "teahouse": 1.4, "boatbuilder": 1.3, "teagarden": 1.4, "harbour": 2.2, "embassy_forest": 2.5, "embassy_mountain": 2.4, "smithy": 1.8, "goldenmill": 2.1, "farmersmarket": 1.8, "stonecutter": 1.6, "forester": 1.7, "nightmarket": 2.2, "gingerbread": 1.7, "hotspringinn": 2.2, "elder": [0, 1.0, 2.3, 3.4][mini(o.lv, 3)], "moonfountain": 1.9, "startower": [0, 1.3, 2.1, 3.4][mini(o.lv, 3)]}.get(o.type, 1.3)
	if Defs.B[o.type].cat == "land": high = 0.0; for n in body.find_children("*", "MeshInstance3D", true, false): high = maxf(high, n.position.y + n.get_aabb().end.y)
	var wide := Vector2(o.w, o.d).length() + .5
	var shape := custom_minimum_size.x / maxf(custom_minimum_size.y, 1); _cam.size = maxf(wide / shape * 1.02, high * .80 + wide * .52); var at := Vector3(0, high * .42, 0); _cam.position = at + Vector3(1, .85, 1).normalized() * 25; _cam.look_at(at)
func _process(dt: float) -> void: _t += dt; _n.rotation.y = sin(_t * .35) * .9
