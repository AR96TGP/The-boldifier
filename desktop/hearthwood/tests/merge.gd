extends SceneTree
# Puts every pair of buildings side by side in hundreds of random ways, like players do, and counts how often they can become something new.
func _init() -> void:
	var r := RandomNumberGenerator.new(); r.seed = 5; var bad := 0
	for k in Defs.RECIPES:
		if OS.has_environment("PART") and Defs.RECIPES.keys().find(k) % 2 != int(OS.get_environment("PART")): continue
		var of: Array = Defs.RECIPES[k].of; var all := 0; var good := 0; var off := 0.0
		for s in [42, 7, 501, 3]:
			var v := Village.new(s); v.rank = 4; v.phase = 9; for w in v.folk: v.folk[w].step = 3
			var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID)
			for g in v.res: v.res[g] = 9e9
			for y in [-8, -3, 2, 7]: v.build_roads(range(-14, 15).map(func(i): return Vector2i(cx + i, cy + y)))
			for x in [-12, -4, 4, 12]: v.build_roads(range(-10, 11).map(func(i): return Vector2i(cx + x, cy + i)))
			var here := 0; var tries := 0
			while here < 60 and tries < 6000:
				tries += 1; var a := v.fresh(of[tries % 2], r.randi() % 46 + 24, r.randi() % 46 + 24, r.randi() % 4); if v.fits(a) != "" or (tries % 3 and Defs.B[a.type].road and not v.on_road(a)): continue
				a = v.put(a); var spots := []
				for q in Village.around(v.ground(a)):
					for t in 4: for d in [Vector2i(0, 0), Vector2i(-1, 0), Vector2i(0, -1), Vector2i(-1, -1)]:
						var c := v.fresh(of[1 - tries % 2], q.x + d.x, q.y + d.y, t); if v.fits(c) == "" and [k, a.id] in v.pairs(c): spots.append(c)
				if not spots.is_empty(): here += 1; all += 1; var w := v.ways(spots[r.randi() % spots.size()], k, a.id); good += int(not w.is_empty()); if not w.is_empty(): off = maxf(off, View.middle(w[0]).distance_to(View.middle(a)))
				v.remove(a)
		var part := 100.0 * good / maxi(all, 1); print("%-12s %3d of %3d can join: %d%%, at most %.1f tiles away" % [k, good, all, part, off]); if part < 90 or all < 30: bad += 1
	print("ALL GOOD" if bad == 0 else "%d recipes are too hard to make" % bad); quit(1 if bad else 0)
