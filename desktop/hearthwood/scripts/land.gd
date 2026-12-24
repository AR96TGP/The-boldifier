class_name Land
# The land of one village from one random number: flat grass, a wandering river, a lake, ponds, forest. The middle always has a good place to start.
const HALF := 30.0         # the land you see; the 48 by 48 tiles you can build on lie in the middle, forest all around
const N := 400
const CELL := 2.0 * HALF / N
var seed: int
var d := PackedFloat32Array(); var fx := PackedFloat32Array(); var fz := PackedFloat32Array(); var h := PackedFloat32Array()
var water := PackedByteArray()   # for every tile: 1 when there is water on it
var things: Array = []           # [kind, x, z, turn, size, tilt]
var tufts := PackedFloat32Array() # x, z, turn, size
var start := Vector2.ZERO
var _r := RandomNumberGenerator.new(); var _grid := {}
func _init(s: int) -> void: seed = s; _r.seed = s; _water(); _tiles(); _start(); _grow()
func noise(k: int, scale: float) -> FastNoiseLite: var n := FastNoiseLite.new(); n.seed = seed + k; n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH; n.fractal_type = FastNoiseLite.FRACTAL_NONE; n.frequency = 1.0 / scale; return n
static func smin(a: float, b: float, k: float) -> float: var t := clampf(.5 + .5 * (b - a) / k, 0, 1); return lerpf(b, a, t) - k * t * (1 - t)
func at(a: PackedFloat32Array, x: float, z: float) -> float: return a[clampi(int((z + HALF) / CELL), 0, N - 1) * N + clampi(int((x + HALF) / CELL), 0, N - 1)]
func _water() -> void:
	var far := 3.0; d.resize(N * N); d.fill(far); fx.resize(N * N); fz.resize(N * N); h.resize(N * N); h.fill(0)
	# the river: its direction drifts, and it is never the same width twice
	var ang := [0.0, PI / 2, PI, -PI / 2][_r.randi() % 4] as float + _r.randf_range(-.25, .25); var dir := Vector2.from_angle(ang); var p := -dir * HALF * 1.2 + dir.orthogonal() * _r.randf_range(-9, 9)
	var pts: Array[Vector2] = []; var a := ang; var turn := 0.0; var wn := noise(1, 26); var wide := PackedFloat32Array()
	while pts.size() < 900:
		turn = turn * .95 + _r.randfn(0, .021) + .012 * sin(ang - a); a += clampf(turn, -.12, .12); pts.append(p); wide.append(clampf(.66 + .3 * wn.get_noise_1d(pts.size() * .9), .42, .95)); p += Vector2.from_angle(a) * .12
		if p.dot(dir) > HALF * 1.15: break
	var best := 0
	for i in pts.size(): if pts[i].length() < pts[best].length(): best = i
	var mid := clampi(best + _r.randi_range(-70, 70), 0, pts.size() - 1); var who := PackedInt32Array(); who.resize(N * N); who.fill(-1); var R := int((far + 1.0) / CELL)
	for i in range(0, pts.size(), 2):
		var q := pts[i]; var cx := int((q.x + HALF) / CELL); var cz := int((q.y + HALF) / CELL); var w := wide[i]
		for z in range(maxi(cz - R, 0), mini(cz + R + 1, N)):
			var dz := (z + .5) * CELL - HALF - q.y; var o := z * N
			for x in range(maxi(cx - R, 0), mini(cx + R + 1, N)):
				var dx := (x + .5) * CELL - HALF - q.x; var v := sqrt(dx * dx + dz * dz) - w
				if v < d[o + x]: d[o + x] = v; who[o + x] = i
	# the lake on its way, and a few ponds: pools that flowed together
	var pools: Array = [[pts[mid], _r.randi_range(4, 6), 1.9, 1.0]]
	for i in _r.randi_range(1, 3):
		for t in 40:
			var o := Vector2(_r.randf_range(-21, 21), _r.randf_range(-21, 21)); var ok := at(d, o.x, o.y) >= far - .01 and o.distance_to(pts[mid]) > 9
			for q in pools: ok = ok and o.distance_to(q[0]) > 7
			if ok: pools.append([o, _r.randi_range(2, 4), 1.0, .0]); break
	for pool in pools:
		var L: Array = []; var c: Vector2 = pool[0]; var size: float = pool[2]
		for k in pool[1]: L.append([c + (Vector2.ZERO if k == 0 else Vector2(_r.randfn(0, size), _r.randfn(0, size))), size * _r.randf_range(.55, .95), _r.randf_range(.8, 1.25)])
		var rr := int(size * 5.5 / CELL); var ix := int((c.x + HALF) / CELL); var iz := int((c.y + HALF) / CELL)
		for z in range(maxi(iz - rr, 0), mini(iz + rr, N)):
			for x in range(maxi(ix - rr, 0), mini(ix + rr, N)):
				var wx := (x + .5) * CELL - HALF; var wz := (z + .5) * CELL - HALF; var v := 9.0
				for l in L: v = smin(v, sqrt(pow((wx - l[0].x) * l[2], 2) + pow((wz - l[0].y) / l[2], 2)) - l[1], .8)
				if v < far:
					var j := z * N + x; d[j] = minf(smin(d[j], v, .6), far)
					if v < -.25 and who[j] >= 0: who[j] = -1 - who[j]
		if pool[3] > 0 and _r.randf() < .75: # an island
			var isle := c + Vector2(_r.randfn(0, .5), _r.randfn(0, .5)); var ir := _r.randf_range(.45, .7); var m := int(2.0 / CELL)
			for z in range(int((isle.y + HALF) / CELL) - m, int((isle.y + HALF) / CELL) + m):
				for x in range(int((isle.x + HALF) / CELL) - m, int((isle.x + HALF) / CELL) + m):
					if x < 0 or z < 0 or x >= N or z >= N: continue
					var v := Vector2((x + .5) * CELL - HALF, (z + .5) * CELL - HALF).distance_to(isle) - ir; d[z * N + x] = -smin(-d[z * N + x], v, .3)
	# bays and small bumps, only where there is water
	var n1 := noise(2, 5.5); var n2 := noise(3, 1.9); var raw := d.duplicate()
	for z in N:
		for x in N:
			var j := z * N + x
			if raw[j] >= 2.6: continue
			var wx := (x + .5) * CELL - HALF; var wz := (z + .5) * CELL - HALF; raw[j] += (.26 * n1.get_noise_2d(wx, wz) + .09 * n2.get_noise_2d(wx, wz)) * smoothstep(2.6, 1.6, raw[j])
	d = raw.duplicate()
	for z in range(1, N - 1):
		for x in range(1, N - 1):
			var j := z * N + x
			if raw[j] < 1.2: d[j] = raw[j] * .25 + (raw[j - 1] + raw[j + 1] + raw[j - N] + raw[j + N]) * .125 + (raw[j - N - 1] + raw[j - N + 1] + raw[j + N - 1] + raw[j + N + 1]) * .0625
	for j in N * N:
		if d[j] < .3: h[j] = -(.24 + .32 * smoothstep(.3, 1.6, -d[j])) * smoothstep(0, 1, (.13 - d[j]) / .75) - .05 * smoothstep(0, 1, (.1 - d[j]) / .22)
		var i := who[j]; var slow := 1.0
		if i < 0: i = -1 - i; slow = .18
		if i >= 0 and i < pts.size() and d[j] < .5 and who[j] != -1: var t := (pts[mini(i + 1, pts.size() - 1)] - pts[maxi(i - 1, 0)]).normalized() * clampf(.3 / maxf(wide[i], .2), .3, .9) * slow; fx[j] = t.x; fz[j] = t.y
