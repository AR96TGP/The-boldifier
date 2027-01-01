class_name Mason
# Builds houses of any shape out of parts. Every block looks at its neighbours and picks the right piece.
const WALL := .39 # from the middle of a tile to its wall
const FOOT := .1; const H0 := .54; const H1 := .45; const SLAB := .26 # the ground story, the others, and what a flat roof or a floor adds
const PEAK := [[], [0.0, .56, 1.02, 1.42], [0.0, .40, .72, 1.0]] # how high a pointed roof is, half a tile, a whole one and one and a half from its edge
const TURN := [PI, PI / 2, 0.0, -PI / 2] # the parts are made for the south side
var vs := PackedVector3Array(); var ns := PackedVector3Array(); var cs := PackedColorArray(); var uv := PackedVector2Array(); var ix := PackedInt32Array(); var low := Far.STEPS.map(func(_s): return PackedInt32Array()); var seed := 0; var g0 := PackedByteArray(); var g1 := PackedByteArray()
const PULL := .065 # the edge of a roof stands this much inside its tile
static var _parts := {}
static func top(l: int) -> float: return FOOT + H0 + H1 * (l - 1) # how high the walls reach
# ---- parts
var age := 1; const STONE := [Color("959daa"), Color("959daa"), Color("f5ecdd")]; const PALE := [Color("e8dcc8"), Color("e8dcc8"), Color("e3c08a")]; const CEIL := [Color("878f9d"), Color("878f9d"), Color("d0c3ae")]
static func part(k: String) -> Dictionary: # everything a part is made of, ready to be copied (art/blocks.py makes them)
	if _parts.has(k): return _parts[k]
	var a := View.plain(k).surface_get_arrays(0); var p := {"v": a[Mesh.ARRAY_VERTEX], "n": a[Mesh.ARRAY_NORMAL], "c": a[Mesh.ARRAY_COLOR], "u": a[Mesh.ARRAY_TEX_UV], "i": a[Mesh.ARRAY_INDEX], "g0": a[Mesh.ARRAY_CUSTOM0], "g1": a[Mesh.ARRAY_CUSTOM1]}; if p.g0 == null: p.g0 = _none(p.v.size()); p.g1 = p.g0
	p.l = Far.of(View.plain(k)); _parts[k] = p; return p # l: simpler ones for far away
func _ix(i: int) -> void:
	ix.append(i)
	for f in low.size(): var l: PackedInt32Array = low[f]; l.append(i); low[f] = l
func _lows(l: Array, o: int) -> void:
	for f in Far.STEPS.size():
		var t := PackedInt32Array(l[f]); for i in t.size(): t[i] += o
		var l_: PackedInt32Array = low[f]; l_.append_array(t); low[f] = l_
func add(k: String, at: Transform3D) -> void:
	var p := part(View.DIRS[age] + "m_" + k); var o := vs.size(); vs.append_array(at * (p.v as PackedVector3Array)); ns.append_array(Transform3D(at.basis.orthonormalized(), Vector3.ZERO) * (p.n as PackedVector3Array)); cs.append_array(p.c); uv.append_array(p.u); g0.append_array(p.g0); g1.append_array(p.g1)
	for i: int in p.i: ix.append(i + o)
	_lows(p.l, o)
static func _none(n: int) -> PackedByteArray: var b := PackedByteArray(); b.resize(n * 8); return b # nothing known about its material
func bend(k: String, c: Array) -> void: # a part that is laid over four corners: low left, low right, high left, high right
	var p := part(View.DIRS[age] + "m_" + k); var o := vs.size(); var x: Vector3 = (c[1] - c[0]) + (c[3] - c[2]); var y: Vector3 = (c[2] - c[0]) + (c[3] - c[1]); if x.length() < 1e-5 or y.length() < 1e-5: return
	x = x.normalized(); var n := x.cross(y).normalized(); var b := Basis(x, n.cross(x), n)
	for v: Vector3 in p.v: var s := v.x * 2 + .5; vs.append((c[0] as Vector3).lerp(c[1], s).lerp((c[2] as Vector3).lerp(c[3], s), v.y) + n * v.z)
	ns.append_array(Transform3D(b, Vector3.ZERO) * (p.n as PackedVector3Array)); cs.append_array(p.c); uv.append_array(p.u); g0.append_array(p.g0); g1.append_array(p.g1)
	for i: int in p.i: ix.append(i + o)
	_lows(p.l, o)
