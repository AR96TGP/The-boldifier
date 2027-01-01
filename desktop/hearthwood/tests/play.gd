extends SceneTree
# Plays with a real mouse in the real window: godot --path . -s tests/play.gd   (SHOTS=folder for pictures)
var m: Node; var bad := 0; var shots := OS.get_environment("SHOTS")
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
func _until(t: String) -> void: for i in 900: if not words(m.ui.talk).contains(t): await process_frame # the riser and the big title come first
func wait(n := 2) -> void:
	RenderingServer.render_loop_enabled = false # see _shot
	for i in n: await process_frame
func fits(k: String) -> void: # nothing sticks out of the screen or out of its card
	var all := root.get_visible_rect().grow(1); var todo := [m.ui]
	while todo.size():
		var n: Node = todo.pop_back()
		if n is Reveal or n is ScrollContainer or n is Control and not n.is_visible_in_tree(): continue # cards fly in from outside, and a list may be rolled
		if n is Label or n is Button or n is TextureRect: ok(all.encloses(n.get_global_rect()) or n.size.x > 890, "%s: '%s' is on the screen %s" % [k, n.text if n is not TextureRect else "picture", n.get_global_rect()])
		if n is Button:
			for c in n.get_children(): if c.name != "words": for q in c.get_children(): ok(q.get_combined_minimum_size().x <= n.size.x - 8 and q.get_global_rect().end.y <= n.get_global_rect().end.y, "%s: %s fits in its card (%d of %d)" % [k, words(n), q.get_combined_minimum_size().x, n.size.x])
		todo.append_array(n.get_children())
func shot(k: String) -> void: await wait(2); fits(k); await _shot(k)
# nothing is drawn between the pictures, that makes the tests much faster. It needs --fixed-fps (see run.sh), and has to go if the game ever gets particles on the graphics card
var some := OS.get_environment("ONLY") # ONLY=b7,b9 takes just these
func _shot(k: String) -> void:
	if shots == "" or some != "" and not k.get_slice("-", 0) in some.split(","): return
	if OS.get_environment("FAST") != "" and not m.view.light: m.set_opt("light", true)
	RenderingServer.render_loop_enabled = true; for i in 3: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s/%s.png" % [shots, k]); RenderingServer.render_loop_enabled = false
func mouse(p: Vector2, down: bool, b := 1) -> void: var e := InputEventMouseButton.new(); e.position = p; e.global_position = p; e.button_index = b; e.pressed = down; e.button_mask = 1 << (b - 1) if down else 0; root.push_input(e, true)
func slide(a: Vector2, b: Vector2, mask := 0) -> void: var e := InputEventMouseMotion.new(); e.position = b; e.global_position = b; e.relative = b - a; e.button_mask = mask; root.push_input(e, true)
func click(p: Vector2, b := 1) -> void: slide(p, p); await wait(1); mouse(p, true, b); mouse(p, false, b); await wait(2)
func key(k: Key) -> void: var e := InputEventKey.new(); e.keycode = k; e.physical_keycode = k; e.pressed = true; root.push_input(e); var u := e.duplicate(); u.pressed = false; root.push_input(u); await wait(2)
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
		if b.text == t or b.tooltip_text == t or b.text.begins_with(t + " (") or (b.text == "" and (b.tooltip_text == t or words(b).begins_with(t + " "))): ok(not b.disabled, "button %s can be pressed" % t); await click(b.get_global_rect().get_center()); return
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
	m.view.jump(View.middle(mill)); await wait(2); var there := at(mill.x + mill.w * .5, mill.y + mill.d * .5); Input.warp_mouse(there); slide(there, there); m._aim(there); m._show_held(.7); m._show_held(.7); ok(bakery.id in m.view.glowing, "and they glow"); await shot("glow"); ok(v.stage("millbakery") == "found" and v.quests.is_empty(), "holding them together makes a shadow, and nothing else"); var had: int = v.b.size(); await click(there); ok(m.join.is_empty() and v.b.size() == had + 1, "without the recipe they stay neighbours"); await key(KEY_ESCAPE); await press("Done"); ok(m.fresh_page, "the book shows there is something new")
	await press("Recipe book"); await shot("recipes"); await press("Close"); v.clock = .3; v.played += Defs.COMES + 1; v._stories(); ok(v.stage("millbakery") == "asks", "somebody comes with a wish"); m.view.jump(View.middle(v.asker("millbakery"))); await wait(3); await shot("asks"); await press("The old baker has a wish"); ok(m.ui.talk.visible and v.quests.is_empty(), "the baker talks to you"); await shot("wish"); await press("I'll help"); ok(v.stage("millbakery") == "helping" and not m.ui.talk.visible, "you say yes")
	await wait(2); v.res.bread = 1.0; m.ui.refresh(); await shot("helping"); m.ui.recipes(); await shot("recipe-helping"); await press("Close"); v.res.bread = 900.0; v._stories(); ok(v.stage("millbakery") == "helping", "it waits for the morning"); await wait(1); m.ui.refresh(); await shot("helping-ready"); v.clock = .05; v._stories(); await wait(2); ok(v.stage("millbakery") == "known" and m.ui.talk.visible, "the baker says thank you"); await shot("thanks"); await press("Wonderful!"); m.ui.recipes(); await wait(2); await press("Mill Bakery"); await shot("recipe-known"); await press("Close")
	var w := {}
	for q in v.b.values(): if q.type == "windmill" and v.pairs(q).any(func(p): return p[1] == bakery.id): w = q
	m.ui.building(w); await wait(2); await press("Move"); m.view.jump(View.middle(w)); await wait(2); there = at(w.x + w.w * .5, w.y + w.d * .5); await click(there); ok(not m.join.is_empty(), "now it can become something"); await shot("transform"); had = v.b.size(); await press("Turn (R)"); await press("Make a Mill Bakery"); ok(v.b.size() == had - 1 and v.count("millbakery", false) == 1, "a Mill Bakery stands there"); await wait(6); await press("Done")
	for q in v.b.values(): if q.type == "millbakery": m.ui.building(q); await shot("page-new"); await press("Close")
