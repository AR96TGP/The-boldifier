class_name UI
extends CanvasLayer
# Everything flat: the bar at the top, the building shelf at the bottom, and the full pages.
const INK := Color("#3d2a20"); const SOFT := Color("#84705c"); const PAPER := Color("#f8efdc"); const PAPER2 := Color("#efe2c6"); const LINE := Color("#dccaa6"); const WOOD := Color("#a8653a"); const WOOD2 := Color("#8c5230"); const GOOD := Color("#5b8a3c"); const BAD := Color("#b8492f")
var g: Node; var book: Font; var bold: Font; var text: Font; var textb: Font
var hud: Control; var bar: HBoxContainer; var nums := {}; var shelf: PanelContainer; var build: Button; var goal: Label; var news: Label; var page: Control; var body: VBoxContainer; var back := Callable(); var cat := "homes"; var tip: Label; var speeds := []; var perf: Label; var sky: TextureRect; var book_button: Button; var _news_t := 0.0; var _bar_rank := -1; var _pics := {}
func _ready() -> void:
	book = load("res://fonts/book-400.woff2"); bold = load("res://fonts/book-700.woff2"); text = load("res://fonts/label-400.woff2"); textb = load("res://fonts/label-700.woff2")
	hud = Control.new(); hud.set_anchors_preset(Control.PRESET_FULL_RECT); hud.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(hud); _hud()
# ---- small pieces
func box(c: Color, r := 14, pad := 0, border := Color.TRANSPARENT, w := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(r); s.set_content_margin_all(pad); s.border_color = border; s.set_border_width_all(w); s.anti_aliasing = true; return s
func lab(s: String, size := 20, c := INK, f: Font = null) -> Label:
	var l := Label.new(); l.text = s; l.add_theme_font_override("font", f if f else text); l.add_theme_font_size_override("font_size", size); l.add_theme_color_override("font_color", c); return l
func para(s: String, size := 22, c := INK) -> Label: var l := lab(s, size, c, book); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; return l
func but(s: String, f: Callable, main := false, size := 22) -> Button:
	var b := Button.new(); b.text = s; b.add_theme_font_override("font", textb); b.add_theme_font_size_override("font_size", size); b.focus_mode = Control.FOCUS_NONE; var a := WOOD if main else PAPER2; var h := WOOD2 if main else LINE
	for k in [["normal", a], ["hover", h], ["pressed", h], ["disabled", Color(PAPER2, .6)]]: var x := box(k[1], 12); x.content_margin_left = 24; x.content_margin_right = 24; x.content_margin_top = 10; x.content_margin_bottom = 11; b.add_theme_stylebox_override(k[0], x)
	for k in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(k, PAPER if main else INK)
	b.add_theme_color_override("font_disabled_color", Color(SOFT, .8)); b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; b.pressed.connect(func(): g.sound.play("click")); b.pressed.connect(f); return b
func pic(k: String, px: int) -> TextureRect:
	if not _pics.has(k): _pics[k] = load("res://icons/%s.png" % k)
	var t := TextureRect.new(); t.texture = _pics[k]; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(px, px); t.mouse_filter = Control.MOUSE_FILTER_IGNORE; t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; return t
func row(gap := 10) -> HBoxContainer: var h := HBoxContainer.new(); h.add_theme_constant_override("separation", gap); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; return h
func col(gap := 10) -> VBoxContainer: var h := VBoxContainer.new(); h.add_theme_constant_override("separation", gap); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; return h
func gap(px: int) -> Control: var c := Control.new(); c.custom_minimum_size = Vector2(px, px); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; return c
func rule() -> ColorRect: var c := ColorRect.new(); c.color = LINE; c.custom_minimum_size.y = 1; return c
static func short(n: float) -> String: return str(floori(n)) if n < 10000 else "%.1fk" % (floorf(n / 100) / 10)
func costs(c: Dictionary, size := 19) -> HBoxContainer:
	var h := row(5)
	for k in c: h.add_child(pic(k, size + 9)); h.add_child(lab(str(c[k]), size, INK if g.v == null or g.v.res[k] >= c[k] else BAD, textb)); h.add_child(gap(3))
	return h
# ---- over the map
func _panel(c := PAPER, r := 16) -> PanelContainer: var p := PanelContainer.new(); var s := box(c, r); s.content_margin_left = 16; s.content_margin_right = 16; s.content_margin_top = 7; s.content_margin_bottom = 7; s.shadow_color = Color(.2, .12, .05, .22); s.shadow_size = 7; s.shadow_offset = Vector2(0, 3); p.add_theme_stylebox_override("panel", s); return p
func _hud() -> void:
	var top := row(8); top.set_anchors_preset(Control.PRESET_TOP_WIDE); top.offset_left = 14; top.offset_right = -14; top.offset_top = 14; hud.add_child(top)
	var p := _panel(); bar = row(5); p.add_child(bar); top.add_child(p); p.gui_input.connect(func(e): if e is InputEventMouseButton and e.pressed and e.button_index == 1: village_page()); p.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var sp := Control.new(); sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; sp.mouse_filter = Control.MOUSE_FILTER_IGNORE; top.add_child(sp); var q := _panel(); var h := row(4); q.add_child(h); top.add_child(q); sky = pic("sun", 38); h.add_child(sky); h.add_child(gap(4))
	for i in 4: var b := but(["II", "1x", "2x", "3x"][i], func(): g.set_speed(i), false, 19); b.custom_minimum_size = Vector2(40, 40); _slim(b); speeds.append(b); h.add_child(b)
	h.add_child(gap(4)); var bk := but("Recipes", func(): recipes(), false, 19); _slim(bk); h.add_child(bk); book_button = bk; var m := but("Menu", func(): g.to_start(), false, 19); _slim(m); h.add_child(m)
	var left := col(6); left.position = Vector2(20, 82); hud.add_child(left); var gp := _panel(Color(PAPER, .94), 12); goal = lab("", 20, INK, book); gp.add_child(goal); left.add_child(gp); var np := _panel(Color("#3d2a20", .88), 12); news = lab("", 20, PAPER, book); np.add_child(news); left.add_child(np); np.visible = false
	gp.mouse_filter = Control.MOUSE_FILTER_IGNORE; np.mouse_filter = Control.MOUSE_FILTER_IGNORE; gp.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; np.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	build = but("Build", func(): g.start_building(), true, 26); build.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); build.grow_horizontal = Control.GROW_DIRECTION_BOTH; build.grow_vertical = Control.GROW_DIRECTION_BEGIN; build.offset_bottom = -22; build.custom_minimum_size = Vector2(190, 58); hud.add_child(build)
	shelf = _panel(PAPER, 20); shelf.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); shelf.grow_horizontal = Control.GROW_DIRECTION_BOTH; shelf.grow_vertical = Control.GROW_DIRECTION_BEGIN; shelf.offset_bottom = -16; shelf.visible = false; hud.add_child(shelf)
	perf = lab("", 16, Color(PAPER, .9), text); perf.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .55)); perf.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT); perf.grow_horizontal = Control.GROW_DIRECTION_BEGIN; perf.grow_vertical = Control.GROW_DIRECTION_BEGIN; perf.offset_right = -14; perf.offset_bottom = -10; hud.add_child(perf)
