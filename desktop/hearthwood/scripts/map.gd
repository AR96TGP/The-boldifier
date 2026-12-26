class_name LandMap
extends Control
# A painted map of everything you know, seen from the same side as the village itself. A click takes you there.
const ZOOM := 8.2; const FLAT := .57; const INK_ := Color(.25, .19, .17, .85)
var g: Node; var v: Village; var right := Vector2(.7071, -.7071); var away := Vector2(-.7071, -.7071); var over: Callable; var marks := []; var frame_ := PackedVector2Array(); static var _art := {}
func _init(game: Node, tell: Callable) -> void: g = game; v = g.v; over = tell; custom_minimum_size = Vector2(1160, 640); size = custom_minimum_size; mouse_filter = Control.MOUSE_FILTER_STOP; mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; clip_contents = true
static func ready_brushes() -> void: for k in ["pine", "tree", "birch", "blossom", "cloud"]: brush(k)
func _ready() -> void:
	var r: Vector3 = g.view.cam.global_basis.x; right = Vector2(r.x, r.z).normalized(); away = Vector2(right.y, -right.x)
	var im := Image.create(96, 96, false, Image.FORMAT_RGF); var trees := {}
	for k in g.view.wild: if g.view.wild_at(k.x, k.y) == "tree": trees[k] = true
	for y in 96: for x in 96: var n := 0; for j in range(-2, 3): for i in range(-2, 3): n += int(trees.has(Vector2i(x + i, y + j))); im.set_pixel(x, y, Color(n / 14.0, float(v.mine[Land.piece(x, y)] > 0), 0))
	var paper := ColorRect.new(); paper.set_anchors_preset(Control.PRESET_FULL_RECT); paper.mouse_filter = Control.MOUSE_FILTER_IGNORE; paper.show_behind_parent = true; var m := ShaderMaterial.new(); m.shader = load("res://shaders/map.gdshader"); paper.material = m; add_child(paper)
	m.set_shader_parameter("field", g.view.ground.get_shader_parameter("field")); m.set_shader_parameter("wood", ImageTexture.create_from_image(im)); m.set_shader_parameter("right_", right); m.set_shader_parameter("px", custom_minimum_size); m.set_shader_parameter("zoom", ZOOM); m.set_shader_parameter("flat_", FLAT); m.set_shader_parameter("half_field", Land.HALF)
	var s: Vector2 = get_viewport().get_visible_rect().size; for p in [Vector2.ZERO, Vector2(s.x, 0), s, Vector2(0, s.y), Vector2.ZERO]: var q: Vector3 = g.view.ground_at(p); frame_.append(spot(q.x, q.z)) # what you see right now
	_marks()
func spot(x: float, z: float) -> Vector2: var p := Vector2(x, z); return custom_minimum_size * .5 + Vector2(p.dot(right), -p.dot(away) * FLAT) * ZOOM # from the middle of the land to the paper
func ground(p: Vector2) -> Vector2: var s := (p - custom_minimum_size * .5) / ZOOM; return right * s.x - away * (s.y / FLAT)
func tile(x: float, y: float) -> Vector2: return spot(x - Defs.MID, y - Defs.MID)
func known(p: Vector2) -> bool: var x := floori(p.x + Defs.MID); var y := floori(p.y + Defs.MID); return Village.inside(x, y) and v.mine[Land.piece(x, y)] > 0
func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion: over.call(_what(ground(e.position)))
	elif e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var p := ground(e.position); accept_event(); g.sound.play("click")
		if known(p): _go(Vector3(p.x, 0, p.y))
		else: var x := floori(p.x + Defs.MID); var y := floori(p.y + Defs.MID); g.ui.close(); g.ui.talk_scout(Land.piece(x, y) if Village.inside(x, y) else -1)
func _go(p: Vector3) -> void: g.ui.close(); g.view.goto = p; g.view.zoom = minf(g.view.zoom, 11.0)
func _what(p: Vector2) -> String:
	var x := floori(p.x + Defs.MID); var y := floori(p.y + Defs.MID)
	if not Village.inside(x, y): return "Nobody has ever been there."
	var i := Land.piece(x, y); if v.mine[i] == 0: return "Under the clouds. Ask the scout about it."
	var b: int = v.bld[y * Defs.MAP + x]; if b and v.b.has(b): return v.name_of(v.b[b]) + ". Click to go there."
	return "Click to go there." if v.mine[i] == 3 else "%s. This land is not yours yet." % Defs.B["find_" + v.kind_of(i)].name
