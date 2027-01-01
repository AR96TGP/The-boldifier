extends "res://tests/rules.gd"
# A player with a purpose does what the next step asks for, one thing every A seconds. LAZY=1 never looks after anything, BLIND=1 ignores good places, NEGLECT=60 forgets everything for an hour and then tries to recover.
func _init() -> void: pass
func _initialize() -> void:
	var e := func(k: String, d: float) -> float: return float(OS.get_environment(k)) if OS.has_environment(k) else d
	run(int(e.call("SEED", 42.0)), e.call("A", 10.0), e.call("HOURS", 4.0), e.call("LAZY", 0.0) > 0, e.call("BLIND", 0.0) > 0, e.call("NEGLECT", 0.0)); quit()
var H := []
func run(s: int, A: float, hours: float, lazy: bool, blind: bool, neglect: float) -> void:
	var goal_ := int(OS.get_environment("GOAL")) if OS.has_environment("GOAL") else 7; var v := Village.new(s); seed(s); v.begin()
	if OS.get_environment("KEEP") != "" and not OS.has_environment("FROM"): kept(v, OS.get_environment("KEEP"), "step0")
	if OS.has_environment("FROM"): v = Village.unpack(JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("FROM"))))
	if OS.has_environment("ON"): v.folk.river.step = 3 # ON=1: it goes on as it is, and the river people live here, because the robot never makes friends and the Empire needs a wonder
	elif OS.has_environment("FROM"): v.phase = 7; v.rank = 3; v.the("hall").lv = 3; v.played = 0.0; for k in v.safe: v.safe[k] = 0.0 # from a City on (tests/city.json)
	var cx := int(v.land.start.x + Defs.MID); var cy := int(v.land.start.y + Defs.MID); var out := []; var q := {"idle": 0, "acts": 0, "last": 0.0, "gap": 0.0, "t0": 0.0, "from": 0}; var opened := []; var given := []
	var new_ := func() -> void: q.gap = maxf(q.gap, v.played - q.last); q.last = v.played
	v.opens.connect(func(l): new_.call(); for t in l: opened.append("%s %d" % [t, v.played / 60])); v.friends.connect(func(_w, _s): new_.call()); v.seen_land.connect(func(_i, k): new_.call(); opened.append("LAND %s %d" % [k, v.played / 60])); v.won_land.connect(func(_i, _k): new_.call()); v.learned.connect(func(_k): new_.call())
	v.phased.connect(func(p):
		new_.call(); var h: Array = H.slice(q.from); out.append("%-14s %6.1f min (+%5.1f) %4d people %3d buildings, happy %d (lowest %d, average %d), land %d%% + %d pieces, house %s, waiting %d%%, longest quiet %.1f | %s" % [Defs.PHASES[p].name, v.played / 60, (v.played - q.t0) / 60, v.pop, v.b.size(), v.happy, h.min(), h.reduce(func(a, b): return a + b, 0) / h.size(), 100 - (v.bld.count(0) - v.road_count() - 6912) * 100 / 2304, v.pieces(), v.price("house"), q.idle * 100 / maxi(1, q.acts), q.gap / 60, ", ".join(opened)]); q.idle = 0; q.acts = 0; q.gap = 0.0; q.t0 = v.played; q.from = H.size(); opened.clear())
	v.build_roads(range(-6, 7).map(func(i): return Vector2i(cx + i, cy))); var clock := 0.0; var wide := 6; var seen_ := 0; H.append(v.happy); var low := 100; var back := -1.0
	var keep := OS.get_environment("KEEP"); var last_ := v.phase; if keep != "" and OS.has_environment("FROM") and not OS.has_environment("ON"): for k in v.treasure: v.treasure[k] = 9; v.folk[k].step = 3 # KEEP=folder: a saved village at every step, and one from just before it
	if OS.has_environment("LOTS"): Review.flip(v) # LOTS=1: with the unlimited switch of the review build
	var before := ""
	if keep != "" and OS.has_environment("FROM"): kept(v, keep, "city")
	while v.played < hours * 3600 and v.phase < goal_:
		if keep != "" and v.phase != last_: last_ = v.phase; kept(v, keep, "step%d" % v.phase); write(keep, "before%d" % v.phase, before); print("step %d after %d minutes" % [v.phase, v.played / 60])
		if keep != "" and int(v.played) % 60 < 5: before = JSON.stringify(v.pack())
		v.update(5); clock += 5; H.append(v.happy); var off := neglect > 0 and v.played > 1800 and v.played < 1800 + neglect * 60
		if neglect > 0 and v.played > 1800: low = mini(low, v.happy); if not off and back < 0 and v.happy >= 60: back = v.played - 1800 - neglect * 60; out.append("  after %d minutes of neglect (lowest %d) happiness is back at 60 after %.1f minutes, %d people" % [neglect, low, back / 60, v.pop])
		if v.has_book() and int(v.played) % 420 < 5 and v.phase < 9: for k in Defs.pages_in(v.phase): if v.book.get(k, 0) < 2: v.book[k] = 2; v.learned.emit(k); break
		if not v.the("port").is_empty() and v.trip.is_empty(): v.send("fiddler", ["flowers", "lantern"], "river")
		if not lazy and not off and v.worn() > .4: v.look_after()
		if not lazy and v.rank >= 1 and v.happy < Defs.PHASES[mini(9, v.phase + 1)].get("happy", 0): for l in ["hearths", "fair", "care"]: if not v.law(l) and v.set_law(l, true): break # a law can help, too
		if OS.has_environment("TRACE") and int(v.played) % 240 < 5: out.append("  min %d pop %d/%d gold %d wood %d stone %d food %d made %s chest %s jobs %d busy %.2f why quarry %s" % [v.played / 60, v.pop, v.homes().room, v.res.gold, v.res.wood, v.res.stone, v.res.food, [int(v.made.gold - v.used.gold), int(v.made.food), int(v.made.wood), int(v.made.stone)], v.safe.values().map(func(x): return int(x)), v.jobs(), v.busy(), v.why_not("quarry")])
		while clock >= A:
			clock -= A; q.acts += 1
			if not off and not _act(v, cx, cy, q.acts, lazy, blind): q.idle += 1
		if v.b.size() > seen_ + 9: seen_ = v.b.size(); wide += 1; var r := mini(wide - 3, 21); for k in range(-r, r + 1): v.build_roads([Vector2i(cx - 6 + (wide % 4) * 4, cy + k), Vector2i(cx + k, cy + [5, -5, 10, -10, 15, -15][wide % 6])])
	if keep != "" and v.phase >= goal_: kept(v, keep, "step%d" % v.phase); write(keep, "before%d" % v.phase, before)
	if v.phase < goal_: out.append("STOPPED on the way to %s after %.1f hours: %s, waiting %d%%, happy %d, open %s, efforts %s" % [Defs.PHASES[v.phase + 1].name, v.played / 3600, v.needs(v.phase + 1).map(func(n): return "%s %d/%d" % [n[1], n[2], n[3]]), q.idle * 100 / maxi(1, q.acts), v.happy, v.open.size(), v.tasks.keys().filter(func(t): return Efforts.open(v, t))])
	print("\n".join(out))
