extends SceneTree
# Plays the rules without pictures: godot --headless --path . -s tests/rules.gd   (PART=0 the rules, PART=100 efforts and new land, PART=42, 7, 501 a whole village on that map, nothing: all of it)
var bad := 0; var magic_n := 0
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
func _init() -> void:
	var part := int(OS.get_environment("PART")) if OS.has_environment("PART") else -1
	if part == 100: efforts(); lands(); print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0); return # what you do with your own hands, and the land under the clouds
	if part > 0: play(part); print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0); return
	for s in [1, 2, 42, 77, 1234, 99999]:
		var t0 := Time.get_ticks_msec(); var v := Village.new(s); var wet := v.land.water.count(1) / float(Defs.MAP * Defs.MAP); var c := v.land.start; var tx := int(c.x + Defs.MID); var ty := int(c.y + Defs.MID); var dry := 0
		for y in range(-4, 5): for x in range(-4, 5): if not v.is_water(tx + x, ty + y): dry += 1
		print("land ", s, ": ", Time.get_ticks_msec() - t0, " ms, water ", roundi(wet * 100), "%, start ", tx, ",", ty, " dry ", dry, "/81, things ", v.land.things.size(), ", tufts ", v.land.tufts.size() / 4); ok(wet > .03 and wet < .25, "water on map %d" % s); ok(dry >= 70, "room to start on map %d" % s)
	shapes(); print("homes: ", "fine" if bad == 0 else "WRONG")
	fair(); rescue(); town(); peoples(); wonders(); hard(); print("hall, boat and friends: ", "fine" if bad == 0 else "WRONG")
	if part < 0: for s in [42, 7, 501]: play(s)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func sound(v: Village, at: String) -> void: # things that must always be true
	for k in v.res: ok(v.res[k] >= -.001 and is_finite(v.res[k]), "%s is %s at %s" % [k, v.res[k], at])
	ok(v.pop >= 0 and v.pop <= maxi(4, v.homes().room), "people %d in %d places at %s" % [v.pop, v.homes().room, at]); var seen := 0
	for o in v.b.values(): for q in v.ground(o): seen += 1; ok(v.bld[q.y * Defs.MAP + q.x] == o.id and v.road[q.y * Defs.MAP + q.x] == 0 and not v.is_water(q.x, q.y), "%s stands right at %s" % [o.type, at])
	ok(seen == v.bld.size() - v.bld.count(0), "no ghosts on the map at " + at)
func shapes() -> void: # every shape in every turn: the squares fit together and can be found again
	var names := {}
	for k in Homes.NAMES:
		for t in 4:
			var l := Homes.cells(k, t); var z := Homes.size(k, t); var g := Homes.garden(k, t); names[k] = true; ok(Homes.find(l).has([k, t]), "%s %d is found again" % [k, t]); ok(g.is_empty() or l.size() + g.size() == z.x * z.y, "%s: home and garden fill the rectangle" % k); ok(not g.any(func(q): return q in l), "no garden inside " + k)
		for n in range(1, 5): ok(Homes.heights(k, n).max() == n, "%s has %d stories" % [k, n])
	ok(names.size() == 11 and Homes.garden("one", 0).is_empty() and Homes.garden("manor", 1).is_empty() and Homes.garden("line", 0).is_empty() and Homes.garden("corner", 2).size() == 1 and Homes.garden("zig", 1).size() == 2, "gardens only in corners")
	var v := Village.new(42); v.rank = 3; v.done = Defs.GOALS.map(func(g): return g.id)
	for k in v.res: v.res[k] = 9999.0
	var x := int(v.land.start.x + Defs.MID); var y := int(v.land.start.y + Defs.MID)
	var purse := func(): return v.res.wood * 1000 + v.res.gold
	var rich: float = purse.call()
	var a := v.place("house", x, y); var c := v.fresh("house", x + 1, y); ok(v.mates(c) == [[a.id]], "a house beside a house can join"); ok(v.b.size() == 1, "nothing happens before you confirm"); var h := v.join(c, [a.id]); ok(h.shape == "two" and v.b.size() == 1 and v.count("house", false) == 1, "two become one home")
	h = v.join(v.fresh("house", x, y + 1), [h.id]); ok(h.shape == "corner", "three in a corner"); ok(v.plant_garden(h) and h.garden and v.ground(h).size() == 4, "the garden fills the corner"); ok(v.fits(v.fresh("house", x + 1, y + 1)) != "", "nobody builds in the garden")
	h = v.join(v.fresh("house", x + 2, y), [h.id]); ok(Homes.squares(h.shape) == 4 and not h.garden, "four is a home, the old garden is paid back"); ok(v.mates(v.fresh("house", x + 3, y)).is_empty(), "five is too many"); v.remove(h); ok(absf(purse.call() - rich) < .01, "on the first day everything comes back"); ok(v.bld.count(0) == v.bld.size(), "the land is empty again")
	a = v.place("house", x, y); var e := v.place("house", x + 2, y); ok(v.mates(v.fresh("house", x + 1, y)).size() == 3, "between two houses there are three choices"); h = v.join(v.fresh("house", x + 1, y), [a.id, e.id]); ok(h.shape == "line", "three in a row"); ok(not v.add_story(h), "no second story without a well"); v.place("well", x, y + 2); ok(v.add_story(h) and h.lv == 2 and v.room(h) == 12, "a second story"); ok(v.mates(v.fresh("house", x + 3, y)).is_empty(), "with stories nothing can be added"); ok(v.take_story(h) and v.mates(v.fresh("house", x + 3, y)).size() == 1, "without them it can")
	var t := v.turned(h); t.x = x; t.y = y - 4; ok(v.move(h, t) and h.w == 1 and h.d == 3, "a home turns as one piece"); v.played += 700; var w: float = v.res.wood; var sw: float = v.safe.wood; v.remove(h); ok(v.res.wood == w and v.safe.wood - sw == 16, "after a day half goes to the hall, got %s" % (v.safe.wood - sw))
	magic()
	var s := {"v": 1, "seed": 42, "road": Marshalls.raw_to_base64(v.road), "bare": Marshalls.raw_to_base64(v.bare), "b": [{"id": 1, "type": "cottage", "x": x, "y": y, "w": 2, "d": 1, "lv": 3, "var": 1}, {"id": 2, "type": "windmill", "x": x, "y": y + 2, "w": 2, "d": 1, "lv": 3, "var": 0}], "next": 3, "res": v.res, "pop": 9, "happy": 50, "rank": 1, "goal": 7, "upgrades": 0, "clock": .2, "played": 100, "rates": [{}, {}], "bread": true}
	var o := Village.unpack(JSON.parse_string(JSON.stringify(s))); ok(o.b[1].shape == "two" and o.b[1].lv == 3 and o.rank == 1 and o.hall_due == 1 and Defs.GOALS[o.goal].id in ["hall", "story"] and o.bld.count(1) == 2, "a village from version 0.1 opens"); ok(o.b[2].lv == 1 and o.res.gold == v.res.gold + 230, "old upgrades are paid back")
