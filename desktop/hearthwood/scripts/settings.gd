class_name Settings
# The settings: a list at the left, one subject on each page. Everything is kept the moment you change it.
const TABS := {"sound": "Sound", "picture": "Picture", "game": "Game", "keys": "Mouse and keys"}
const NORMAL := {"all": 100.0, "v_music": 70.0, "v_nature": 70.0, "v_work": 70.0, "hush": true, "light": false, "big": false, "perf": false, "pan": 1, "spin": 1, "away": true, "help": true} # what "back to normal" means
const SPEED := [.6, 1.0, 1.6]; const SPEEDS := ["Slow", "Normal", "Fast"]
const BIG := 1.15 # large text and buttons
# what each key does, from which phase on (or 0), sorted by what you want to do
const KEYS := [
	["Mouse", [["Left button, hold", "Move the map"], ["Right button, hold", "Turn the view"], ["Wheel", "Closer or further away"], ["Right click, short", "Put down what you hold"]]],
	["Map", [["W A S D", "Move the map. The arrows do it, too"], ["Home", "Turn the view back"], ["P", "Take a photo"], ["M", "Map of your land", 4], ["Page Up, Page Down", "One level up or down", 9], ["V, hold", "See the ground", 9]]],
	["Building", [["B", "Begin or stop building"], ["R", "Turn what you hold, or draw a road"], ["Shift and R", "Turn it the other way"], ["R, hold", "Turn it with the mouse"], ["Enter", "Confirm"], ["Esc", "Stop"]]],
	["Pages and the game", [["H", "The chest or the hall"], ["K", "Recipe book", 4], ["G", "Guide"], ["Space", "Pause"], ["F11", "Whole screen or window"]]]]
static func mend(opt: Dictionary) -> void: # settings from before there were sliders: off, quiet, normal and loud become numbers
	for q in [["v_music", "music"], ["v_nature", "sounds"], ["v_work", "sounds"]]: if not opt.has(q[0]): opt[q[0]] = Sound.STEPS[clampi(int(opt.get(q[1], 2)), 0, 3)] * 100.0
	for k in NORMAL: if not opt.has(k): opt[k] = NORMAL[k]
static func rail(ui: UI, b: Control, on: String) -> VBoxContainer: # the list at the left; returns the place for the page
	var h := ui.row(24); b.add_child(h); var l := ui.col(6); l.custom_minimum_size.x = 236; h.add_child(l)
	for k in TABS: l.add_child(entry(ui, TABS[k], func(): show(ui, k), k == on))
	l.add_child(entry(ui, "Guide", func(): Guide.show(ui, "", func(): show(ui, on))))
	l.add_child(ui.fill())
	if ui.g.running:
		l.add_child(ui.rule()); l.add_child(ui.but("To the start page", ui.g.to_start, "brown", 19)); l.add_child(ui.but("Save and quit", ui.g.quit, "brown", 19))
	h.add_child(ui.rule(true)); var c := ui.wide(ui.col(10)) as VBoxContainer; c.custom_minimum_size = Vector2(820, 560); h.add_child(c); return c
static func entry(ui: UI, s: String, f: Callable, on := false, high := 46, size := 22) -> Button: # one line of such a list
	var b := ui.card(0, high, f, on); b.text = s; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.add_theme_font_override("font", ui.bold); b.add_theme_font_size_override("font_size", size)
	for q in ["normal", "hover", "pressed"]:
		var x: StyleBoxFlat = b.get_theme_stylebox(q); x.content_margin_left = 16; x.content_margin_right = 12
		if q == "normal" and not on: x.bg_color = Color.TRANSPARENT; x.border_color = Color.TRANSPARENT
	for q in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(q, UI.INK if on or q != "font_color" else UI.SOFT)
	return b
static func show(ui: UI, tab := "sound") -> void:
	var g := ui.g; var c := rail(ui, ui.open("Settings", 1180, ui.close if g.running else g.to_start), tab); var again := func(): show(ui, tab)
	c.add_child(ui.head(TABS[tab], 30))
	match tab:
		"sound":
			slider(ui, c, "all", "Everything", "All sound of the game at once."); slider(ui, c, "v_music", "Music", "Calm pieces, with long pauses in between."); slider(ui, c, "v_nature", "Nature and village", "The river, birds, crickets and life in the streets."); slider(ui, c, "v_work", "Building and buttons", "Everything you place, click and finish.")
			choice(ui, c, "Quiet in the background", "No sound while you are in another window.", ["On", "Off"], 0 if g.opt.hush else 1, func(i): g.set_opt("hush", i == 0); again.call())
		"picture":
			choice(ui, c, "Screen", "F11 does the same at any time.", ["Whole screen", "Window"], 0 if g.is_full() else 1, func(i): if g.is_full() != (i == 0): g.flip_screen(); again.call())
			choice(ui, c, "Graphics", "Light runs much faster. The light is a little softer, and the water has no reflections.", ["Full", "Light"], 1 if g.opt.light else 0, func(i): g.set_opt("light", i == 1); again.call())
			choice(ui, c, "Size of text and buttons", "Large is easier to read on a small screen.", ["Normal", "Large"], 1 if g.opt.big else 0, func(i): g.set_opt("big", i == 1); again.call())
			choice(ui, c, "Show the speed", "Pictures a second, in the corner. 60 is perfect, 30 is fine.", ["On", "Off"], 0 if g.opt.perf else 1, func(i): g.set_opt("perf", i == 0); again.call())
		"game":
			choice(ui, c, "Speed of moving", "How fast the map moves with the keys.", SPEEDS, int(g.opt.pan), func(i): g.set_opt("pan", i); again.call())
			choice(ui, c, "Speed of turning", "How fast the view turns with the mouse.", SPEEDS, int(g.opt.spin), func(i): g.set_opt("spin", i); again.call())
			choice(ui, c, "Pause in the background", "The village waits while you are in another window.", ["On", "Off"], 0 if g.opt.away else 1, func(i): g.set_opt("away", i == 0); again.call())
			choice(ui, c, "Help on wishes", "“How does this work?” opens the right page of the guide.", ["On", "Off"], 0 if g.opt.help else 1, func(i): g.set_opt("help", i == 0); again.call())
			line(ui, c, "The opening film", "From one camp to an empire. It only plays by itself the first time.").add_child(ui.low(ui.but("Watch", g.watch, "brown", 20)))
		"keys": _keys(ui, c); return
	c.add_child(ui.fill()); var f := ui.row(12); c.add_child(f)
	if tab == "picture": f.add_child(ui.low(ui.lab("This game runs on: " + RenderingServer.get_video_adapter_name(), 17, UI.SOFT)))
	f.add_child(ui.fill()); f.add_child(ui.but("Put this page back to normal", func(): _normal(g, tab); again.call(), "brown", 18))
