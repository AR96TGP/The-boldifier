extends CanvasLayer
# Only in the test version: how fast the game runs, old models or new ones, and a speed test of about a minute.
const VIEWS := [["Close", 5.0, 0.0], ["Middle", 13.0, 0.0], ["Wide", 99.0, 0.0], ["Turning", 13.0, 1.0]]
var face := FontFile.new(); var g: Node; var line: Label; var swap: Button; var go: Button; var page: PanelContainer; var body: Label; var testing := false; var bar: PanelContainer
var _t := 0.0; var _n := 0; var stay := 4.0; var rest := 1.5
func _ready() -> void:
	layer = 50; process_mode = PROCESS_MODE_ALWAYS; bar = _box(); bar.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); bar.grow_horizontal = Control.GROW_DIRECTION_BOTH; bar.grow_vertical = Control.GROW_DIRECTION_BEGIN; bar.offset_bottom = -112
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 14); bar.add_child(h); line = _label(20); line.custom_minimum_size.x = 300; h.add_child(line); swap = _button(h, _swap); go = _button(h, _test); go.text = "Speed test"
	page = _box(); page.set_anchors_and_offsets_preset(Control.PRESET_CENTER); page.grow_horizontal = Control.GROW_DIRECTION_BOTH; page.grow_vertical = Control.GROW_DIRECTION_BOTH; page.visible = false
	var c := VBoxContainer.new(); c.add_theme_constant_override("separation", 18); page.add_child(c); body = _label(22); c.add_child(body); var b := _button(c, func(): page.hide()); b.text = "Close"
	RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true); _names()
func _box() -> PanelContainer:
	var p := PanelContainer.new(); var s := StyleBoxFlat.new(); s.bg_color = Color(.12, .08, .05, .88); s.set_corner_radius_all(12); s.set_content_margin_all(12); s.border_color = Color("#b98b4d"); s.set_border_width_all(1); p.add_theme_stylebox_override("panel", s); add_child(p); return p
func _label(n: int) -> Label:
	var l := Label.new(); l.add_theme_font_override("font", load("res://fonts/book-400.woff2")); l.add_theme_font_size_override("font_size", n); l.add_theme_color_override("font_color", Color("#f6e8cf")); return l
func _button(p: Node, f: Callable) -> Button:
	var b := Button.new(); b.focus_mode = Control.FOCUS_NONE; b.add_theme_font_override("font", load("res://fonts/book-700.woff2")); b.add_theme_font_size_override("font_size", 20); b.pressed.connect(f); p.add_child(b); return b
func _names() -> void:
	_t = 1.0; _n = 60; swap.text = "Show the new models" if View.before else "Show the old models"
func _ms() -> float: return RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid())
func _process(dt: float) -> void:
	if not g: g = get_tree().root.get_node_or_null("Main"); if not g: for n in get_tree().root.get_children(): if n.scene_file_path == "res://main.tscn": g = n
	bar.visible = g != null and g.running and not testing and not page.visible and not g.photo; _t += dt; _n += 1
	if _t > .5: line.text = "%d pictures a second   (%s)" % [roundi(_n / _t), "old models" if View.before else "new models"]; _t = 0.0; _n = 0
func _swap() -> void: wear(not View.before)
func wear(old: bool) -> void: # the whole village again with the other models, seen from the same place
	if old == View.before: return
	View.before = old; View._solid.clear(); Mason._parts.clear(); var w: View = g.view; var a := [w.goto, w.zoom, w.yaw, w.tilt]
	w.clay.shader = load("res://shaders/clay_old.gdshader" if old else "res://shaders/clay.gdshader"); g.stop_building(); g.ui.close_side(); g._show(Village.unpack(JSON.parse_string(JSON.stringify(g.v.pack())))); w.jump(a[0], a[1]); w.yaw = a[2]; w.yaw_to = a[2]; w.tilt = a[3]; w.tilt_to = a[3]; _names()
func _test() -> void:
	if testing: return
	testing = true; var w: View = g.view; var back := [w.goto, w.zoom, w.yaw, w.tilt, View.before]; var mode := DisplayServer.window_get_vsync_mode(); DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); var got := {}
	for old in [true, false]:
		wear(old)
		for q in VIEWS:
			w.jump(back[0], minf(q[1], w.most)); w.tilt = back[3]; w.tilt_to = back[3]; w.yaw = back[2]; w.yaw_to = back[2]; await get_tree().create_timer(rest).timeout
			var all := []; var card := 0.0; var end := Time.get_ticks_usec() + int(stay * 1e6); var last := Time.get_ticks_usec()
			while Time.get_ticks_usec() < end or all.size() < 3:
				if q[2]: w.yaw += get_process_delta_time() * .8; w.yaw_to = w.yaw
				await get_tree().process_frame; var now := Time.get_ticks_usec(); g._slow = 0.0; all.append((now - last) / 1000.0); last = now; card += _ms()
			var sum := 0.0; for x in all: sum += x
			all.sort(); got[[old, q[0]]] = [1000.0 * all.size() / sum, 1000.0 / all[int((all.size() - 1) * .95)], card / all.size()]
	DisplayServer.window_set_vsync_mode(mode); wear(back[4]); w.jump(back[0], back[1]); w.yaw = back[2]; w.yaw_to = back[2]
	var s := "Speed test: pictures a second (more is better, 60 is smooth)\n%s, %s, %s people, %s graphics\n" % [RenderingServer.get_video_adapter_name(), "%d x %d" % [DisplayServer.window_get_size().x, DisplayServer.window_get_size().y], int(g.v.pop), "Light" if g.opt.light else "Full"]
	for q in VIEWS: var a: Array = got[[true, q[0]]]; var b: Array = got[[false, q[0]]]; s += "\n%s:   old %d (slowest moments %d)     new %d (slowest moments %d)     card %.1f / %.1f ms" % [q[0], a[0], a[1], b[0], b[1], a[2], b[2]]
	body.text = s + "\n\nPlease take a picture of this page."; var f := FileAccess.open("user://speed-test.txt", FileAccess.WRITE); f.store_string(s); testing = false; page.show()