func magic() -> void: # every recipe: it glows, its story can be finished, and the new building stands
	for k in Defs.RECIPES:
		var q: Dictionary = Defs.RECIPES[k]; var v := Village.new(42); v.rank = 3; v.pop = 20; v.phase = 9 if Defs.B[k].has("phase") else v.phase; if v.phase == 9: v.rank = 4; for t in q.of: v.open[t] = true
		for w in v.folk: v.folk[w].step = 3
		for g in v.res: v.res[g] = 9999.0
		var a := {}; var c := {}
		for y in range(26, 68):
			for x in range(26, 68):
				if not c.is_empty(): break
				var o := v.fresh(q.of[0], x, y); if v.fits(o) != "" or (k == "harbour" and not Village.around(v.ground(o)).any(v.is_river)): continue
				a = v.put(o); if a.is_empty(): ok(false, k + ": " + v.why_not(q.of[0])); break
				for s in Village.around(v.ground(a)):
					var h := v.fresh(q.of[1], s.x, s.y); if v.fits(h) == "" and v.pairs(h) == [[k, a.id]] and not v.ways(h, k, a.id).is_empty(): c = h; break
				if c.is_empty(): v.remove(a)
		ok(not c.is_empty(), k + ": the pair glows and there is room"); if c.is_empty() or v.phase == 9: continue # tests/late.gd plays the wishes of the empire
		ok(v.transform(c, k, a.id).is_empty() and not v.book.has(k), k + ": nothing happens before you know it"); v.glow(k); ok(v.book[k] == 1, k + ": a shadow"); c = v.put(c)
		var one := _some.bind(v); v.safe.gold = 0.0; v.clock = .3
		for i in 2: _make(k, one, a, c, v) # everything the wish could ask for is there already, twice
		v.trips = 3; v.happy = 90; v.clock = .3; v.tick(); ok(v.stage(k) == "found" and v.quests.is_empty(), k + ": first it is only found"); v.help(k); ok(v.quests.is_empty(), k + ": nobody asks yet")
		for i in 6: v.played += 5; v.tick()
		ok(v.stage(k) == "asks" and not v.asker(k).is_empty(), k + ": somebody comes"); v.res.bread = 0.0; v.help(k); ok(v.stage(k) == "helping", k + ": you say yes")
		for q2 in ["morning", "evening", ""]: v.clock = {"morning": .05, "evening": .75, "": .3}[q2]; v.pop = 12; v.happy = 90; v._stories()
		ok(v.book[k] == 1, "%s: it never finishes by itself, %s" % [k, v.wants(k)]); var saved := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(saved.pack()) == JSON.stringify(v.pack()), k + ": the wish is saved" + _diff(v, saved))
		_make(k, one, a, c, v); v.res.bread = 9999.0; v.clock = .3
		for i in 2: v.res.food = 999; v.pop = 12; v.tick(); v.happy = 90
		ok(v.ready(k), "%s: the wish can be fulfilled, %s" % [k, v.wants(k)]) if q.when != "" else null
		if q.when != "": v._stories(); ok(v.book[k] == 1, "%s waits for the %s" % [k, q.when])
		v.clock = {"morning": .05, "evening": .75, "": .3}[q.when]; v.pop = 12; v.happy = 90; v._stories()
		ok(v.book[k] == 2 and v.quests.is_empty(), "%s: you have helped, %s" % [k, v.wants(k)]); var w := v.worth(a); var w2 := v.worth(c); var l := v.ways(c, k, a.id); if l.is_empty(): l = v.ways(a, k, c.id)
		for o in v.b.values(): if o.id != a.id and o.id != c.id: v.remove(o) # room for the new one
		var before: int = v.b.size(); var n := v.transform(c, k, a.id); ok(not n.is_empty() and n.type == k and v.b.size() == before - 1, k + ": it is made"); if n.is_empty(): continue
		ok(v.ground(n).all(func(t): return v.bld[t.y * Defs.MAP + t.x] == n.id), k + " stands on its ground"); ok(v.pairs(n).is_empty() and v.mates(n).is_empty(), k + " never changes again"); ok(v.worth(n).get("gold", 0) == w.get("gold", 0) + w2.get("gold", 0), k + " is worth both"); for t in Defs.B[k].get("also", []): ok(v.count(t, false) >= 1, "%s still counts as %s" % [k, t])
		var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), k + " is saved")
func _make(k: String, one: Callable, a: Dictionary, c: Dictionary, v: Village) -> void: # what each wish asks for
	match k:
		"inn", "timberyard":
			one.call("house", c, 2, false)
			for o in v.b.values(): if o.type == "house" and not o.id in [a.id, c.id]: o.lv = mini(o.lv + 1, 4) if k == "inn" else 3
		"farmstead": one.call("house", c, 2, true)
		"beergarden": one.call("bench", a, 1, false); one.call("garden", a, 2, false)
		"bakershouse": one.call("house", c, 2, false)
		"piekitchen":
			var n := 0
			for y in Defs.MAP: for x in Defs.MAP:
				var o := v.fresh("bench", x, y)
				if n < 2 and Vector2(x - a.x, y - a.y).length() > 5 and v.fits(o) == "" and Village.around([Vector2i(x, y)]).any(func(q): return v.is_water(q.x, q.y)): v.put(o); n += 1
		"townsquare": one.call("garden", c, 2, false)
		"teagarden": one.call("garden", a, 2, false)
		"harbour", "orchidhouse": v.trips += 1
		"goldenmill": _small("scarecrow", 2, v)
		"stonecutter": _small("lamp", 3, v)
		"forester": _small("birdbath", 2, v)
		"rosefountain": _small("hedge", 6, v)
		"hotspringinn": _small("picnic", 2, v)
		"nightmarket": v.feasts += 1
		"farmersmarket": one.call("veg", a, 1, false)
		"gingerbread": one.call("garden", a, 3, false)
		"sculptor":
			for y in range(26, 68): for x in range(26, 68): if range(9).all(func(i): return v.can_road(x + i % 3, y + i / 3) and not v.is_water(x + i % 3, y + i / 3)): v.build_roads(range(9).map(func(i): return Vector2i(x + i % 3, y + i / 3))); return
func _small(t: String, n: int, v: Village) -> void:
	for y in range(-20, 20): for x in range(-20, 20): if n > 0 and not v.put_deco({"type": t, "x": x + .5, "z": y + .37, "rot": 0.0}).is_empty(): n -= 1
	ok(n == 0, "room for small things")