func _slim(b: Button) -> void: for k in ["normal", "hover", "pressed", "disabled"]: var x: StyleBoxFlat = b.get_theme_stylebox(k); x.content_margin_left = 11; x.content_margin_right = 11; x.content_margin_top = 5; x.content_margin_bottom = 6
func refresh() -> void: # numbers in the bar
	var v: Village = g.v; if v == null: return
	if _bar_rank != v.rank:
		_bar_rank = v.rank; nums = {}; for c in bar.get_children(): bar.remove_child(c); c.queue_free()
		nums.rank = lab(Defs.RANKS[v.rank].name, 25, INK, bold); bar.add_child(nums.rank); bar.add_child(gap(8))
		for k in ["people", "joy"] + Defs.BAR.filter(func(r): return Defs.RES_RANK[r] <= v.rank): bar.add_child(pic(k, 34)); var c := row(5); var n := lab("0", 23, INK, textb); var d := lab("", 17, SOFT); d.size_flags_vertical = Control.SIZE_SHRINK_CENTER; c.add_child(n); c.add_child(d); c.custom_minimum_size.x = 74 if k in Defs.RES else 36; bar.add_child(c); bar.add_child(gap(2)); nums[k] = [n, d]
	nums.people[0].text = str(v.pop); nums.people[1].text = "of %d" % v.homes().room; nums.joy[0].text = str(v.happy)
	for k in Defs.RES: if nums.has(k): var d: float = v.made[k] - v.used[k]; nums[k][0].text = short(v.res[k]); nums[k][0].add_theme_color_override("font_color", BAD if v.res[k] < 1 and v.used[k] > 0 else INK); nums[k][1].text = "" if absf(d) < .5 else "%+d" % roundi(d); nums[k][1].add_theme_color_override("font_color", BAD if d < 0 else GOOD)
	goal.get_parent().visible = v.goal < Defs.GOALS.size(); if v.goal < Defs.GOALS.size(): goal.text = "Next: " + Defs.GOALS[v.goal].text
	for i in 4: var on: bool = g.speed == i; var x: StyleBoxFlat = speeds[i].get_theme_stylebox("normal"); x.bg_color = WOOD if on else PAPER2; speeds[i].add_theme_color_override("font_color", PAPER if on else INK)
	var bx: StyleBoxFlat = book_button.get_theme_stylebox("normal"); bx.bg_color = Color("#f0c05a") if g.fresh_page else PAPER2
	var dark: bool = v.clock > .78 and v.clock < .985; sky.texture = pic("moon" if dark else "sun", 10).texture
	if shelf.visible: _afford()
