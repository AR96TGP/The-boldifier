class_name Opening
extends CanvasLayer
# From the icon to the home screen: the studio's logo, a painting with a bar, the film (only the first time), and the calm logo with Play.
# The game itself (main.tscn) is made behind the painting. The tests start main.tscn directly and never see any of this.
const DIR := "res://opening/"; const ART := 3; const LEAST := 2.6 # so long the painting stays at least, or it would only flash by
var g: Node; var film_only := false; var opt := {}; var at := "" # at: which part you see now, also for the tests
var skins := {}; var veil: ColorRect; var movie: VideoStreamPlayer; var hint: Label; var bar: ProgressBar; var logo: Control; var play_button: Button; var shader: ShaderMaterial
var _want := 0.0; var _t := 0.0; var _skip := false; var _may_skip := false; var _go := false
func _init() -> void: layer = 60; process_mode = Node.PROCESS_MODE_ALWAYS
func _ready() -> void:
	var under: ColorRect = _full(ColorRect.new()); under.color = Color.BLACK; under.mouse_filter = Control.MOUSE_FILTER_STOP
	veil = ColorRect.new(); veil.color = Color.BLACK; veil.mouse_filter = Control.MOUSE_FILTER_IGNORE; veil.z_index = 5; _full(veil) # always on top
	if film_only: opt = g.opt; await _film(); _leave(); return
	opt = {"sounds": 2, "music": 2}; var f = JSON.parse_string(FileAccess.get_file_as_string("user://settings.json")) if FileAccess.file_exists("user://settings.json") else null; if f is Dictionary: opt.merge(f, true)
	var art := DIR + "loading_%d.jpg" % (int(opt.get("starts", 0)) % ART + 1)
	for p in ["res://main.tscn", art, DIR + "city.jpg", DIR + "logo.png", DIR + "logo_light.png"]: ResourceLoader.load_threaded_request(p)
	await _rembe(); await _load_game(art)
	if not g.opt.get("film", false): await _film(); g.set_opt("film", true)
	await _calm(); _leave()
func _full(c: Control) -> Control: c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); add_child(c); return c
func _open(t: float) -> void: create_tween().tween_property(veil, "color:a", 0.0, t); await get_tree().create_timer(t).timeout
func _shut(t: float) -> void: _may_skip = false; create_tween().tween_property(veil, "color:a", 1.0, t); await get_tree().create_timer(t).timeout
# ---- the two videos
func _video(k: String, loud: float, fade: float) -> void:
	movie = VideoStreamPlayer.new(); movie.stream = load(DIR + k + ".ogv"); movie.expand = true; movie.mouse_filter = Control.MOUSE_FILTER_IGNORE; movie.volume = loud; add_child(movie); if hint: move_child(hint, -1)
	_fit(); movie.play(); _skip = false; _may_skip = at != "rembe"; # the studio always plays to its end
	create_tween().tween_property(veil, "color:a", 0.0, fade)
	var long := movie.get_stream_length() + .5; if long < 1.0: long = 20.0
	while is_instance_valid(movie) and movie.is_playing() and long > 0.0 and not _skip: await get_tree().process_frame; long -= get_process_delta_time()
func _end_video(t: float) -> void: create_tween().tween_property(movie, "volume", 0.0, t); await _shut(t); movie.queue_free(); movie = null
func _fit() -> void: # it fills the screen, but on a very wide or narrow one it keeps black edges, so the logo is never cut
	var s := get_viewport().get_visible_rect().size; var near := minf(s.x / 16.0, s.y / 9.0); var k := minf(maxf(s.x / 16.0, s.y / 9.0), near * 1.16) if at != "rembe" else near * .5; movie.size = Vector2(16, 9) * k; movie.position = (s - movie.size) / 2
