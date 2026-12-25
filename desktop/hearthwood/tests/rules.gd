extends SceneTree
# Plays the rules without pictures: godot --headless --path . -s tests/rules.gd
var bad := 0; var magic_n := 0
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
func _init() -> void:
	for s in [1, 2, 42, 77, 1234, 99999]:
		var t0 := Time.get_ticks_msec(); var v := Village.new(s); var wet := v.land.water.count(1) / float(Defs.MAP * Defs.MAP); var c := v.land.start; var tx := int(c.x + 24); var ty := int(c.y + 24); var dry := 0
		for y in range(-4, 5): for x in range(-4, 5): if not v.is_water(tx + x, ty + y): dry += 1
		print("land ", s, ": ", Time.get_ticks_msec() - t0, " ms, water ", roundi(wet * 100), "%, start ", tx, ",", ty, " dry ", dry, "/81, things ", v.land.things.size(), ", tufts ", v.land.tufts.size() / 4); ok(wet > .03 and wet < .25, "water on map %d" % s); ok(dry >= 70, "room to start on map %d" % s)
	shapes(); print("homes: ", "fine" if bad == 0 else "WRONG")
	for s in [42, 7, 501]: play(s)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func sound(v: Village, at: String) -> void: # things that must always be true
	for k in v.res: ok(v.res[k] >= -.001 and is_finite(v.res[k]), "%s is %s at %s" % [k, v.res[k], at])
	ok(v.pop >= 0 and v.pop <= maxi(4, v.homes().room), "people %d in %d places at %s" % [v.pop, v.homes().room, at]); var seen := 0
	for o in v.b.values(): for q in v.ground(o): seen += 1; ok(v.bld[q.y * 48 + q.x] == o.id and v.road[q.y * 48 + q.x] == 0 and not v.is_water(q.x, q.y), "%s stands right at %s" % [o.type, at])
	ok(seen == 48 * 48 - v.bld.count(0), "no ghosts on the map at " + at)
func shapes() -> void: # every shape in every turn: the squares fit together and can be found again
	var names := {}
	for k in Homes.NAMES:
		for t in 4:
			var l := Homes.cells(k, t); var z := Homes.size(k, t); var g := Homes.garden(k, t); names[k] = true; ok(Homes.find(l).has([k, t]), "%s %d is found again" % [k, t]); ok(g.is_empty() or l.size() + g.size() == z.x * z.y, "%s: home and garden fill the rectangle" % k); ok(not g.any(func(q): return q in l), "no garden inside " + k)
		for n in range(1, 5): ok(Homes.heights(k, n).max() == n, "%s has %d stories" % [k, n])
	ok(names.size() == 11 and Homes.garden("one", 0).is_empty() and Homes.garden("manor", 1).is_empty() and Homes.garden("line", 0).is_empty() and Homes.garden("corner", 2).size() == 1 and Homes.garden("zig", 1).size() == 2, "gardens only in corners")
	var v := Village.new(42)
	for k in v.res: v.res[k] = 9999.0
	var x := int(v.land.start.x + 24); var y := int(v.land.start.y + 24)
	var purse := func(): return v.res.wood * 1000 + v.res.gold
	var rich: float = purse.call()
	var a := v.place("house", x, y); var c := v.fresh("house", x + 1, y); ok(v.mates(c) == [[a.id]], "a house beside a house can join"); ok(v.b.size() == 1, "nothing happens before you confirm"); var h := v.join(c, [a.id]); ok(h.shape == "two" and v.b.size() == 1 and v.count("house", false) == 1, "two become one home")
	h = v.join(v.fresh("house", x, y + 1), [h.id]); ok(h.shape == "corner", "three in a corner"); ok(v.plant_garden(h) and h.garden and v.ground(h).size() == 4, "the garden fills the corner"); ok(v.fits(v.fresh("house", x + 1, y + 1)) != "", "nobody builds in the garden")
	h = v.join(v.fresh("house", x + 2, y), [h.id]); ok(Homes.squares(h.shape) == 4 and not h.garden, "four is a home, the old garden is paid back"); ok(v.mates(v.fresh("house", x + 3, y)).is_empty(), "five is too many"); v.remove(h); ok(absf(purse.call() - rich) < .01, "on the first day everything comes back"); ok(v.bld.count(0) == 48 * 48, "the land is empty again")
	a = v.place("house", x, y); var e := v.place("house", x + 2, y); ok(v.mates(v.fresh("house", x + 1, y)).size() == 3, "between two houses there are three choices"); h = v.join(v.fresh("house", x + 1, y), [a.id, e.id]); ok(h.shape == "line", "three in a row"); ok(not v.add_story(h), "no second story without a well"); v.place("well", x, y + 2); ok(v.add_story(h) and h.lv == 2 and v.room(h) == 12, "a second story"); ok(v.mates(v.fresh("house", x + 3, y)).is_empty(), "with stories nothing can be added"); ok(v.take_story(h) and v.mates(v.fresh("house", x + 3, y)).size() == 1, "without them it can")
	var t := v.turned(h); t.x = x; t.y = y - 4; ok(v.move(h, t) and h.w == 1 and h.d == 3, "a home turns as one piece"); v.played += 700; var w: float = v.res.wood; v.remove(h); ok(v.res.wood - w == 15, "after a day half comes back, got %s" % (v.res.wood - w))
	magic()
	var s := {"v": 1, "seed": 42, "road": Marshalls.raw_to_base64(v.road), "bare": Marshalls.raw_to_base64(v.bare), "b": [{"id": 1, "type": "cottage", "x": x, "y": y, "w": 2, "d": 1, "lv": 3, "var": 1}, {"id": 2, "type": "windmill", "x": x, "y": y + 2, "w": 2, "d": 1, "lv": 3, "var": 0}], "next": 3, "res": v.res, "pop": 9, "happy": 50, "rank": 1, "goal": 7, "upgrades": 0, "clock": .2, "played": 100, "rates": [{}, {}], "bread": true}
	var o := Village.unpack(JSON.parse_string(JSON.stringify(s))); ok(o.b[1].shape == "two" and o.b[1].lv == 3 and o.goal == 8 and o.bld.count(1) == 2, "a village from version 0.1 opens"); ok(o.b[2].lv == 1 and o.res.gold == v.res.gold + 230, "old upgrades are paid back")