func say(s: String, good := false) -> void: news.text = s; news.get_parent().visible = true; news.add_theme_color_override("font_color", Color("#ffe3a1") if good else PAPER); _news_t = 6.0
func _process(dt: float) -> void: if _news_t > 0: _news_t -= dt; if _news_t <= 0: news.get_parent().visible = false
# ---- the shelf
var _cards := []
func show_shelf() -> void:
	build.visible = false; shelf.visible = true; _cards = []; for c in shelf.get_children(): shelf.remove_child(c); c.queue_free()
	var all := col(8); shelf.add_child(all); var top := row(6); all.add_child(top)
	for c in Defs.CATS: var b := but(c[1], func(): cat = c[0]; g.pick(""); show_shelf(), c[0] == cat, 20); _slim(b); top.add_child(b)
	var sp := gap(20); sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; top.add_child(sp); var x := but("Done", func(): g.stop_building(), false, 20); _slim(x); top.add_child(x)
	var line := row(10); all.add_child(line)
	for t in (Defs.TOOLS if cat == "tools" else Defs.B): if cat == "tools" or Defs.B[t].cat == cat: line.add_child(_card(t))
	var low := row(12); low.custom_minimum_size.y = 44; all.add_child(low); tip = lab("", 20, INK, book); tip.size_flags_horizontal = Control.SIZE_EXPAND_FILL; tip.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; tip.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; tip.custom_minimum_size.x = 620; low.add_child(tip)
	if g.mode in ["road", "clear"]:
		var n: int = g.plan.size(); var c := but("Undo", func(): g.drop_plan(), false, 20); c.disabled = n == 0; _slim(c); if n: if g.mode == "road": low.add_child(costs(g.plan_cost()))
		low.add_child(c); var ok := but("Build %d" % n if g.mode == "road" else "Clear %d" % n, func(): g.do_plan(), true, 22); ok.disabled = n == 0; _slim(ok); ok.custom_minimum_size.x = 130; low.add_child(ok)
	if not g.held.is_empty() and g.join.is_empty():
		var t := but("Turn (R)", func(): g.turn(), false, 20); _slim(t); low.add_child(t)
	if not g.join.is_empty(): _join_row(low); return
	_tip(g.picked)
func _join_row(low: HBoxContainer) -> void: # you try, and you confirm
	var h: Dictionary = g.home_now(); var new: bool = h.type != "house"; tip.custom_minimum_size.x = 430; var n: int = 0 if new else Homes.squares(h.shape)
	if new: tip.text = "They become %s. %s. Once it is made, there is no way back." % [Defs.a(Defs.B[h.type].name), Defs.B[h.type].gives]
	else: tip.text = "They become a %s. Click another place to try more. Once joined, a home can't be split." % Homes.NAMES[h.shape]
	if g.join.with.size() > 1: var o := but("Other choice", func(): g.next_mate(), false, 20); _slim(o); low.add_child(o)
	if h.ways > 1: var t := but("Turn (R)", func(): g.turn(), false, 20); _slim(t); low.add_child(t)
	var c := but("Cancel", func(): g.leave_join(), false, 20); _slim(c); low.add_child(c); var a := but("Stay neighbours", func(): g.stay_apart(), false, 20); _slim(a); low.add_child(a); var y := but("Make " + Defs.a(Defs.B[h.type].name) if new else "Join %d houses" % n, func(): g.confirm_join(), true, 22); _slim(y); y.custom_minimum_size.x = 160; low.add_child(y)
