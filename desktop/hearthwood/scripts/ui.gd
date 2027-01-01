class_name UI
extends CanvasLayer
# Dark walnut glass over the village: the bar at the top, the building shelf at the bottom, a small panel at the side for one building, and windows for the rest.
const INK := Color("#fbf0d8"); const SOFT := Color("#d6c09c"); const GOLD := Color("#f8cb63"); const GOOD := Color("#aee582"); const BAD := Color("#ffa285"); const DARK := Color("#3a2212")
const GLASS := Color(.115, .07, .045, .55); const BRASS := Color("#b98b4d"); const LINE := Color(.92, .74, .46, .26); const CARD := Color(.07, .04, .025, .42); const CARD2 := Color(.30, .19, .10, .62)
var g: Node; var book: Font; var bold: Font; var text: Font; var textb: Font; var glass: ShaderMaterial; var look: Theme
var hud: Control; var bar: HBoxContainer; var nums := {}; var shelf: PanelContainer; var build: Button; var goal: Label; var news: Label; var news_pic: TextureRect; var page: Control; var body: Control; var back := Callable(); var cat := "homes"; var tip: Label; var speeds := []; var perf: Label; var _sky_: TextureRect; var book_button: Button; var chest_button: Button
var talk: PanelContainer; var tracker: VBoxContainer; var side: PanelContainer; var side_of := {}; var badges := {}; var crew := ""; var packs := []; var _news_t := 0.0; var _bar_rank := -1; var _pics := {}
func _ready() -> void:
	book = load("res://fonts/book-400.woff2"); bold = load("res://fonts/book-700.woff2"); text = load("res://fonts/label-400.woff2"); textb = load("res://fonts/label-700.woff2")
	glass = ShaderMaterial.new(); glass.shader = load("res://shaders/glass.gdshader")
	look = Theme.new(); look.set_stylebox("panel", "TooltipPanel", box(Color(.10, .06, .04, .94), 8, 9, BRASS, 1)); look.set_font("font", "TooltipLabel", text); look.set_font_size("font_size", "TooltipLabel", 18); look.set_color("font_color", "TooltipLabel", INK)
	hud = Control.new(); hud.theme = look; hud.set_anchors_preset(Control.PRESET_FULL_RECT); hud.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(hud); _hud(); reveal = Reveal.new(self); reveal.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(reveal)
var reveal: Reveal
# ---- small pieces
func box(c: Color, r := 14, pad := 0, border := Color.TRANSPARENT, w := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(r); s.set_content_margin_all(pad); s.border_color = border; s.set_border_width_all(w); s.anti_aliasing = true; return s
func lab(s: String, size := 20, c := INK, f: Font = null) -> Label:
	var l := Label.new(); l.text = s; l.add_theme_font_override("font", f if f else text); l.add_theme_font_size_override("font_size", size); l.add_theme_color_override("font_color", c); l.add_theme_color_override("font_shadow_color", Color(.05, .02, 0, .55)); l.add_theme_constant_override("shadow_offset_x", 0); l.add_theme_constant_override("shadow_offset_y", 1); return l
func para(s: String, size := 21, c := INK) -> Label: var l := lab(s, size, c, book); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; return l
func mid(l: Label) -> Label: l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; return l
func but(s: String, f: Callable, kind := "brown", size := 21, icon := "") -> Button: # an enamel button: green goes on, gold joins, red takes away, brown is everything else
	var b := Button.new(); b.text = s; b.add_theme_font_override("font", bold); b.add_theme_font_size_override("font_size", size); b.focus_mode = Control.FOCUS_NONE; var ink := DARK if kind == "gold" else INK
	b.add_theme_stylebox_override("normal", Enamel.of(kind)); b.add_theme_stylebox_override("hover", Enamel.of(kind + "_on")); b.add_theme_stylebox_override("pressed", Enamel.of(kind, Color(.86, .86, .86), 1.5)); b.add_theme_stylebox_override("disabled", Enamel.of("brown", Color(.62, .58, .55, .75)))
	for k in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(k, ink)
	b.add_theme_color_override("font_disabled_color", Color(SOFT, .62)); b.add_theme_color_override("font_outline_color", Color(1, .93, .7, .35) if kind == "gold" else Color(.08, .03, 0, .45)); b.add_theme_constant_override("outline_size", 4)
	if icon != "": b.icon = pic(icon, 10).texture; b.add_theme_constant_override("icon_max_width", int(size * 1.35)); b.add_theme_constant_override("h_separation", 8)
	_live(b, f); return b
func _live(b: Button, f: Callable) -> void: b.focus_mode = Control.FOCUS_NONE; b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; b.pressed.connect(func(): g.sound.play("click")); b.pressed.connect(f)
func key(s: String, icon: String, name_: String, f: Callable, px := 44) -> Button: # a small key in a bar, with a picture or a sign on it
	var b := Button.new(); b.text = s; b.tooltip_text = name_; b.custom_minimum_size = Vector2(px, px); b.add_theme_font_override("font", textb); b.add_theme_font_size_override("font_size", 19)
	for q in [["normal", CARD], ["hover", CARD2], ["pressed", CARD2], ["disabled", CARD]]: b.add_theme_stylebox_override(q[0], box(q[1], 9, 0, LINE, 1))
	for k in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(k, INK)
	if icon != "": var p := pic(icon, 10); p.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 4); b.add_child(p)
	_live(b, f); return b
func lit(b: Button, on: bool) -> void: var x: StyleBoxFlat = b.get_theme_stylebox("normal"); x.bg_color = Color(.80, .55, .20, .9) if on else CARD; x.border_color = GOLD if on else LINE
func pic(k: String, px: int, as_village := false) -> TextureRect: # in a kingdom every building is shown in stone
	if not as_village and g.v:
		for q in [[9, "empire/"], [8, "royal/"]]: if g.v.phase >= q[0] and ResourceLoader.exists("res://icons/%s%s.png" % [q[1], k]): k = q[1] + k; break
	if not _pics.has(k): _pics[k] = load("res://icons/%s.png" % k)
	var t := TextureRect.new(); t.texture = _pics[k]; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(px, px); t.mouse_filter = Control.MOUSE_FILTER_IGNORE; t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; return t
func row(gap := 10) -> HBoxContainer: var h := HBoxContainer.new(); h.add_theme_constant_override("separation", gap); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; return h
func col(gap := 10) -> VBoxContainer: var h := VBoxContainer.new(); h.add_theme_constant_override("separation", gap); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; return h
func wide(c: Control) -> Control: c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return c
func low(c: Control) -> Control: c.size_flags_vertical = Control.SIZE_SHRINK_CENTER; return c
func gap(px: int) -> Control: var c := Control.new(); c.custom_minimum_size = Vector2(px, px); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; return c
func fill() -> Control: var c := gap(0); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.size_flags_vertical = Control.SIZE_EXPAND_FILL; return c
func rule(up := false) -> ColorRect:
	var c := ColorRect.new(); c.color = LINE; c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if up: c.custom_minimum_size.x = 1
	else: c.custom_minimum_size.y = 1
	return c
func meter(have: float, need: float, high := 14) -> ProgressBar:
	var b := ProgressBar.new(); b.max_value = maxf(need, .01); b.value = have; b.show_percentage = false; b.custom_minimum_size = Vector2(60, high); b.mouse_filter = Control.MOUSE_FILTER_IGNORE; b.add_theme_stylebox_override("background", box(Color(.05, .03, .02, .7), high / 2, 0, LINE, 1)); b.add_theme_stylebox_override("fill", box(Color("#7cc653") if have >= need else Color("#eeb246"), high / 2)); return low(wide(b))
static func short(n: float) -> String: return "∞" if n >= Review.LOTS * .9 and Review.on() else str(floori(n)) if n < 10000 else ("%.1fk" % (floorf(n / 100) / 10) if n < 1e6 else "%.1fM" % (floorf(n / 1e5) / 10))
func costs(c: Dictionary, size := 18) -> HBoxContainer:
	var h := row(3)
	for k in c: h.add_child(pic(k, size + 8)); h.add_child(lab(str(c[k]), size, INK if g.v == null or g.v.res[k] >= c[k] else BAD, textb)); h.add_child(gap(3))
	return h
func panel(r := 12, x := 14, y := 7) -> PanelContainer: # the glass itself
	var p := PanelContainer.new(); var s := box(GLASS, r, 0, BRASS, 2); s.content_margin_left = x; s.content_margin_right = x; s.content_margin_top = y; s.content_margin_bottom = y; p.add_theme_stylebox_override("panel", s); p.material = glass; return p
var _hot := [] # glass you can click: it lights up under the mouse
func opens(p: PanelContainer, f: Callable) -> void: # the click belongs to the glass, also when the page behind it changes at once
	p.mouse_filter = Control.MOUSE_FILTER_STOP; p.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; _hot.append(p)
	p.gui_input.connect(func(e): if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT: p.accept_event(); g.sound.play("click"); f.call_deferred())
var _at := Vector2(-9, -9) # where the mouse is
func _input(e: InputEvent) -> void: if e is InputEventMouseMotion: _at = e.position
func _light_up() -> void:
	_hot = _hot.filter(func(p): return is_instance_valid(p) and not p.is_queued_for_deletion()); var over := get_viewport().gui_get_hovered_control()
	for p: PanelContainer in _hot:
		var on: bool = over == p or p.is_ancestor_of(over) if over else p.is_visible_in_tree() and p.get_global_rect().has_point(_at); if on == p.get_meta("lit", false): continue
		p.set_meta("lit", on); var s: StyleBoxFlat = p.get_theme_stylebox("panel"); s.border_color = GOLD if on else BRASS; s.bg_color = Color(.42, .27, .13, .80) if on else GLASS
var _clocks := [] # words that count down by themselves: [label, what it says now]
func clock(l: Label, f: Callable) -> Label: l.text = f.call(); _clocks.append([l, f]); return l
func _tick() -> void: _clocks = _clocks.filter(func(q): return is_instance_valid(q[0]) and not q[0].is_queued_for_deletion()); for q in _clocks: q[0].text = q[1].call()
static func span(s: float) -> String: var n := ceili(s); return "%d:%02d" % [n / 60, n % 60]
func tile(on := false, dim := false) -> Array: # styles of a card you can choose
	return [["normal", box(Color(.45, .29, .10, .72) if on else Color(CARD, .25 if dim else .46), 11, 0, GOLD if on else LINE, 3 if on else 1)], ["hover", box(Color(.45, .29, .10, .72) if on else CARD2, 11, 0, GOLD if on else BRASS, 3 if on else 1)], ["pressed", box(CARD2, 11, 0, GOLD, 2)], ["disabled", box(Color(CARD, .25), 11, 0, Color(LINE, .12), 1)]]
func card(w: int, h: int, f: Callable, on := false) -> Button:
	var b := Button.new(); b.custom_minimum_size = Vector2(w, h)
	for q in tile(on): b.add_theme_stylebox_override(q[0], q[1])
	_live(b, f); return b
func inside(b: Button, sep := 1, top := 6, bottom := 8) -> VBoxContainer: var c := col(sep); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.offset_top = top; c.offset_bottom = -bottom; c.alignment = BoxContainer.ALIGNMENT_CENTER; b.add_child(c); return c
# ---- over the map
func _hud() -> void:
	var top := row(8); top.set_anchors_preset(Control.PRESET_TOP_WIDE); top.offset_left = 14; top.offset_right = -14; top.offset_top = 14; hud.add_child(top)
	var p := panel(); bar = row(3); p.add_child(bar); top.add_child(p); opens(p, village_page); p.tooltip_text = "Your village in numbers"
	top.add_child(fill()); var q := panel(); var h := row(5); q.add_child(h); top.add_child(q); dial = Dial.new(); dial.custom_minimum_size = Vector2(94, 42); dial.sun = pic("sun", 10).texture; dial.moon = pic("moon", 10).texture; h.add_child(dial); h.add_child(gap(5))
	var stop_ := key("II", "", "Pause (Space)", func(): g.set_speed(0 if g.speed else 1), 40); speeds.append(stop_); h.add_child(stop_)
	h.add_child(gap(3)); chest_button = key("", "safe", "Your chest: it saves for the next hall", func(): hall(), 40); h.add_child(chest_button); book_button = key("", "book", "Recipe book", func(): recipes(), 40); h.add_child(book_button); map_button = key("", "compass", "Map of your land (M)", func(): land_map(), 40); h.add_child(map_button); h.add_child(key("", "camera", "Take a photo", func(): g.start_photo(), 40)); h.add_child(key("", "gear", "Menu", func(): g.to_start(), 40))
	var left := col(6); left.position = Vector2(14, 80); hud.add_child(left); var gp := panel(10, 14, 5); var gc := col(4); gp.add_child(gc); goal = lab("", 19, INK, book); gc.add_child(goal); steps = row(6); gc.add_child(steps); left.add_child(gp); opens(gp, _go_goal); gp.tooltip_text = "Click to see more"; var np := panel(10, 12, 6); var nr := row(10); np.add_child(nr); news_pic = pic("w_guest", 52); nr.add_child(news_pic); news = low(lab("", 20, INK, book)); nr.add_child(news); left.add_child(np); np.visible = false
	tracker = col(6); left.add_child(tracker); left.move_child(tracker, 1); left.mouse_filter = Control.MOUSE_FILTER_IGNORE
	np.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for x in [gp, np]: x.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	build = but("Build", func(): g.start_building(), "green", 27, "c_crafts"); hud.add_child(build); build.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); build.grow_horizontal = Control.GROW_DIRECTION_BOTH; build.grow_vertical = Control.GROW_DIRECTION_BEGIN; build.offset_bottom = -20; build.custom_minimum_size = Vector2(206, 62); build.reset_size()
	shelf = PanelContainer.new(); shelf.add_theme_stylebox_override("panel", StyleBoxEmpty.new()); shelf.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); shelf.grow_horizontal = Control.GROW_DIRECTION_BOTH; shelf.grow_vertical = Control.GROW_DIRECTION_BEGIN; shelf.offset_bottom = -14; shelf.visible = false; shelf.mouse_filter = Control.MOUSE_FILTER_IGNORE; hud.add_child(shelf)
	side = panel(14, 18, 14); side.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT); side.grow_horizontal = Control.GROW_DIRECTION_BEGIN; side.offset_right = -14; side.offset_top = 84; side.custom_minimum_size.x = 392; side.visible = false; hud.add_child(side)
	talk = panel(16, 22, 16); talk.visible = false; talk.custom_minimum_size.x = 780; hud.add_child(talk)
	perf = lab("", 16, Color(INK, .9), text); perf.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); perf.grow_vertical = Control.GROW_DIRECTION_BEGIN; perf.offset_left = 14; perf.offset_bottom = -10; hud.add_child(perf)
	if Review.on(): lots_button = key("Unlimited: off", "", "Gold, goods, treasures and a full chest, as much as you want (U)", func(): g.unlimited(), 40); lots_button.custom_minimum_size.x = 158; var lp := panel(12, 8, 6); lp.add_child(lots_button); hud.add_child(lp); lots_panel = lp; lp.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); lp.grow_vertical = Control.GROW_DIRECTION_BEGIN; lp.offset_left = 14; lp.offset_bottom = -38
var lots_button: Button; var lots_panel: Control; var map_button: Button; var dial: Dial; var way_button: Button; var steps: HBoxContainer; var _steps_was := ""
class Dial extends Control: # sun and moon, and a needle that wanders between them
	var x := 0.0; var sun: Texture2D; var moon: Texture2D
	func _draw() -> void:
		var c := Vector2(size.x * .5, size.y - 5); var r := 29.0
		for i in 28:
			var a := PI + PI * i / 28.0; var k := i / 27.0; draw_arc(c, r, a, a + PI / 28.0 + .02, 4, Color("ffd25e").lerp(Color("f08a4b"), k * 2) if k < .5 else Color("f08a4b").lerp(Color("5b6fc4"), k * 2 - 1), 6.0, true)
		for i in 5: var a := PI + PI * i / 4.0; draw_line(c + Vector2.from_angle(a) * (r - 8), c + Vector2.from_angle(a) * (r - 5), Color(1, .93, .78, .6), 1.5, true)
		var t := Vector2.from_angle(PI + PI * x); draw_line(c - t * 4, c + t * (r - 1), Color("fff3d6"), 3.0, true); draw_circle(c, 5, Color("e3b75a")); draw_circle(c, 2.2, Color("5a3a1c"))
		draw_texture_rect(sun, Rect2(-1, size.y - 27, 25, 25), false); draw_texture_rect(moon, Rect2(size.x - 24, size.y - 27, 25, 25), false)
func _go_goal() -> void: # a click on the goal shows you what it means
	var v: Village = g.v; if v.goal >= Defs.GOALS.size(): return
	if Efforts.open(v, Defs.GOALS[v.goal].id): talk_effort(Defs.GOALS[v.goal].id); return
	match Defs.GOALS[v.goal].id:
		"hall", "town", "city": hall()
		"bigroof": g.start_building(); cat = "homes"; show_shelf()
		"empire": way()
		"floor": for o in v.b.values(): if Blocks.parts(o) and not o.has("floor") and not Blocks.flat(Blocks.cells(o)).is_empty(): g.view.jump(View.middle(o)); g._show_it(o); return
		"upstairs": g.start_building(); cat = "tools"; g.pick("road")
		"laterecipe": turn_to = 2; recipes()
		"wonder", "kingdom": _at_wonders = Defs.GOALS[v.goal].id == "wonder"; hall()
		"canals", "ring": g.start_building(); cat = "tools"; g.pick("canal")
		"six", "hamlet", "marketvillage", "greattown": way()
		"look", "land", "lands": go_land()
		"find", "wish": recipes()
		"port", "friends", "forest", "mountain": if not v.the("port").is_empty(): port()
		"road": g.start_building(); cat = "tools"; g.pick("road")
		_: g.start_building(); show_shelf()
func go_land() -> void: # to the place where the next piece of land is waiting
	var v: Village = g.v; var best := -1; var top := 1e9
	for i in 16: var far: float = Vector2((i % 4) * 24 - 36 - g.view.goto.x, (i / 4) * 24 - 36 - g.view.goto.z).length() - (200 if v.mine[i] == 2 else (100 if v.mine[i] == 1 else 0)); if (v.mine[i] in [1, 2] or v.can_see(i)) and far < top: top = far; best = i
	if best < 0: return
	if v.mine[best] == 0: var e: Array = g.view.edge_of(best); g.view.goto = Vector3(e[1].x, 0, e[1].y); talk_scout(best)
	else: g.view.goto = View.middle(v.the("find_" + v.kind_of(best))); talk_find(v.the("find_" + v.kind_of(best)))