func _river(_cx: int, _cy: int) -> void: # the hall, the port, the first journey, and new friends
	var v: Village = m.v; v.rank = 0; v.safe.gold = 900.0; v.safe.wood = 300.0; v.safe.stone = 300.0; await press("Your hall"); await shot("chest"); await press("Choose a place"); ok(m.held.get("type", "") == "hall", "the hall is in your hand"); var h := _free("hall"); m.view.jump(View.middle(h)); await wait(2); await click(at(h.x + h.w * .5, h.y + h.d * .5)); ok(v.rank == 1 and v.count("hall", false) == 1, "the Village Hall stands: %s" % m.ui.news.text)
	await wait(2); if m.mode != "look": await press("Done")
	v.build_roads(Village.around(v.ground(v.the("hall")))); v.rank = 2; v.the("hall").lv = 2; await press("Your hall"); await press("Use"); ok(v.laws.size() == 1, "a law is in use"); await shot("hall"); await press("Close"); await press("Build"); await press("Village"); await press("Port"); var p := _free("port"); m.view.jump(View.middle(p)); await wait(2); await click(at(p.x + p.w * .5, p.y + p.d * .5)); ok(v.count("port", false) == 1 and v.docked(v.the("port")), "the port turned to the river by itself: %s" % m.ui.news.text); await press("Done")
	v.build_roads(Village.around(v.ground(v.the("port"))).filter(func(q): return not v.is_water(q.x, q.y))); m.ui.building(v.the("port")); await wait(2); await shot("port"); await press("The fiddler"); await press("Fresh bread"); await press("A lantern"); await press("Set sail"); ok(not v.trip.is_empty() and not m.ui.on_page(), "the boat sets off"); await wait(3); ok(m.view.lane.size() > 8, "the boat knows the way"); m.ui.port(); await shot("port-away"); await press("Close")
	v.played = v.trip.back; v.tick(); ok(v.friend == 1 and m.fresh_tale, "it comes home with a story"); await wait(2); await shot("boat-home"); m.ui.port(); await shot("port-story"); await press("Close"); v.likes = ["bench", "fish", "music", "happy"]; v._friends(); ok(v.friend == 2, "friends"); m.fresh_tale = false; m.view.jump(View.middle(v.the("port"))); await wait(3); await press("The river people have a question"); await shot("friends-ask"); await press("Choose a place"); var e := _free("embassy"); m.view.jump(View.middle(e)); await wait(2); await click(at(e.x + e.w * .5, e.y + e.d * .5)); ok(v.friend == 3, "the river people live here: %s" % m.ui.news.text); await wait(1)
	if m.mode != "look": await press("Done")
	v.build_roads(Village.around(v.ground(v.the("embassy"))).filter(func(q): return not v.is_water(q.x, q.y))); m.ui.building(v.the("embassy")); await shot("embassy"); var was: int = v.keep.food; await press("Keep %d" % was); ok(v.keep.food != was, "you choose how much you keep"); await press("Close"); await press("Build"); await press("Village"); await shot("shelf-friends"); await press("Done")
