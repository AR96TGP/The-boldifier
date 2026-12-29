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
	body = Node3D.new(); add_child(body); var tops := [Mason.new(), Mason.new(), Mason.new()]; var trims := [Mason.new(), Mason.new(), Mason.new()]; var i := v.stone.find(1); var l := []
	for n in [1, 2]: i = v.stone.find(n); while i >= 0: l.append(Vector2i(i % Defs.MAP, i / Defs.MAP)); i = v.stone.find(n, i + 1)
	for q in l:
		var c := spot(q); var canal := v.is_canal(q.x, q.y); var top: Mason = tops[v.stone[Blocks.at(q)]]; var trim: Mason = trims[v.stone[Blocks.at(q)]]
		if not canal: top.quad([c + Vector3(-.5, 0, -.5), c + Vector3(.5, 0, -.5), c + Vector3(.5, 0, .5), c + Vector3(-.5, 0, .5)], Color.WHITE)
		for n in 4: top.uv[-1 - n] = Vector2(Blocks.band(q.y), 0) if not canal else top.uv[-1 - n]
		var hangs := v.decks.has(q); if hangs: trim.box(c + Vector3(0, -.14 if not canal else -.42, 0), Vector3(1, .24 if not canal else .07, 1), Color("b9b2a4"))
		for k in 4:
			var p: Vector2i = q + Blocks.N4[k]; if v.stone[Blocks.at(p)]: continue
			var at := Transform3D(Basis(Vector3.UP, Mason.TURN[k]), c); trim.box(Vector3(0, -.13, .46), Vector3(1.06, .24, .14), Color("ebe1ce"), 0, at)
			if _rail(q, k): trim.box(Vector3(0, .16, .47), Vector3(1.0, .05, .06), Color("ebe1ce"), 0, at); for s in [-.4, -.13, .13, .4]: trim.box(Vector3(s, .07, .47), Vector3(.05, .14, .05), Color("d9cdb7"), 0, at)
	for q in v.posts: var y := Blocks.under_floor(v, q); var c := spot(q); trims[v.stone[Blocks.at(q)]].box(Vector3(c.x, (c.y + y) / 2 - .13, c.z), Vector3(.24, c.y - y - .26, .24), Color("d9cdb7"))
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
		for i in n: var f := (i + 1.0) / n; m.box(Vector3(0, h * f / 2, .5 - run + run * (i + .5) / n), Vector3(.72, h * f, run / n), Color("d9cdb7") if i % 2 else Color("cfc3ae"), 0, at)
		for e in [-.4, .4]: for i in n: var f := (i + 1.0) / n; m.box(Vector3(e, h * f / 2 + .06, .5 - run + run * (i + .5) / n), Vector3(.09, h * f + .12, run / n), Color("ebe1ce"), 0, at)
	else:
		m.box(Vector3(0, h / 2 + .3, 0), Vector3(.62, h + .6, .62), Color("a2a6ab"), 0, at); m.box(Vector3(0, .2, -.31), Vector3(.24, .4, .05), Color("8a5a3a"), 0, at); m.box(Vector3(0, h + .2, .31), Vector3(.24, .4, .05), Color("8a5a3a"), 0, at)
		for i in s.n: m.box(Vector3(.31, .4 + i * .45, 0), Vector3(.03, .2, .12), Color("ffcf7a"), 4, at)
		m.box(Vector3(0, h + .72, 0), Vector3(.5, .26, .5), Color("cb6450"), 5, at)
func frame() -> void:
	if old: build()
	for k in ["t", "night", "focus", "building"]: var x = g.ground.get_shader_parameter(k); if x != null: stuff.set_shader_parameter(k, x)