static func line(ui: UI, c: Control, t: String, d: String) -> HBoxContainer: # a name, what it does, and room for the choice
	var h := ui.row(24); h.custom_minimum_size.y = 66; c.add_child(h); var x := ui.low(ui.wide(ui.col(-2))); h.add_child(x); x.add_child(ui.lab(t, 23, UI.INK, ui.bold)); x.add_child(ui.para(d, 18, UI.SOFT)); c.add_child(ui.rule()); return h
static func choice(ui: UI, c: Control, t: String, d: String, l: Array, at: int, f: Callable) -> void: # all you can choose, side by side
	var r := ui.row(4); line(ui, c, t, d).add_child(ui.low(r))
	for i in l.size(): var b := ui.key(l[i], "", "", f.bind(i), 42); b.custom_minimum_size.x = maxf(74, 30 + (l[i] as String).length() * 10.5); ui.lit(b, i == at); r.add_child(b)
static func slider(ui: UI, c: Control, k: String, t: String, d: String) -> void:
	var g := ui.g; var h := line(ui, c, t, d); var s := HSlider.new(); s.max_value = 100; s.step = 5; s.value = g.opt[k]; s.custom_minimum_size = Vector2(290, 42); s.focus_mode = Control.FOCUS_NONE; s.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var track := ui.box(Color(.05, .03, .02, .7), 7, 0, UI.LINE, 1); track.content_margin_top = 7; track.content_margin_bottom = 7; s.add_theme_stylebox_override("slider", track); for q in ["grabber_area", "grabber_area_highlight"]: s.add_theme_stylebox_override(q, ui.box(Color("#eeb246"), 7))
	var dot := GradientTexture2D.new(); var gr := Gradient.new(); gr.colors = [Color("#fff0c8"), Color("#f3c25a"), Color("#8a5a22"), Color(.3, .18, .06, 0)]; gr.offsets = [0, .74, .9, 1]; dot.gradient = gr; dot.fill = GradientTexture2D.FILL_RADIAL; dot.fill_from = Vector2(.5, .5); dot.fill_to = Vector2(1, .5); dot.width = 28; dot.height = 28
	for q in ["grabber", "grabber_highlight"]: s.add_theme_icon_override(q, dot)
	var n := ui.low(ui.lab("%d" % s.value, 21, UI.INK, ui.textb)) as Label; n.custom_minimum_size.x = 44; n.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; h.add_child(ui.low(s)); h.add_child(n)
	s.value_changed.connect(func(x): n.text = "%d" % x; g.opt[k] = x; g.sound.tune_to(g.opt))
	s.drag_ended.connect(func(_x): g.set_opt(k, s.value); if k in ["all", "v_work"]: g.sound.play("coins")) # so you hear how loud it is now
static func _keys(ui: UI, c: Control) -> void:
	var h := ui.row(34); c.add_child(h); var ph: int = ui.g.v.phase if ui.g.v and ui.g.slot else 0
	for half in 2:
		var x := ui.wide(ui.col(5)); h.add_child(x)
		for i in 2:
			var part: Array = KEYS[half * 2 + i]; if i: x.add_child(ui.gap(6))
			x.add_child(ui.lab(part[0], 22, UI.GOLD, ui.bold))
			for k in part[1]:
				if k.size() > 2 and k[2] > ph: continue # what you don't have yet stays a surprise
				var r := ui.row(12); x.add_child(r); var a := ui.lab(k[0], 18, UI.INK, ui.textb); a.custom_minimum_size.x = 158; r.add_child(a); r.add_child(ui.wide(ui.para(k[1], 18, UI.SOFT))); x.add_child(ui.rule())
static func _normal(g: Node, tab: String) -> void:
	for k in {"sound": ["all", "v_music", "v_nature", "v_work", "hush"], "picture": ["light", "big", "perf"], "game": ["pan", "spin", "away", "help"]}[tab]: g.set_opt(k, NORMAL[k])
