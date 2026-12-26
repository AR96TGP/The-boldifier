extends SceneTree
# Pictures of a finished village: SHOTS=folder PART=0..3
var m: Node
func shot(k: String) -> void:
	for i in 3: await process_frame
	root.get_texture().get_image().save_png("%s/%s.png" % [OS.get_environment("SHOTS"), k])
func _initialize() -> void: go()
func go() -> void:
	seed(4); var part := int(OS.get_environment("PART")); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true; m.view.v.clock = .3
	if part == 0: await shot("start"); m.ui.help(); await shot("help"); m.ui.settings(); await shot("settings"); quit(); return
	var v := Village.new(int(OS.get_environment("SEED")) if OS.has_environment("SEED") else 42); var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); v.rank = 2; v.goal = 13; v.res = {"gold": 9e4, "food": 640.0, "wood": 9e4, "stone": 9e4, "planks": 9e4, "bread": 320.0, "wheat": 210.0, "flour": 140.0}
	for y in [-7, 0, 5, 10]: v.build_roads(range(-11, 12).map(func(i): return Vector2i(cx + i, cy + y)))
	for x in [-11, -3, 5, 11]: v.build_roads(range(-7, 11).map(func(i): return Vector2i(cx + x, cy + i)))
	var plan := ["house", "house", "house", "market", "house", "house", "tavern", "house", "house", "house", "house", "well", "bakery", "house", "house", "garden", "house", "house", "house", "house", "windmill", "house", "house", "house", "veg", "house", "house", "bench", "house", "house", "farm", "house", "house", "house", "house", "sawmill", "house", "house", "garden", "house", "house", "house", "lumber", "house", "house", "bench", "house", "house", "house", "fishing", "house", "house", "quarry", "house", "house", "house", "house", "well", "house", "house"]
	var r := RandomNumberGenerator.new(); r.seed = 9; var many := 0
	for t in plan:
		var top := 1e9; var best := {}
		for y in range(maxi(1, cy - 12), mini(46, cy + 14)):
			for x in range(maxi(1, cx - 14), mini(46, cx + 14)):
				var q := Vector2(x + 1 - cx, y - cy - 1).length() + r.randf() * 2; if q > top: continue
				var o := v.fresh(t, x, y); if v.fits(o) != "": continue
				var on := v.on_road(o); var m := v.mates(o) if t == "house" else []
				if t == "house" and many % 4 != 0 and m.is_empty(): q += 50
				if not on and m.is_empty(): q += 1.5 if Defs.B[t].w == 1 and t != "house" else 99.0
				if q < top: top = q; best = o
		if best.is_empty(): continue
		var m2 := v.mates(best)
		if t == "house" and many % 4 != 0 and not m2.is_empty(): v.join(best, m2[0], r.randi() % 2)
		else:
			best.turn = v.facing(best) if best.w == best.d else 0; var o := v.put(best)
		if t == "house": many += 1
	for o in v.b.values():
		if o.type != "house": continue
		var n := Homes.squares(o.shape); o.lv = 1 + r.randi() % (4 if n > 1 else 3)
		if part == 2 and n < 4: o.lv = 1
		elif v.why_no_garden(o) == "" and not Homes.garden(o.shape, o.turn).is_empty() and r.randf() < .8: v.plant_garden(o)
	v.pop = 150; v.res.gold = 1280.0; v.res.wood = 460.0; v.res.stone = 388.0; v.res.planks = 215.0; v.happy = 84; v.tick(); v.clock = .3; m._show(v); m.slot = 0; m.resume()
	for i in 90: m.view._spawn()
	for w in m.view.walkers: w.p = r.randf() * (w.path.size() - 1.2)
	var c := View.spot(cx + .5, cy + 1.5); for i in 30: m.view._sky(.3)
	m.set_process(false); var V = m.view; V.yaw = 0.0; V.size = float(OS.get_environment("SIZE")) if OS.has_environment("SIZE") else 40.0; V.zoom = V.size; V.at = Vector3(15, 0, 6); V.goto = V.at
	V.frame(.016, 0.0); V.at = Vector3(27, 0, 8); V.cam.size = V.size; V.cam.position = V.at + Vector3(1, .98, 1).normalized() * 120; V.cam.look_at(V.at)
	if V.cam2: V.cam2.size = V.size; V.cam2.far = 260
	var A := Rect2(24, 0, 24, 24); _clouds(V, [Rect2(-24, -24, 48, 48), A], A); _edge(V, A)
	var best := Vector2(36, 12); var top := -1.0
	for z in range(5, 18): for x in range(28, 43):
		var free := 6.0; for q in V.v.land.things: if q[0].left(4) in ["pine", "oak_", "birc", "blos"]: free = minf(free, Vector2(q[1], q[2]).distance_to(Vector2(x, z)))
		free = minf(free, V.v.land.at(V.v.land.d, x, z)) - Vector2(x - 35, z - 11).length() * .12; if free > top: top = free; best = Vector2(x, z)
	print("tree at ", best, " free ", top); var tree := MeshInstance3D.new(); tree.mesh = V.model("elder_3"); tree.scale = Vector3.ONE * 1.35; tree.position = Vector3(best.x, 0, best.y); V.stage.add_child(tree)
	for i in 6: var f := MeshInstance3D.new(); f.mesh = V.model("folk_%d" % i); var w := .35 + i * .42; f.position = Vector3(best.x + 2.6 * sin(w), 0, best.y + 2.6 * cos(w)); f.rotation.y = w + PI; V.stage.add_child(f)
	for i in 6: await process_frame
	await shot("land-clouds")
	var t: VBoxContainer = m.ui._talk("w_forester", "The old forester", "The clouds are gone! Behind them I found a very old tree. It could be yours, if you look after it."); var f: HBoxContainer = m.ui.row(10); t.add_child(f); f.add_child(m.ui.but("Look at it", func(): pass, "green", 22)); f.add_child(m.ui.but("Later", func(): pass, "brown", 22)); m.ui.hud.visible = true
	await shot("land-talk"); quit()
