class_name Loft extends Node3D
# The stone floors on the roofs and in the air: what you walk on up there, the railings, the pillars and the stairs.
var g: View; var v: Village; var old := true; var body: Node3D; var paint: Image; var tex: ImageTexture; var stuff: ShaderMaterial
func _init(view: View) -> void:
	g = view; v = g.v; stuff = ShaderMaterial.new(); stuff.shader = load("res://shaders/loft.gdshader"); paint = Image.create(Defs.MAP * 6, Defs.MAP * 6 * (Blocks.BANDS - 1), false, Image.FORMAT_R8); paint.fill(Color.WHITE); tex = ImageTexture.create_from_image(paint); stuff.set_shader_parameter("paint", tex); stuff.set_shader_parameter("lanes", g.lanes_tex); stuff.set_shader_parameter("marks", g.marks_tex)
	for s in [v.floored, v.raised, v.removed, v.decked, v.roads, v.canals, v.built]: s.connect(func(_a): old = true)
	v.stepped.connect(func(): old = true); v.moved.connect(func(_o, _b): old = true); v.joined.connect(func(_o, _l): old = true)
static func spot(q: Vector2i) -> Vector3: return View.spot(q.x + .5, q.y + .5)
func _rail(q: Vector2i, i: int) -> bool: # an open edge gets a railing; where a stair or another floor begins, or beside a taller wall, there is none
	var p: Vector2i = q + Blocks.N4[i]; if v.stone[Blocks.at(p)] or v._climbs.get(q, []).any(func(e): return Blocks.down(e) == Blocks.down(p)): return false
	if v.is_canal(q.x, q.y): return false # here the water falls
	for b in range(Blocks.band(q.y) - 1, -1, -1): var o: Dictionary = v.b.get(v.bld[Blocks.at(Blocks.up(p, b))], {}); if o.get("type", "") == "house" and b + o.lv + 1 > Blocks.band(q.y): return false
	return true
func build() -> void:
	old = false; if body: body.queue_free(); body = null
	if v.lofts == 0 and v.steps.is_empty(): return
	body = Node3D.new(); add_child(body); var tops := [Mason.new(), Mason.new(), Mason.new()]; var trims := [Mason.new(), Mason.new(), Mason.new()]; for m in tops + trims: m.age = maxi(g.base_age(), 1)
	stuff.set_shader_parameter("age", g.base_age()); var i := v.stone.find(1); var l := []
	for n in [1, 2]: i = v.stone.find(n); while i >= 0: l.append(Vector2i(i % Defs.MAP, i / Defs.MAP)); i = v.stone.find(n, i + 1)
	for q in l:
		var c := spot(q); var canal := v.is_canal(q.x, q.y); var top: Mason = tops[v.stone[Blocks.at(q)]]; var trim: Mason = trims[v.stone[Blocks.at(q)]]
		if not canal: top.quad([c + Vector3(-.5, 0, -.5), c + Vector3(.5, 0, -.5), c + Vector3(.5, 0, .5), c + Vector3(-.5, 0, .5)], Color.WHITE)
		for n in 4: top.uv[-1 - n] = Vector2(Blocks.band(q.y), 0) if not canal else top.uv[-1 - n]
		var hangs := v.decks.has(q); if hangs: trim.box(c + Vector3(0, -.14 if not canal else -.42, 0), Vector3(1, .24 if not canal else .07, 1), Mason.CEIL[trim.age])
		for k in 4:
			var p: Vector2i = q + Blocks.N4[k]; if v.stone[Blocks.at(p)]: continue
			var at := Transform3D(Basis(Vector3.UP, Mason.TURN[k]), c); trim.add("lip", at)
			if _rail(q, k): trim.add("rail", at)
	for q in v.posts:
		var y := Blocks.under_floor(v, q); var c := spot(q); var t: Mason = trims[v.stone[Blocks.at(q)]]; var top_ := c.y - .26; t.add("base", Transform3D(Basis(), Vector3(c.x, y, c.z)))
		t.add("post", Transform3D(Basis.from_scale(Vector3(1, top_ - y, 1)), Vector3(c.x, y, c.z))); t.add("capital", Transform3D(Basis(), Vector3(c.x, top_, c.z)))
	for s in v.steps: _stair(trims[Blocks.level(v, Vector2i(s.tiles[0][0], s.tiles[0][1]))], s)
	for k in 3: for m in [[tops[k], stuff], [trims[k], g.clay]]: if m[0].vs.size(): var n := MeshInstance3D.new(); n.mesh = m[0].mesh(); n.material_override = m[1]; n.layers = 3; body.add_child(n); n.set_meta("lv", k)
	glass()
func glass() -> void: # what lies above the level you look at
	if body: for m in body.get_children():
		var on: bool = g.only >= 0 and m.get_meta("lv") > g.only; if on == m.get_meta("glass", false): continue
		m.set_meta("glass", on); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if on else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if on: m.set_meta("was", m.material_override)
		m.material_override = g.glassy if on else m.get_meta("was")
func _stair(m: Mason, s: Dictionary) -> void:
	var a := spot(Vector2i(s.tiles[0][0], s.tiles[0][1])); var w := Vector3(s.way[0], 0, s.way[1]); var yaw := atan2(w.x, w.z); var h := Blocks.high(s.n); var at := Transform3D(Basis(Vector3.UP, yaw), a)
	if s.kind == "wide":
		var run: float = s.tiles.size(); var n := int(run * 7)
		for i in n:
			var f := (i + 1.0) / n; var z := .5 - run + run * (i + .5) / n; m.add("step", at * Transform3D(Basis.from_scale(Vector3(1, h * f, run / n)), Vector3(0, 0, z)))
			for e in [-.41, .41]: m.add("cheek", at * Transform3D(Basis.from_scale(Vector3(1, h * f + .13, run / n)), Vector3(e, 0, z)))
	else: # a small tower with a winding stair inside
		m.box(Vector3(0, h / 2 + .3, 0), Vector3(.62, h + .6, .62), Mason.STONE[m.age], 0, at); for x in [-.3, .3]: for z in [-.3, .3]: m.box(Vector3(x, h / 2 + .3, z), Vector3(.08, h + .6, .08), Mason.PALE[m.age], 0, at)
		m.add("door", at * Transform3D(Basis(Vector3.UP, PI), Vector3(0, .1, .08))); m.add("door", at * Transform3D(Basis(), Vector3(0, h + .06, -.08)))
		for i in s.n: for e in [-1, 1]: m.add("lancet", at * Transform3D(Basis(Vector3.UP, PI / 2 * e), Vector3(.31 * e, .32 + i * .45, 0)))
		m.add("spire", at * Transform3D(Basis(), Vector3(0, h + .6, 0)))
func frame() -> void:
	if old: build()
	for k in ["t", "night", "focus", "building"]: var x = g.ground.get_shader_parameter(k); if x != null: stuff.set_shader_parameter(k, x)
