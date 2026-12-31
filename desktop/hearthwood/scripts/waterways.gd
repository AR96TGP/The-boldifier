class_name Waterways extends Node3D
# How canals look: water between walls of stone, and edges that change by themselves with what stands beside them.
const TURN := [PI, PI / 2, 0.0, -PI / 2] # the pieces are made for the south side; north, east, south, west
const HUMP := .12; const OPEN := ["spring", "mouth", "brink"]
var g: View; var v: Village; var old := true; var born := {}; var info: Image; var tex: ImageTexture; var parts: Node3D; var wet: ShaderMaterial; var fall: ShaderMaterial; var boats := []; var fleet := []; var edges := {}; var drops := []; var springs := []; var on := {} # on: tiles of a river bank that a canal goes through
func _init(view: View) -> void:
	g = view; v = g.v; info = Image.create(Defs.MAP, Blocks.ROWS, false, Image.FORMAT_RGBA8); info.fill(Color(0, .502, .502)); tex = ImageTexture.create_from_image(info); wet = ShaderMaterial.new(); wet.shader = load("res://shaders/canal.gdshader"); fall = ShaderMaterial.new(); fall.shader = load("res://shaders/fall.gdshader"); g.ground.set_shader_parameter("canal", tex)
	for k in ["canal", "canal_soft"]: wet.set_shader_parameter(k, tex)
	for k in ["screen", "mirror", "level", "reflect_on"]: var x = g.water.get_shader_parameter(k); if x != null: wet.set_shader_parameter(k, x)
	for i in v.dug: born[Vector2i(i % Defs.MAP, i / Defs.MAP)] = -9.0
	v.canals.connect(_dug); for s in [v.roads, v.removed]: s.connect(func(_a): old = true)
	v.built.connect(func(_o): old = true); v.moved.connect(func(_o, _b): old = true); v.joined.connect(func(_o, _l): old = true)
func _dug(l: Array) -> void:
	old = true; var i := 0
	for q in l:
		g._nature(q.x, q.y); g._grass(q.x, q.y); g._puff(View.spot(q.x + .5, q.y + .5), 3)
		if v.is_canal(q.x, q.y): born[q] = g.t + .25 + i * .07; i += 1
		else: born.erase(q)
	g._roads(l) # the paint of the streets ends at the water
static func hump(u: float) -> float: return HUMP * (1 + cos(TAU * u)) # u from the middle of the bridge
func lift(x: float, y: float) -> float: # how high a street is here: x and y in tiles
	var q := Vector2i(floori(x), floori(y)); if not v.is_canal(q.x, q.y): return .075 if v.is_water(q.x, q.y) else 0.0
	return hump((x - q.x if Canals.over(v, q.x, q.y) else y - q.y) - .5)
func _kind(q: Vector2i, i: int) -> String: # what this side of a tile looks like
	var p := q + Canals.N4[i]; if v.is_canal(p.x, p.y): return ""
	if v.is_water(p.x, p.y) and not Canals.mouth(v, q, i).is_empty(): return "mouth"
	if Canals.fall_to(v, q, i).x >= 0: return "brink"
	if Canals.spring_of(v, q) == q and i == _spring_side(q): return "spring"
	if v.is_road(q.x, q.y) and (i % 2 == 1) == Canals.over(v, q.x, q.y): return "wall"
	if v.is_road(p.x, p.y): return "rail"
	var o: Dictionary = v.b.get(v.bld[p.y * Defs.MAP + p.x], {}) if Village.inside(p.x, p.y) else {}
	if o.is_empty() or Defs.B[o.type].cat == "land" or o.type == "garden" or o.type == "house" and o.garden and p in v.garden_tiles(o): return "low"
	return "quay"
func _spring_side(q: Vector2i) -> int: # opposite the canal, but better where you can see its face
	var free := range(4).filter(func(i): return not v.is_canal(q.x + Canals.N4[i].x, q.y + Canals.N4[i].y)); var far := 0
	for i in 4: if not i in free: far = (i + 2) % 4
	for i in [far if far in [0, 3] else -1, 0, 3, far]: if i in free: return i
	return free[0] if not free.is_empty() else 0
