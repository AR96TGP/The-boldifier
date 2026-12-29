extends "res://tests/high.gd"
# What the empire brings: six buildings, each with its effort, twenty recipes, each with its wish, and the decorations.  SHOTS=folder for pictures
var wrong_ := 0
func yes(b: bool, t: String) -> void: if not b: wrong_ += 1; print("WRONG ", t)
func go() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1); var v := city(); rich(v); v.step = true; v.clock = .42; for k in v.folk: v.folk[k].step = 3
	var late: Array = Defs.RECIPES.keys().slice(Defs.LATE); yes(late.size() == 20, "twenty recipes")
	if OS.has_environment("ONLY"): v.phase = 9; await pictures(v); quit(); return # only look
	v.phase = 8; for t in ["vineyard", "orchard", "aqueduct"]: yes(not v.opened(t), t + " waits for the empire")
	yes(Defs.pages_in(8).size() == 20 and Defs.pages_in(9).size() == 40, "pages of the book"); v.phase = 9
	for t in Defs.B: if Defs.B[t].get("phase", 0) == 9 and t != "floor":
		for dir in ["empire/"]: yes(ResourceLoader.exists("res://models/baked/empire/%s_1.res" % t), "model " + t)
	for k in Defs.DECO: yes(ResourceLoader.exists("res://models/baked/d_%s.res" % k) , "model of " + k)
	# the efforts, one after the other
	for i in 24: v.dug.append(Vector2i(0, i)) # only counted here
	v._look_around(); yes(v.tasks.has("vineyard") and v.tasks.has("orchard") and v.tasks.has("aqueduct") and not v.tasks.has("glass"), "three efforts begin"); v.dug = v.dug.slice(0, -24)
	for t in ["vineyard", "orchard", "glass", "library", "theatre"]:
		if not v.tasks.has(t): Efforts.start(v, t)
		var q: Dictionary = v.tasks[t]
		match Efforts.ALL[t].kind:
			"spots": yes(q.spots.size() == Efforts.ALL[t].n, "%s has %d places" % [t, q.spots.size()]); for i in q.spots.size(): for h in Efforts.ALL[t].hits: yes(Efforts.hit(v, t, i), "%s hit %d" % [t, i])
			"seek": for i in 8: if not Efforts.done(v, t): var p := Efforts.hint(v, t, 48, 48); yes(p.is_finite(), "a place for " + t); if p.is_finite(): Efforts.seek(v, t, int(p.x), int(p.y))
			"evening": q.n = 1
		yes(Efforts.done(v, t), "effort " + t); v.open[t] = true; yes(v.why_not(t) == "", "%s can be built: %s" % [t, v.why_not(t)])
	v.open.aqueduct = true
	# the first floor: a flat roof, four hits with the hammer, and only then may you build up there
	v.open.erase("floor"); v.tasks.erase("floor"); yes(not v.may_climb(), "no floors before the master builder"); var pf := place_for(v, 8, 7); v.build_roads(rect(pf.x, pf.y + 6, 8, 1)); var big := Blocks.plan(v, rect(pf.x, pf.y, 5, 5), 1); Blocks.work(v, 5000); yes(v.have("great") > 0, "a flat roof stands")
	v._look_around(); yes(v.tasks.has("floor"), "the master builder asks"); Efforts._places(v, "floor") if v.tasks.floor.spots.is_empty() else null; var fs: Array = v.tasks.floor.spots; yes(fs.size() == 4, "four places on the roof: %s" % [fs])
	for i in fs.size(): yes(Efforts.stand(v, "roof", fs[i]).y > .8, "a place is up there"); for h in 3: yes(Efforts.hit(v, "floor", i), "hit the roof")
	yes(v.open.has("floor") and v.may_climb() and not v.has_method("nothing"), "now floors are open"); yes(Blocks.lay(v, big), "the first floor: " + Blocks.why_no_floor(v, big))
	# every recipe: hold, wish, make
	var p := place_for(v, 16, 6); yes(p.x >= 0, "a free place"); if p.x < 0: quit(1); return
	v.build_roads(rect(p.x, p.y + 5, 16, 1)); var was := []
	for k in late:
		var of: Array = Defs.RECIPES[k].of; var A: Dictionary = Defs.B[of[0]]; var a := v.put(v.fresh(of[0], p.x + 5 - (A.w - 1), p.y + 5 - A.d)); yes(not a.is_empty(), "%s stands" % of[0]); if a.is_empty(): continue
		var o := v.fresh(of[1], p.x + 6, p.y + 5 - Defs.B[of[1]].d); yes([k, a.id] in v.pairs(o), k + " glows"); v.phase = 8; yes(v.pairs(o).is_empty(), k + " not before the empire"); v.phase = 9
		v.glow(k); yes(v.book.get(k, 0) == 1, k + " in the book"); v.found[k] = -9999.0; yes(v.stage(k) == "asks", k + " asks"); v.help(k); yes(v.wants(k).size() > 0 and v.wants(k).all(func(w): return w[3] > 0), "wish of " + k); if Defs.RECIPES[k].wants[0][0].begins_with("s_"): was.append(k + str(v.wants(k)[0].slice(2)))
		v.quests.erase(k); v.book[k] = 2; var n := v.transform(o, k, a.id); yes(not n.is_empty(), k + " can be made")
		if not n.is_empty(): yes(v.active(n), k + " works"); v.remove(n)
		elif not v.b.get(a.id, {}).is_empty(): v.remove(a)
	print("stores: ", was)
	for k in ["firebowl", "mosaic", "orangetree"]: var n0 := v._much(k); v.deco[90000 + n0] = {"id": 90000, "type": k, "x": 0.0, "z": 0.0, "turn": 0}; yes(v._much(k) == n0 + 1, "counts " + k); v.deco.erase(90000 + n0)
	var s := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); yes(s.book == v.book and s.tasks.size() == v.tasks.size(), "saved")
	if OS.get_environment("SHOTS") != "": await pictures(s)
	print("ALL GOOD" if wrong_ == 0 else "WRONG: %d" % wrong_); quit(wrong_)
