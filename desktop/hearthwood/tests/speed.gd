extends SceneTree
# how long the scripts need for one picture of a very big village (the drawing itself depends on the computer)
func _initialize() -> void: go()
func go() -> void:
	var m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; var v := Village.new(7); v.rank = 3; v.pop = 420; for k in v.res: v.res[k] = 1e18
	for y in range(2, 47, 5): v.build_roads(range(1, 47).map(func(i): return Vector2i(i, y)))
	for y in range(24, 70): for x in range(24, 70): var t: String = ["house", "house", "bench", "bakery", "garden", "house", "veg", "windmill"][(x * 7 + y * 3) % 8]; var o := v.place(t, x, y); if not o.is_empty(): o.lv = 3 if t == "house" else 1
	var a := Time.get_ticks_usec(); m._show(v); m.resume(); print(v.b.size(), " buildings, shown in ", (Time.get_ticks_usec() - a) / 1000, " ms"); for i in 400: m.view._spawn()
	for i in 400: v.res.gold = 1e18; v.put_deco({"type": Defs.DECO.keys()[i % 15], "x": randf_range(-22, 22), "z": randf_range(-22, 22), "rot": randf() * 6})
	v.feast = {"kind": "lanterns", "x": 1, "y": 2, "on": true}; print(v.deco.size(), " decorations, and a festival")
	for c in [.3, .86]:
		v.clock = c; var worst := 0; var sum := 0
		for i in 200: a = Time.get_ticks_usec(); m.view.frame(.016, 1); var d := Time.get_ticks_usec() - a; sum += d; worst = maxi(worst, d)
		print("clock ", c, ": ", sum / 200, " us a picture, worst ", worst, ", walkers ", m.view.walkers.size())
	var slow := 0; var all := 0
	for i in 300: a = Time.get_ticks_usec(); m.view.pick(Vector2(randf() * 1600, randf() * 900)); var d := Time.get_ticks_usec() - a; all += d; slow = maxi(slow, d)
	print("finding the building under the mouse: ", all / 300, " us, worst ", slow, " us")
	a = Time.get_ticks_usec(); v.tick(); print("one step of the rules: ", Time.get_ticks_usec() - a, " us"); a = Time.get_ticks_usec(); v._g = 2; v.tick(); print("the slow step: ", Time.get_ticks_usec() - a, " us"); m._save = 0; a = Time.get_ticks_usec(); m.slot = 5; m.save(); print("saving: ", Time.get_ticks_usec() - a, " us"); quit()