func peoples() -> void: # the river people show the way to the forest, and the forest people to the mountains
	var v := Village.new(42); var got := []; v.friends.connect(func(w, s): got.append("%s%d" % [w, s])); v.letter.connect(func(): got.append("letter")); v.rank = 2; v.pop = 20
	var fill_ := func(): for g in v.res: v.res[g] = 9000.0
	fill_.call(); var c := v.land.start; v.build_roads(range(-9, 10).map(func(i): return Vector2i(int(c.x + Defs.MID) + i, int(c.y + Defs.MID)))); v.put(find(v, "port")); lead(v, v.the("port"), Vector2i(int(c.x + Defs.MID), int(c.y + Defs.MID)))
	var home := func(): while not v.trip.is_empty(): v.update(5); fill_.call()
	ok(not v.open_to("forest") and v.send("fisher", ["bread", "basket"]), "first the river"); home.call(); ok(v.folk.river.step == 1 and v.likes.is_empty(), "the fisherman meets them"); ok(not v.send("fisher", ["bread", "basket"], "forest"), "nobody knows the way to the forest yet"); v.folk.river.step = 2
	ok(v.open_to("forest") and not v.open_to("mountain") and v.send("children", ["flowers", "basket"], "forest"), "friends show the way"); ok("forest" in v.done, "a goal is done when they set off"); home.call(); ok(v.folk.forest.step == 1 and v.folk.forest.likes.size() == 2 and not "letter" in got, "children and flowers are a good start, %s" % [v.folk.forest.likes])
	ok(v.why_not("embassy_forest") != "" and v.why_not("greenhouse") != "", "friends first"); var forks := {}
	for i in 4:
		v.send("fisher", ["bread", "basket"], "forest"); ok(v.fork().is_empty(), "no letter yet"); while v.fork().is_empty(): v.update(5)
		forks[v.trip.fork] = true; var f: Dictionary = v.fork(); var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()) and u.fork() == f, "the letter is saved"); var before := v.own.duplicate()
		if i < 3: v.answer(i % 2); ok(v.fork().is_empty(), "one answer is enough")
		home.call(); var t: Dictionary = v.tales[0]; ok(i == 3 or t.text.begins_with(f.ways[i % 2][1]), "they did what you said"); ok(i < 3 or t.text.begins_with("Your answer never came"), "without an answer they decide"); ok(not t.gift.is_empty() or v.own[t.deco] == before.get(t.deco, 0) + 1, "they never come home with nothing: %s" % [t])
	ok(forks.size() == 4 and got.count("letter") == 4, "every letter once before one comes back: %s" % [forks.keys()])
	for q in ["forest", "mountain"]:
		v.folk[q].step = 1; v.folk[q].likes = ["one"]; v.guest = {}; v.heard = {}; v.happy = 90; var L: Dictionary = Defs.LIKES[q]; ok(L.size() == 7 and L.keys().all(func(k): return v.loves(k) or not v.loves(k)), q + " people look at everything")
		v.clock = .67; v.played += 600; v._guest(); ok(v.guest.get("who", "") == q, "a guest from the " + q); _some("house", v.the("port"), 4, true, v); _some("garden", v.the("port"), 6, false, v); _some("bench", v.the("port"), 6, false, v); _small("birdbath", 1, v); _small("hedge", 6, v); v.feasts = 1; v.last_feast = v.played
		for i in 3: v.played += 40; v.happy = 90; v._guest()
		ok(v.folk[q].likes.size() >= 3, "%s: the guest finds something to love, %s" % [q, v.folk[q].likes]); v.folk[q].likes = ["a", "b", "c", "d"]; v._friends(); ok(v.folk[q].step == 2 and got.has(q + "2"), q + ": friends"); v.guest = {}; fill_.call()
		if q == "mountain": v.pop = 60
		var was := v.running(); var name_: String = Defs.FOLKS[q].embassy; var e := v.put(find(v, name_)); ok(not e.is_empty() and v.folk[q].step == 3 and got.has(q + "3"), q + ": they move in"); lead(v, e, Vector2i(int(c.x + Defs.MID), int(c.y + Defs.MID))); ok(v.here(q), q + ": they are here"); ok(v.garden_food() >= 18 if q == "forest" else v.running() < was * .8, q + ": and they help, %s %s" % [v.garden_food(), v.running()]); ok(v.why_not("greenhouse" if q == "forest" else "smithy") == "", q + ": they bring their buildings")
	ok(v.open_to("mountain"), "the forest people know the path"); v.guest = {}; v.folk.river.step = 1; v.folk.forest.step = 1; v.heard = {"who": "river"}; ok(v._visitor() == "forest", "guests take turns"); v.heard.who = "forest"; ok(v._visitor() == "river", "and back")
func hard() -> void: # prices rise, stores fill up, and you always get back exactly what you paid
	var v := Village.new(42); v.done = Defs.GOALS.map(func(g): return g.id); v.rank = 2
	for g in v.res: v.res[g] = 5000.0
	var gold: float = v.res.gold; var first := v.price("quarry"); var a := v.put(find(v, "quarry")); var second := v.price("quarry"); ok(second.gold > first.gold and v.price("lumber") == Defs.B.lumber.cost, "the second quarry costs more, other things don't"); var c := v.put(find(v, "quarry")); v.remove(a); ok(v.price("quarry").gold == second.gold, "one less, and it is cheaper again"); v.remove(c); ok(absf(v.res.gold - gold) < .01, "everything comes back: %s" % (v.res.gold - gold))
	for lv in [1, 2, 3, 4]: v.bread_ok = true; var fed := v.pays({"type": "house", "lv": lv, "garden": false}); v.bread_ok = false; ok(v.pays({"type": "house", "lv": lv, "garden": false}) <= fed, "nobody pays more without bread (%d stories)" % lv)
	v.bread_ok = true
	var x := int(v.land.start.x + Defs.MID); var y := int(v.land.start.y + Defs.MID); var h := v.place("house", x, y); for i in 3: h = v.join(v.fresh("house", x + 1 + i, y), [h.id])
	ok(v.price("house").wood > Defs.B.house.cost.wood, "every house makes the next one dearer"); var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), "prices are saved"); v.remove(h); ok(absf(v.res.gold - gold) < .01 and v.price("house") == Defs.B.house.cost, "a home of four pays back all four prices")
	v.res.stone = 900.0; var top := v.room_for("stone"); v.build_roads(range(-9, 10).map(func(i): return Vector2i(x + i, y + 3))); var q := v.put(find(v, "quarry")); v.pop = 6; v.place("house", x, y + 4); v.place("house", x + 1, y + 4); v.place("house", x + 2, y + 4); v.pop = 6; var s0: float = v.res.stone
	for i in 6: v.pop = 6; v.tick()
	ok(v.on_road(q) and v.res.stone == s0 and v.full.has("stone") and s0 > top, "too much stone from before stays, and does not grow"); v.res.stone = top - 1.0
	for i in 12: v.pop = 6; v.res.food = 500; v.tick()
	ok(absf(v.res.stone - top) < .01, "the store is full at %d: %s" % [top, v.res.stone]); var b := v.put(find(v, "barn")); lead(v, b, Vector2i(x, y + 3)); ok(v.room_for("stone") == top + Defs.BARN, "a barn gives room")
	v.res.gold = 100.0; ok(not v.stake("fiddler", 80) and not v.stake("captain", 10) and v.stake("fiddler", 50) and v.res.gold == 50, "you can't bet more than allowed"); var g := v.played_roofs("fiddler", 50, true); ok(g.first and v.acorns == 4 and v.res.gold == 150, "the first win brings three acorns more"); v.stake("fiddler", 50); g = v.played_roofs("fiddler", 50, false); ok(v.acorns == 4 and v.res.gold == 100 and v.games.fiddler == [2, 1], "you lose gold, never acorns")
	ok(v.take_shelf(0) and v.acorns == 0 and v.own.gnome == 1 and not v.take_shelf(0), "the shelf takes acorns"); v.acorns = 9; ok(v.take_shelf(9) and not v.take_shelf(9) and v.may_paint(5) and not v.may_paint(6), "a roof colour is yours for ever"); ok(v.my_helpers() == ["stonecutter"], "helpers come from your buildings: %s" % [v.my_helpers()]); u = Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()) and u.acorns == 1 and "rose" in u.skins, "acorns are saved")
func wonders() -> void: # three steps, one every day, out of the safe
	var v := Village.new(7); var got := []; v.done = Defs.GOALS.map(func(g): return g.id).filter(func(k): return k != "wonder"); v.wondered.connect(func(k): got.append(k)); v.starfall.connect(func(k, _n): got.append(k)); v.rank = 2; v.pop = 100
	for g in v.res: v.res[g] = 300000.0
	for w in v.folk: v.folk[w].step = 3
	ok(v.dreams().is_empty() and v.why_not("elder") != "", "a Town can't build wonders"); v.rank = 3; ok(v.why_not("elder").contains("amber"), "first the journeys: " + v.why_not("elder")); for w in v.treasure: v.treasure[w] = 16
	ok(v.dreams().size() == 3, "a City can dream of three")
	for k in Defs.WONDERS:
		ok(v.why_not(k).begins_with("The savings"), k + ": the safe pays"); var gold: float = v.res.gold; var need: Dictionary = v.to_give(k); ok(need.gold > 0, "you can help"); v.give(k); ok(v.res.gold < gold and v.to_give(k).is_empty() and v.why_not(k) == "", k + ": your own gold goes in"); var o := v.put(find(v, k)); ok(not o.is_empty() and o.lv == 1 and v.why_not(k) != "", k + " begins"); if o.is_empty(): continue
		ok(v.pairs(o).is_empty() and v.stat(o, "joy") == 0, k + " does nothing yet"); v.give(k); ok(not v.grow_wonder(k), "the builders sleep first")
		for i in 2: v.played += 600; ok(v.grow_wonder(k) and o.lv == i + 2, "%s step %d: %s" % [k, i + 2, v.why_no_wonder(k)]); v.give(k)
		ok(v.wonder(k) and got.has(k) and not v.grow_wonder(k), k + " is finished"); for q in v.safe: ok(v.safe[q] >= 0, "the safe is never empty twice")
	ok("wonder" in v.done and v.dreams().is_empty(), "nothing left to dream of"); var h := v.place("house", 3, 3); if not h.is_empty(): ok(v.near(h, "well"), "water for every home")
	ok(v.joy_parts().any(func(p): return p[0].begins_with("The Elder")), "the tree blooms"); ok(v.trip_time("fiddler", "forest") == Defs.FOLKS.forest.time * .5, "boats are faster"); v.clock = .05; var n := got.size(); v._stars(); v._stars(); ok(got.size() == n + 1, "one star every night"); v.played += 600; v._stars(); ok(got.size() == n + 2, "and one more the next")
	var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()) and u.wonder("elder"), "wonders are saved")
