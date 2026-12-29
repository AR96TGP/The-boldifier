extends SceneTree
# Houses of any shape, builders, gates, floors on the roofs, stairs and floors in the air: only the rules
var bad := 0
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
static func rect(x: int, y: int, w: int, d: int) -> Array: return range(w * d).map(func(i): return Vector2i(x + i % w, y + i / w))
func _free(v: Village, w: int, d: int) -> Vector2i: # a dry empty place
	for y in range(26, 70): for x in range(26, 70): if rect(x, y, w, d).all(func(q): return v.owns(q.x, q.y) and not v.soaked(q.x, q.y) and v.bld[Blocks.at(q)] == 0 and v.road[Blocks.at(q)] == 0): return Vector2i(x, y)
	return Vector2i(-1, -1)
func rich(v: Village) -> void: for k in v.res: v.res[k] = 1e7
func _initialize() -> void:
	var v := Village.new(7); v.rank = 4; v.phase = 8; rich(v); var p := _free(v, 18, 12); ok(p.x > 0, "there is room"); print("at ", p)
	for t in [["well", 0], ["well", 12], ["market", 2], ["tavern", 5]]: var o := v.place(t[0], p.x + t[1], p.y + 10); ok(not o.is_empty(), "%s stands %s" % [t[0], v.spot(t[0], p.x + t[1], p.y + 10)])
	v.build_roads(rect(p.x, p.y + 9, 18, 1))
	var l := rect(p.x, p.y + 3, 6, 6); ok(Blocks.why_no_plan(v, l, 2) == "", Blocks.why_no_plan(v, l, 2)); var o := Blocks.plan(v, l, 2); ok(not o.is_empty() and Blocks.units(o) == 72 and v.room(o) == 0, "a plan, nobody lives in it yet"); var before := v.res.gold as float
	Blocks.work(v, Blocks.PACE * 10); ok(o.todo.n == 10 and v.res.gold < before, "ten blocks are made and paid"); var w := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(w.plans == [o.id] and w.b[o.id].todo.n == 10, "a plan is saved")
	Blocks.work(v, Blocks.PACE * 100); ok(not o.has("todo") and o.lv == 2 and v.room(o) == (20 * 2 + 16) * 2, "the house is finished, %d live here" % v.room(o)); ok(v.connected(o), "it has a road")
	# a gate
	ok(v.can_road(p.x + 5, p.y + 8), "a road may go through"); ok(v.build_roads([Vector2i(p.x + 5, p.y + 8), Vector2i(p.x + 5, p.y + 7)]) == 2 and Blocks.arches(o).size() == 2 and v.room(o) == (20 * 2 + 16) * 2 - 4, "a gate costs the rooms below: %d" % v.room(o)); ok(v.why_no_move(o) != "" and v.b.has(o.id), "it can't move now")
	v.clear([Vector2i(p.x + 5, p.y + 8), Vector2i(p.x + 5, p.y + 7)], func(_x, _y): return ""); ok(Blocks.arches(o).is_empty() and v.why_no_move(o) == "", "the gate is closed again")
	# taking blocks off, adding some
	ok(Blocks.take_off(v, o, rect(p.x + 4, p.y + 3, 2, 2)) and o.cells.size() == 32, "four blocks less"); ok(Blocks.why_no_off(v, o, rect(p.x, p.y + 5, 6, 1)) != "", "it can't fall into two pieces"); var q := Blocks.plan(v, rect(p.x + 3, p.y + 3, 3, 2), 2); ok(q.get("id", 0) == o.id and Blocks.units(o) == 8, "and back again"); Blocks.work(v, 1000); ok(o.cells.size() == 36, "36 blocks")
	var one := v.join(v.fresh("house", p.x + 6, p.y + 5), [o.id]); ok(one.get("shape", "") == "free" and one.cells.size() == 37 and one.lv == 2, "one block joins by hand"); o = one; ok(Blocks.take_off(v, o, [Vector2i(p.x + 6, p.y + 5)]), "and goes again")
	# a floor
	ok(not Blocks.lay(v, o), "no floors in a kingdom"); v.phase = 9; ok(Blocks.lay(v, o) and not Blocks.ready(v, o), "a floor is ordered " + Blocks.why_no_floor(v, o)); v.played += 600; Blocks.morning(v); var top := Blocks.floor_band(o); ok(Blocks.ready(v, o) and top == 3 and v.stone.count(1) == 36, "and ready in the morning"); var u := Blocks.up(p, top)
	var h := v.put(v.fresh("house", u.x + 1, u.y + 4)); ok(not h.is_empty() and v.b.size() == 6 and not v.connected(h), "a house on the roof"); ok(v.build_roads(rect(u.x, u.y + 5, 6, 1)) == 6 and v.connected(h), "and a street"); ok(v.mates(v.fresh("house", u.x + 1, p.y + 4)).is_empty(), "it finds no neighbours below"); ok(v.mates(v.fresh("house", u.x + 2, u.y + 4)) == [[h.id]], "but beside it"); ok(v.why_no_remove(o) != "" and v.why_no_story(o) != "" and not Blocks.lift(v, o), "the house below is locked"); var n := v.b.size(); v.remove(o); ok(v.b.size() == n, "really")
	# a stair, and the way up
	v.build_roads(rect(p.x + 6, p.y + 5, 5, 1) + rect(p.x + 10, p.y + 6, 1, 3)); var low := Vector2i(p.x + 6, p.y + 5); var line := [low + Vector2i(1, 0), low + Vector2i(2, 0), low + Vector2i(3, 0)]; ok(Blocks.why_no_stair(v, low, Vector2i(u.x + 5, u.y + 5)) == "", "the stair fits"); var s := Blocks.stair(v, low, Vector2i(u.x + 5, u.y + 5), line); ok(s.kind == "wide" and s.tiles.size() == 2, "with room it is wide: " + str(s)); ok(Blocks.stair(v, low, Vector2i(u.x + 5, u.y + 5)).kind == "tower", "without room a tower"); ok(Blocks.climb(v, s), "it is built")
	var way := v.path(v.doors(h), v.doors(v.the("market"))); ok(way.size() > 8 and way.any(func(e): return e.y > 128) and way.any(func(e): return e.y < 96), "people walk down to the market: %d steps" % way.size()); ok(absf(Blocks.height(v, low.x + .02, low.y + .5) - Blocks.high(3)) < .1 and Blocks.height(v, low.x + 1.98, low.y + .5) < .1, "a stair climbs")
	# a floor in the air, over the road, to a second house
	var l2 := rect(p.x + 12, p.y + 3, 6, 6); ok(Blocks.why_no_plan(v, l2, 2) == "", Blocks.why_no_plan(v, l2, 2)); var o2 := Blocks.plan(v, l2, 2); Blocks.work(v, 1000); ok(Blocks.lay(v, o2), "a second floor"); v.played += 600; Blocks.morning(v); ok(Blocks.why_no_decks(v, rect(u.x + 6, u.y, 2, 2)) != "", "nothing hangs from one side only"); var gap := rect(u.x + 6, u.y + 3, 6, 2); ok(Blocks.why_no_decks(v, gap) == "", Blocks.why_no_decks(v, gap)); ok(Blocks.deck(v, gap) and v.posts.size() > 0, "six tiles need a pillar: %d" % v.posts.size()); ok(v.fits(v.fresh("tavern", u.x + 8, u.y + 3)) == "", "a tavern may hang there: " + v.fits(v.fresh("tavern", u.x + 8, u.y + 3))); var tv := v.put(v.fresh("tavern", u.x + 8, u.y + 3)); ok(not tv.is_empty() and not Blocks.undeck(v, gap[0]) and v.why_no_remove(o2) != "", "it holds everything")
	ok(v.fits(v.fresh("windmill", p.x + 8, p.y + 3)) != "", "a windmill below needs the sky")
	# a second level
	var l3 := rect(u.x + 14, u.y + 5, 4, 4); ok(Blocks.why_no_plan(v, l3, 1) == "", Blocks.why_no_plan(v, l3, 1)); var o3 := Blocks.plan(v, l3, 1); Blocks.work(v, 1000); ok(Blocks.lay(v, o3), "the third level " + Blocks.why_no_floor(v, o3)); v.played += 600; Blocks.morning(v); ok(v.stone.count(2) == 16 and Blocks.floor_band(o3) == 5, "lies two steps higher"); var u3 := Blocks.up(p, 5); var o4 := Blocks.plan(v, rect(u3.x + 14, u3.y + 5, 4, 4), 1); Blocks.work(v, 1000); ok(o4.lv == 1 and not Blocks.lay(v, o4), "and that is the last one")
	v.tick(); w = Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); ok(w.stone == v.stone and w.road == v.road and w.bld == v.bld and w.steps.size() == 1 and w.posts == v.posts and w.homes().room == v.homes().room, "all of it is saved")
	var t := Time.get_ticks_usec(); for i in 20: v.tick(); print("a tick: ", (Time.get_ticks_usec() - t) / 20, " us")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit()
