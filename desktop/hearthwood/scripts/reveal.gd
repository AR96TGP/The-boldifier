class_name Reveal
extends Control
# The big moments: a title in the middle of the screen, or cards that turn around and show something new.
# They wait until you are free, never stop the village, and a click sends them on their way.
var ui: UI; var g: Node; var _line := []; var _now := {}; var _t := 0.0; var _hurry := false; var _box: Control; var _hold := 0.0; var _leaving := false; var shown := [] # shown: for the tests
const CARD := Vector2(292, 408)
func _init(u: UI) -> void: ui = u; g = u.g; mouse_filter = Control.MOUSE_FILTER_IGNORE; theme = u.look
func busy() -> bool: return not _now.is_empty() or not _line.is_empty()
func showing() -> bool: return not _now.is_empty()
func clear() -> void: _line = []; _hold = 0.0; _stop()
func wait(t: float) -> void: _hold = maxf(_hold, t)
func title(top: String, big: String, sub := "", icon := "", loud := "herald") -> void: _line.append({"top": top, "big": big, "sub": sub, "icon": icon, "loud": loud}); wait(.15)
func cards(l: Array, top := "New to build") -> void: # each one: [name, picture, what it does]
	for c in l:
		if _line.is_empty() or not _line[-1].has("cards") or _line[-1].top != top or _line[-1].cards.size() > 3: _line.append({"top": top, "cards": []})
		_line[-1].cards.append(c)
	wait(.45)
func _free() -> bool: return g.v != null and g.running and not ui.on_page() and not ui.talk.visible and not g.photo and g.tavern == null and ui.hud.visible
func _process(dt: float) -> void:
	if _now.is_empty():
		if _line.is_empty() or not _free(): return
		_hold -= dt; if _hold <= 0: _begin(_line.pop_front())
		return
	_t += dt
	if not _free(): _stop(); return
	if not _leaving and (_t > _now.time or _hurry and _t > _now.least): _leave()
func _input(e: InputEvent) -> void: # the click still does what it should: you never have to wait
	if e is InputEventMouseButton and e.pressed and e.button_index in [1, 2] and not _now.is_empty(): _hurry = true
func _stop() -> void:
	_now = {}; _leaving = false
	if _box: _box.queue_free(); _box = null
func _begin(q: Dictionary) -> void:
	_now = q; _t = 0.0; _hurry = false; _leaving = false; shown.append(q.big if q.has("big") else ", ".join(q.cards.map(func(c): return c[0]))); _box = Control.new(); _box.set_anchors_preset(Control.PRESET_FULL_RECT); _box.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(_box)
	var dusk := ColorRect.new(); dusk.set_anchors_preset(Control.PRESET_FULL_RECT); dusk.mouse_filter = Control.MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = load("res://shaders/dusk.gdshader"); dusk.material = m; dusk.modulate.a = 0; _box.add_child(dusk); dusk.create_tween().tween_property(dusk, "modulate:a", 1.0, .35)
	if q.has("cards"): _cards(q)
	else: _title(q)
func _rays(at: Vector2, px: float, strong := 1.0) -> ColorRect:
	var r := ColorRect.new(); r.size = Vector2.ONE * px; r.position = at - r.size * .5; r.pivot_offset = r.size * .5; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = load("res://shaders/rays.gdshader"); m.set_shader_parameter("strength", strong); r.material = m; r.modulate.a = 0; _box.add_child(r); return r
func _sparks(at: Vector2, n := 26) -> void: # a handful of gold dust
	var p := CPUParticles2D.new(); p.position = at; p.amount = n; p.one_shot = true; p.explosiveness = .95; p.lifetime = 1.1; p.direction = Vector2.UP; p.spread = 180; p.initial_velocity_min = 130; p.initial_velocity_max = 430; p.gravity = Vector2(0, 420); p.damping_min = 60; p.damping_max = 140; p.scale_amount_min = .05; p.scale_amount_max = .16
	var c := Curve.new(); c.add_point(Vector2(0, 1)); c.add_point(Vector2(1, 0)); p.scale_amount_curve = c; p.texture = ui.pic("star", 10).texture; p.angular_velocity_min = -260; p.angular_velocity_max = 260; _box.add_child(p); p.emitting = true
