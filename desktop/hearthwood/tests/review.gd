extends "res://tests/play.gd"
# Only in the review build: every ready village, the unlimited switch, start over, and places of your own. PART=rules without a window, or the mouse. SHOTS=folder
func same(a: Dictionary, b: Dictionary) -> bool: return a.keys().all(func(k): return absf(a[k] - b[k]) < .01)
func go() -> void:
	ok(Review.on() and Review.ready_ones().size() == 13, "thirteen ready villages"); if not Review.on(): quit(1); return
	if OS.get_environment("PART") == "rules": rules()
	else: await pages_()
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); if m: m.queue_free()
	quit(mini(bad, 1))
func rules() -> void:
	var want := [0, 1, 2, 3, 4, 5, 6, 7, 7, 8, 8, 9, 9]
	for i in range(1, 14):
		var t: String = "%d %s: " % [i, Review.ready_ones()[i - 1][0]]; var v := Village.unpack(JSON.parse_string(FileAccess.get_file_as_string(Review.fresh(i)))); ok(v.phase == want[i - 1], t + "phase %d" % v.phase); ok(v.before.is_empty(), t + "opens with normal goods"); var p0 := v.pop; var h0 := v.happy
		if i in [9, 11]: # one click away from the big change
			var miss := v.needs(v.phase + 1).filter(func(n): return n[2] < n[3] and not "in the chest" in n[1] and not n[0].begins_with("hall_")); ok(miss.is_empty(), t + "only the chest is missing: %s" % [miss])
			var u := Village.unpack(v.pack().duplicate(true)); ok(u.phase == v.phase, t + "does not jump"); while u.fill_chest(): pass
			if i == 9: ok(u.grow_hall(), t + "the palace: " + u.why_no_hall())
			u._after(); ok(u.phase == v.phase + 1, t + "the big change comes")
		for k in 120: v.update(5) # ten minutes
		ok(v.pop >= p0 * .9, t + "nobody runs away: %d, then %d" % [p0, v.pop]); ok(v.happy >= mini(h0 - 15, 45), t + "stays happy: %d, then %d" % [h0, v.happy])
		var res := v.res.duplicate(); var safe := v.safe.duplicate(); var tre := v.treasure.duplicate(); var ac := v.acorns
		Review.flip(v); ok(Review.lots(v) and v.res.wood == Review.LOTS and v.missing({"gold": 500000, "stone": 90000}) == "", t + "unlimited")
		for k in 36: v.update(5)
		ok(v.res.values().all(func(x): return x > Review.LOTS * .9) and v.full.is_empty(), t + "it stays full, without complaints about stores")
		var s := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(Review.lots(s), t + "the switch is saved"); Review.flip(s); ok(same(s.res, res) and same(s.safe, safe) and same(s.treasure, tre) and s.acorns == ac, t + "off: exactly what was there before %s" % [[res, s.res]]); ok(not s.pack().has("before"), t + "nothing of it stays in the save")
		print("%-34s %4d people, happy %d, %d buildings; after 10 minutes %d, happy %d; unlimited 3 minutes: phase %d, %d people" % [t, p0, h0, v.b.size(), v.pop, v.happy, v.phase, v.pop])
func has(t: String) -> bool: return buttons(m.ui.page if m.ui.page else m.ui.hud).any(func(b): return b.text == t)
func nth(t: String, n: int) -> void: # the button of that name in the place with this number
	var l := buttons(m.ui.page).filter(func(b): return b.text == t); l.sort_custom(func(a, b): var p: Vector2 = a.global_position; var q: Vector2 = b.global_position; return p.x < q.x if absf(p.x - q.x) > 200 else p.y < q.y); ok(n < l.size(), "%s, number %d of %d" % [t, n, l.size()]); if n < l.size(): await click(l[n].get_global_rect().get_center())
func pages_() -> void:
	root.size = Vector2i(int(OS.get_environment("W")) if OS.has_environment("W") else 1600, int(OS.get_environment("H")) if OS.has_environment("H") else 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true
	if OS.has_environment("VILLAGE"): await cities([int(OS.get_environment("VILLAGE"))]); return # only a picture of one
	ok(m.opt.film, "the film does not play"); ok(has("Ready villages") and not has("Continue"), "the first page leads to the ready villages"); await shot("r1_start"); await press("Ready villages"); ok(buttons(m.ui.page).filter(func(b): return b.text == "Play").size() == 13 and not has("Start over"), "thirteen to play, nothing to start over"); await shot("r2_villages")
	await nth("Play", 0); ok(m.slot == 1 and m.running and m.v.phase == 0, "the camp"); await shot("r3_camp"); var gold: float = m.v.res.gold
	await press("Unlimited: off"); ok(Review.lots(m.v) and has("Unlimited: on"), "a click switches it on"); await shot("r4_unlimited"); m.start_building(); m.ui.cat = "homes"; m.ui.show_shelf(); await shot("r5_shelf"); m.stop_building(); await key(KEY_U); ok(not Review.lots(m.v) and absf(m.v.res.gold - gold) < 5, "U switches it off: %s, %s" % [gold, m.v.res.gold])
	m.v.res.gold = 77.0; m.to_start(); await wait(2); ok(has("Continue"), "continue"); await press("Ready villages"); ok(has("Start over"), "the camp can start over"); await shot("r6_started"); await press("Start over"); await press("Really?"); ok(not has("Start over"), "it is as it was"); await nth("Play", 0); ok(absf(m.v.res.gold - gold) < 5, "with its gold: %s" % m.v.res.gold)
	for i in Review.OWN: m.new_village(); await wait(1); ok(m.slot == 14 + i, "a village of your own in place %d" % m.slot)
	m.new_village(); await wait(2); ok(m.ui.on_page() and m.slot == 18, "no sixth one"); await shot("r7_own_full"); await press("Remove"); await press("Really?"); ok(not FileAccess.file_exists(m._file(14)), "one is removed")
	await cities([10, 12, 13])
func cities(l: Array) -> void:
	for i in l:
		m.play(i); await wait(6); m.ui.reveal.clear(); ok(m.slot == i, "village %d opens" % i); m.v.clock = .3; if not Review.lots(m.v): m.unlimited()
		await wait(20); await shot("r8_village_%d" % i)
	m.start_building(); m.ui.cat = "village"; m.ui.show_shelf(); await shot("r9_shelf_empire"); m.stop_building()
