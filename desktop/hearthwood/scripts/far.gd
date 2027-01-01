class_name Far extends RefCounted
# Simpler versions of a model for when it is small on the screen. All corners that fall into the same small box become one; what has no size any more is left out. Nothing moves further than half a box, so it never shows.
const STEPS := [.020, .040, .080, .160]; const TINY := .0036 # the smallest thing you can see from closest by
static func melt(a: Array, box: float, own := false) -> Array: # [corners, triangles]; own: parts keep to themselves
	var V: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = a[Mesh.ARRAY_NORMAL]; var C: PackedColorArray = a[Mesh.ARRAY_COLOR]; var U: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]; var I: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var G: PackedByteArray = a[Mesh.ARRAY_CUSTOM1]; var G0: PackedByteArray = a[Mesh.ARRAY_CUSTOM0]
	var n := V.size(); var to := PackedInt32Array(); to.resize(n); var cells := {}; var kinds := {}; var place := PackedInt32Array(); var first := PackedInt32Array(); var many := PackedInt32Array(); var mid := PackedVector3Array(); var cnt := PackedInt32Array(); var ns := PackedVector3Array(); var cr := PackedFloat32Array(); var cg := PackedFloat32Array(); var cb := PackedFloat32Array(); var k := 1.0 / box; var lo := V[0]; var hi := lo; var cl := PackedVector3Array(); var ch := PackedVector3Array()
	for p in V: lo = lo.min(p); hi = hi.max(p)
	for i in n:
		var p := V[i]; var q := Vector3i((p * k).floor()); var w: int = cells.get(q, -1)
		if w < 0: w = mid.size(); cells[q] = w; mid.append(Vector3.ZERO); cnt.append(0); cl.append(p); ch.append(p)
		cl[w] = cl[w].min(p); ch[w] = ch[w].max(p); mid[w] += p; cnt[w] += 1; var m := N[i]; var am := m.abs().max_axis_index(); var ax := am if m[am] > 0 else am + 3
		if own:
			var f := (m * 4.0).round(); ax = int(f.x) * 100 + int(f.y) * 10 + int(f.z) # close by every face keeps its own light
		var e := Vector4i(w, ax, int(U[i].y) * 65536 + G.decode_u16(i * 8 + 6), G0.decode_u16(i * 8 + 6) if own else 0); var j: int = kinds.get(e, -1)
		if j < 0: j = first.size(); kinds[e] = j; first.append(i); place.append(w); many.append(0); ns.append(Vector3.ZERO); cr.append(0); cg.append(0); cb.append(0)
		to[i] = j; many[j] += 1; ns[j] += m; var c := C[i]; cr[j] += c.r; cg[j] += c.g; cb[j] += c.b
	for w in mid.size(): # the outside stays where it is, so nothing shrinks and parts still meet
		mid[w] /= cnt[w]
		for j in 3:
			if cl[w][j] < lo[j] + 1e-4: mid[w][j] = lo[j]
			elif ch[w][j] > hi[j] - 1e-4: mid[w][j] = hi[j]
	var o := []; o.resize(Mesh.ARRAY_MAX); var l := first.size(); var v2 := PackedVector3Array(); v2.resize(l); var c2 := PackedColorArray(); c2.resize(l); var u2 := PackedVector2Array(); u2.resize(l); var g0 := PackedByteArray(); var g1 := PackedByteArray()
	for j in l:
		v2[j] = mid[place[j]]; ns[j] = ns[j].normalized() if ns[j].length_squared() > 1e-8 else N[first[j]]; var b := 1.0 / many[j]; c2[j] = Color(cr[j] * b, cg[j] * b, cb[j] * b, C[first[j]].a); u2[j] = U[first[j]]; var f := first[j] * 8; g0.append_array(G0.slice(f, f + 8)); g1.append_array(G.slice(f, f + 8))
	var ix := PackedInt32Array(); var seen := {}
	for i in range(0, I.size(), 3):
		var x := to[I[i]]; var y := to[I[i + 1]]; var z := to[I[i + 2]]; var px := place[x]; var py := place[y]; var pz := place[z]
		if px == py or py == pz or px == pz: continue
		var e := Vector3i(px, py, pz); if py < px and py < pz: e = Vector3i(py, pz, px) # the same three from another corner
		elif pz < px and pz < py: e = Vector3i(pz, px, py)
		if seen.has(e): continue
		seen[e] = true; ix.append(x); ix.append(y); ix.append(z)
	o[Mesh.ARRAY_VERTEX] = v2; o[Mesh.ARRAY_NORMAL] = ns; o[Mesh.ARRAY_COLOR] = c2; o[Mesh.ARRAY_TEX_UV] = u2; o[Mesh.ARRAY_CUSTOM0] = g0; o[Mesh.ARRAY_CUSTOM1] = g1; o[Mesh.ARRAY_INDEX] = ix; return o