func _cut(l: Array) -> void: # the last quad is cut stone
	var a := PackedFloat32Array(); var b := PackedFloat32Array(); for q: Vector2 in l: a.append_array([q.x, q.y, 0, .5]); b.append_array([9, 9, 9, 9])
	g0.resize(g0.size() - 32); g1.resize(g1.size() - 32); g0.append_array(Grain.small(a)); g1.append_array(Grain.small(b))
func rod(k: String, a: Vector3, b: Vector3, out_ := Vector3.UP) -> void: # a long part from one point to another
	var x := b - a; var z := x.cross(out_).normalized(); var y := z.cross(x).normalized(); add(k, Transform3D(Basis(x, y, z), (a + b) / 2))
func box(c: Vector3, s: Vector3, col: Color, kind := 0.0, at := Transform3D()) -> void:
	for f in 6:
		var n := Vector3.ZERO; n[f / 2] = 1.0 if f % 2 else -1.0; var a := Vector3.ZERO; a[(f / 2 + 1) % 3] = .5; var b := Vector3.ZERO; b[(f / 2 + 2) % 3] = .5; var o := vs.size()
		for e in [[-1, -1], [1, -1], [1, 1], [-1, 1]]: vs.append(at * (c + (n * .5 + a * e[0] + b * e[1]) * s)); ns.append(at.basis * n); cs.append(col); uv.append(Vector2(0, kind))
		g0.append_array(_none(4)); g1.append_array(_none(4))
		for i in ([0, 2, 1, 0, 3, 2] if f % 2 else [0, 1, 2, 0, 2, 3]): _ix(o + i)
func quad(p: Array, col: Color, kind := 0.0) -> void: # both sides are drawn anyway
	var n: Vector3 = (p[2] - p[0]).cross(p[1] - p[0]); if n.length() < 1e-6: n = (p[3] - p[0]).cross(p[2] - p[0])
	n = n.normalized(); var turned := n.y < -.0001; if turned: n = -n # it always looks the way it is wound, or the light falls on the wrong side
	var o := vs.size(); for q in p: vs.append(q); ns.append(n); cs.append(col); uv.append(Vector2(0, kind))
	g0.append_array(_none(4)); g1.append_array(_none(4))
	for i in ([0, 2, 1, 0, 3, 2] if turned else [0, 1, 2, 0, 2, 3]): _ix(o + i)
func mesh() -> ArrayMesh:
	var m := ArrayMesh.new(); if vs.is_empty(): return m
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = vs; a[Mesh.ARRAY_NORMAL] = ns; a[Mesh.ARRAY_COLOR] = cs; a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_INDEX] = ix; a[Mesh.ARRAY_CUSTOM0] = g0; a[Mesh.ARRAY_CUSTOM1] = g1
	var l := {}; var last := ix.size()
	for f in Far.STEPS.size(): if low[f].size() < last: l[Far.STEPS[f] * Far.NEAR] = low[f]; last = low[f].size()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], l, Grain.HALF | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); return m
# ---- walls
static func reach(d: Dictionary, q: Vector2i, k: int, side: int) -> float: # how far a wall goes to its side: to a corner, on to the next block, or into an inner corner
	var n: Vector2i = q + Blocks.N4[posmod(k - side, 4)]; return WALL if not d.has(n) else (1 - WALL if d.has(n + Blocks.N4[k]) else .5)
func dice(q: Vector2i, k: int, l: int) -> float: var h := (q.x * 7349 + (q.y & 127) * 9151 + k * 3571 + l * 1319 + seed * 17) & 0xffff; return fmod(h * .61803, 1.0) # always the same for the same wall
func story(d: Dictionary, l: int, off: Vector3, doors := {}) -> void: # every outside wall of one story
	var z := FOOT if l == 1 else top(l - 1); var h := H0 if l == 1 else H1
	for q in d:
		var c := off + Vector3(q.x + .5, 0, q.y + .5)
		for k in 4:
			if d.has(q + Blocks.N4[k]): continue
			var a := reach(d, q, k, -1); var b := reach(d, q, k, 1); var at := Transform3D(Basis(Vector3.UP, TURN[k]), c + Vector3(0, z, 0)); wall(at, a, b, h, l, dice(q, k, l), doors.has([q, k]) and l == 1)