func build() -> void:
	old = false; g._glass_for = ""; if parts: parts.queue_free(); parts = null
	info.fill(Color(0, .502, .502)); edges = {}; drops = []; springs = []; var before := on; on = {}
	if v.dug.is_empty(): tex.update(info); fleet = []; for m in boats: m.visible_instance_count = 0
	if v.dug.is_empty(): return
	parts = Node3D.new(); add_child(parts); var put := {}; var water := []; var flow := _flow()
	for i in v.dug:
		var q := Vector2i(i % Defs.MAP, i / Defs.MAP); _lv = Blocks.level(v, q); var c := View.spot(q.x + .5, q.y + .5); var bridge: bool = v.is_road(q.x, q.y); var k := []; var f: Vector2 = flow.get(q, Vector2.ZERO)
		info.set_pixel(q.x, q.y, Color(1, .502 + f.x * .4, .502 + f.y * .4)); water.append([_lv, c, born.get(q, -9.0)])
		for s in 4: k.append(_kind(q, s))
		edges[q] = k
		for s in 4:
			var p: Vector2i = q + Canals.N4[s]; var at := Transform3D(Basis(Vector3.UP, TURN[s]), c); var right: String = k[(s + 3) % 4]
			if k[s] == "mouth":
				var l := Canals.mouth(v, q, s); var end: Vector2i = l.pop_back(); info.set_pixel(end.x, end.y, Color(.5, .502, .502)); var c2 := c
				for e in l:
					var c3 := View.spot(e.x + .5, e.y + .5); on[e] = true; info.set_pixel(e.x, e.y, Color(1, .502 + f.x * .4, .502 + f.y * .4)); water.append([_lv, c3, born.get(q, -9.0)]); c2 = c3; g._nature(e.x, e.y); g._grass(e.x, e.y)
					for side in [1, 3]: _add(put, "canal_low", Transform3D(Basis(Vector3.UP, TURN[(s + side) % 4]), c3))
				for turn in [s, (s + 1) % 4]: _add(put, "canal_post", Transform3D(Basis(Vector3.UP, TURN[turn]), c2)) # two posts at the entrance
			elif k[s] == "brink": _long_fall(q, s, c)
			elif k[s] != "": _add(put, "canal_" + k[s], at)
			if k[s] == "spring": springs.append([at, born.get(q, -9.0), _lv])
			if bridge and (s % 2 == 0) == Canals.over(v, q.x, q.y) and not (v.is_canal(p.x, p.y) and v.is_road(p.x, p.y) and Canals.over(v, p.x, p.y) == Canals.over(v, q.x, q.y)): _add(put, "canal_para", at)
			var two := q + Canals.N4[s] + Canals.N4[(s + 3) % 4]; if bridge: continue
			if k[s] != "" and right != "" and not k[s] in OPEN and not right in OPEN: _add(put, "canal_post", at)
			elif k[s] == "" and right == "" and not v.is_canal(two.x, two.y): _add(put, "canal_inner", at)
		if bridge: _add(put, "canal_bridge", Transform3D(Basis(Vector3.UP, 0.0 if Canals.over(v, q.x, q.y) else PI / 2), c))
	for e in before: if not on.has(e): g._grass(e.x, e.y)
	for k in put: var m := g.many(g.model(View.dressed(k.get_slice("|", 0), maxi(g.base_age(), 1))), put[k].size()); m.reparent(parts); m.set_meta("lv", int(k.get_slice("|", 1))); for i in put[k].size(): m.multimesh.set_instance_transform(i, put[k][i])
	for n in 3: _lv = n; _water(water.filter(func(w): return w[0] == n).map(func(w): return [w[1], w[2]]))
	tex.update(info)
	for s in springs: _fall(s[0]); parts.get_child(-1).set_meta("lv", s[2])
	if boats.is_empty(): for k in 2: var m := g.many(g.model(View.dressed("canal_boat_%d" % k, 1)), 6); m.reparent(self); m.custom_aabb = AABB(Vector3(-60, -2, -60), Vector3(120, 5, 120)); boats.append(m.multimesh)
	fleet = fleet.filter(func(b): return v.is_canal(b.at.x, b.at.y))
func _add(put: Dictionary, k: String, at: Transform3D) -> void:
	k += "|%d" % _lv
	if not put.has(k): put[k] = []
	put[k].append(at)
func _flow() -> Dictionary: # away from the spring, and once around in a ring
	var out := {}; Canals.sources(v)
	for a in v._from_where:
		var from: Vector2i = v._from_where[a] if v._from_where[a] is Vector2i else a; var line := [from]; var seen := {from: true}
		while not line.is_empty():
			var q: Vector2i = line.back(); var next := Vector2i(-1, -1)
			for s in Canals.N4: if v.is_canal(q.x + s.x, q.y + s.y) and not seen.has(q + s): next = q + s; break
			if next.x < 0: line.pop_back(); continue
			seen[next] = true; line.append(next); if not out.has(q): out[q] = Vector2(next - q)
			out[next] = Vector2(next - q)
	return out