func kept(v: Village, folder: String, name_: String) -> void: write(folder, name_, JSON.stringify(v.pack()))
func write(folder: String, name_: String, text: String) -> void: var f := FileAccess.open("%s/%s.json" % [folder, name_], FileAccess.WRITE); f.store_string(text); f.close()
func worst(v: Village) -> String: # what the chest waits for longest
	var top := ""; var t := 0.0; var n := v.next_cost()
	for k in n: var m: float = (n[k] - v.safe[k] - v.res[k]) / maxf(.5, v.made[k] - (v.used[k] if k == "gold" else 0.0)); if m > t: t = m; top = k
	return top
func _try(v: Village, t: String, cx: int, cy: int, blind: bool) -> bool:
	if not v.opened(t) or v.why_not(t) != "": return false
	var p := find(v, t, t == "house" and v.may_join() and randi() % 3 > 0)
	if p.is_empty(): p = find(v, t)
	if p.is_empty(): return false
	if not blind and Efforts.GOOD.has(t):
		for i in 40:
			var x := v.fresh(t, clampi(cx + randi_range(-12, 12), 24, 70), clampi(cy + randi_range(-12, 12), 24, 70)); if v.fits(x) == "" and Efforts.bonus(v, x) > Efforts.bonus(v, p): p = x
	var m := v.mates(p); var o := v.put(p) if m.is_empty() else v.join(p, m[0], 0); if o.is_empty(): return false
	lead(v, o, Vector2i(cx, cy)); return true