func refresh() -> void: # numbers in the bar
	var v: Village = g.v; if v == null: return
	if _bar_rank != v.phase:
		_bar_rank = v.phase; nums = {}
		for c in bar.get_children(): bar.remove_child(c); c.queue_free()
		way_button = but(Defs.PHASES[v.phase].name, func(): way(), "brown", 21, "way"); way_button.tooltip_text = "The way of your settlement"; bar.add_child(way_button); bar.add_child(gap(3))
		for k in ["people", "joy"] + Defs.BAR.filter(func(r): return Defs.RES_RANK[r] <= v.rank):
			if k == "gold": bar.add_child(rule(true)); bar.add_child(gap(4))
			if k == "joy": bar.add_child(gap(4))
			bar.add_child(pic(k, 34)); var c := row(4); var n := lab("0", 21, INK, textb); var d := low(lab("", 15, SOFT)); c.add_child(n); c.add_child(d); c.custom_minimum_size.x = 60 if k in Defs.RES else 38; bar.add_child(c); nums[k] = [n, d]
			if k in Defs.PRICES: c.mouse_filter = Control.MOUSE_FILTER_PASS
	nums.people[0].text = str(v.pop); nums.people[1].text = "of %d" % v.homes().room; nums.joy[0].text = str(v.happy)
	for k in Defs.RES:
		if nums.has(k): var d: float = v.made[k] - v.used[k]; nums[k][0].text = short(v.res[k]); nums[k][0].add_theme_color_override("font_color", BAD if v.res[k] < 1 and v.used[k] > 0 else (GOLD if v.full.has(k) else INK)); nums[k][1].text = "" if v.before else "full" if v.full.has(k) else ("" if absf(d) < .5 else ("%+d" % roundi(d) if absf(d) < 1000 else ("+" if d > 0 else "-") + "%.1fk" % (absf(d) / 1000))); nums[k][1].add_theme_color_override("font_color", GOLD if v.full.has(k) else (BAD if d < 0 else GOOD))
	goal.get_parent().visible = v.goal < Defs.GOALS.size()
	if v.goal < Defs.GOALS.size():
		var gid: String = Defs.GOALS[v.goal].id; goal.text = "Next: " + ("Build your Village Hall" if gid == "hall" and v.rank == 0 and v.why_not("hall") == "" else "%s, for a %s" % [Efforts.ALL[gid].short, Defs.B[gid].name] if Efforts.open(v, gid) else Defs.GOALS[v.goal].text.replace("in your City Hall", "in your " + Defs.RANKS[maxi(3, v.rank)].hall)); var l := v.goal_steps(); if l.size() > 5: l = l.filter(func(q): return q[2] < q[3]) # only what is still missing
		steps.visible = not l.is_empty()
		if str(l) != _steps_was: # how far it is, right where you read it
			_steps_was = str(l); for c in steps.get_children(): steps.remove_child(c); c.queue_free()
			if Efforts.open(v, gid): steps.add_child(pic(Efforts.ALL[gid].face, 40))
			for q in l: var p := pic(q[0], 26); p.tooltip_text = q[1]; steps.add_child(p); steps.add_child(low(lab("%d of %d" % [q[2], q[3]], 18, GOOD if q[2] >= q[3] else INK, textb))); steps.add_child(gap(5))
	if lots_button: lots_button.text = "Unlimited: on" if Review.lots(v) else "Unlimited: off"; lit(lots_button, Review.lots(v)) # only in the review build
	lit(speeds[0], g.speed == 0); map_button.visible = v.phase >= 4 or not v.step
	_bubbles()
	dial.x = smoothstep(0.0, 1.0, v.clock / .76) * .5 + v.clock / .76 * .5 if v.clock < .76 else 1 - (v.clock - .76) / .24; dial.queue_redraw()
	var left_ := ceili(((.68 if v.clock < .68 else 1.0) - v.clock) * Defs.DAY_SECONDS / 60); dial.tooltip_text = ("Evening comes in about %d minute%s" if v.clock < .68 else "The sun comes up in about %d minute%s") % [left_, "" if left_ == 1 else "s"]
	var hp: String = "safe" if v.rank == 0 and not v.hall_due else "hall_%d" % maxi(1, v.rank); if hp != _hall_was: _hall_was = hp; (chest_button.get_child(0) as TextureRect).texture = pic(hp, 10).texture; chest_button.tooltip_text = "Your chest" if v.rank == 0 else "Your hall"
	_track()
	if shelf.visible: _afford()
	if side.visible and not side.get_global_rect().has_point(side.get_global_mouse_position()): show_side(side_of)
var _hall_was := ""; var _line := []; var _shown := 0.0
func say(s: String, good := false, who := "") -> void:
	if _news_t > 0 and _shown < 2.6 and s != news.text: # one after the other, so you can read them
		if not _line.any(func(q): return q[0] == s): _line.append([s, good, who]); if _line.size() > 3: _line.pop_front()
		return
	_shown = 0.0
	news.text = s; news.get_parent().get_parent().visible = true; news.add_theme_color_override("font_color", GOLD if good else INK); news_pic.visible = who != ""; _news_t = 6.0 if who == "" else 11.0
	if who != "": news_pic.texture = pic(who, 10).texture
func forget_news(l: Array) -> void: # what they asked for is done
	var faces := l.filter(func(t): return Efforts.ALL.has(t)).map(func(t): return Efforts.ALL[t].face); _line = _line.filter(func(q): return not q[2] in faces)
	if faces.any(func(f): return news.text.begins_with(Efforts.ALL[l.filter(func(t): return Efforts.ALL.has(t) and Efforts.ALL[t].face == f)[0]].who)): _news_t = .01
func _process(dt: float) -> void:
	_light_up(); _tick()
	news.get_parent().get_parent().modulate.a = move_toward(news.get_parent().get_parent().modulate.a, 0.0 if reveal.showing() else 1.0, dt * 5) # one thing at a time
	if _news_t > 0 and not reveal.showing():
		_news_t -= dt; _shown += dt; if not _line.is_empty() and _shown > 3.2: var q: Array = _line.pop_front(); _news_t = 0; say(q[0], q[1], q[2])
		if _news_t <= 0: news.get_parent().get_parent().visible = false
	if lots_panel: lots_panel.offset_bottom = -38.0 if not shelf.visible else shelf.position.y - hud.size.y - 10; lots_panel.offset_top = lots_panel.offset_bottom - lots_panel.get_combined_minimum_size().y # above the shelf
	if side.visible: # only as tall as what is in it
		var m := side.get_combined_minimum_size()
		if side.size != m or side.position.x != hud.size.x - m.x - 14: side.size = m; side.position = Vector2(hud.size.x - m.x - 14, 84)
	if talk.visible: var m := talk.get_combined_minimum_size(); talk.size = m; talk.position = Vector2((hud.size.x - m.x) * .5, hud.size.y - m.y - 20)
	if g.v and g.running and not on_page(): _badges()
func _badges() -> void: # small pictures over a building that has something to tell
	var v: Village = g.v; var h := v.the("hall"); var p := v.the("port"); var up := Vector3(0, 1.6, 0); var at := {}
	if not h.is_empty() and v.rank < 4 and v.why_no_hall() == "": at.hall = ["hall_%d" % (h.lv + 1), "Your hall can grow", View.middle(h) + Vector3(0, [0, 2.1, 2.7, 3.0, 4.4][h.lv], 0), hall]
	if not p.is_empty() and g.fresh_tale: at.port = ["boat", "They have a story to tell", View.middle(p) + up, port]
	elif not p.is_empty() and not v.fork().is_empty(): at.letter = ["pigeon", "A letter from your boat", View.middle(p) + up, talk_letter]
	elif not p.is_empty(): for k in Defs.FOLKS: if v.folk[k].step == 2 and v.the(Defs.FOLKS[k].embassy).is_empty(): at.home = [Defs.FOLKS[k].icon, Defs.FOLKS[k].name + " have a question", View.middle(p) + up, talk_home.bind(k)]
	if not v.shop.is_empty() and not p.is_empty() and v.clock < .55 and v.played - v.shop.came > g.view.lane_long() / 1.4: at.shop = ["w_merchant", "The merchant is here", View.middle(p) + up + Vector3(0, .5, 0), merchant]
	if not v.guest.is_empty(): at.guest = [Defs.FOLKS[v.guest.who].icon, "A guest " + Defs.FOLKS[v.guest.who].from, g.view.guest_at() + Vector3(0, .5, 0), talk_guest]
	for o in v.b.values(): # every building site tells how long it takes
		if o.has("todo") or Blocks.laying(o): at["site_%d" % o.id] = ["e_hammer" if o.has("todo") else "stone", "Your builders. Click to see more" if o.has("todo") else "A stone floor is being laid. Click to see more", View.middle(o) + Vector3(0, Mason.top(maxi(o.lv, o.todo.lv if o.has("todo") else 0)) + .5, 0), _to_plan.bind(o), until.bind(o)]
	for k in Defs.RECIPES:
		if v.stage(k) == "asks": var o := v.asker(k); if not o.is_empty(): at[k] = ["w_" + k, Defs.RECIPES[k].who + " has a wish", View.middle(o) + up + Vector3(.45 if o.type in ["bakery", "house"] else 0.0, 0, 0), talk_wish.bind(k)]
	var n_ := 0
	for t in v.tasks:
		if not Efforts.open(v, t): continue
		var e: Dictionary = Efforts.ALL[t]; var q: Dictionary = v.tasks[t]
		if q.new or e.kind == "give":
			var o: Dictionary = v.b.get(q.by, {}); if o.is_empty(): o = h if not h.is_empty() else v.the("camp")
			if not o.is_empty(): at["ask_" + t] = [e.face, e.who + " needs your help", View.middle(o) + up + (Vector3(0, 1.3, 0) if t.begins_with("find_") else Vector3(.95 * (n_ % 3), .25 * n_, -.95 * (n_ % 3))), talk_effort.bind(t)]; n_ += 1
		if not q.new and e.kind == "spots" and not (e.get("night", false) and (v.clock < .72 or v.clock > .98)): for i in q.spots.size(): if q.spots[i][2] < e.hits: at["work_%s_%d" % [t, i]] = [e.tool, e.short, Efforts.stand(v, e.at, q.spots[i]) + Vector3(0, {"tree": 1.15, "rock": .45}.get(e.at, .55), 0), work.bind(t, i)]
	for i in 16:
		if v.mine[i] == 2 and not v.the("find_" + v.kind_of(i)).is_empty(): at["land_%d" % i] = ["newland", "Move in here", View.middle(v.the("find_" + v.kind_of(i))) + Vector3(0, 3.0, 0), talk_land.bind(i)]
		elif v.can_see(i) and v.scout.is_empty() and v.why_no_look(i).begins_with("You need") or v.can_see(i) and v.why_no_look(i) == "": var e: Array = g.view.edge_of(i); var p2: Vector2 = e[0].lerp(e[1], .74); at["cloud_%d" % i] = ["spyglass", "What lies under these clouds?", Vector3(p2.x, 2.0, p2.y), talk_scout.bind(i)]
	if g.mode == "song": at = {}; for i in 7: at["song_%d" % i] = ["note", "", g.view.stone_at(i) + Vector3(0, 1.35, 0), g.sing.bind(i)]
	for k in badges.keys(): if not at.has(k): badges[k].visible = false; if k.begins_with("site_"): badges[k].queue_free(); badges.erase(k)
	var over_ := [goal.get_parent().get_parent(), news.get_parent().get_parent()].filter(func(c): return c.is_visible_in_tree()).map(func(c): return c.get_global_rect()) + tracker.get_children().map(func(c): return c.get_global_rect()) # what covers the map at the top left
	for k in at:
		if not badges.has(k):
			var n := key("", at[k][0], at[k][1], func(): _badge(k), 60); hud.add_child(n); hud.move_child(n, 0); badges[k] = n
			for q in ["normal", "hover", "pressed"]: var x: StyleBoxFlat = n.get_theme_stylebox(q); x.set_corner_radius_all(30); x.bg_color = Color(.13, .08, .05, .86) if q == "normal" else Color(.36, .23, .12, .95); x.border_color = GOLD; x.set_border_width_all(2)
		var b: Button = badges[k]; b.set_meta("go", at[k][3]); b.tooltip_text = at[k][1]; (b.get_child(0) as TextureRect).texture = pic(at[k][0], 10).texture; b.visible = g.mode in ["look", "song"] and at[k][2].is_finite(); if at[k].size() > 4: _under(b, at[k][4].call())
		if not b.visible: continue
		b.position = g.view.cam.unproject_position(at[k][2]) - Vector2(30, 64 + 3 * sin(Time.get_ticks_msec() * .004)); if k.begins_with("ask_"): b.position = b.position.clamp(Vector2(400, 84), hud.size - Vector2(80, 170)) # who asks for you waits at the edge of the screen
		b.visible = hud.get_rect().grow(-4).encloses(b.get_rect()) and b.position.y > 76 and not over_.any(func(r): return r.intersects(b.get_rect())) and not (side.visible and side.get_rect().intersects(b.get_rect())) and not (talk.visible and talk.get_rect().intersects(b.get_rect()))
func _under(b: Button, s: String) -> void: # a few words below a badge
	var p: PanelContainer = b.get_node_or_null("words")
	if p == null: p = PanelContainer.new(); p.name = "words"; var x := box(Color(.13, .08, .05, .92), 9, 0, GOLD, 1); x.content_margin_left = 8; x.content_margin_right = 8; p.add_theme_stylebox_override("panel", x); p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(mid(lab("", 18, INK, textb))); b.add_child(p)
	(p.get_child(0) as Label).text = s; p.reset_size(); p.position = Vector2(30 - p.size.x / 2, 50)
func _badge(k: String) -> void: (badges[k].get_meta("go") as Callable).call()
# ---- small bubbles that lead you to what is new: ! on a button, a number on a tab, ! on the card
func bubble(b: Control, s: String, dx := 0, dy := 0) -> void:
	var p: PanelContainer = b.get_node_or_null("new")
	if p == null:
		if s == "": return
		p = PanelContainer.new(); p.name = "new"; var x := box(Color("d8452f"), 14, 0, Color("ffe2a6"), 2); x.content_margin_left = 7; x.content_margin_right = 7; x.shadow_color = Color(0, 0, 0, .45); x.shadow_size = 5; x.shadow_offset = Vector2(0, 2); p.add_theme_stylebox_override("panel", x); p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.custom_minimum_size = Vector2(28, 28); var l := mid(lab(s, 18, Color("fff6e2"), textb)); l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; p.add_child(l); b.add_child(p); p.set_anchors_preset(Control.PRESET_TOP_RIGHT); p.grow_horizontal = Control.GROW_DIRECTION_BEGIN; p.offset_right = 9 + dx; p.offset_left = -19 + dx; p.offset_top = -10 + dy; p.offset_bottom = 18 + dy; p.pivot_offset = Vector2(14, 14)
		var w := p.create_tween().set_loops(); w.tween_interval(2.4); w.tween_property(p, "scale", Vector2(1.22, 1.22), .12); w.tween_property(p, "scale", Vector2.ONE, .5).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_ELASTIC)
	p.visible = s != ""; if s != "": (p.get_child(0) as Label).text = s
func new_in(c: String) -> Array: # what you have not looked at yet, on this tab
	return g.v.unseen.keys().filter(func(k): return Defs.DECO.has(k) if c == "deco" else (k == "join" and c == "homes" or Defs.B.has(k) and Defs.B[k].cat == c))
var _looking := [] # new things that lie open in front of you: once you go on, they are not new any more
func _seen() -> void: if not _looking.is_empty(): g.v.see(_looking); _looking = []
func _bubbles() -> void:
	var v: Village = g.v; bubble(build, "!" if Defs.CATS.any(func(c): return not new_in(c[0]).is_empty()) else ""); bubble(way_button, "!" if g.fresh_way else ""); bubble(book_button, "!" if g.fresh_page else ""); bubble(map_button, "!" if g.fresh_map else "")
	bubble(chest_button, "!" if v.unseen.has("laws") or v.hall_due > 0 or (v.rank == 0 and v.opened("hall") and v.why_not("hall") == "") or (v.rank > 0 and v.rank < 4 and v.why_no_hall() == "") else "")
# ---- somebody asks you for something, and at the end there is a new building
func talk_effort(t: String) -> void:
	var v: Village = g.v; if not Efforts.open(v, t): return
	var e: Dictionary = Efforts.ALL[t]; var q: Dictionary = v.tasks[t]; q.new = false; var c := _talk(e.face, e.who, e.ask); var h := row(10); c.add_child(h); h.add_child(pic(e.tool, 42)); h.add_child(low(lab(e.short, 21, INK, bold))); if e.kind != "evening": h.add_child(low(lab(progress(t), 21, GOLD, textb)))
	h.add_child(gap(8)); h.add_child(low(lab("at" if t.begins_with("find_") else "for a", 18, SOFT))); h.add_child(pic(t + "_1", 46)); h.add_child(low(lab(Defs.B[t].name, 19, SOFT)))
	if e.kind == "goods": var r := row(8); c.add_child(r); for k in Defs.RES: if k != "gold" and (v.res[k] >= 1 or v.made[k] > 0): r.add_child(pic(k, 30)); r.add_child(low(lab("%d" % v.res[k], 19, GOOD if v.res[k] >= e.each else INK, textb))); r.add_child(gap(6))
	if e.kind == "evening": _evening(t, c)
	var why := Efforts.why_not(v, t); var f := row(10); c.add_child(f)
	match e.kind:
		"spots": f.add_child(but("Show me where", func(): show_work(t), "green", 22))
		"seek": f.add_child(but("Take the " + {"wind": "pinwheel", "damp": "shovel", "bloom": "hive"}[e.field], func(): g.start_seek(t), "green", 22, e.tool))
		"song": f.add_child(but("Listen", func(): g.start_song(), "green", 22, "note"))
		"give": var b := but("Here you are", func(): if Efforts.give(v, t): g.sound.play("coins"); close_talk(), "green", 22); b.disabled = why != ""; f.add_child(b)
		_: f.add_child(but("All right", close_talk, "green", 22))
	if e.kind in ["spots", "seek", "give", "song"]: f.add_child(but("Later", close_talk, "brown", 20))
	if why != "": f.add_child(low(lab(why + ".", 18, BAD, book)))
	refresh()
func _evening(t: String, c: VBoxContainer) -> void: # how happy they have to be, how long it has lasted, and what it waits for
	var v: Village = g.v; var need: int = Efforts.ALL[t].happy; var r := row(10); c.add_child(r); var bar_ := meter(v.tasks[t].get("t", 0.0), Efforts.EVENING, 20); r.add_child(pic("moon", 32)); r.add_child(bar_); r.add_child(low(clock(lab("", 19, INK, textb), func(): bar_.value = v.tasks.get(t, {}).get("t", 0.0); return progress(t) if Efforts.open(v, t) else "")))
	var h := row(9); c.add_child(h); h.add_child(pic("joy", 28)); var l := low(lab("", 19, INK)); h.add_child(l)
	clock(l, func(): l.add_theme_color_override("font_color", GOOD if v.happy >= need else BAD); return "Happiness %d, and %d is enough. " % [v.happy, need] + ("It counts right now!" if v.clock >= .68 else "It begins at sunset.") if v.happy >= need else "Happiness %d of %d. %s" % [v.happy, need, "As soon as it is there, it counts." if v.clock >= .68 else "You have time until the evening, and every evening counts."])
