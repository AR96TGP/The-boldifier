extends "res://tests/high.gd"
# From a Kingdom to an Empire: marble runs through every street, and nothing old breaks.  SHOTS=folder
func go() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1); m.opt.chosen = true; m.ui.reveal.quick = true; var v := city(); v.phase = 8; v.seen.erase("marbled"); rich(v); m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear()
	ok(m.view.era == 1, "a kingdom of stone"); ok(v.why_no_step(9) != "", "an empire has to be earned: " + v.why_no_step(9)); var p := place_for(v, 7, 7); v.build_roads(rect(p.x, p.y + 6, 7, 1))
	var a := Blocks.plan(v, rect(p.x + 1, p.y + 1, 4, 5), 1); Blocks.work(v, 1000); await wait(3); ok(v.have("great") == 1, "one house with a flat roof"); ok(Blocks.why_no_floor(v, a).contains("Empire") or Blocks.why_no_floor(v, a).contains("empire"), "no floors yet: " + Blocks.why_no_floor(v, a))
	m.ui.way(); await wait(2); ok(words(m.ui).contains("To become an Empire"), "the page tells what is needed"); await _shot("0-way"); m.ui.close()
	m.ui.reveal.quick = false; v.phase = 9; v.phased.emit(9); var shots_ := 0
	for i in 1500:
		await wait(1); if m.view.era == 2 and m.view.front > 14 and shots_ == 0: shots_ = 1; await _shot("1-runs")
		if m.view.era == 2 and m.view.front > 500 and m.ui.reveal.showing(): await wait(20); await _shot("2-title"); break
	ok(m.view.era == 2 and m.view.front > 500, "the marble has run through every street: %s" % m.view.front); ok(m.view.nodes.values().all(func(n): return n.get_meta("age", 9) >= 2), "everything is marble"); ok(v.seen.has("marbled"), "and it is remembered"); m.ui.reveal.clear(); m.ui.reveal.quick = true
	ok(Blocks.why_no_floor(v, a) == "", "now a floor can be laid: " + Blocks.why_no_floor(v, a)); var u := Village.unpack(JSON.parse_string(JSON.stringify(v.pack()))); m._show(u); await wait(4); ok(m.view.era == 2, "after loading it is still marble")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit()
