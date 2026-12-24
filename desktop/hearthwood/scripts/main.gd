extends Node
# Holds it all together: the mouse and the keys, building, saving.
var v: Village; var view: View; var ui: UI; var speed := 1; var slot := 0; var mode := "look"; var picked := ""; var plan := {}; var held := {}; var opt := {"light": false, "perf": true, "chosen": false}; var running := false
var _drag := Vector2.INF; var _moved := false; var _erase := false; var _last := Vector2i(-99, -99); var _mark := ""; var _save := 0.0; var _bar := 0.0; var _slow := 0.0; var _seen := 0.0; var _hover := {}
func _ready() -> void:
	DirAccess.make_dir_absolute("user://villages"); var f := FileAccess.get_file_as_string("user://settings.json"); if f != "": opt.merge(JSON.parse_string(f), true)
	view = View.new(); view.light = opt.light; add_child(view); ui = UI.new(); ui.g = self; add_child(ui); get_tree().auto_accept_quit = false; get_viewport().physics_object_picking = false
	var last := 0; var when := 0; for i in range(1, 6): var t := FileAccess.get_modified_time(_file(i)) if FileAccess.file_exists(_file(i)) else 0; if t > when: when = t; last = i
	if last and _load(last): ui.start(true)
	else: _show(Village.new(randi() % 1000000)); slot = 0; view.jump(_pretty(), 9.0); v.clock = .3; ui.start(false)
func _pretty() -> Vector3: # the lake, for the first page; a little to the left, because the menu covers that side
	var best := Vector3.ZERO; var low := 9.0
	for z in range(-15, 16): for x in range(-15, 16): if v.land.at(v.land.d, x, z) < low: low = v.land.at(v.land.d, x, z); best = Vector3(x, 0, z)
	return best + Vector3(-2, 0, 2)
func _file(i: int) -> String: return "user://villages/%d.json" % i
func peek(i: int) -> Dictionary:
	if not FileAccess.file_exists(_file(i)): return {}
	var s = JSON.parse_string(FileAccess.get_file_as_string(_file(i))); return s if s is Dictionary and s.has("seed") else {}
func _load(i: int) -> bool:
	var s := peek(i)
	if s.is_empty(): return false
	slot = i; _show(Village.unpack(s)); return true
func save() -> void: if slot and v: var f := FileAccess.open(_file(slot) + ".new", FileAccess.WRITE); f.store_string(JSON.stringify(v.pack())); f.close(); DirAccess.rename_absolute(_file(slot) + ".new", _file(slot)); _save = 0
func _show(nv: Village) -> void:
	v = nv; view.show_village(v); view.jump(Vector3(v.land.start.x, 0, v.land.start.y), 9.0); ui._bar_rank = -1; ui.refresh(); v.said.connect(func(t, good): ui.say(t, good)); v.changed.connect(ui.refresh); v.ranked.connect(func(r): ui.say("Your village is now a %s! New buildings are open." % Defs.RANKS[r].name, true); if ui.shelf.visible: ui.show_shelf()); _seen = 0; _slow = 0
func resume() -> void: running = true; ui.close(); ui.refresh()
func to_start() -> void: stop_building(); save(); running = false; ui.start(slot > 0)
func new_village() -> void:
	for i in range(1, 6): if not FileAccess.file_exists(_file(i)): save(); slot = i; _show(Village.new(randi() % 1000000)); save(); speed = 1; resume(); return
	ui.villages(true)
func play(i: int) -> void: save(); if i == slot or _load(i): resume()
func forget(i: int) -> void: DirAccess.remove_absolute(_file(i)); if i == slot: slot = 0
func quit() -> void: save(); get_tree().quit()
func _notification(w: int) -> void: if w == NOTIFICATION_WM_CLOSE_REQUEST: quit()
func set_opt(k: String, x: bool) -> void:
	opt[k] = x; if k == "light": opt.chosen = true; view.set_light(x)
	var f := FileAccess.open("user://settings.json", FileAccess.WRITE); f.store_string(JSON.stringify(opt))
func is_full() -> bool: return DisplayServer.window_get_mode() in [DisplayServer.WINDOW_MODE_FULLSCREEN, DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN]
func flip_screen() -> void: DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_MAXIMIZED if is_full() else DisplayServer.WINDOW_MODE_FULLSCREEN)
func set_speed(i: int) -> void: speed = i; ui.refresh()
# ---- building
func start_building() -> void: if mode == "look": mode = "choose"; view.building = true; ui.show_shelf(); _mark = ""
func stop_building() -> void: _let_go(); mode = "look"; picked = ""; view.building = false; ui.hide_shelf()
func _let_go() -> void: plan = {}; held = {}; view.hide_ghost(); _mark = ""
func pick(t: String) -> void: # from the shelf
	_let_go(); if t == picked: t = ""
	picked = t; mode = "choose"
	if t in ["road", "clear"]: mode = t
	elif t == "move": mode = "move"
	elif t != "":
		var why := v.why_not(t); if why != "": picked = ""; ui.say(why + ".")
		else: mode = "place"; var f: Dictionary = Defs.B[t]; held = {"type": t, "x": -99, "y": 0, "w": f.w, "d": f.d, "lv": 1, "var": (v.next * 7 + v.seed) % int(f.get("variants", 1)), "id": 0}
	ui.show_shelf()