# ---- small pictures with a meaning: they never lie on top of each other
func _marks() -> void:
	var l := []; var h := v.the("hall"); if h.is_empty(): h = v.the("camp")
	if not h.is_empty(): l.append([View.middle(h), "hall_%d" % h.lv if h.type == "hall" else "camp_1", v.name_of(h), 46, func(): _go(View.middle(h))])
	var p := v.the("port"); if not p.is_empty(): l.append([View.middle(p), "boat", "Your port", 40, func(): _go(View.middle(p))])
	for i in 16:
		var k := v.kind_of(i); if k == "": continue
		var t := "find_" + k; var mid_ := Vector3((i % 4) * 24 - 36, 0, (i / 4) * 24 - 36)
		if v.mine[i] == 0:
			if not v.scout.is_empty() and v.scout.to == i: l.append([mid_, "w_scout", "The scout is in there right now", 46, func(): _go(mid_)])
			elif v.can_see(i) and (v.why_no_look(i) == "" or v.why_no_look(i).begins_with("You need")): l.append([mid_, "spyglass", "The scout would like to look in here", 42, func(): g.ui.close(); g.ui.talk_scout(i)])
			continue
		var o := v.the(t); if o.is_empty(): continue
		var at_ := View.middle(o); if v.mine[i] == 1: l.append([at_, Efforts.ALL[t].face, "%s waits at %s" % [Efforts.ALL[t].who, _in(Defs.B[t].name)], 50, func(): _go(at_); g.ui.talk_find(o)])
		elif v.mine[i] == 2: l.append([at_, "newland", "%s: you can move in here" % Defs.B[t].name, 50, func(): _go(at_); g.ui.talk_find(o)])
		else: l.append([at_, t + "_1", Defs.B[t].name, 50, func(): _go(at_)])
	for t in v.tasks: # who else waits for you
		var q: Dictionary = v.tasks[t]; if t.begins_with("find_") or not Efforts.open(v, t) or not (q.new or Efforts.ALL[t].kind == "give"): continue
		var o: Dictionary = v.b.get(q.by, h); if not o.is_empty(): l.append([View.middle(o), Efforts.ALL[t].face, "%s needs your help" % Efforts.ALL[t].who, 36, func(): _go(View.middle(o)); g.ui.talk_effort(t)])
	var where := []; for q in l: where.append(spot(q[0].x, q[0].z) - Vector2(0, q[3] * .5 + 8))
	for n in 60: for i in l.size(): for j in i: # move apart
		var d: Vector2 = where[i] - where[j]; var need: float = (l[i][3] + l[j][3]) * .5 + 7; if d.length() < need: d = d if d.length() > .1 else Vector2(1, .2 * i + .1); var push := d.normalized() * (need - d.length()) * .5; where[i] += push; where[j] -= push
	for i in l.size():
		var q: Array = l[i]; var px: int = q[3]; where[i] = where[i].clamp(Vector2(px * .5 + 16, px * .5 + 16), custom_minimum_size - Vector2(px * .5 + 16, px * .5 + 16)); var b: Button = g.ui.key("", q[1], "", q[4], px); add_child(b); b.position = where[i] - Vector2(px, px) * .5; b.size = Vector2(px, px); b.mouse_entered.connect(func(): over.call(q[2] + ".")); b.set_meta("what", q[2])
		for s in ["normal", "hover", "pressed"]: var x: StyleBoxFlat = b.get_theme_stylebox(s); x.set_corner_radius_all(px / 2); x.bg_color = Color(.98, .93, .80, .96) if s == "normal" else Color(1, .86, .52); x.border_color = Color(.42, .27, .15); x.set_border_width_all(2); x.shadow_color = Color(.15, .08, .02, .35); x.shadow_size = 3; x.shadow_offset = Vector2(0, 2)
		marks.append([spot(q[0].x, q[0].z), where[i], px])
