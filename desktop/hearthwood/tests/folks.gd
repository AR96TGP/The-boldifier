extends SceneTree
# The robot of exp.gd never made friends with the forest and the mountain people. This brings them, with their houses, into the villages of the review build: DIR=folder
const TRIO := {"river": ["embassy", "teahouse", "boatbuilder"], "forest": ["embassy_forest", "greenhouse", "beekeeper"], "mountain": ["embassy_mountain", "smithy", "bathhouse"]}
const EMPIRE := ["vineyard", "orchard", "glass", "aqueduct", "library", "theatre"]
func _initialize() -> void:
	var dir := OS.get_environment("DIR")
	for n in range(8, 14):
		var file := "%s/%d.json" % [dir, n]; var v := Village.unpack(JSON.parse_string(FileAccess.get_file_as_string(file))); var had := {"res": v.res.duplicate(), "safe": v.safe.duplicate()}; var todo := []
		for who in TRIO:
			var f: Dictionary = v.folk[who]
			if n == 8 and who == "mountain": if f.step == 0: f.step = 1; f.trips = 1; continue # in the City they can still be won
			for k in Defs.LIKES[who]: if f.likes.size() < Defs.HEARTS and not k in f.likes: f.likes.append(k)
			f.step = maxi(f.step, 2); f.trips = maxi(f.trips, 4); v.treasure[who] = maxi(v.treasure.get(who, 0), 4); todo.append_array(TRIO[who])
		if n == 13: todo.append_array(EMPIRE); for t in EMPIRE: v.open[t] = true; v.known[t] = true; v.unseen.erase(t); v.tasks.erase(t)
		for k in v.res: v.res[k] = 1e9
		for t in todo:
			if v.count(t, false) > 0: continue
			var at := _spot(v, t); var o: Dictionary = v.put(at) if not at.is_empty() else {}; v.known[t] = true; v.unseen.erase(t); print("village %d: %s %s %s" % [n, t, "at %d,%d" % [o.x, o.y] if not o.is_empty() else "HAS NO PLACE", "" if o.is_empty() or v.active(o) else "AND NO ROAD"])
		v.res = had.res; v.safe = had.safe; var old := v.pop; var s := JSON.stringify(v.pack()); var u := Village.unpack(JSON.parse_string(s)); print("village %d: %s, people %d of %d, next step: %s" % [n, u.folk.keys().map(func(k): return "%s %d" % [k, u.folk[k].step]), old, u.homes().room, u.why_no_step(u.phase + 1) if u.phase < 9 else "-"])
		var w := FileAccess.open(file, FileAccess.WRITE); w.store_string(s); w.close()
	quit()
func _spot(v: Village, t: String) -> Dictionary: # the nearest free place beside a road, and if there is none, one with a short new road
	var best := {}; var far := INF; var road := []
	for turn in 4: for y in Defs.MAP: for x in Defs.MAP:
		var d := Vector2(x, y).distance_to(Vector2(48, 48)); if d >= far or not v.mine[Land.piece(x, y)] == 3: continue
		var o := v.fresh(t, x, y, turn); if v.fits(o) == "" and (not Defs.B[t].road or v.connected(o)): best = o; far = d
	if not best.is_empty(): return best
	for turn in 4: for y in Defs.MAP: for x in Defs.MAP:
		var o := v.fresh(t, x, y, turn); if Vector2(x, y).distance_to(Vector2(48, 48)) < 44 and v.fits(o) == "": for side in [Vector2i(0, 1), Vector2i(1, 0), Vector2i(0, -1), Vector2i(-1, 0)]:
			var l := []; var q := Vector2i(x + (o.w if side.x > 0 else 0 if side.y else -1), y + (o.d if side.y > 0 else 0 if side.x else -1))
			while l.size() < (road.size() if road.size() else 14) and Village.inside(q.x, q.y) and not v.is_road(q.x, q.y) and v.can_road(q.x, q.y): l.append(q); q += side
			if l.size() and v.is_road(q.x, q.y) and (road.is_empty() or l.size() < road.size()): best = o; road = l
	if not road.is_empty(): v.build_roads(road)
	return best