# ---- a title
func _title(q: Dictionary) -> void:
	q.time = 3.7; q.least = 1.5; var mid := Vector2(size.x * .5, size.y * .43); var y := mid.y - 74.0
	if q.loud != "": g.sound.play(q.loud)
	if q.icon != "":
		y += 62; var r := _rays(Vector2(mid.x, y - 178), 640, .9); r.create_tween().tween_property(r, "modulate:a", 1.0, .6); var p: TextureRect = ui.pic(q.icon, 210); p.size = Vector2(210, 210); p.position = Vector2(mid.x - 105, y - 283); p.pivot_offset = Vector2(105, 160); p.scale = Vector2.ONE * .3; p.modulate.a = 0; _box.add_child(p)
		var w := p.create_tween().set_parallel(); w.tween_property(p, "scale", Vector2.ONE, .55).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK); w.tween_property(p, "modulate:a", 1.0, .22); get_tree().create_timer(.25).timeout.connect(func(): if is_instance_valid(p) and _box: _sparks(Vector2(mid.x, y - 170), 20))
	var top := _words(q.top, 34, UI.GOLD, ui.book, y - 52); var f := FontVariation.new(); f.base_font = ui.bold; var px := 136
	while px > 60 and ui.bold.get_string_size(q.big, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x > size.x * .82: px -= 6
	var big := _words(q.big, px, UI.INK, f, y - 6); big.add_theme_constant_override("shadow_offset_y", 6); big.add_theme_color_override("font_shadow_color", Color(.05, .02, 0, .75)); big.add_theme_constant_override("shadow_outline_size", 10); big.pivot_offset = Vector2(size.x * .5, px * .7)
	var high: float = ui.bold.get_height(px); var line := ColorRect.new(); line.color = UI.BRASS.lightened(.25); line.size = Vector2(0, 3); line.position = Vector2(mid.x, y + high * .93); line.mouse_filter = Control.MOUSE_FILTER_IGNORE; _box.add_child(line); var sub := _words(q.sub, 29, UI.INK, ui.book, y + high * .93 + 16)
	f.spacing_glyph = 34; big.scale = Vector2.ONE * .94; var w2 := big.create_tween().set_parallel(); w2.tween_method(func(x: float): f.spacing_glyph = int(x), 34.0, 1.0, 1.15).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUINT); w2.tween_property(big, "modulate:a", 1.0, .55); w2.tween_property(big, "scale", Vector2.ONE * 1.02, 3.4)
	var w3 := top.create_tween(); w3.tween_interval(.12); w3.tween_property(top, "modulate:a", 1.0, .4); var w4 := line.create_tween().set_parallel(); w4.tween_property(line, "size:x", 520.0, .8).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUART).set_delay(.35); w4.tween_property(line, "position:x", mid.x - 260.0, .8).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUART).set_delay(.35); var w5 := sub.create_tween(); w5.tween_interval(.75); w5.tween_property(sub, "modulate:a", 1.0, .5)
func _words(s: String, px: int, c: Color, f: Font, y: float) -> Label:
	var l: Label = ui.mid(ui.lab(s, px, c, f)); l.position = Vector2(0, y); l.size = Vector2(size.x, 0); l.mouse_filter = Control.MOUSE_FILTER_IGNORE; l.modulate.a = 0; l.add_theme_color_override("font_shadow_color", Color(.05, .02, 0, .8)); l.add_theme_constant_override("shadow_offset_y", 2); l.add_theme_constant_override("shadow_outline_size", 5); _box.add_child(l); return l
# ---- cards
func _cards(q: Dictionary) -> void:
	var n: int = q.cards.size(); q.time = 3.1 + n * .55; q.least = 1.15 + n * .2; q.all = []; var gap := 30.0; var y := size.y * .46; var left := size.x * .5 - (n * CARD.x + (n - 1) * gap) * .5
	var top := _words(q.top, 54, UI.INK, ui.bold, y - CARD.y * .5 - 92); var w := top.create_tween(); w.tween_interval(.1); w.tween_property(top, "modulate:a", 1.0, .4); g.sound.play("pick", .8, .85); g.sound.soon(.52, "card") # its snap falls on the turn
	for i in n:
		var at := Vector2(left + CARD.x * .5 + i * (CARD.x + gap), y); var r := _rays(at, 940, 1.7 / pow(n, .85)); _box.move_child(r, 1); var c := _card(q.cards[i]); c.position = at - CARD * .5; _box.add_child(c); q.all.append(c); var front: Control = c.get_child(1); var rear: Control = c.get_child(0); var t0 := i * .22
		var to := c.position; c.position += Vector2((size.x * .5 - at.x) * .6, size.y * .55); c.rotation = -.35 + i * .2; c.modulate.a = 0; c.scale = Vector2.ONE * .7
		var w1 := c.create_tween().set_parallel(); w1.tween_property(c, "position", to, .55).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK).set_delay(t0); w1.tween_property(c, "rotation", 0.0, .55).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC).set_delay(t0); w1.tween_property(c, "modulate:a", 1.0, .16).set_delay(t0); w1.tween_property(c, "scale", Vector2.ONE, .5).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC).set_delay(t0)
		var w2 := c.create_tween(); w2.tween_interval(t0 + .62); w2.tween_property(c, "scale:x", .02, .12).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_SINE); w2.tween_callback(func(): rear.visible = false; front.visible = true; _sparks(at, 30); r.create_tween().tween_property(r, "modulate:a", 1.0, .35))
		if i: w2.tween_callback(func(): g.sound.play("flip", 1.0, 1.0 + i * .08))
		w2.tween_property(c, "scale:x", 1.07, .13).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_SINE); w2.tween_property(c, "scale", Vector2.ONE, .35).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
		var shine: ColorRect = front.get_node("shine"); var w3 := shine.create_tween(); w3.tween_interval(t0 + .74); w3.tween_property(shine, "color:a", 0.0, .5)
