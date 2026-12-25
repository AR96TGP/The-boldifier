extends SceneTree
# Plays with a real mouse in the real window: godot --path . -s tests/play.gd   (SHOTS=folder for pictures)
var m: Node; var bad := 0; var shots := OS.get_environment("SHOTS")
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
func wait(n := 2) -> void: for i in n: await process_frame
func fits(k: String) -> void: # nothing sticks out of the screen or out of its card
	var all := root.get_visible_rect().grow(1); var todo := [m.ui]
	while todo.size():
		var n: Node = todo.pop_back()
		if n is Control and not n.is_visible_in_tree(): continue
		if n is Label or n is Button or n is TextureRect: ok(all.encloses(n.get_global_rect()) or n.size.x > 890, "%s: '%s' is on the screen %s" % [k, n.text if n is not TextureRect else "picture", n.get_global_rect()])
		if n is Button:
			for c in n.get_children(): for q in c.get_children(): ok(q.get_combined_minimum_size().x <= n.size.x - 8 and q.get_global_rect().end.y <= n.get_global_rect().end.y, "%s: %s fits in its card (%d of %d)" % [k, words(n), q.get_combined_minimum_size().x, n.size.x])
		todo.append_array(n.get_children())
func shot(k: String) -> void: await wait(2); fits(k); await _shot(k)
func _shot(k: String) -> void: if shots != "": await wait(3); root.get_texture().get_image().save_png("%s/%s.png" % [shots, k])
func mouse(p: Vector2, down: bool, b := 1) -> void: var e := InputEventMouseButton.new(); e.position = p; e.global_position = p; e.button_index = b; e.pressed = down; e.button_mask = 1 << (b - 1) if down else 0; root.push_input(e, true)
func slide(a: Vector2, b: Vector2, mask := 0) -> void: var e := InputEventMouseMotion.new(); e.position = b; e.global_position = b; e.relative = b - a; e.button_mask = mask; root.push_input(e, true)
func click(p: Vector2, b := 1) -> void: slide(p, p); await wait(1); mouse(p, true, b); mouse(p, false, b); await wait(2)
func key(k: Key) -> void: var e := InputEventKey.new(); e.keycode = k; e.physical_keycode = k; e.pressed = true; root.push_input(e); await wait(2)
func buttons(n: Node) -> Array:
	var l := []
	for c in n.get_children():
		if c is Button and c.is_visible_in_tree(): l.append(c)
		l.append_array(buttons(c))
	return l
func words(n: Node) -> String:
	var s := ""
	for c in n.get_children(): s += (c.text + " | " if (c is Label or c is Button) and c.is_visible_in_tree() else "") + words(c)
	return s
func press(t: String) -> void:
	await wait(2)
	for b in buttons(m.ui):
		if b.text == t or (b.text == "" and words(b).begins_with(t + " ")): ok(not b.disabled, "button %s can be pressed" % t); await click(b.get_global_rect().get_center()); return
	ok(false, "there is a button " + t)
func at(x: float, y: float) -> Vector2: return m.view.cam.unproject_position(View.spot(x, y))
func put(t: String, x: int, y: int) -> void: # picks a card from the shelf and clicks the land
	var f: Dictionary = Defs.B[t]
	for c in Defs.CATS: if c[0] == f.cat and m.ui.cat != f.cat: await press(c[1])
	if m.picked != t: await press(f.name)
	var had: int = m.v.count(t, false); m.view.jump(View.spot(x + 1, y + 1)); await wait(2); await click(at(x + f.w * .5, y + f.d * .5))
	if not m.join.is_empty(): await press("Stay neighbours")
	ok(m.v.count(t, false) == had + 1, "%s was built at %d,%d (%s)" % [t, x, y, m.ui.news.text])
