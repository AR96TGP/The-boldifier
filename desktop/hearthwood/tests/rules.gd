extends SceneTree
# Plays the rules without pictures: godot --headless --path . -s tests/rules.gd
var bad := 0
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
func _init() -> void:
	for s in [1, 2, 42, 77, 1234, 99999]:
		var t0 := Time.get_ticks_msec(); var v := Village.new(s); var wet := v.land.water.count(1) / float(Defs.MAP * Defs.MAP); var c := v.land.start; var tx := int(c.x + 24); var ty := int(c.y + 24); var dry := 0
		for y in range(-4, 5): for x in range(-4, 5): if not v.is_water(tx + x, ty + y): dry += 1
		print("land ", s, ": ", Time.get_ticks_msec() - t0, " ms, water ", roundi(wet * 100), "%, start ", tx, ",", ty, " dry ", dry, "/81, things ", v.land.things.size(), ", tufts ", v.land.tufts.size() / 4); ok(wet > .03 and wet < .25, "water on map %d" % s); ok(dry >= 70, "room to start on map %d" % s)
	for s in [42, 7, 501]: play(s)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
func sound(v: Village, at: String) -> void: # things that must always be true
	for k in v.res: ok(v.res[k] >= -.001 and is_finite(v.res[k]), "%s is %s at %s" % [k, v.res[k], at])
	ok(v.pop >= 0 and v.pop <= maxi(4, v.homes().room), "people %d in %d places at %s" % [v.pop, v.homes().room, at]); var seen := 0
	for o in v.b.values(): for q in v.tiles(o.x, o.y, o.w, o.d): seen += 1; ok(v.bld[q.y * 48 + q.x] == o.id and v.road[q.y * 48 + q.x] == 0 and not v.is_water(q.x, q.y), "%s stands right at %s" % [o.type, at])
	ok(seen == 48 * 48 - v.bld.count(0), "no ghosts on the map at " + at)
func find(v: Village, t: String) -> Vector2i: # the free place beside a road that is nearest to the start
	var c := Vector2i(int(v.land.start.x + 24), int(v.land.start.y + 24)); var top := 1e9; var best := Vector2i(-1, -1); var f: Dictionary = Defs.B[t]
	for y in 47: for x in 47: if v.spot(t, x, y) == "": var o := {"type": t, "x": x, "y": y, "w": f.w, "d": f.d}; var q: float = Vector2(x - c.x, y - c.y).length() + (0 if v.on_road(o) else 60) + (0 if t in ["well", "market", "tavern"] else absf(Vector2(x - c.x, y - c.y).length() - 4) * .2); if q < top: top = q; best = Vector2i(x, y)
	return best
func play(s: int) -> void: # an ordinary player: builds what is missing, every few seconds
	var v := Village.new(s); var cx := int(v.land.start.x + 24); var cy := int(v.land.start.y + 24); var log := []; var grew := [0]; v.grew.connect(func(_o): grew[0] += 1); v.ranked.connect(func(r): log.append("%s after %d min" % [Defs.RANKS[r].name, v.played / 60]))
	v.build_roads(range(-5, 6).map(func(i): return Vector2i(cx + i, cy)))
	for i in 60 * 60 / 5:
		v.update(5); sound(v, "%d s" % (i * 5)); var H := v.homes(); var want := ""; var n := func(t): return v.count(t, false)
		var row := [["cottage", 1], ["veg", 1], ["lumber", 1], ["cottage", 3], ["well", 1], ["quarry", 1], ["cottage", 6], ["fishing", 1], ["veg", 2], ["garden", 2], ["cottage", 9], ["sawmill", 1], ["farm", 1], ["windmill", 1], ["bakery", 1], ["market", 1], ["garden", 4], ["well", 2], ["tavern", 1], ["bench", 3], ["garden", 8]]
		for q in row: if n.call(q[0]) < q[1] and Defs.B[q[0]].rank <= v.rank: want = q[0]; break
		if v.made.food < v.pop * 1.2 + 4 and n.call("cottage") > 2: want = "veg"
		elif want == "" and v.jobs() > v.pop: want = "cottage"
		elif want == "": want = ["cottage", "cottage", "garden", "lumber", "quarry", "bakery", "cottage", "sawmill", "farm", "windmill", "well", "market"][i % 12]
		if i % 40 == 0: var r := 3 + i / 40; for k in range(-r - 3, r + 4): v.build_roads([Vector2i(cx - 5 + (i / 40 % 3) * 5, cy + k), Vector2i(cx + k, cy + (4 if i / 40 % 2 else -4))])
		if v.why_not(want) == "": var p := find(v, want); if p.x >= 0: ok(not v.place(want, p.x, p.y).is_empty(), "placing a " + want)
		for o in v.b.values(): if v.res.gold > 200 and v.why_no_upgrade(o) == "" and o.type != "cottage": v.upgrade(o); break
		if i % 120 == 119: log.append("%d min: %d people %d gold" % [v.played / 60, v.pop, v.res.gold])
		if i == 300: var w := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(JSON.stringify(w.pack()) == JSON.stringify(v.pack()), "a saved village comes back the same"); var o: Dictionary = v.b.values()[3]; var had: int = v.b.size(); v.remove(o); ok(v.b.size() == had - 1, "removing")
	print("village ", s, ": ", v.pop, " people, ", Defs.RANKS[v.rank].name, ", ", v.b.size(), " buildings, ", grew[0], " level ups, happy ", v.happy, ", goal ", v.goal, "/", Defs.GOALS.size(), " | ", ", ".join(log)); print("   ", v.res); ok(v.rank >= 2, "an hour is enough to become a Town (map %d)" % s)