func fair() -> void: # decorations, wide roads, a festival and the merchant
	var v := Village.new(42); var got := []; v.widened.connect(func(k): got.append("lane%d" % k)); v.feasted.connect(func(k, n, prize, gold): got.append([k, n, prize, gold > 0])); v.merchant.connect(func(on): got.append("shop" if on else "gone")); v.bought.connect(func(what, _t): got.append(what))
	for g in v.res: v.res[g] = 5000.0
	var c := Vector2i(int(v.land.start.x + Defs.MID), int(v.land.start.y + Defs.MID)); var row := func(y: int, a: int, b: int): v.build_roads(range(a, b).map(func(i): return c + Vector2i(i, y)))
	row.call(0, -4, 5); ok(v.lane(c.x, c.y) == 0 and got.is_empty(), "one tile wide is a path"); row.call(1, -4, 0); ok(v.lane(c.x - 2, c.y) == 1 and v.lane(c.x + 3, c.y) == 0 and got == ["lane1"], "two wide is a main street"); row.call(2, -4, 0); ok(v.lane(c.x - 2, c.y + 1) == 2 and got == ["lane1", "lane2"], "three wide is a square"); var sq := v.square_at(c + Vector2i(-3, 1)); ok(sq.size() == 12, "the square has %d tiles" % sq.size()); ok(v.square_at(c + Vector2i(3, 0)).is_empty(), "a path is no square")
	ok("wide" in v.done and not "house" in v.done and v.goal != 14, "goals count in any order"); var gold: float = v.res.gold; var d := v.put_deco({"type": "pot", "x": c.x - 49.6, "z": c.y - 46.3, "rot": .3}); ok(not d.is_empty() and v.res.gold == gold - 15, "a flower pot costs 15 gold"); ok(v.deco_price("pot").gold == 16, "the next one costs a little more"); ok(v.put_deco({"type": "pot", "x": d.x + .02, "z": d.z, "rot": 0.0}).is_empty(), "not two in one place"); ok(v.put_deco({"type": "fox", "x": d.x + 1, "z": d.z, "rot": 0.0}).is_empty(), "no fox without a merchant"); v.take_deco(d.id); ok(v.res.gold == gold and v.deco.is_empty(), "you always get everything back")
	var wet := Vector2.ZERO
	for i in Defs.MAP * Defs.MAP: if v.land.water[i] and v.land.at(v.land.d, i % Defs.MAP - Defs.MID + .5, i / Defs.MAP - Defs.MID + .5) < -.1: wet = Vector2(i % Defs.MAP - Defs.MID + .5, i / Defs.MAP - Defs.MID + .5)
	ok(not v.deco_fits({"x": wet.x, "z": wet.y, "type": "pot"}), "not in the water"); var j0: int = v.joy_parts()[1][1]; var l := Defs.DECO.keys().filter(func(k): return not Defs.DECO[k].has("rare")); ok(v.stars(sq) == 1, "a bare square has one star")
	for i in 9: v.put_deco({"type": l[i], "x": c.x - 51.5 + i * .4, "z": c.y - 46.2, "rot": 0.0})
	v.pop = 40; ok(v.stars(sq) == 3, "nine different things make three stars"); ok(v.joy_parts()[1][1] >= mini(j0, 40), "and people like it"); ok(v.why_no_feast("dance") != "", "first the hall"); v.rank = 1; v.clock = .4; ok(not v.plan_feast("dance", c + Vector2i(4, 0)) and v.plan_feast("dance", sq[0]) and v.why_no_feast("dance") != "", "a festival is planned, only one, only on a square"); v.tick(); ok(not v.feast.on, "it waits for the evening"); v.clock = .7; v.tick(); ok(v.feast.on, "in the evening it starts")
	var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), "it is saved, with everything around it" + _diff(v, u)); ok(u.deco.size() == 9 and u.lane(c.x - 2, c.y + 1) == 2, "decorations and squares come back"); v.clock = .91; v.tick(); ok(v.feast.is_empty() and v.own.get("maypole", 0) == 1 and ["dance", 3, "maypole", true] in got, "three stars bring a maypole: %s" % [got]); ok(v.why_no_feast("lanterns") != "", "a day of rest"); v.played += 700; ok(v.why_no_feast("lanterns") == "", "and then again"); ok(not v.put_deco({"type": "maypole", "x": c.x - 50.0, "z": c.y - 47.0, "rot": 0.0}).is_empty() and v.own.maypole == 0, "the maypole can stand anywhere")
	var from := [c + Vector2i(-4, 1)]; ok(not v.path(from, [c + Vector2i(-1, 1)]).is_empty() and not Vector2i(floori(c.x - 50.0 + Defs.MID), floori(c.y - 47.0 + Defs.MID)) in v.path(from, [c + Vector2i(-1, 1)]).slice(1, -1), "people walk around it")
	v.put(find(v, "port")); v.build_roads(Village.around(v.ground(v.the("port"))).filter(func(q): return not v.is_water(q.x, q.y))); v.clock = .23; v.tick(); ok(got.has("shop") and v.shop.offers.size() == 4, "the merchant comes in the morning"); var kinds: Array = v.shop.offers.map(func(o): return o.what); ok(kinds.has("box") and kinds.size() == 4 and kinds[0] != kinds[1], "three rare things and a box: %s" % [kinds]); ok(v.buy(0) and not v.buy(0) and v.own[kinds[0]] == 1, "you can buy each thing once"); ok(v.buy(3), "and the box"); v.res.gold = 1.0; ok(not v.buy(1), "not without gold")
	u = Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), "the shop is saved " + _diff(v, u)); v.clock = .61; v.tick(); ok(v.shop.is_empty() and got.has("gone"), "in the afternoon she leaves")
	for i in range(2, 15): var w := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); w.last_shop = -9999.0; w.played += i * 77; w.clock = .23; w.res.gold = 999.0; w.tick(); ok(w.shop.offers.size() == 4 and w.buy(3), "every box has something in it")
func rescue() -> void: # far too many workshops and hardly any homes: there must always be a way out
	var v := Village.new(7); v.rank = 2; v.done = Defs.GOALS.map(func(g): return g.id)
	for g in v.res: v.res[g] = 9000.0
	var c := Vector2i(int(v.land.start.x + Defs.MID), int(v.land.start.y + Defs.MID))
	for y in [-6, -2, 2, 6]: v.build_roads(range(-9, 10).map(func(i): return c + Vector2i(i, y)))
	for k in ["house", "house", "house", "house", "house", "veg", "veg", "market", "market", "tavern", "tavern", "quarry", "quarry", "sawmill", "bakery", "bakery", "windmill", "tavern", "tavern", "tavern", "tavern", "market", "market", "market", "bakery", "bakery"]: v.put(find(v, k))
	for i in 40: v.tick()
	v.res.gold = 0.0; var most := 0.0
	for i in 12 * 25: v.tick(); most = maxf(most, v.res.gold)
	ok(v.running() > v.taxes(), "this village can't pay its wages"); ok(most >= 55, "and still gets out of it: %d gold" % most)