func carry(o: Dictionary) -> void: ui.close(); start_building(); ui.cat = "tools"; picked = "move"; mode = "move"; held = o.duplicate(); ui.show_shelf()
func upgrade(o: Dictionary) -> void:
	if v.upgrade(o): ui.close(); view.goto = View.middle(o); ui.say("%s is ready." % v.level(o).name, true)
func take_away(o: Dictionary) -> void: v.remove(o); ui.close()
func plan_cost() -> Dictionary:
	var c := {"gold": 0, "wood": 0}
	for q in plan: var k := v.road_cost(q.x, q.y); c.gold += k.gold; c.wood += k.get("wood", 0)
	if c.wood == 0: c.erase("wood")
	return c
func drop_plan() -> void: plan = {}; _mark = ""; ui.show_shelf()
func do_plan() -> void:
	var n := plan.size(); if n == 0: return
	if mode == "road":
		var k := v.build_roads(plan.keys())
		if k < n: ui.say("Built %d of %d. The rest needs more gold%s." % [k, n, " or wood" if plan_cost().has("wood") else ""])
	else: v.clear(plan.keys(), view.wild_at)
	drop_plan()
func _paint(q: Vector2i) -> void: # every tile on the way from the last one, never only corner to corner
	if _last.x == -99: _last = q
	var p := _last
	while true:
		if _erase: plan.erase(p)
		elif v.can_road(p.x, p.y) if mode == "road" else v.can_clear(p.x, p.y, view.wild_at): plan[p] = true
		if p == q: break
		if absi(q.x - p.x) >= absi(q.y - p.y): p.x += signi(q.x - p.x)
		else: p.y += signi(q.y - p.y)
	_last = q; _mark = ""
func _click(q: Vector2i) -> void:
	if mode == "place" or (mode == "move" and not held.is_empty()):
		if held.x < -50: return
		var why := v.spot(held.type, held.x, held.y, held.id); if why != "": ui.say(why + "."); return
		if mode == "move": v.move(v.b[held.id], held.x, held.y); held = {}; view.hide_ghost(); _mark = ""; return
		var t := picked; var o := v.place(t, held.x, held.y); if o.is_empty(): ui.say(v.why_not(t) + "."); return
		if Defs.B[t].road and not v.on_road(o): ui.say("Now give it a road.")
		if v.why_not(t) != "": pick("") # nothing left for another one
		_mark = ""; return
	var o := _on(q)
	if o.is_empty(): return
	if mode == "move": held = o.duplicate(); _mark = ""
	elif mode in ["look", "choose"]: stop_building(); ui.building(o)
func _on(q: Vector2i) -> Dictionary: return v.b[v.bld[q.y * 48 + q.x]] if Village.inside(q.x, q.y) and v.bld[q.y * 48 + q.x] else {}
func cancel() -> void:
	if ui.on_page(): ui.back.call()
	elif not plan.is_empty(): drop_plan()
	elif mode == "move" and not held.is_empty(): held = {}; view.hide_ghost(); _mark = ""
	elif picked != "": pick("")
	elif mode != "look": stop_building()
	else: to_start()