func wall(at: Transform3D, a: float, b: float, h: float, l: int, u: float, door: bool) -> void: # a to the left, b to the right, seen from outside
	var e := "1" if l == 1 else "2"; add("wall_" + e, at * Transform3D(Basis.from_scale(Vector3(a + b, 1, 1)), Vector3((b - a) / 2, 0, 0)))
	if b == WALL: add("corner_" + e, at)
	if door: add("door", at)
	elif l == 1: add("ground_%d" % (1 + int(u * 5.99)), at)
	else: add("upper_%d" % ([4, 1, 4, 3, 5, 4, 1, 2, 4, 5] as Array)[int(u * 9.99)], at)
func gate(q: Vector2i, k: int, off: Vector3, clear: int) -> void: add("gate_%d" % clampi(clear, 1, 3), Transform3D(Basis(Vector3.UP, TURN[k]), off + Vector3(q.x + .5, 0, q.y + .5))) # the arch where a street goes in
# ---- roofs: every half tile has a corner height, from how far away the edge is. Short ends (one to three wide) get a gable.
static func ends(all: Dictionary, odd: int) -> Array: # [[tiles from left to right, side]]
	var out := []
	for k in 4:
		var r: Vector2i = Blocks.N4[posmod(k - 1, 4)]; var o: Vector2i = Blocks.N4[k]
		for q in all:
			if all.has(q + o) or all.has(q - r): continue
			var run := [q]; while run.size() < 4 and all.has(run[-1] + r) and not all.has(run[-1] + r + o): run.append(run[-1] + r)
			var e: Vector2i = run[-1]; if run.size() > 3 or all.has(e + r) or all.has(q - r + o): continue # too wide, or not a corner
			var deep := []
			for s in [[q, -r], [e, r]]:
				var n := 0; var c: Vector2i = s[0]
				while n < 8 and all.has(c) and not all.has(c + s[1]): n += 1; c -= o
				deep.append(n if not all.has(c) else 9)
			var least: int = deep.min(); if least < run.size() or least == run.size() and deep.max() < 9 and k % 2 != odd: continue
			out.append([run, k])
	return out
static func pieces(full: Dictionary) -> Array: # [[tiles, is it flat]]: the flat part and every pointed part beside it have a roof of their own
	var flat := Blocks.set_of(Blocks.flat(full.keys())); if flat.is_empty(): return [[full, false]]
	var out := []; for g in _groups(flat): out.append([g, true])
	for g in _groups(Blocks.set_of(full.keys().filter(func(q): return not flat.has(q)))): out.append([g, false])
	return out
static func _groups(d: Dictionary) -> Array:
	var out := []; var left := d.duplicate()
	while not left.is_empty(): var g := Blocks.reach([left.keys()[0]], left); out.append(g); for q in g: left.erase(q)
	return out
func roof(full: Dictionary, z: float, off: Vector3, bare := {}) -> void:
	for p in pieces(full): _roof(p[0], full, p[1], z, off, bare)