func _far() -> void: # into the forest, a letter on the way, new friends, and a wonder
	var v: Village = m.v; v.res.merge({"gold": 300000.0, "wood": 30000.0, "food": 900.0, "bread": 500.0, "stone": 30000.0, "planks": 30000.0}, true); v.treasure.forest = 20; v.guest = {}; v.clock = .3; m.view.jump(View.middle(v.the("port"))); m.fresh_tale = false; m.ui.port(); await press("Into the great forest"); ok(m.ui.aim == "forest", "you choose the forest"); await press("The children"); await press("Flowers"); await press("A lantern") if not "lantern" in m.ui.packs else null; await shot("port-far"); await press("Set sail"); ok(v.trip.get("to", "") == "forest", "they sail to the forest"); v.played = v.trip.back; v.tick(); ok(v.folk.forest.step == 1 and v.tales[0].to == "forest", "they meet the forest people"); m.fresh_tale = false
	v.send("fisher", ["bread", "basket"], "forest"); v.played = lerpf(v.trip.from, v.trip.back, .5); v.tick(); ok(not v.fork().is_empty(), "a letter comes"); m.view.jump(View.middle(v.the("port"))); await wait(3); await press("A letter from your boat"); await shot("letter"); var way: String = v.fork().ways[1][0]; await press(way); ok(v.trip.way == 1 and not m.ui.talk.visible, "your answer flies back"); v.played = v.trip.back; v.tick(); m.ui.port(); await shot("port-souvenir"); await press("Close"); m.fresh_tale = false
	for q in ["forest", "mountain"]:
		v.folk[q].step = 1; v.folk[q].likes = ["a", "b", "c"]; v.clock = .75; v.guest = {"who": q, "said": 1, "came": v.played - 200, "line": Defs.LIKES[q].values()[0][0]}; await wait(4); m.ui.talk_guest(); await shot("guest-" + q); await press("Good evening!"); v.guest = {}; v.clock = .3; v.folk[q].likes.append("d"); v._friends(); m.view.jump(View.middle(v.the("port"))); await wait(3); await press(Defs.FOLKS[q].name + " have a question"); await shot("ask-" + q); await press("Choose a place"); var t: String = Defs.FOLKS[q].embassy; ok(m.held.get("type", "") == t, "their house is in your hand"); var e := _free(t); m.view.jump(View.middle(e)); await wait(2); await click(at(e.x + e.w * .5, e.y + e.d * .5)); ok(v.folk[q].step == 3, "%s live here: %s" % [q, m.ui.news.text]); await wait(1)
		if m.mode != "look": await press("Done")
		v.build_roads(Village.around(v.ground(v.the(t))).filter(func(a): return not v.is_water(a.x, a.y))); m.ui.show_side(v.the(t)); await shot("side-" + t); m.ui.close_side()
	v.rank = 3; v.the("hall").lv = 3; v.safe.gold = 0.0; await press("Your hall"); await press("The wonders"); await shot("wonders"); await press("Elder Tree"); await shot("wonder-plan"); await press("Add it"); ok(v.why_not("elder") == "", "your own things go into the safe"); await press("Choose a place"); ok(m.held.get("type", "") == "elder", "a wonder in your hand"); var w := _free("elder"); m.view.jump(View.middle(w)); await wait(2); await click(at(w.x + 1.5, w.y + 1.5)); ok(v.the("elder").get("lv", 0) == 1, "the seed is in the ground: %s" % m.ui.news.text); await wait(1)
	if m.mode != "look": await press("Done")
	for i in 2: v.played += 600; v.give("elder"); await wait(2); m.ui.show_side(v.the("elder")); await shot("side-wonder"); await press("Build the next step"); ok(v.the("elder").lv == i + 2, "step %d" % (i + 2)); await wait(2)
	await _until("How beautiful!"); ok(m.ui.talk.visible, "somebody thanks you"); await shot("wonder-done"); await press("How beautiful!"); m.ui.recipes(); await press("Page 2"); await shot("book-2"); await press("Page 1"); await press("Close"); await press("Build"); await press("Village"); await shot("shelf-village"); await press("Food"); await shot("shelf-food"); await press("Done"); v.res.merge({"gold": 3000.0}, true)
