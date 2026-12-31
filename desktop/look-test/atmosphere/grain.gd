extends Object
# Test of picture 5: every little part of a model (a beam, a tile, a stone) learns which way it lies, how big it is and what it is made of. The shader draws the material from that.
const STUFF := [["cream", "white", "pale", "plaster", "shell"], ["timber", "timber2", "door", "log", "wood", "wood2", "darkwood", "bark", "birch"], ["stone", "stone2", "stone3", "cobble", "cobble2", "granite", "rock", "rock2", "rock3", "mossy", "mossy2"], ["roof", "roof2", "roof3", "roof4", "red", "red2", "red3", "red4", "blue", "blue2", "terra", "terra2", "slate"], ["thatch", "thatch2", "thatch3", "thatch4", "hay", "wheat", "wheat2", "sack", "sack2"], ["leaf", "leaf2", "leafg", "pine", "pine2", "birchleaf", "birchleaf2", "blossom", "blossom2", "ivy", "ivy2", "moss", "mosscol"], ["iron", "iron2", "gold", "gold2", "bronze", "steel"], ["soil", "soil2", "mead"]]
static func stuff(n: String) -> float:
	for i in STUFF.size():
		if n in STUFF[i]: return i + 1.0
	return 0.0
static func parts(vs: PackedVector3Array, ix: PackedInt32Array) -> Array: # which corners belong together
	var up := PackedInt32Array(); up.resize(vs.size()); var seen := {}
	for i in vs.size(): var q := Vector3i((vs[i] * 20000.0).round()); up[i] = seen.get_or_add(q, i)
	var root := func(a: int) -> int:
		while up[a] != a: up[a] = up[up[a]]; a = up[a]
		return a
	for i in range(0, ix.size(), 3):
		var a: int = root.call(ix[i]); for j in [1, 2]: var b: int = root.call(ix[i + j]); if a != b: up[b] = a
	var by := {}
	for i in vs.size(): by.get_or_add(root.call(i), PackedInt32Array()).append(i)
	return by.values()
static func times(c: Array, v: Vector3) -> Vector3: return Vector3(c[0].dot(v), c[1].dot(v), c[2].dot(v))
static func axis(c: Array, start: Vector3) -> Vector3:
	var v := start
	for i in 24:
		v = times(c, v)
		if v.length_squared() < 1e-24: return start.normalized()
		v = v.normalized()
	return v
static func cook(k: String) -> ArrayMesh:
	var src: Node = (load("res://models/%s.glb" % k) as PackedScene).instantiate(); var mesh: Mesh = (src.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh
	var vs := PackedVector3Array(); var ns := PackedVector3Array(); var cs := PackedColorArray(); var uv := PackedVector2Array(); var ix := PackedInt32Array(); var c0 := PackedFloat32Array(); var c1 := PackedFloat32Array(); var tall := 10.0 if k.left(4) in View.TALL else 0.0
	for s in mesh.get_surface_count():
		var a := mesh.surface_get_arrays(s); var m := mesh.surface_get_material(s) as BaseMaterial3D; var nm := m.resource_name; var kind := 0.0
		if nm in View.LEAVES: kind = 1.0
		elif nm in View.THIN: kind = 2.0
		elif nm == "blade": kind = 3.0
		elif nm == "glow": kind = 4.0
		elif nm.begins_with("roof"): kind = 5.0
		elif nm == "trim": kind = 6.0
		elif nm.begins_with("shine"): kind = 7.0
		var o := vs.size(); var V: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var n := V.size(); vs.append_array(V); ns.append_array(a[Mesh.ARRAY_NORMAL]); var I: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		var c := PackedColorArray(); c.resize(n); c.fill(m.albedo_color); cs.append_array(c); var u := PackedVector2Array(); u.resize(n); u.fill(Vector2(View.SWAY.get(k.left(4), 0.0), kind + tall)); uv.append_array(u)
		for i in I: ix.append(i + o)
		var p0 := PackedFloat32Array(); p0.resize(n * 4); var p1 := p0.duplicate(); var what := stuff(nm)
		if what > 0 and kind != 3.0:
			for q: PackedInt32Array in parts(V, I):
				var lo := V[q[0]]; var hi := lo
				for i in q: lo = lo.min(V[i]); hi = hi.max(V[i])
				var mid := (lo + hi) * .5; var C := [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]
				for i in q: var d := V[i] - mid; C[0] += d * d.x; C[1] += d * d.y; C[2] += d * d.z
				var x := axis(C, Vector3(.61, .52, .59)); var l := times(C, x).dot(x); for j in 3: C[j] -= x * x[j] * l
				var y := axis(C, (x.cross(Vector3(.3, .8, .5))).normalized()); y = (y - x * y.dot(x)).normalized(); var z := x.cross(y); var half := Vector3.ZERO; var seed_ := fposmod(mid.x * 13.7 + mid.y * 7.3 + mid.z * 19.1, 1.0)
				for i in q: var d := V[i] - mid; half = half.max(Vector3(d.dot(x), d.dot(y), d.dot(z)).abs())
				for i in q:
					var d := V[i] - mid; p0[i * 4] = d.dot(x); p0[i * 4 + 1] = d.dot(y); p0[i * 4 + 2] = d.dot(z); p0[i * 4 + 3] = seed_
					p1[i * 4] = half.x; p1[i * 4 + 1] = half.y; p1[i * 4 + 2] = half.z; p1[i * 4 + 3] = what
		c0.append_array(p0); c1.append_array(p1)
	src.free(); var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = vs; arr[Mesh.ARRAY_NORMAL] = ns; arr[Mesh.ARRAY_COLOR] = cs; arr[Mesh.ARRAY_TEX_UV] = uv; arr[Mesh.ARRAY_INDEX] = ix; arr[Mesh.ARRAY_CUSTOM0] = c0; arr[Mesh.ARRAY_CUSTOM1] = c1
	var flags := (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, flags); return am