func efforts() -> void: # every new building can be earned on every map, by hand, and nothing gets stuck
	for s in [3, 7, 42, 501, 777, 1234, 99999]:
		var v := Village.new(s); v.begin(); var got := []; v.opens.connect(func(l): got.append_array(l)); v.phase = 4; v.rank = 1; v.pop = 60; var same := func(at: String): ok(JSON.stringify(Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))).pack()) == JSON.stringify(v.pack()), "map %d: %s is saved" % [s, at])
		for t in ["house", "house"]: v.put(find(v, t))
		for t in Defs.OPENS.keys().filter(func(k): return Efforts.ALL.has(k)): # one after the other, as they open
			for q in Defs.OPENS: if q != t and not Efforts.ALL.has(q) and v.near_open(q): v.open[q] = true
			var before: String = Defs.OPENS[t][0]; for g in v.res: v.res[g] = 150.0
			if v.phase == 9: v.rank = 4; for g in v.res: v.res[g] = 99999.0
			if Defs.B.has(before): v.open[before] = true
			if Defs.B.has(before) and v.count(before, false) == 0: v.put(find(v, before))
			v.phase = Defs.B[t].get("phase", 4)
			if t == "floor": big_house(v)
			if t in ["dock", "aqueduct"]: # only a kingdom has canals
				for g in v.res: v.res[g] = 9000.0
				var c := v.land.start + Vector2(Defs.MID, Defs.MID); for y in range(-14, 15): if v.dug.size() < 24: Canals.build(v, range(-8, 9).map(func(i): return Vector2i(int(c.x) + i, int(c.y) + y)))
			for g in v.res: v.res[g] = 0.0
			v._after(); ok(Efforts.open(v, t) and not v.opened(t) and v.why_not(t).begins_with("First: "), "map %d: %s asks for something: %s" % [s, t, v.why_not(t)]); if not Efforts.open(v, t): continue
			var e: Dictionary = Efforts.ALL[t]; var q: Dictionary = v.tasks[t]; same.call(t)
			match e.kind:
				"spots":
					ok(q.spots.size() == e.n, "map %d: %d places for %s, wanted %d" % [s, q.spots.size(), t, e.n])
					if e.has("pay"): ok(not Efforts.hit(v, t, 0), t + " needs something first"); v.res.merge({"wood": 20.0, "planks": float(e.pay.get("planks", 20))}, true); for g in e.pay: v.res[g] = maxf(v.res[g], 9999.0 if v.phase == 9 else v.res[g])
					if e.at in ["rock", "tree"]: v.bld[q.spots[0][1] * Defs.MAP + q.spots[0][0]] = 999; var was: Array = q.spots[0].duplicate(); v._after(); ok(q.spots.size() == e.n and not was in q.spots, t + ": another place when something was built there"); v.bld[was[1] * Defs.MAP + was[0]] = 0
					var gold: float = v.res.wood + v.res.stone; for i in q.spots.size(): for k in e.hits: ok(Efforts.hit(v, t, i), "%s: hit %d %d" % [t, i, k])
					ok(not e.has("gift") or v.res.wood + v.res.stone == gold + e.n * e.gift.values()[0], t + ": you keep what you get")
				"give": ok(not Efforts.give(v, t), "nothing to give"); v.res[e.cost.keys()[0]] = 500.0; ok(Efforts.give(v, t), "given")
				"seek":
					var bad_ := 0; for y in Defs.MAP: for x in Defs.MAP: if bad_ < 3 and Efforts._free(v, x, y) and Efforts.field(v, t, x, y) < Efforts.enough(v, t): bad_ += int(Efforts.seek(v, t, x, y) != "")
					ok(bad_ == 3 and q.n == 0, "a bad place does not count")
					for i in e.n: var h := Efforts.hint(v, t, Defs.MID, Defs.MID); ok(h.is_finite() and Efforts.seek(v, t, int(h.x), int(h.y)) == "", "map %d: %s place %d" % [s, t, i]); if i == 0: same.call(t + " in between"); ok(Efforts.seek(v, t, int(h.x), int(h.y)).begins_with("Too close"), "not twice at the same place")
				"fill": v.res.wood = 9999.0; v.tick()
				"goods": for g in ["wood", "stone", "food", "planks"]: v.res[g] = 60.0
				"evening": v.clock = .67; for i in 40: v.mood = 90.0; v.tick(); v.clock += .008
			v.tick(); v._after(); ok(v.opened(t) and t in got and not Efforts.open(v, t), "map %d: %s is earned (%s)" % [s, t, q])
		for i in Defs.MAP * Defs.MAP: ok(v.wind(i % Defs.MAP, i / Defs.MAP) >= 0 and v.wind(i % Defs.MAP, i / Defs.MAP) <= 1, "wind") if i % 97 == 0 else null
		for t in Efforts.GOOD:
			var top := 0.0; var low := 1.0
			for y in range(24, 71): for x in range(24, 71): var o := v.fresh(t, x, y); if v.fits(o) == "": var k := Efforts.bonus(v, o); top = maxf(top, k); low = minf(low, k)
			ok(low >= 0 and top <= Efforts.BONUS + .001 and top >= .15, "map %d: a good place for a %s gives up to %.2f, a bad one takes nothing" % [s, t, top])
	# a village from 0.7.4 opens, keeps what it had, and nothing in it counts as new
	var v := Village.new(42); v.begin(); v.phase = 1; for t in ["veg", "lumber", "well"]: v.open[t] = true
	var old: Dictionary = JSON.parse_string(JSON.stringify(v.pack())); old.v = 9; for k in ["tasks", "unseen", "known"]: old.erase(k)
	var u := Village.unpack(old); ok(u.opened("veg") and u.opened("well") and u.unseen.is_empty() and u.phase == 1, "a village from 0.7.4 opens")
	# no stone goes into the chest before you can make some, or nobody could ever build a well
	v = Village.new(42); v.begin(); v.phase = 1; ok(not v.chest_gap().has("stone") and v.chest_gap().has("gold"), "the stone for the first well is safe")
	# below 40 nobody new moves in, and nobody runs away either
	v = Village.new(42); v.pop = 20; v.mood = 30.0; v.res.food = 900.0; var H := {"room": 60}; v._slow_tick(H, 20.0); ok(v.pop == 20, "nobody new when people are sad"); v.mood = 50.0; v._slow_tick(H, 20.0); ok(v.pop > 20, "and then they come again")
func big_house(v: Village) -> void: # five by five, the first place that is free
	for g in v.res: v.res[g] = 99999.0
	for y in range(26, 66): for x in range(26, 66):
		var l := range(25).map(func(i): return Vector2i(x + i % 5, y + i / 5)); if Blocks.why_no_plan(v, l, 1) == "": Blocks.plan(v, l, 1); Blocks.work(v, 5000); return
func _diff(v: Village, u: Village) -> String: # which part of a saved village is not the same
	var a := v.pack(); var b := u.pack(); for k in a: if JSON.stringify(a[k]) != JSON.stringify(b[k]): return ": %s %s, %s" % [k, JSON.stringify(a[k]).left(160), JSON.stringify(b[k]).left(160)]
	return ""