func _rembe() -> void: at = "rembe"; await _video("rembe", Sound.STEPS[int(opt.sounds)], .25); await _end_video(.5)
func _film() -> void:
	at = "film"; get_viewport().disable_3d = true; hint = Label.new(); hint.text = "Press any key to skip"; hint.add_theme_font_override("font", load("res://fonts/book-400.woff2")); hint.add_theme_font_size_override("font_size", 22); hint.add_theme_color_override("font_color", Color("#fbf0d8")); hint.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .7)); hint.modulate.a = 0.0; hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hint.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT); hint.grow_horizontal = Control.GROW_DIRECTION_BEGIN; hint.grow_vertical = Control.GROW_DIRECTION_BEGIN; hint.offset_right = -36; hint.offset_bottom = -26; add_child(hint)
	var w := create_tween(); w.tween_interval(1.0); w.tween_property(hint, "modulate:a", .8, .6); w.tween_interval(4.0); w.tween_property(hint, "modulate:a", 0.0, .8)
	await _video("film", Sound.STEPS[int(opt.music)], .7); w.kill(); hint.queue_free(); hint = null; await _end_video(.9)
# ---- the painting, while the game is made behind it
func _load_game(art: String) -> void:
	at = "loading"; var p: TextureRect = _full(TextureRect.new()); p.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; p.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; p.texture = ResourceLoader.load_threaded_get(art); p.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var gr := Gradient.new(); gr.colors = [Color(.05, .03, .02, 0), Color(.05, .03, .02, .86)]; var gt := GradientTexture2D.new(); gt.gradient = gr; gt.fill_to = Vector2(0, 1); gt.width = 4; gt.height = 256; var dim := TextureRect.new(); dim.texture = gt; dim.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; dim.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(dim); dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); dim.anchor_top = .72
	var c := VBoxContainer.new(); c.add_theme_constant_override("separation", 14); p.add_child(c); c.anchor_left = .29; c.anchor_right = .71; c.anchor_top = .94; c.anchor_bottom = .94; c.grow_vertical = Control.GROW_DIRECTION_BEGIN
	var l := Label.new(); l.text = "Loading"; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.add_theme_font_override("font", load("res://fonts/book-700.woff2")); l.add_theme_font_size_override("font_size", 28); l.add_theme_color_override("font_color", Color("#fbf0d8")); c.add_child(l)
	bar = ProgressBar.new(); bar.max_value = 1.0; bar.step = 0.0; bar.show_percentage = false; bar.custom_minimum_size.y = 22; var a := _round(Color(.06, .035, .02, .9), 11); a.border_color = Color("#b98b4d"); a.set_border_width_all(2); a.set_content_margin_all(4); bar.add_theme_stylebox_override("background", a); var b := _round(Color("#f3c25a"), 8); b.set_expand_margin_all(-4); bar.add_theme_stylebox_override("fill", b); c.add_child(bar)
	_t = 0.0; _want = .08; await _open(.6)
	while ResourceLoader.load_threaded_get_status("res://main.tscn") == ResourceLoader.THREAD_LOAD_IN_PROGRESS: await get_tree().process_frame
	g = ResourceLoader.load_threaded_get("res://main.tscn").instantiate(); g.door = self; await reach(.22); get_tree().root.add_child(g); get_tree().root.move_child(self, -1)
	while not g.made: await get_tree().process_frame
	g.set_opt("starts", int(g.opt.get("starts", 0)) + 1); await reach(.85)
	for i in 8: await get_tree().process_frame # the first pictures of the village are the slowest ones, so they come behind the painting
	g.process_mode = Node.PROCESS_MODE_DISABLED; get_viewport().disable_3d = true; _want = 1.0
	while _t < LEAST or bar.value < .995: await get_tree().process_frame
	await _shut(.5); p.queue_free(); bar = null
func _round(c: Color, r: int) -> StyleBoxFlat: var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(r); s.anti_aliasing = true; return s
func reach(x: float) -> void: # main.gd calls this between its bigger pieces of work, so the bar moves on
	_want = maxf(_want, x); for i in 3: await get_tree().process_frame