var _lv := 0
func _water(l: Array) -> void:
	if l.is_empty(): return
	var pl := PlaneMesh.new(); pl.size = Vector2(1.002, 1.002); var bed := BoxMesh.new(); bed.size = Vector3(1, .02, 1); var bm := StandardMaterial3D.new(); bm.albedo_color = Color("b9c2b4"); bm.roughness = 1; bed.material = bm
	for q in [[pl, View.LEVEL - .003], [bed, -.375]]:
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = q[0] == pl; mm.mesh = q[0]; mm.instance_count = l.size(); var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.layers = 4 if q[0] == pl else 3; if q[0] == pl: mi.material_override = wet
		for i in l.size(): mm.set_instance_transform(i, Transform3D(Basis(), l[i][0] + Vector3(0, q[1], 0))); if q[0] == pl: mm.set_instance_custom_data(i, Color(l[i][1], 0, 0, 0))
		mi.set_meta("lv", _lv); parts.add_child(mi)
func _fall(at: Transform3D) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var n := 8
	for i in n:
		for e in [[i, 0], [i + 1, 0], [i, 1], [i + 1, 0], [i + 1, 1], [i, 1]]: var f: float = e[0] / float(n); st.set_uv(Vector2(e[1], f * 1.6)); st.set_normal(Vector3(0, .4, -1)); st.add_vertex(Vector3((e[1] - .5) * (.085 + .05 * f), .285 - .375 * f * f, .275 - .15 * f))
	for e in [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]: st.set_uv(Vector2(3 + e[0], 1 + e[1])); st.set_normal(Vector3.UP); st.add_vertex(Vector3(e[0] * .17, View.LEVEL + .006, .125 + e[1] * .13))
	var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = fall; m.transform = at; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.layers = 3; parts.add_child(m)
func _long_fall(q: Vector2i, s: int, c: Vector3) -> void: # over the edge of a floor: down into a canal, or into a small round pool
	drops.append(c); var to := Canals.fall_to(v, q, s); var into := v.is_canal(to.x, to.y); var low := View.spot(to.x + .5, to.y + .5).y + (View.LEVEL if into else .10) - c.y; var top := View.LEVEL; var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var n := 14; var line := [Vector2(.30, top + .004)]
	for i in n: var f := (i + 1.0) / n; line.append(Vector2(.50 + .26 * sqrt(f), lerpf(top, low, f * f)))
	for i in line.size() - 1:
		for e in [[i, 0], [i + 1, 0], [i, 1], [i + 1, 0], [i + 1, 1], [i, 1]]: var a: Vector2 = line[e[0]]; st.set_uv(Vector2(e[1], e[0] * absf(low - top) / n * 1.4)); st.set_normal(Vector3(0, .4, 1)); st.add_vertex(Vector3((e[1] - .5) * .70, a.y, a.x))
	for e in [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]: st.set_uv(Vector2(3 + e[0], 1 + e[1])); st.set_normal(Vector3.UP); st.add_vertex(Vector3(e[0] * .40, low + .008, .80 + e[1] * .30))
	var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = fall; m.transform = Transform3D(Basis(Vector3.UP, TURN[s]), c); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.layers = 3; m.set_meta("lv", _lv); parts.add_child(m)
	if into: return
	g._nature(to.x, to.y); var r := Mason.new(); var at := View.spot(to.x + .5, to.y + .5); at += (c - at) * Vector3(1, 0, 1) * .18; for i in 12: r.box(Vector3(0, .07, .36), Vector3(.20, .15, .09), Color("ebe1ce") if i % 2 else Color("d9cdb7"), 0, Transform3D(Basis(Vector3.UP, TAU * i / 12), at))
	for i in 12: var a := TAU * i / 12; var b := TAU * (i + 1) / 12; r.quad([at + Vector3(0, .10, 0), at + Vector3(cos(b), 0, sin(b)) * .34 + Vector3(0, .10, 0), at + Vector3(cos(a), 0, sin(a)) * .34 + Vector3(0, .10, 0), at + Vector3(0, .10, 0)], Color("6fb4bd"))
	var pool := MeshInstance3D.new(); pool.mesh = r.mesh(); pool.material_override = g.clay; pool.layers = 3; pool.set_meta("lv", Blocks.level(v, to)); parts.add_child(pool)