func _roof(all: Dictionary, full: Dictionary, level: bool, z: float, off: Vector3, bare := {}) -> void: # bare: where a stone floor lies instead of tiles
	var flat := Blocks.set_of(Blocks.flat(all.keys())); var far := {}; var line := []; var odd := seed % 2; var open := {}
	for q in all: for k in 4: if full.has(q + Blocks.N4[k]) and not all.has(q + Blocks.N4[k]): odd = k % 2 # a square part turns its gable to the flat roof
	var gables := ends(all, odd)
	if level: gables = []; for q in all: for k in 4: if full.has(q + Blocks.N4[k]) and not all.has(q + Blocks.N4[k]): open[[q, k]] = true # it goes on as far as the wall of the pointed part
	for g in gables: for q in g[0]: open[[q, g[1]]] = true
	for q in all: for j in 3: for i in 3: far[Vector2i(q.x * 2 + i, q.y * 2 + j)] = -1
	for q in all: for k in 4:
		if all.has(q + Blocks.N4[k]) or open.has([q, k]): continue
		var o: Vector2i = Blocks.N4[k]; var m: Vector2i = q * 2 + Vector2i.ONE + o; for t: int in [-1, 0, 1]: var p: Vector2i = m + Vector2i(o.y, o.x) * t; if far[p] == -1: far[p] = 0; line.append(p)
	for q in all: for c in [Vector2i(0, 0), Vector2i(2, 0), Vector2i(0, 2), Vector2i(2, 2)]: # inner corners
		var p: Vector2i = q * 2 + c; if far[p] == -1 and not full.has(q + (c - Vector2i.ONE)) and all.has(q + Vector2i(c.x - 1, 0)) and all.has(q + Vector2i(0, c.y - 1)): far[p] = 0; line.append(p)
	var i := 0
	while i < line.size():
		var p: Vector2i = line[i]; i += 1
		for y in range(-1, 2): for x in range(-1, 2): var n := p + Vector2i(x, y); if far.get(n, 0) == -1: far[n] = far[p] + 1; line.append(n)
	var hs := {}
	for p in far:
		var f: int = far[p]; hs[p] = -.05 if f == 0 else PEAK[age][mini(f, 3)]
		if f: for s in [Vector2i(0, 0), Vector2i(-1, 0), Vector2i(0, -1), Vector2i(-1, -1)]: if flat.has(Vector2i((p.x + s.x) >> 1, (p.y + s.y) >> 1)): hs[p] = SLAB - .06
	var at := func(p: Vector2i) -> Vector3: # a point on the edge stands a little inside
		var here := [Vector2i(-1, -1), Vector2i(0, -1), Vector2i(-1, 0), Vector2i(0, 0)].map(func(s): return full.has(Vector2i((p.x + s.x) >> 1, (p.y + s.y) >> 1))); var n := here.count(true); var d := Vector2.ZERO
		if n < 4: # l, r: is there roof to the left and to the right
			var l: bool = here[0] or here[2]; var r: bool = here[1] or here[3]; var u: bool = here[0] or here[1]; var w: bool = here[2] or here[3]
			if n == 3: d = Vector2(-1 if not (here[1] and here[3]) else 1, -1 if not (here[2] and here[3]) else 1)
			else: d = Vector2(int(r) - int(l), int(w) - int(u))
		return off + Vector3(p.x * .5 + d.x * PULL, z + hs[p], p.y * .5 + d.y * PULL)
	for q in all:
		if bare.has(q): continue
		for j in 2: for e in 2: _slope(Vector2i(q.x * 2 + e, q.y * 2 + j), hs, at)
	for p: Vector2i in hs: for s: Vector2i in [Vector2i(1, 0), Vector2i(0, 1)]: # a bar on every ridge
		var n: Vector2i = p + s; if not hs.has(n) or absf(hs[n] - hs[p]) > .01 or hs[p] < .25: continue
		var a := Vector2i(s.y, s.x); if [p + a, n + a, p - a, n - a].all(func(t): return hs.get(t, -1.0) < hs[p] - .01): rod("ridge", at.call(p), at.call(n))
	for g in gables: _gable(g[0], g[1], z, off, hs, at, full.has(g[0][0] + Blocks.N4[g[1]]))
	if not level: _shelf(all, full, z, off, open)
	for q in all: for k in 4: # a pale edge under the tiles
		if full.has(q + Blocks.N4[k]) or open.has([q, k]) or bare.has(q): continue
		var o: Vector2i = Blocks.N4[k]; var m := off + Vector3(q.x + .5 + o.x * .400, z - .030, q.y + .5 + o.y * .400); var t := Vector3(o.y, 0, o.x) * .5; rod("eave", m - t, m + t)
	_details(all, z, off, hs, open, bare, flat)