func progress(t: String) -> String:
	var v: Village = g.v; var e: Dictionary = Efforts.ALL[t]
	match e.kind:
		"fill": return "%d of %d" % [v.res[e.what], v.room_for(e.what)]
		"give": var k: String = e.cost.keys()[0]; return "%d of %d" % [mini(int(v.res[k]), e.cost[k]), e.cost[k]]
		"evening": return "%s of %s" % [span(v.tasks[t].get("t", 0.0)).replace("0:00", "0"), span(Efforts.EVENING)]
	return "%d of %d" % [Efforts.have(v, t), Efforts.need(v, t)]
func show_work(t: String) -> void: # the map moves to the nearest place where you can work
	close_talk(); var v: Village = g.v; if not Efforts.open(v, t): return
	var best := Vector3.INF
	for s in v.tasks[t].spots: var p := Efforts.stand(v, Efforts.ALL[t].at, s); if s[2] < Efforts.ALL[t].hits and (not best.is_finite() or p.distance_to(g.view.goto) < best.distance_to(g.view.goto)): best = p
	if best.is_finite(): g.view.goto = best; g.view.zoom = minf(g.view.zoom, 7.5)
func work(t: String, i: int) -> void: # one hit
	var v: Village = g.v; var why := Efforts.why_not(v, t); if why != "": g.sound.play("nope"); say(why + ".", false, Efforts.ALL[t].face); return
	Efforts.hit(v, t, i); refresh()
# ---- the land under the clouds
func _one(s: String) -> HBoxContainer: var f := row(10); f.add_child(but(s, close_talk, "brown", 20)); return f # one button, as wide as its words
func talk_scout(i: int) -> void: # -1: the clouds behind the last land
	var v: Village = g.v
	if i < 0: _talk("w_scout", "The scout", "These clouds are thicker than all the others. I have never seen them open. But sometimes, very early, I hear bells behind them.").add_child(_one("How strange!")); return
	var t := "find_" + v.kind_of(i); var why := v.why_no_look(i); var go := why == "" or why.begins_with("You need") or why.begins_with("The scout"); var c := _talk("w_scout", "The scout", (Efforts.ALL[t].rumour + (" Shall I go and look?" if why == "" or why.begins_with("You need") else "")) if go else Efforts.ALL[t].first)
	if not go: c.add_child(fact("cloud", why + ".", SOFT)); c.add_child(_one("All right")); return # a first rumour, and what it still takes
	var h := row(10); c.add_child(h); h.add_child(low(lab("For the way", 19, SOFT))); h.add_child(low(costs(Defs.LOOK, 19))); var f := row(10); c.add_child(f)
	var b := but("Go and look", func(): v.look_at(i); close_talk(), "green", 22, "spyglass"); b.disabled = why != ""; f.add_child(b); f.add_child(but("Later", close_talk, "brown", 20)); if why != "": f.add_child(low(lab(why + ".", 18, BAD, book)))
func talk_land(i: int) -> void: # you have helped: do you want to live here?
	var v: Village = g.v; if v.mine[i] != 2: return
	var t := "find_" + v.kind_of(i); var c := _talk(Efforts.ALL[t].face, Defs.B[t].name, "Do you want to live here? Then all this land is yours: 24 by 24 tiles, and everything on it."); c.add_child(fact("star", v.gift_of(v.kind_of(i)), GOOD)); var why := v.why_no_move_in(i); var h := row(10); c.add_child(h); h.add_child(low(costs(v.land_cost(), 20))); var f := row(10); c.add_child(f)
	var b := but("Move in", func(): v.move_in(i); close_talk(), "gold", 23, "newland"); b.disabled = why != ""; f.add_child(b); f.add_child(but("Later", close_talk, "brown", 20)); if why != "": f.add_child(low(lab(why + ".", 18, BAD, book)))
func talk_find(o: Dictionary) -> void: # a click on a place you have found
	var i := Land.piece(o.x, o.y); if g.v.mine[i] == 1: talk_effort(o.type)
	elif g.v.mine[i] == 2: talk_land(i)
	else: show_side(o)
func show_song(line: String) -> void:
	close_side(); close_talk(); build.visible = false; shelf.visible = true; _cards = []; for c in shelf.get_children(): shelf.remove_child(c); c.queue_free()
	var p := panel(14, 18, 12); shelf.add_child(p); var h := row(16); p.add_child(h); h.add_child(low(pic("w_stargazer", 92))); var c := low(col(6)); c.custom_minimum_size.x = 470; h.add_child(c); var r := row(10); c.add_child(r); r.add_child(lab(line, 25, GOLD if line == "Now you" else INK, bold)); r.add_child(low(lab("Song %d of 3" % (g.v.tasks.find_stones.n + 1), 20, SOFT, textb)))
	c.add_child(para("Touch the stones in the same order." if line == "Now you" else "Watch which stones sing, and in which order.", 20, SOFT)); if line == "Now you": h.add_child(low(but("Once more", func(): g._hear("Listen"), "brown", 20)))
	h.add_child(low(but("Later", func(): g.stop_building(), "brown", 20)))
func pulse(k: String) -> void:
	if not badges.has(k): return
	var b: Button = badges[k]; b.pivot_offset = b.size * .5; var x: StyleBoxFlat = b.get_theme_stylebox("normal"); x.bg_color = Color(.95, .68, .22, .98); var w := b.create_tween(); w.tween_property(b, "scale", Vector2(1.45, 1.45), .09).set_ease(Tween.EASE_OUT); w.tween_property(b, "scale", Vector2.ONE, .45).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK); w.tween_callback(func(): x.bg_color = Color(.13, .08, .05, .86))
var _seek_line: Label; var _seeker: Seeker
class Seeker extends Control: # what you hold while you look for damp ground: a shovel, and three drops that fill
	var power := 0.0; var pic_: Texture2D; var drop: Texture2D; var left := false; var hint := false
	func _draw() -> void:
		var tilt := .10 * power * sin(Time.get_ticks_msec() * .02); draw_set_transform(Vector2(8, -4), tilt, Vector2.ONE); draw_texture_rect(pic_, Rect2(-12, -78, 82, 82), false); draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
		for i in 3: var k := clampf(power * 3 - i, 0, 1); var r := Rect2(78 + i * 24, -66 - 5 * k * sin(Time.get_ticks_msec() * .006 + i), 24, 24); draw_texture_rect(drop, r, false, Color(.12, .09, .07, .55)); if k > .05: draw_texture_rect(drop, r, false, Color(1, 1, 1, k))
		if hint: var x := (-1.0 if left else 1.0); var c := Vector2(40 + x * 74, -20); draw_colored_polygon(PackedVector2Array([c + Vector2(x * 14, 0), c + Vector2(-x * 6, -11), c + Vector2(-x * 6, 11)]), Color("f8cb63"))
func show_seek(t: String, line := "", good := false) -> void: # a small panel instead of the shelf
	var e: Dictionary = Efforts.ALL[t]; close_side(); close_talk(); build.visible = false; shelf.visible = true; _cards = []
	for c in shelf.get_children(): shelf.remove_child(c); c.queue_free()
	var p := panel(14, 18, 12); shelf.add_child(p); var h := row(16); p.add_child(h); h.add_child(low(pic(e.face, 92))); var c := low(col(3)); c.custom_minimum_size.x = 520; h.add_child(c); var r := row(10); c.add_child(r); r.add_child(lab(e.short, 23, INK, bold)); r.add_child(low(lab(progress(t), 21, GOLD, textb)))
	c.add_child(para(line + ("." if line != "" and not line.right(1) in [".", "!"] else "") if line != "" else ("The faster your pinwheel turns, the windier it is. Click to put up a flag." if e.field == "wind" else {"damp": "The more drops you see, the damper the ground. Click to dig.", "bloom": "The more flowers you see, the happier the bees. Click to put up a hive."}[e.field]), 20, GOOD if good else SOFT)); h.add_child(low(but("Later", func(): g.stop_building(), "brown", 20)))
	if e.field != "wind" and _seeker == null: _seeker = Seeker.new(); _seeker.mouse_filter = Control.MOUSE_FILTER_IGNORE; _seeker.pic_ = pic("e_shovel" if e.field == "damp" else "e_hive", 10).texture; _seeker.drop = pic("e_drop" if e.field == "damp" else "p_flowers", 10).texture; hud.add_child(_seeker)
func aim_seek(p: Vector2, power: float, left: bool) -> void: if _seeker: _seeker.position = p; _seeker.power = clampf(power, 0, 1); _seeker.hint = g._hint.is_finite(); _seeker.left = left; _seeker.queue_redraw()
func good_place(o: Dictionary) -> void: # while you carry a mill, a hut, a camp or a quarry
	if not is_instance_valid(tip) or not shelf.visible: return
	var s := Efforts.praise(g.v, o) if o.x > -50 and g.v.fits(o) == "" else ""; tip.text = s if s != "" else Defs.B[o.type].text; tip.add_theme_color_override("font_color", GOOD if s != "" else INK)
# ---- somebody talks to you: a face, a few words, and what to do
func close_talk() -> void:
	talk.visible = false; build.visible = not shelf.visible
	for c in talk.get_children(): talk.remove_child(c); c.queue_free()
func _talk(face: String, name_: String, words_: String) -> VBoxContainer: # returns the place for everything under the words
	if g.mode != "look": g.stop_building()
	close_side(); close_talk(); g.sound.play("page"); talk.visible = true; build.visible = false; var h := row(22); talk.add_child(h); h.add_child(low(pic(face, 168))); var c := wide(col(9)); c.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(c); c.add_child(head(name_, 27)); var t := para("“%s”" % words_, 22); t.custom_minimum_size.x = 540; c.add_child(t); return c
func talk_wish(k: String) -> void: # the wish, and you decide
	var c := _talk("w_" + k, Defs.RECIPES[k].who, Defs.RECIPES[k].wish); c.add_child(_wants(k)); var f := row(10); c.add_child(f)
	if g.v.stage(k) == "asks": f.add_child(but("I'll help", func(): g.v.help(k); close_talk(), "green", 22)); f.add_child(but("Later", close_talk, "brown", 20))
	else: f.add_child(but("I'm on it", close_talk, "green", 22))
func thanks(k: String) -> void: # the wish came true
	if g.mode != "look" or on_page() or not g.running: say("%s Now you can make %s." % [Defs.RECIPES[k].thanks, Defs.a(Defs.B[k].name)], true, "w_" + k); return
	var c := _talk("w_" + k, Defs.RECIPES[k].who, Defs.RECIPES[k].thanks); var h := row(14); c.add_child(h); h.add_child(pic(k + "_1", 118)); var d := low(wide(col(2))); h.add_child(d); d.add_child(lab("Now you can make %s!" % Defs.a(Defs.B[k].name), 24, GOOD, bold)); d.add_child(para("Hold a %s beside a %s, and join them." % Defs.RECIPES[k].of.map(func(t): return Defs.B[t].name), 19, SOFT)); var f := row(10); c.add_child(f); f.add_child(but("Wonderful!", close_talk, "gold", 22))
func talk_home(who: String) -> void: # friends ask for a place
	var f: Dictionary = Defs.FOLKS[who]; var c := _talk(f.icon, f.name, f.ask); c.add_child(fact(f.good_icon, f.good)); var h := row(10); c.add_child(h); h.add_child(but("Choose a place", func(): place_it(f.embassy), "gold", 22)); h.add_child(but("Later", close_talk, "brown", 20))
func place_it(t: String) -> void: close(); close_talk(); g.start_building(); cat = "village"; g.pick(t)
func hearts(who: String, px := 34) -> HBoxContainer:
	var h := row(5); var q: Dictionary = g.v.folk[who]
	for i in Defs.HEARTS: h.add_child(pic("joy" if i < q.likes.size() or q.step > 1 else "heart0", px))
	return h
func talk_guest() -> void: # only about them, and why it is good to be friends
	var v: Village = g.v; if v.guest.is_empty(): return
	var f: Dictionary = Defs.FOLKS[v.guest.who]; var c := _talk(f.icon, "A guest " + f.from, v.guest.get("line", "Good evening! I only just arrived. I will have a look around, and tell you what I think.")); var h := row(13); c.add_child(h); h.add_child(low(hearts(v.guest.who)))
	h.add_child(low(wide(para(f.hope if v.folk[v.guest.who].step < 2 else "They are your friends.", 18, SOFT)))); var q := row(10); c.add_child(q); q.add_child(but("Good evening!", close_talk, "green", 21))
func talk_letter() -> void: # they are far away and ask what to do
	var q: Dictionary = g.v.fork(); if q.is_empty(): return
	var c := _talk(Defs.CREW[g.v.trip.who].icon, "A letter from your boat", q.text); var h := row(10); c.add_child(h)
	for i in 2: h.add_child(but(q.ways[i][0], func(): g.v.answer(i); g.sound.play("letter"); close_talk(); say("The pigeon flies back with your answer.", true, "pigeon"), "gold", 21))
	h.add_child(but("Later", close_talk, "brown", 19)); c.add_child(para("If no answer comes, they decide by themselves.", 17, SOFT))
func wonder_done(k: String) -> void: # the biggest moment there is
	var w: Dictionary = Defs.WONDERS[k]; var f: Dictionary = Defs.FOLKS[Defs.B[k].folk]
	if g.photo or not g.running: say(w.done, true, f.icon); return
	close(); var c := _talk(f.icon, "The %s is finished!" % Defs.B[k].name, w.done); c.add_child(fact("star", Defs.B[k].gives + ".", GOOD)); var h := row(10); c.add_child(h); h.add_child(but("How beautiful!", close_talk, "gold", 22))
func _wants(k: String, size := 20) -> VBoxContainer: # every part of a wish with its picture, its name and how far it is
	var c := col(4); var going: bool = g.v.quests.has(k)
	for w in g.v.wants(k):
		var h := row(9); var full: bool = going and w[2] >= w[3]; h.add_child(pic(w[0], size + 18)); h.add_child(low(lab(w[1], size))); h.add_child(low(lab("%d of %d" % [w[2], w[3]] if going else ("%d" % w[3]), size, GOOD if full else GOLD, textb)))
		if full: h.add_child(low(pic("yes", size)))
		c.add_child(h)
	var when: String = Defs.RECIPES[k].when
	if when != "": var h := row(9); h.add_child(pic("moon" if when == "evening" else "sun", size + 18)); h.add_child(low(lab("Then wait for the " + when, size, GOLD if g.v.ready(k) else SOFT))); c.add_child(h)
	return c
var _all := false # every wish at the side, or only the one that matters most
func _row(f := Callable()) -> Array: # one line at the side: [the glass, what is inside]
	var b := panel(10, 9, 5); b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; var h := row(8); b.add_child(h)
	if f.is_valid(): opens(b, f)
	return [b, h]
func _track() -> void: ladder(); _track_()
func _track_() -> void: # what you said yes to stays in sight: the most important one, and the others behind a small button
	var v: Village = g.v; var l := [] # [how important, the line]: 0 you can finish it now, 1 the scout, 2 new, 3 everything else
	for c in tracker.get_children(): tracker.remove_child(c); c.queue_free()
	if not v.scout.is_empty(): var r := _row(); r[1].add_child(pic("w_scout", 46)); r[1].add_child(pic("cloud", 34)); var left_ := maxi(0, int(v.scout.back - v.played)); r[1].add_child(low(lab("back in %d:%02d" % [left_ / 60, left_ % 60] if left_ else "is back!", 19, INK, textb))); l.append([1, r[0]])
	if not v.feast.is_empty() and not v.feast.on: var r := _row(); r[1].add_child(pic(Defs.FEASTS[v.feast.kind].icon, 38)); r[1].add_child(low(lab(Defs.FEASTS[v.feast.kind].name + ", this evening", 19, GOLD, textb))); l.append([2, r[0]])
	var due := v.b.values().filter(func(o): return Blocks.laying(o)); if v.plans.is_empty() and not due.is_empty(): var o: Dictionary = due[0]; var r := _row(func(): _to_plan(o)); r[1].add_child(pic("stone", 38)); r[1].add_child(low(clock(lab("", 19, INK, textb), func(): return until(o)))); r[0].tooltip_text = "A stone floor is being laid"; l.append([1, r[0]])
	if not v.plans.is_empty():
		var o: Dictionary = v.b[v.plans[0]]; var r := _row(func(): _to_plan(o)); r[1].add_child(pic("e_hammer", 38)); r[1].add_child(low(clock(lab("", 19, INK, textb), func(): return until(o)))); r[0].tooltip_text = "Your builders"; l.append([1, r[0]])
		if v.plans.size() > 1: r[1].add_child(low(lab("and %d more" % (v.plans.size() - 1), 17, SOFT)))
	for t in v.tasks:
		if not Efforts.open(v, t) or v.goal < Defs.GOALS.size() and Defs.GOALS[v.goal].id == t: continue # the goal above says it already
		var e: Dictionary = Efforts.ALL[t]; var r := _row(func(): talk_effort(t)); r[1].add_child(pic(e.face, 46)); r[1].add_child(pic(e.tool, 34)); r[1].add_child(low(lab(progress(t), 19, INK, textb))); r[0].tooltip_text = "%s, for a %s" % [e.short, Defs.B[t].name]; if v.tasks[t].new: r[1].add_child(low(lab("New", 17, GOLD, bold)))
		l.append([0 if e.kind == "give" and Efforts.why_not(v, t) == "" else (2 if v.tasks[t].new else 3), r[0]])
	for k in v.quests:
		var r := _row(func(): talk_wish(k)); var h: HBoxContainer = r[1]; h.add_child(pic("w_" + k, 46)); var tell: Array = [Defs.RECIPES[k].who]
		for w in v.wants(k): var full: bool = w[2] >= w[3]; h.add_child(pic(w[0], 36)); h.add_child(low(lab("%d of %d" % [w[2], w[3]], 19, GOOD if full else INK, textb))); tell.append("%s: %d of %d" % [w[1], w[2], w[3]])
		if Defs.RECIPES[k].when != "" and v.ready(k): h.add_child(pic("moon" if Defs.RECIPES[k].when == "evening" else "sun", 32)); h.add_child(low(lab("this evening" if Defs.RECIPES[k].when == "evening" else "in the morning", 19, GOLD, textb))); tell.append("Now wait for the " + Defs.RECIPES[k].when)
		r[0].tooltip_text = "\n".join(tell); l.append([2, r[0]])
	var sorted := []; for n in 4: for q in l: if q[0] == n: sorted.append(q[1])
	for i in sorted.size():
		if i == 0 or _all: tracker.add_child(sorted[i])
		else: sorted[i].queue_free()
	if sorted.size() > 1: var r := _row(func(): _all = not _all; _track()); r[1].add_child(low(lab("Show less" if _all else "+%d more" % (sorted.size() - 1), 18, GOLD, textb))); r[0].tooltip_text = "" if _all else "Everybody who waits for you"; tracker.add_child(r[0])
# ---- the shelf
var _cards := []
func shown(t: String) -> bool: # there is only one hall, and friends bring their buildings later
	if t == "hall" and g.v.why_not(t) != "": return false # only once it can really be built
	var f: Dictionary = Defs.B[t]; return (g.v.opened(t) or _soon(t)) and f.cat == cat and not (f.get("one", false) and g.v.count(t, false) > 0) and (not f.has("folk") or f.friend <= maxi(0, g.v.folk[f.folk].step - 1))