func see() -> void: if parts: for m in parts.get_children(): m.visible = g.only < 0 or m.get_meta("lv", 0) <= g.only
# ---- the little boats: they keep to the right, turn round at the end and duck under every bridge
func _next(q: Vector2i, back: int) -> int:
	var l := range(4).filter(func(i): var p: Vector2i = q + Canals.N4[i]; return i != back and v.is_canal(p.x, p.y) and Canals.spring_of(v, p) != p)
	return l.pick_random() if not l.is_empty() else back
func frame(dt: float, going: float) -> void:
	if old: build()
	for k in ["field", "half_size", "sky", "light_tint", "bump", "focus", "t", "night"]: var x = g.water.get_shader_parameter(k); if x != null: wet.set_shader_parameter(k, x)
	fall.set_shader_parameter("t", g.t); fall.set_shader_parameter("night", g.night); if v.dug.is_empty(): return
	var want := mini(8, v.dug.size() / 7) if g.night < .6 else mini(3, v.dug.size() / 14)
	if fleet.size() < want and randf() < dt * .8:
		var i: int = v.dug.pick_random(); var q := Vector2i(i % Defs.MAP, i / Defs.MAP); var o := range(4).filter(func(s): return v.is_canal(q.x + Canals.N4[s].x, q.y + Canals.N4[s].y))
		if not o.is_empty() and Canals.spring_of(v, q) != q and g.t - born.get(q, 0.0) > 3 and not fleet.any(func(b): return b.at == q): var a: int = o.pick_random(); fleet.append({"at": q, "a": a, "b": _next(q, a), "p": 0.0, "k": randi() % 2, "yaw": null, "wait": 0.0, "age": 0.0, "end": INF, "duck": 1.0})
	if fleet.size() > want: for b in fleet.slice(want): b.end = minf(b.end, b.age + 1.5)
	var n := [0, 0]
	for b in fleet.duplicate():
		b.age += dt; if b.age > b.end or not v.is_canal(b.at.x, b.at.y): fleet.erase(b); continue
		if b.wait > 0: b.wait -= dt
		else: b.p += going * .55
		if b.p >= 1:
			b.p -= 1; b.at += Canals.N4[b.b]; b.a = (b.b + 2) % 4; if not v.is_canal(b.at.x, b.at.y): fleet.erase(b); continue
			b.b = _next(b.at, b.a)
			if Canals.N4.any(func(s): var o: Dictionary = v.b.get(v.bld[(b.at.y + s.y) * Defs.MAP + b.at.x + s.x], {}) if Village.inside(b.at.x + s.x, b.at.y + s.y) else {}; return o.get("type", "") == "dock") and randf() < .6: b.wait = 3.5
		var A := Vector2(Canals.N4[b.a]) * .5; var B := Vector2(Canals.N4[b.b]) * .5; var f: float = b.p; var dir := (-A * (1 - f) + B * f).normalized() if b.a != b.b else -A.normalized() * (1 if f < .5 else -1); var p := A * (1 - f) * (1 - f) + B * f * f
		if b.a == b.b: p = A * absf(1 - 2 * f) # to the end, and back
		var yaw := atan2(-dir.x, -dir.y); b.yaw = yaw if b.yaw == null else lerp_angle(b.yaw, yaw, minf(1, dt * 5)); var right := Vector2(cos(b.yaw), -sin(b.yaw)) * .15; p += right
		var low := 1.0; for q in [b.at, b.at + Canals.N4[b.a], b.at + Canals.N4[b.b]]: if v.is_canal(q.x, q.y) and v.is_road(q.x, q.y): low = minf(low, lerpf(.42, 1.0, smoothstep(.55, .95, (Vector2(b.at) + p).distance_to(Vector2(q)))))
		b.duck = lerpf(b.duck, low, minf(1, dt * 8)); var s := smoothstep(0, 1, b.age) * smoothstep(0, 1, b.end - b.age) + .001; if n[b.k] >= 6 or g._too_high(b.at): continue
		boats[b.k].set_instance_transform(n[b.k], Transform3D((Basis(Vector3.UP, b.yaw) * Basis(Vector3.BACK, sin(g.t * 1.7 + b.at.x) * .035)).scaled(Vector3(s, s * b.duck, s)), View.spot(b.at.x + .5 + p.x, b.at.y + .5 + p.y) + Vector3(0, View.LEVEL + .005 + sin(g.t * 1.4 + b.at.y) * .006, 0))); n[b.k] += 1
	for k in 2: boats[k].visible_instance_count = n[k]
