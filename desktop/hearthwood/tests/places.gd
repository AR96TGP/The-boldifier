extends "res://tests/play.gd"
# Life behind the clouds: who stands there, who visits and when, and that nobody walks through walls, over water or under the clouds
func run(t: float) -> void: for i in int(t * 10): m.view.t += .1; m.view.places.frame(.1, .1)
func crowd() -> Array: # everybody you can see: [kind, transform]
	var l := []
	for k in 15: for i in m.view.crowd[k].visible_instance_count: l.append(m.view.crowd[k].get_instance_transform(i))
	return l
func visit() -> Array:
	var n := []; n.resize(15); n.fill(0); m.view.places.people(n); for k in 15: m.view.crowd[k].visible_instance_count = n[k]
	return crowd()
func go() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true
	for s in [7, 42, 501]:
		var v := Village.new(s); v.begin(); m._show(v); v.phase = 7; v.pop = 300; m.set_process(false); m.ui.reveal.quick = true; var P: Places = m.view.places; var F: Dictionary = v.land.finds
		m.view.jump(View.middle({"x": F.oak[1], "y": F.oak[2], "w": 3, "d": 3}), 5); run(.2); ok(P.who.is_empty() and visit().is_empty(), "nothing to see under the clouds")
		for q in 16: if v.mine[q] == 0: v.uncover(q)
		for k in F:
			var o := v.the("find_" + k); var c := View.middle(o); m.view.jump(c, 5); run(3); ok(P.who[k].visible, "%s: somebody waits" % k); ok(visit().is_empty(), "no visitors before the land is yours")
			v._land_done(F[k][0], k, true); m.view._part(o); v.mine[F[k][0]] = 3; var n: Node3D = m.view.nodes[o.id]; run(1)
		ok(P.who.size() == 12, "twelve people: %d" % P.who.size()); await wait(2)
		for k in F:
			var o := v.the("find_" + k); var c := View.middle(o); m.view.jump(c, 5); var n: Node3D = m.view.nodes[o.id]; var f: Dictionary = Defs.B[o.type]; run(1); v.pop = 300
			var most := 0; var wide := 0.0; var seen := {}
			for h in range(1, 100, 2): # a whole day
				v.clock = h / 100.0; v.played += 12; var l := visit(); most = maxi(most, l.size()); if l.size(): seen[h] = l.size()
				for q in l:
					var x := floori(q.origin.x + Defs.MID); var y := floori(q.origin.z + Defs.MID); wide = maxf(wide, Vector2(q.origin.x - c.x, q.origin.z - c.z).length())
					ok(Village.inside(x, y) and v.mine[Land.piece(x, y)] == 3 and not v.is_water(x, y) and (v.bld[y * Defs.MAP + x] in [0, o.id]) and not m.view.wild_at(x, y) in ["tree", "rock"], "map %d, %s at %d: nobody walks through things: %s" % [s, k, h, q.origin - c])
			ok(seen.keys().any(func(h): return h > 12 and h < 60), "%s has guests by day" % k); ok(not seen.has(97) and not seen.has(1), "%s sleeps at night: %s" % [k, seen]); if f.has("eve"): ok(seen.get(79, 0) >= 7, "%s: a full evening, %s" % [k, seen]); ok(seen.get(65, 0) == 0, "not yet")
			if f.has("morn"): ok(seen.get(15, 0) >= 5, "%s: a full morning, %s" % [k, seen])
			if k == "ponies": var was := n.get_node("pony0").position as Vector3; run(40); ok(range(4).all(func(i): var p: Vector3 = n.get_node("pony%d" % i).position; return absf(p.x) < 1.2 and absf(p.z) < 1.2) and was != n.get_node("pony0").position, "the ponies walk about, inside their fence")
			if k == "balloon": ok(n.has_node("air") and n.get_node("air").rotation != Vector3.ZERO, "the balloon sways")
			if k == "oak": ok(n.get_node("swing").has_node("kid"), "somebody is on the swing"); ok(P.birds.visible_instance_count == 5, "birds")
			if k == "bees": ok(P.bees.visible_instance_count == 26, "bees")
		v.clock = .85; m.view._sky(.85); for k in F: var n: Node3D = m.view.nodes[v.the("find_" + k).id]; ok((n.get_meta("lamp") != View.middle(v.the("find_" + k))) == Places.LAMP.has(k), k + ": light only where a lantern stands")
		# a wall of houses around a place: they still find a way, or stay at home, but nobody walks through a house
		var o := v.the("find_giant"); var c := View.middle(o); for g in v.res: v.res[g] = 90000.0
		for q in Village.around(v.ground(o)): v.build_roads([q])
		for q in v.tiles(o.x - 3, o.y - 3, 9, 9): var h := v.fresh("house", q.x, q.y); if v.fits(h) == "": v.put(h)
		v.pop = 300; P._ways.clear(); m.view.jump(c, 5); var some := 0
		for h in range(10, 60, 2): v.clock = h / 100.0; v.played += 9; for q in visit(): some += 1; var x := floori(q.origin.x + Defs.MID); var y := floori(q.origin.z + Defs.MID); ok(v.bld[y * Defs.MAP + x] in [0, o.id], "nobody walks through a house: %s" % [q.origin - c])
		ok(some > 0, "and they still come"); m.view.jump(Vector3(300, 0, 300), 5); run(.2); ok(P.shown == 0, "what you don't see costs nothing")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