func road(a: Vector2i, b: Vector2i) -> void:
	if m.ui.cat != "tools": await press("Roads & Tools")
	if m.picked != "road": await press("Road")
	m.view.jump(View.spot((a.x + b.x) / 2.0, (a.y + b.y) / 2.0)); await wait(2); var p := at(a.x + .5, a.y + .5); var q := at(b.x + .5, b.y + .5); slide(p, p); mouse(p, true); for i in 6: slide(p.lerp(q, i / 6.0), p.lerp(q, (i + 1) / 6.0), 1)
	mouse(q, false); await wait(2); var n: int = m.plan.size(); var had: int = m.v.road_count(); ok(n > 0, "road marked"); if shots != "" and had == 0: await shot("road-plan")
	await press("Build %d" % n); ok(m.v.road_count() == had + n, "road of %d built (%d, %s, %s)" % [n, m.v.road_count() - had, m.mode, m.ui.news.text])
func _joining(cx: int, cy: int) -> void: # try, change your mind, try again, confirm
	var v: Village = m.v; var had: int = v.b.size(); if m.ui.cat != "homes": await press("Homes")
	await press("House"); var spot := func(x: int, y: int) -> Vector2: return at(x + .5, y + .5)
	m.view.jump(View.spot(cx - 3, cy)); await wait(2); await click(spot.call(cx - 3, cy - 1)); ok(not m.join.is_empty() and v.b.size() == had, "beside a house the game asks first"); await shot("joining"); await key(KEY_ESCAPE); ok(m.join.is_empty() and not m.held.is_empty() and v.b.size() == had, "Esc leaves the joining, nothing has happened")
	await click(spot.call(cx - 3, cy - 1)); await click(spot.call(cx - 4, cy - 2)); ok(not m.join.is_empty() and m.held.y == cy - 2, "another click tries another place"); await press("Cancel"); await click(spot.call(cx - 3, cy - 1)); await press("Join 2 houses"); ok(v.b.size() == had and v.merges == 1, "two houses are one home"); await key(KEY_ESCAPE); if m.picked != "house": await press("House")
	await click(spot.call(cx - 3, cy - 2)); await key(KEY_ENTER); var l := v.b.values().filter(func(o): return o.type == "house"); ok(l.size() == 1 and l[0].shape == "corner", "three make a corner"); await key(KEY_ESCAPE)
	await press("House"); await key(KEY_R); ok(m.held.turn == 1, "R turns what you hold"); await key(KEY_ESCAPE)
func _magic(bakery: Dictionary) -> void: # hold a mill beside a bakery, find the shadow, finish the story, make the new building
	var v: Village = m.v; v.book = {}; var mill := {}
	for q in Village.around(v.ground(bakery)):
		for t in [0, 1, 2, 3]: for dx in [0, -1]: for dy in [0, -1]: var o := v.fresh("windmill", q.x + dx, q.y + dy, t); if mill.is_empty() and v.fits(o) == "" and v.pairs(o).any(func(p): return p[0] == "millbakery") and not v.ways(o, "millbakery", bakery.id).is_empty() and v.pairs(o).size() == 1: mill = o
	if mill.is_empty(): for q in v.b.values(): if q.type in ["windmill", "sawmill", "quarry", "market"]: v.remove(q)
	if mill.is_empty(): await _magic(bakery); return
	await press("Build"); await press("Food"); await press("Windmill"); while m.held.turn != mill.turn: await key(KEY_R)
	m.view.jump(View.middle(mill)); await wait(2); var there := at(mill.x + mill.w * .5, mill.y + mill.d * .5); Input.warp_mouse(there); slide(there, there); m._aim(there); m._show_held(.3); m._show_held(.3); ok(bakery.id in m.view.glowing, "and they glow"); await shot("glow"); ok(v.book.get("millbakery", 0) == 1, "holding them together makes a shadow"); var had: int = v.b.size(); await click(there); ok(m.join.is_empty() and v.b.size() == had + 1, "without the recipe they stay neighbours"); await key(KEY_ESCAPE); await press("Done"); ok(m.fresh_page, "the book shows there is something new")
	await press("Recipes"); await shot("recipes"); await press("The old baker"); await shot("recipe-shadow"); await press("Back"); await press("Back"); v.res.bread = 900.0; v.clock = .05; v.tick(); ok(v.book.millbakery == 2, "the story is finished in the morning"); m.ui.recipes(); await wait(2); await press("Mill Bakery"); await shot("recipe-known"); await press("Back"); await press("Back")
	var w := {}
	for q in v.b.values(): if q.type == "windmill" and v.pairs(q).any(func(p): return p[1] == bakery.id): w = q
	m.ui.building(w); await wait(2); await press("Move"); m.view.jump(View.middle(w)); await wait(2); there = at(w.x + w.w * .5, w.y + w.d * .5); await click(there); ok(not m.join.is_empty(), "now it can become something"); await shot("transform"); had = v.b.size(); await press("Turn (R)"); await press("Make a Mill Bakery"); ok(v.b.size() == had - 1 and v.count("millbakery", false) == 1, "a Mill Bakery stands there"); await wait(6); await press("Done")
	for q in v.b.values(): if q.type == "millbakery": m.ui.building(q); await shot("page-new"); await press("Back")
