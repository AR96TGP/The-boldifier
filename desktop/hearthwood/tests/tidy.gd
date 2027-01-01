extends SceneTree
# The robot of exp.gd paves whole rivers. This thins such bridges to one lane, and no building loses its road: DIR=folder with the villages of the review build
func _initialize() -> void:
	var dir := OS.get_environment("DIR")
	for n in range(1, 14):
		var file := "%s/%d.json" % [dir, n]; var s: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(file)); var v := Village.unpack(s.duplicate(true)); var gone := 0; var off := v.b.values().filter(func(o): return not v.connected(o)).size(); var all := 0; var more := true
		for y in Defs.MAP: for x in Defs.MAP: all += int(v.is_road(x, y) and v.is_water(x, y))
		while more:
			more = false
			for y in Defs.MAP: for x in Defs.MAP: if v.is_road(x, y) and v.is_water(x, y) and _spare(v, x, y): v.road[y * Defs.MAP + x] = 0; gone += 1; more = true
		s.road = Marshalls.raw_to_base64(v.road.slice(0, Defs.MAP * Defs.MAP)); var u := Village.unpack(s.duplicate(true)); var off2 := u.b.values().filter(func(o): return not u.connected(o)).size()
		print("village %d: %d of %d bridge tiles taken away, buildings without a road %d before, %d after" % [n, gone, all, off, off2])
		var f := FileAccess.open(file, FileAccess.WRITE); f.store_string(JSON.stringify(s)); f.close()
	quit()
func _spare(v: Village, x: int, y: int) -> bool: # the ways around it stay together without it
	var ring := [Vector2i(0, -1), Vector2i(1, -1), Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 1), Vector2i(-1, 1), Vector2i(-1, 0), Vector2i(-1, -1)]; var r := ring.map(func(q): return v.is_road(x + q.x, y + q.y))
	for q in ring: if v.inside(x + q.x, y + q.y) and v.bld[(y + q.y) * Defs.MAP + x + q.x] and absi(q.x) + absi(q.y) == 1: return false # a house stands beside it
	var sides := 0; var groups := 0
	for i in [0, 2, 4, 6]: if r[i]: sides += 1; if not (r[(i + 7) % 8] and r[(i + 6) % 8]): groups += 1
	return groups == 1 or sides == 0