func lands() -> void: # look, help, move in: all twelve pieces, on different maps
	for s in [3, 42, 777]:
		var v := Village.new(s); v.begin(); v.phase = 3; v.rank = 1; v.pop = 60; ok(v.fits(v.fresh("house", 10, 10)) != "" and not v.can_road(80, 80), "nobody builds under the clouds"); v.res.food = 900.0; ok(v.why_no_look(4).contains("Market Village"), "not before the Market Village: " + v.why_no_look(4)); v.phase = 7; var got := []; v.seen_land.connect(func(_i, k): got.append(k)); var paid := 0.0; var kinds := {}
		ok(not v.can_see(0) and v.can_see(1), "only beside your own land"); v.phase = 4; v.res.food = 900.0
		var n := 0
		while v.pieces() < 12 and n < 40:
			n += 1; var next_ := range(16).filter(func(i): return v.can_see(i)); if next_.is_empty(): break
			var i: int = next_[n % next_.size()]; v.res.food = 900.0; v.pop = 700 if v.phase == 7 else 60
			if v.pieces() == 1 and v.phase == 4: ok(v.why_no_look(i).contains("150 of them") and v.why_no_look(i).contains("Now it is 60"), "one piece first: " + v.why_no_look(i)); v.pop = 150; ok(v.reach() == 2, "then two"); var said := [0]; v.dared.connect(func(): said[0] += 1); v.phase = 7; v.pop = 700; v.tick(); v.tick(); ok(said[0] == 1, "the scout says so, once: %s" % [said]); v.pop = 700
			ok(v.look_at(i), "map %d: the scout goes to %d: %s" % [s, i, v.why_no_look(i)]); ok(not v.look_at(next_[0]), "one scout"); var u0 := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u0.pack()) == JSON.stringify(v.pack()), "saved while the scout is away" + _diff(v, u0))
			for q in 30: v.res.food = 900.0; v.pop = 700 if v.phase == 7 else 60; v.update(5)
			var k := v.kind_of(i); var t := "find_" + k; kinds[k] = true; ok(v.mine[i] == 1 and got[-1] == k and Efforts.open(v, t) and v.count(t, false) == 1, "map %d: %s behind the clouds" % [s, k]); if not Efforts.open(v, t): continue
			var at: Dictionary = v.the(t); ok(Land.piece(at.x, at.y) == i and Land.piece(at.x + 2, at.y + 2) == i and not v.active(at) and v.stat(at, "joy") == 0, k + " stands in its piece"); ok(v.fits(v.fresh("house", (i % 4) * 24 + 2, (i / 4) * 24 + 2)) != "", "you see it, but it is not yours"); ok(not v.move(at, v.fresh(t, at.x, at.y)) , k + " stays where it is")
			var e: Dictionary = Efforts.ALL[t]; var q: Dictionary = v.tasks[t]; for g in v.res: v.res[g] = 700.0
			match e.kind:
				"spots":
					ok(q.spots.size() == e.n, "map %d: %d places for %s" % [s, q.spots.size(), k]); for z in q.spots: ok(Land.piece(z[0], z[1]) == i, k + ": the work is on the new land")
					if e.get("night", false): v.clock = .3; ok(not Efforts.hit(v, t, 0), "only at night"); v.clock = .8
					for j in q.spots.size(): for h in e.hits: ok(Efforts.hit(v, t, j), "%s: hit %d %d %s" % [k, j, h, Efforts.why_not(v, t)])
				"give": ok(Efforts.give(v, t), "given")
				"song": for j in 3: Efforts.sung(v, t)
				"seek": for j in e.n: var h := Efforts.hint(v, t, at.x, at.y); ok(h.is_finite() and Land.piece(int(h.x), int(h.y)) == i and Efforts.seek(v, t, int(h.x), int(h.y)) == "", "map %d: %s place %d %s" % [s, k, j, h])
				"evening": v.clock = .67; for j in 40: v.mood = 80.0; v.tick(); v.clock += .008
			v.tick(); v._after(); ok(v.mine[i] == 2, "map %d: %s is grateful, %s" % [s, k, q]); v.res.gold = 0.0; ok(not v.move_in(i), "not for nothing"); var c := v.land_cost(); for g in c: v.res[g] = float(c[g])
			paid += c.gold; var joy := []; for h in [.15, .4, .8]: v.clock = h; joy.append(v.smiles())
			ok(v.move_in(i) and v.mine[i] == 3 and v.res.gold <= 2201 and v.active(at), "map %d: %s is yours" % [s, k]); var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), k + " is saved" + _diff(v, u))
			for j in 3: # the card keeps its promise, in a village of any size
				var f: Dictionary = Defs.B[t]; v.clock = [.15, .4, .8][j]; var more: int = v.smiles() - joy[j]; var said_ := int(v.gift_of(k).get_slice("happiness +", 1)) if f.gives.contains("happiness") else 0; ok(more == (said_ if f.has("smile") or f.has(["morn", "", "eve"][j]) else 0), "%s promises %s, gives %d" % [k, f.gives, more]); ok(v.smiles() == 0 or v.joy_parts().any(func(q): return q[0] == "The places behind the clouds" and q[1] == v.smiles()), "and you can read it under the heart")
			var house := v.fresh("house", (i % 4) * 24 + 2, (i / 4) * 24 + 2); ok(v.fits(house) == "" or v.is_water(house.x, house.y) or v.bld[house.y * Defs.MAP + house.x] > 0, "now you can build there: " + v.fits(house))
		ok(v.pieces() == 12 and kinds.size() == 12, "map %d: all twelve, %d" % [s, v.pieces()]); v._after(); ok("lands" in v.done and "look" in v.done and "land" in v.done, "and the goals count"); print("twelve pieces cost %d gold" % paid) if s == 42 else null
		var food: float = v.made.food; v.b = v.b.duplicate(); v.tick(); var was := [v.made.food, v.made.gold]; v.pop = 0; v.tick(); var few: float = v.made.food; v.pop = 250; var tells := v.gift_of("orchard"); v.tick(); ok(absf(v.made.food - few * 2) < 1 and tells.contains("Now 52 food"), "they grow with the village: %d, %d, %s" % [few, v.made.food, tells]); ok(was[0] >= 46 and was[1] >= 16, "honey and apples: %d food, %d gold" % [v.made.food, v.made.gold])
	# an old village keeps every tile where it was
	var o := Village.new(42, true); var cx := int(o.land.start.x + Defs.MID); var cy := int(o.land.start.y + Defs.MID); for g in o.res: o.res[g] = 900.0
	o.build_roads(range(-4, 5).map(func(i): return Vector2i(cx + i, cy))); var h := o.place("house", cx - 2, cy - 1); var d: Dictionary = JSON.parse_string(JSON.stringify(o.pack())); d.v = 10; for k in ["mine", "scout", "old"]: d.erase(k)
	for k in ["road", "bare"]: var a: PackedByteArray = o.get(k); var small := PackedByteArray(); for y in 48: small.append_array(a.slice((y + 24) * Defs.MAP + 24, (y + 24) * Defs.MAP + 72)); d[k] = Marshalls.raw_to_base64(small)
	for q in d.b: q.x -= 24; q.y -= 24
	var u := Village.unpack(d); ok(u.b[h.id].x == h.x and u.b[h.id].y == h.y and u.road == o.road and u.bare == o.bare and u.land.old and u.on_road(u.b[h.id]) and u.land.water == o.land.water, "a village from before 0.8 stands exactly where it stood")