func _card(t: String) -> Button:
	var tool := Defs.TOOLS.has(t); var f: Dictionary = Defs.TOOLS[t] if tool else Defs.B[t]; var on: bool = g.picked == t; var locked: bool = not tool and f.rank > g.v.rank; var b := Button.new(); b.focus_mode = Control.FOCUS_NONE; b.custom_minimum_size = Vector2(164, 168); b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	for k in [["normal", PAPER2 if not on else Color("#f6d896")], ["hover", LINE if not on else Color("#f6d896")], ["pressed", LINE]]: b.add_theme_stylebox_override(k[0], box(k[1], 14, 0, WOOD if on else Color.TRANSPARENT, 3 if on else 0))
	var c := col(1); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.offset_top = 6; c.offset_bottom = -8; c.alignment = BoxContainer.ALIGNMENT_CENTER; b.add_child(c); var p := pic(t if tool else t + "_1", 92); c.add_child(p); var n := lab(f.name, 19, INK, textb); n.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; c.add_child(n)
	if locked: var l := lab(Defs.RANKS[f.rank].name + " first", 17, SOFT); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; c.add_child(l); p.modulate = Color(1, 1, 1, .4)
	elif not tool: var h := costs(f.cost, 17 if f.cost.size() < 3 else 16); h.add_theme_constant_override("separation", 3 if f.cost.size() < 3 else 1); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(h); _cards.append([t, p, h])
	else: var h2 := gap(20); c.add_child(h2)
	b.pressed.connect(func(): g.pick(t)); b.mouse_entered.connect(func(): _tip(t)); b.mouse_exited.connect(func(): _tip(g.picked)); return b
func _tip(t: String) -> void:
	if not is_instance_valid(tip): return
	if t == "": tip.text = "Choose what to build. Right click or Esc puts it back."; return
	var f: Dictionary = Defs.TOOLS.get(t, {}) if Defs.TOOLS.has(t) else Defs.B[t]; var why := "" if Defs.TOOLS.has(t) else g.v.why_not(t) as String; tip.text = f.gives + ". " + f.text + (" " + why + "." if why != "" else "")
func wish(k: String) -> void: # while two buildings glow: what is still missing
	if is_instance_valid(tip) and g.v.book.get(k, 0) == 1: var q: Array = g.v.story(k); tip.text = "They glow! %s (%d of %d)" % [Defs.RECIPES[k].quest, q[0], q[1]]
func no_room(k: String) -> void: if is_instance_valid(tip): tip.text = "There is no room here for %s. It needs %d by %d tiles, so leave a little space around them." % [Defs.a(Defs.B[k].name), Defs.B[k].w, Defs.B[k].d]
func _afford() -> void:
	for c in _cards: c[1].modulate = Color.WHITE if g.v.has_all(Defs.B[c[0]].cost) else Color(1, 1, 1, .5)
func hide_shelf() -> void: shelf.visible = false; build.visible = true
# ---- full pages
func open(title: String, on_back := Callable(), back_text := "Back") -> VBoxContainer:
	if g.sound: g.sound.play("page")
	close(); hud.visible = false; page = Control.new(); page.set_anchors_preset(Control.PRESET_FULL_RECT); page.mouse_filter = Control.MOUSE_FILTER_STOP; add_child(page); var bg := ColorRect.new(); bg.color = PAPER; bg.set_anchors_preset(Control.PRESET_FULL_RECT); page.add_child(bg); back = on_back if on_back.is_valid() else close
	var m := MarginContainer.new(); m.set_anchors_preset(Control.PRESET_FULL_RECT); for k in ["left", "right"]: m.add_theme_constant_override("margin_" + k, 90)
	m.add_theme_constant_override("margin_top", 40); m.add_theme_constant_override("margin_bottom", 40); page.add_child(m); var c := col(18); m.add_child(c); var h := row(24); c.add_child(h); h.add_child(but(back_text, func(): back.call())); var t := lab(title, 46, INK, bold); h.add_child(t); c.add_child(rule()); body = col(14); body.size_flags_vertical = Control.SIZE_EXPAND_FILL; c.add_child(body); return body
func close() -> void: if page: page.queue_free(); page = null; hud.visible = true; back = Callable()
func on_page() -> bool: return page != null
func start(can_go: bool) -> void: # the village lies behind it
	close(); hud.visible = false; page = Control.new(); page.set_anchors_preset(Control.PRESET_FULL_RECT); page.mouse_filter = Control.MOUSE_FILTER_STOP; add_child(page); back = g.resume if can_go else func(): pass
	var gr := Gradient.new(); gr.colors = [PAPER, Color(PAPER, .97), Color(PAPER, 0)]; gr.offsets = [0, .55, 1]; var gt := GradientTexture2D.new(); gt.gradient = gr; gt.width = 512; gt.height = 4; var bg := TextureRect.new(); bg.texture = gt; bg.set_anchors_preset(Control.PRESET_LEFT_WIDE); bg.offset_right = 900; bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; page.add_child(bg)
	var c := col(14); c.set_anchors_and_offsets_preset(Control.PRESET_LEFT_WIDE); c.alignment = BoxContainer.ALIGNMENT_CENTER; c.offset_left = 110; c.offset_right = 700; c.offset_bottom = -30; page.add_child(c); c.add_child(lab("Hearthwood", 92, WOOD2, bold)); var s := lab("A small village by the river", 28, SOFT, book); c.add_child(s); c.add_child(gap(26))
	if can_go: c.add_child(but("Continue", g.resume, true, 28)); c.add_child(but("New village", g.new_village, false, 24)); c.add_child(but("My villages", villages, false, 24))
	else: c.add_child(but("Start a village", g.new_village, true, 28))
	c.add_child(but("How to play", help, false, 24)); c.add_child(but("Settings", settings, false, 24)); c.add_child(but("Save and quit" if can_go else "Quit", g.quit, false, 24)); for b in c.get_children(): if b is Button: b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; b.custom_minimum_size.x = 340
	var ver := lab("Version " + str(ProjectSettings.get_setting("application/config/version")), 18, SOFT); ver.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); ver.grow_vertical = Control.GROW_DIRECTION_BEGIN; ver.offset_left = 112; ver.offset_bottom = -24; page.add_child(ver)