func magic() -> void: # every recipe: it glows, its story can be finished, and the new building stands
	for k in Defs.RECIPES:
		var q: Dictionary = Defs.RECIPES[k]; var v := Village.new(42); v.rank = 3; v.pop = 20
		for g in v.res: v.res[g] = 9999.0
		var a := {}; var c := {}
		for y in range(2, 44):
			for x in range(2, 44):
				if not c.is_empty(): break
				var o := v.fresh(q.of[0], x, y); if v.fits(o) != "": continue
				a = v.put(o)
				for s in Village.around(v.ground(a)):
					var h := v.fresh(q.of[1], s.x, s.y); if v.fits(h) == "" and v.pairs(h) == [[k, a.id]] and not v.ways(h, k, a.id).is_empty(): c = h; break
				if c.is_empty(): v.remove(a)
		ok(not c.is_empty(), k + ": the pair glows and there is room"); if c.is_empty(): continue
		ok(v.transform(c, k, a.id).is_empty() and not v.book.has(k), k + ": nothing happens before you know it"); v.glow(k); ok(v.book[k] == 1, k + ": a shadow"); c = v.put(c)
		var one := _some.bind(v)
		match k:
			"inn":
				one.call("house", c, 3, false)
				for o in v.b.values(): if o.type == "house" and not o.id in [a.id, c.id]: o.lv = 2
			"farmstead":
				one.call("house", c, 2, true)
			"beergarden": one.call("bench", a, 2, false); one.call("garden", a, 2, false)
			"bakershouse": one.call("house", c, 3, false)
			"piekitchen": one.call("bench", a, 2, false)
			"timberyard":
				one.call("house", c, 1, false)
				for o in v.b.values(): if o.type == "house" and not o.id in [a.id, c.id]: o.lv = 3
			"townsquare": one.call("garden", c, 9, false)
		v.clock = .3
		for i in 3: v.tick()
		if q.when != "": ok(v.book[k] == 1, "%s waits for the %s" % [k, q.when])
		v.clock = {"morning": .05, "evening": .75, "": .3}[q.when]
		for i in 3: v.res.food = 999; v.pop = 20 if k != "townsquare" else 12; v.tick()
		ok(v.book[k] == 2, "%s: the story can be finished, %s" % [k, v.story(k)]); var w := v.worth(a); var w2 := v.worth(c); var l := v.ways(c, k, a.id); if l.is_empty(): l = v.ways(a, k, c.id)
		for o in v.b.values(): if o.id != a.id and o.id != c.id: v.remove(o) # room for the new one
		var before: int = v.b.size(); var n := v.transform(c, k, a.id); ok(not n.is_empty() and n.type == k and v.b.size() == before - 1, k + ": it is made"); if n.is_empty(): continue
		ok(v.ground(n).all(func(t): return v.bld[t.y * 48 + t.x] == n.id), k + " stands on its ground"); ok(v.pairs(n).is_empty() and v.mates(n).is_empty(), k + " never changes again"); ok(v.worth(n).get("gold", 0) == w.get("gold", 0) + w2.get("gold", 0), k + " is worth both"); for t in Defs.B[k].get("also", []): ok(v.count(t, false) >= 1, "%s still counts as %s" % [k, t])
		var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(u.pack()) == JSON.stringify(v.pack()), k + " is saved")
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
	var c := Vector2i(int(v.land.start.x + 24), int(v.land.start.y + 24)); var top := 1e9; var best := {}; var f: Dictionary = Defs.B[t]
	for y in 48:
		for x in 48:
			if v.bld[y * 48 + x] or v.road[y * 48 + x] or v.is_water(x, y): continue
			var q: float = Vector2(x - c.x, y - c.y).length(); if q > top: continue
			var o := v.fresh(t, x, y); if v.fits(o) != "": continue
			if near_house and v.mates(o).is_empty(): continue
			if f.road and not v.on_road(o) and not near_house: q += 60
			if q < top: top = q; best = o
	return best