func town() -> void: # the hall grows, the boat comes home, and strangers become friends
	var v := Village.new(42); var got := []; v.ranked.connect(func(r): got.append(r)); v.friends.connect(func(_w, s): got.append("friend%d" % s)); v.praised.connect(func(_l, good): got.append(good))
	for g in v.res: v.res[g] = 9999.0
	ok(v.why_not("hall") != "" and v.why_not("port") != "", "no hall before the chest is full"); v.safe.gold = 460.0; v.safe.wood = 190.0; v.safe.stone = 100.0; var c := v.land.start; v.build_roads(range(-9, 10).map(func(i): return Vector2i(int(c.x + Defs.MID) + i, int(c.y + Defs.MID))))
	var h := v.put(find(v, "hall")); ok(not h.is_empty() and v.rank == 1 and v.safe.gold < 90 and v.safe.wood < 60 and got == [1], "the chest pays for the Village Hall, and the village has a rank"); ok(v.why_not("hall") != "", "only one hall"); ok(v.pairs(h).is_empty(), "a hall never joins")
	ok(not v.grow_hall(), "it does not grow for nothing"); v.safe.gold = 50000.0; v.safe.wood = 5000.0; v.safe.stone = 5000.0; v.safe.planks = 5000.0; ok(not v.grow_hall(), "gold alone is not enough"); v.book = {"inn": 2, "farmstead": 2}; ok(v.grow_hall() and v.rank == 2 and h.lv == 2 and v.name_of(h) == "Town Hall", "with two recipes it becomes a Town Hall")
	ok(v.set_law("fair", true) and v.set_law("crafts", true) and not v.set_law("fields", true) and v.set_law("fair", false) and v.laws == ["crafts"], "a Town has two laws")
	var p := find(v, "port"); ok(not p.is_empty() and v.docked(p), "there is a place for a port"); v.put(p); var road_to := Village.around(v.ground(v.the("port"))); v.build_roads(road_to.filter(func(q): return not v.is_water(q.x, q.y))); ok(v.why_no_trip("fiddler", ["bread"]) != "" and v.send("fiddler", ["bread", "lantern"]) and not v.send("fisher", ["bread", "lantern"]), "one boat, two things to pack")
	v.pop = 6; v.place("house", h.x, h.y + 4)
	for i in 120: v.update(5); v.res.food = 999.0
	ok(v.trips == 1 and v.friend == 1 and v.likes.size() == 2 and v.tales.size() == 1, "the boat finds the river people, %s" % [v.likes])
	for day in 4:
		v.clock = .64; for i in 60: v.update(5); v.res.food = 999.0; v.pop = maxi(v.pop, 4)
		if day == 0:
			ok(got.has(false) and v.friend == 1, "the first guest only finds things to wish for"); _some("bench", v.the("port"), 7, false, v); _some("garden", v.the("port"), 3, false, v); _some("fishing", v.the("port"), 1, false, v)
			for q in v.b.values(): if q.type == "fishing": v.build_roads(Village.around(v.ground(q)).filter(func(t): return not v.is_water(t.x, t.y)))
		if v.friend == 2: break
	ok(v.friend == 2 and got.has(true) and got.has("friend2"), "they become friends: %s" % [v.likes]); ok(v.why_not("teahouse") != "" and v.why_not("embassy") == "", "they ask for a home"); var e := v.put(find(v, "embassy")); ok(not e.is_empty() and v.friend == 3 and v.why_not("teahouse") == "", "and bring their buildings"); v.build_roads(Village.around(v.ground(e)).filter(func(t): return not v.is_water(t.x, t.y)))
	v.res.stone = 500.0; v.set_keep("stone", 400); v.set_keep("wood", -1); var wood: float = v.res.wood; var gold: float = v.res.gold; v.tick(); ok(v.res.stone < 500 and v.sold.has("stone") and v.res.gold > gold - 60 and not v.sold.has("wood"), "they buy what is above what you keep")
	for i in 60: v.tick()
	ok(v.res.stone >= 400 and v.res.wood >= wood, "and never more than that, %s" % v.res.stone); var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), "all of it is saved")
	var small := 0
	for s in [1, 2, 3, 4, 5, 6, 7, 8]:
		var m := Village.new(s); m.rank = 1; m.friend = 2
		for g in m.res: m.res[g] = 999.0
		if find(m, "port").is_empty() or find(m, "embassy").is_empty(): small += 1
	ok(small == 0, "every map has a place for a port and an embassy, %d have none" % small)
func _some(t: String, by: Dictionary, n: int, corner: bool, v: Village) -> void: # n of them, as close to this one as they can stand
	for i in n:
		var top := 99.0; var best := {}
		for y in range(maxi(0, by.y - 9), mini(47, by.y + 10)):
			for x in range(maxi(0, by.x - 9), mini(47, by.x + 10)):
				var o := v.fresh(t, x, y)
				if corner: o.shape = "corner"; o.w = 2; o.d = 2; o.garden = true
				var d := Vector2(x - by.x, y - by.y).length()
				if d < top and v.fits(o) == "": top = d; best = o
		if not best.is_empty(): v.put(best)
func find(v: Village, t: String, near_house := false) -> Dictionary: # a free place beside a road, near the start
	var c := Vector2i(int(v.land.start.x + Defs.MID), int(v.land.start.y + Defs.MID)); var top := 1e9; var best := {}; var f: Dictionary = Defs.B[t]
	for y in Defs.MAP:
		for x in Defs.MAP:
			if v.bld[y * Defs.MAP + x] or v.road[y * Defs.MAP + x] or v.is_water(x, y): continue
			var q: float = Vector2(x - c.x, y - c.y).length(); if q > top: continue
			var o := v.fresh(t, x, y)
			if f.get("dock", false):
				for i in 4:
					if v.fits(o) != "": o = v.fresh(t, x, y, i)
			if v.fits(o) != "": continue
			if near_house and v.mates(o).is_empty(): continue
			if f.road and not v.on_road(o) and not near_house: q += 60
			if q < top: top = q; best = o
	return best
func _least(v: Village) -> String: # where the treasures for the wonders are missing most
	var least := 999; var to := "river"
	for w in Defs.WONDERS:
		var q: String = Defs.B[w].folk; var n: int = v.treasure[q]
		for i in v.the(w).get("lv", 0): n += Defs.TREASURE[i]
		if n < least: least = n; to = q
	return to
func lead(v: Village, o: Dictionary, to: Vector2i) -> void: # a way to it, as a player would draw it
	if v.on_road(o): return
	var way := AStarGrid2D.new(); way.region = Rect2i(0, 0, Defs.MAP, Defs.MAP); way.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER; way.update(); var best := []
	for t in Defs.MAP * Defs.MAP: if v.bld[t]: way.set_point_solid(Vector2i(t % Defs.MAP, t / Defs.MAP))
	for t in Village.around(v.ground(o)):
		if not v.can_road(t.x, t.y) or v.is_water(t.x, t.y): continue
		var l := way.get_id_path(t, to)
		if not l.is_empty() and (best.is_empty() or l.size() < best.size()): best = l
	v.build_roads(best)
static func effort(v: Village, t: String) -> bool: # one move towards a new building
	var e: Dictionary = Efforts.ALL[t]; var q: Dictionary = v.tasks[t]
	if e.kind == "give": return Efforts.give(v, t)
	if e.kind == "seek":
		var x := randi() % 48 + 24; var y := randi() % 48 + 24
		if t.begins_with("find_"): var f_: Array = v.land.finds[t.substr(5)]; x = (f_[0] % 4) * 24 + randi() % 24; y = (f_[0] / 4) * 24 + randi() % 24
		if randf() < .35:
			var h := Efforts.hint(v, t, x, y)
			if h.is_finite(): x = int(h.x); y = int(h.y)
		Efforts.seek(v, t, x, y); return true
	if e.kind == "spots":
		for i in q.spots.size():
			if q.spots[i][2] >= e.hits: continue
			var any := false
			for k in e.hits: any = Efforts.hit(v, t, i) or any
			return any
	return false
