extends "res://tests/play.gd"
# From a City to a Kingdom: a village of 700 people that a robot has built (tests/city.json) gets its palace, and everything changes its look
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true
	var s: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://tests/city.json")); var v := Village.unpack(s); v.phase = 7; v.rank = 3; var h := v.the("hall"); h.lv = 3;
	for k in v.safe: v.safe[k] = 0.0
	m._show(v); m.slot = 0; m.resume(); await wait(4); ok(not m.ui.pic("bakery_1", 10).texture.resource_path.contains("royal/"), "a City has the old pictures"); ok(not m.view.royal and v.pop > 640 and v.pieces() >= 6, "a big City: %d people, %d buildings, %d pieces" % [v.pop, v.b.size(), v.pieces()])
	m.ui.hall(); await wait(2); var t := words(m.ui); ok(t.contains("Kingdom") and t.contains("40000") and t.contains("The wonders"), "the page tells what a palace needs"); await shot("k0-page"); await press("The wonders"); ok(words(m.ui).contains("only one of each"), "the wonders are still there"); await press("The palace"); ok(v.why_no_hall() != "" and not v.grow_hall(), "not without a full chest: " + v.why_no_hall())
	for k in Defs.RANKS[4].safe: v.safe[k] = float(Defs.RANKS[4].safe[k])
	v.happy = 80; var was: int = v.mine.find(3, 0); var six: Array = range(16).filter(func(i): return v.mine[i] == 3 and not Land.is_core(i)); v.mine[six[0]] = 0; if v.pieces() < 6: ok(v.why_no_hall().contains("more land"), "six pieces of land: " + v.why_no_hall())
	v.mine[six[0]] = 3; ok(v.why_no_hall() == "", "now it can grow: " + v.why_no_hall()); var worked := v.b.values().filter(func(o): return v.active(o)).map(func(o): return o.id); m.ui.reveal.quick = false; m.ui.hall(); await wait(2); await press("Let it grow") if words(m.ui).contains("Let it grow") else m.grow_hall()
	ok(v.rank == 4 and v.phase == 8 and v.the("hall").lv == 4, "a Kingdom: rank %d, phase %d" % [v.rank, v.phase]); ok(worked.all(func(i): return v.active(v.b[i])), "nothing stops working on the first day"); m.ui.refresh(); ok(not words(m.ui.tracker).contains("cut off"), "and no warning"); ok(v.safe.gold < 10, "the chest has paid")
	var shots := 0
	for i in 1500:
		await wait(1); if m.view.front > 6 and shots == 0 and m.view.royal: shots = 1; await shot("k1-begins")
		if m.view.front > 24 and shots == 1: shots = 2; await shot("k2-runs")
		if m.view.royal and m.view.front > 500 and m.ui.reveal.showing() and shots == 2: shots = 3; await wait(30); await shot("k3-title"); break
	ok(m.view.royal and m.view.front > 500 and m.view._wait.is_empty(), "the stone has run through every street: %s, %d left" % [m.view.front, m.view._wait.size()]); ok(m.ui.reveal.showing() and words(m.ui.reveal).contains("Kingdom"), "then the title: " + words(m.ui.reveal)); looks(v, "after the change")
	m.ui.reveal.clear(); m.ui.reveal.quick = true; var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); m._show(u); await wait(4); ok(m.view.royal, "after loading at once"); looks(u, "after loading")
	for k in ["house", "bakery", "well"]: u.res.gold = 9e6; u.res.wood = 9e6; u.res.stone = 9e6; var o := find_place(u, k); if not o.is_empty(): o = u.put(o); await wait(1); ok(royal_(o) if ResourceLoader.exists("res://models/baked/royal/%s_1.res" % k) or k == "house" else true, "a new %s is made of stone, too" % k)
	ok(m.ui.pic("bakery_1", 10).texture.resource_path.contains("royal/") and not m.ui.pic("bakery_1", 10, true).texture.resource_path.contains("royal/"), "the pictures are of stone, too"); for q2 in Defs.B: if Defs.B[q2].cat in ["homes", "food", "crafts", "village", "recipe"] and not q2 in ["hall", "dock"]: ok(ResourceLoader.exists("res://icons/royal/%s_1.png" % q2), "a picture in stone for " + q2)
	m.ui.way(); await wait(2); ok(words(m.ui).contains("From a tent to a kingdom") and words(m.ui).contains("Empire"), "the way page"); await shot("k4-way"); m.ui.close(); m.ui.hall(); await wait(2); ok(words(m.ui).contains("Royal Palace") and words(m.ui).contains("Wonders"), "the palace page"); await shot("k5-palace"); m.ui.close()
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func find_place(v: Village, t: String) -> Dictionary:
	for y in range(24, 72): for x in range(24, 72): var o := v.fresh(t, x, y); if v.fits(o) == "": return o
	return {}
func royal_(o: Dictionary) -> bool: return m.view.nodes[o.id].get_children().filter(func(q): return q is MeshInstance3D).any(func(q): return m.view._mesh.keys().any(func(k): return k.begins_with("royal/") and m.view._mesh[k] == q.mesh))
func looks(v: Village, at_: String) -> void: # stone for all that belongs to the town; the places behind the clouds, wonders and decorations stay as they are
	var plain := {}
	for o in v.b.values():
		var c: String = Defs.B[o.type].cat; var r := royal_(o)
		if c in ["land", "wonder"]: ok(not r, "%s: %s never changes" % [at_, o.type])
		elif not r: plain[o.type] = plain.get(o.type, 0) + 1
	ok(plain.keys().all(func(k): return not ResourceLoader.exists("res://models/baked/royal/%s_1.res" % k) and k != "house"), "%s: these stayed as they were: %s" % [at_, plain]); print(at_, ", without a stone version: ", plain)
