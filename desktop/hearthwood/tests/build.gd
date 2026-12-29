extends "res://tests/high.gd"
# Building in height, with a real mouse: a big house as a plan, a tunnel, a floor, a stair by drawing a road, a floor in the air, and looking through glass
var v: Village
func point(q: Vector2i) -> Vector2: return m.view.cam.unproject_position(View.spot(q.x + .5, q.y + .5))
func over(q: Vector2i) -> void:
	var p := point(q); slide(p, p); await wait(2); m._over = m._tile(p); m._mark = ""; if m.draft: m.draft.over = m._over
	if m.mode in m.LINES or m.draft: m._marks()
	elif not m.held.is_empty(): m._aim(p)
func tap(q: Vector2i) -> void: await over(q); await click(point(q))
func look(q: Vector2i, z := 9.0) -> void: m.view.jump(View.spot(q.x + .5, q.y + .5), z); await wait(3)
func go() -> void:
	RenderingServer.render_loop_enabled = false; root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(3); m.opt.chosen = true; v = city(); rich(v); m._show(v); m.slot = 0; m.resume(); await wait(3); m.ui.reveal.clear(); m.ui.reveal.quick = true
	var p := place_for(v, 16, 14); ok(p.x > 0, "a free place"); if p.x < 0: quit(); return
	v.put(v.fresh("well", p.x + 9, p.y + 11)); await look(p + Vector2i(6, 7), 10.5); m.start_building(); m.ui.cat = "homes"; m.ui.show_shelf(); await press("Big House"); ok(m.draft != null, "drawing a big house")
	await tap(p + Vector2i(1, 2)); await over(p + Vector2i(6, 7)); ok(m.draft.rect(m.draft.over).size() == 36, "six by six: %d %s %s" % [m.draft.rect(m.draft.over).size(), m.draft.corner, m.draft.over]); await _shot("b1-drawing"); await tap(p + Vector2i(6, 7)); ok(m.draft.cells.size() == 36, "the rectangle stays"); await shot("b2-plan")
	await press("Build 36 blocks"); ok(v.plans.size() == 1 and m.draft != null and m.draft.cells.is_empty(), "the builders begin: %s" % m.ui.news.text); var a: Dictionary = v.b[v.plans[0]]; Blocks.work(v, 100); m.stop_building(); await wait(2); m.ui.building(a); await shot("b3-builders"); Blocks.work(v, 2000); ok(a.lv == 2 and not a.has("todo"), "done"); await wait(2); m.ui.show_side(a); await shot("b4-side")
	# a road straight through it
	m.ui.close_side(); await look(p + Vector2i(6, 7), 10.5); m.start_building(); m.ui.cat = "tools"; m.pick("road"); await tap(p + Vector2i(0, 9)); await tap(p + Vector2i(3, 9)); await tap(p + Vector2i(3, 0)); ok(m.plan.size() == 13, "through the house: %d" % m.plan.size()); await shot("b5-tunnel"); await press("Build 13"); ok(a.arch.size() == 6, "six arches: %d" % a.arch.size()); await wait(2); ok(m.view.nodes[a.id].get_meta("glass"), "it turns to glass while you draw"); m.stop_building(); await wait(2); ok(not m.view.nodes[a.id].get_meta("glass"), "and back")
	# the floor
	m.ui.building(a); await wait(2); await press("Lay a stone floor"); ok(a.has("floor"), "a floor is ordered"); await shot("b6-floor"); v.played += 600; Blocks.morning(v); ok(a.laid, "ready in the morning"); m.ui.close_side()
	var b := Blocks.plan(v, rect(p.x + 10, p.y + 2, 5, 6), 2); Blocks.work(v, 3000); Blocks.lay(v, b); v.played += 600; Blocks.morning(v); await wait(3); ok(m.ui._ladder.visible, "the ladder is there")
	# a road climbs by itself
	m.start_building(); m.ui.cat = "tools"; m.pick("road"); await wait(1); var u := Blocks.up(p, 3); await tap(p + Vector2i(5, 11)); await over(u + Vector2i(5, 5)); await tap(u + Vector2i(5, 5)); ok(m._ups.size() == 1, "one stair: %s" % [m._ups]); await shot("b7-stair"); await press("Build %d" % m.plan.size()); ok(v.steps.size() == 1, "a stair stands: %s" % [v.steps])
	print("b ", b.get("laid"), " ", Blocks.why_no_plan(v, rect(p.x + 10, p.y + 2, 5, 6), 2), Blocks.why_no_floor(v, b) if b else "none", " ", range(16).map(func(i): return v.stone[Blocks.at(u + Vector2i(i, 4))]))
	# a floor in the air
	m.ui.show_shelf(); await press("Floor in the Air"); await tap(u + Vector2i(6, 3)); await tap(u + Vector2i(10, 6)); ok(m.draft.cells.size() == 12, "the gap: %d %s" % [m.draft.cells.size(), m.draft.hint()]); await shot("b8-air"); await press("Build 12"); ok(v.decks.size() == 12, "it hangs")
	m.stop_building(); m.start_building(); m.ui.cat = "tools"; m.pick("road"); await tap(u + Vector2i(5, 3)); await tap(u + Vector2i(14, 3)); await press("Build %d" % m.plan.size()); m.pick("canal"); await tap(u + Vector2i(2, 6)); await tap(u + Vector2i(1, 6)); m.drop_plan(); await tap(u + Vector2i(14, 5)); await tap(u + Vector2i(10, 5)); await press("Build 5"); ok(v.dug.size() == 5, "a canal up there")
	m.stop_building(); m.start_building(); m.ui.cat = "village"; m.pick("tavern"); await over(u + Vector2i(8, 5)); ok(m.held.y > 127, "it stands on the floor: %d" % m.held.y); await shot("b9-tavern"); await click(point(u + Vector2i(8, 5))); if not m.join.is_empty(): await press("Stay neighbours")
	ok(v.b.values().any(func(o): return o.type == "tavern" and o.y > 127), "the tavern hangs: " + m.ui.news.text); m.stop_building(); await wait(3); await shot("b10-all"); await key(KEY_PAGEDOWN); await key(KEY_PAGEDOWN); await wait(2); ok(m.level == 0 and m.view.nodes[a.id].get_meta("glass") == false, "the ground: houses below stay"); await shot("b11-ground"); m.set_level(2); m.view.yaw_to = 2.4; await wait(8); await shot("b12-round")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); m.queue_free(); quit()