func _soon(t: String) -> bool: # what opens next is already there, but locked
	if not Defs.OPENS.has(t): return false # a recipe comes from the book
	var q: Array = Defs.OPENS[t]
	if Efforts.open(g.v, t): return true
	if q[0] == "great": return false
	if q[0] == "canals": return g.v.phase >= maxi(8, Defs.B[t].get("phase", 0)) # nobody has heard of a canal before the kingdom
	return g.v.phase >= 2 if q[0] == "pop" else (q[1] <= g.v.phase + 1 if q[0] == "phase" else g.v.opened(q[0]))
func _tab_open(c: String) -> bool:
	if not g.v.step or c in ["homes", "tools"]: return true
	if c == "deco": return g.v.phase >= 3 or not g.v.deco.is_empty() or not g.v.own.is_empty()
	var was := cat; cat = c; var yes := Defs.B.keys().any(func(t): return shown(t) and (g.v.opened(t) or Efforts.open(g.v, t))); cat = was; return yes
func _has_tool(k: String) -> bool: return {"canal": g.v.phase >= 8, "deck": g.v.may_climb() and g.v.lofts > 0, "big": false}.get(k, true)
func show_shelf() -> void:
	if not _tab_open(cat): cat = "homes"
	if _seeker: _seeker.queue_free(); _seeker = null
	for k in new_in(cat): if not k in _looking: _looking.append(k)
	close_side(); close_talk(); build.visible = false; shelf.visible = true; _cards = []
	for c in shelf.get_children(): shelf.remove_child(c); c.queue_free()
	var all := col(-2); shelf.add_child(all); var tabs := row(5); all.add_child(tabs); tabs.alignment = BoxContainer.ALIGNMENT_CENTER
	for c in Defs.CATS: if _tab_open(c[0]): tabs.add_child(_tab(c[0], c[1]))
	var p := panel(14, 14, 11); all.add_child(p); var in_ := col(9); p.add_child(in_); var line := row(9); line.alignment = BoxContainer.ALIGNMENT_CENTER; in_.add_child(line)
	var l: Array = Defs.TOOLS.keys().filter(_has_tool) if cat == "tools" else Defs.B.keys().filter(shown)
	if cat == "homes" and g.v.may_free(): l.append("big")
	if "hall" in l: l.erase("hall"); l.push_front("hall")
	if cat == "deco": line.queue_free(); in_.remove_child(line); in_.add_child(_deco_grid())
	elif l.size() > 9: # so many friends: two rows
		var two := GridContainer.new(); two.columns = ceili(l.size() / 2.0); two.add_theme_constant_override("h_separation", 9); two.add_theme_constant_override("v_separation", 9); two.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; line.add_child(two)
		for t in l: two.add_child(_card(t))
	else: for t in l: line.add_child(_card(t))
	var foot := row(10); foot.custom_minimum_size.y = 50; in_.add_child(foot); tip = wide(lab("", 19, INK, book)); tip.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; tip.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; tip.custom_minimum_size.x = 560; foot.add_child(tip)
	if g.mode in g.LINES:
		var n: int = g.plan.size(); if n and g.mode != "clear": foot.add_child(low(costs(g.plan_cost())))
		var c := but("Undo", func(): g.undo_leg(), "brown", 19); c.disabled = n == 0 and g._legs.is_empty(); foot.add_child(low(c)); var ok := but("Build %d" % n if g.mode != "clear" else "Clear %d" % n, func(): g.do_plan(), "green", 21); ok.disabled = n == 0; ok.custom_minimum_size.x = 130; foot.add_child(low(ok))
	if g.draft: _draft_row(foot); return
	if not g.join.is_empty(): _join_row(foot); return
	if not g.trinket.is_empty() and g.trinket.has("id"): foot.add_child(low(but("Take away", func(): g.take_deco(), "red", 19)))
	if not g.held.is_empty() or not g.trinket.is_empty(): var back_ := key("", "turn", "Turn the other way (Shift and R). Or hold R and move the mouse.", func(): g.turn(-1), 42); (back_.get_child(0) as TextureRect).flip_h = true; foot.add_child(low(back_)); foot.add_child(low(but("Turn (R)", func(): g.turn(), "brown", 19, "turn")))
	foot.add_child(low(but("Done", func(): g.stop_building(), "brown", 19))); _tip(g.picked)
func _draft_row(foot: HBoxContainer) -> void: # rectangles: how high, what it costs, and Build
	var d: Draft = g.draft; tip.custom_minimum_size.x = 420; tip.text = d.hint()
	if d.kind == "big":
		var a := key("−", "", "One story less", func(): g.set_tall(d.tall - 1), 40); a.disabled = d.tall < 2; foot.add_child(low(a)); foot.add_child(low(lab("One story" if d.tall == 1 else "%d stories" % d.tall, 19, INK, textb))); var b := key("+", "", "One story more", func(): g.set_tall(d.tall + 1), 40); b.disabled = d.tall > 3 or d.tall > g.v.rank; foot.add_child(low(b))
		if d.tall > 1: var o := but("Open below", func(): g.set_open(not d.open), "gold" if d.open else "brown", 18); o.tooltip_text = "Only the top story, on pillars. Streets, canals and grass go on under it."; foot.add_child(low(o))
	var c := d.cost(); if not c.is_empty(): foot.add_child(low(costs(c, 17)))
	var u := but("Undo", func(): g.draft.undo(); g._mark = ""; show_shelf(), "brown", 19); u.disabled = d.turns.is_empty() and d.corner == Draft.NOWHERE; foot.add_child(low(u))
	var n := d.fresh() if d.kind == "big" and d.fresh() else d.cells.size(); var ok := but({"trim": "Take off %d", "deck": "Build %d"}.get(d.kind, "Build %d blocks") % n, func(): g.make_draft(), "red" if d.kind == "trim" else "green", 21); ok.disabled = n == 0 or d.why() != ""; foot.add_child(low(ok)); foot.add_child(low(but("Done", func(): g.stop_building(), "brown", 19)))
var _ladder: PanelContainer; var _rungs := []
func ladder() -> void: # how high you look: everything above turns into glass
	if _ladder == null:
		_ladder = panel(12, 8, 8); _ladder.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT); _ladder.grow_horizontal = Control.GROW_DIRECTION_BEGIN; _ladder.grow_vertical = Control.GROW_DIRECTION_BEGIN; _ladder.offset_right = -14; _ladder.offset_bottom = -14; hud.add_child(_ladder); var c := col(5); _ladder.add_child(c)
		for q in [[2, "Top"], [1, "Middle"], [0, "Ground"]]: var b := key(q[1], "", {2: "Everything (Page Up)", 1: "Look under the highest floors", 0: "Look under all floors (Page Down). Or hold V for a moment."}[q[0]], func(): g.set_level(q[0]), 40); b.custom_minimum_size.x = 92; c.add_child(b); _rungs.append([q[0], b])
	_ladder.visible = g.v != null and g.v.lofts > 0 and not (side.visible and side.size.y > hud.size.y - 270); for r in _rungs: lit(r[1], r[0] == g.level)
func _tab(k: String, name_: String) -> Button:
	var on: bool = k == cat; var b := Button.new(); b.text = name_; b.icon = pic({"homes": "c_homes", "food": "c_food", "crafts": "c_crafts", "village": "c_village", "deco": "d_pot", "tools": "road"}[k], 10).texture; b.add_theme_constant_override("icon_max_width", 27); b.add_theme_constant_override("h_separation", 7); b.add_theme_font_override("font", bold); b.add_theme_font_size_override("font_size", 20); b.material = glass
	for q in [["normal", Color(.42, .26, .10, .78) if on else GLASS], ["hover", Color(.36, .23, .12, .75)], ["pressed", Color(.36, .23, .12, .75)]]: var s := box(q[1], 11, 0, GOLD if on else BRASS, 2); s.corner_radius_bottom_left = 0; s.corner_radius_bottom_right = 0; s.content_margin_left = 15; s.content_margin_right = 17; s.content_margin_top = 6; s.content_margin_bottom = 7; b.add_theme_stylebox_override(q[0], s)
	for q in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(q, INK if on else SOFT)
	var n := new_in(k).size(); bubble(b, str(n) if n else "", 3, -5)
	_live(b, func(): _seen(); cat = k; g.pick(""); show_shelf()); return b
func _deco_grid() -> GridContainer: # many small things: a picture, a price, and the name when you point at it
	var gr := GridContainer.new(); gr.columns = 13; gr.add_theme_constant_override("h_separation", 7); gr.add_theme_constant_override("v_separation", 7)
	for k in Defs.DECO:
		var f: Dictionary = Defs.DECO[k]; var rare: bool = f.has("rare"); if rare and g.v.own.get(k, 0) == 0 or not rare and not g.v.deco_open(k) and f.phase > g.v.phase + 1: continue
		var b := card(100, 98, func(): g.pick_deco(k), g.picked == k); b.tooltip_text = f.name; var c := inside(b, 0, 4, 5); var p := pic("d_" + k, 62); c.add_child(p); var h := row(2); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(h)
		if rare: h.add_child(pic("star", 18)); h.add_child(lab("%d" % g.v.own[k], 16, GOLD, textb))
		elif not g.v.deco_open(k): h.add_child(pic("lock", 19)); p.modulate = Color(.3, .26, .24, .8); b.tooltip_text = "Opens with your " + Defs.PHASES[f.phase].name
		elif "".join(g.v.deco_price(k).values()).length() > 5: h.add_theme_constant_override("separation", 1) # long prices
		if not rare and g.v.deco_open(k): var c_ := g.v.deco_price(k) as Dictionary; var tight := "".join(c_.values()).length() > 5; for q in c_: h.add_child(pic(q, 14 if tight else 19)); h.add_child(lab(str(c_[q]), 13 if tight else 15, INK, textb))
		if g.v.why_no_deco(k) != "" and (rare or g.v.deco_open(k)): p.modulate = Color(.6, .55, .52, .7)
		if g.v.unseen.has(k): bubble(b, "!", -7, 8)
		b.mouse_entered.connect(func(): _tip(k)); b.mouse_exited.connect(func(): _tip(g.picked)); gr.add_child(b)
	return gr
func _join_row(foot: HBoxContainer) -> void: # you try, and you confirm
	var h: Dictionary = g.home_now(); var new: bool = h.type != "house"; tip.custom_minimum_size.x = 400; var n: int = 0 if new else Homes.many(h)
	if new: tip.text = "They become %s. %s. Once it is made, there is no way back." % [Defs.a(Defs.B[h.type].name), Defs.B[h.type].gives]
	elif Blocks.parts(h): tip.text = "They become one big house. Click another place to try more."
	else: tip.text = "They become a %s. Click another place to try more. Once joined, a home can't be split." % Homes.NAMES[h.shape]
	if g.join.with.size() > 1: foot.add_child(low(but("Other choice", func(): g.next_mate(), "brown", 19)))
	if h.ways > 1: foot.add_child(low(but("Turn (R)", func(): g.turn(), "brown", 19, "turn")))
	foot.add_child(low(but("Cancel", func(): g.leave_join(), "brown", 19))); foot.add_child(low(but("Stay neighbours", func(): g.stay_apart(), "brown", 19))); foot.add_child(low(but("Make " + Defs.a(Defs.B[h.type].name) if new else "Join %d houses" % n, func(): g.confirm_join(), "gold", 21)))
func _card(t: String) -> Button:
	var tool := Defs.TOOLS.has(t); var f: Dictionary = Defs.TOOLS[t] if tool else Defs.B[t]; var on: bool = g.picked == t; var shut: bool = not tool and not g.v.opened(t); var locked: bool = shut or not tool and f.rank > g.v.rank; var b := card(158, 160, func(): g.pick(t), on); var c := inside(b); var p := pic(f.get("icon", t) if tool else "%s_%d" % [t, maxi(1, g.v.hall_due) if t == "hall" else 1], 98); c.add_child(p); c.add_child(mid(lab(f.name, 18, INK, textb)))
	if shut and Efforts.open(g.v, t): var l := row(4); l.alignment = BoxContainer.ALIGNMENT_CENTER; l.add_child(pic(Efforts.ALL[t].face, 30)); l.add_child(low(lab(progress(t).get_slice(",", 0), 16, GOLD, textb))); c.add_child(l); p.modulate = Color(.32, .28, .26, .8)
	elif locked: var l := row(4); l.alignment = BoxContainer.ALIGNMENT_CENTER; l.add_child(pic("lock", 20)); l.add_child(lab(Defs.OPENS[t][2].replace("Opens with your ", "").replace("First build a ", "").replace("First become a ", "").replace("Opens with ", "") if shut else Defs.RANKS[f.rank].hall, 15, SOFT)); c.add_child(l); p.modulate = Color(.32, .28, .26, .8)
	elif t == "hall": var l := row(4); l.alignment = BoxContainer.ALIGNMENT_CENTER; l.add_child(pic("safe", 24)); l.add_child(lab("Free" if g.v.hall_due else "From savings", 16, SOFT)); c.add_child(l); _cards.append([t, p])
	elif not tool and f.get("friend", 0) == 1: c.add_child(mid(lab("They build it", 16, SOFT))); _cards.append([t, p])
	elif not tool: var pr: Dictionary = g.v.price(t); var signs := "".join(pr.values()).length(); var h := costs(pr, 17 if f.cost.size() < 3 and signs < 9 else (15 if signs < 9 else (13 if signs < 13 else 11))); h.add_theme_constant_override("separation", 2 if f.cost.size() < 3 else 0); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(h); _cards.append([t, p])
	else: c.add_child(gap(20))
	if g.v.unseen.has(t) or t == "house" and g.v.unseen.has("join"): bubble(b, "!", -7, 8)
	b.mouse_entered.connect(func(): _tip(t)); b.mouse_exited.connect(func(): _tip(g.picked)); return b
func road_tip(loose: Array) -> void: # what the next click does, and how long the line is right now
	if not is_instance_valid(tip): return
	if g.mode == "clear": tip.text = ("Click where to begin. It takes away roads, canals, trees and rocks." if g.plan.is_empty() else "Press Clear when you like it, or click where another line begins.") if g._from == g.NOWHERE else ("Now move the mouse. Click where the line turns, or where it ends." if loose.is_empty() else "%d more. Click where it turns or ends, then press Clear." % loose.size()); return
	var what: String = "canal" if g.mode == "canal" else "road"
	if g._from == g.NOWHERE: tip.text = "Click where the %s begins." % what if g.plan.is_empty() else "Press Build when you like it, or click where another line begins."; return
	var gold := 0; for q in loose: gold += Canals.COST.gold if what == "canal" else g.v.road_cost(q.x, q.y).gold
	tip.text = "Now move the mouse. Click where the %s turns, or where it ends." % what if loose.is_empty() else "%d %s, %d gold. Click where it turns or ends, then press Build." % [loose.size(), "tile" if loose.size() == 1 else "tiles", gold]
func _tip(t: String) -> void:
	if not is_instance_valid(tip): return
	if cat == "deco":
		if t == "": tip.text = "Choose something small. It lands on a small grid, four steps on every square. Click what already stands there to move it or take it away."
		else: tip.text = "%s. %s%s" % [Defs.DECO[t].name, Defs.DECO[t].text, " The more different things, the happier everybody is." if not Defs.DECO[t].has("rare") else ""]
		return
	if t == "": tip.text = "Choose what to build. Right click or Esc puts it back."; return
	if t in g.LINES: road_tip([]); return
	if g.draft and t == g.picked: tip.text = g.draft.hint(); return
	var f: Dictionary = Defs.TOOLS.get(t, {}) if Defs.TOOLS.has(t) else Defs.B[t]; var why := "" if Defs.TOOLS.has(t) else g.v.why_not(t) as String; tip.text = f.gives + ". " + (f.text if why == "" else why + ".")
func wish(k: String) -> void: # while two buildings glow that can't join yet: say clearly what is missing
	if not is_instance_valid(tip): return
	match g.v.stage(k):
		"found": tip.text = "Not yet. You found that these two belong together, but nobody knows how. Somebody will soon come and tell you."
		"asks": tip.text = "Not yet. %s waits in your village and wants to talk to you first. Look for the face." % Defs.RECIPES[k].who
		"helping": tip.text = "Not yet. Help %s first: %s." % [_small(Defs.RECIPES[k].who), ", ".join(g.v.wants(k).filter(func(w): return w[2] < w[3]).map(func(w): return "%s %d of %d" % [_small(w[1]), w[2], w[3]])) if not g.v.ready(k) else "now wait for the " + Defs.RECIPES[k].when]
static func _small(t: String) -> String: return t if t.begins_with("Grandmother") else t.left(1).to_lower() + t.substr(1)
func carry_there(o: Dictionary) -> void: if is_instance_valid(tip): tip.text = "Something is glowing! Carry it right beside your %s and see what happens." % g.v.name_of(o)
func no_room(k: String) -> void: if is_instance_valid(tip): tip.text = "There is no room here for %s. It needs %d by %d tiles, so leave a little space around them." % [Defs.a(Defs.B[k].name), Defs.B[k].w, Defs.B[k].d]
func _afford() -> void:
	for c in _cards: c[1].modulate = Color.WHITE if g.v.why_not(c[0]) == "" else Color(.6, .55, .52, .7)
func hide_shelf() -> void:
	shelf.visible = false; build.visible = not talk.visible; if _seeker: _seeker.queue_free(); _seeker = null
	_seen(); if g.v and way_button: _bubbles()
# ---- the panel at the side: one building, while the village goes on
func close_side() -> void:
	side.visible = false; side_of = {}
	for c in side.get_children(): side.remove_child(c); c.queue_free()
func building(o: Dictionary) -> void:
	close_talk()
	if o.type in ["hall", "camp"]: hall(); return
	if o.type == "port": port(); return
	if on_page(): close()
	if not side.visible: g.sound.play("page")
	show_side(o); var s: Vector2 = g.view.cam.unproject_position(View.middle(o)); var free := hud.size.x - 470
	if s.x > free: g.view.goto += (g.view.ground_at(Vector2(s.x, s.y)) - g.view.ground_at(Vector2(free - 60, s.y))) # it never hides behind its own panel
func small(id: int) -> void: # a decoration you clicked on the street
	close_talk(); if on_page(): close()
	show_side({"deco": id})
func _small_side(id: int) -> void:
	close_side(); if not g.v.deco.has(id): return
	var d: Dictionary = g.v.deco[id]; var f: Dictionary = Defs.DECO[d.type]; side_of = {"deco": id}; side.visible = true; var c := col(8); side.add_child(c); var h := row(8); c.add_child(h); h.add_child(gap(34)); h.add_child(wide(mid(lab(f.name, 27, INK, bold)))); h.add_child(low(key("", "no", "Close", close_side, 34))); c.add_child(rule())
	c.add_child(pic("d_" + d.type, 150)); var t := mid(para(f.text, 19, SOFT)); t.custom_minimum_size.x = 330; c.add_child(t); var b := row(8); b.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(b); b.add_child(but("Move", func(): g.lift_deco(id), "green", 20, "move")); b.add_child(but("Take away", func(): g.v.take_deco(id); g.sound.play("demolish", .5); close_side(), "red", 20))
	var back_: Dictionary = d.get("cost", {}); if back_.is_empty(): c.add_child(mid(lab("It goes back to your things.", 16, SOFT)))
	else: var r := row(6); r.alignment = BoxContainer.ALIGNMENT_CENTER; r.add_child(low(lab("You get back", 16, SOFT))); r.add_child(costs(back_, 16)); c.add_child(r)