func _tiles() -> void:
	water.resize(Defs.MAP * Defs.MAP)
	for ty in Defs.MAP:
		for tx in Defs.MAP:
			var low := 9.0
			for k in 25: low = minf(low, at(d, tx - 24 + .1 + .2 * (k % 5), ty - 24 + .1 + .2 * floori(k / 5.0)))
			water[ty * Defs.MAP + tx] = 1 if low < .0 else 0
func _start() -> void: # a dry place near the middle with water not far away
	var top := -1e9
	for ty in range(10, 38):
		for tx in range(10, 38):
			var dry := 0; var near := 99.0
			for y in range(-6, 7):
				for x in range(-6, 7):
					if water[(ty + y) * Defs.MAP + tx + x]: near = minf(near, Vector2(x, y).length())
					elif absi(x) < 5 and absi(y) < 5: dry += 1
			var v := dry * 1.0 - absf(near - 5.0) * 3.0 - Vector2(tx - 24, ty - 24).length() * .8
			if v > top: top = v; start = Vector2(tx - 23.5, ty - 23.5)
func _far(x: float, z: float, r: float) -> bool:
	var g := Vector2i(floori(x), floori(z))
	for j in range(-1, 2): for i in range(-1, 2): for q in _grid.get(g + Vector2i(i, j), []): if (x - q.x) * (x - q.x) + (z - q.y) * (z - q.y) < (r + q.z) * (r + q.z): return false
	return true