func _dice() -> void: # into the tavern, a whole game of Five Roofs, and the acorn shelf
	var v: Village = m.v; v.res.gold = 5000.0; v.clock = .4; var o := {}
	for q in v.b.values(): if Village.counts_as(q, "tavern"): o = q
	if o.is_empty(): v.rank = 3; v.res.merge({"planks": 900.0, "stone": 900.0, "wood": 900.0}, true); o = v.put(_free("tavern"))
	v.build_roads(Village.around(v.ground(o)).filter(func(q): return not v.is_water(q.x, q.y))); m.ui.show_side(o); await wait(2); await shot("side-tavern"); await press("Sit down and play"); for i in 60: if m.tavern == null or not m.tavern.is_inside_tree(): await wait(1)
	var t: Tavern = m.tavern; ok(t != null and not m.ui.hud.visible, "you sit at the table"); if t == null: return
	t.fast = true; await wait(3); await shot("tavern-seat"); await press_in(t, "Grandmother Ilse"); ok(t.who == "ilse", "you choose who you play with"); await press_in(t, "?"); await shot("tavern-rules"); await press_in(t, "I see"); await press_in(t, "The fiddler"); await press_in(t, "25"); var gold: float = v.res.gold; await press_in(t, "Play for 25 gold"); ok(t.state == "play" and v.res.gold <= gold - 24 and v.games.fiddler[0] == 1, "the gold is in the bowl"); var kept := false; var many := 0
	for i in 4000:
		if t.state != "play": break
		if t.game.turn == 0 and t._wait <= 0 and t._todo.is_empty() and not t.game.lost():
			many += 1
			if not t.game.rolled(): await press_in(t, "Roll the dice")
			else:
				var l := range(t.game.dice.size()).filter(func(k): return t.game.dice[k].face != 5 and not t.game.dice[k].keep)
				if not kept and t.game.rolls > 0 and not l.is_empty(): await click(t.on_screen(t.dice[l[0]].n.position)); ok(t.game.dice[l[0]].keep, "a click keeps a die"); await shot("tavern-play"); kept = true
				if t.game.now().houses == 0 and t.game.rolls > 0 and range(t.game.dice.size()).any(func(k): return t.game.dice[k].face != 5 and not t.game.dice[k].keep): await press_in(t, "Roll again (%d left)" % t.game.rolls)
				else: await key(KEY_ENTER)
		await wait(1)
	ok(kept and t.state == "over" and t.game.over, "the game ends: %s after %d moves, %s" % [t.state, many, t.game.houses]); await wait(2); await shot("tavern-over"); var won: bool = t.game.winner == 0; ok((v.acorns > 0) == won, "acorns only for winning"); await press_in(t, "Get up"); for i in 90: if m.tavern: await wait(1)
	ok(m.tavern == null and m.ui.hud.visible and not root.disable_3d, "you are back in the village"); v.acorns = 60; m.ui.acorn_shelf(o); await shot("acorn-shelf"); await press("Take Garden Gnome"); ok(v.own.gnome == 1 and v.acorns == 56, "a gnome for four acorns"); await press("Take Rose roofs"); ok("rose" in v.skins and v.may_paint(5) and not v.may_paint(7), "rose roofs are yours"); await press("Close")
	for q in v.b.values(): if q.type == "house": m.ui.show_side(q); await wait(1); await shot("side-roofs"); await press("Rose roof"); ok(q["var"] == 5, "a roof in rose"); break
	m.ui.close_side(); m.sit(o); await wait(2); for i in 60: if m.tavern == null or not m.tavern.is_inside_tree(): await wait(1)
	m.tavern.fast = true; await key(KEY_ESCAPE); for i in 90: if m.tavern: await wait(1)
	ok(m.tavern == null, "Esc gets you up")
