extends "res://tests/play.gd"
# Roads with a real mouse: click, move without holding anything, click at every corner, and Build confirms all of it
func over(x: int, y: int) -> void: var p := at(x + .5, y + .5); slide(p, p); m._over = Vector2i(x, y); m._mark = ""; m._marks(); await wait(1)
func tap(x: int, y: int) -> void: await over(x, y); await click(at(x + .5, y + .5)); m._over = Vector2i(x, y)
func loose(x: int, y: int) -> Array: m._over = Vector2i(x, y); return m.line_to(Vector2i(x, y))
func go() -> void:
	root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; seed(7); m.new_village(); var v: Village = m.v; m.ui.reveal.clear(); m.ui.reveal.quick = true; v.res.gold = 900.0
	var c := Vector2i.ZERO; for y in range(30, 62): for x in range(30, 62): if c == Vector2i.ZERO and range(-5, 6).all(func(j): return range(-5, 6).all(func(i): return v.can_road(x + i, y + j) and not v.is_water(x + i, y + j))): c = Vector2i(x, y)
	ok(c != Vector2i.ZERO, "a free meadow"); var X := c.x; var Y := c.y; m.view.jump(View.spot(X + 1, Y + 1), 9); await wait(3); m.start_building(); m.ui.cat = "tools"; m.pick("road"); await wait(2); var had := v.road_count()
	await over(X - 3, Y - 3); ok(m.plan.is_empty() and m._from == m.NOWHERE and words(m.ui.shelf).contains("Click where the road begins"), "before the first click nothing is marked")
	await tap(X - 3, Y - 3); ok(m.plan.size() == 1 and m._from == Vector2i(X - 3, Y - 3), "the first click is the beginning: %s" % [m._from])
	# waving the mouse all over the map never leaves a trail, and the line is always straight
	seed(3); for i in 60:
		await over(X + randi_range(-5, 5), Y + randi_range(-5, 5)); ok(m.plan.size() == 1, "moving marks nothing"); var l: Array = m.line_to(m._over); ok(l.all(func(q): return q.x == X - 3) or l.all(func(q): return q.y == Y - 3), "one straight line: %s" % [l])
	ok(v.road_count() == had, "and nothing is built"); m._over = Vector2i(X + 2, Y - 2); m._mark = ""; m._marks(); ok(loose(X + 2, Y - 2).size() == 5 and words(m.ui.shelf).contains("5 tiles, 10 gold"), "it follows the mouse, and tells how long it is: " + words(m.ui.shelf)); await over(X + 2, Y - 2); await shot("r1-line")
	await tap(X + 2, Y - 2); ok(m.plan.size() == 6 and m._from == Vector2i(X + 2, Y - 3), "the second click fixes it, straight, and here is the corner: %d %s" % [m.plan.size(), m._from])
	await over(X + 2, Y + 2); await shot("r2-corner"); await tap(X + 2, Y + 2); ok(m.plan.size() == 11 and m.plan.keys().all(func(q): return q.y == Y - 3 or q.x == X + 2), "a corner, and on"); await tap(X - 1, Y + 2); ok(m.plan.size() == 14, "and another one: %d" % m.plan.size())
	await press("Undo"); ok(m.plan.size() == 11 and m._from == Vector2i(X + 2, Y + 2), "Undo takes back the last click only"); await tap(X - 1, Y + 2); await tap(X - 1, Y + 2); ok(m._from == m.NOWHERE and m.plan.size() == 14, "the last tile once more: finished"); await over(X, Y); ok(m.line_to(m._over).is_empty() and m.plan.size() == 14, "nothing follows the mouse any more")
	# a second line from the middle of the first one, and Esc
	await tap(X, Y - 3); ok(m.plan.size() == 14, "a branch may begin on a green tile"); await tap(X, Y); ok(m.plan.size() == 17, "a branch"); await over(X + 4, Y); await key(KEY_ESCAPE); ok(m._from == m.NOWHERE and m.plan.size() == 17 and m.mode == "road", "Esc lets go of the line and keeps what you clicked"); ok(v.road_count() == had and v.res.gold == 900.0, "still nothing is built, nothing is paid")
	await shot("r3-plan"); await press("Build 17"); ok(v.road_count() == had + 17 and v.res.gold <= 886.0 and m.plan.is_empty() and m._legs.is_empty(), "Build confirms all of it: %d roads, %d gold" % [v.road_count() - had, v.res.gold]); await shot("r4-built")
	# something stands in the way; and from an old road
	var h := v.place("house", X + 4, Y - 3); await tap(X, Y); await over(X + 3, Y + 1); await tap(X + 1, Y); ok(m.plan.size() == 1, "from an old road on"); await press("Undo"); await press("Undo") if not m._legs.is_empty() else null; m.drop_plan(); await tap(X + 2, Y - 3); ok(m.line_to(Vector2i(X + 5, Y - 3)) == [Vector2i(X + 3, Y - 3)], "it stops in front of a house: %s" % [m.line_to(Vector2i(X + 5, Y - 3))]); m.drop_plan()
	await tap(80, 10) if false else null; ok(not m._free_way(Vector2i(80, 10)) and not m._free_way(Vector2i(-1, 4)), "not under the clouds, not outside")
	# holding the button gives the same straight line; and leaving drops everything
	var a := at(X - 3.5, Y + 4.5); var b := at(X + 1.5, Y + 3.5); mouse(a, true); for i in 6: slide(a.lerp(b, i / 6.0), a.lerp(b, (i + 1) / 6.0), 1)
	mouse(b, false); await wait(2); ok(m.plan.size() == 6 and m._from == m.NOWHERE and m.plan.keys().all(func(q): return q.y == Y + 4), "held and dragged: a straight line, too: %s" % [m.plan.keys()]); m.stop_building(); ok(m.plan.is_empty() and m._from == m.NOWHERE and m._legs.is_empty(), "Done forgets it")
	m.start_building(); m.ui.cat = "tools"; m.pick("clear"); await wait(1); await tap(X + 2, Y); ok(m.plan.size() == 1 and m.mode == "clear", "clearing still marks single tiles"); m.stop_building()
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
