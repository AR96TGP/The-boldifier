class_name Mason
# Builds houses of any shape out of parts. Every block looks at its neighbours and picks the right piece.
const WALL := .39 # from the middle of a tile to its wall
const FOOT := .1; const H0 := .54; const H1 := .45; const SLAB := .26 # the ground story, the others, and what a flat roof or a floor adds
const PEAK := [0.0, .42, .78, 1.08] # how high a pointed roof is, half a tile, a whole one and one and a half from its edge
const TURN := [PI, PI / 2, 0.0, -PI / 2] # the parts are made for the south side
var vs := PackedVector3Array(); var ns := PackedVector3Array(); var cs := PackedColorArray(); var uv := PackedVector2Array(); var ix := PackedInt32Array(); var low := PackedInt32Array(); var seed := 0
static var _parts := {}
static func top(l: int) -> float: return FOOT + H0 + H1 * (l - 1) # how high the walls reach
# ---- parts
static func part(k: String) -> Dictionary: # everything a part is made of, ready to be copied
	if _parts.has(k): return _parts[k]
	var m: Mesh = View.plain(k); var a := m.surface_get_arrays(0); var p := {"v": a[Mesh.ARRAY_VERTEX], "n": a[Mesh.ARRAY_NORMAL], "c": a[Mesh.ARRAY_COLOR], "u": a[Mesh.ARRAY_TEX_UV], "i": a[Mesh.ARRAY_INDEX], "l": m.get_meta("low") if m.has_meta("low") else a[Mesh.ARRAY_INDEX]}; _parts[k] = p; return p
func add(k: String, at: Transform3D) -> void:
	var p := part(k); var o := vs.size(); vs.append_array(at * (p.v as PackedVector3Array)); ns.append_array(Transform3D(at.basis.orthonormalized(), Vector3.ZERO) * (p.n as PackedVector3Array)); cs.append_array(p.c); uv.append_array(p.u)
	for i in p.i: ix.append(i + o)
	for i in p.l: low.append(i + o)
func box(c: Vector3, s: Vector3, col: Color, kind := 0.0, at := Transform3D()) -> void:
	for f in 6:
		var n := Vector3.ZERO; n[f / 2] = 1.0 if f % 2 else -1.0; var a := Vector3.ZERO; a[(f / 2 + 1) % 3] = .5; var b := Vector3.ZERO; b[(f / 2 + 2) % 3] = .5; var o := vs.size()
		for e in [[-1, -1], [1, -1], [1, 1], [-1, 1]]: vs.append(at * (c + (n * .5 + a * e[0] + b * e[1]) * s)); ns.append(at.basis * n); cs.append(col); uv.append(Vector2(0, kind))
		for i in ([0, 2, 1, 0, 3, 2] if f % 2 else [0, 1, 2, 0, 2, 3]): ix.append(o + i); low.append(o + i)
func quad(p: Array, col: Color, kind := 0.0) -> void: # both sides are drawn anyway
	var n: Vector3 = (p[2] - p[0]).cross(p[1] - p[0]); if n.length() < 1e-6: n = (p[3] - p[0]).cross(p[2] - p[0])
	n = n.normalized(); if n.y < 0: n = -n
	var o := vs.size(); for q in p: vs.append(q); ns.append(n); cs.append(col); uv.append(Vector2(0, kind))
	for i in [0, 1, 2, 0, 2, 3]: ix.append(o + i); low.append(o + i)
func mesh() -> ArrayMesh:
	var m := ArrayMesh.new(); if vs.is_empty(): return m
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = vs; a[Mesh.ARRAY_NORMAL] = ns; a[Mesh.ARRAY_COLOR] = cs; a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_INDEX] = ix
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {.045: low} if low.size() < ix.size() else {}); return m
# ---- walls
const CUBES := true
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
	box(Vector3((b - a) / 2, h / 2, WALL - .03), Vector3(a + b, h, .06), Color("a2a6ab") if l % 2 else Color("adb1b6"), 0, at)
	if b == WALL: box(Vector3(b - .03, h / 2, WALL - .02), Vector3(.1, h, .1), Color("ebe1ce"), 0, at)
	if door: box(Vector3(0, .17, WALL), Vector3(.2, .34, .06), Color("8a5a3a"), 0, at)
	elif u < .85: box(Vector3(0, h * .52, WALL), Vector3(.17, .24, .03), Color("ffcf7a"), 4, at)
	if l == 1: box(Vector3((b - a) / 2, -FOOT / 2, WALL), Vector3(a + b, FOOT, .1), Color("c7bca8"), 0, at)
