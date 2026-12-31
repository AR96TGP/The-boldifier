extends "res://atmo/vil.gd"
# a town of the kingdom (PH=8) or the empire (PH=9): square, main street, canal with bridges, joined buildings, houses of any shape, decorations
func rect(x: int, y: int, w: int, d: int) -> Array: 
	var l := []; for k in w * d: l.append(Vector2i(x + k % w, y + k / w))
	return l
func rich() -> void: for k in v.res: v.res[k] = 1e8
func village() -> void:
	seed(4); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true
	v = Village.new(42); v.rank = 4; v.phase = int(OS.get_environment("PH")); v.hall_due = 4; v.seen.crowned = true; v.goal = 13; for i in 16: v.mine[i] = 3 if v.kind_of(i) == "" or Land.is_core(i) else v.mine[i]
	for t in Defs.OPENS: v.open[t] = true
	for t in Defs.DECO: v.own[t] = 50; v.known[t] = true
	rich(); var hall := {}; for r_ in range(0, 9): for q in rect(int(v.land.start.x) + Defs.MID - r_, int(v.land.start.y) + Defs.MID - r_, r_ * 2 + 1, r_ * 2 + 1):
		var o := v.fresh("hall", q.x, q.y); if hall.is_empty() and v.fits(o) == "": hall = v.put(o)
	hall.lv = 4; print("hall ", hall.x, " ", hall.y, " ", hall.get("w"), "x", hall.get("d")); var X: int = hall.x; var Y: int = hall.y
	v.build_roads(rect(X - 1, Y + 2, 5, 3)); v.build_roads(rect(X - 13, Y + 3, 30, 2)); v.build_roads(rect(X - 12, Y - 4, 28, 1)); v.build_roads(rect(X - 12, Y + 13, 28, 1)); v.build_roads(rect(X - 3, Y - 10, 1, 24)); v.build_roads(rect(X + 6, Y - 10, 1, 24)); v.build_roads(rect(X - 11, Y - 4, 1, 18)); v.build_roads(rect(X + 13, Y - 4, 1, 18))
	print("canal ", Canals.build(v, rect(X - 13, Y + 8, 29, 1))); for q in [X - 3, X + 6, X - 11, X + 13]: v.build_roads([Vector2i(q, Y + 8)], {Vector2i(q, Y + 8): 2})
	var shapes := ["###/#..", "##/##", "####/#..#", "###/###", "####/####/####/####", "##", "###/.#.", "##/#.", "####", "###/###/#..", "##/##/##", "#", "##", "##/.#", "###"]; var r := RandomNumberGenerator.new(); r.seed = 9; var n := 0
	var spots := []; for y in range(Y - 10, Y + 17): for x in range(X - 14, X + 17): spots.append(Vector2i(x, y))
	spots.sort_custom(func(a, b): return Vector2(a.x - X - 1, a.y - Y - 5).length() < Vector2(b.x - X - 1, b.y - Y - 5).length())
	var work := ["tavern", "cathedral", "market", "bakery", "goldenmill", "well", "harbour", "bathhouse", "windmill", "bakershouse", "beergarden", "garden", "townhouse", "greenhouse", "smithy", "embassy", "winery", "school", "orchardinn", "barn", "farm", "well", "sawmill", "bench"].filter(func(t): return Defs.B.has(t)); print(work)
	if v.phase == 9: work = ["library", "theatre", "clockmaker", "orangecourt", "aqueduct", "musichall", "cakehouse", "greatbaths", "orchard", "healing", "fairground", "scholar", "lampbazaar", "glass", "vineyard", "windpump", "butterflies", "granary", "millhouse", "bakery", "tavern", "brewery", "marmalade", "lanternhouse", "breadhall"].filter(func(t): return Defs.B.has(t)); print(work.size())
	var turn := 0
	for q: Vector2i in spots:
		if v.bld[Blocks.at(q)] != 0 or v.road[Blocks.at(q)] != 0 or Vector2(q.x - X - 1, q.y - Y - 5).length() > 11.5: continue
		rich(); turn += 1
		if turn % 3 == 1 and not work.is_empty():
			for t in work:
				var o := v.fresh(t, q.x, q.y); if v.fits(o) != "" or not v.on_road(o): continue
				o.turn = v.facing(o) if o.w == o.d else 0; v.put(o); work.erase(t); break
			if v.bld[Blocks.at(q)] != 0: continue
		if not v.on_road({"x": q.x, "y": q.y, "w": 1, "d": 1, "turn": 0, "type": "bench", "id": 0, "shape": ""}): continue
		for i in shapes.size():
			var rows: PackedStringArray = shapes[(n + i) % shapes.size()].split("/"); var l := []; for j in rows.size(): for e in rows[j].length(): if rows[j][e] == "#": l.append(q + Vector2i(e, j))
			if not l.all(func(p): return v.owns(p.x, p.y) and not v.soaked(p.x, p.y) and v.bld[Blocks.at(p)] == 0 and v.road[Blocks.at(p)] == 0 and not v.is_canal(p.x, p.y)) or Blocks.why_no_plan(v, l, 1) != "": continue
			var o := Blocks.plan(v, l, 1); if o.is_empty(): continue
			o.todo.lv = 1 + r.randi() % 4; Blocks.work(v, 4000); n += 1; break
	print(n, " houses, ", v.b.size(), " in all"); var d := func(t, x, z, rot := 0.0): v.own[t] = 50; var e: Dictionary = v.put_deco({"id": 0, "type": t, "x": x - 48.0, "z": z - 48.0, "rot": rot}); if e.is_empty(): print("no ", t, " ", x - X, " ", z - Y, " ", v.why_no_deco(t))
	var mid := X + 1.5; var set_ := ["royalfountain", "lion", "lion", "royallamp", "royallamp", "royalbanner", "royalbanner", "knight", "knight", "crownhedge", "crownhedge", "rosegate"] if v.phase == 8 else ["goldhorse", "marblecolumn", "marblecolumn", "firebowl", "firebowl", "emperorbanner", "emperorbanner", "orangetree", "orangetree", "marblebench", "marblebench", "mosaic", "orangetree", "orangetree"]
	var at := [[0, 3.5], [-1.0, 2.35], [1.0, 2.35], [-1.6, 3.4], [1.6, 3.4], [-2.2, 2.4], [2.2, 2.4], [-1.55, 4.5], [1.55, 4.5], [-2.25, 3.5], [2.25, 3.5], [0, 4.75], [-.8, 4.5], [.8, 4.5]]
	for i in set_.size(): if Defs.DECO.has(set_[i]): d.call(set_[i], mid + at[i][0], Y + at[i][1])
	v.pop = 700; v.happy = 84; v.tick(); v.clock = .3; m._show(v); m.slot = 0; m.resume(); for i in 120: m.view._spawn()
	for w in m.view.walkers: w.p = r.randf() * (w.path.size() - 1.2)
	c = View.spot(X + 1.5, Y + 3.5); m.ui.hud.visible = false; m.ui.visible = false
	if m.ui.get("reveal"): m.ui.reveal.visible = false