func _act(v: Village, cx: int, cy: int, i: int, lazy: bool, blind: bool) -> bool:
	var n := v.phase + 1; var people: int = Defs.PHASES[n].need.reduce(func(a, q): return q[1] if q[0] == "pop" else a, 0); var need := {"veg": 1, "lumber": 1}
	if n >= 2: need.merge({"well": 1, "quarry": 1})
	if n >= 4: need.merge({"sawmill": 1, "farm": 1, "windmill": 1, "bakery": 1, "market": 1})
	if n >= 6: need.merge({"tavern": 1, "port": 1})
	if n == 3 and v.why_not("hall") == "": return _try(v, "hall", cx, cy, blind)
	if n in [5, 7, 8] and v.why_no_hall() == "": return v.grow_hall()
	if n >= 8:
		for w in Defs.WONDERS: if not v.the(w).is_empty(): v.grow_wonder(w)
		if n == 9 and v.have("wonder") == 0 and i % 5 == 0 and Defs.WONDERS.keys().all(func(w): return v.the(w).is_empty()): for w in Defs.WONDERS: if _try(v, w, cx, cy, blind): return true
		if n == 9 and v.have("great") == 0 and v.plans.is_empty() and v.res.gold > 8000: for y in range(26, 66): for x in range(26, 66): var l := range(16).map(func(j): return Vector2i(x + j % 4, y + j / 4)); if Blocks.why_no_plan(v, l, 1) == "": Blocks.plan(v, l, 1); return true
	if not OS.has_environment("NOLAND") and v.reach() > 0: # new land: look, help, move in
		for k in v.land.finds:
			var j: int = v.land.finds[k][0]
			if v.mine[j] == 2 and v.res.gold > v.land_cost().gold * 1.3 and v.move_in(j): return true
			if v.mine[j] == 1 and i % 3 == 0 and Efforts.open(v, "find_" + k):
				if k == "stones": Efforts.sung(v, "find_stones"); return true
				if effort(v, "find_" + k): return true
		if v.scout.is_empty() and i % 7 == 0: for j in 16: if v.why_no_look(j) == "": return v.look_at(j)
	if i % 2: for t in v.tasks: if Efforts.open(v, t) and effort(v, t): return true
	for t in need: if v.count(t, false) == 0 and _try(v, t, cx, cy, blind): return true
	var est := 0.0; var c := v.next_cost(); for k in c: est = maxf(est, (c[k] - v.safe[k] - v.res[k]) / maxf(.5, v.made[k] - (v.used[k] if k == "gold" else 0.0)))
	var room: int = v.homes().room; var w := worst(v)
	if v.made.food < v.pop * 1.1 + 3 and (room <= v.pop + 4 or v.made.food < v.pop): if _try(v, "veg", cx, cy, blind) or _try(v, "fishing", cx, cy, blind): return true
	if v.busy() < 1 or v.jobs() * Defs.FAMILY < v.pop + 4: for t in [{"wood": "lumber", "stone": "quarry", "planks": "sawmill"}.get(w, "veg"), "veg", "lumber", "bakery"]: if _try(v, t, cx, cy, blind): return true
	if not lazy and v.happy < maxi(64, Defs.PHASES[n].get("happy", 0) + 4): for t in ["garden", "well", "bench"]: if _try(v, t, cx, cy, blind): return true
	if ["wood", "stone", "planks"].any(func(k): return v.full.has(k)) and i % 5 == 0: if _try(v, "barn", cx, cy, blind): return true
	var grown: bool = v.pop >= people
	if (grown and (est <= 6 or i % 2) or not grown and v.res.gold > 60 + 25 * v.phase * v.phase and i % 6 == 0) and v.fill_chest(1.0 if est <= 6 else .4): return true
	if grown and est > 2: var t: String = {"wood": "lumber", "stone": "quarry", "planks": "sawmill"}.get(w, ""); if t != "" and v.jobs() < v.pop and _try(v, t, cx, cy, blind): return true
	if need.keys().any(func(t): return v.count(t, false) == 0 and v.opened(t)) and v.pop >= mini(people, 12) or v.busy() < .9: return false # saving for something important
	if room <= v.pop + 6 + v.pop / 12:
		if v.rank >= 1: for o in v.b.values(): if o.type == "house" and not Blocks.parts(o) and Homes.squares(o.shape) > 1 and v.why_no_story(o) == "": return v.add_story(o)
		if _try(v, "house", cx, cy, blind): return true
	return false