func press_in(where: Node, t: String) -> void:
	await wait(2)
	for b in buttons(where): if b.text == t or b.tooltip_text == t: ok(not b.disabled, "button %s can be pressed" % t); await click(b.get_global_rect().get_center()); return
	ok(false, "there is a button " + t)
func _free(t: String) -> Dictionary: # where this fits, in any turn, closest to where you look
	var v: Village = m.v; var top := 1e9; var best := {}
	for y in range(24, 71): for x in range(24, 71): for i in 4:
		var o := v.fresh(t, x, y, i); var d := Vector2(x - Defs.MID - m.view.at.x, y - Defs.MID - m.view.at.z).length(); if d < top and v.fits(o) == "": top = d; best = o
	return best
func _fair(cx: int, cy: int) -> void: # decorations between two fingers, a square, a festival, the merchant and a photo
	var v: Village = m.v; v.res.merge({"gold": 5000.0, "wood": 900.0, "food": 900.0, "bread": 500.0, "stone": 500.0}, true); m.view.jump(View.spot(cx, cy), 9); await press("Build"); await press("Decorate"); ok(m.mode == "deco", "the shelf with small things opens"); await shot("shelf Decorate"); await press("Flower Pot"); ok(m.trinket.get("type", "") == "pot", "a pot in your hand")
	var free := []; for y in range(-7, 8): for x in range(-7, 8): var q := Vector2(x + .23, y + .31); if m.view.deco_ok({"type": "pot", "x": q.x + m.view.at.x, "z": q.y + m.view.at.z}): free.append((q + Vector2(m.view.at.x, m.view.at.z)).snapped(Vector2.ONE * Defs.STEP))
	var on := func(q: Vector2) -> Vector2: return m.view.cam.unproject_position(Vector3(q.x, 0, q.y))
	free = free.filter(func(q): var p: Vector2 = on.call(q); return p.y > 130 and p.y < 560 and p.x > 60 and p.x < 1500); ok(free.size() > 12, "there is room for small things: %d" % free.size()); await click(on.call(free[0])); ok(v.deco.size() == 1 and Vector2(v.deco[1].x, v.deco[1].z).distance_to(free[0]) < .06 and not m.trinket.is_empty(), "it stands exactly there, and the next one is in your hand"); await click(on.call(free[1])); await key(KEY_ESCAPE); ok(m.trinket.is_empty() and v.deco.size() == 2, "Esc puts it away")
	await click(on.call(free[0]) - Vector2(0, 8)); ok(m.trinket.get("id", 0) == 1, "a click picks it up again"); var rot: float = m.trinket.rot; await key(KEY_R); ok(m.trinket.rot != rot, "R turns it"); await click(on.call(free[2])); ok(v.deco.size() == 2 and Vector2(v.deco[1].x, v.deco[1].z).distance_to(free[2]) < .06, "and it moves"); await click(on.call(free[2]) - Vector2(0, 8)); await press("Take away"); ok(v.deco.size() == 1, "and goes away")
	await press("Fence"); await click(on.call(free[5])); var one: Dictionary = v.deco[v.next_deco - 1]; var near_: Vector2 = Vector2(one.x, one.z) + Vector2(cos(one.rot), -sin(one.rot)) * 1.04; slide(Vector2.ZERO, on.call(near_)); m._aim_deco(on.call(near_)); ok(absf(Vector2(m.trinket.x, m.trinket.z).distance_to(Vector2(one.x, one.z)) - 1.0) < .01, "fences meet on the small grid"); await key(KEY_ESCAPE)
	for o in v.b.values(): if o.type == "bakery": var c := View.middle(o) + Basis(Vector3.UP, o.turn * PI / 2) * Vector3(-.45, 0, 0); ok(m.view.height_at(c.x, c.z) > .5 and not m.view.deco_ok({"type": "pot", "x": c.x, "z": c.z}), "nothing stands inside a wall")
	await press("Done"); var q0 := Vector2i(-1, -1)
	for y in range(27, 68): for x in range(27, 68): if q0.x < 0 and range(9).all(func(i): return v.can_road(x + i % 3, y + i / 3) and not v.is_water(x + i % 3, y + i / 3)): q0 = Vector2i(x, y)
	v.build_roads(range(6).map(func(i): return q0 + Vector2i(i % 3, i / 3))); ok(v.lane(q0.x, q0.y) == 1 and v.seen.has("lane1"), "a main street"); v.build_roads(range(3).map(func(i): return q0 + Vector2i(i, 2))); ok(v.lane(q0.x + 1, q0.y + 1) == 2, "a square"); m.view.jump(View.spot(q0.x + 1.5, q0.y + 1.5), 8); await wait(3); await click(at(q0.x + 1.5, q0.y + 1.5)); ok(m.ui.on_page(), "a click opens the square"); await shot("square"); v.clock = .5; await press("The Big Dance"); await press("Celebrate this evening"); ok(v.feast.get("kind", "") == "dance" and not m.ui.on_page(), "a festival is planned"); await shot("feast-planned"); v.clock = .70; v.tick(); ok(v.feast.on, "it begins"); v.clock = .78; m.view._lamp_wait = 0; await wait(4); await shot("feast"); v.clock = .91; v.tick(); await wait(2); ok(m.ui.talk.visible and v.feasts == 1, "and ends with a thank you"); await shot("feast-over"); await press("Good night!")