func grow(minutes: float) -> void: for i in int(minutes * 12): m.v.update(5)
func _initialize() -> void: go()
func go() -> void:
	root.size = Vector2i(int(OS.get_environment("W")) if OS.has_environment("W") else 1600, int(OS.get_environment("H")) if OS.has_environment("H") else 900)
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.view.v.clock = .3; m.opt.chosen = true; await shot("start"); ok(words(m.ui).contains("Version"), "version on the start page")
	for t in ["How to play", "Settings"]: await press(t); await shot(t.to_lower().replace(" ", "-")); await press("Back")
	seed(5); await press("Start a village" if words(m.ui).contains("Start a village") else "New village"); ok(m.running and not m.ui.on_page(), "a new village starts"); m._show(Village.new(42)); await wait(3); await shot("new")
	var v: Village = m.v; var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); var z: float = m.view.at.x; var c := root.get_visible_rect().size / 2; mouse(c, true); slide(c, c + Vector2(60, 0), 1); slide(c + Vector2(60, 0), c + Vector2(160, 0), 1); mouse(c + Vector2(160, 0), false); await wait(3); ok(absf(m.view.at.x - z) > .3, "dragging moves the map"); mouse(c, true, 4); await wait(2); ok(m.view.zoom < 8.9, "the wheel comes closer"); mouse(c, true, 5); await wait(2)
	await press("Build"); ok(m.mode == "choose", "the shelf opens"); await road(Vector2i(cx - 5, cy), Vector2i(cx + 5, cy)); await put("house", cx - 4, cy - 1); await key(KEY_ESCAPE); ok(m.held.is_empty(), "Esc puts it back"); await _joining(cx, cy); await put("veg", cx - 1, cy + 1); await put("lumber", cx + 2, cy - 1); await click(c, 2); ok(m.held.is_empty(), "right click puts it back"); await shot("shelf"); await press("Done"); ok(m.mode == "look", "Done closes the shelf")
	grow(2); ok(v.pop >= 4, "people moved in: %d" % v.pop); ok(m.sound.log.has("join") and m.sound.log.has("road") and (m.sound.log.has("drop_mid") or m.sound.log.has("drop_light")), "you hear what you do: %s" % [m.sound.log]); v.res.merge({"gold": 3000.0, "wood": 1500.0, "stone": 900.0, "planks": 600.0, "food": 900.0, "bread": 300.0, "wheat": 200.0, "flour": 100.0}, true); v.rank = 2; m.ui.refresh(); await press("Build"); await road(Vector2i(cx - 5, cy + 4), Vector2i(cx + 5, cy + 4)); await road(Vector2i(cx + 5, cy), Vector2i(cx + 5, cy + 4)); await road(Vector2i(cx - 5, cy), Vector2i(cx - 5, cy + 4)); await road(Vector2i(cx, cy - 5), Vector2i(cx, cy - 1))
	for q in [["house", -4, 1], ["house", -4, 3], ["house", 1, -2], ["house", 1, -4], ["house", -2, -3], ["bakery", 3, 3], ["market", 1, 1], ["well", -2, 2], ["tavern", 2, 5], ["windmill", -4, 5], ["farm", -1, 5], ["quarry", 3, 1], ["garden", -2, 1], ["bench", -2, 3], ["garden", -2, 0 - 2], ["sawmill", 1, -5], ["bench", 1, -1 - 2]]:
		if v.spot(q[0], cx + q[1], cy + q[2]) == "": await put(q[0], cx + q[1], cy + q[2])
		else: print("no room for ", q, " ", v.spot(q[0], cx + q[1], cy + q[2]))
	for t in ["Homes", "Food", "Crafts", "Village", "Roads & Tools"]: await press(t); await shot("shelf " + t)
	await press("Village"); await press("Market"); m.view.jump(View.spot(cx, cy + 1), 9); slide(c, at(cx + 7, cy + 2)); Input.warp_mouse(Vector2.ZERO); await shot("building"); await press("Done"); v.clock = .4; grow(3); v.clock = .4; m.view.jump(View.spot(cx + .5, cy + 1.5), 8.5)
	for i in 40: m.view._spawn()
	for w in m.view.walkers: w.p = randf() * (w.path.size() - 1.2)
	await wait(4); await shot("village"); var o: Dictionary = {}
	for b in v.b.values(): m.ui.building(b); await wait(2); fits("page of " + b.type)
	m.ui.close()
	for b in v.b.values(): if b.type == "bakery": o = b
	if not o.is_empty(): m.view.jump(View.middle(o)); await wait(2); await click(at(o.x + o.w * .5, o.y + o.d * .5)); ok(m.ui.on_page(), "a click opens the building"); await shot("page-bakery"); await press("Back"); await _magic(o)
	m.ui.close()
	for b in v.b.values():
		if b.type == "house" and Homes.squares(b.shape) == 3:
			v.place("well", b.x + 4, b.y - 2) if not v.near(b, "well") else null; v.place("market", cx + 6, cy + 5) if not v.near(b, "market") else null
			m.view.jump(View.middle(b)); await wait(2); await click(m.view.cam.unproject_position(View.spot(v.house_tiles(b)[0].x + .5, v.house_tiles(b)[0].y + .5))); ok(m.ui.on_page(), "a click opens the home"); await shot("page-home"); await press("Plant a garden"); ok(b.garden and not m.ui.on_page(), "the garden is planted"); m.ui.building(b); await wait(2); await press("Add a story"); ok(b.lv == 2, "a second story"); m.ui.building(b); await shot("page-home-2"); await press("Take a story off"); ok(b.lv == 1, "and off again"); m.ui.building(b); await wait(1); await press("Move"); ok(m.held.id == b.id, "it is in your hand"); await press("Turn (R)"); ok(m.held.turn != b.turn, "it turns in your hand"); await key(KEY_ESCAPE); await press("Done"); break
	m.ui.village_page(); await shot("page-village"); await press("Back")
	v.res.merge({"planks": 600.0, "stone": 600.0}, true); grow(2); await wait(int(OS.get_environment("SETTLE")) if OS.has_environment("SETTLE") else 5); m.view.jump(View.spot(cx + .5, cy + 1.5), 8.5)
	for k in [["evening", .73], ["night", .86]]: v.clock = k[1]; m.view._lamp_wait = 0; await wait(3); await shot(k[0])
	m.to_start(); await shot("start-2"); await press("My villages"); await shot("villages"); await press("Play"); ok(m.running, "Play goes on"); m.to_start(); await wait(1); var s: Dictionary = m.peek(m.slot); ok(int(s.pop) == v.pop and s.b.size() == v.b.size(), "the village is saved"); ok(m._load(m.slot) and m.v.b.size() == v.b.size(), "and loads"); await wait(3); await press("Continue"); ok(m.running, "Continue works")
	m.save(); m.queue_free(); await wait(2); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); ok(words(m.ui).contains("Continue"), "the next day there is a Continue button"); fits("start the next day"); await _shot("start-3")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
