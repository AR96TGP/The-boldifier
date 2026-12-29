extends "res://tests/play.gd"
# A small piece of a city on three levels, in a real village: pictures, and how fast it is drawn.  SHOTS=folder
static func rect(x: int, y: int, w: int, d: int) -> Array: return range(w * d).map(func(i): return Vector2i(x + i % w, y + i / w))
func _initialize() -> void: go()
func place_for(v: Village, w: int, d: int) -> Vector2i:
	for r in range(0, 40): for y in range(48 - r, 49 + r): for x in range(48 - r, 49 + r):
		if maxi(absi(x - 48), absi(y - 48)) == r and rect(x, y, w, d).all(func(q): return v.owns(q.x, q.y) and not v.soaked(q.x, q.y) and v.bld[Blocks.at(q)] == 0 and v.road[Blocks.at(q)] == 0): return Vector2i(x, y)
	return Vector2i(-1, -1)
func city() -> Village:
	var v := Village.unpack(JSON.parse_string(FileAccess.get_file_as_string("res://tests/city.json"))); v.rank = 4; v.phase = 9; v.seen.crowned = true; v.open.floor = true; for i in 16: if v.mine[i] < 3: v.mine[i] = 3
	return v
func rich(v: Village) -> void: for k in v.res: v.res[k] = 1e8
func go() -> void:
	RenderingServer.render_loop_enabled = false; m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; var v := city(); rich(v); m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear()
	var p := place_for(v, 18, 11); print("free place ", p); if p.x < 0: quit(); return
	v.build_roads(rect(p.x, p.y + 9, 18, 1) + rect(p.x + 8, p.y, 2, 9)); v.place("well", p.x + 7, p.y + 10); v.place("tavern", p.x + 10, p.y + 10); v.place("market", p.x + 4, p.y + 10)
	var a := Blocks.plan(v, rect(p.x, p.y + 2, 7, 6) + rect(p.x, p.y, 2, 2), 2); print(Blocks.why_no_plan(v, rect(p.x, p.y + 2, 7, 6), 2)); Blocks.work(v, Blocks.PACE * 40); m.view.jump(View.spot(p.x + 9, p.y + 5), 10); await wait(20); await _shot("1-builders")
	Blocks.work(v, 2000); var c := Blocks.plan(v, rect(p.x + 11, p.y + 2, 6, 6), 2); Blocks.work(v, 2000); await wait(10); await _shot("2-flat")
	for o in [a, c]: print("floor ", Blocks.lay(v, o))
	v.played += 600; Blocks.morning(v); var u := Blocks.up(p, 3); var gap := rect(u.x + 7, u.y + 4, 4, 3); print("deck ", Blocks.why_no_decks(v, gap)); Blocks.deck(v, gap)
	v.build_roads(rect(u.x, u.y + 6, 17, 1) + rect(u.x + 3, u.y + 2, 1, 4)); v.build_roads(rect(p.x + 7, p.y + 6, 1, 1)); print("stair ", Blocks.why_no_stair(v, Vector2i(p.x + 7, p.y + 3), Vector2i(u.x + 6, u.y + 3)))
	v.build_roads(rect(p.x + 7, p.y + 2, 1, 1)); v.build_roads(rect(u.x + 4, u.y + 3, 3, 1)); Blocks.climb(v, Blocks.stair(v, Vector2i(p.x + 7, p.y + 2), Vector2i(u.x + 6, u.y + 2))); v.build_roads(rect(u.x + 4, u.y + 2, 3, 1))
	var t := v.put(v.fresh("tavern", u.x + 8, u.y + 4)); print("tavern ", not t.is_empty(), v.fits(v.fresh("tavern", u.x + 8, u.y + 4)))
	var d := Blocks.plan(v, rect(u.x + 12, u.y + 2, 4, 4), 1); Blocks.work(v, 1000); print("up ", Blocks.why_no_plan(v, rect(u.x + 12, u.y + 2, 4, 4), 1)); for q in [[0, 2], [1, 2], [0, 4], [1, 4], [4, 5], [5, 5], [2, 7], [3, 7]]: v.put(v.fresh("house", u.x + q[0], u.y + q[1]))
	v.lofts = v.lofts; await wait(20); await _shot("3-city"); m.view.yaw_to = 1.6; await wait(25); await _shot("4-other-side"); m.view.yaw_to = 3.2; m.view.zoom = 6.0; await wait(25)
	var hs := v.b.values().filter(func(o): return o.type == "house" and o.y > 127 or o.id in [a.id, c.id]); for i in 40: var l: Array = v.path(v.doors(hs.pick_random()), v.doors(hs.pick_random())); if l.size() > 3: m.view.walkers.append({"path": l, "p": 0.0, "speed": .7, "dir": 0.0, "side": 0.0, "kind": i % 8, "tall": 1.0})
	for i in 40: m.view._walk(.1)
	await _shot("5-close"); print("way up ", v.steps, " ", v.path(v.doors(t), [Vector2i(p.x + 2, p.y + 9)]).size(), " doors ", v.doors(t).size(), " walkers ", m.view.walkers.size())
	print(m.view.walkers.filter(func(w): return w.path.any(func(q): return q.y > 127)).size(), " people walk above")
	var s := 0; for i in 60: var t0 := Time.get_ticks_usec(); m.view.frame(.016, 1); s += Time.get_ticks_usec() - t0
	print("scripts for a picture: ", s / 60, " us; house drawn in "); var t1 := Time.get_ticks_usec(); m.view._raised(a, false); print((Time.get_ticks_usec() - t1) / 1000.0, " ms; floors in "); t1 = Time.get_ticks_usec(); m.view.loft.build(); print((Time.get_ticks_usec() - t1) / 1000.0, " ms"); m.queue_free(); quit()