func _shop() -> void:
	var v: Village = m.v; v.clock = .23; v.last_shop = -9999.0; v.guest = {}; v.res.gold = 3000.0; v._merchant(); ok(not v.shop.is_empty(), "the merchant comes"); v.played += 60; m.view.jump(View.middle(v.the("port"))); await wait(3); await press("The merchant is here"); await shot("merchant"); await press("Buy the box"); ok(v.shop.offers[3].sold, "the box is open"); await shot("merchant-box"); var k: String = v.shop.offers[0].what; await press("Buy " + Defs.DECO[k].name); ok(v.own[k] >= 1, "it is yours"); await press("Close"); await press("Build"); await press("Decorate"); await press(Defs.DECO[k].name); ok(m.trinket.type == k, "and in your hand"); await key(KEY_ESCAPE); await press("Done"); v.shop = {}
	await press("Take a photo"); ok(m.photo and not m.ui.hud.visible, "photo mode hides everything"); await shot("photo-bar"); await press("Night"); await press("Soft edges"); await press("Golden evening"); ok(absf(m.view.light_clock - .725) < .01, "you choose the light"); await wait(2); await shot("photo-golden"); await key(KEY_ESCAPE); ok(not m.photo and m.ui.hud.visible and m.view.light_clock < 0, "Esc ends it")
func _turn_view() -> void: # right button turns, a short right click does not, and what you see is what you click
	var c := root.get_visible_rect().size / 2; var was: float = m.view.yaw_to; mouse(c, true, 2); slide(c, c + Vector2(40, 0), 2); slide(c + Vector2(40, 0), c + Vector2(300, 40), 2); mouse(c + Vector2(300, 40), false, 2); await wait(2); ok(absf(m.view.yaw_to - was) > .5 and m.mode == "look", "the right button turns the view (%.2f, %s)" % [m.view.yaw_to - was, m.mode])
	for i in 60: m.view.frame(.05, 0)
	var seen := 0
	for a in [0.0, 1.3, 2.6, 3.9, 5.2]:
		m.view.yaw_to = a; for i in 60: m.view.frame(.05, 0)
		for o in m.v.b.values():
			if o.type != "house": continue
			var top: Vector3 = View.middle(o) + Vector3(0, .5 + .45 * o.lv, 0); var p: Vector2 = m.view.cam.unproject_position(top); if not root.get_visible_rect().grow(-20).has_point(p): continue
			var got: Dictionary = m.view.pick(p); ok(not got.is_empty(), "something is under the mouse"); var near_: Vector3 = View.middle(got) if not got.is_empty() else top; ok(got.id == o.id or m.view.cam.position.distance_to(near_) < m.view.cam.position.distance_to(View.middle(o)) + .8, "what you see is what you click"); seen += int(got.id == o.id)
	ok(seen > 5, "homes can be clicked by their roofs: %d" % seen); await _shot("turned"); await key(KEY_HOME); for i in 80: m.view.frame(.05, 0)
	ok(absf(fposmod(m.view.yaw + .01, TAU)) < .1 and absf(m.view.tilt - .98) < .02, "Home turns it back"); m.view.zoom = 9.0