static func _in(s: String) -> String: return s.left(1).to_lower() + s.substr(1)
# ---- drawn once, with a brush of our own
static func brush(k: String) -> Texture2D: # little trees, bushes, rocks and clouds, 64 pixels
	if _art.has(k): return _art[k]
	var L: Array = {"pine": [[.5, .80, .06, .14, "7a5638"], [.5, .62, .30, .17, "4f7f62"], [.5, .45, .23, .16, "5d9070"], [.5, .29, .15, .15, "6c9f7d"]], "tree": [[.5, .80, .07, .16, "7a5638"], [.36, .52, .22, .20, "6f9a4c"], [.64, .52, .22, .20, "6a9448"], [.5, .36, .25, .22, "86b05c"]], "blossom": [[.5, .80, .06, .16, "7a5638"], [.38, .50, .20, .18, "d98fa2"], [.62, .50, .20, .18, "dd97a9"], [.5, .36, .22, .20, "efb3c0"]], "birch": [[.5, .74, .045, .22, "d8d2c4"], [.5, .44, .19, .24, "b9bf58"], [.5, .32, .14, .16, "cdd06c"]],
		"cloud": [[.30, .60, .24, .20, "e3e4ec"], [.70, .60, .25, .21, "e6e6ee"], [.5, .46, .30, .27, "fbf8f2"]]}[k]
	var im := Image.create(64, 64, false, Image.FORMAT_RGBA8); var line := .030 if k != "cloud" else .022
	for y in 64: for x in 64:
		var p := Vector2(x + .5, y + .5) / 64; var c := Color(0, 0, 0, 0); var out := 9.0
		for e in L:
			var q := Vector2((p.x - e[0]) / e[2], (p.y - e[1]) / e[3]); var d: float = (q.length() - 1) * minf(e[2], e[3]); out = minf(out, d); if d < 0: c = Color(e[4]).lerp(Color(e[4]).lightened(.22), clampf(-(q.x + q.y) * .6, 0, 1)).darkened(clampf((q.x + q.y) * .16, 0, .25)); c.a = 1
		var ink := smoothstep(line, line * .4, absf(out)); var tint := Color(.23, .19, .17) if k != "cloud" else Color(.60, .62, .74); var a := maxf(c.a, ink * .8); im.set_pixel(x, y, Color(c.lerp(tint, ink * (.8 if c.a > 0 else 1.0)), a))
	im.generate_mipmaps(); _art[k] = ImageTexture.create_from_image(im); return _art[k]
func _draw() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; var M := Defs.MAP
	for pass_ in 2: # the canals
		for i in v.dug: var x: int = i % M; var y: int = i / M; var a := tile(x + .5, y + .5); var w := 9.0 if pass_ == 0 else 6.4; var c := INK_ if pass_ == 0 else Color("6fb0c8"); draw_circle(a, w * .5, c); for s in [Vector2i(1, 0), Vector2i(0, 1)]: if v.is_canal(x + s.x, y + s.y): draw_line(a, tile(x + .5 + s.x, y + .5 + s.y), c, w)
	var paving := Color("d8b98a") if v.phase < 8 else Color("cfcbc4")
	for pass_ in 2: # the streets: an ink line, and paint on top
		for y in M: for x in M:
			if not v.road[y * M + x]: continue
			var a := tile(x + .5, y + .5); var w := (7.6 if pass_ == 0 else 5.4) * (1.25 if v.lane(x, y) else 1.0); var c := INK_ if pass_ == 0 else ((paving if v.phase < 8 or Canals.home(v, x, y) else Color("d0583c")) if not v.is_water(x, y) else Color("b9855a"))
			draw_circle(a, w * .5, c); for s in [Vector2i(1, 0), Vector2i(0, 1)]: if v.is_road(x + s.x, y + s.y): draw_line(a, tile(x + .5 + s.x, y + .5 + s.y), c, w)
	for i in 16: # a dashed line round land that is not yours yet
		if v.mine[i] in [1, 2]: var c := Vector2((i % 4) * 24, (i / 4) * 24); for s in 4: var a: Vector2 = c + [Vector2(1, 1), Vector2(23, 1), Vector2(23, 23), Vector2(1, 23)][s]; var b: Vector2 = c + [Vector2(23, 1), Vector2(23, 23), Vector2(1, 23), Vector2(1, 1)][s]; draw_dashed_line(tile(a.x, a.y), tile(b.x, b.y), Color("a2562c"), 2.2, 9.0)
	var l := [] # from far away to close by: [how close, what]
	for k in g.view.wild:
		for q in g.view.wild[k]: var kind: String = {"pine": "pine", "oak_": "tree", "birc": "birch", "blos": "blossom"}.get(q[2].left(4), ""); if kind != "" and known(Vector2(q[3] - Defs.MID, q[4] - Defs.MID)): l.append([tile(q[3], q[4]), kind])
	for o in v.b.values(): if v.mine[Land.piece(o.x, o.y)] > 0 and Defs.B[o.type].cat != "land": l.append([tile(o.x + o.w * .5, o.y + o.d * .5), o])
	var r := RandomNumberGenerator.new(); r.seed = v.land.seed
	for i in 16: if v.mine[i] == 0: for n in 46: var p := Vector2((i % 4) * 24 + r.randf_range(.5, 23.5), (i / 4) * 24 + r.randf_range(.5, 23.5)); l.append([tile(p.x, p.y), "cloud", r.randf_range(50, 82)])
	l.sort_custom(func(a, b): return a[0].y < b[0].y)
	for q in l:
		if q[1] is Dictionary: _house(q[1])
		elif q[1] == "cloud": draw_texture_rect(brush("cloud"), Rect2(q[0] - Vector2(q[2] * .5, q[2] * .62), Vector2(q[2], q[2])), false)
		else: var s: float = {"pine": 19, "tree": 20, "birch": 18, "blossom": 18}[q[1]]; draw_texture_rect(brush(q[1]), Rect2(q[0] - Vector2(s * .5, s * .86), Vector2(s, s)), false)
	for i in range(1, frame_.size()): draw_line(frame_[i - 1], frame_[i], Color(1, .97, .86, .9), 4.0, true); draw_line(frame_[i - 1], frame_[i], Color("b0482f"), 2.0, true) # what you see right now
	for m in marks: if m[0].distance_to(m[1]) > m[2] * .5: draw_line(m[0], m[1], Color(.42, .27, .15, .9), 2.0, true); draw_circle(m[0], 3.2, Color("b0482f"))
