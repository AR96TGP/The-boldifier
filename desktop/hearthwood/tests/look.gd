extends SceneTree
# Pictures of a finished village: SHOTS=folder PART=0..3
var m: Node
func shot(k: String) -> void:
	for i in 3: await process_frame
	root.get_texture().get_image().save_png("%s/%s.png" % [OS.get_environment("SHOTS"), k])
func _initialize() -> void: go()
func go() -> void:
	seed(4); var part := int(OS.get_environment("PART")); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; m.opt.chosen = true; m.view.v.clock = .3
	if part == 0: await shot("start"); m.ui.guide(); await shot("help"); m.ui.settings(); await shot("settings"); quit(); return
	var v := Village.new(int(OS.get_environment("SEED")) if OS.has_environment("SEED") else 42); var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); v.rank = 2; v.goal = 13; v.res = {"gold": 9e4, "food": 640.0, "wood": 9e4, "stone": 9e4, "planks": 9e4, "bread": 320.0, "wheat": 210.0, "flour": 140.0}
	for y in [-7, 0, 5, 10]: v.build_roads(range(-11, 12).map(func(i): return Vector2i(cx + i, cy + y)))
	for x in [-11, -3, 5, 11]: v.build_roads(range(-7, 11).map(func(i): return Vector2i(cx + x, cy + i)))
	var plan := ["house", "house", "house", "market", "house", "house", "tavern", "house", "house", "house", "house", "well", "bakery", "house", "house", "garden", "house", "house", "house", "house", "windmill", "house", "house", "house", "veg", "house", "house", "bench", "house", "house", "farm", "house", "house", "house", "house", "sawmill", "house", "house", "garden", "house", "house", "house", "lumber", "house", "house", "bench", "house", "house", "house", "fishing", "house", "house", "quarry", "house", "house", "house", "house", "well", "house", "house"]
	var r := RandomNumberGenerator.new(); r.seed = 9; var many := 0
	for t in plan:
		var top := 1e9; var best := {}
		for y in range(maxi(1, cy - 12), mini(46, cy + 14)):
			for x in range(maxi(1, cx - 14), mini(46, cx + 14)):
				var q := Vector2(x + 1 - cx, y - cy - 1).length() + r.randf() * 2; if q > top: continue
				var o := v.fresh(t, x, y); if v.fits(o) != "": continue
				var on := v.on_road(o); var m := v.mates(o) if t == "house" else []
				if t == "house" and many % 4 != 0 and m.is_empty(): q += 50
				if not on and m.is_empty(): q += 1.5 if Defs.B[t].w == 1 and t != "house" else 99.0
				if q < top: top = q; best = o
		if best.is_empty(): continue
		var m2 := v.mates(best)
		if t == "house" and many % 4 != 0 and not m2.is_empty(): v.join(best, m2[0], r.randi() % 2)
		else:
			best.turn = v.facing(best) if best.w == best.d else 0; var o := v.put(best)
		if t == "house": many += 1
	for o in v.b.values():
		if o.type != "house": continue
		var n := Homes.squares(o.shape); o.lv = 1 + r.randi() % (4 if n > 1 else 3)
		if part == 2 and n < 4: o.lv = 1
		elif v.why_no_garden(o) == "" and not Homes.garden(o.shape, o.turn).is_empty() and r.randf() < .8: v.plant_garden(o)
	v.pop = 150; v.res.gold = 1280.0; v.res.wood = 460.0; v.res.stone = 388.0; v.res.planks = 215.0; v.happy = 84; v.tick(); v.clock = .3; m._show(v); m.slot = 0; m.resume()
	for i in 90: m.view._spawn()
	for w in m.view.walkers: w.p = r.randf() * (w.path.size() - 1.2)
	var c := View.spot(cx + .5, cy + 1.5); for i in 30: m.view._sky(.3)
	if part == 4: m.slot = 1; v.clock = .3; m.save(); m.set_opt("light", true); quit(); return
	if part == 1: m.view.jump(c, 9); await shot("village"); m.view.jump(c, 17); await shot("far"); m.view.jump(c + Vector3(-2, 0, 1), 5); await shot("near")
	if part == 2:
		v.clock = .73; m.view.jump(c, 9); await shot("evening"); v.clock = .82; m.view._lamp_wait = 0; await shot("night"); v.clock = .3; m.view.walkers = []; m.start_building(); m.ui.cat = "homes"; v.res.gold = 900.0; m.pick("house"); m.view._build = 1; var spot := {}
		for y in range(cy - 6, cy + 9): for x in range(cx - 8, cx + 9): var o := v.fresh("house", x, y); if v.fits(o) == "": for q in v.mates(o): var h := v.melted(o, q); if Homes.squares(h.shape) >= 3 and (spot.is_empty() or Homes.squares(h.shape) > 3): spot = o
		var to := func() -> Vector2: return m.view.cam.unproject_position(View.spot(spot.x + .5, spot.y + .5))
		var lone := {}; for y in range(cy + 2, cy + 9): for x in range(cx - 8, cx + 9): var o := v.fresh("house", x, y); if v.fits(o) == "" and v.on_road(o) and v.mates(o).is_empty(): lone = o
		m.view.jump(View.spot(lone.x, lone.y), 5.5); await process_frame; Input.warp_mouse(m.view.cam.unproject_position(View.spot(lone.x + .5, lone.y + .5))); m._aim(m.view.cam.unproject_position(View.spot(lone.x + .5, lone.y + .5))); await shot("carry")
		m.view.jump(View.spot(spot.x, spot.y), 5.5); await process_frame; Input.warp_mouse(to.call()); m._aim(to.call()); m._click(Vector2i(spot.x, spot.y)); m.view._focus = 1; m.ui.show_shelf(); await shot("joining")
	if part == 10: # streets, a square with decorations, a festival, the merchant and a photograph
		var w := Village.new(7); w.rank = 3; w.pop = 190; w.goal = 30; w.happy = 90
		for k in w.res: w.res[k] = 9e4
		var X := int(w.land.start.x + Defs.MID); var Y := int(w.land.start.y + Defs.MID)
		for y in [0, 1]: w.build_roads(range(-11, 12).map(func(i): return Vector2i(X + i, Y + y)))
		for y in range(-4, 2): w.build_roads(range(-2, 3).map(func(i): return Vector2i(X + i, Y + y)))
		for x in [-9, 8]: w.build_roads(range(-6, 9).map(func(i): return Vector2i(X + x, Y + i)))
		for y in [7]: w.build_roads(range(-9, 9).map(func(i): return Vector2i(X + i, Y + y)))
		for k in ["hall", "tavern", "townsquare", "market", "house", "inn", "house", "bakery", "house", "house", "house", "house", "beergarden", "house", "house", "house", "house", "garden", "house", "house", "bakershouse", "house", "house", "house", "house"]:
			var near := 99.0; var best := {}
			for y in range(2, 45): for x in range(2, 45):
				var o := w.fresh(k, x, y, 0); if w.fits(o) != "": continue
				var d := Vector2(x + o.w * .5 - X, y + o.d * .5 - Y).length() + (0.0 if w.on_road(o) else 6.0)
				if d < near: near = d; best = o
			if best.is_empty(): continue
			best.turn = w.facing(best) if best.w == best.d else 0; best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best)
			if k == "house": best.shape = "one"; best.lv = 1 + r.randi() % 3; best["var"] = r.randi() % 5
			elif k == "hall": best.lv = 3
		w.tick(); w.clock = .35; m._show(w); m.slot = 0; m.resume(); w.res.merge({"gold": 1840.0, "food": 720.0, "wood": 510.0, "stone": 340.0, "planks": 260.0, "bread": 410.0}, true); var mid := View.spot(X + .5, Y - 1.5)
		for k in Defs.DECO: w.own[k] = 3
		var here := func(k: String, x: float, z: float, rot := 0.0) -> void: var d := {"type": k, "x": mid.x + x, "z": mid.z + z, "rot": rot}; if m.view.deco_ok(d): w.put_deco(d)
		here.call("fox", 0, -.3, 0.0); here.call("carousel", -1.5, -1.4, 0.0); here.call("tulipcart", 1.7, -1.7, -.4); here.call("organ", 1.9, .2, -.9); here.call("lanterntree", -2.0, .9); here.call("maypole", 1.2, 1.1)
		for i in 4: here.call("pot", -2.2 + i * .28, -2.3, 0.0); here.call("bunting", -1.6 + i * 1.6, 1.75, 0.0)
		for i in 9: here.call(["pot", "planter", "lamp", "crates", "sign", "barrow", "washing", "birdbath", "picnic"][i], -5 + i * 1.2, 2.9 + .2 * (i % 2), i * .4)
		for i in 5: here.call("hedge", -7.5 + i * .92, 3.4, 0.0); here.call("fencing", 3.5 + i * .84, -3.2, 0.0)
		for i in 90: m.view._spawn()
		for q in m.view.walkers: q.p = r.randf() * (q.path.size() - 1.2)
		m.view.jump(mid + Vector3(0, 0, .5), 7); await shot("square-day"); m.view.jump(mid + Vector3(6, 0, 2), 7); await shot("street"); m.view.jump(mid + Vector3(0, 0, .5), 7); m.start_building(); m.ui.cat = "deco"; m.pick(""); await shot("deco-shelf"); m.stop_building(); m.ui.square(Vector2i(X, Y - 2)); await shot("square"); m.ui.close()
		w.plan_feast("lanterns", Vector2i(X, Y - 2)); w.clock = .70; w.tick(); w.clock = .80; m.view._lamp_wait = 0; m.view.t = 40.0; m.view.jump(mid, 6.5); await shot("feast-lanterns"); w.feast.kind = "dance"; w.clock = .84; m.view._lamp_wait = 0; await shot("feast-dance"); w.feast.kind = "harvest"; w.clock = .75; await shot("feast-harvest"); w.feast = {}; w._open_shop(); m.ui.merchant(); await shot("merchant"); m.ui.close(); w.shop = {}; w.clock = .4
		m.start_photo(); m.view.light_clock = .725; m.ui.dreamy = true; m.ui.photo_bar(); m.view.yaw_to = .5; m.view.tilt_to = .42; m.view.goto = mid + Vector3(2, 0, 1); m.view.zoom = 5.0; for i in 90: m.view.frame(.05, 0)
		await shot("photo")
	if part == 11: # the new neighbours, their buildings, the wonders and every new recipe
		var w := Village.new(7); w.rank = 3; w.pop = 160; w.goal = 30; w.happy = 95
		for k in w.res: w.res[k] = 9e4
		for k in w.folk: w.folk[k].step = 3
		var X := int(w.land.start.x + Defs.MID); var Y := int(w.land.start.y + Defs.MID)
		for y in [-6, 0, 6]: w.build_roads(range(-12, 13).map(func(i): return Vector2i(X + i, Y + y)))
		for x in [-6, 1, 8]: w.build_roads(range(-10, 11).map(func(i): return Vector2i(X + x, Y + i)))
		for k in ["elder", "startower", "moonfountain", "embassy_forest", "embassy_mountain", "greenhouse", "nightmarket", "orchidhouse", "gingerbread", "hotspringinn", "smithy", "bathhouse", "beekeeper", "goldenmill", "sculptor", "farmersmarket", "stonecutter", "forester", "rosefountain", "house", "house", "house", "house", "house", "house"]:
			var near := 99.0; var best := {}
			for y in range(2, 45): for x in range(2, 45):
				var o := w.fresh(k, x, y, 0); if w.fits(o) != "": continue
				var d := Vector2(x + o.w * .5 - X, y + o.d * .5 - Y).length() + (0.0 if w.is_road(o.x + 1, o.y + o.d) else 9.0)
				if d < near: near = d; best = o
			if best.is_empty(): continue
			best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best)
			if Defs.B[k].cat == "wonder": best.lv = 3; best.day = 0
			elif k == "house": best.shape = "one"; best.lv = 1 + r.randi() % 4; best["var"] = r.randi() % 5
		w.tick(); w.clock = .35; m._show(w); m.slot = 0; m.resume(); w.res.merge({"gold": 1840.0, "food": 720.0, "wood": 510.0, "stone": 340.0, "planks": 260.0, "bread": 410.0}, true); var mid := View.spot(X + .5, Y)
		for i in 90: m.view._spawn()
		for q in m.view.walkers: q.p = r.randf() * (q.path.size() - 1.2)
		m.view.jump(mid, 8.5); await shot("friends-day"); m.view.jump(mid + Vector3(6, 0, 4), 7.5); await shot("friends-day2"); m.view.jump(mid + Vector3(-7, 0, -5), 7.5); await shot("friends-day3"); w.clock = .80; m.view._lamp_wait = 0; m.view.t = 33.6; m.view.jump(mid, 7); await shot("friends-evening"); w.clock = .90; m.view._lamp_wait = 0; m.view.t = 44.5; m.view.jump(View.middle(w.the("startower")), 5.5); await shot("startower-night"); m.view.jump(View.middle(w.the("elder")), 5); await shot("elder-night"); m.view.jump(View.middle(w.the("moonfountain")), 5); await shot("moon-night")
		w.clock = .4; m.view._lamp_wait = 0; m.ui.hall(); await shot("ui-hall"); w.the("elder").lv = 2; w.the("elder").day = 0; w.safe.gold = 640.0; w.safe.wood = 380.0; m.ui.wonder("elder"); await shot("ui-wonder"); for k in Defs.RECIPES: w.book[k] = 2
		w.book.sculptor = 1; w.book.erase("hotspringinn"); m.ui.recipes("gingerbread"); await shot("ui-book2"); m.ui.close()
	if part == 12: # everybody who talks to you, the port, and the shelf
		var w := Village.new(7); w.rank = 3; w.pop = 90; w.happy = 95; w.done = Defs.GOALS.map(func(q): return q.id); w.goal = 30
		for k in w.res: w.res[k] = 9e4
		var X := int(w.land.start.x + Defs.MID); var Y := int(w.land.start.y + Defs.MID); w.build_roads(range(-9, 10).map(func(i): return Vector2i(X + i, Y))); var put_ := func(k: String) -> void:
			var top := 1e9; var best := {}
			for y in range(1, 46): for x in range(1, 46): for t in 4: var o := w.fresh(k, x, y, t); var d := Vector2(x - X, y - Y).length() + (0.0 if w.on_road(o) else 5.0); if d < top and w.fits(o) == "": top = d; best = o
			best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best); w.build_roads(Village.around(w.ground(best)).filter(func(q): return not w.is_water(q.x, q.y)))
		for k in ["port", "house", "house", "well", "market", "tavern", "house", "garden", "bakery"]: put_.call(k)
		w.tick(); w.clock = .4; m._show(w); m.slot = 0; m.resume(); w.res = {"gold": 1840.0, "food": 720.0, "wood": 510.0, "stone": 340.0, "planks": 260.0, "bread": 410.0, "wheat": 90.0, "flour": 60.0}; w.folk.river.step = 3; w.folk.forest.step = 1; w.folk.forest.likes = ["gift_flowers", "beds"]; m.view.jump(View.middle(w.the("port")), 7); m.ui.aim = "forest"; m.ui.crew = "children"; m.ui.packs = ["flowers", "basket"]; m.ui.port(); await shot("port-far"); m.ui.close()
		w.send("fisher", ["bread", "basket"], "forest"); w.played = lerpf(w.trip.from, w.trip.back, .5); w.tick()
		for i in 4: await process_frame
		await shot("letter-badge"); m.ui.talk_letter(); await shot("letter"); w.answer(0 if w.trip.fork != 0 else 1); w.trip.fork = 1; w.trip.way = 1; w.played = w.trip.back; w.tick(); m.ui.close_talk(); m.ui.port(); await shot("port-souvenir"); m.ui.close()
		w.clock = .78; w.guest = {"who": "forest", "said": 1, "came": w.played - 200, "line": Defs.LIKES.forest.birds[1]}; for i in 4: await process_frame
		m.ui.talk_guest(); await shot("guest-forest"); w.guest = {}; w.clock = .4; w.folk.forest.step = 2; m.ui.talk_home("forest"); await shot("ask-forest"); w.folk.forest.step = 3; w.folk.mountain.step = 3; m.ui.close_talk(); put_.call("elder"); w.the("elder").lv = 3; w.the("elder").day = 0; m.view._add(w.the("elder"), false); m.view.jump(View.middle(w.the("elder")) + Vector3(0, 0, 1), 7); m.ui.wonder_done("elder"); await shot("wonder-done"); m.ui.close_talk(); m.start_building(); m.ui.cat = "village"; m.pick(""); await shot("shelf-village"); m.ui.cat = "food"; m.pick(""); await shot("shelf-food"); m.stop_building(); m.ui.village_page(); await shot("village-page")
	if part == 13: # the tavern
		var w := Village.new(7); w.rank = 3; w.pop = 90; w.happy = 95; w.done = Defs.GOALS.map(func(q): return q.id); w.goal = 40; w.acorns = 23; w.skins = ["night", "rose"]; w.dice = ""
		for k in w.res: w.res[k] = 600.0
		w.res.gold = 2450.0; for k in w.folk: w.folk[k].step = 3
		var X := int(w.land.start.x + Defs.MID); var Y := int(w.land.start.y + Defs.MID); w.build_roads(range(-9, 10).map(func(i): return Vector2i(X + i, Y)))
		for k in ["tavern", "house", "house", "barn", "market", "bakery", "quarry", "lumber", "fishing", "house", "veg"]:
			var top := 1e9; var best := {}
			for y in range(1, 46): for x in range(1, 46): var o := w.fresh(k, x, y, 0); var d := Vector2(x - X, y - Y).length() + (0.0 if w.on_road(o) else 9.0); if d < top and w.fits(o) == "": top = d; best = o
			best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best)
		for q in [["gnome", -2.0, 1.6], ["cat", -1.2, 1.7], ["bigdice", -.2, 1.8], ["swing", 1.0, 1.9], ["goldacorn", 2.2, 1.7], ["balloon", 3.0, 2.6]]: w.own[q[0]] = 1; w.put_deco({"type": q[0], "x": X - 24 + q[1], "z": Y - 24 + q[2], "rot": .3})
		w.tick(); w.clock = .74; m._show(w); m.slot = 0; m.resume(); var tav := {}; for o in w.b.values(): if o.type == "tavern": tav = o
		m.view.jump(View.spot(X + .5, Y + 1.5), 5.5); m.ui.show_side(tav); await shot("side-tavern"); m.ui.acorn_shelf(tav); await shot("acorn-shelf"); m.ui.close(); for o in w.b.values(): if o.type == "house": w.paint(o, 5); m.ui.show_side(o); await shot("side-roofs"); break
		m.ui.close_side(); m.tavern = Tavern.new(m); m.ui.hud.visible = false; m.add_child(m.tavern); root.disable_3d = true; var t: Tavern = m.tavern; for i in 8: await process_frame
		await shot("t-seat"); for k in ["ilse", "captain", "woodchild", "oldmountain"]: t.seat(k); await shot("t-" + k)
		t.seat("fiddler"); t.bet = 50; t.start(); t.game.turn = 0; t.game.first = 0; t.game.houses = [3, 4]; t._build(0, 3); t._build(1, 4); t.game.begin(); t._new_dice(); t._wait = 0; t.roll(); for i in 6: t.game.dice[i].face = [0, 1, 3, 2, 4, 5][i]; t.dice[i].f = t.game.dice[i].face
		await process_frame; for i in 3: t._move_dice(.16)
		t._wait = 0; for i in 30: t._move_dice(.1)
		t.game.keep(0); t.game.keep(1); t.game.keep(2); t._settle(); t._draw(); for i in 20: t._move_dice(.1)
		await shot("t-play"); t._rules(); await shot("t-rules"); w.dice = "night"; t.game.houses = [5, 4]; t.game.over = true; t.game.winner = 0; t._build(0, 5); t._finish(); for i in 12: t._process(.03)
		await shot("t-win"); w.clock = .45; t._time(); t.state = "seat"; t._drop_dice(); t.seat("captain"); await shot("t-day")
	if part == 9: # the free camera: from behind, from low, from above, and at the end of the land
		var turn := func(y: float, t: float) -> void: m.view.yaw_to = y; m.view.tilt_to = t; for i in 90: m.view.frame(.05, 0)
		m.view.jump(c, 9); turn.call(PI, .98); await shot("behind"); turn.call(1.9, .62); await shot("low"); turn.call(-.8, 2.6); await shot("above"); m.view.jump(Vector3(22, 0, 22), 19); turn.call(.5, .62); await shot("edge"); m.view.jump(Vector3(-22, 0, 20), 14); turn.call(2.4, .62); await shot("edge-2"); v.clock = .8; m.view.jump(c, 9); m.view._lamp_wait = 0; turn.call(-2.2, .8); await shot("evening-behind")
	if part == 8: # the shelf, with a building in the hand
		v.friend = 3; m.view.jump(c, 9); m.start_building(); m.ui.cat = "village"; m.pick(""); m.ui.show_shelf(); await shot("shelf"); m.ui.cat = "tools"; m.pick("road"); m.ui.show_shelf(); await shot("shelf-road"); m.stop_building(); m.to_start(); await shot("start"); m.ui.guide(); await shot("help")
	if part == 6: # a pair that glows, and a transformation before it is confirmed
		var b2 := {}; var mill := {}; v.book = {"beergarden": 2}
		for y in range(cy - 6, cy + 9): for x in range(cx - 9, cx + 9):
			if not mill.is_empty(): break
			var o := v.fresh("bakery", x, y); if v.fits(o) != "" or not v.on_road(o): continue
			b2 = v.put(o); if b2.is_empty(): continue
			for q in [[0, 1], [0, -1]]: var h := v.fresh("windmill", x + q[0], y + q[1]); if v.fits(h) == "" and v.pairs(h).size() == 1 and not v.ways(h, "millbakery", b2.id).is_empty(): mill = h
			if mill.is_empty(): v.remove(b2)
		var hold := func(): m.start_building(); m.ui.cat = "food"; if m.picked != "windmill": m.pick("windmill")
		hold.call(); m.held.x = mill.x; m.held.y = mill.y; m.view._build = 1; m.view.jump(View.middle(mill), 5.5); await process_frame; var there: Vector2 = m.view.cam.unproject_position(View.middle(mill)); Input.warp_mouse(there); m._aim(there); m._show_held(.3); m._show_held(.3); await shot("glow")
		v.book["millbakery"] = 2; m._click(Vector2i(mill.x, mill.y)); m.view._focus = 1; await shot("transform")
	if part == 7: # the hall, the port and the river people
		var w := Village.new(int(OS.get_environment("SEED")) if OS.has_environment("SEED") else 7); w.rank = 3; w.pop = 170; w.goal = 17; w.friend = 3; w.happy = 88
		for k in w.res: w.res[k] = 9e4
		var port := {}; var X := int(w.land.start.x + Defs.MID); var Y := int(w.land.start.y + Defs.MID); var top := 99.0
		for y in range(24, 71): for x in range(24, 71): for t in 4: var o := w.fresh("port", x, y, t); var d := Vector2(x - X, y - Y).length() + (0 if t < 2 else 5); if d < top and w.fits(o) == "": top = d; port = o
		port = w.put(port); X = port.x - (4 if port.turn == 1 else 0); Y = port.y - (3 if port.turn == 0 else 0)
		for y in [-5, 0, 5]: w.build_roads(range(-8, 9).map(func(i): return Vector2i(X + i, Y + y)))
		for x in [-8, 0, 8]: w.build_roads(range(-5, 6).map(func(i): return Vector2i(X + x, Y + i)))
		w.build_roads(Village.around(w.ground(port)).filter(func(q): return not w.is_water(q.x, q.y)))
		for k in ["hall", "harbour", "embassy", "teagarden", "teahouse", "boatbuilder", "house", "house", "bench", "house", "house", "garden", "bench", "house", "house", "house", "beergarden", "house", "house", "bench", "house"]:
			var near := 99.0; var best := {}
			for t in ([0, 1] if k == "harbour" else [0]): for y in range(2, 45): for x in range(2, 45):
				var o := w.fresh(k, x, y, t); if w.fits(o) != "": continue
				var on := w.on_road(o); var d := Vector2(x + o.w * .5 - X, y + o.d * .5 - Y).length() + (0.0 if on else 6.0)
				if d < near: near = d; best = o
			if best.is_empty(): print("no room for ", k); continue
			best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best)
			if k == "house": best.shape = "one"; best.lv = 1 + r.randi() % 3
			elif k == "hall": best.lv = 3
		w.tick(); w.clock = .45; m._show(w); m.slot = 0; m.resume(); w.res.merge({"gold": 1840.0, "food": 720.0, "wood": 510.0, "stone": 340.0, "planks": 260.0, "bread": 410.0}, true); w.tick(); w.clock = .43
		for i in 70: m.view._spawn()
		for q in m.view.walkers: q.p = r.randf() * (q.path.size() - 1.2)
		var at := View.middle(port); m.view.jump(at, 9); await shot("river-day"); print("lane ", m.view.lane_long()); m.view.jump(at + Vector3(1, 0, 1), 4.6); await shot("river-near"); m.view.jump(at, 9)
		w.friend = 1; w.clock = .80; w.guest = {"said": 1, "came": w.played - 60}; w.trip = {"who": "fiddler", "with": ["bread", "lantern"], "from": w.played - 7, "back": w.played + 400}; m.view._lamp_wait = 0; await shot("river-evening-0"); w.played += 1; for i in 8: m.view._walk(.4)
		m.ui.say("“%s”" % Defs.LIKES.lights[0], true, "w_guest"); await shot("river-evening"); w.trip = {}; w.guest = {}; w.friend = 3; w.trips = 2; w.tick(); w.clock = .43
		w.tales = [{"who": "children", "text": Defs.TALES[1][0], "gift": {"gold": 105}}]; m.ui.crew = "children"; m.ui.packs = ["lantern", "basket"]; w.friend = 1; w.likes = ["lights", "music"]; m.ui.port(); await shot("port"); w.friend = 3; m.ui.close(); m.ui.building(w.the("embassy")); await shot("embassy")
	if part == 5: # the eight new buildings together, by day and in the evening
		var w := Village.new(int(OS.get_environment("SEED")) if OS.has_environment("SEED") else 42); w.rank = 3; w.pop = 170; w.goal = 14
		for k in w.res: w.res[k] = 9e4
		var X := int(w.land.start.x + Defs.MID); var Y := int(w.land.start.y + Defs.MID)
		for y in [-4, 1, 6]: w.build_roads(range(-9, 10).map(func(i): return Vector2i(X + i, Y + y)))
		for x in [-9, 0, 9]: w.build_roads(range(-4, 7).map(func(i): return Vector2i(X + x, Y + i)))
		for k in ["townsquare", "inn", "beergarden", "bakershouse", "millbakery", "farmstead", "timberyard", "piekitchen", "house", "house", "bench", "house", "garden", "house", "bench", "house"]:
			var top := 99.0; var best := {}
			for t in ([0] if k != "house" else [0]): for y in range(2, 45): for x in range(2, 45):
				var o := w.fresh(k, x, y, t); if w.fits(o) != "": continue
				var on := range(o.w).any(func(i): return w.is_road(x + i, y + o.d)); var d := Vector2(x + o.w * .5 - X, y + o.d * .5 - Y - 1).length() + (0.0 if on else 6.0)
				if d < top: top = d; best = o
			if best.is_empty(): print("no room for ", k); continue
			best.id = w.next; w.next += 1; w.b[best.id] = best; w._stand(best)
			if k == "house": best.shape = "one"; best.lv = 1 + r.randi() % 3
		w.tick(); w.clock = .3; m._show(w); m.slot = 0; m.resume(); w.res.gold = 1840.0; w.res.food = 720.0; w.res.wood = 510.0; w.res.stone = 340.0; w.res.planks = 260.0; w.res.bread = 410.0; w.tick()
		for i in 70: m.view._spawn()
		for q in m.view.walkers: q.p = r.randf() * (q.path.size() - 1.2)
		var at := View.spot(X + .5, Y + 1); m.view.jump(at, 9); await shot("new-day"); w.clock = .77; m.view._lamp_wait = 0; await shot("new-evening"); w.clock = .84; m.view.jump(at, 6); m.view._lamp_wait = 0; await shot("new-night")
	if part == 3:
		v.played = 900.0; v.book = {"millbakery": 2, "beergarden": 1, "farmstead": 1, "inn": 2, "townsquare": 1}; v.found = {"beergarden": 100.0, "farmstead": 100.0, "townsquare": 899.0}; m.ui.recipes(); await shot("recipes"); m.ui.close(); v.help("beergarden"); v.help("farmstead"); v.quests.beergarden.base.garden_tavern -= 1; m.ui.refresh(); m.ui.recipes("beergarden"); await shot("recipe-help"); m.ui.recipes("millbakery"); await shot("recipe-known"); m.ui.close(); v.quests.erase("farmstead"); m.ui.refresh(); m.view.jump(View.middle(v.asker("farmstead")), 8); await shot("asks"); m.ui.talk_wish("farmstead"); await shot("wish"); m.ui.close_talk(); m.ui.thanks("beergarden"); await shot("thanks"); m.ui.close_talk(); v.friend = 1; v.likes = ["lights"]; v.guest = {"said": 1, "came": 0.0, "line": Defs.LIKES.music[1]}; m.ui.talk_guest(); await shot("guest"); m.ui.close_talk(); v.guest = {}; v.quests = {}; v.friend = 0
		for b in v.b.values():
			if b.type == "bakery": m.view.jump(View.middle(b), 7); m.ui.building(b); await shot("page-bakery"); m.ui.close_side(); break
		for b in v.b.values():
			if b.type == "house" and Homes.squares(b.shape) == 4 and b.lv == 2 and not Homes.garden(b.shape, b.turn).is_empty(): b.garden = false; m.view.jump(View.middle(b), 7); m.ui.building(b); await shot("page-home"); m.ui.close_side(); break
		m.ui.settings(); await shot("settings")
		v.rank = 1; v.safe = {"gold": 214.0, "wood": 96.0, "stone": 60.0, "planks": 3.0}; var hp := v.fresh("hall"); hp.id = 9001; hp.x = 40; hp.y = 40; v.b[9001] = hp; v.laws = ["saving"]; m.ui.hall(); await shot("hall"); v.b.erase(9001); v.rank = 0; m.ui.hall(); await shot("chest"); v.rank = 2
		m.ui.village_page(); await shot("page-village"); m.ui.villages(); await shot("page-villages")
	quit()
