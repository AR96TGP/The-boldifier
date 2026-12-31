class_name Land
# The land of one village from one random number: flat grass, a wandering river, a lake, ponds, forest. The middle always has a good place to start.
# The middle, 48 by 48 tiles, is made exactly as it was before 0.8, with the same dice in the same order, so old villages stay what they are. Everything around it grew later, with dice of its own.
const HALF := 54.0         # the land you see: 96 by 96 tiles in 16 pieces of 24, and forest all around
const N := 720
const CORE := 24.0         # the middle goes this far
const PIECE := 24          # so many tiles are one piece of land
const KINDS := ["oak", "stones", "spring", "glow", "bees", "tower", "stage", "ponies", "orchard", "crystals", "giant", "balloon"] # what waits behind the clouds
const CELL := 2.0 * HALF / N
var seed: int
var d := PackedFloat32Array(); var fx := PackedFloat32Array(); var fz := PackedFloat32Array(); var h := PackedFloat32Array()
var water := PackedByteArray()   # for every tile: 1 when there is water on it
var things: Array = []           # [kind, x, z, turn, size, tilt]
var tufts := PackedFloat32Array() # x, z, turn, size
var start := Vector2.ZERO
var _r := RandomNumberGenerator.new(); var _more := RandomNumberGenerator.new(); var _grid := {}; var old := false # old: from before 0.8, with a ring of forest around the middle
var finds := {} # kind -> [piece, x, y]: 3 by 3 tiles in the middle of a clearing
func _init(s: int, old_ := false) -> void: seed = s; old = old_; _r.seed = s; _more.seed = s * 31 + 8; _water(); _tiles(); _start(); _places(); _grow()
func noise(k: int, scale: float) -> FastNoiseLite: var n := FastNoiseLite.new(); n.seed = seed + k; n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH; n.fractal_type = FastNoiseLite.FRACTAL_NONE; n.frequency = 1.0 / scale; return n
static func smin(a: float, b: float, k: float) -> float: var t := clampf(.5 + .5 * (b - a) / k, 0, 1); return lerpf(b, a, t) - k * t * (1 - t)
func at(a: PackedFloat32Array, x: float, z: float) -> float: return a[clampi(int((z + HALF) / CELL), 0, N - 1) * N + clampi(int((x + HALF) / CELL), 0, N - 1)]
func _water() -> void:
	var far := 3.0; d.resize(N * N); d.fill(far); fx.resize(N * N); fz.resize(N * N); h.resize(N * N); h.fill(0)
	# the river: its direction drifts, and it is never the same width twice
	var ang := [0.0, PI / 2, PI, -PI / 2][_r.randi() % 4] as float + _r.randf_range(-.25, .25); var dir := Vector2.from_angle(ang); var p := -dir * 36.0 + dir.orthogonal() * _r.randf_range(-9, 9)
	var pts: Array[Vector2] = []; var a := ang; var turn := 0.0; var wn := noise(1, 26); var wide := PackedFloat32Array()
	while pts.size() < 900:
		turn = turn * .95 + _r.randfn(0, .021) + .012 * sin(ang - a); a += clampf(turn, -.12, .12); pts.append(p); wide.append(clampf(.66 + .3 * wn.get_noise_1d(pts.size() * .9), .42, .95)); p += Vector2.from_angle(a) * .12
		if p.dot(dir) > 34.5: break
	var best := 0
	for i in pts.size(): if pts[i].length() < pts[best].length(): best = i
	var mid := clampi(best + _r.randi_range(-70, 70), 0, pts.size() - 1); var first := pts[0]; var back: Array[Vector2] = []; var wide2 := PackedFloat32Array(); var a2 := ang + PI; var bend := 0.0; var k_ := -1
	while first.dot(dir) > -HALF * 1.15 or back.size() % 2: bend = bend * .95 + _more.randfn(0, .021) + .012 * sin(ang + PI - a2); a2 += clampf(bend, -.12, .12); first += Vector2.from_angle(a2) * .12; back.append(first); wide2.append(clampf(.66 + .3 * wn.get_noise_1d(k_ * .9), .42, .95)); k_ -= 1
	while p.dot(dir) < HALF * 1.15: turn = turn * .95 + _more.randfn(0, .021) + .012 * sin(ang - a); a += clampf(turn, -.12, .12); pts.append(p); wide.append(clampf(.66 + .3 * wn.get_noise_1d(pts.size() * .9), .42, .95)); p += Vector2.from_angle(a) * .12
	back.reverse(); wide2.reverse(); mid += back.size(); back.append_array(pts); pts = back; wide2.append_array(wide); wide = wide2; var who := PackedInt32Array(); who.resize(N * N); who.fill(-1); var R := int((far + 1.0) / CELL)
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
	var near_ := pools.size()
	for i in 6: # and ponds in the land around
		for t in 40:
			var o := Vector2(_more.randf_range(-45, 45), _more.randf_range(-45, 45)); if maxf(absf(o.x), absf(o.y)) < CORE + 9: continue
			var ok := at(d, o.x, o.y) >= far - .01
			for q in pools: ok = ok and o.distance_to(q[0]) > 9
			if ok: pools.append([o, _more.randi_range(2, 4), 1.0, .0]); break
	for n_ in pools.size():
		var pool: Array = pools[n_]; var dice := _r if n_ < near_ else _more; var L: Array = []; var c: Vector2 = pool[0]; var size: float = pool[2]
		for k in pool[1]: L.append([c + (Vector2.ZERO if k == 0 else Vector2(dice.randfn(0, size), dice.randfn(0, size))), size * dice.randf_range(.55, .95), dice.randf_range(.8, 1.25)])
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
			for k in 25: low = minf(low, at(d, tx - Defs.MID + .1 + .2 * (k % 5), ty - Defs.MID + .1 + .2 * floori(k / 5.0)))
			water[ty * Defs.MAP + tx] = 1 if low < .0 else 0
