class_name Clouds
extends Node3D
# Soft clay clouds over everything nobody has seen yet. Only what lies near your land is made of small balls, deep inside they are big, so there are never too many.
var v: Village; var mat := ShaderMaterial.new(); var light := false; var moving := 1.0; var _t := 0.0; var _mesh: SphereMesh; var _was := {}; var _chunks := {}; var count := 0; var seconds := 2.7
const FAR := 86.0 # so far you can see from the last piece
func _init(nv: Village, light_: bool) -> void:
	v = nv; light = light_; mat.shader = load("res://shaders/clouds.gdshader"); _mesh = SphereMesh.new(); _mesh.radius = 1; _mesh.height = 2; _mesh.radial_segments = 14 if light else 22; _mesh.rings = 7 if light else 11; _mesh.material = mat; _was = _sizes(); _build(_was, _was); mat.set_shader_parameter("k", 1.0)
static func h(a: int, b: int, c := 0) -> float: var n := sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - floorf(n)
var _open: Array[Rect2] = []
func near(p: Vector2) -> float: # how far away the land is that you can see
	var best := 99.0
	for r in _open: best = minf(best, p.distance_to(p.clamp(r.position, r.end)))
	return best
func _sizes() -> Dictionary: # where a ball is, and how big: [x, y, z, size]
	var out := {}; _open = []; var all := Rect2()
	for y in 4: # pieces beside each other are one long one
		var x := 0
		while x < 4:
			if v.mine[y * 4 + x] == 0: x += 1; continue
			var x0 := x; while x < 4 and v.mine[y * 4 + x] > 0: x += 1
			_open.append(Rect2(x0 * 24 - 48, y * 24 - 48, (x - x0) * 24, 24))
	all = _open[0]; for r in _open: all = all.merge(r)
	all = all.grow(36) # further away you never look
	for layer in 2:
		var step: float = [1.45, 2.9][layer]; var n := int(FAR / step)
		for j in range(-n, n + 1): for i in range(-n, n + 1):
			var p := Vector2(i + h(i, j, layer) * 1.1 - .55, j + h(j, i, layer + 5) * 1.1 - .55) * step; if not all.has_point(p): continue
			var far := near(p); if far < 1.3 or layer == 0 and far > 11.0 or layer == 1 and far < 7.5: continue
			var thick := smoothstep(1.4, 9.0, far + 1.5 * sin(p.x * .31 + p.y * .17) + 1.0 * sin(p.y * .43 - p.x * .2)); var r := h(i, j, layer + 9); if layer == 0 and h(i + 3, j - 7) > thick * 1.25 + .04: continue
			var s := ((1.35 + r * 1.0) if h(j, i, 3) < .6 else (.75 + r * .5)) * (.36 + .64 * thick) if layer == 0 else 2.3 + r * .9
			out[Vector3i(i, j, layer)] = [p.x, .25 + thick * 1.35 + h(j, i, 7) * .8 * thick + .4 * thick * sin(p.x * .7) * sin(p.y * .6) if layer == 0 else 1.1 + h(j, i, 7) * 1.3, p.y, s]
	return out
func _build(a: Dictionary, b: Dictionary) -> void: # from a to b
	for c in get_children(): remove_child(c); c.queue_free()
	var by := {}; var from: Vector2 = mat.get_shader_parameter("from") if mat.get_shader_parameter("from") != null else Vector2.ZERO; count = 0
	for turn in 2: var w: Dictionary = [a, b][turn]; for q in w: if turn == 0 or not a.has(q): var o: Array = w[q]; by.get_or_add(Vector3i(floori(o[0] / 12), floori(o[2] / 12), int(near(Vector2(o[0], o[2])) < 5.5)), []).append([q, o])
	for c in by:
		var l: Array = by[c]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = _mesh; mm.instance_count = l.size(); count += l.size()
		for i in l.size():
			var q: Vector3i = l[i][0]; var o: Array = l[i][1]; var to: Array = b.get(q, [0, 0, 0, 0.0]); var was: Array = a.get(q, [0, 0, 0, 0.0]); mm.set_instance_transform(i, Transform3D(Basis(), Vector3(o[0], o[1], o[2])))
			mm.set_instance_custom_data(i, Color(was[3], to[3], h(q.x, q.y, 11), clampf(Vector2(o[0], o[2]).distance_to(from) / 26.0, 0, 1)))
		var m := MultiMeshInstance3D.new(); m.multimesh = mm; m.layers = 1; var far := 9.0 if a != b else 3.4; m.custom_aabb = AABB(Vector3(c.x * 12 - far, -2, c.y * 12 - far), Vector3(12 + far * 2, 9, 12 + far * 2)); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if c.z and not light else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m) # only the outer balls throw a shadow on your land
func open(i: int) -> void: # the clouds over this piece roll away
	var to := _sizes(); mat.set_shader_parameter("from", Vector2((i % 4) * 24 - 36, (i / 4) * 24 - 36)); mat.set_shader_parameter("k", 0.0); _build(_was, to); _was = to; moving = 0.0
func frame(dt: float, night: float, gold: float, sun := Vector3(-.25, .95, .35)) -> void: # gold: how much evening there is
	_t += dt; mat.set_shader_parameter("sun", (sun + Vector3(0, .25, 0)).normalized()); mat.set_shader_parameter("t", _t)
	var c := func(day: Color, eve: Color, dark: Color) -> Color: return day.lerp(eve, gold).lerp(dark, night)
	mat.set_shader_parameter("top", c.call(Color(.985, .97, .94), Color(1.0, .86, .75), Color(.38, .45, .72))); mat.set_shader_parameter("mid", c.call(Color(.80, .855, .95), Color(.93, .70, .70), Color(.22, .28, .54))); mat.set_shader_parameter("low", c.call(Color(.52, .62, .85), Color(.60, .46, .68), Color(.10, .135, .33))); mat.set_shader_parameter("rim", c.call(Color(1.0, .95, .86), Color(1.0, .72, .46), Color(.50, .62, .95)))
	if moving < 1.0:
		moving = minf(1.0, moving + dt / seconds); mat.set_shader_parameter("k", moving); mat.set_shader_parameter("glow", sin(moving * PI))
		if moving >= 1.0: _build(_was, _was) # only what is left