func grow(minutes: float) -> void: for i in int(minutes * 12): m.v.update(5)
func _initialize() -> void: go()
func go() -> void:
	root.size = Vector2i(int(OS.get_environment("W")) if OS.has_environment("W") else 1600, int(OS.get_environment("H")) if OS.has_environment("H") else 900)
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.view.v.clock = .3; m.opt.chosen = true; await shot("start"); ok(words(m.ui).contains("Version"), "version on the start page")
	for t in ["Guide", "Settings"]: await press(t); await shot(t.to_lower().replace(" ", "-")); await press("Close")
	seed(5); await press("Start a village" if words(m.ui).contains("Start a village") else "New village"); ok(m.running and not m.ui.on_page(), "a new village starts"); m.ui.reveal.quick = true; m.ui.reveal.clear(); m._show(Village.new(42)); await wait(3); await shot("new")
	var v: Village = m.v; var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); var z: float = m.view.at.x; var c := root.get_visible_rect().size / 2; mouse(c, true); slide(c, c + Vector2(60, 0), 1); slide(c + Vector2(60, 0), c + Vector2(160, 0), 1); mouse(c + Vector2(160, 0), false); await wait(3); ok(absf(m.view.at.x - z) > .3, "dragging moves the map"); mouse(c, true, 4); await wait(2); ok(m.view.zoom < 8.9, "the wheel comes closer"); mouse(c, true, 5); await wait(2)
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
	m.ui.close(); m.ui.close_side(); await _turn_view(); m.view.jump(View.spot(cx, cy)); await _fair(cx, cy); await _river(cx, cy); await _far(); await _shop(); await _dice()
	for b in v.b.values(): if b.type == "bakery": o = b
	if not o.is_empty(): m.view.jump(View.middle(o)); await wait(2); await click(at(o.x + o.w * .5, o.y + o.d * .5)); ok(m.ui.side.visible and not m.ui.on_page(), "a click opens the building at the side"); await shot("page-bakery"); await press("Close"); await _magic(o)
	m.ui.close()
	for b in v.b.values():
		if b.type == "house" and Homes.squares(b.shape) == 3:
			v.place("well", b.x + 4, b.y - 2) if not v.near(b, "well") else null; v.place("market", cx + 6, cy + 5) if not v.near(b, "market") else null
			m.view.jump(View.middle(b)); await wait(2); await click(m.view.cam.unproject_position(View.spot(v.house_tiles(b)[0].x + .5, v.house_tiles(b)[0].y + .5))); ok(m.ui.side.visible, "a click opens the home"); await shot("page-home"); await press("Plant a garden"); ok(b.garden and m.ui.side.visible, "the garden is planted"); m.ui.building(b); await wait(2); await press("Add a story"); ok(b.lv == 2, "a second story"); m.ui.building(b); await shot("page-home-2"); await press("Story off"); ok(b.lv == 1, "and off again"); m.ui.building(b); await wait(1); await press("Move"); ok(m.held.id == b.id, "it is in your hand"); await press("Turn (R)"); ok(m.held.turn != b.turn, "it turns in your hand"); await key(KEY_ESCAPE); await press("Done"); break
	m.ui.village_page(); await shot("page-village"); await press("Close")
	v.res.merge({"planks": 600.0, "stone": 600.0}, true); grow(2); await wait(int(OS.get_environment("SETTLE")) if OS.has_environment("SETTLE") else 5); m.view.jump(View.spot(cx + .5, cy + 1.5), 8.5)
	for k in [["evening", .73], ["night", .86]]: v.clock = k[1]; m.view._lamp_wait = 0; await wait(3); await shot(k[0])
	m.to_start(); await shot("start-2"); await press("My villages"); await shot("villages"); await press("Play"); ok(m.running, "Play goes on"); m.to_start(); await wait(1); var s: Dictionary = m.peek(m.slot); ok(int(s.pop) == v.pop and s.b.size() == v.b.size(), "the village is saved"); ok(m._load(m.slot) and m.v.b.size() == v.b.size(), "and loads"); await wait(3); await press("Continue"); ok(m.running, "Continue works")
	m.save(); m.queue_free(); await wait(2); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.ui.reveal.quick = true; ok(words(m.ui).contains("Continue"), "the next day there is a Continue button"); fits("start the next day"); await _shot("start-3")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
