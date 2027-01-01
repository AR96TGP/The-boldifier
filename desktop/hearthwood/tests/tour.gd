extends "res://tests/high.gd"
# Every page of the game in one age, looked at one after the other. AGE=7, 8, 9  W=1280 H=720  SHOTS=folder PART=0..3
func go() -> void:
	root.size = Vector2i(int(OS.get_environment("W")) if OS.has_environment("W") else 1600, int(OS.get_environment("H")) if OS.has_environment("H") else 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true
	var age := int(OS.get_environment("AGE")) if OS.has_environment("AGE") else 9; var v := city(); v.phase = age; v.rank = mini(4, 3 if age < 8 else 4); v.the("hall").lv = v.rank; for k in v.res: v.res[k] = 54321.0
	v.clock = .42; for k in v.folk: v.folk[k].step = 3
	for t in Defs.OPENS: if Defs.B[t].get("phase", 0) <= age: v.open[t] = true
	for k in Defs.RECIPES: if Defs.pages_in(age).has(k): v.book[k] = 2
	m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear(); m.view.jump(View.middle(v.the("hall")), 9); var u = m.ui; await wait(20)
	var stop := func() -> void: u.close(); u.close_side(); u.close_talk(); m.stop_building() if m.mode != "look" else null; u.reveal.clear()
	var l := [["village", func(): pass], ["way", func(): u.way()], ["hall", func(): u.hall()], ["villagepage", func(): u.village_page()], ["map", func(): u.land_map()], ["port", func(): u.port()], ["merchant", func(): v.shop = {"until": 1.0, "goods": []}; v.last_shop = -9999.0; v.clock = .23; v.shop = {}; v._merchant(); u.merchant()],
		["acorns", func(): v.acorns = 9; u.acorn_shelf()], ["settings", func(): u.settings()], ["help", func(): u.guide()], ["villages", func(): u.villages()], ["photo", func(): u.photo_bar()],
		["cards", func(): u.reveal.quick = false; v.phased.emit(age)], ["home", func(): for o in v.b.values(): if o.type == "house" and o.y < 128: u.show_side(o); return], ["bakery", func(): for o in v.b.values(): if o.type == "bakery": u.show_side(o); return], ["palace", func(): u.show_side(v.the("hall"))]]
	for w in Defs.WONDERS: l.append(["wonder" + w, func(): u.wonder(w)])
	for c in Defs.CATS: l.append(["shelf" + c[0], func(): m.start_building(); u.cat = c[0]; u.show_shelf()])
	var part := int(OS.get_environment("PART")) if OS.has_environment("PART") else -1; var i := 0
	for q in l:
		i += 1; if part >= 0 and i % 4 != part: continue
		stop.call(); await wait(2); q[1].call(); await wait(80 if q[0] == "cards" else 5); fits(q[0]); await _shot(q[0])
	stop.call()
	if shots == "": # the panel of every building there is, with every recipe known
		rich(v); for t in Defs.B:
			if t == "floor" or Defs.B[t].get("phase", 0) > age: continue
			var o := {}; for q in v.b.values(): if q.type == t: o = q
			if o.is_empty(): var f := _free(t); if not f.is_empty(): f.id = v.next; v.next += 1; f.lv = 1; f.day = 0; v.b[f.id] = f; v._stand(f); o = f
			if o.is_empty(): print("no place for ", t); continue
			u.show_side(o); await wait(2); fits("side of " + t); u.close_side()
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); m.queue_free(); quit()