func _put(k: String, x: float, z: float, r: float, size: float, tilt := 0.0) -> void:
	things.append([k, x, z, _r.randf() * TAU, size, tilt]); var g := Vector2i(floori(x), floori(z))
	if r > 0:
		if not _grid.has(g): _grid[g] = []
		_grid[g].append(Vector3(x, z, r))
func _grow() -> void:
	var f1 := noise(4, 13); var f2 := noise(5, 5); var pinef := noise(6, 16); var mead := noise(7, 7); var reed := noise(8, 3.2); var M := HALF - .3
	for i in 15000:
		var x := _r.randf_range(-M, M); var z := _r.randf_range(-M, M); var dd := at(d, x, z)
		if dd < .4 or not _far(x, z, .28): continue
		var edge := smoothstep(21.5, 25.5, maxf(absf(x), absf(z))); var f := f1.get_noise_2d(x, z) + .45 * f2.get_noise_2d(x, z) + edge * 1.3 - .9 * smoothstep(8.5, 4.5, Vector2(x, z).distance_to(start))
		if f > .3 or (f > -.2 and _r.randf() < .02): var pine := pinef.get_noise_2d(x, z) > .12; _put(["pine_a", "pine_b"][_r.randi() % 2] if _r.randf() < (.85 if pine else .12) else ["oak_a", "oak_b", "oak_c", "oak_a", "oak_b", "birch_a", "blossom_a"][_r.randi() % 7], x, z, .22, _r.randf_range(.85, 1.3), _r.randf_range(-.05, .05))
	for i in 9000: # stones, reeds and lilies follow the water
		var x := _r.randf_range(-M, M); var z := _r.randf_range(-M, M); var dd := at(d, x, z)
		if dd > .16: continue
		var q := reed.get_noise_2d(x, z)
		if dd > -.16 and q < -.22 and _far(x, z, .04): _put("stone_" + "abc"[_r.randi() % 3], x, z, .05, _r.randf_range(.5, 1.3), _r.randf_range(-.2, .2))
		elif dd > -.2 and dd < .03 and q > .18 and _far(x, z, .04): _put("reed_" + "ab"[_r.randi() % 2], x, z, .05, _r.randf_range(.8, 1.25))
		elif dd < -.5 and q > .05 and absf(at(fx, x, z)) + absf(at(fz, x, z)) < .25 and _far(x, z, .24): _put("lily", x, z, .2, _r.randf_range(.9, 1.4))
	for i in 16000:
		var x := _r.randf_range(-M, M); var z := _r.randf_range(-M, M); var dd := at(d, x, z)
		if dd < .22 or not _far(x, z, .13): continue
		var m := mead.get_noise_2d(x, z); var k := _r.randf()
		if m > .3 and k < .5: _put(["fl_white", "fl_yellow", "fl_lilac", "fl_red"][int((reed.get_noise_2d(x * .4, z * .4) + 1) * 4) % 4], x, z, .02, _r.randf_range(.85, 1.25))
		elif k < .025: _put(["bush_a", "bush_b"][_r.randi() % 2], x, z, .17, _r.randf_range(.8, 1.3))
		elif k < .038:
			_put("rock_" + "abc"[_r.randi() % 3], x, z, .2, _r.randf_range(.7, 1.4))
			for s in 2: _put("stone_" + "abc"[_r.randi() % 3], x + _r.randf_range(-.36, .36), z + _r.randf_range(-.36, .36), 0, _r.randf_range(.3, .7))
		elif k < .046: _put(["log_a", "stump_a"][_r.randi() % 2], x, z, .2, _r.randf_range(.85, 1.15))
		elif k < .055: _put("shroom", x, z, .04, _r.randf_range(.8, 1.2))
		elif k < .075: _put("fern", x, z, .07, _r.randf_range(.8, 1.3))
	for i in 62000:
		var x := _r.randf_range(-M, M); var z := _r.randf_range(-M, M); var dd := at(d, x, z)
		if dd > .08 and _r.randf() < .36 + .5 * mead.get_noise_2d(x, z) + (.4 if dd < .5 else 0.0): tufts.append_array([x, z, _r.randf() * TAU, _r.randf_range(.7, 1.35)])