func _slope(p: Vector2i, hs: Dictionary, at: Callable) -> void: # half a tile: one slope, or two that meet in a fold
	var c := [p, p + Vector2i(1, 0), p + Vector2i(1, 1), p + Vector2i(0, 1)]; var h := c.map(func(n): return hs[n])
	if h.max() - h.min() < .01: add("pave", Transform3D(Basis(), (at.call(c[0]) + at.call(c[2])) / 2)); return
	for k in 4: # one even slope: N4 is down
		var lo := _low(p, k); if absf(hs[lo[0]] - hs[lo[1]]) < .01 and absf(hs[lo[2]] - hs[lo[3]]) < .01 and hs[lo[0]] < hs[lo[2]]: _patch("tiles", lo, k, at); return
	var f := 0 if absf(h[0] - h[2]) >= absf(h[1] - h[3]) else 1
	if (h[f] + h[f + 2]) / 2 > (h[1 - f] + h[(3 - f) % 4 if f else 3]) / 2 + .01: rod("ridge", at.call(c[f]), at.call(c[f + 2]))
	for side in [1, 3]:
		var t := [c[f], c[(f + side) % 4], c[f + 2]]; var done := false # the corner in the middle has the right angle
		for k in 4:
			var lo := _low(p, k); var here := t.map(func(n): return lo.find(n))
			var tri := "a" if not here.has(2) else ("b" if not here.has(3) else ("d" if not here.has(0) else "c")) # low left, low right, high left, high right
			var even := absf(hs[lo[0]] - hs[lo[1]]) < .01 if tri in ["a", "b"] else absf(hs[lo[2]] - hs[lo[3]]) < .01
			var l_: float = hs[lo[0]] if tri in ["a", "b"] else (hs[lo[1]] if tri == "d" else hs[lo[0]]); var t_: float = hs[lo[2]] if tri in ["c", "d"] else (hs[lo[3]] if tri == "a" else hs[lo[2]])
			if even and t_ > l_ + .01: _patch("tiles_" + tri, lo, k, at, l_, t_, hs); done = true; break
		if not done: quad([at.call(t[0]), at.call(t[1]), at.call(t[2]), at.call(t[2])], Color("cb6450"), 5.0)
static func _low(p: Vector2i, k: int) -> Array: # the corners of half a tile, seen from below the slope: low left, low right, high left, high right
	return [[p + Vector2i(1, 0), p, p + Vector2i(1, 1), p + Vector2i(0, 1)], [p + Vector2i(1, 1), p + Vector2i(1, 0), p + Vector2i(0, 1), p], [p + Vector2i(0, 1), p + Vector2i(1, 1), p, p + Vector2i(1, 0)], [p, p + Vector2i(0, 1), p + Vector2i(1, 0), p + Vector2i(1, 1)]][k]
func _patch(k: String, lo: Array, side: int, at: Callable, l_ := -9.0, t_ := -9.0, hs := {}) -> void:
	var c := lo.map(func(p): return at.call(p)); match k: # the corner that is missing lies in the same plane as the other three
		"tiles_a": c[2] = c[0] + c[3] - c[1]
		"tiles_b": c[3] = c[1] + c[2] - c[0]
		"tiles_c": c[1] = c[0] + c[3] - c[2]
		"tiles_d": c[0] = c[1] + c[2] - c[3]
	bend(k, c)
func _shelf(all: Dictionary, full: Dictionary, z: float, off: Vector3, open: Dictionary) -> void: # the flat roof reaches in until it meets the slope, so there is no gap between them
	for q in all: for k in 4:
		var o: Vector2i = Blocks.N4[k]; if all.has(q + o) or not full.has(q + o) or open.has([q, k]): continue
		var r := Vector2i(o.y, o.x); var ends_ := [.5, .5]; for e in 2: var s: Vector2i = r * (e * 2 - 1); if not full.has(q + s) or not full.has(q + s + o): ends_[e] = .5 - PULL - .17
		for e in 2: if ends_[e] == .5: var c := off + Vector3(q.x + .5 + r.x * (e - .5) * .5 + o.x * .38, z + SLAB - .06, q.y + .5 + r.y * (e - .5) * .5 + o.y * .38); add("pave", Transform3D(Basis.from_scale(Vector3(1, 1, 1) - Vector3(absi(o.x), 0, absi(o.y)) * .52), c))