static func pick(a: Array, box: float, I: PackedInt32Array) -> PackedInt32Array: # the same without new corners: in every box one of the real ones speaks for all
	var V: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = a[Mesh.ARRAY_NORMAL]; var U: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]; var G: PackedByteArray = a[Mesh.ARRAY_CUSTOM1]; var n := V.size(); var k := 1.0 / box; var cells := {}; var kinds := {}; var cell := PackedInt32Array(); cell.resize(n); var kind := PackedInt32Array(); kind.resize(n)
	var mid := PackedVector3Array(); var cnt := PackedInt32Array(); var cl := PackedVector3Array(); var ch := PackedVector3Array(); var lo := V[0]; var hi := lo; var ns := PackedVector3Array(); var best := PackedInt32Array(); var far := PackedFloat32Array(); var place := PackedInt32Array()
	for p in V: lo = lo.min(p); hi = hi.max(p)
	for i in n:
		var p := V[i]; var q := Vector3i((p * k).floor()); var w: int = cells.get(q, -1)
		if w < 0: w = mid.size(); cells[q] = w; mid.append(Vector3.ZERO); cnt.append(0); cl.append(p); ch.append(p)
		cl[w] = cl[w].min(p); ch[w] = ch[w].max(p); mid[w] += p; cnt[w] += 1; cell[i] = w; var m := N[i]; var am := m.abs().max_axis_index()
		var e := Vector3i(w, am if m[am] > 0 else am + 3, int(U[i].y) * 65536 + G.decode_u16(i * 8 + 6)); var j: int = kinds.get(e, -1)
		if j < 0: j = ns.size(); kinds[e] = j; ns.append(Vector3.ZERO); best.append(i); far.append(1e9); place.append(w)
		ns[j] += m; kind[i] = j
	for w in mid.size():
		mid[w] /= cnt[w]
		for j in 3:
			if cl[w][j] < lo[j] + 1e-4: mid[w][j] = lo[j]
			elif ch[w][j] > hi[j] - 1e-4: mid[w][j] = hi[j]
	for i in n:
		var j := kind[i]; var d := V[i].distance_squared_to(mid[cell[i]]) - N[i].dot(ns[j].normalized()) * box * box * .002
		if d < far[j]: far[j] = d; best[j] = i
	var ix := PackedInt32Array(); var seen := {}
	for i in range(0, I.size(), 3):
		var x := kind[I[i]]; var y := kind[I[i + 1]]; var z := kind[I[i + 2]]; var px := place[x]; var py := place[y]; var pz := place[z]
		if px == py or py == pz or px == pz: continue
		var e := Vector3i(px, py, pz)
		if py < px and py < pz: e = Vector3i(py, pz, px)
		elif pz < px and pz < py: e = Vector3i(pz, px, py)
		if seen.has(e): continue
		seen[e] = true; ix.append(best[x]); ix.append(best[y]); ix.append(best[z])
	return ix
static func add(a: Array) -> Dictionary: # how big a box is: its triangles
	var lods := {}; var last: int = a[Mesh.ARRAY_INDEX].size()
	for s: float in STEPS:
		if last < 240: break
		var few := pick(a, s, a[Mesh.ARRAY_INDEX])
		if few.size() > 35 and few.size() < last * .8: lods[s * NEAR] = few; last = few.size()
	return lods
static func round_off(a: Array, near := 1.0) -> void: # near: how much finer, for what you see from close by; nobody sees a tenth of a millimetre, and round numbers make the game half as big
	var V: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = a[Mesh.ARRAY_NORMAL]; var C: PackedColorArray = a[Mesh.ARRAY_COLOR]; var lo := V[0]; var hi := lo
	for p in V: lo = lo.min(p); hi = hi.max(p)
	var step := (hi - lo) / 65535.0; var k := Vector3.ONE; for j in 3: k[j] = maxf(1.0, roundf(.001 / near / maxf(step[j], 1e-9))) * maxf(step[j], 1e-9)
	for i in V.size(): V[i] = lo + ((V[i] - lo) / k).round() * k; N[i] = (N[i] * 16.0 * minf(near, 4.0)).round().normalized(); var c := C[i]; C[i] = Color(roundf(c.r * 85) / 85, roundf(c.g * 85) / 85, roundf(c.b * 85) / 85, c.a)
	a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_NORMAL] = N; a[Mesh.ARRAY_COLOR] = C
	for q in [Mesh.ARRAY_CUSTOM0, Mesh.ARRAY_CUSTOM1]:
		var b: PackedByteArray = a[q]
		for i in range(0, b.size(), 2):
			if i % 8 != 6: b.encode_half(i, roundf(b.decode_half(i) * 200) / 200)
		a[q] = b
static func of(m: ArrayMesh) -> Array: # reads them back: for every step the triangles of that version, or of the one before it
	var s := RenderingServer.mesh_get_surface(m.get_rid(), 0); var out := []; var now: PackedInt32Array = m.surface_get_arrays(0)[Mesh.ARRAY_INDEX]; var l: Array = s.get("lods", [])
	for step: float in STEPS:
		for q: Dictionary in l:
			if absf(q.edge_length - step * NEAR) > step * .01: continue
			var b: PackedByteArray = q.index_data; now = PackedInt32Array()
			if s.vertex_count > 65535: now = b.to_int32_array()
			else: for i in range(0, b.size(), 2): now.append(b.decode_u16(i))
		out.append(now)
	return out
const NEAR := .5 # Godot takes a version when this many steps are smaller than a pixel