func show_side(o: Dictionary) -> void:
	if o.has("deco"): _small_side(o.deco); return
	if o.has("type") and Defs.B[o.type].cat == "land" and g.v.b.has(o.id) and g.v.mine[Land.piece(o.x, o.y)] < 3: talk_find(o); return
	if o.is_empty() or not g.v.b.has(o.id): close_side(); return
	if Defs.B[o.type].cat == "land" and side_of.get("id", 0) != o.id: var says: String = {"bees": "buzz", "ponies": "pony", "giant": "giant", "crystals": "chime", "stones": "note", "balloon": "gust", "spring": "spring"}.get(o.type.substr(5), ""); if says != "": g.sound.play(says, .7)
	close_side(); side_of = o; side.visible = true; var c := col(8); side.add_child(c); var h := row(8); c.add_child(h); h.add_child(gap(34)); h.add_child(wide(mid(lab(g.v.name_of(o), 30, INK, bold)))); h.add_child(low(key("", "no", "Close", close_side, 34))); c.add_child(rule())
	var frame := PanelContainer.new(); frame.add_theme_stylebox_override("panel", box(Color(.62, .74, .50, .30), 10, 0, LINE, 1)); c.add_child(frame); var p := Preview.new(); p.g = g; p.custom_minimum_size = Vector2(350, 216 if not Blocks.parts(o) else 150); frame.add_child(p); frame.visible = not o.has("cells") or not o.cells.is_empty(); if frame.visible: p.show_it(o)
	if Blocks.parts(o): _free_home(o, c)
	elif o.type == "house": _home(o, c, p)
	elif o.type == "embassy": _embassy(o, c)
	elif Defs.B[o.type].cat == "wonder": _wonder(o, c)
	else: _work(o, c)
	var f := row(8); f.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(f); if Defs.B[o.type].cat != "land" and g.v.why_no_move(o) == "": f.add_child(but("Move", func(): g.carry(o), "green", 20, "move"))
	if o.has("todo"): return
	if o.type == "house" and o.lv > 1 and g.v.why_no_drop(o) == "": f.add_child(but("Story off", func(): g.take_story(o), "brown", 20))
	if Defs.B[o.type].get("one", false): return
	if g.v.why_no_remove(o) != "": c.add_child(mid(para(g.v.why_no_remove(o) + ", so it stays as it is.", 17, SOFT))); return
	var sure := [false]; var rm := but("Demolish", func(): pass, "red", 20); f.add_child(rm); rm.pressed.connect(func(): _sure(sure, rm, func(): g.take_away(o))); c.add_child(mid(lab(_back_text(o), 16, SOFT)))
func fact(icon: String, s: String, c := INK) -> HBoxContainer: var h := row(9); h.add_child(low(pic(icon, 28))); var l := para(s, 19, c); h.add_child(low(wide(l))); return h
static func amount(x: float) -> String: return str(roundi(x)) if absf(x - roundf(x)) < .05 or x >= 100 else "%.1f" % x
func _makes(f: Dictionary, size := 20) -> HBoxContainer:
	var l := row(6); l.alignment = BoxContainer.ALIGNMENT_CENTER
	for k in f.get("uses", {}): l.add_child(pic(k, size + 14)); l.add_child(low(lab(str(roundi(f.uses[k])), size, INK, textb)))
	if f.has("uses"): l.add_child(low(lab("become", size - 2, SOFT)))
	for k in f.get("makes", {}): l.add_child(pic(k, size + 14)); l.add_child(low(lab(amount(f.makes[k]), size, INK, textb)))
	l.add_child(low(lab("a minute", size - 2, SOFT))); return l
func _work(o: Dictionary, c: VBoxContainer) -> void:
	var v: Village = g.v; var f: Dictionary = Defs.B[o.type]; var w: Dictionary = v.work.get(o.id, {}); c.add_child(para(f.text, 19, SOFT))
	if f.has("makes"):
		var good := 1.0 + Efforts.bonus(v, o); var f_ := f.duplicate(true); for k in f_.makes: f_.makes[k] *= (v.more_people() if f.cat == "land" else 1.0) * good
		c.add_child(_makes(f_)); if good > 1.0: var k: String = Efforts.GOOD[o.type][2]; c.add_child(fact(Efforts.GOOD[o.type][0], "This place is %s: %s %s of it come from here (+%d%%)" % [Efforts.GOOD[o.type][1], amount(f_.makes[k] - f.makes[k]), k, roundi((good - 1) * 100)], GOOD))
		if w.get("w", 0.0) > 0.0 and absf(w.w - 1.0) > .04: # too few workers, or a law
			var now_: Array = f_.makes.keys().map(func(k): return "%s %s" % [amount(f_.makes[k] * w.w), Defs.RES_NAMES[k].to_lower()]); c.add_child(fact("people" if w.w < 1.0 else "law", "Right now it is %s%s a minute" % ["only " if w.w < 1.0 else "", " and ".join(now_)], GOLD))
	if f.has("workers"): c.add_child(fact("people", "Workers: %d of %d" % [v.staff().get(o.id, 0), f.workers]))
	if f.has("people"): c.add_child(fact("people", "Home for %d, and they do all the work" % f.people))
	if v.stat(o, "joy") > 0: c.add_child(fact("joy", "Makes people happier (+%d of %d)" % [roundi(v.stat(o, "joy") * v.care(o)), roundi(v.stat(o, "joy"))] + (". They are used to it by now: look after your places, under the heart above." if v.care(o) < .8 else "")))
	if v.stat(o, "party") > 0: c.add_child(fact("moon", "Every evening everyone is happier (+%d)" % v.stat(o, "party")))
	if v.stat(o, "dawn") > 0: c.add_child(fact("sun", "Every morning everyone is happier (+%d)" % v.stat(o, "dawn")))
	if v.stat(o, "reach") > 0: c.add_child(fact("c_homes", "Reaches homes up to %d tiles away" % v.stat(o, "reach")))
	if o.type == "embassy_forest": c.add_child(fact("food", "Your gardens grow %d food a minute" % roundi(v.garden_food()), GOOD))
	if o.type == "embassy_mountain": c.add_child(fact("gold", "You save %d gold a minute" % roundi(v.running() * (1 / Defs.CHEAPER - 1)) if v.here("mountain") else "They can help once they have a road", GOOD))
	if v.stat(o, "tax") > 0: c.add_child(fact("gold", "Taxes +%d%%" % roundi(v.stat(o, "tax") * 100)))
	if v.stat(o, "trade") > 0: c.add_child(fact("boat", "The river people buy twice as much"))
	if f.road and not v.connected(o): c.add_child(fact("road", Canals.trouble(v, o) + ", so nothing happens here.", BAD))
	elif w.get("why", "") == "people": c.add_child(fact("people", "Nobody has time to work here. More homes bring more people.", BAD))
	elif w.get("why", "") != "": c.add_child(fact(w.why, "It waits for more %s." % w.why, BAD))
	if o.type == "barn": c.add_child(fact("barn_1", "Your stores now hold %d of every kind: food, wood, stone, planks and the rest. Only gold needs no room." % v.room_for("wood")))
	if Village.counts_as(o, "tavern"): _tavern(o, c)
	if f.cat == "land": c.add_child(fact("star", f.gives + ".", GOOD)); return
	if f.cat == "recipe": c.add_child(mid(lab("Born from a %s and a %s" % Defs.RECIPES[o.type].of.map(func(t): return Defs.B[t].name), 18, SOFT, book))); return
	var some := Defs.RECIPES.keys().filter(func(k): return o.type in Defs.RECIPES[k].of); var known := some.filter(func(k): return v.book.get(k, 0) == 2); if some.is_empty(): return
	c.add_child(rule()) # what it could become: the recipes you know, and a hint when there is more
	var many := known.size() > 3; var into: Container = c # a bakery has seven, so they stand in two columns
	if many: var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 10); grid.add_theme_constant_override("v_separation", 6); c.add_child(grid); into = grid
	for k in known:
		var of: Array = Defs.RECIPES[k].of; var other: String = Defs.B[of[1] if of[0] == o.type else of[0]].name; var r := row(6 if many else 10); r.add_child(pic(k + "_1", 46 if many else 62)); into.add_child(r)
		if not many: r.add_child(low(wide(para("With %s: %s" % [Defs.a(other), Defs.B[k].name], 19)))); continue
		var two := col(0); var a := para(Defs.B[k].name, 16); a.custom_minimum_size.x = 118; two.add_child(a); a = para("with %s" % Defs.a(other), 14, SOFT); a.custom_minimum_size.x = 118; two.add_child(a); r.add_child(low(two))
	if known.size() < some.size(): c.add_child(para("Hold it beside other buildings and watch for a glow.", 18, SOFT))
func _to_plan(o: Dictionary) -> void: if g.v.b.has(o.id): g.view.goto = View.middle(o); building(o)
func until(o: Dictionary) -> String: # how long the builders still need, or what they wait for
	if not o.has("todo") and not Blocks.laying(o): return "Ready"
	return "Needs " + _lacks(o) if o.has("todo") and o.todo.get("wait", "") != "" and _lacks(o) != "" else span(Blocks.time_left(g.v, o))
func _finish_now(o: Dictionary, c: VBoxContainer) -> void: # a fair price in gold from the game, and it stands there
	var v: Village = g.v; var cost := Blocks.hurry_cost(v, o); var h := row(8); c.add_child(h); var why := v.missing(cost); var b := but("Finish now", func(): if Blocks.hurry(v, o): g.sound.play("coins"); show_side(o), "gold", 19); b.disabled = why != ""; b.tooltip_text = "%d gold for every second you don't have to wait%s" % [Blocks.HURRY, ", and what the builders still need" if o.has("todo") else ""]; h.add_child(wide(b)); h.add_child(low(costs(cost, 16)))
	if why != "": c.add_child(para(why + ", or just wait.", 17, SOFT))
func _lacks(o: Dictionary) -> String: # what the next block waits for
	var c := Blocks.unit_cost(g.v, o, o.todo.n); for k in c: if g.v.res[k] < c[k]: return Defs.RES_NAMES[k].to_lower()
	return ""
func _ready_in(o: Dictionary, icon: String) -> HBoxContainer: var r := fact(icon, "", INK); var l: Label = r.get_child(1); clock(l, func(): var s := until(o); return s if s == "Ready" else ("The builders wait" if s.begins_with("Needs") else "Ready in " + s)); return r
func _free_home(o: Dictionary, c: VBoxContainer) -> void: # a house of any shape
	_roofs(o, c); var v: Village = g.v; var n: int = o.cells.size()
	if n: c.add_child(mid(lab("%d block%s, %s" % [n, "" if n == 1 else "s", "one story" if o.lv == 1 else "%d stories" % o.lv], 18, SOFT))); c.add_child(fact("people", "Room for %d people" % v.room(o))); c.add_child(fact("gold", "Each pays %.1f a minute" % v.pays(o) + (", when somebody in the family has work" if v.busy() < 1 else "")))
	if not v.connected(o): c.add_child(fact("road", Canals.trouble(v, o) + ", so nobody lives here.", BAD))
	c.add_child(rule())
	if o.has("todo"):
		var all := Blocks.units(o); c.add_child(_ready_in(o, "e_hammer")); var m_ := meter(o.todo.n, all); m_.tooltip_text = "%d of %d blocks" % [o.todo.n, all]; c.add_child(m_); _finish_now(o, c); if o.todo.get("wait", "") != "": c.add_child(fact(_what(o), "They wait for more %s. You can do something else meanwhile." % _lacks(o), BAD))
		if v.plans.size() > 1 and v.plans[0] != o.id: c.add_child(but("Build this one first", func(): Blocks.first(v, o.id); show_side(o), "green", 20))
		c.add_child(but("Stop, and take the new part back", func(): Blocks.drop(v, o); g.sound.play("demolish"); show_side(o), "brown", 19)); c.add_child(rule()); return
	var grid := row(8); c.add_child(grid); grid.add_child(wide(but("Add blocks", func(): g.start_draft("big", o), "green", 19))); grid.add_child(wide(but("Take blocks off", func(): g.start_draft("trim", o), "brown", 19)))
	if o.lv < 4 and not o.has("floor"): _big_step(c, "Add a story", v.story_cost(o), Blocks.why_no_plan(v, Blocks.cells(o), o.lv + 1), func(): Blocks.plan(v, Blocks.cells(o), o.lv + 1); g.sound.play("timber"); show_side(o))
	if v.may_climb():
		var tiles := Blocks.flat(Blocks.cells(o)).size()
		if o.has("floor"):
			if Blocks.laying(o): c.add_child(para("A stone floor of %d tiles for its roof" % tiles, 18, SOFT)); c.add_child(_ready_in(o, "stone")); _finish_now(o, c)
			else: c.add_child(fact("stone", "A stone floor of %d tiles lies on its roof" % tiles, GOOD))
			if Blocks.why_no_lift(v, o) == "": c.add_child(but("Take the floor away", func(): Blocks.lift(v, o); g.sound.play("demolish"); show_side(o), "brown", 19))
		else: _big_step(c, "Lay a stone floor", Blocks.floor_cost(o), Blocks.why_no_floor(v, o), func(): Blocks.lay(v, o); g.sound.play("slab"); show_side(o))
	var ways := Blocks.arches(o).filter(func(q): return v.is_road(q.x, q.y) or v.is_canal(q.x, q.y)); if not ways.is_empty(): c.add_child(but("Close the tunnel", func(): v.clear(ways, g.view.wild_at); g.sound.play("demolish"); show_side(o), "brown", 19))
	c.add_child(rule())
func _big_step(c: VBoxContainer, t: String, cost: Dictionary, why: String, f: Callable) -> void: # a button, its price, and what is missing
	var h := row(8); c.add_child(h); var a := but(t, f, "gold", 19); a.disabled = why != ""; h.add_child(wide(a)); if cost.values().any(func(x): return x > 0): h.add_child(low(costs(cost, 16)))
	if why != "": c.add_child(para(why + ".", 17, BAD))
func _what(o: Dictionary) -> String:
	var c := Blocks.unit_cost(g.v, o, o.todo.n); for k in c: if g.v.res[k] < c[k]: return k
	return "wood"
func _home(o: Dictionary, c: VBoxContainer, p: Preview) -> void: # what it is, and how it can grow
	_roofs(o, c); var v: Village = g.v; var n := Homes.squares(o.shape); c.add_child(mid(lab("%s, %s" % ["One house" if n == 1 else "%d houses joined" % n, "one story" if o.lv == 1 else "%d stories" % o.lv], 18, SOFT))); c.add_child(fact("people", "Room for %d people" % v.room(o))); c.add_child(fact("gold", "Each pays %.1f a minute" % v.pays(o) + (", when somebody in the family has work" if v.busy() < 1 else "")))

	if not v.connected(o): c.add_child(fact("road", Canals.trouble(v, o) + ", so nobody lives here.", BAD))
	elif v.may_free(): c.add_child(but("Make it bigger", func(): g.start_draft("big", o), "green", 19))
	elif n < Homes.MOST and o.lv == 1 and v.may_join(): c.add_child(para("Hold another house beside it to join them, up to four together.", 18, SOFT))
	c.add_child(rule())
	if o.lv < 4:
		var need: Dictionary = Defs.STORY[o.lv + 1]; var up := o.duplicate(); up.lv = o.lv + 1; var h := row(8); h.add_child(wide(lab("The %s story" % ["", "", "second", "third", "fourth"][o.lv + 1], 23, INK, bold))); h.add_child(low(costs(v.story_cost(o), 19))); c.add_child(h); var got := col(2)
		for q in [["A road beside it" if v.phase < 8 else "A road or a canal beside it", v.active(o)], ["Your " + Defs.RANKS[o.lv].hall, v.rank >= o.lv], ["A %s nearby" % Defs.B[need.near].name, v.near(o, need.near)]] + ([["Bread for the people", v.res.bread >= 5 and v.bread_ok]] if o.lv == 2 else []): var r := row(8); r.add_child(pic("yes" if q[1] else "no", 20)); r.add_child(lab(q[0], 18, INK if q[1] else BAD)); got.add_child(r)
		c.add_child(got); var a := but("Add a story (+%d people)" % (v.room(up) - v.room(o)), func(): g.add_story(o), "gold", 20); a.disabled = v.why_no_story(o) != ""; c.add_child(a); a.mouse_entered.connect(func(): p.show_it(up)); a.mouse_exited.connect(func(): p.show_it(o))
	else: c.add_child(mid(lab("Four stories is as high as it can be.", 19, SOFT, book)))
	if not o.garden and not Homes.garden(o.shape, o.turn).is_empty():
		var green := o.duplicate(); green.garden = true; var e := but("Plant a garden", func(): g.plant(o), "brown", 20, "p_flowers"); e.disabled = v.why_no_garden(o) != ""; var r := row(8); r.add_child(wide(e)); r.add_child(low(costs(v.garden_cost(o), 18))); c.add_child(r)
		if v.why_no_garden(o) != "": c.add_child(para(v.why_no_garden(o) + ".", 17, BAD))
		e.mouse_entered.connect(func(): p.show_it(green)); e.mouse_exited.connect(func(): p.show_it(o))
	c.add_child(rule())
func _tavern(o: Dictionary, c: VBoxContainer) -> void: # a table is always free
	var v: Village = g.v; if not v.active(o): return
	c.add_child(rule()); var b := but("Sit down and play", func(): g.sit(o), "gold", 22, "dice"); b.disabled = v.res.gold < Roofs.BETS[0]; c.add_child(b)
	if b.disabled: c.add_child(mid(para("You need %d gold for the smallest bet." % Roofs.BETS[0], 17, SOFT)))
	var h := row(9); c.add_child(h); h.add_child(low(pic("acorn", 38))); h.add_child(low(wide(lab("%d lucky acorn%s" % [v.acorns, "" if v.acorns == 1 else "s"], 20)))); h.add_child(low(but("The acorn shelf", func(): acorn_shelf(o), "brown", 18)))