func _start() -> void: # a dry place near the middle with water not far away
	var top := -1e9
	for ty in range(Defs.MID - 14, Defs.MID + 14):
		for tx in range(Defs.MID - 14, Defs.MID + 14):
			var dry := 0; var near := 99.0
			for y in range(-6, 7):
				for x in range(-6, 7):
					if water[(ty + y) * Defs.MAP + tx + x]: near = minf(near, Vector2(x, y).length())
					elif absi(x) < 5 and absi(y) < 5: dry += 1
			var v := dry * 1.0 - absf(near - 5.0) * 3.0 - Vector2(tx - Defs.MID, ty - Defs.MID).length() * .8
			if v > top: top = v; start = Vector2(tx - Defs.MID + .5, ty - Defs.MID + .5)
static func piece(x: int, y: int) -> int: return ((y & 127) / PIECE) * 4 + x / PIECE # 16 pieces: 5, 6, 9 and 10 are the middle, where every village begins
static func is_core(i: int) -> bool: return i in [5, 6, 9, 10]
func _places() -> void: # behind every cloud there is something
	var l := KINDS.duplicate(); var r2 := RandomNumberGenerator.new(); r2.seed = seed * 17 + 3
	for i in range(l.size() - 1, 0, -1): var j := r2.randi() % (i + 1); var t: String = l[i]; l[i] = l[j]; l[j] = t
	var n := 0
	for i in 16:
		if is_core(i): continue
		var mx := (i % 4) * PIECE + 11; var my := (i / 4) * PIECE + 11; var top := 1e9; var best := Vector2i(mx, my)
		for y in range(my - 7, my + 8): for x in range(mx - 7, mx + 8): # dry all around, and as close to the middle as it can be
			var far := Vector2(x - mx, y - my).length(); if far >= top: continue
			if at(d, x + 1.5 - Defs.MID, y + 1.5 - Defs.MID) > 2.9 and at(d, x - Defs.MID, y - Defs.MID) > 1.2 and at(d, x + 3 - Defs.MID, y + 3 - Defs.MID) > 1.2: top = far; best = Vector2i(x, y)
		finds[l[n]] = [i, best.x, best.y]; n += 1
func _far(x: float, z: float, r: float) -> bool:
	var g := Vector2i(floori(x), floori(z))
	for j in range(-1, 2): for i in range(-1, 2): for q in _grid.get(g + Vector2i(i, j), []): if (x - q.x) * (x - q.x) + (z - q.y) * (z - q.y) < (r + q.z) * (r + q.z): return false
	return true
func _put(k: String, x: float, z: float, r: float, size: float, tilt := 0.0) -> void:
	things.append([k, x, z, _dice.randf() * TAU, size, tilt]); var g := Vector2i(floori(x), floori(z))
	if r > 0:
		if not _grid.has(g): _grid[g] = []
		_grid[g].append(Vector3(x, z, r))
func _grow() -> void:
	_plant(_r, 29.7, [15000, 9000, 16000, 62000], true); things = things.filter(func(q): return maxf(absf(q[1]), absf(q[2])) < CORE); var keep := PackedFloat32Array()
	for i in range(0, tufts.size(), 4): if maxf(absf(tufts[i]), absf(tufts[i + 1])) < CORE: keep.append_array(tufts.slice(i, i + 4))
	tufts = keep; for k in _grid.keys(): if maxi(absi(k.x), absi(k.y)) > 25: _grid.erase(k)
	for k in finds: var p := Vector2(finds[k][1] + 1.5 - Defs.MID, finds[k][2] + 1.5 - Defs.MID); for y in range(-3, 4): for x in range(-3, 4): _grid.get_or_add(Vector2i(floori(p.x) + x, floori(p.y) + y), []).append(Vector3(p.x, p.y, 2.7)) # a clearing
	_plant(_more, HALF - .3, [37000, 23000, 38000, 128000], false)