func play(s: int) -> void: # an ordinary player: builds what is missing, every few seconds
	var v := Village.new(s); var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); var log := []; var grew := [0]; v.grew.connect(func(_o): grew[0] += 1); v.ranked.connect(func(r): log.append("%s after %d min" % [Defs.RANKS[r].name, v.played / 60]))
	v.build_roads(range(-5, 6).map(func(i): return Vector2i(cx + i, cy)))
	for i in 60 * 60 / 5:
		v.update(5); sound(v, "%d s" % (i * 5)); var H := v.homes(); var want := ""; var n := func(t): return v.count(t, false)
		var row := [["house", 2], ["veg", 1], ["lumber", 1], ["house", 5], ["well", 1], ["quarry", 1], ["house", 8], ["fishing", 1], ["veg", 2], ["garden", 2], ["house", 12], ["sawmill", 1], ["farm", 1], ["windmill", 1], ["bakery", 1], ["market", 1], ["garden", 4], ["well", 2], ["tavern", 1], ["bench", 3], ["garden", 8]]
		for q in row: if n.call(q[0]) < q[1] and Defs.B[q[0]].rank <= v.rank: want = q[0]; break
		if v.made.food < v.pop * 1.2 + 4 and n.call("house") > 3: want = "veg"
		elif want == "" and v.jobs() > v.pop: want = "house"
		elif want == "": want = ["house", "house", "garden", "lumber", "quarry", "bakery", "house", "sawmill", "farm", "windmill", "well", "market"][i % 12]
		if i % 40 == 0: var r := 3 + i / 40; for k in range(-r - 3, r + 4): v.build_roads([Vector2i(cx - 5 + (i / 40 % 3) * 5, cy + k), Vector2i(cx + k, cy + (4 if i / 40 % 2 else -4))])
		if v.why_not(want) == "":
			var p := find(v, want, want == "house" and i % 3 != 0)
			if p.is_empty(): p = find(v, want)
			if not p.is_empty(): var m := v.mates(p); ok(not (v.put(p) if m.is_empty() else v.join(p, m[0], i)).is_empty(), "placing a " + want)
		for o in v.b.values(): if o.type == "house" and Homes.squares(o.shape) > 1 and v.why_no_story(o) == "" and v.homes().room < v.pop + 14: v.add_story(o); break
		if i % 6 == 0: for o in v.b.values(): if o.type == "house" and v.plant_garden(o): break
		if i == 240 or i == 420: for k in Defs.RECIPES: if (i == 420) != (k in ["millbakery", "farmstead", "timberyard"]): v.book[k] = 2
		if i % 5 == 0: # tries to make something new out of what stands there
			var done := false
			for o in v.b.values():
				if done or o.type == "house" and i % 10: continue
				for q in v.pairs(o): if not done and v.book.get(q[0], 0) == 2 and not v.transform(o, q[0], q[1]).is_empty(): magic_n += 1; done = true
		if i % 120 == 119: log.append("%d min: %d people %d gold" % [v.played / 60, v.pop, v.res.gold])
		if i == 300: var w := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(w.pack()) == JSON.stringify(v.pack()), "a saved village comes back the same"); var o: Dictionary = v.b.values()[3]; var had: int = v.b.size(); v.remove(o); ok(v.b.size() == had - 1, "removing")
	print("village ", s, ": ", v.pop, " people, ", Defs.RANKS[v.rank].name, ", ", v.b.size(), " buildings, ", grew[0], " level ups, ", magic_n, " transformed so far, happy ", v.happy, ", goal ", v.goal, "/", Defs.GOALS.size(), " | ", ", ".join(log)); print("   ", v.res); ok(v.rank >= 2, "an hour is enough to become a Town (map %d)" % s)