func acorn_shelf(o := {}) -> void: # what you can't get in any other way
	var v: Village = g.v; var b := open("The acorn shelf", 1180, Callable(), "Only for lucky acorns, and those you only win at the table"); var top := row(8); b.add_child(top); top.add_child(pic("acorn", 44)); top.add_child(low(lab("You have %d" % v.acorns, 24, INK, bold))); var gr := GridContainer.new(); gr.columns = 6; gr.add_theme_constant_override("h_separation", 12); gr.add_theme_constant_override("v_separation", 12); b.add_child(gr)
	for i in Defs.SHELF.size():
		var q: Array = Defs.SHELF[i]; var deco: bool = q[1] == "deco"; var name_: String = Defs.DECO[q[0]].name if deco else q[3]; var text_: String = Defs.DECO[q[0]].text if deco else q[4]; var cost: int = Defs.DECO[q[0]].acorns if deco else q[2]; var mine: bool = not deco and q[0] in v.skins; var why := v.why_not_shelf(i)
		var c := PanelContainer.new(); c.add_theme_stylebox_override("panel", box(Color(CARD, .46), 11, 9, LINE, 1)); c.custom_minimum_size = Vector2(176, 262); gr.add_child(c); var x := col(3); x.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(x); var p := pic("d_" + q[0] if deco else ("dice" if q[1] == "dice" else "paint"), 96); x.add_child(p)
		if not deco: p.modulate = {"night": Color(.50, .58, 1), "honey": Color(1, .78, .36), "cherry": Color(1, .50, .46), "rose": Color(1, .85, .9), "midnight": Color(.55, .60, 1), "golden": Color(1, .86, .35)}[q[0]]
		x.add_child(mid(lab(name_, 18, INK, bold))); var t := mid(para(text_, 15, SOFT)); t.custom_minimum_size = Vector2(156, 62); t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; x.add_child(t)
		if mine and q[1] == "dice": var on: bool = v.dice == q[0]; x.add_child(_centre(but("In use" if on else "Use", func(): v.dice = "" if on else q[0]; acorn_shelf(o), "green" if on else "brown", 18)))
		elif mine: x.add_child(mid(lab("Yours: click a home", 16, GOOD, textb)))
		else: var y := but(str(cost), func(): if v.take_shelf(i): g.sound.play("acorns"); acorn_shelf(o), "gold", 20, "acorn"); y.tooltip_text = "Take " + name_; y.disabled = why != ""; x.add_child(_centre(y))
	b.add_child(mid(para("Decorations wait for you under Decorate. Roof colours are in the panel of every home.", 18, SOFT)))
func _centre(c: Control) -> Control: c.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; return c
func _roofs(o: Dictionary, c: VBoxContainer) -> void: # a new colour whenever you like
	var h := row(5); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(h); h.add_child(low(pic("paint", 30)))
	for i in Defs.ROOF_NAMES.size():
		var may: bool = g.v.may_paint(i); var b := key("", "", "%s roof%s" % [Defs.ROOF_NAMES[i], "" if may else ", from the acorn shelf in a tavern"], func(): g.paint(o, i), 30); var on: bool = o["var"] == i
		for q in ["normal", "hover", "pressed", "disabled"]: b.add_theme_stylebox_override(q, box(View.ROOFS[i] if may else Color(View.ROOFS[i], .28), 15, 0, INK if on else (GOLD if q == "hover" else LINE), 3 if on else 1))
		b.disabled = not may; h.add_child(b)
func _embassy(o: Dictionary, c: VBoxContainer) -> void: # what they buy, and how much you keep
	var v: Village = g.v; var sum := 0.0
	for k in v.sold: sum += v.sold[k] * Defs.PRICES[k]
	if not v.active(o): c.add_child(fact("road", "It needs a road, so they can carry things to their boats.", BAD))
	c.add_child(para("They buy what you have too much of. You choose how much stays with you.", 19, SOFT))
	for k in Defs.PRICES:
		var r := row(8); r.add_child(pic(k, 30)); r.add_child(low(wide(lab(Defs.RES_NAMES[k], 19)))); r.add_child(low(lab("+%.1f" % (v.sold[k] * Defs.PRICES[k]) if v.sold.has(k) else "", 18, GOOD, textb))); var n: int = v.keep[k]
		var b := key("Never sell" if n < 0 else "Keep %d" % n, "", "Click to change how much you keep", func(): v.set_keep(k, Defs.KEEP[(Defs.KEEP.find(n) + 1) % Defs.KEEP.size()]); show_side(o), 34); b.custom_minimum_size.x = 116; r.add_child(b); c.add_child(r)
	c.add_child(rule()); c.add_child(fact("gold", "They pay %d gold a minute" % roundi(sum)))
func _back_text(o: Dictionary) -> String: return "New today: you get everything back." if g.v.is_new(o) else "Half of what it cost goes into the safe."
func _sure(asked: Array, b: Button, f: Callable, ask := "Really remove?") -> void: # the first press only asks
	if asked[0]: f.call()
	else: asked[0] = true; b.text = ask
# ---- windows
func open(title: String, w := 900, on_back := Callable(), note := "") -> VBoxContainer:
	if g.sound: g.sound.play("page")
	if g.mode != "look": g.stop_building()
	close(); close_side(); close_talk(); hud.visible = false; page = Control.new(); page.theme = look; page.set_anchors_preset(Control.PRESET_FULL_RECT); page.mouse_filter = Control.MOUSE_FILTER_STOP; add_child(page); back = on_back if on_back.is_valid() else close
	var dim := ColorRect.new(); dim.color = Color(.05, .03, .02, .22); dim.set_anchors_preset(Control.PRESET_FULL_RECT); page.add_child(dim); dim.gui_input.connect(func(e): if e is InputEventMouseButton and e.pressed and e.button_index == 1 and back.is_valid(): back.call())
	var m := CenterContainer.new(); m.set_anchors_preset(Control.PRESET_FULL_RECT); m.mouse_filter = Control.MOUSE_FILTER_IGNORE; page.add_child(m); var p := panel(18, 7, 7); p.custom_minimum_size.x = w; m.add_child(p)
	var in_ := PanelContainer.new(); var s := box(Color.TRANSPARENT, 13, 0, Color(BRASS, .45), 1); s.content_margin_left = 30; s.content_margin_right = 30; s.content_margin_top = 18; s.content_margin_bottom = 26; in_.add_theme_stylebox_override("panel", s); p.add_child(in_)
	var c := col(14); in_.add_child(c); var h := row(18); c.add_child(h); h.add_child(lab(title, 40, INK, bold)); if note != "": h.add_child(low(lab(note, 21, GOLD, book)))
	h.add_child(fill()); h.add_child(low(key("", "no", "Close", func(): back.call(), 42))); c.add_child(rule()); var b := col(12); c.add_child(b); body = b; return b
func close() -> void:
	if page: page.queue_free(); page = null
	hud.visible = true; back = Callable()
func on_page() -> bool: return page != null
func head(s: String, size := 26) -> Label: return lab(s, size, GOLD, bold)
# ---- the map
func on_map() -> bool: return page != null and not page.find_children("*", "Control", true, false).filter(func(c): return c is LandMap).is_empty()
func land_map() -> void:
	if not map_button.visible: return
	g.fresh_map = false; var v: Village = g.v; var n := v.pieces(); var b := open("Your land", 0, Callable(), "%d of 12 new pieces are yours" % n if n else "Everything you know so far"); b.add_theme_constant_override("separation", 8)
	var line := mid(lab("Click to go there.", 20, SOFT, book)); var paper := LandMap.new(g, func(s: String): line.text = s); b.add_child(paper); b.add_child(line); paper.mouse_exited.connect(func(): line.text = "The red frame is what you see right now.")
# ---- the recipe book
func _shadow(k: String, px: int) -> TextureRect: # a page that is not filled yet only shows a dark shape
	var p := pic(k + "_1", px)
	if g.v.book.get(k, 0) < 2: p.modulate = Color(.04, .02, .01, .85)
	return p
func _first(page_: int) -> String: # what to show when you turn the page
	var l := Defs.RECIPES.keys().slice(page_ * 10, page_ * 10 + 10).filter(func(k): return g.v.book.has(k)); return l[0] if not l.is_empty() else ""
var turn_to := -1 # which page of the book, or -1: the one with the chosen recipe
func _riddle(k: String) -> String: # what belongs to people you don't know yet stays a secret
	return Defs.RECIPES[k].riddle
func _from(k: String) -> String: # one of the two comes from people you don't know well yet
	for t in Defs.RECIPES[k].of: if Defs.B[t].has("folk") and g.v.folk[Defs.B[t].folk].step < 3: return {"river": "with the river people", "forest": "with the forest people", "mountain": "with the mountain people"}[Defs.B[t].folk]
	return ""
func recipes(sel := "") -> void:
	var v: Village = g.v; g.fresh_page = false; var b := open("Recipe book", 1270, Callable(), "%d of %d recipes are known" % [v.pages(), Defs.pages_in(v.phase).size()]); var h := row(26); b.add_child(h); var left := col(10); h.add_child(left); var gr := GridContainer.new(); gr.columns = 5; gr.add_theme_constant_override("h_separation", 12); gr.add_theme_constant_override("v_separation", 12); left.add_child(gr); var found := Defs.RECIPES.keys().filter(func(k): return v.book.has(k))
	if sel == "" and turn_to < 0 and not found.is_empty(): var open_ := found.filter(func(k): return v.book[k] == 1); sel = open_[0] if not open_.is_empty() else found.back()
	if sel != "" and turn_to < 0: turn_to = Defs.RECIPES.keys().find(sel) / 10
	var page_ := clampi(turn_to, 0, Defs.pages_in(v.phase).size() / 10 - 1); turn_to = -1; var keys: Array = Defs.RECIPES.keys().slice(page_ * 10, page_ * 10 + 10)
	var marks := row(8); marks.alignment = BoxContainer.ALIGNMENT_CENTER; left.add_child(marks)
	for i in Defs.pages_in(v.phase).size() / 10: var m := key("Page %d" % (i + 1), "", "Recipes %d to %d" % [i * 10 + 1, i * 10 + 10], func(): turn_to = i; recipes(sel if Defs.RECIPES.keys().find(sel) / 10 == i else _first(i)), 38); m.custom_minimum_size.x = 110; lit(m, i == page_); marks.add_child(m)
	for k in keys:
		var how: int = v.book.get(k, 0); var c := card(156, 252, func(): recipes(k), k == sel); c.disabled = how == 0; gr.add_child(c); var x := inside(c, 4)
		var st := v.stage(k)
		if how == 1 and k != sel: c.add_theme_stylebox_override("normal", box(Color(.62, .46, .27, .50), 11, 0, LINE, 1))
		if how == 0: # a riddle, so you know what to look for
			x.add_child(mid(lab("?", 72 if _from(k) == "" else 50, Color(GOLD, .55), bold))); var t := mid(para(_riddle(k), 17, SOFT)); t.custom_minimum_size.x = 132; t.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; x.add_child(t); if _from(k) != "": var t2 := mid(para(_from(k), 14, Color(GOLD, .75))); t2.custom_minimum_size.x = 132; t2.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; x.add_child(t2)
			continue
		x.add_child(_shadow(k, 146)); x.add_child(mid(lab(Defs.B[k].name if how == 2 else {"found": "Found!", "asks": "Somebody waits", "helping": "A wish"}[st], 18, INK, bold))); var r := row(4); r.alignment = BoxContainer.ALIGNMENT_CENTER; x.add_child(r)
		if st == "known": r.add_child(pic(Defs.RECIPES[k].of[0] + "_1", 46)); r.add_child(low(lab("+", 22, SOFT, bold))); r.add_child(pic(Defs.RECIPES[k].of[1] + "_1", 46))
		elif st == "found": r.add_child(gap(46))
		else: r.add_child(pic("w_" + k, 46))
	h.add_child(rule(true)); var d := wide(col(9)); d.custom_minimum_size.x = 326; d.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(d)
	if sel == "": d.add_child(pic("book", 150)); d.add_child(mid(para("Some buildings belong together. Solve a riddle, and hold the two beside each other. If they glow, you have found one!", 22))); return
	var q: Dictionary = Defs.RECIPES[sel]; var f: Dictionary = Defs.B[sel]; var now := v.stage(sel); var two := row(8); two.alignment = BoxContainer.ALIGNMENT_CENTER; two.add_child(pic(q.of[0] + "_1", 78)); two.add_child(low(lab("+", 34, SOFT, bold))); two.add_child(pic(q.of[1] + "_1", 78)); var names := mid(lab("%s and %s" % [Defs.B[q.of[0]].name, Defs.B[q.of[1]].name], 19, SOFT))
	var steps := row(10); steps.alignment = BoxContainer.ALIGNMENT_CENTER; d.add_child(steps); var at: int = {"found": 1, "asks": 1, "helping": 1, "known": 2}[now] # found, help, make
	for i in 3:
		var p := row(4)
		if i < at: p.add_child(pic("yes", 22))
		p.add_child(lab(["Found", "Help", "Make"][i], 20, GOOD if i < at else (GOLD if i == at else Color(SOFT, .6)), bold)); steps.add_child(p)
		if i < 2: steps.add_child(lab(">", 20, SOFT, bold))
	if now == "known":
		d.add_child(pic(sel + "_1", 200)); d.add_child(mid(lab(f.name, 30, INK, bold))); d.add_child(two); d.add_child(names); d.add_child(mid(para(f.gives + ". Hold one beside the other, and join them.", 19)))
		if f.has("makes"): d.add_child(_makes(f, 19))
	elif now == "found": d.add_child(_shadow(sel, 190)); d.add_child(two); d.add_child(names); d.add_child(mid(para("These two belong together! But how? Somebody will soon come and tell you.", 20)))
	else:
		d.add_child(pic("w_" + sel, 150)); d.add_child(mid(lab(q.who, 26, INK, bold))); d.add_child(two)
		if now == "helping": d.add_child(mid(para("“%s”" % q.wish, 18, SOFT))); d.add_child(_wants(sel, 17))
		else: d.add_child(mid(para("%s has a wish. Help first, and then you can make it." % q.who, 20))); d.add_child(but("Listen", func(): close(); talk_wish(sel), "green", 22))
# ---- the hall, its safe and the laws
var _at_wonders := false # a City Hall shows two things: the way to the palace, and the wonders
func hall() -> void:
	var v: Village = g.v; v.see(["laws"]); var h := v.the("hall"); var none := h.is_empty(); var due: int = v.hall_due; var chest := none and not due; var b := open("Your chest" if chest else ("Your " + Defs.RANKS[due].hall if none else v.name_of(h)), 800 if chest else 1240); var r := row(28); b.add_child(r); var a := col(10); a.custom_minimum_size.x = 270; r.add_child(a); var p := pic("camp_1" if chest else "hall_%d" % (due if none else h.lv), 262); a.add_child(p)
	a.add_child(mid(para("This chest stands in your camp. A tenth of your taxes and of your wood goes in by itself. It pays for every step on your way." if chest else ("Your village was already a %s before there were halls, so this one is a gift. You only choose where it stands." % Defs.RANKS[due].name if none else "From under the golden dome you can see all your land at once." if v.phase >= 9 else Defs.RANKS[v.rank].text), 20, SOFT)))
	var stands := h if not none else v.the("camp")
	if not stands.is_empty(): var mv := but("Move" if not chest else "Move the camp", func(): g.carry(stands), "brown", 20, "move"); mv.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; a.add_child(mv)
	r.add_child(rule(true)); var m := wide(col(9)); m.custom_minimum_size.x = 370; r.add_child(m); var next := v.rank + 1
	if v.rank == 3 and not none: var two := row(8); m.add_child(two); two.add_child(but("The palace", func(): _at_wonders = false; hall(), "brown" if _at_wonders else "gold", 18)); two.add_child(but("The wonders", func(): _at_wonders = true; hall(), "gold" if _at_wonders else "brown", 18))
	if none and due: m.add_child(head("Ready to build")); m.add_child(para("It costs nothing.", 20)); m.add_child(_hall_button("Choose a place", "", _place_hall))
	elif next > 4 or next == 4 and _at_wonders: _wonders(m)
	elif v.step: _step_page(m, chest)
	else:
		var n: Dictionary = Defs.RANKS[next]; m.add_child(head(("To build a " if none else "To become a ") + n.hall))
		m.add_child(lab("In the chest" if chest else "In the safe", 19, SOFT))
		for k in n.safe: var l := row(9); l.add_child(pic(k, 32)); l.add_child(meter(minf(v.safe[k], n.safe[k]), n.safe[k])); var t := low(lab("%d of %d" % [mini(int(v.safe[k]), n.safe[k]), n.safe[k]], 19, INK, textb)); t.custom_minimum_size.x = 104; t.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; l.add_child(t); m.add_child(l)
		if n.recipes: var l := row(9); l.add_child(pic("book", 32)); l.add_child(meter(mini(v.pages(), n.recipes), n.recipes)); var t := low(lab("%d of %d" % [mini(v.pages(), n.recipes), n.recipes], 19, INK, textb)); t.custom_minimum_size.x = 104; t.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; l.add_child(t); m.add_child(l)
		var own_ := v.chest_gap(); if not own_.is_empty(): m.add_child(para("It fills by itself. If you don't want to wait, put in something of your own:", 17, SOFT)); var hh := row(10); m.add_child(hh); hh.add_child(wide(costs(own_))); hh.add_child(low(but("Half", func(): v.fill_chest(.5); g.sound.play("coins"); hall(), "brown", 18))); hh.add_child(low(but("Put it in", func(): v.fill_chest(); g.sound.play("coins"); hall(), "green", 19, "safe")))
		else: m.add_child(para("A tenth of your taxes, wood, stone and planks goes in by itself. Goals, recipes and old buildings you demolish add more.", 18, SOFT))
		m.add_child(rule()); m.add_child(lab("It brings", 20, SOFT))
		for s in n.gives: m.add_child(fact("yes", s))
		var why: String = v.why_not("hall") if none else v.why_no_hall(); m.add_child(_hall_button("Choose a place" if none else "Let it grow", why, _place_hall if none else func(): g.grow_hall()))
	if chest: return # laws come with the hall
	r.add_child(rule(true)); var w := wide(col(9)); w.custom_minimum_size.x = 400; r.add_child(w); var t2 := row(10); w.add_child(t2); t2.add_child(head("Laws")); t2.add_child(low(lab("%d of %d in use" % [v.laws.size(), v.rank] if v.rank else "They come with your Village Hall", 19, SOFT)))
	for k in Defs.LAWS:
		var l: Dictionary = Defs.LAWS[k]; var on := v.law(k); var q := row(10); q.add_child(low(pic(l.icon, 40))); var c := wide(col(1)); q.add_child(c); c.add_child(lab(l.name, 21, INK, bold)); c.add_child(lab(l.good, 17, GOOD)); c.add_child(lab(l.bad, 17, BAD)); var u := low(but("In use" if on else "Use", func(): v.set_law(k, not on); g.sound.play("page" if on else "law"); hall(), "green" if on else "brown", 18)); u.disabled = not on and v.laws.size() >= v.rank; u.custom_minimum_size.x = 96; q.add_child(u); w.add_child(q)