func pictures(v: Village) -> void:
	v.phase = 9; v.step = false; v.clock = float(OS.get_environment("CLOCK")) if OS.has_environment("CLOCK") else .42; rich(v); m._show(v); m.slot = 0; m.resume(); await wait(3); m.ui.reveal.clear(); m.ui.visible = false; m.set_speed(0); m.view.yaw_to = float(OS.get_environment("YAW")) if OS.has_environment("YAW") else .78
	if OS.has_environment("PAGES"): # the shelf, the book, a wish, and the cards
		m.ui.visible = true; v.step = true; for t in Defs.OPENS: v.open[t] = true
		var pf := place_for(v, 8, 7); v.build_roads(rect(pf.x, pf.y + 6, 8, 1)); Blocks.plan(v, rect(pf.x, pf.y, 6, 5), 2); Blocks.work(v, 5000); m.view.jump(View.spot(pf.x + 3, pf.y + 1), 6.0)
		v.tasks.erase("floor"); v.open.erase("floor"); v._look_around(); m.ui.refresh(); await wait(3); if v.tasks.has("floor"): m.ui.talk_effort("floor"); await wait(4); fits("effort"); await _shot("p1"); m.ui.close_talk(); v.open.floor = true
		m.start_building(); for q in ["food", "crafts", "village", "deco", "tools"]: m.ui.cat = q; m.ui.show_shelf(); await wait(6); fits("shelf " + q); await _shot("p2" + q)
		m.stop_building(); for k in ["cakehouse", "healing"]: v.book[k] = 2
		v.book.musichall = 1; v.found.musichall = -999.0; for pg in [2, 3]: m.ui.turn_to = pg; m.ui.recipes(["cakehouse", "healing"][pg - 2]); await wait(4); fits("book"); await _shot("p%d" % (pg + 1))
		m.ui.close(); m.ui.talk_wish("musichall"); await wait(4); fits("wish"); await _shot("p5"); m.ui.close_talk(); m.ui.reveal.clear(); m._crown(v) if false else null; print("ALL GOOD" if bad == 0 else "WRONG %d" % bad); return
	var l: Array = Defs.B.keys().filter(func(t): return Defs.B[t].get("phase", 0) == 9 and t != "floor"); for i in v.bld.size(): if i < 96 * 96: pass
	for i in v.b.keys(): v.remove(v.b[i])
	v.deco.clear(); for i in v.road.size(): v.road[i] = 0
	var c := place_for(v, 16, 13); for j in 7: # four in a row
		pass
	if OS.has_environment("KIND"): # a few of them, close
		var ks_ := OS.get_environment("KIND").split(","); for i in ks_.size(): var f: Dictionary = Defs.B[ks_[i]]; v.put(v.fresh(ks_[i], c.x + 1 + (i % 2) * 4, c.y + 3 + (i / 2) * 3 - f.d))
		m.view.jump(View.spot(c.x + 4.2, c.y + 3.6), 3.7); await wait(16); await _shot("k"); return
	for q in 4:
		if OS.has_environment("ONLY") and not str(q + 1) in OS.get_environment("ONLY"): continue
		for i in v.b.keys(): v.remove(v.b[i])
		for i in 9: var n := q * 9 + i; if n < l.size(): var f: Dictionary = Defs.B[l[n]]; v.put(v.fresh(l[n], c.x + 1 + (i % 3) * 4, c.y + 3 + (i / 3) * 4 - f.d))
		if q == 3: var ks := Defs.DECO.keys().filter(func(k): return Defs.DECO[k].get("phase", 0) == 9); for i in ks.size(): v.put_deco({"type": ks[i], "x": c.x - 48 + 2.0 + (i % 4) * 1.5, "z": c.y - 48 + 3.0 + (i / 4) * 1.8, "rot": 0.0})
		m.view.jump(View.spot(c.x + 6, c.y + 5) if q < 3 else View.spot(c.x + 4.2, c.y + 3.8), 6.4 if q < 3 else 3.2); await wait(16); await _shot(str(q + 1))