func _gable(run: Array, k: int, z: float, off: Vector3, hs: Dictionary, spot: Callable, inside := false) -> void: # inside: it looks over the flat roof of the same house
	var deep := .5 if inside else WALL; var n := run.size(); var at := Transform3D(Basis(Vector3.UP, TURN[k]), off + Vector3((run[0].x + run[-1].x) * .5 + .5, z, (run[0].y + run[-1].y) * .5 + .5)); var o: Vector2i = Blocks.N4[k]; var r: Vector2i = Blocks.N4[posmod(k - 1, 4)]
	var p0: Vector2i = run[0] * 2 + Vector2i.ONE + o - r; var top_ := 0.0; var line := []; var back := Vector3(o.x, 0, o.y) * .040; var to := at.affine_inverse()
	for i in n * 2 + 1:
		top_ = maxf(top_, hs[p0 + r * i]); var e: Vector3 = to * (spot.call(p0 + r * i) as Vector3); if inside: e.z = .5; e.x = clampf(e.x, -n * .5 + PULL, n * .5 - PULL)
		line.append(e)
	for i in n * 2:
		var a: Vector3 = line[i]; var b: Vector3 = line[i + 1]; for t in 4: # in strips, so it stays smooth
			var u := a.lerp(b, t / 4.0); var w := a.lerp(b, (t + 1) / 4.0); var l := [Vector2(u.x, -.05), Vector2(u.x, u.y), Vector2(w.x, w.y), Vector2(w.x, -.05)]; quad(l.map(func(q): return at * Vector3(q.x, q.y, deep)), STONE[age]); _cut(l)
		var c := (b - a).normalized() * .012; rod("cope", at * (a - c) - back + Vector3(0, .012, 0), at * (b + c) - back + Vector3(0, .012, 0))
	if n < 4 and top_ > .3: add("finial", at * Transform3D(Basis(), Vector3(0, top_ + .06, deep)))
	if n == 1: add("lancet", at * Transform3D(Basis(), Vector3(0, .13, deep)))
	else: add("rose", at * Transform3D(Basis.from_scale(Vector3(1, 1, 1) if n == 2 else Vector3(1.4, 1.4, 1)), Vector3(0, top_ * .42, deep)))
	for s in [-1, 1]: add("pinnacle", at * Transform3D(Basis(), Vector3(s * (n * .5 - .5 + WALL - .006), .02, deep - .006)))
func _details(all: Dictionary, z: float, off: Vector3, hs: Dictionary, open: Dictionary, bare: Dictionary, flat: Dictionary) -> void: # dormers, a chimney, and now and then a turret
	var spots := []
	for q in all: for k in 4:
		var o: Vector2i = Blocks.N4[k]; var r := Vector2i(o.y, o.x); if all.has(q + o) or bare.has(q) or open.has([q, k]) or flat.has(q): continue
		if all.has(q + r) and all.has(q - r) and not all.has(q + r + o) and not all.has(q - r + o) and all.has(q - o) and hs[q * 2 + Vector2i.ONE] > .35 and hs[q * 2 + Vector2i.ONE - o] > .65 and age == 1: spots.append([dice(q, k, 9), q, k])
	spots.sort(); var used := []
	for e in spots: if used.all(func(u): return absi(u.x - e[1].x) + absi(u.y - e[1].y) > 1): used.append(e[1]); add("dormer", Transform3D(Basis(Vector3.UP, TURN[e[2]]), off + Vector3(e[1].x + .5, z, e[1].y + .5)))
	for q in all: # one chimney for every eight blocks or so
		if (q.x * 5 + q.y * 3 + seed) % 8 == 0 and not bare.has(q) and not used.has(q) and hs[q * 2 + Vector2i.ONE] > .15: add("chimney", Transform3D(Basis(), off + Vector3(q.x + .68, z + hs[q * 2 + Vector2i.ONE] - .04, q.y + .62)))
# ---- a whole house, around the middle of its ground
static func offset(o: Dictionary) -> Vector3: return Vector3(-o.x - o.w * .5, 0, -o.y - o.d * .5)
static func doors(v: Village, o: Dictionary, l: Array) -> Dictionary: # about one for every six blocks, always towards a street if there is one
	var d := Blocks.set_of(l); var arch := Blocks.set_of(Blocks.arches(o)); var best := []
	for q in l:
		if arch.has(q): continue
		for k in 4: var n: Vector2i = q + Blocks.N4[k]; if not d.has(n) and Village.inside(n.x, n.y): best.append([(0 if v.is_road(n.x, n.y) and not v._on_steps.has(n) else (10 if v.bld[Blocks.at(n)] == 0 and not v.soaked(n.x, n.y) else 20)) + {2: 0, 1: 1, 3: 2, 0: 3}[k], q, k])
	best.sort_custom(func(a, b): return a[0] < b[0] or a[0] == b[0] and (a[1].y < b[1].y or a[1].y == b[1].y and a[1].x < b[1].x)); var out := {}; var most := maxi(1, l.size() / 6)
	for e in best:
		if out.size() >= most or not out.is_empty() and e[0] >= 10: break
		if out.keys().all(func(a): return absi(a[0].x - e[1].x) + absi(a[0].y - e[1].y) > 2): out[[e[1], e[2]]] = true
	return out