func _step_page(m: VBoxContainer, chest: bool) -> void: # everything the next step needs, and what it brings
	var v: Village = g.v; var p := v.phase + 1; var n: Dictionary = Defs.PHASES[p]; var hall_: bool = n.need[0][0] == "hall"; m.add_child(head(("To become an " if n.name[0] in "AEIOU" else "To become a ") + n.name)); var gr := GridContainer.new(); gr.columns = 2; gr.add_theme_constant_override("h_separation", 26); gr.add_theme_constant_override("v_separation", 7); m.add_child(gr); if chest: gr.columns = 1
	for q in v.needs(p):
		if q[0].begins_with("hall_"): continue
		var l := row(9); l.add_child(pic(q[0], 32)); l.tooltip_text = q[1]; l.mouse_filter = Control.MOUSE_FILTER_PASS; var b := meter(q[2], q[3]); if not chest: b.custom_minimum_size.x = 60; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.add_child(b); var t := low(lab("%d of %d" % [q[2], q[3]], 18, GOOD if q[2] >= q[3] else INK, textb)); t.custom_minimum_size.x = 104 if chest else 122; t.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; l.add_child(t); gr.add_child(wide(l))
	var own_ := v.chest_gap(); if not own_.is_empty(): m.add_child(para("It fills by itself. If you don't want to wait, put in something of your own:", 17, SOFT)); var hh := row(10); m.add_child(hh); hh.add_child(wide(costs(own_))); hh.add_child(low(but("Half", func(): v.fill_chest(.5); g.sound.play("coins"); hall(), "brown", 18))); hh.add_child(low(but("Put it in", func(): v.fill_chest(); g.sound.play("coins"); hall(), "green", 19, "safe")))
	else: m.add_child(para("A tenth of your taxes, wood, stone and planks goes in by itself. Goals, recipes and helping people add a little more.", 18, SOFT))
	m.add_child(rule()); m.add_child(lab("It brings", 20, SOFT)); for s in n.gives: m.add_child(fact("yes", s))
	if not hall_: m.add_child(mid(para("It happens by itself, as soon as everything is there.", 18, GOLD))); return
	var none := v.the("hall").is_empty(); if none and v.why_not("hall") != "": m.add_child(mid(para("As soon as all of it is there, you choose a place for your Village Hall.", 18, GOLD))); return
	m.add_child(_hall_button("Choose a place" if none else "Let it grow", v.why_not("hall") if none else v.why_no_hall(), _place_hall if none else func(): g.grow_hall()))
func _wonders(m: VBoxContainer) -> void: # what comes after the biggest hall
	var v: Village = g.v; if v.rank > 3: m.add_child(head("Wonders"))
	m.add_child(para("There is only one of each in the whole world. The safe pays for them, and every people brings the plans for one.", 19, SOFT))
	for k in Defs.WONDERS:
		var f: Dictionary = Defs.B[k]; var who: Dictionary = Defs.FOLKS[f.folk]; var at: int = v.the(k).get("lv", 0); var open_: bool = v.folk[f.folk].step == 3; var c := card(370, 126, func(): wonder(k), false); c.disabled = not open_; c.tooltip_text = f.name if open_ else ""; m.add_child(c); var h := row(12); h.set_anchors_preset(Control.PRESET_FULL_RECT); h.offset_left = 12; h.offset_right = -12; h.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.add_child(h); var p := low(pic(k + "_3", 100)); h.add_child(p); var x := low(wide(col(3))); h.add_child(x)
		if not open_: p.modulate = Color(.12, .09, .07, .85); x.add_child(lab("Still a secret", 21, INK, bold)); x.add_child(para("%s bring the plans once they live here." % who.name, 16, SOFT)); continue
		x.add_child(lab(f.name, 22, INK, bold)); x.add_child(para(f.gives + ".", 16, SOFT)); x.add_child(lab("Finished!" if at == 3 else ("Step %d of 3" % (at + 1) if at else "Ready to begin"), 17, GOOD if at == 3 else GOLD, bold))
func wonder(k: String) -> void: # the plan of one wonder, and its next step
	_at_wonders = true; var v: Village = g.v; var f: Dictionary = Defs.B[k]; var w: Dictionary = Defs.WONDERS[k]; var o := v.the(k); var b := open(f.name, 880, hall); var r := row(28); b.add_child(r); var a := col(8); a.alignment = BoxContainer.ALIGNMENT_CENTER; r.add_child(a); a.add_child(pic(k + "_3", 300)); r.add_child(rule(true)); var m := wide(col(11)); m.custom_minimum_size.x = 440; r.add_child(m)
	m.add_child(para(f.text, 21)); m.add_child(fact("star", f.gives + ".", GOOD)); m.add_child(rule()); _wonder_step(k, m, func(): wonder(k)); if o.is_empty(): return
	var see := but("Show me", func(): close(); g.view.goto = View.middle(o), "brown", 19); see.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; a.add_child(see)
func _wonder_step(k: String, m: VBoxContainer, again: Callable) -> void: # three steps, what the next one costs, and how full the safe is
	var v: Village = g.v; var w: Dictionary = Defs.WONDERS[k]; var at: int = v.the(k).get("lv", 0)
	if at == 3: m.add_child(para("It is finished, and it will stand here longer than anybody can remember.", 20, GOOD)); return
	m.add_child(head("Step %d of 3: %s" % [at + 1, w.names[at]], 23))
	for q in w.steps[at]: var l := row(9); l.add_child(pic(q, 32)); l.add_child(meter(minf(v.safe[q], w.steps[at][q]), w.steps[at][q])); var t := low(lab("%d of %d" % [mini(int(v.safe[q]), w.steps[at][q]), w.steps[at][q]], 19, INK, textb)); t.custom_minimum_size.x = 118; t.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; l.add_child(t); m.add_child(l)
	var tr: Array = Defs.TREASURES[Defs.B[k].folk]; var have: int = v.treasure[Defs.B[k].folk]; var tl := row(9); tl.add_child(pic(tr[0], 32)); tl.add_child(meter(mini(have, Defs.TREASURE[at]), Defs.TREASURE[at])); var tn := low(lab("%d of %d" % [mini(have, Defs.TREASURE[at]), Defs.TREASURE[at]], 19, INK, textb)); tn.custom_minimum_size.x = 118; tn.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; tl.add_child(tn); tl.tooltip_text = tr[1]; m.add_child(tl)
	var why := v.why_no_wonder(k); var mine := v.to_give(k)
	if not mine.is_empty(): m.add_child(para("The safe fills by itself. If you don't want to wait, add something of your own:", 17, SOFT)); var h := row(10); m.add_child(h); h.add_child(wide(costs(mine))); h.add_child(low(but("Add it", func(): v.give(k); g.sound.play("coins"); again.call(), "green", 20, "safe")))
	m.add_child(_hall_button("Choose a place" if at == 0 else "Build the next step", why, (func(): place_it(k)) if at == 0 else func(): g.grow_wonder(k)))
func _wonder(o: Dictionary, c: VBoxContainer) -> void: # at the side, while you look at it
	c.add_child(para(Defs.B[o.type].text if o.lv == 3 else "It is still growing.", 19, SOFT))
	if o.lv == 3: c.add_child(fact("star", Defs.B[o.type].gives + ".", GOOD))
	else: _wonder_step(o.type, c, func(): show_side(o))
func _hall_button(s: String, why: String, f: Callable) -> VBoxContainer:
	var c := col(4); var x := but(s, f, "gold", 23); x.disabled = why != ""; c.add_child(x)
	if why != "": c.add_child(mid(para(why + ".", 17, SOFT)))
	return c
func _place_hall() -> void: close(); g.start_building(); cat = "village"; g.pick("hall")
# ---- the port, the boat and the river people
var aim := "river"
func port() -> void:
	var v: Village = g.v; g.fresh_tale = false; var o := v.the("port"); var b := open("The port", 640 if v.tales.is_empty() else 1040); var r := row(30); b.add_child(r); var a := wide(col(10)); a.custom_minimum_size.x = 540; r.add_child(a)
	if not v.trip.is_empty():
		var left: float = v.trip.back - v.played; a.add_child(head("The boat is on its way")); var h := row(18); h.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(pic(Defs.CREW[v.trip.who].icon, 150)); h.add_child(pic("boat", 170)); a.add_child(h); a.add_child(mid(para(Defs.CREW[v.trip.who].name + " packed " + " and ".join(v.trip.with.map(func(k): return (Defs.PACK[k].name as String).to_lower())) + ".", 21))); a.add_child(meter(v.played - v.trip.from, v.trip.back - v.trip.from, 16)); a.add_child(mid(lab("Back in about %d minute%s" % [maxi(1, ceili(left / 60)), "" if left <= 60 else "s"], 20, SOFT)))
	else:
		if not v.open_to(aim): aim = "river"
		if v.open_to("forest"): # far places, once somebody has told you about them
			a.add_child(head("Where to?")); var w := row(10); a.add_child(w)
			for k in Defs.FOLKS:
				var f: Dictionary = Defs.FOLKS[k]; var yes := v.open_to(k); var c := card(176, 96, func(): aim = k; port(), aim == k); wide(c); c.disabled = not yes; c.tooltip_text = f.place if yes else f.far; var x := row(8); x.set_anchors_preset(Control.PRESET_FULL_RECT); x.offset_left = 9; x.offset_right = -6; x.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.add_child(x); var p := low(pic(f.map, 72)); x.add_child(p); var y := low(wide(col(0))); x.add_child(y); w.add_child(c)
				if not yes: p.modulate = Color(.35, .30, .27, .8)
				y.add_child(para({"river": "The river", "forest": "The forest", "mountain": "Mountains"}[k], 18)); y.add_child(lab("%d minutes" % roundi(v.trip_time(crew, k) / 60) if yes else "Unknown", 15, SOFT))
		a.add_child(head("Who goes?")); var h := row(10); a.add_child(h)
		for k in Defs.CREW: var f: Dictionary = Defs.CREW[k]; var c := card(174, 196, func(): crew = k; port(), crew == k); wide(c); var x := inside(c, 0, 4, 8); x.add_child(pic(f.icon, 100)); x.add_child(mid(lab(f.name, 18, INK, bold))); var t := mid(para(f.text, 15, SOFT)); t.custom_minimum_size.x = 150; t.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; x.add_child(t); h.add_child(c)
		a.add_child(head("What do they pack? Choose two")); var j := row(10); a.add_child(j)
		for k in Defs.PACK: var f: Dictionary = Defs.PACK[k]; var c := card(128, 132, func(): _pack(k), k in packs); wide(c); var x := inside(c, 0, 4, 6); x.add_child(pic(f.icon, 66)); x.add_child(mid(lab(f.name, 17, INK, textb))); var q := costs(f.cost, 16); q.alignment = BoxContainer.ALIGNMENT_CENTER; x.add_child(q); j.add_child(c)
		var why := v.why_no_trip(crew, packs, aim); var last := row(12); a.add_child(last); last.add_child(wide(_hall_button("Set sail", why, func(): g.sail(crew, packs, aim)))); last.add_child(low(but("Move the port", func(): g.carry(o), "brown", 18)))
	if not o.is_empty() and not v.trip.is_empty(): var mv := but("Move the port", func(): g.carry(o), "brown", 18); mv.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; a.add_child(mv)
	if v.tales.is_empty(): return
	var t: Dictionary = v.tales[0]; r.add_child(rule(true)); var c := col(12); c.custom_minimum_size.x = 380; c.alignment = BoxContainer.ALIGNMENT_CENTER; r.add_child(c); c.add_child(mid(head("The last journey"))); c.add_child(pic(Defs.CREW[t.who].icon, 150)); c.add_child(mid(para("“%s”" % t.text, 20)))
	if t.has("deco"): c.add_child(pic("d_" + t.deco, 104)); c.add_child(mid(para("A souvenir: %s. You find it under Decorate." % Defs.a(Defs.DECO[t.deco].name), 18, GOOD)))
	if t.has("found"): var tr: Array = Defs.TREASURES[t.to]; var fr := row(8); fr.alignment = BoxContainer.ALIGNMENT_CENTER; fr.add_child(pic(tr[0], 40)); fr.add_child(low(lab("%d %s, for a wonder" % [t.found, tr[1].to_lower() if t.found > 1 else tr[1].to_lower().trim_suffix("s")], 18, INK, book))); c.add_child(fr)
	if not t.gift.is_empty(): var gift := row(8); gift.alignment = BoxContainer.ALIGNMENT_CENTER; gift.add_child(lab("They brought home", 18, SOFT)); gift.add_child(costs(t.gift, 19)); c.add_child(gift)
func _pack(k: String) -> void:
	if k in packs: packs.erase(k)
	else: packs.append(k)
	if packs.size() > 2: packs.pop_front()
	port()
# ---- the square and its festivals
func stars(n: int, px := 34) -> HBoxContainer:
	var h := row(3)
	for i in 3: h.add_child(pic("star" if i < n else "star0", px))
	return h
var feast_sel := "lanterns"
func square(q: Vector2i) -> void:
	var v: Village = g.v; var l := v.square_at(q); if l.is_empty(): return
	var b := open("Your square", 1010); var n := v.kinds_near(l); var st := v.stars(l); var top := row(16); b.add_child(top); top.add_child(low(stars(st, 46))); var next := "Beautiful! A festival here will be perfect." if st == 3 else "%d different decorations around it. With %d you get %s." % [n, Defs.PRETTY[st], "the second star" if st == 1 else "all three stars"]; top.add_child(low(wide(para(next, 21)))); top.add_child(low(but("Decorate", func(): close(); g.start_building(); cat = "deco"; g.pick(""), "brown", 20, "brush")))
	b.add_child(rule()); b.add_child(head("An evening festival")); var h := row(14); b.add_child(h)
	for k in Defs.FEASTS:
		var f: Dictionary = Defs.FEASTS[k]; var c := card(300, 262, func(): feast_sel = k; square(q), k == feast_sel); wide(c); var x := inside(c, 5, 8, 10); x.add_child(pic(f.icon, 96)); x.add_child(mid(lab(f.name, 23, INK, bold))); var t := mid(para(f.text, 17, SOFT)); t.custom_minimum_size.x = 262; t.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; x.add_child(t); var p := costs(f.cost, 19); p.alignment = BoxContainer.ALIGNMENT_CENTER; x.add_child(p); h.add_child(c)
	var f2: Dictionary = Defs.FEASTS[feast_sel]; var got: bool = feast_sel in v.prizes; var pr := row(10); pr.alignment = BoxContainer.ALIGNMENT_CENTER; pr.add_child(pic("d_" + f2.prize, 44)); pr.add_child(low(lab("You have its keepsake already." if got else "With three stars it leaves you a keepsake: %s." % Defs.a(Defs.DECO[f2.prize].name), 19, SOFT, book))); b.add_child(pr); b.add_child(_hall_button("Celebrate this evening", v.why_no_feast(feast_sel), func(): if v.plan_feast(feast_sel, q): g.sound.play("goal"); close(); refresh()))
func feast_over(k: String, n: int, prize: String, gold: int) -> void: # the morning after, told by the children
	var words_: String = ["", "That was nice! Next time with more flowers and lights, please.", "What an evening! We are not tired at all.", "That was the best evening of our whole lives!"][n]
	if g.mode != "look" or on_page() or not g.running or g.photo: say("%s It brought %d gold.%s" % [words_, gold, " You got %s!" % Defs.a(Defs.DECO[prize].name) if prize != "" else ""], true, "w_townsquare"); return
	var c := _talk("w_townsquare", Defs.FEASTS[k].name, words_); var h := row(12); c.add_child(h); h.add_child(stars(n, 40)); h.add_child(gap(6)); h.add_child(pic("gold", 34)); h.add_child(low(lab("%d from the visitors" % gold, 20)))
	if prize != "": var p := row(12); c.add_child(p); p.add_child(pic("d_" + prize, 92)); p.add_child(low(wide(para("A keepsake for you: %s. You find it under Decorate." % Defs.a(Defs.DECO[prize].name), 20, GOOD))))
	var f := row(10); c.add_child(f); f.add_child(but("Good night!", close_talk, "gold", 22))
# ---- the merchant
func merchant() -> void:
	var v: Village = g.v; if v.shop.is_empty(): return
	var b := open("The merchant", 1010); var top := row(18); b.add_child(top); top.add_child(pic("w_merchant", 132)); top.add_child(low(wide(para("“Rare things from far away! I am here until the afternoon. And the box? Not even I know what is inside.”", 23)))); var h := row(14); b.add_child(h)
	for i in v.shop.offers.size():
		var o: Dictionary = v.shop.offers[i]; var box_: bool = o.what == "box"; var c := PanelContainer.new(); c.add_theme_stylebox_override("panel", box(Color(CARD, .46), 11, 12, LINE, 1)); wide(c); var x := col(6); x.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(x); var p := pic("box" if box_ else "d_" + o.what, 138); x.add_child(p); x.add_child(mid(lab("A mysterious box" if box_ else Defs.DECO[o.what].name, 21, INK, bold))); var t := mid(para("Wood, gold, a treasure, or an old boot." if box_ else Defs.DECO[o.what].text, 16, SOFT)); t.custom_minimum_size = Vector2(196, 70); x.add_child(t)
		if o.sold: p.modulate = Color(.4, .36, .33, .8); x.add_child(mid(lab("Sold", 20, SOFT, bold)))
		else: var y := but(str(o.price), func(): if v.buy(i): merchant(), "gold", 21, "gold"); y.tooltip_text = "Buy %s" % ("the box" if box_ else Defs.DECO[o.what].name); y.disabled = v.res.gold < o.price; y.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; x.add_child(y)
		h.add_child(c)
	if v.own.values().any(func(n): return n > 0): b.add_child(mid(para("What you bought waits for you under Decorate.", 18, SOFT)))
# ---- photographs
var _photo: Control; var _dream: CanvasLayer; var _white: ColorRect; var dreamy := false
func photo_bar() -> void:
	close(); close_side(); close_talk(); hud.visible = false; end_photo(true); _photo = Control.new(); _photo.theme = look; _photo.set_anchors_preset(Control.PRESET_FULL_RECT); _photo.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(_photo); var p := panel(16, 18, 12); _photo.add_child(p); var h := row(9); p.add_child(h)
	for q in [["As it is", "", -1.0], ["Morning", "", .03], ["Day", "sun", .35], ["Golden evening", "", .725], ["Night", "moon", .88]]:
		var b := key(q[0] if q[1] == "" else "", q[1], q[0], func(): g.view.light_clock = q[2]; g.view._lamp_wait = 0; photo_bar(), 46); lit(b, absf(g.view.light_clock - q[2]) < .001)
		if q[1] == "": b.add_theme_constant_override("h_separation", 0); b.custom_minimum_size.x = 100 if q[0].length() < 9 else 140
		h.add_child(b)
	h.add_child(rule(true)); var d := key("Soft edges", "", "Sharp in the middle, dreamy around it", func(): dreamy = not dreamy; photo_bar(), 46); d.custom_minimum_size.x = 118; lit(d, dreamy); h.add_child(d); h.add_child(rule(true)); h.add_child(but("Take the photo", func(): g.shoot(), "green", 22, "camera")); h.add_child(low(key("", "no", "Close", func(): g.stop_photo(), 42)))
	var t := lab("Hold the right button to turn, also very low. The wheel comes closer.", 18, INK, book); _photo.add_child(t); p.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); p.grow_horizontal = Control.GROW_DIRECTION_BOTH; p.grow_vertical = Control.GROW_DIRECTION_BEGIN; p.offset_bottom = -18; t.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); t.grow_horizontal = Control.GROW_DIRECTION_BOTH; t.grow_vertical = Control.GROW_DIRECTION_BEGIN; t.offset_bottom = -98
	if dreamy: _dream = CanvasLayer.new(); _dream.layer = 0; g.add_child(_dream); var c := ColorRect.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = load("res://shaders/photo.gdshader"); c.material = m; _dream.add_child(c)