func play(s: int) -> void: # an ordinary player: builds what is missing, every few seconds
	var v := Village.new(s); var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); var log := []; var grew := [0]; v.grew.connect(func(_o): grew[0] += 1); v.phased.connect(func(p): log.append("%s after %d min" % [Defs.PHASES[p].name, v.played / 60])); v.begin()
	v.build_roads(range(-5, 6).map(func(i): return Vector2i(cx + i, cy)))
	var hours := float(OS.get_environment("HOURS")) if OS.has_environment("HOURS") else 1.0; var met := {}; var least := 100; var shares := []; v.friends.connect(func(w, q): met[w + str(q)] = int(v.played / 60)); v.wondered.connect(func(k): met[k] = int(v.played / 60)); v.landed_boat.connect(func(t): met[t.to] = met.get(t.to, int(v.played / 60)))
	for i in int(hours * 720):
		v.update(5)
		if hours <= 1 or i % 12 == 0: sound(v, "%d s" % (i * 5))
		if hours > 1 and i > 720 and i % 4: continue
		var H := v.homes(); var want := ""; var n := func(t): return v.count(t, false)
		var row := [["house", 2], ["veg", 1], ["lumber", 1], ["house", 5], ["well", 1], ["quarry", 1], ["house", 8], ["fishing", 1], ["veg", 2], ["garden", 2], ["house", 12], ["sawmill", 1], ["farm", 1], ["windmill", 1], ["bakery", 1], ["market", 1], ["garden", 4], ["well", 2], ["tavern", 1], ["barn", 1], ["bench", 6], ["garden", 8]]
		if v.phase >= 2 and v.rank == 0: row = row.slice(0, 7)
		for q in row: if n.call(q[0]) < q[1] and Defs.B[q[0]].rank <= v.rank and v.opened(q[0]): want = q[0]; break
		for q in ["hall", "port", "embassy", "teahouse", "boatbuilder", "embassy_forest", "greenhouse", "beekeeper", "embassy_mountain", "smithy", "bathhouse", "elder", "moonfountain", "startower"]:
			if v.count(q, false) > 0 or v.why_not(q) != "" or (q != "hall" and i % 8): continue
			var p := find(v, q)
			if p.is_empty(): continue
			var there := v.put(p); ok(not there.is_empty(), "placing a " + q); lead(v, there, Vector2i(cx, cy))
		if i % 2: for t in v.tasks: if Efforts.open(v, t) and effort(v, t): break
		if v.phase < 7 and i % 12 == 0 and Defs.PHASES[v.phase + 1].need.all(func(q): return not Defs.B.has(q[0]) or q[0] == "hall" or v.count(q[0], false) > 0) and v.res.gold > [30, 60, 90, 200, 400, 600, 600][v.phase]: v.fill_chest(1.0 if v.rank == 0 else .5) # first of all the next step, like the goal says
		if v.worn() > .5: v.look_after()
		if v.why_no_hall() == "" and not v.the("hall").is_empty(): v.grow_hall()
		if v.trip.is_empty() and i % 24 == 0:
			var to: String = _least(v) if v.rank >= 2 and v.folk.mountain.step >= 2 else ("river" if v.folk.river.step < 2 else ("mountain" if v.open_to("mountain") and v.trips % 2 else "forest"))
			v.send(["fiddler", "children", "fisher"][v.trips % 3], ["bread", "lantern" if to == "river" else "flowers"] if v.res.bread > 10 else ["flowers", "lantern"], to)
		if i % 9 == 0: v.answer(i % 2)
		for w in Defs.WONDERS: if not v.the(w).is_empty(): v.grow_wonder(w)
		if i % 60 == 0 and v.rank >= 3: for w in v.dreams(): if v.res.gold > 1500: v.give(w); break
		if i > 150 and v.rank >= 1 and v.opened("port") and v.the("port").is_empty() and v.res.gold < 90: continue # saving for the port
		var must := ""
		if v.phase < 7: for q in Defs.PHASES[v.phase + 1].need: if must == "" and Defs.B.has(q[0]) and q[0] != "hall" and v.opened(q[0]) and n.call(q[0]) == 0 and v.pop > 3: must = q[0]
		if must != "" and v.why_not(must).begins_with("You need") and v.missing(v.price(must)).contains("gold"): continue # saving for what the next step needs
		if must != "": want = must
		elif v.made.food < v.pop * 1.2 + 4 and n.call("house") > 3: want = "veg"
		elif want == "" and v.jobs() > v.pop: want = "house"
		elif want == "" and Defs.RES.any(func(k): return k in ["wood", "stone", "planks"] and v.full.has(k)) and i % 6 == 0: want = "barn"
		elif want == "": want = ["house", "house", "garden", "lumber", "quarry", "bakery", "house", "sawmill", "farm", "windmill", "well", "market"][i % 12]; if v.busy() < 1 and i % 2: want = ["veg", "lumber", "quarry", "bakery", "sawmill", "market"][i / 2 % 6]
		if not v.opened(want) or Defs.B[want].rank > v.rank: want = "house"
		if v.phase < 7 and must == "" and i % 8: # enough people for the next step: now it is time to save
			var folk_: int = Defs.PHASES[v.phase + 1].need.reduce(func(a, q): return q[1] if q[0] == "pop" else a, 0); if v.pop >= folk_ * 1.15 and v.busy() >= .9 and v.happy >= Defs.PHASES[v.phase + 1].get("happy", 0): continue
		if i % 40 == 0: var r := 3 + i / 40; for k in range(-r - 3, r + 4): v.build_roads([Vector2i(cx - 5 + (i / 40 % 3) * 5, cy + k), Vector2i(cx + k, cy + (4 if i / 40 % 2 else -4))])
		var short := v.why_not(want) # what is missing to build it? A player would get more of that first
		for q in [["planks", "sawmill"], ["stone", "quarry"], ["wood", "lumber"]]: if short.begins_with("You need") and short.contains(q[0]) and v.res.gold > 60 and v.jobs() < v.pop + 6 and Defs.B[q[1]].rank <= v.rank and v.opened(q[1]) and not v.full.has(q[0]) and v.made[q[0]] < 260: want = q[1]
		if v.why_not(want) == "":
			var p := find(v, want, want == "house" and i % 3 != 0)
			if p.is_empty(): p = find(v, want)
			if not p.is_empty(): var m := v.mates(p); ok(not (v.put(p) if m.is_empty() else v.join(p, m[0], i)).is_empty(), "placing a " + want)
		for o in v.b.values(): if o.type == "house" and Homes.squares(o.shape) > 1 and v.why_no_story(o) == "" and v.homes().room < v.pop + 14: v.add_story(o); break
		if i % 6 == 0: for o in v.b.values(): if o.type == "house" and v.plant_garden(o): break
		if i % 24 == 0 and v.worn() > .45: v.look_after()
		if i > 200 and i % 30 == 0: least = mini(least, v.happy); shares.append(roundi(v.busy() * 100))
		if v.has_book() and i % 60 == 24: # a page of the book every five minutes, from the twelfth on
			for k in ["farmstead", "bakershouse", "millbakery", "townsquare", "piekitchen", "timberyard", "inn", "beergarden", "teagarden", "harbour", "goldenmill", "farmersmarket", "rosefountain", "nightmarket", "stonecutter", "forester", "orchidhouse", "gingerbread", "sculptor", "hotspringinn"]: if v.book.get(k, 0) < 2: v.book[k] = 2; v.into_safe(Defs.STORY_SAFE); break
		if i % 5 == 0: # tries to make something new out of what stands there
			var done := false
			for o in v.b.values():
				if done or o.type == "house" and i % 10: continue
				for q in v.pairs(o): if not done and v.book.get(q[0], 0) == 2 and not v.transform(o, q[0], q[1]).is_empty(): magic_n += 1; done = true
		if i % 120 == 119: log.append("%d min: %d people %d gold" % [v.played / 60, v.pop, v.res.gold])
		if i == 300: var w := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(w.pack()) == JSON.stringify(v.pack()), "a saved village comes back the same"); var o: Dictionary = v.b.values()[3]; var had: int = v.b.size(); v.remove(o); ok(v.b.size() == had - 1, "removing")
	print("village ", s, ": ", v.pop, " people, ", Defs.PHASES[v.phase].name, ", ", v.b.size(), " buildings, ", grew[0], " level ups, ", magic_n, " transformed so far, happy ", v.happy, " (never below ", least, "), families with work ", shares.slice(0, 40, 4), ", goals ", v.done.size(), "/", Defs.GOALS.size(), " | ", ", ".join(log)); print("   ", v.res, " safe ", v.safe, " friends ", v.folk.values().map(func(q): return [q.step, q.likes.size()]), " wonders ", Defs.WONDERS.keys().map(func(k): return v.the(k).get("lv", 0)), " trips ", v.trips, " in minute ", met, " sold ", v.sold); ok(v.rank >= 1 or hours < 1.25, "even without any plan it becomes a Village in 75 minutes (map %d)" % s)