func villages(full := false) -> void:
	var b := open("My villages", g.to_start); if full: b.add_child(para("All 5 places are taken. Remove a village to make room for a new one.", 24, BAD))
	for i in range(1, 6):
		var s: Dictionary = g.peek(i); var h := row(20); h.custom_minimum_size.y = 84; b.add_child(h)
		if s.is_empty(): h.add_child(lab("Place %d is free" % i, 25, SOFT, book))
		else:
			h.add_child(pic(["house_1", "home_corner_1", "home_zig_2", "home_ell_3"][clampi(int(s.rank), 0, 3)], 80)); var c := col(0); c.size_flags_vertical = Control.SIZE_SHRINK_CENTER; c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(c); c.add_child(lab("%s with %d villagers" % [Defs.RANKS[int(s.rank)].name, int(s.pop)], 28, INK, bold)); c.add_child(lab("%d buildings, played for %d minutes" % [s.b.size(), int(s.played / 60)], 20, SOFT))
			var sure := [false]; var r := but("Remove", func(): pass); r.size_flags_vertical = Control.SIZE_SHRINK_CENTER; r.pressed.connect(func(): _sure(sure, r, func(): g.forget(i); villages())); h.add_child(r); var p := but("Play", func(): g.play(i), i == g.slot); p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(p)
		b.add_child(rule())
func settings() -> void:
	var b := open("Settings", g.to_start); var line := func(t: String, d: String, x: Button): var h := row(20); h.custom_minimum_size.y = 84; b.add_child(h); var c := col(0); c.size_flags_vertical = Control.SIZE_SHRINK_CENTER; c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(c); c.add_child(lab(t, 27, INK, bold)); c.add_child(lab(d, 20, SOFT)); x.size_flags_vertical = Control.SIZE_SHRINK_CENTER; x.custom_minimum_size.x = 170; h.add_child(x); b.add_child(rule())
	line.call("Music", "Three calm pieces, with long pauses in between.", but(Sound.STEP_NAMES[g.sound.music], func(): g.louder("music"); settings()))
	line.call("Sounds", "The river, birds, crickets, and everything you build.", but(Sound.STEP_NAMES[g.sound.sounds], func(): g.louder("sounds"); settings()))
	line.call("Graphics", "This game runs on: " + RenderingServer.get_video_adapter_name() + ". Light has no reflections in the water and looks a little softer, but runs much faster.", but("Light" if g.opt.light else "Full", func(): g.set_opt("light", not g.opt.light); settings()))
	line.call("Screen", "F11 does the same at any time.", but("Whole screen" if g.is_full() else "Window", func(): g.flip_screen(); settings()))
	line.call("Show the speed", "Pictures per second, in the corner. 60 is perfect, 30 is fine.", but("Shown" if g.opt.perf else "Hidden", func(): g.set_opt("perf", not g.opt.perf); settings()))
func help() -> void:
	var b := open("How to play", g.to_start); var h := row(70); b.add_child(h)
	for part in [["The mouse", ["Hold the left button and drag to move the map.", "Turn the wheel to come closer or go further away.", "Click a building to see what it does.", "Right click or Esc puts down what you are holding."]], ["The village", ["Homes, farms and workshops need a road beside them.", "People move in when there is a free home and enough food.", "Hold two different buildings together. If they glow, they can become something new.", "Hold a house beside another to join them, up to four. Click a home to add stories or a garden."]], ["The keys", ["B opens the building shelf, R is for roads.", "While you hold a building, R turns it.", "Space pauses. 1, 2 and 3 set the speed.", "K opens your recipe book.", "W A S D or the arrows move the map.", "F11 changes between window and whole screen."]]]:
		var c := col(12); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(c); c.add_child(lab(part[0], 32, WOOD2, bold)); for s in part[1]: c.add_child(para(s, 23))