static func house(v: Village, o: Dictionary, age_ := 1) -> Dictionary: # {mesh, lamp, smoke}
	var m := Mason.new(); m.age = age_; m.seed = o.id if o.id else 1; var l := Blocks.cells(o); var off := offset(o); var d := Blocks.set_of(l); var arch := Blocks.set_of(Blocks.arches(o)); var clear: int = o.get("clear", 1); var open := doors(v, o, l); var out := {"smoke": [], "lamp": Vector3(0, .5, 0)}
	for s in range(1, o.lv + 1 if not l.is_empty() else 1): var here := d if s > clear or arch.is_empty() else Blocks.set_of(l.filter(func(q): return not arch.has(q))); m.story(here, s, off, open)
	for q in arch:
		m.box(off + Vector3(q.x + .5, top(clear) + .02, q.y + .5), Vector3(1, .06, 1), CEIL[age_])
		for k in 4: if not d.has(q + Blocks.N4[k]): m.gate(q, k, off, clear)
	if not l.is_empty(): m.roof(d, top(o.lv), off, Blocks.set_of(Blocks.floor_tiles(o).map(func(q): return Blocks.up(q, Blocks.band(o.y)))) if Blocks.ready(v, o) else {})
	if Blocks.ready(v, o): for q in l: m.box(off + Vector3(q.x + .5, top(o.lv) + .02, q.y + .5), Vector3(.94, .04, .94), CEIL[age_]) # what you see when its floor turns into glass
	if o.lv > 1 and l.size() > 5 and not Blocks.ready(v, o): # one turret at most, and not every house has one
		var c := []; for q in l: for k in 4: if not d.has(q + Blocks.N4[k]) and not d.has(q + Blocks.N4[(k + 3) % 4]): c.append([m.dice(q, k, 7), q, k])
		c.sort(); if (o.id * 7) % 3: var q: Vector2i = c[0][1]; m.add("turret", Transform3D(Basis(Vector3.UP, TURN[c[0][2]]), off + Vector3(q.x + .5, 0, q.y + .5)) * Transform3D(Basis(), Vector3(.41, top(o.lv) - .42, .41)))
	for e in open: var k: int = e[1]; out.lamp = off + Vector3(e[0].x + .5, .5, e[0].y + .5) + Basis(Vector3.UP, TURN[k]) * Vector3(.2, 0, .6); break
	if o.has("todo"): m.site(o, off, d)
	if not l.is_empty() and not o.has("floor"): var c: Vector2i = l[(o.id * 7) % l.size()]; out.smoke.append(off + Vector3(c.x + .7, top(o.lv) + .75, c.y + .7))
	out.mesh = m.mesh(); return out
func site(o: Dictionary, off: Vector3, had: Dictionary) -> void: # chalk lines, and what the builders have done so far
	var l := Blocks.todo(o); var d := Blocks.set_of(l)
	for q in l: for k in 4: if not d.has(q + Blocks.N4[k]) and not had.has(q + Blocks.N4[k]): box(Vector3(0, .02, .47), Vector3(1, .02, .05), Color("ffffff"), 0, Transform3D(Basis(Vector3.UP, TURN[k]), off + Vector3(q.x + .5, 0, q.y + .5)))
	var by := {}; for i in o.todo.n: var u := Blocks.unit(o, i); by.get_or_add(u[1], {})[u[0]] = true
	var tops := {}; for s in by: if s <= o.lv: for q in had: by[s][q] = true
	for s in by: story(by[s], s, off); for q in by[s]: tops[q] = maxi(tops.get(q, 0), s)
	for q in tops: if not had.has(q) or tops[q] > o.lv: box(off + Vector3(q.x + .5, top(tops[q]) + .01, q.y + .5), Vector3(.94, .04, .94), Color("c79a5f")) # planks on top
	for q in l: for s in [Vector2(.06, .06), Vector2(.94, .94)]: if (q.x + q.y) % 2 == 0: box(off + Vector3(q.x + s.x, top(o.todo.lv) / 2, q.y + s.y), Vector3(.035, top(o.todo.lv), .035), Color("b98a52"))
