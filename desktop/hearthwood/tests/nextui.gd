extends "res://tests/high.gd"
# What changed in 0.12, with a real mouse and pictures: quest cards, the goal, building sites, added blocks, good places. SHOTS=folder
var v: Village
func begin(w: Village) -> void: v = w; m._show(v); m.slot = 0; m.resume(); await wait(3); m.ui.reveal.clear(); m.ui.reveal.quick = true; m.ui.refresh(); await wait(3)
func tap(q: Vector2i) -> void:
	var p: Vector2 = m.view.cam.unproject_position(View.spot(q.x + .5, q.y + .5)); slide(p, p); await wait(2); m._over = m._tile(p); m._mark = ""; m.draft.over = m._over; m._marks(); await click(p)
func go() -> void:
	RenderingServer.render_loop_enabled = false; root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(3); m.opt.chosen = true
	# the innkeeper, and one click on the line at the side
	var w := city(); w.phase = 6; w.rank = 2; w.tasks.clear(); w.open.erase("tavern"); w.step = true; w.quests.clear(); w.plans.clear(); Efforts.start(w, "tavern"); w.goal = Defs.GOALS.size(); w.mood = 85.0; w.clock = .5; w.scout = {}; await begin(w); v.mood = 85.0; v.clock = .5; v.tasks.tavern.new = false; m.ui.refresh(); await wait(3)
	var l: Control = m.ui.tracker.get_child(0); var c := l.get_global_rect().get_center(); slide(c, c); await wait(1); slide(c, c + Vector2(1, 1)); await wait(3); var hv: Control = root.gui_get_hovered_control(); ok(is_instance_valid(l) and l.get_meta("lit", false), "the line lights up (%s, %s)" % [hv, l in m.ui._hot]); ok(l.mouse_default_cursor_shape == Control.CURSOR_POINTING_HAND, "and has a hand"); m.ui.refresh(); await wait(3); l = m.ui.tracker.get_child(0); ok(l.get_meta("lit", false), "still lit after the village went on"); await shot("n1-line")
	await click(c); await wait(12); ok(m.ui.talk.visible and words(m.ui.talk).contains("It begins at sunset"), "one click opens it, and it stays: " + words(m.ui.talk)); await shot("n2-innkeeper-day"); mouse(Vector2(800, 300), true); mouse(Vector2(800, 300), false); await wait(3); ok(not m.ui.talk.visible, "a click on the land closes it")
	v.clock = .84; for i in 8: v.mood = 85.0; Efforts.tick(v)
	m.ui.refresh(); await wait(2); c = m.ui.tracker.get_child(0).get_global_rect().get_center(); await click(c); await wait(6); ok(words(m.ui.talk).contains("counts right now") and words(m.ui.talk).contains("0:4"), "in the evening: " + words(m.ui.talk)); await shot("n3-innkeeper-evening"); m.ui.close_talk()
	# a goal line, too
	v.goal = 0; m.ui.refresh(); await wait(3); c = m.ui.goal.get_global_rect().get_center(); await click(c); await wait(10); ok(m.mode != "look" or m.ui.on_page() or m.ui.talk.visible, "the goal opens something"); m.stop_building(); m.ui.close()
	# a Hamlet: everything the Village needs, at once
	w = Village.new(7); w.begin(); w.phase = 2; w.pop = 31; w.mood = 62.0; w.safe.gold = 120.0; w.goal = Defs.GOALS.map(func(q): return q.id).find("hall"); await begin(w); v.goal = Defs.GOALS.map(func(q): return q.id).find("hall"); m.ui.refresh(); await wait(2); ok(words(m.ui.hud).contains("Become a Village") and words(m.ui.hud).contains("of 45") and words(m.ui.hud).contains("of 450") and words(m.ui.hud).contains("of 99"), "the goal shows all of it: " + words(m.ui.steps)); await shot("n4-hamlet")
	m.start_building(); m.ui.cat = "village"; m.ui.show_shelf(); await wait(2); ok(not words(m.ui.shelf).contains("Village Hall"), "no hall on the shelf yet"); m.stop_building(); m.ui.hall(); await wait(2); await shot("n5-chest"); m.ui.close(); v.pop = 46; for k in Defs.RANKS[1].safe: v.safe[k] = Defs.RANKS[1].safe[k] + 1
	v._after(); m.ui.reveal.clear(); m.ui.refresh(); await wait(3); ok(words(m.ui.hud).contains("Build your Village Hall"), "then the goal says so"); m.start_building(); m.ui.cat = "village"; m.ui.show_shelf(); await wait(2); ok(words(m.ui.shelf).contains("Village Hall"), "and it is there"); await shot("n6-hall-ready"); m.stop_building()
	# blocks that join
	w = city(); rich(w); w.phase = 8; w.rank = 4; w.pop = 300; w.seen.crowned = true; var p := place_for(w, 18, 14); w.put(w.fresh("well", p.x + 9, p.y + 12)); w.build_roads(rect(p.x, p.y + 11, 17, 1)); var a := Blocks.plan(w, rect(p.x + 1, p.y + 1, 15, 3), 2); Blocks.work(w, 9000); await begin(w); m.view.jump(View.spot(p.x + 8, p.y + 5), 10.5); await wait(3)
	m.ui.building(a); await press("Add blocks"); ok(m.draft.adds() and m.view.glowing == [a.id], "the house glows"); await tap(Vector2i(p.x + 2, p.y + 6)); await tap(Vector2i(p.x + 3, p.y + 7)); ok(m.draft.why().begins_with("These blocks"), "apart from it: " + m.ui.news.text); await shot("n7-apart"); await press("Undo")
	m.view.jump(View.spot(p.x + 11, p.y + 10), 10.5); await wait(3); await tap(Vector2i(p.x + 10, p.y + 4)); await tap(Vector2i(p.x + 15, p.y + 9)); ok(m.draft.why() == "", "beside it: " + m.draft.hint()); await shot("n8-joined-plan"); await press("Build 36 blocks"); ok(v.plans == [a.id] and m.mode == "look" and m.ui.side.visible, "it is one house, and its panel opens"); Blocks.work(v, 60); await wait(3); await shot("n9-site"); ok(words(m.ui.side).contains("Ready in"), "how long: " + words(m.ui.side)); await press("Finish now"); ok(not a.has("todo") and a.cells.size() == 81, "finished: %d" % a.cells.size())
	m.ui.close_side(); m.ui._news_t = .01; await wait(30); await shot("n10-gable"); m.view.yaw_to = 2.2; m.view.yaw = 2.2; await wait(6); await shot("n11-gable-round")
	# a floor, and its clock
	v.phase = 9; v.open.floor = true; v.seen.marbled = true; m.ui.show_side(a); await wait(2); await press("Lay a stone floor"); m.view.yaw = 0.0; m.view.yaw_to = 0.0; await wait(3); await shot("n12-floor"); ok(words(m.ui.side).contains("Ready in"), "the floor: " + words(m.ui.side)); await press("Finish now"); ok(a.laid, "at once"); m.ui.close_side(); await wait(8); await shot("n13-floor-done")
	# a good place
	var mill: Dictionary = v.b.values().filter(func(o): return o.type == "windmill").reduce(func(x, o): return o if x == null or Efforts.bonus(v, o) > Efforts.bonus(v, x) else x, null)
	if mill == null: mill = v.fresh("windmill", p.x, p.y + 9); mill = v.put(mill)
	v.tick(); m.ui.building(mill); await wait(3); print("mill %s %s: %s" % [Efforts.bonus(v, mill), v.work.get(mill.id), words(m.ui.side)]); await shot("n14-mill")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); m.queue_free(); quit()