func village_page() -> void:
	var v: Village = g.v; var b := open("Your " + Defs.RANKS[v.rank].name); b.add_child(para(Defs.RANKS[v.rank].text, 25, SOFT)); var h := row(80); b.add_child(h); var c := col(9); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(c); c.add_child(lab("Goods, each minute", 30, WOOD2, bold))
	for k in Defs.RES.filter(func(r): return Defs.RES_RANK[r] <= v.rank): var l := row(12); l.add_child(pic(k, 38)); var n := lab(Defs.RES_NAMES[k], 23); n.custom_minimum_size.x = 100; l.add_child(n); var x := lab(short(v.res[k]), 23, INK, textb); x.custom_minimum_size.x = 80; l.add_child(x); l.add_child(lab("+%d" % roundi(v.made[k]), 22, GOOD)); l.add_child(lab("-%d" % roundi(v.used[k]), 22, BAD)); c.add_child(l)
	var d := col(9); d.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(d); d.add_child(lab("People", 30, WOOD2, bold)); var room: int = v.homes().room; d.add_child(para("%d villagers live here, and there is room for %d." % [v.pop, room], 23)); d.add_child(para("There is work for %d. " % v.jobs() + ("Some buildings wait for workers: build more homes." if v.jobs() > v.pop else "Everything has its workers."), 23))
	if v.rank < 3: var n: Dictionary = Defs.RANKS[v.rank + 1]; d.add_child(para("To become a %s you need %d villagers" % [n.name, n.pop] + (" and %d homes with 2 stories. You have %d." % [n.houses, v.homes().houses] if n.houses else "."), 23))
	d.add_child(gap(10)); d.add_child(lab("Happiness: %d of 100" % v.happy, 30, WOOD2, bold)); for q in v.joy_parts(): d.add_child(lab("%+d   %s" % [q[1], q[0]], 22, INK if q[1] >= 0 else BAD))
	d.add_child(para("Wells, gardens, benches, markets and taverns are nice places. Happy people pay more and move in sooner.", 21, SOFT))
func building(o: Dictionary) -> void:
	if o.type == "house": home(o); return
	var v: Village = g.v; var f: Dictionary = Defs.B[o.type]; var b := open(f.name); var h := row(60); h.size_flags_vertical = Control.SIZE_EXPAND_FILL; b.add_child(h)
	var p := Preview.new(); p.g = g; p.custom_minimum_size = Vector2(560, 560); p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(p); p.show_it(o); var c := col(12); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(c)
	c.add_child(para(f.text, 27)); var w: Dictionary = v.work.get(o.id, {})
	if f.has("makes"): c.add_child(_makes(f))
	if f.has("workers"): c.add_child(lab("Workers: %d of %d" % [v.staff().get(o.id, 0), f.workers], 23))
	if f.has("people"): c.add_child(lab("Home for %d, and they do all the work" % f.people, 23))
	if v.stat(o, "joy") > 0: c.add_child(lab("Makes people happier (+%d)" % v.stat(o, "joy"), 23))
	if v.stat(o, "party") > 0: c.add_child(lab("Every evening the whole village is happier (+%d)" % v.stat(o, "party"), 23))
	if v.stat(o, "reach") > 0: c.add_child(lab("Reaches %d tiles around it" % v.stat(o, "reach"), 23))
	if v.stat(o, "tax") > 0: c.add_child(lab("Taxes +%d%%" % roundi(v.stat(o, "tax") * 100), 23))
	if f.road and not v.on_road(o): c.add_child(para("It has no road beside it, so nothing happens here yet.", 24, BAD))
	elif w.get("why", "") == "people": c.add_child(para("Nobody has time to work here. More homes bring more people.", 24, BAD))
	elif w.get("why", "") != "": c.add_child(para("It waits for more %s." % w.why, 24, BAD))
	if f.cat == "recipe": c.add_child(lab("Born from a %s and a %s" % Defs.RECIPES[o.type].of.map(func(t): return Defs.B[t].name), 21, SOFT, book))
	else: # what it could become: the recipes you know, and a hint when there is more
		var some := Defs.RECIPES.keys().filter(func(k): return o.type in Defs.RECIPES[k].of); var known := some.filter(func(k): return v.book.get(k, 0) == 2)
		if not some.is_empty(): c.add_child(gap(4)); c.add_child(rule()); c.add_child(gap(4))
		for k in known: var of: Array = Defs.RECIPES[k].of; var r := row(14); r.add_child(pic(k + "_1", 74)); var q := lab("With %s it becomes %s" % [Defs.a(Defs.B[of[1] if of[0] == o.type else of[0]].name), Defs.a(Defs.B[k].name)], 23, INK, book); q.size_flags_vertical = Control.SIZE_SHRINK_CENTER; r.add_child(q); c.add_child(r)
		if known.size() < some.size(): c.add_child(para("Hold it beside other buildings and watch for a glow. It can still become something %s." % ("new" if known.is_empty() else "else"), 23, SOFT))
	c.add_child(gap(8)); var a := row(12); c.add_child(a); a.add_child(but("Move", func(): g.carry(o))); var sure := [false]; var rm := but("Demolish", func(): pass); a.add_child(rm); c.add_child(lab(_back_text(o), 19, SOFT)); rm.pressed.connect(func(): _sure(sure, rm, func(): g.take_away(o)))