func _card(q: Array) -> Control: # walnut and brass: a star on the back, something new on the front
	var c := Control.new(); c.size = CARD; c.pivot_offset = CARD * .5; c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for side in 2:
		var p := Panel.new(); p.size = CARD; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; var b: StyleBoxFlat = ui.box(Color("4a2c18") if side else Color("36200f"), 24, 0, Color("e0b25a"), 5); b.shadow_color = Color(0, 0, 0, .5); b.shadow_size = 26; b.shadow_offset = Vector2(0, 12); p.add_theme_stylebox_override("panel", b); c.add_child(p)
		var inner := Panel.new(); inner.position = Vector2(13, 13); inner.size = CARD - Vector2(26, 26); inner.mouse_filter = Control.MOUSE_FILTER_IGNORE; inner.add_theme_stylebox_override("panel", ui.box(Color(1, .80, .48, .07) if side else Color(1, .8, .5, .05), 15, 0, Color(.93, .74, .42, .55), 2)); p.add_child(inner)
		if side == 0:
			var s: TextureRect = ui.pic("star", 150); s.size = Vector2(150, 150); s.position = CARD * .5 - Vector2(75, 75); p.add_child(s)
			for d in [Vector2(.5, .14), Vector2(.5, .86)]: var x: TextureRect = ui.pic("acorn", 44); x.size = Vector2(44, 44); x.position = CARD * d - Vector2(22, 22); p.add_child(x)
			continue
		p.visible = false; var glow := TextureRect.new(); var gr := Gradient.new(); gr.colors = [Color(1, .93, .72, .60), Color(1, .84, .52, 0)]; var gt := GradientTexture2D.new(); gt.gradient = gr; gt.fill = GradientTexture2D.FILL_RADIAL; gt.fill_from = Vector2(.5, .5); gt.fill_to = Vector2(1, .5); glow.texture = gt; glow.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; glow.size = Vector2(264, 250); glow.position = Vector2(14, 6); glow.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(glow)
		var im: TextureRect = ui.pic(q[1], 206); im.size = Vector2(206, 206); im.position = Vector2(43, 24); p.add_child(im)
		var name_: Label = ui.mid(ui.lab(q[0], 31 if q[0].length() < 15 else 26, UI.INK, ui.bold)); name_.position = Vector2(14, 234); name_.size = Vector2(CARD.x - 28, 40); p.add_child(name_); var ru := ColorRect.new(); ru.color = Color(.93, .74, .42, .7); ru.size = Vector2(90, 2); ru.position = Vector2(CARD.x * .5 - 45, 280); ru.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(ru)
		var t: Label = ui.mid(ui.para(q[2], 19, UI.SOFT)); t.position = Vector2(26, 288); t.size = Vector2(CARD.x - 52, 94); t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; p.add_child(t)
		var shine := ColorRect.new(); shine.name = "shine"; shine.color = Color(1, .97, .86, .95); shine.position = Vector2(5, 5); shine.size = CARD - Vector2(10, 10); shine.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(shine)
	return c
func _leave() -> void: # titles fade away, cards fly down to where you build
	_leaving = true; var box := _box
	if _now.has("cards"):
		var there := Vector2(size.x * .5, size.y - 50); g.sound.soon(.30, "tuck")
		for i in _now.all.size():
			var c: Control = _now.all[i]; for w in [c.create_tween().set_parallel()]: w.tween_property(c, "position", there - CARD * .5, .45).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_BACK).set_delay(i * .06); w.tween_property(c, "scale", Vector2.ONE * .10, .45).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC).set_delay(i * .06); w.tween_property(c, "rotation", .5 - i * .25, .45).set_delay(i * .06); w.tween_property(c, "modulate:a", 0.0, .1).set_delay(.38 + i * .06)
		for c in box.get_children(): if not c in _now.all: c.create_tween().tween_property(c, "modulate:a", 0.0, .3)
		var b := ui.build; var w := b.create_tween(); b.pivot_offset = b.size * .5; w.tween_interval(.46); w.tween_property(b, "scale", Vector2(1.14, 1.14), .09); w.tween_property(b, "scale", Vector2.ONE, .4).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_ELASTIC)
	else: box.create_tween().tween_property(box, "modulate:a", 0.0, .45)
	var done := box.create_tween(); done.tween_interval(.62); done.tween_callback(func(): if _box == box: _stop())