func end_photo(again := false) -> void:
	if _photo: _photo.queue_free(); _photo = null
	if _dream: _dream.queue_free(); _dream = null
	if not again: hud.visible = true; refresh()
func flash(file: String) -> void: # white for a moment, like a real camera
	if _photo == null: return
	var w := ColorRect.new(); w.color = Color(1, .98, .92, .9); w.set_anchors_preset(Control.PRESET_FULL_RECT); w.mouse_filter = Control.MOUSE_FILTER_IGNORE; _photo.add_child(w); var tw := w.create_tween(); tw.tween_property(w, "color:a", 0.0, .5); tw.tween_callback(w.queue_free)
	var p := panel(12, 14, 8); p.position = Vector2(16, 16); _photo.add_child(p); var h := row(12); p.add_child(h); h.add_child(pic("frame", 48)); h.add_child(low(lab("Saved in your Pictures, in the folder Hearthwood." if file != "" else "The photo could not be saved.", 20, GOOD if file != "" else BAD, book)))
	if file != "": h.add_child(low(but("Open the folder", func(): OS.shell_open(file.get_base_dir()), "brown", 18)))
	var gone := p.create_tween(); gone.tween_interval(7); gone.tween_callback(p.queue_free)
# ---- the rest
func village_page() -> void:
	var v: Village = g.v; var b := open("Your " + Defs.PHASES[v.phase].name, 1180, Callable(), Defs.PHASES[v.phase].text); var h := row(30); b.add_child(h); var c := col(6); c.custom_minimum_size.x = 510; h.add_child(c); c.add_child(head("Goods, each minute")); var some := false
	for k in Defs.RES.filter(func(r): return Defs.RES_RANK[r] <= v.rank):
		var l := row(9); l.add_child(pic(k, 34)); some = some or v.full.has(k)
		for q in [[Defs.RES_NAMES[k], INK, 74, text], [short(v.res[k]) + ("" if k == "gold" else " / " + short(v.room_for(k))), GOLD if v.full.has(k) else INK, 116, textb], ["+%d" % roundi(v.made[k]), GOOD, 60, text], ["-%d" % roundi(v.used[k]), BAD, 54, text]]: var n := low(lab(q[0], 20, q[1], q[3])); n.custom_minimum_size.x = q[2]; l.add_child(n)
		if k != "gold" and v.may_sell() and v.res[k] >= 10: var n := mini(100, int(v.res[k])); var x := but("Sell %d for %d" % [n, roundi(n * Defs.PRICES[k])], func(): if v.sell(k, n): g.sound.play("coins"); village_page(), "brown", 16); x.disabled = n < 10; l.add_child(low(x))
		c.add_child(l)
	c.add_child(para(("Full stores make nothing more. " if some else "") + "Every Barn gives room for %d more of each kind. " % Defs.BARN + ("Sell what you don't need." if v.may_sell() else "A Market buys what you don't need."), 17, GOLD if some else SOFT))
	h.add_child(rule(true)); var d := wide(col(7)); h.add_child(d); d.add_child(head("People")); var room: int = v.homes().room; d.add_child(fact("people", "%d people live here, and there is room for %d." % [v.pop, room])); var w := v.busy()
	d.add_child(fact("worker", ("Every family has work. " if w >= 1 else "%d people live in families without work, and they pay no taxes. Build farms and workshops. " % roundi(v.pop * (1 - w))) + ("Some buildings wait for workers: build more homes." if v.jobs() > v.pop else ""), INK if w >= 1 else BAD)); d.add_child(para("One worker feeds a family of four.", 17, SOFT))
	for k in v.folk: if v.folk[k].step: var fr := row(8); fr.add_child(pic(Defs.FOLKS[k].icon, 30)); fr.add_child(low(lab(Defs.FOLKS[k].name, 20, INK, book))); fr.add_child(low(hearts(k, 24))); d.add_child(fr)
	d.add_child(gap(2)); d.add_child(head("Happiness: %d of 100" % v.happy))
	for q in v.joy_parts(): var l := row(10); var n := lab("%+d" % q[1], 19, GOOD if q[1] >= 0 else BAD, textb); n.custom_minimum_size.x = 44; l.add_child(n); l.add_child(lab(q[0], 19)); d.add_child(l)
	var worn := v.worn(); var r := row(10); d.add_child(rule()); r.add_child(pic("broom", 38)); r.add_child(low(wide(para("Your nice places are as good as new." if worn < .05 else ("People are getting used to your nice places." if worn < .5 else "Your nice places need some love. Hardly anybody looks at them any more."), 18, INK if worn < .5 else BAD)))); d.add_child(r)
	if worn >= .05: var cost := v.care_cost(); var rr := row(10); rr.add_child(wide(costs(cost, 18))); var x := but("Sweep, paint and plant", func(): if v.look_after(): g.sound.play("brush"); village_page(), "green", 19); x.disabled = v.missing(cost) != ""; rr.add_child(low(x)); d.add_child(rr)
	d.add_child(para("Good news and festivals make people happy for a while. Happy people pay much more. Below 40, nobody new moves in.", 17, SOFT))
func give_book() -> void: # an old woman, an old book, and one thought
	g.v.seen.book = true; var c := _talk("w_farmstead", "Grandmother Ilse", "Take this, my dear. It is my mother's book. She always said: some buildings belong together. Hold one beside the other for a moment, and watch if they glow."); var h := row(10); c.add_child(h); h.add_child(but("Open the book", func(): close_talk(); recipes(), "green", 22)); h.add_child(but("Thank you", close_talk, "brown", 22))
func way() -> void: # from a camp to an empire
	var v: Village = g.v; g.fresh_way = false; var b := open("The way of your settlement", 1180, Callable(), "From a tent to something that people will talk about"); var h := row(26); b.add_child(h); var gr := GridContainer.new(); gr.columns = 5; gr.add_theme_constant_override("h_separation", 10); gr.add_theme_constant_override("v_separation", 10); h.add_child(gr)
	for i in Defs.PHASES.size() + Defs.LATER.size():
		var later := i >= Defs.PHASES.size(); var name_: String = Defs.LATER[i - Defs.PHASES.size()][0] if later else Defs.PHASES[i].name; var icon: String = Defs.LATER[i - Defs.PHASES.size()][1] if later else Defs.PHASES[i].icon
		var c := PanelContainer.new(); c.add_theme_stylebox_override("panel", box(Color(.45, .29, .10, .72) if i == v.phase else Color(CARD, .46 if i < v.phase else .25), 11, 8, GOLD if i == v.phase else LINE, 3 if i == v.phase else 1)); c.custom_minimum_size = Vector2(134, 168); gr.add_child(c); var x := col(3); x.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(x)
		var p := pic(icon, 96, true); p.modulate = Color.WHITE if i <= v.phase else (Color(.55, .5, .47, .85) if i == v.phase + 1 else Color(.16, .12, .10, .85)); x.add_child(p); x.add_child(mid(lab(name_, 17, INK if i <= v.phase + 1 else SOFT, bold))); x.add_child(mid(lab("You are here" if i == v.phase else ("" if i < v.phase else ("Next" if i == v.phase + 1 else ("Later" if later else ""))), 15, GOLD, textb)))
	h.add_child(rule(true)); var d := wide(col(8)); d.custom_minimum_size.x = 350; d.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(d)
	if v.phase >= Defs.PHASES.size() - 1: d.add_child(mid(para("From a tent to an empire! There is nothing left to become, and so much left to build.", 21))); return
	var n: Dictionary = Defs.PHASES[v.phase + 1]; d.add_child(head(("To become an " if n.name[0] in "AEIOU" else "To become a ") + n.name))
	var list := v.needs(v.phase + 1); if v.rank == 0 and list[0][0] == "hall_1": list.append(list.pop_front()); list[-1][1] = "Then build the Village Hall"
	for q in list:
		var l := row(9); l.add_child(pic(q[0], 34)); l.add_child(low(wide(lab(q[1], 19)))); l.add_child(low(lab("%d of %d" % [q[2], q[3]], 19, GOOD if q[2] >= q[3] else INK, textb))); if q[2] >= q[3]: l.add_child(low(pic("yes", 20)))
		d.add_child(l)
	if v.step or n.need[0][0] == "hall": var go := but("Look into the chest" if v.rank == 0 else "Look into the safe", func(): hall(), "green", 20, "safe"); d.add_child(go)
	d.add_child(rule()); d.add_child(lab("It brings", 19, SOFT))
	for t in n.gives: d.add_child(fact("yes", t))
func start(can_go: bool) -> void: # the village lies behind it
	close(); close_side(); close_talk(); hud.visible = false; page = Control.new(); page.theme = look; page.set_anchors_preset(Control.PRESET_FULL_RECT); page.mouse_filter = Control.MOUSE_FILTER_STOP; add_child(page); back = g.resume if can_go else func(): pass
	var gr := Gradient.new(); gr.colors = [Color(.10, .06, .035, .92), Color(.11, .065, .04, .80), Color(.12, .07, .04, 0)]; gr.offsets = [0, .5, 1]; var gt := GradientTexture2D.new(); gt.gradient = gr; gt.width = 512; gt.height = 4; var bg := TextureRect.new(); bg.texture = gt; bg.set_anchors_preset(Control.PRESET_LEFT_WIDE); bg.offset_right = 940; bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; bg.mouse_filter = Control.MOUSE_FILTER_IGNORE; page.add_child(bg)
	var c := col(13); c.set_anchors_and_offsets_preset(Control.PRESET_LEFT_WIDE); c.alignment = BoxContainer.ALIGNMENT_CENTER; c.offset_left = 110; c.offset_right = 700; c.offset_bottom = -30; page.add_child(c); var t := lab("A Quiet Crown", 96, GOLD, bold); t.add_theme_constant_override("shadow_offset_y", 4); c.add_child(t); c.add_child(lab("A small village by the river", 28, INK, book)); c.add_child(gap(24))
	if Review.on(): c.add_child(but("Ready villages", villages, "green" if not can_go else "brown", 28 if not can_go else 24)) # the review build
	if can_go:
		c.add_child(but("Continue", g.resume, "green", 28)); c.add_child(but("New village", g.new_village, "brown", 24))
		if not Review.on(): c.add_child(but("My villages", villages, "brown", 24))
	else: c.add_child(but("Start a village", g.new_village, "green" if not Review.on() else "brown", 28 if not Review.on() else 24))
	c.add_child(but("How to play", help, "brown", 24)); c.add_child(but("Settings", settings, "brown", 24)); c.add_child(but("Save and quit" if can_go else "Quit", g.quit, "brown", 24))
	for b in c.get_children(): if b is Button: b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; b.custom_minimum_size.x = 340
	var ver := lab("Version " + str(ProjectSettings.get_setting("application/config/version")) + (", for the review" if Review.on() else ""), 18, SOFT); ver.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); ver.grow_vertical = Control.GROW_DIRECTION_BEGIN; ver.offset_left = 112; ver.offset_bottom = -24; page.add_child(ver)
func villages(full := false) -> void:
	if Review.on(): _review(full); return
	var b := open("My villages", 860, g.to_start); if full: b.add_child(para("All 5 places are taken. Remove a village to make room for a new one.", 21, BAD))
	for i in range(1, 6):
		var s: Dictionary = g.peek(i); var h := row(18); h.custom_minimum_size.y = 82; b.add_child(h)
		if s.is_empty(): h.add_child(low(pic("house_1", 60))); h.get_child(0).modulate = Color(.1, .06, .04, .6); h.add_child(low(lab("Place %d is free" % i, 22, SOFT, book)))
		else:
			h.add_child(low(pic(["house_1", "hall_1", "hall_2", "hall_3", "hall_4"][clampi(int(s.rank), 0, 4)], 82, true))); var c := low(wide(col(0))); h.add_child(c); c.add_child(lab("%s with %d villagers" % [Defs.RANKS[int(s.rank)].name, int(s.pop)], 25, INK, bold)); c.add_child(lab("%d buildings, played for %d minutes" % [s.b.size(), int(s.played / 60)], 18, SOFT))
			var sure := [false]; var r := but("Remove", func(): pass, "red", 19); r.pressed.connect(func(): _sure(sure, r, func(): g.forget(i); villages())); h.add_child(low(r)); h.add_child(low(but("Play", func(): g.play(i), "green", 19)))
		if i < 5: b.add_child(rule())
func _review(full := false) -> void: # the review build: a ready village for every phase, and places of your own
	var b := open("Ready villages", 1460, g.to_start, "One for every phase. Start over brings it back as it was."); var l := Review.ready_ones(); if full: b.add_child(para("All your own places are taken. Remove a village to make room for a new one.", 21, BAD))
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 34); grid.add_theme_constant_override("v_separation", 9); b.add_child(grid); var half := ceili(l.size() / 2.0)
	for n in half * 2: # down the left side, then down the right one
		var i := n / 2 + (half if n % 2 else 0) + 1; if i > l.size(): grid.add_child(gap(0)); continue
		var h := row(14); wide(h); h.custom_minimum_size = Vector2(660, 66); grid.add_child(h); h.add_child(low(pic(l[i - 1][2], 60, true))); var c := low(wide(col(-2))); h.add_child(c); c.add_child(lab("%d. %s" % [i, l[i - 1][0]], 23, INK, bold)); c.add_child(para(l[i - 1][1], 17, SOFT))
		if FileAccess.file_exists(g._file(i)): var sure := [false]; var r := but("Start over", func(): pass, "brown", 17); r.pressed.connect(func(): _sure(sure, r, func(): g.forget(i); _review(), "Really?")); h.add_child(low(r))
		h.add_child(low(but("Play", func(): g.play(i), "green", 19)))
	b.add_child(rule()); var own := HFlowContainer.new(); own.add_theme_constant_override("h_separation", 12); b.add_child(own); own.add_child(low(lab("Your own", 23, GOLD, bold)))
	for i in range(Review.first_own(), g.places() + 1):
		var s: Dictionary = g.peek(i); if s.is_empty(): continue
		own.add_child(low(but("%s, %d people" % [Defs.PHASES[int(s.get("phase", 0))].name, int(s.pop)], func(): g.play(i), "green", 17))); var sure := [false]; var r := but("Remove", func(): pass, "red", 15); r.pressed.connect(func(): _sure(sure, r, func(): g.forget(i); _review(), "Really?")); own.add_child(low(r))
	own.add_child(low(but("New village", g.new_village, "brown", 19)))
func settings() -> void:
	var b := open("Settings", 860, g.to_start); var line := func(icon: String, t: String, d: String, s: String, f: Callable): var h := row(16); b.add_child(h); h.add_child(low(pic(icon, 46))); var c := low(wide(col(-2))); h.add_child(c); c.add_child(lab(t, 24, INK, bold)); c.add_child(para(d, 18, SOFT)); var x := low(but(s, f, "brown", 20)); x.custom_minimum_size.x = 180; h.add_child(x)
	line.call("fiddle", "Music", "Three calm pieces, with long pauses in between.", Sound.STEP_NAMES[g.sound.music], func(): g.louder("music"); settings())
	line.call("c_village", "Sounds", "The river, birds, crickets, and everything you build.", Sound.STEP_NAMES[g.sound.sounds], func(): g.louder("sounds"); settings())
	line.call("sun", "Graphics", "Light looks a little softer and has no reflections in the water, but runs much faster. This game runs on: " + RenderingServer.get_video_adapter_name(), "Light" if g.opt.light else "Full", func(): g.set_opt("light", not g.opt.light); settings())
	line.call("camera", "The opening film", "From one camp to an empire. It only plays by itself the first time.", "Watch", func(): g.watch())
	line.call("c_homes", "Screen", "F11 does the same at any time.", "Whole screen" if g.is_full() else "Window", func(): g.flip_screen(); settings())
	line.call("gear", "Show the speed", "Pictures per second, in the corner. 60 is perfect, 30 is fine.", "Shown" if g.opt.perf else "Hidden", func(): g.set_opt("perf", not g.opt.perf); settings())
func help() -> void:
	var b := open("How to play", 1300, g.to_start); var h := row(26); b.add_child(h); var first := true
	for part in [["The village", [["road", "Homes, farms and workshops need a road beside them."], ["people", "People move in when there is a free home, enough food, and happiness of 40 or more."], ["worker", "One worker feeds a family of four. Families without work pay no taxes."], ["broom", "People get used to nice places. Look after them under the heart above."], ["c_homes", "With a Village Hall, houses can join: hold one beside another, up to four." if g.v == null or g.v.phase < 8 else "Under Homes you draw a Big House in any shape. Over a street it becomes a gate."], ["book", "Some buildings belong together. The recipe book has a riddle for each pair."], ["w_gardener", "A face over a building needs your help. Every new building begins with one."], ["barn_1", "When your stores are full, nobody makes more. Barns give you room."], ["road", "Roads two tiles wide become a main street, three wide a square for festivals."], ["d_pot", "Decorations stand on a small grid. Click one to move it or take it away. Different ones make people happier."]]], ["The hall, the river and more", [["way", "Every step needs people, happiness and a full chest. The chest saves by itself, and you can add to it."], ["cloud", "Under the clouds there is new land. Send the scout, help whoever lives there, and move in."], ["boat", "Build a port, and send a boat up the river. Friends show you the way to the next people."], ["w_guest", "Please your guests, and they move in. Every people helps in its own way."], ["pigeon", "On far journeys they send you a letter. You decide what they do."], ["plan", "A City Hall saves for wonders. Look inside it."] if g.v == null or g.v.phase < 8 else ["canal", "A canal is as good as a road: whatever stands beside it works, too."], ["dice", "Click a tavern and play Five Roofs. Winners get lucky acorns, for things you can't buy."]]], ["Mouse and keys", [["move", "Hold the left button to move the map. The wheel comes closer."], ["turn", "Hold the right button, or Shift and the left one, to turn the view. Home turns it back."], ["no", "A short right click or Esc puts down what you hold."], ["c_crafts", "B builds, K is the recipe book, H the chest or the hall, P takes a photo."], ["turn", "R turns what you hold, Shift and R turns it back. Or hold R and move the mouse."], ["gear", "Space pauses the village, F11 changes the screen."]] + ([] if g.v == null or not g.v.may_climb() else [["floor_1", "A flat roof, four blocks wide, can carry a stone floor. Click the house to order it."], ["d_balustrade", "Draw a road towards a floor, and it climbs by itself."], ["deck_1", "A Floor in the Air goes from one floor to another, under Roads & Tools."], ["c_homes", "Top, Middle and Ground, in the corner, choose how high you look. Everything above turns to glass."]])]]:
		if not first: h.add_child(rule(true))
		first = false; var c := wide(col(12)); h.add_child(c); c.add_child(head(part[0]))
		for s in part[1]: c.add_child(fact(s[0], s[1]))
