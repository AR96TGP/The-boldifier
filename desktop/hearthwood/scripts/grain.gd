class_name Grain extends RefCounted
# Every little part of a model (a beam, a tile, a stone) learns which way it lies, how big it is and what it is made of. shaders/clay.gdshader paints the material from that. Runs when the models are baked.
const STUFF := [["cream", "plaster", "wallc", "shell"], ["timber", "timber2", "door", "log", "wood", "wood2", "darkwood", "bark", "birch", "oakb", "oakb2", "oakw", "oakw2", "oakw3", "floor", "floor2", "floor3", "wains", "wains2", "hullb", "hullg", "stagew", "trim", "violin", "violin2", "cork"], ["stone", "stone2", "stone3", "cobble", "cobble2", "granite", "rock", "rock2", "rock3", "mossy", "mossy2", "lionst", "lionst2", "lionst3", "stonew", "stonew2", "deepst", "deepst2", "path", "path2", "path3"],
	["roof", "roof2", "roof3", "roof4", "red", "red2", "red3", "red4", "blue", "blue2", "blue3", "blue4", "green", "green2", "green3", "green4", "teal", "teal2", "teal3", "teal4", "terra", "terra2", "slate", "slate2", "slate3", "slate4", "royal", "royal2", "royal3", "royal4", "purple", "purple2", "brick", "brick2", "pot"], ["thatch", "thatch2", "thatch3", "thatch4", "hay", "wheat", "wheat2", "lockb", "lockb2", "lockg", "lockg2", "lockw", "lockw2", "lockd", "lockr"],
	["leaf", "leaf2", "leafg", "pine", "pine2", "birchleaf", "birchleaf2", "blossom", "blossom2", "ivy", "ivy2", "moss", "moss2", "moss3", "moss4", "mosscol"], ["iron", "iron2", "hoop", "gold", "gold2", "goldc", "bronze", "bronze2", "steel", "steel2", "copper", "copper2", "brass", "armour", "armour2"], ["soil", "soil2"], ["gwall", "gwall2", "gwall3", "pale", "pale2", "pale3", "slab1", "slab2", "slab3"], ["sail", "bluesail", "sack", "sack2", "cloth1", "linen", "linenw", "velvet", "velvet2", "curtain", "curtain2", "shawl", "vest", "felt", "hatg", "hatg2", "sh_red", "sh_blue", "sh_green", "sh_yellow", "sh_plum", "sh_teal", "shawl2", "coatb", "coatb2", "tealc", "tealc2", "capr", "capr2", "mossc", "mossc2", "brownc", "yellowc", "slatec", "redc", "bluec", "apron"], ["marble", "moonstone", "moonstone2"], ["treebark"], ["needle"], ["birchbark"]]
static func stuff(n: String) -> float:
	for i in STUFF.size():
		if n in STUFF[i]: return i + 1.0
	return 0.0
static func parts(vs: PackedVector3Array, ix: PackedInt32Array) -> Array: # which corners belong together
	var n := vs.size(); var up := PackedInt32Array(); up.resize(n); var seen := {}
	for i in n:
		var q := Vector3i((vs[i] * 20000.0).round()); var w: int = seen.get(q, -1)
		if w < 0: seen[q] = i; w = i
		up[i] = w
	for i in range(0, ix.size(), 3):
		var a := ix[i]; while up[a] != a: up[a] = up[up[a]]; a = up[a]
		for j in 2:
			var b := ix[i + j + 1]; while up[b] != b: up[b] = up[up[b]]; b = up[b]
			if a < b: up[b] = a
			elif b < a: up[a] = b; a = b
	var by := {}
	for i in n:
		var a := i; while up[a] != a: a = up[a]
		up[i] = a; if not by.has(a): by[a] = []
		by[a].append(i)
	return by.values().map(func(l): return PackedInt32Array(l))
static func times(c: Array, v: Vector3) -> Vector3: return Vector3(c[0].dot(v), c[1].dot(v), c[2].dot(v))
static func axis(c: Array, start: Vector3) -> Vector3:
	var v := start
	for i in 24:
		v = times(c, v)
		if v.length_squared() < 1e-24: return start.normalized()
		v = v.normalized()
	return v
static func of(V: PackedVector3Array, I: PackedInt32Array, nm: String, extra := PackedVector3Array()) -> Array: # two numbers of four for every corner
	var n := V.size(); var p0 := PackedFloat32Array(); p0.resize(n * 4); var p1 := p0.duplicate(); var what := stuff(nm)
	if what == 12.0 or what == 14.0: # a tree brings its own places
		for i in n: p0[i * 4] = extra[i].x; p0[i * 4 + 1] = extra[i].y; p0[i * 4 + 2] = extra[i].z; p1[i * 4] = 9; p1[i * 4 + 1] = 9; p1[i * 4 + 2] = 9; p1[i * 4 + 3] = what
	elif what > 0:
		for q: PackedInt32Array in parts(V, I):
			var lo := V[q[0]]; var hi := lo
			for i in q: lo = lo.min(V[i]); hi = hi.max(V[i])
			var mid := (lo + hi) * .5; var C := [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]
			for i in q: var d := V[i] - mid; C[0] += d * d.x; C[1] += d * d.y; C[2] += d * d.z
			var x := axis(C, Vector3(.61, .52, .59)); var l := times(C, x).dot(x); for j in 3: C[j] -= x * x[j] * l
			var y := axis(C, (x.cross(Vector3(.3, .8, .5))).normalized()); y = (y - x * y.dot(x)).normalized(); var z := x.cross(y); var half := Vector3.ZERO; var own := fposmod(mid.x * 13.7 + mid.y * 7.3 + mid.z * 19.1, 1.0)
			for i in q: var d := V[i] - mid; half = half.max(Vector3(d.dot(x), d.dot(y), d.dot(z)).abs())
			for i in q:
				var d := V[i] - mid; p0[i * 4] = d.dot(x); p0[i * 4 + 1] = d.dot(y); p0[i * 4 + 2] = d.dot(z); p0[i * 4 + 3] = own
				p1[i * 4] = half.x; p1[i * 4 + 1] = half.y; p1[i * 4 + 2] = half.z; p1[i * 4 + 3] = what
	return [p0, p1]
static func small(a: PackedFloat32Array) -> PackedByteArray: # half as many bytes
	var n := a.size() / 4; var w := 4096; var h := (n + w - 1) / w; var b := a.duplicate(); b.resize(w * h * 4); var i := Image.create_from_data(w, h, false, Image.FORMAT_RGBAF, b.to_byte_array()); i.convert(Image.FORMAT_RGBAH); return i.get_data().slice(0, n * 8)
const HALF := (Mesh.ARRAY_CUSTOM_RGBA_HALF << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA_HALF << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
