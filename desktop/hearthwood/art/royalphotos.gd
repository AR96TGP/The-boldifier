# Photos of the stone buildings, the royal decorations and a canal, for painting icons after them: OUT=folder PART=0 (and 1) xvfb-run <godot> --path . -s art/royalphotos.gd
extends SceneTree
const SHEETS := [["house_1", "home_corner_1", "home_zig_2", "home_ell_3", "home_manor_4", "veg_1", "farm_1", "fishing_1", "windmill_1"],
	["bakery_1", "barn_1", "lumber_1", "quarry_1", "sawmill_1", "well_1", "garden_1", "bench_1", "market_1"],
	["tavern_1", "hall_4", "dock_1", "port_1", "embassy_1", "embassy_forest_1", "embassy_mountain_1", "teahouse_1", "boatbuilder_1"],
	["millbakery_1", "inn_1", "farmstead_1", "beergarden_1", "townsquare_1", "bakershouse_1", "piekitchen_1", "timberyard_1", "teagarden_1"],
	["harbour_1", "greenhouse_1", "beekeeper_1", "smithy_1", "bathhouse_1", "goldenmill_1", "farmersmarket_1", "stonecutter_1", "forester_1"],
	["rosefountain_1", "nightmarket_1", "orchidhouse_1", "gingerbread_1", "sculptor_1", "hotspringinn_1"],
	["d_royalbanner", "d_balustrade", "d_royallamp", "d_crownhedge", "d_lion", "d_knight", "d_rosegate", "d_royalfountain", "canal"]]
var V
func _initialize() -> void:
	var m: Node = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true; m.new_village(); m.set_process(false); m.ui.visible = false; V = m.view; V.royal = true; V.front = 999.0; V.visible = false; root.disable_3d = true
	var part := int(OS.get_environment("PART")); var n := 0
	for i in SHEETS.size():
		for k in SHEETS[i]:
			n += 1; if n % 2 != part: continue
			await _photo(m, k)
	print("IC done"); quit()
func _mi(k: String, at := Transform3D()) -> MeshInstance3D: var q := MeshInstance3D.new(); q.mesh = V.model(k); q.transform = at; return q
func _photo(m: Node, k: String) -> void:
	var vp := SubViewport.new(); vp.size = Vector2i.ONE * 680; vp.transparent_bg = true; vp.own_world_3d = true; vp.msaa_3d = Viewport.MSAA_8X; vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS; root.add_child(vp); var n := Node3D.new(); vp.add_child(n)
	if k.begins_with("d_"): n.add_child(_mi(k))
	elif k == "canal": # a spring, three tiles, a boat
		for i in 3:
			var at := Vector3(i, 0, 0); n.add_child(_mi("royal/canal_low", Transform3D(Basis(Vector3.UP, 0), at))); n.add_child(_mi("royal/canal_low", Transform3D(Basis(Vector3.UP, PI), at)))
			var w := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = Vector3(1, .02, .8); var sm := StandardMaterial3D.new(); sm.albedo_color = Color("5fb9cf"); b.material = sm; w.mesh = b; w.position = at + Vector3(0, -.09, 0); n.add_child(w)
		n.add_child(_mi("royal/canal_spring", Transform3D(Basis(Vector3.UP, -PI / 2), Vector3.ZERO))); n.add_child(_mi("royal/canal_boat_0", Transform3D(Basis(Vector3.UP, PI / 2), Vector3(1.45, -.08, 0))))
	else:
		var t: String = k.left(-2); var o: Dictionary
		if k == "house_1" or k.begins_with("home_"): var a: PackedStringArray = k.split("_"); o = m.v.fresh("house", 0, 0); o.shape = "one" if k == "house_1" else a[1]; o.lv = 1 if k == "house_1" else int(a[2]); o["var"] = {"house_1": 0, "home_corner_1": 1, "home_zig_2": 2, "home_ell_3": 3, "home_manor_4": 0}[k]; var z := Homes.size(o.shape, 0); o.w = z.x; o.d = z.y; o.garden = not Homes.garden(o.shape, 0).is_empty()
		else: o = m.v.fresh(t, 0, 0); o.lv = int(k.right(1))
		V.fill(n, o)
	var box := AABB(); var first := true
	for q in n.find_children("*", "MeshInstance3D", true, false): var b: AABB = n.global_transform.affine_inverse() * q.global_transform * q.get_aabb(); box = b if first else box.merge(b); first = false
	var cam := Camera3D.new(); vp.add_child(cam); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; var c := n.global_transform * box.get_center(); cam.look_at_from_position(c + Vector3(1, .98, 1).normalized() * 20, c); var inv := cam.global_transform.affine_inverse(); var lo := Vector2.INF; var hi := -Vector2.INF
	for i in 8: var p := inv * (n.global_transform * box.get_endpoint(i)); lo = lo.min(Vector2(p.x, p.y)); hi = hi.max(Vector2(p.x, p.y))
	cam.size = maxf(hi.x - lo.x, hi.y - lo.y) * 1.03; var mid := (lo + hi) * .5; cam.global_position += cam.global_basis.x * mid.x + cam.global_basis.y * mid.y
	var l := DirectionalLight3D.new(); vp.add_child(l); l.look_at_from_position(Vector3(-2.2, 5, 4), Vector3.ZERO); l.light_energy = 1.25; l.light_color = Color(1, .95, .85); l.shadow_enabled = true; l.directional_shadow_max_distance = 40
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_CLEAR_COLOR; e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color(.86, .88, .97); e.environment.ambient_light_energy = .62; vp.add_child(e)
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw; vp.get_texture().get_image().save_png(OS.get_environment("OUT") + "/" + k + ".png"); vp.queue_free()