func gate(q: Vector2i, k: int, off: Vector3, clear: int) -> void: # the arch where a street goes in
	var h := top(clear); var at := Transform3D(Basis(Vector3.UP, TURN[k]), off + Vector3(q.x + .5, 0, q.y + .5))
	for s in [-1, 1]: box(Vector3(s * .44, h / 2, WALL), Vector3(.12, h, .12), Color("ebe1ce"), 0, at)
	box(Vector3(0, h - .06, WALL), Vector3(1.0, .12, .12), Color("ebe1ce"), 0, at)
# ---- roofs: every half tile has a corner height, from how far away the edge is
func roof(all: Dictionary, z: float, off: Vector3, bare := {}) -> void: # bare: where a stone floor lies instead of tiles
	var flat := Blocks.set_of(Blocks.flat(all.keys())); var far := {}; var line := []
	for q in all: for j in 3: for i in 3: far[Vector2i(q.x * 2 + i, q.y * 2 + j)] = -1
	for p in far: # a corner on the edge has a half tile beside it that is not part of the house
		for s in [Vector2i(0, 0), Vector2i(-1, 0), Vector2i(0, -1), Vector2i(-1, -1)]: if not all.has(Vector2i((p.x + s.x) >> 1, (p.y + s.y) >> 1)): far[p] = 0; line.append(p); break
	var i := 0
	while i < line.size():
		var p: Vector2i = line[i]; i += 1
		for y in range(-1, 2): for x in range(-1, 2): var n := p + Vector2i(x, y); if far.get(n, 0) == -1: far[n] = far[p] + 1; line.append(n)
	var h := func(p: Vector2i) -> float:
		var f: int = far[p]; if f == 0: return -.03
		for s in [Vector2i(0, 0), Vector2i(-1, 0), Vector2i(0, -1), Vector2i(-1, -1)]: if flat.has(Vector2i((p.x + s.x) >> 1, (p.y + s.y) >> 1)): return SLAB - .06
		return PEAK[mini(f, 3)]
	for q in all:
		if bare.has(q): continue
		for j in 2: for e in 2:
			var p := Vector2i(q.x * 2 + e, q.y * 2 + j); var c := [p, p + Vector2i(1, 0), p + Vector2i(1, 1), p + Vector2i(0, 1)]; var hs := c.map(h); var pts := []
			for n in 4: pts.append(off + Vector3(c[n].x * .5, z + hs[n], c[n].y * .5))
			tiles(pts, hs, flat.has(q) and hs.min() > 0, (p.x + p.y) % 2)
func tiles(p: Array, h: Array, even: bool, odd: int) -> void:
	if absf(h[0] - h[2]) < absf(h[1] - h[3]): p = [p[1], p[2], p[3], p[0]] # the fold runs along the hip
	quad([p[0], p[1], p[2], p[2]], Color("b9b6b0") if even else (Color("d8745e") if odd else Color("cb6450")), 0.0 if even else 5.0); quad([p[0], p[2], p[3], p[3]], Color("b9b6b0") if even else (Color("d8745e") if odd else Color("cb6450")), 0.0 if even else 5.0)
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
static func house(v: Village, o: Dictionary) -> Dictionary: # {mesh, lamp, smoke}
	var m := Mason.new(); m.seed = o.id if o.id else 1; var l := Blocks.cells(o); var off := offset(o); var d := Blocks.set_of(l); var arch := Blocks.set_of(Blocks.arches(o)); var clear: int = o.get("clear", 1); var open := doors(v, o, l); var out := {"smoke": [], "lamp": Vector3(0, .5, 0)}
	for s in range(1, o.lv + 1 if not l.is_empty() else 1): var here := d if s > clear or arch.is_empty() else Blocks.set_of(l.filter(func(q): return not arch.has(q))); m.story(here, s, off, open)
	for q in arch:
		m.box(off + Vector3(q.x + .5, top(clear) + .02, q.y + .5), Vector3(1, .06, 1), Color("93989f"))
		for k in 4: if not d.has(q + Blocks.N4[k]): m.gate(q, k, off, clear)
	if not l.is_empty(): m.roof(d, top(o.lv), off, Blocks.set_of(Blocks.floor_tiles(o).map(func(q): return Blocks.up(q, Blocks.band(o.y)))) if Blocks.ready(v, o) else {})
	if Blocks.ready(v, o): for q in l: m.box(off + Vector3(q.x + .5, top(o.lv) + .02, q.y + .5), Vector3(.94, .04, .94), Color("93989f")) # what you see when its floor turns into glass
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