func _makes(f: Dictionary) -> HBoxContainer:
	var l := row(8)
	for k in f.get("uses", {}): l.add_child(lab("Uses", 23)); l.add_child(lab(str(roundi(f.uses[k])), 25, INK, textb)); l.add_child(pic(k, 36)); l.add_child(gap(6))
	if f.has("makes"): l.add_child(lab("Makes", 23))
	for k in f.get("makes", {}): l.add_child(lab(str(roundi(f.makes[k])), 25, INK, textb)); l.add_child(pic(k, 36))
	l.add_child(lab("a minute", 23)); return l
# ---- the recipe book
func _shadow(k: String, px: int) -> TextureRect: # a page that is not filled yet only shows a dark shape
	var p := pic(k + "_1", px); if g.v.book.get(k, 0) < 2: p.modulate = Color(.13, .08, .05, .78 if g.v.book.has(k) else .0)
	return p
func recipes() -> void:
	var v: Village = g.v; g.fresh_page = false; var b := open("Recipe book"); var n := v.book.values().count(2); b.add_child(para("Hold two different buildings together. If they glow, a shadow appears here, and somebody in the village tells you a wish. %d of %d pages are filled." % [n, Defs.RECIPES.size()], 24, SOFT))
	var gr := GridContainer.new(); gr.columns = 4; gr.add_theme_constant_override("h_separation", 22); gr.add_theme_constant_override("v_separation", 18); b.add_child(gr); gr.size_flags_vertical = Control.SIZE_EXPAND_FILL
	for k in Defs.RECIPES:
		var how: int = v.book.get(k, 0); var c := Button.new(); c.focus_mode = Control.FOCUS_NONE; c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.custom_minimum_size = Vector2(0, 292); c.disabled = how == 0
		for q in [["normal", PAPER2], ["hover", LINE], ["pressed", LINE], ["disabled", Color(PAPER2, .45)]]: c.add_theme_stylebox_override(q[0], box(q[1], 16))
		if how: c.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; c.pressed.connect(func(): recipe(k))
		var x := col(2); x.set_anchors_preset(Control.PRESET_FULL_RECT); x.offset_top = 8; x.offset_bottom = -10; x.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(x); gr.add_child(c)
		if how == 0: var m := lab("?", 90, Color(SOFT, .45), bold); m.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; x.add_child(m); continue
		x.add_child(_shadow(k, 196)); var t := lab(Defs.B[k].name if how == 2 else Defs.RECIPES[k].who, 24, INK, bold); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; x.add_child(t); var of: Array = Defs.RECIPES[k].of; var st: Array = v.story(k)
		var u := lab("%s + %s" % [Defs.B[of[0]].name, Defs.B[of[1]].name] if how == 2 else Defs.wishes(k) + ": %d of %d" % st, 18, SOFT); u.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; x.add_child(u)
func recipe(k: String) -> void: # one page of the book
	var v: Village = g.v; var known: bool = v.book.get(k, 0) == 2; var f: Dictionary = Defs.B[k]; var q: Dictionary = Defs.RECIPES[k]; var b := open(f.name if known else q.who, recipes); var h := row(60); h.size_flags_vertical = Control.SIZE_EXPAND_FILL; b.add_child(h); var p := _shadow(k, 540); p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(p)
	var c := col(14); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(c); var r := row(14); c.add_child(r); r.add_child(pic(q.of[0] + "_1", 120)); var plus := lab("+", 44, SOFT, bold); plus.size_flags_vertical = Control.SIZE_SHRINK_CENTER; r.add_child(plus); r.add_child(pic(q.of[1] + "_1", 120)); c.add_child(lab("%s and %s" % [Defs.B[q.of[0]].name, Defs.B[q.of[1]].name], 23, SOFT)); c.add_child(gap(4))
	if known: c.add_child(lab(f.gives, 30, INK, bold)); c.add_child(para(f.text, 26)); if f.has("makes"): c.add_child(_makes(f))
	if known: c.add_child(para("Hold one beside the other, and confirm. You can make as many as you like.", 23, SOFT)); return
	var st := v.story(k); c.add_child(para(q.quest, 29)); var bar_ := ProgressBar.new(); bar_.max_value = st[1]; bar_.value = st[0]; bar_.show_percentage = false; bar_.custom_minimum_size = Vector2(0, 16); bar_.add_theme_stylebox_override("background", box(PAPER2, 8)); bar_.add_theme_stylebox_override("fill", box(Color("#e0a63e"), 8)); c.add_child(bar_); c.add_child(lab("%d of %d" % st, 24, INK, textb))
	if st[0] >= st[1]: c.add_child(para({"morning": "Everything is ready. Now wait for the morning.", "evening": "Everything is ready. Now wait for the evening.", "": "Everything is ready!"}[q.when], 24, GOOD))