# ---- mouse and keys
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_ESCAPE: cancel()
			KEY_F11: flip_screen()
			KEY_SPACE: if not ui.on_page(): set_speed(0 if speed else 1)
			KEY_1: set_speed(1)
			KEY_2: set_speed(2)
			KEY_3: set_speed(3)
			KEY_B:
				if ui.on_page(): return
				if mode == "look": start_building()
				else: stop_building()
			KEY_R: if not ui.on_page(): start_building(); ui.cat = "tools"; picked = ""; pick("road")
			KEY_ENTER, KEY_KP_ENTER: if mode in ["road", "clear"]: do_plan()
	if ui.on_page(): return
	if e is InputEventMouseButton:
		var paint := mode in ["road", "clear"]
		if e.button_index == MOUSE_BUTTON_WHEEL_UP and e.pressed: _zoom(.88, e.position)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN and e.pressed: _zoom(1.136, e.position)
		elif e.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT, MOUSE_BUTTON_MIDDLE]:
			var left: bool = e.button_index == MOUSE_BUTTON_LEFT
			if e.pressed:
				_drag = e.position; _moved = false
				if left and paint: var q := view.tile(e.position); _erase = plan.has(q); _last = Vector2i(-99, -99); _paint(q)
			else:
				var was := _drag; _drag = Vector2.INF
				if was == Vector2.INF: return
				if left and paint: ui.show_shelf()
				elif left and not _moved: _aim(e.position); _click(view.tile(e.position))
				elif not _moved and e.button_index == MOUSE_BUTTON_RIGHT and mode != "look": cancel()
	elif e is InputEventMouseMotion:
		if _drag != Vector2.INF and e.button_mask & MOUSE_BUTTON_MASK_LEFT and mode in ["road", "clear"]: _paint(view.tile(e.position))
		elif _drag != Vector2.INF and e.button_mask != 0:
			if not _moved and e.position.distance_to(_drag) > 7: _moved = true
			if _moved: view.goto += view.ground_at(e.position - e.relative) - view.ground_at(e.position); view.at = view.goto
	elif e is InputEventMagnifyGesture: _zoom(1.0 / e.factor, e.position)
	elif e is InputEventPanGesture: _zoom(1.0 + e.delta.y * .04, e.position)
func _zoom(k: float, p: Vector2) -> void: # towards the mouse
	var was := view.zoom; view.zoom = clampf(view.zoom * k, 4.0, 19.0); var c := view.ground_at(get_viewport().get_visible_rect().size / 2); view.goto += (view.ground_at(p) - c) * (was - view.zoom) / view.size
func _aim(p: Vector2) -> void: # the thing in your hand follows the mouse
	if held.is_empty(): return
	var g := view.ground_at(p); var x := roundi(g.x + 24 - held.w * .5); var y := roundi(g.z + 24 - held.d * .5); held.x = x; held.y = y
func _process(dt: float) -> void:
	if v == null: return
	var go := running and not ui.on_page(); var s := speed if go else 0; if s: v.update(minf(dt, .1) * s)
	if go:
		var k := Vector2(Input.get_axis("ui_left", "ui_right") + float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)), Input.get_axis("ui_up", "ui_down") + float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W))); if k != Vector2.ZERO: view.goto += (Vector3(1, 0, -1) * k.x + Vector3(1, 0, 1) * k.y * 1.4) * view.size * dt * .75
		var over := get_viewport().gui_get_hovered_control(); var m := get_viewport().get_mouse_position()
		if not held.is_empty() and (over == null or over == ui.hud): _aim(m)
		if not held.is_empty() and held.x > -50: view.show_ghost(held, v.spot(held.type, held.x, held.y, held.id) == "", dt)
		_save += dt; if _save > 20: save()
		_seen += dt; if _seen > 4 and not opt.chosen and not opt.light: _slow = _slow + dt if Engine.get_frames_per_second() < 28 else maxf(0, _slow - dt * 2); if _slow > 5: set_opt("light", true); ui.say("Lighter graphics are on now, so the game runs smoothly. You can change it in Settings.")
	view.frame(dt, s if s else (.6 if ui.on_page() else 0.0)); if view.building: _marks()
	_bar -= dt; if _bar < 0: _bar = .5; ui.perf.visible = opt.perf; ui.perf.text = "%d pictures a second, %s graphics" % [Engine.get_frames_per_second(), "light" if opt.light else "full"]
func _marks() -> void:
	var key := "%s%d%d%d%d%s" % [mode, held.get("x", -99), held.get("y", -99), plan.size(), v.b.size(), str(v.road_count())]; if key == _mark: return
	_mark = key; var l := {}; var hot: bool = mode == "road" or mode == "clear"
	for i in 48 * 48: if v.road[i]: l[Vector2i(i % 48, i / 48)] = Color(1, .84, .5, .55 if hot else .3)
	for o in v.b.values(): for q in v.tiles(o.x, o.y, o.w, o.d): l[q] = Color(1, .95, .82, .5)
	for q in plan: l[q] = Color(.66, .95, .5, .9) if mode == "road" else Color(1, .62, .4, .85)
	if not held.is_empty() and held.x > -50:
		var r: float = v.stat(held, "reach"); if r > 0: for y in range(held.y - r, held.y + held.d + r): for x in range(held.x - r, held.x + held.w + r): var q := Vector2i(x, y); var o := _on(q); l[q] = Color(.72, 1, .62, .8) if not o.is_empty() and o.type == "cottage" else (l.get(q, Color(.62, .85, 1, .24)) as Color)
		var good := v.spot(held.type, held.x, held.y, held.id) == ""; for q in v.tiles(held.x, held.y, held.w, held.d): l[q] = Color(.66, .95, .5, .95) if good else Color(1, .4, .28, .95)
	view.mark(l)