var _dice: RandomNumberGenerator
func _plant(r_: RandomNumberGenerator, M: float, many_: Array, core: bool) -> void:
	_dice = r_
	var f1 := noise(4, 13); var f2 := noise(5, 5); var pinef := noise(6, 16); var mead := noise(7, 7); var reed := noise(8, 3.2)
	for i in many_[0]:
		var x := r_.randf_range(-M, M); var z := r_.randf_range(-M, M); var dd := at(d, x, z); if not core and maxf(absf(x), absf(z)) < CORE: continue
		if dd < .4 or not _far(x, z, .28): continue
		var edge := (smoothstep(21.5, 25.5, maxf(absf(x), absf(z))) if old else 0.0) if core else smoothstep(46, 50, maxf(absf(x), absf(z))); var f := f1.get_noise_2d(x, z) + .45 * f2.get_noise_2d(x, z) + edge * 1.3 - .9 * smoothstep(8.5, 4.5, Vector2(x, z).distance_to(start))
		if f > .3 or (f > -.2 and r_.randf() < .02): var pine := pinef.get_noise_2d(x, z) > .12; _put(["pine_a", "pine_b"][r_.randi() % 2] if r_.randf() < (.85 if pine else .12) else ["oak_a", "oak_b", "oak_c", "oak_a", "oak_b", "birch_a", "blossom_a"][r_.randi() % 7], x, z, .22, r_.randf_range(.85, 1.3), r_.randf_range(-.05, .05))
	for i in many_[1]: # stones, reeds and lilies follow the water
		var x := r_.randf_range(-M, M); var z := r_.randf_range(-M, M); var dd := at(d, x, z); if not core and maxf(absf(x), absf(z)) < CORE: continue
		if dd > .16: continue
		var q := reed.get_noise_2d(x, z)
		if dd > -.16 and q < -.22 and _far(x, z, .04): _put("stone_" + "abc"[r_.randi() % 3], x, z, .05, r_.randf_range(.5, 1.3), r_.randf_range(-.2, .2))
		elif dd > -.2 and dd < .03 and q > .18 and _far(x, z, .04): _put("reed_" + "ab"[r_.randi() % 2], x, z, .05, r_.randf_range(.8, 1.25))
		elif dd < -.5 and q > .05 and absf(at(fx, x, z)) + absf(at(fz, x, z)) < .25 and _far(x, z, .24): _put("lily", x, z, .2, r_.randf_range(.9, 1.4))
	for i in many_[2]:
		var x := r_.randf_range(-M, M); var z := r_.randf_range(-M, M); var dd := at(d, x, z); if not core and maxf(absf(x), absf(z)) < CORE: continue
		if dd < .22 or not _far(x, z, .13): continue
		var m := mead.get_noise_2d(x, z); var k := r_.randf()
		if m > .3 and k < .5: _put(["fl_white", "fl_yellow", "fl_lilac", "fl_red"][int((reed.get_noise_2d(x * .4, z * .4) + 1) * 4) % 4], x, z, .02, r_.randf_range(.85, 1.25))
		elif k < .025: _put(["bush_a", "bush_b"][r_.randi() % 2], x, z, .17, r_.randf_range(.8, 1.3))
		elif k < .038:
			_put("rock_" + "abc"[r_.randi() % 3], x, z, .2, r_.randf_range(.7, 1.4))
			for s in 2: _put("stone_" + "abc"[r_.randi() % 3], x + r_.randf_range(-.36, .36), z + r_.randf_range(-.36, .36), 0, r_.randf_range(.3, .7))
		elif k < .046: _put(["log_a", "stump_a"][r_.randi() % 2], x, z, .2, r_.randf_range(.85, 1.15))
		elif k < .055: _put("shroom", x, z, .04, r_.randf_range(.8, 1.2))
		elif k < .075: _put("fern", x, z, .07, r_.randf_range(.8, 1.3))
	for i in many_[3]:
		var x := r_.randf_range(-M, M); var z := r_.randf_range(-M, M); var dd := at(d, x, z); if not core and maxf(absf(x), absf(z)) < CORE: continue
		if dd > .08 and r_.randf() < .36 + .5 * mead.get_noise_2d(x, z) + (.4 if dd < .5 else 0.0): tufts.append_array([x, z, r_.randf() * TAU, r_.randf_range(.7, 1.35)])