func _back_text(o: Dictionary) -> String: return "It is new: demolish it today and you get everything back." if g.v.is_new(o) else "Demolishing gives back half of what it cost."
func home(o: Dictionary) -> void: # a home: what it is, and how it can grow
	var v: Village = g.v; var b := open(v.name_of(o)); var h := row(60); h.size_flags_vertical = Control.SIZE_EXPAND_FILL; b.add_child(h); var p := Preview.new(); p.g = g; p.custom_minimum_size = Vector2(560, 560); p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(p); p.show_it(o)
	var c := col(11); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(c); var n := Homes.squares(o.shape); c.add_child(lab("%s, %s" % ["One house" if n == 1 else "%d houses joined" % n, "one story" if o.lv == 1 else "%d stories" % o.lv], 22, SOFT, textb))
	c.add_child(lab("Room for %d people" % v.room(o), 27, INK, book)); c.add_child(lab("Each pays %.1f gold a minute" % v.pays(o) + (", a little more because of the garden" if o.garden else ""), 23))
	if not v.on_road(o): c.add_child(para("It has no road beside it, so nobody lives here yet.", 24, BAD))
	elif n < Homes.MOST and o.lv == 1: c.add_child(para("Hold another house beside it to join them, up to four together.", 23, SOFT))
	c.add_child(gap(4)); c.add_child(rule()); c.add_child(gap(4))
	if o.lv < 4:
		var need: Dictionary = Defs.STORY[o.lv + 1]; var up := o.duplicate(); up.lv = o.lv + 1; c.add_child(lab("The %s story" % ["", "", "second", "third", "fourth"][o.lv + 1], 29, INK, bold)); c.add_child(lab("Room for %d more" % (v.room(up) - v.room(o)), 23)); c.add_child(costs(v.story_cost(o), 22))
		for q in [["A road beside it", v.on_road(o)], ["A %s nearby" % Defs.B[need.near].name, v.near(o, need.near)]] + ([["Bread for the people", v.res.bread >= 5 and v.bread_ok]] if o.lv == 2 else []): c.add_child(lab(("Yes   " if q[1] else "Not yet   ") + q[0], 21, GOOD if q[1] else BAD))
		var a := but("Add a story", func(): g.add_story(o), true, 25); a.disabled = v.why_no_story(o) != ""; a.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; a.custom_minimum_size.x = 210; c.add_child(a); a.mouse_entered.connect(func(): p.show_it(up)); a.mouse_exited.connect(func(): p.show_it(o))
	else: c.add_child(lab("Four stories is as high as it can be.", 24, SOFT, book))
	if not o.garden and not Homes.garden(o.shape, o.turn).is_empty():
		c.add_child(gap(4)); var r := row(14); c.add_child(r); var green := o.duplicate(); green.garden = true; var e := but("Plant a garden", func(): g.plant(o)); e.disabled = v.why_no_garden(o) != ""; r.add_child(e); r.add_child(costs(v.garden_cost(o), 21)); var t := lab("Fills the corner" if v.why_no_garden(o) == "" else v.why_no_garden(o), 20, SOFT if v.why_no_garden(o) == "" else BAD); t.size_flags_vertical = Control.SIZE_SHRINK_CENTER; r.add_child(t); e.mouse_entered.connect(func(): p.show_it(green)); e.mouse_exited.connect(func(): p.show_it(o))
	c.add_child(gap(6)); var w := row(12); c.add_child(w); w.add_child(but("Move", func(): g.carry(o))); if o.lv > 1: w.add_child(but("Take a story off", func(): g.take_story(o)))
	var sure := [false]; var rm := but("Demolish", func(): pass); w.add_child(rm); rm.pressed.connect(func(): _sure(sure, rm, func(): g.take_away(o))); c.add_child(lab(_back_text(o), 19, SOFT))
func _sure(asked: Array, b: Button, f: Callable) -> void: # the first press only asks
	if asked[0]: f.call()
	else: asked[0] = true; b.text = "Really remove?"
