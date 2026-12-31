extends "res://tests/high.gd"
# Houses of many shapes beside each other, made of parts.  SHOTS=folder
const MAPS := ["#", "##", "###", "##/#.", "##/##", "###/.#.", "####/#..#", "###/###", "#####/#####/##...", "###/###/###", "####/####/####/####", "..##../######/######/######/######", "##..##/######/##..##"]
func go() -> void:
	RenderingServer.render_loop_enabled = false; m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; var v := city(); rich(v); m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear()
	for k in v.b.keys(): if v.b.has(k) and v.b[k].type != "hall": v.remove(v.b[k])
	for i in v.road.size(): v.road[i] = 0
	var c := Vector2i(48, 48); for o in v.b.values(): c = Vector2i(o.x, o.y)
	for q in [Vector2i(-2, 0), Vector2i(-2, 2)]: v.put(v.fresh(["well", "market"][q.y / 2], c.x + q.x * 2, c.y + q.y))
	var n := 0; var close := []
	for i in MAPS.size() * 2:
		var rows: PackedStringArray = MAPS[i % MAPS.size()].split("/"); var w := rows[0].length(); var p := place_for(v, w + 2, rows.size() + 2); if p.x < 0: print("no place ", i); continue
		var l := []; for j in rows.size(): for e in w: if rows[j][e] == "#": l.append(p + Vector2i(1 + e, 1 + j))
		var lv: int = 1 + (i * 7 + i / MAPS.size()) % 4; var why := Blocks.why_no_plan(v, l, 1); var o := Blocks.plan(v, l, 1); if o.is_empty(): print(i, " ", why); continue
		o.todo.lv = lv
		Blocks.work(v, 4000); n += 1; if w >= 4: close.append(p + Vector2i(w / 2 + 1, rows.size()))
	print(n, " houses"); var t0 := Time.get_ticks_usec(); for o in v.b.values(): if o.type == "house": Mason.house(v, o)
	print("made in %d ms" % ((Time.get_ticks_usec() - t0) / 1000)); m.ui.visible = false; m.view.jump(View.spot(c.x + 1, c.y + 1), 15); await wait(12); await _shot("1-all"); m.view.yaw_to = 2.4; m.view.zoom = 11; await wait(20); await _shot("2-turned")
	for i in close.size(): if i in [0, 2, 4, 5]: m.view.jump(View.spot(close[i].x, close[i].y), 4.6); await wait(12); await _shot("3-close-%d" % i)
	print("ALL GOOD"); quit()
