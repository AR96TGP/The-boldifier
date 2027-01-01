extends "res://tests/high.gd"
# houses with a narrow pointed part and a wide flat part. SHOTS=folder PRE=name ONE=0 (which shape) VIEWS=yaw:zoom:tilt,...
const MAPS := [
	"###############/###############/###############/.........######/.........######/.........######/.........######", # a long house with a wide part: L
	"######........./######........./###############/###############/###############/######.........", # the wide part at one end, wider on both sides
	"###.....###/###.....###/###.....###/###########/###########/###########/###########/###########", # two wings on a wide house
	"#######../#######../#######../..#####../..#####../..#####../..#######/..#######"]
func go() -> void:
	RenderingServer.render_loop_enabled = false; root.size = Vector2i(1600, 900); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; var v := city(); rich(v)
	var era := OS.get_environment("ERA"); v.phase = 9 if era == "2" else 8
	m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear(); m.ui.visible = false
	for k in v.b.keys(): if v.b.has(k) and v.b[k].type != "hall": v.remove(v.b[k])
	for i in v.road.size(): v.road[i] = 0
	var rows: PackedStringArray = MAPS[int(OS.get_environment("ONE"))].split("/"); var w := rows[0].length(); var p := place_for(v, w + 2, rows.size() + 3); print("place ", p)
	var l := []; for j in rows.size(): for e in w: if rows[j][e] == "#": l.append(p + Vector2i(1 + e, 1 + j))
	v.build_roads(rect(p.x, p.y + rows.size() + 1, w + 2, 1)); var o := Blocks.plan(v, l, 1); print(Blocks.why_no_plan(v, l, 1) if o.is_empty() else "planned"); o.todo.lv = 2; Blocks.work(v, 9000); o["var"] = 0; v.raised.emit(o); v.clock = .3
	if OS.get_environment("FLOOR") != "": print("ERROR floor ", Blocks.why_no_floor(v, o), Blocks.lay(v, o)); v.played += 600; Blocks.morning(v); v.raised.emit(o)
	var i := 0
	for s in OS.get_environment("VIEWS").split(","):
		var f := s.split(":"); m.view.yaw_to = float(f[0]); m.view.yaw = m.view.yaw_to; m.view.zoom = float(f[1]); m.view.tilt_to = float(f[2]); m.view.tilt = m.view.tilt_to
		m.view.jump(View.spot(p.x + 1 + float(f[3]), p.y + 1 + float(f[4])), float(f[1])); await wait(6); i += 1; await _shot("%s-%d" % [OS.get_environment("PRE"), i])
	quit()