func _clouds(V, mine: Array, _new: Rect2) -> void: # soft clay clouds over everything that is not yours yet
	var r := RandomNumberGenerator.new(); r.seed = 11; var l := []; var x := -80.0
	while x < 88:
		var z := -80.0
		while z < 88:
			var p := Vector2(x + r.randf_range(-.8, .8), z + r.randf_range(-.8, .8)); var near := 99.0
			for q in mine: var c: Vector2 = p.clamp(q.position, q.end); near = minf(near, p.distance_to(c))
			var thick := smoothstep(1.6, 7.0, near + 1.6 * sin(x * .31 + z * .17) + 1.1 * sin(z * .43 - x * .2))
			if near > 1.4 and r.randf() < thick * 1.15: var s := (r.randf_range(1.5, 2.5) if r.randf() < .6 else r.randf_range(.8, 1.3)) * (.45 + .55 * thick); l.append(Transform3D(Basis().scaled(Vector3(s, s * .8, s)), Vector3(p.x, .7 + thick * .9 + r.randf() * .9 + .5 * sin(p.x * .7) * sin(p.y * .6), p.y)))
			z += 1.4
		x += 1.4
	var sm := SphereMesh.new(); sm.radius = 1; sm.height = 2; sm.radial_segments = 28; sm.rings = 14; var sh := Shader.new(); sh.code = "shader_type spatial; render_mode unshaded; varying vec3 wn; varying float wy; void vertex() { wn = normalize((MODEL_MATRIX * vec4(NORMAL / vec3(1.0), 0.0)).xyz); wy = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y; } void fragment() { float l = dot(normalize(wn), normalize(vec3(-.25, .95, .35))) * .5 + .5; float k = smoothstep(.42, 1.0, l) * .74 + smoothstep(.6, 3.4, wy) * .26; vec3 c = mix(vec3(.60, .69, .88), vec3(.84, .885, .965), smoothstep(0.0, .55, k)); c = mix(c, vec3(1.0, .985, .955), smoothstep(.5, .98, k)); ALBEDO = pow(c, vec3(2.2)); }"; var m2 := ShaderMaterial.new(); m2.shader = sh; sm.material = m2
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = sm; mm.instance_count = l.size(); for i in l.size(): mm.set_instance_transform(i, l[i])
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; V.stage.add_child(mi); print("clouds ", l.size())
func _edge(V, a: Rect2) -> void: # a golden line where the new land ends
	var g := StandardMaterial3D.new(); g.albedo_color = Color("e8b13c"); g.emission_enabled = true; g.emission = Color("ffb52e"); g.emission_energy_multiplier = .55; var bm := CapsuleMesh.new(); bm.radius = .11; bm.height = 1.0; bm.material = g
	for i in 16: var k := .75 + i * 1.5; for q in [[Vector2(a.position.x + k, a.position.y), 0], [Vector2(a.position.x + k, a.end.y), 0], [Vector2(a.position.x, a.position.y + k), 1], [Vector2(a.end.x, a.position.y + k), 1]]:
			if V.v.land.at(V.v.land.d, q[0].x, q[0].y) < .1: continue
			var m := MeshInstance3D.new(); m.mesh = bm; m.position = Vector3(q[0].x, .07, q[0].y); m.rotation = Vector3(PI / 2, 0, 0) if q[1] else Vector3(0, 0, PI / 2); V.stage.add_child(m)
