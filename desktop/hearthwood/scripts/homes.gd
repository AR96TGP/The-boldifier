class_name Homes
# The shapes that one to four houses can make. A shape has a name and a turn; the squares follow from that.
const NAMES := {"one": "House", "two": "Double House", "line": "Row House", "corner": "Corner House", "long": "Long House", "manor": "Manor", "wing": "House with a Wing", "ell": "Corner House", "ell2": "Corner House", "zig": "Zigzag House", "zag": "Zigzag House"}
const MOST := 4
static var _info := {}; static var _known := {}
static var _stone := {}
static func smoke(k: String, age: int) -> Array: # where the smoke comes out: the kingdom and the empire build other roofs
	if age and not _stone.has(age): _stone[age] = JSON.parse_string(FileAccess.get_file_as_string("res://models/%shomes.json" % ["", "royal/", "empire/"][age]))
	return (_stone[age] if age else {}).get(k, info(k)).smoke
static func info(k: String) -> Dictionary: # what homes.py wrote down about every model
	if _info.is_empty(): _info = JSON.parse_string(FileAccess.get_file_as_string("res://models/homes.json"))
	return _info[k]
static func _spun(l: Array, turn: int) -> Array: # squares of the model as map tiles, turned, not yet moved to 0,0
	var o := []
	for c in l:
		var q := Vector2i(int(c[0]), -int(c[1]))
		for i in turn: q = Vector2i(q.y, -q.x)
		o.append(q)
	return o
static func corner(shape: String, turn: int) -> Vector2i: # the smallest x and y after turning
	var m := Vector2i(99, 99)
	for q in _spun(info(shape + "_1").cells, turn): m = m.min(q)
	return m
static func cells(shape: String, turn: int) -> Array:
	var k := shape + str(turn)
	if not _known.has(k): var m := corner(shape, turn); _known[k] = _spun(info(shape + "_1").cells, turn).map(func(q): return q - m)
	return _known[k]
static func garden(shape: String, turn: int) -> Array: # the empty corners inside the rectangle
	if not _info.has("one_1"): info("one_1")
	if not _info.has(shape + "_garden"): return []
	var k := "g" + shape + str(turn)
	if not _known.has(k): var m := corner(shape, turn); _known[k] = _spun(info(shape + "_garden").cells, turn).map(func(q): return q - m)
	return _known[k]
static func size(shape: String, turn: int) -> Vector2i:
	var m := Vector2i.ZERO
	for q in cells(shape, turn): m = m.max(q)
	return m + Vector2i.ONE
static func heights(shape: String, stories: int) -> Array: return info("%s_%d" % [shape, stories]).heights
static func squares(shape: String) -> int: return info(shape + "_1").cells.size()
static func rooms(shape: String, stories: int) -> int: return heights(shape, stories).reduce(func(a, b): return a + int(b), 0)
static func rising(shape: String, stories: int) -> int: # how many squares grow when this story is added
	var a := heights(shape, stories - 1); var b := heights(shape, stories); var n := 0
	for i in a.size(): if b[i] > a[i]: n += 1
	return n
static func find(l: Array) -> Array: # every [shape, turn] that covers exactly these squares
	var m := Vector2i(99, 99); var want := {}; var out := []
	for q in l: m = m.min(q)
	for q in l: want[q - m] = true
	for s in NAMES:
		if squares(s) != l.size(): continue
		for t in 4: if cells(s, t).all(func(q): return want.has(q)): out.append([s, t])
	return out
# ---- the same questions for a house of any shape
static func name_of(o: Dictionary) -> String:
	if o.shape != "free": return NAMES[o.shape]
	var n: int = o.cells.size() + (o.todo.cells.size() if o.has("todo") else 0); return "Great House" if n > 24 else ("Large House" if n > 9 else "House")
static func many(o: Dictionary) -> int: return o.cells.size() if o.shape == "free" else squares(o.shape)
static func beds(o: Dictionary) -> int: return Blocks.beds(o) if o.shape == "free" else rooms(o.shape, o.lv) * 2
static func grows(o: Dictionary, stories: int) -> int: return o.cells.size() if o.shape == "free" else rising(o.shape, stories)