func _house(o: Dictionary) -> void:
	var f: Dictionary = Defs.B[o.type]; var c := []; for q in [Vector2(0, 0), Vector2(o.w, 0), Vector2(o.w, o.d), Vector2(0, o.d)]: c.append(tile(o.x + lerpf(.10 * o.w, .90 * o.w, q.x / o.w), o.y + lerpf(.10 * o.d, .90 * o.d, q.y / o.d)))
	if o.type in ["veg", "farm", "garden", "well", "bench"]: # beds and fields lie flat
		var p := PackedVector2Array(c); var col_: Color = {"veg": Color("9a7146"), "farm": Color("dcb44e"), "garden": Color("dd8d9b"), "well": Color("8fb6c4"), "bench": Color("b98d5c")}[o.type]; draw_colored_polygon(p, col_); for i in range(1, 4): draw_line(c[0].lerp(c[3], i / 4.0), c[1].lerp(c[2], i / 4.0), col_.darkened(.22), 1.2)
		p.append(p[0]); draw_polyline(p, INK_, 1.1, true); return
	var up := Vector2(0, -(5.0 + 3.2 * (o.lv - 1) if o.type == "house" else 7.0)); var top: Vector2 = (c[0] + c[1] + c[2] + c[3]) * .25 + up * 1.0 + Vector2(0, -7.5 - .8 * maxi(o.w, o.d)); var roof: Color = View.ROOFS[o.var % View.ROOFS.size()] if o.type == "house" else {"food": Color("cf8a4a"), "crafts": Color("a07352"), "recipe": Color("8f6aa0"), "wonder": Color("e3b53f"), "village": Color("5f7fb2")}.get(f.cat, Color("c9b28a"))
	for i in 4: var a: Vector2 = c[i]; var b: Vector2 = c[(i + 1) % 4]; if (b - a).x < -.6: draw_colored_polygon(PackedVector2Array([a, b, b + up, a + up]), Color("efe0c2").darkened(.0 if (b - a).y > 0 else .16)); draw_polyline(PackedVector2Array([a, b, b + up, a + up, a]), Color(INK_, .6), .8, true)
	var order := [0, 1, 2, 3]; order.sort_custom(func(a, b): return c[a].y + c[(a + 1) % 4].y < c[b].y + c[(b + 1) % 4].y)
	for i in order: var a: Vector2 = c[i] + up; var b: Vector2 = c[(i + 1) % 4] + up; if absf((b - a).cross(top - a)) > 1.0: draw_colored_polygon(PackedVector2Array([a, b, top]), (roof * 1.12).lightened(.12) if (b - a).y > 0 else roof.darkened(.08)); draw_polyline(PackedVector2Array([a, b, top, a]), Color(INK_, .6), .8, true)