# ---- the calm logo
func _calm() -> void:
	at = "calm"; get_viewport().disable_3d = true; g.process_mode = Node.PROCESS_MODE_INHERIT # now its music begins
	var city: TextureRect = _full(TextureRect.new()); city.texture = load(DIR + "city.jpg"); city.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; city.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; city.mouse_filter = Control.MOUSE_FILTER_IGNORE; city.modulate = Color(.74, .72, .78); skins.city = city
	logo = Control.new(); logo.mouse_filter = Control.MOUSE_FILTER_IGNORE; _full(logo); var pic := TextureRect.new(); pic.texture = load(DIR + "logo.png"); pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; pic.stretch_mode = TextureRect.STRETCH_SCALE; pic.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; pic.mouse_filter = Control.MOUSE_FILTER_IGNORE; logo.add_child(pic); skins.logo = pic
	shader = ShaderMaterial.new(); shader.shader = load("res://shaders/bronze.gdshader"); shader.set_shader_parameter("light_map", load(DIR + "logo_light.png")); pic.material = shader
	play_button = g.ui.but("Play", func(): _go = true, "green", 34); play_button.custom_minimum_size = Vector2(300, 82); logo.add_child(play_button); play_button.modulate.a = 0.0; pic.modulate.a = 0.0; _t = 0.0; _place()
	create_tween().tween_property(veil, "color:a", 0.0, 1.0); var w := create_tween(); w.tween_interval(.5); w.tween_property(pic, "modulate:a", 1.0, 1.1); w.tween_property(play_button, "modulate:a", 1.0, .7)
	while not _go: await get_tree().process_frame
	at = "leaving"; await _shut(.45); city.queue_free(); logo.queue_free(); logo = null; get_viewport().disable_3d = false
func _place() -> void:
	var s := get_viewport().get_visible_rect().size; var pic: TextureRect = skins.logo; var w := minf(s.x * .56, s.y * 1.02); var h := w * 842.0 / 1660.0; var k := 1.0 + .006 * sin(_t * .55)
	pic.size = Vector2(w, h) * k; pic.position = Vector2((s.x - pic.size.x) / 2, s.y * .42 - pic.size.y / 2 + sin(_t * .8) * s.y * .005)
	play_button.reset_size(); play_button.position = Vector2((s.x - play_button.size.x) / 2, s.y * .42 + h / 2 + s.y * .055)
	var city: TextureRect = skins.city; city.pivot_offset = s / 2; city.scale = Vector2.ONE * (1.035 + .02 * sin(_t * .11)); city.position = Vector2(sin(_t * .13) * s.x * .006, 0)
	shader.set_shader_parameter("light_x", fmod(_t * .16 + .1, 1.7) * 1.6 - .7)
func _process(dt: float) -> void:
	_t += dt
	if movie: _fit()
	if bar: bar.value = move_toward(bar.value, _want, minf(dt, .05) * maxf(.25, (_want - bar.value) * 3.5))
	if logo: _place()
func _leave() -> void:
	at = "home"; g.door = null; g.process_mode = Node.PROCESS_MODE_INHERIT; get_viewport().disable_3d = false
	for c in get_children(): if c != veil: c.queue_free()
	await _open(.6); queue_free()
func _input(e: InputEvent) -> void: # nothing of this reaches the game
	if at == "home": return
	if e is InputEventKey:
		if e.pressed and not e.echo:
			if e.keycode == KEY_F11: DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_MAXIMIZED if DisplayServer.window_get_mode() in [DisplayServer.WINDOW_MODE_FULLSCREEN, DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN] else DisplayServer.WINDOW_MODE_FULLSCREEN)
			elif e.alt_pressed or e.meta_pressed or e.keycode in [KEY_ALT, KEY_META, KEY_CTRL, KEY_SHIFT, KEY_PRINT]: return # switching to another window or taking a picture skips nothing
			elif at != "calm": _press()
			elif e.keycode in [KEY_ENTER, KEY_KP_ENTER, KEY_SPACE] and play_button.modulate.a > .3 and not _go: g.sound.play("click"); _go = true
		get_viewport().set_input_as_handled()
	elif e is InputEventMouseButton and at != "calm": if e.pressed and e.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT]: _press()
func _press() -> void: # in the film the first press only counts once you could read that it skips
	if _may_skip and (hint == null or hint.modulate.a > .3 or _t_film() > 1.5): _skip = true
func _t_film() -> float: return movie.stream_position if movie else 0.0
