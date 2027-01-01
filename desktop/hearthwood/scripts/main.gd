extends Node
# Holds it all together: the mouse and the keys, building, saving.
var v: Village; var view: View; var ui: UI; var speed := 1; var slot := 0; var mode := "look"; var picked := ""; var plan := {}; var held := {}; var opt := {"light": false, "perf": false, "chosen": false, "music": 2, "sounds": 2, "film": false, "starts": 0}; var sound: Sound; var auto := true; var join := {}; var _near_t := 0.0; var _near := ""; var fresh_page := false; var fresh_tale := false; var trinket := {}; var _good := false; var photo := false; var hall_pic := 0; var running := false
const CURSORS := {"arrow": [Input.CURSOR_ARROW, .04, .03], "point": [Input.CURSOR_POINTING_HAND, .38, .03], "open": [Input.CURSOR_BDIAGSIZE, .5, .45], "fist": [Input.CURSOR_DRAG, .5, .45], "turn": [Input.CURSOR_MOVE, .5, .5], "hammer": [Input.CURSOR_CROSS, .10, .42], "axe": [Input.CURSOR_CAN_DROP, .10, .45], "no": [Input.CURSOR_FORBIDDEN, .5, .5], "join": [Input.CURSOR_HELP, .5, .5]}
var cursor := ""; var _cursor_px := 0; var _turning := false; var _look := 0; var _drag := Vector2.INF; var _moved := false; var _last := Vector2i(-99, -99); var _mark := ""; var _save := 0.0; var _bar := 0.0; var _slow := 0.0; var _seen := 0.0; var _hover := {}
var door: Opening; var made := false # door: the opening in front of the game, which shows how far the loading is
func _breath(x: float) -> void: if door: await door.reach(x)
func _ready() -> void:
	DirAccess.make_dir_absolute("user://villages"); var f := FileAccess.get_file_as_string("user://settings.json"); if f != "": opt.merge(JSON.parse_string(f), true)
	Settings.mend(opt)
	if f == "" and Review.on(): opt.film = true # a review begins at once; the film is in the settings
	get_tree().auto_accept_quit = false; view = View.new(); view.light = opt.light; add_child(view); await _breath(.32); sound = Sound.new(); sound.tune_to(opt); get_window().content_scale_factor = Settings.BIG if opt.big else 1.0; add_child(sound); view.landed.connect(sound.drop); view.crowned.connect(_crowned); ui = UI.new(); ui.g = self; add_child(ui); ui.glass.set_shader_parameter("soft", 0.0 if opt.light else 1.0); get_viewport().physics_object_picking = false; await _breath(.45)
	var last := 0; var when := 0; for i in range(1, places() + 1): var t := FileAccess.get_modified_time(_file(i)) if FileAccess.file_exists(_file(i)) else 0; if t > when: when = t; last = i
	if last and _load(last): ui.start(true)
	else: _show(Village.new(randi() % 1000000)); slot = 0; view.jump(_pretty(), 9.0); v.clock = .3; ui.start(false)
	made = true
func watch() -> void: # the film once more, from the settings
	if door: return
	door = Opening.new(); door.g = self; door.film_only = true; process_mode = Node.PROCESS_MODE_DISABLED; get_tree().root.add_child(door)
func _pretty() -> Vector3: # the lake, for the first page; a little to the left, because the menu covers that side
	var best := Vector3.ZERO; var low := 9.0
	for z in range(-15, 16): for x in range(-15, 16): if v.land.at(v.land.d, x, z) < low: low = v.land.at(v.land.d, x, z); best = Vector3(x, 0, z)
	return best + Vector3(-2, 0, 2)
func _file(i: int) -> String: return "user://villages/%d.json" % i
func places() -> int: return Review.places() if Review.on() else 5
func peek(i: int) -> Dictionary:
	var f := _file(i); if not FileAccess.file_exists(f): f = Review.fresh(i) # a ready village that nobody has touched
	if not FileAccess.file_exists(f): return {}
	var s = JSON.parse_string(FileAccess.get_file_as_string(f)); return s if s is Dictionary and s.has("seed") else {}
func _load(i: int) -> bool:
	var s := peek(i)
	if s.is_empty(): return false
	slot = i; _show(Village.unpack(s)); return true
func save() -> void: if slot and v: var f := FileAccess.open(_file(slot) + ".new", FileAccess.WRITE); f.store_string(JSON.stringify(v.pack())); f.close(); DirAccess.rename_absolute(_file(slot) + ".new", _file(slot)); _save = 0
func _show(nv: Village) -> void:
	v = nv; view.show_village(v); view.jump(Vector3(v.land.start.x, 0, v.land.start.y), 9.0); ui._bar_rank = -1; hall_pic = 0; ui.close_talk(); ui.refresh(); sound.forget(); ui.reveal.clear(); v.said.connect(func(t, good): ui.say(t, good); if t.begins_with("Done!") or t.begins_with("Your stores are full"): sound.play("gift" if good else "full")); v.built.connect(sound.voice); v.grew.connect(func(o): if o.type != "house" or view.nodes[o.id].get_meta("lv") < o.lv: sound.play("story" if o.type == "house" else "block")); v.brick.connect(func(o): sound.play("brick", _near_by(o))); v.finished.connect(func(o): sound.play("done", maxf(.4, _near_by(o)))); v.floored.connect(func(_o): sound.rarely("slab", 5.0)); v.removed.connect(func(o): sound.play("b_home" if o.type == "camp" else ("demolish_big" if o.w * o.d >= 4 else "demolish"))); v.joined.connect(func(o, _g): sound.play("join"); if o.type != "house": sound.soon(.35, "unlock")); v.glowed.connect(func(k): sound.play("found"); fresh_page = true; ui.refresh(); ui.reveal.title("You found a secret", "These two belong together", "A shadow appears in your recipe book", "book", "", ["book", "But how do they belong together? Somebody will soon come and tell you."])); _wishes(); _fair(); _friends(); _steps(); _lands(); v.roads.connect(func(l): if v.is_road(l[0].x, l[0].y): sound.play("road")); v.cleared.connect(func(_l): sound.play("chop")); v.changed.connect(ui.refresh); v.ranked.connect(_ranked); _seen = 0; _slow = 0
func _steps() -> void: # what opens next, and what your settlement has become
	fresh_way = false; v.opens.connect(func(l):
		if "port" in l and v.tasks.has("port"): sound.soon(.35, "horn", 1.6) # somebody out there has seen your jetty
		ui.forget_news(l); var note := ["", "You find %s under Build." % ("it" if l.size() == 1 else "them")]
		for t in l: if Efforts.ALL.has(t): note = [Efforts.ALL[t].face, "“%s”" % Efforts.ALL[t].end]
		var cards: Array = l.map(func(t): return [Defs.B[t].name, t + "_1", Defs.B[t].gives + "."])
		if "floor" in l: cards.append(["Stairs", "d_balustrade", "Draw a road towards a floor, and it climbs by itself."]); cards.append(["Floor in the Air", "deck_1", "From one roof to the other, under Roads & Tools."]); note[1] = "“%s”" % Efforts.ALL.floor.end
		ui.reveal.cards(cards, "New to build", note))
	v.tasked.connect(func(t): sound.play("knock"); ui.say("%s has an idea, and needs your help." % Efforts.ALL[t].who, true, Efforts.ALL[t].face); ui.refresh())
	v.worked.connect(func(t, _q, last): var e: Dictionary = Efforts.ALL[t]; sound.play(e.last if last and e.has("last") and e.last != "sail" else e.sound); if last and e.has("last") and e.last == "sail": sound.soon(.4, "sail"); ui.refresh())
	v.phased.connect(func(p):
		fresh_way = true
		if p >= 8: _when_free(_crown.bind(v)); return # not while you take a photo or play dice
		if not Defs.PHASES[p].need[0][0] == "hall": _title_of(p)
		if v.step: ui.reveal.cards(_extra(p))
		if p == 4 and v.step: sound.later(3.0, func(): _when_free(ui.give_book)))
func _ranked(r: int) -> void: # the hall has grown
	if r == 4: return # a palace has a moment of its own
	sound.rise("rank", func(): pass); _title_of(Defs.HALL_PHASE[r], ""); ui.reveal.wait(Sound.TOP + .05); if ui.shelf.visible: ui.show_shelf()
func _near_by(o: Dictionary) -> float: return clampf(1.25 - View.middle(o).distance_to(view.at) / 14.0 - view.size / 60.0, .12, 1.0) # builders far away are quiet
func _needs_way() -> String: return "Now give it a road." if v.phase < 8 else "Now give it a road or a canal."
func _crowned() -> void: # the stone has reached the last house
	ui.reveal.clear(); sound.play("newland" if v.phase < 9 else "empire"); _kingdom_cards()
const CROWNS := {8: "crowned", 9: "marbled"} # what you have already seen
func _kingdom_cards() -> void: v.seen[CROWNS[v.phase]] = true; v.seen.crowned = true; _title_of(v.phase); ui.reveal.cards(_extra(v.phase))
func _crown(who: Village) -> void: # the biggest moments: grey-blue stone, and later marble, runs from the palace through every street
	if v != who or v.phase < 8 or view.era >= View.age_of(v): return # another village may be open by now
	ui.reveal.clear(); ui.close_side(); var h := v.the("hall"); if h.is_empty(): h = v.the("camp")
	if not h.is_empty(): view.goto = View.middle(h)
	view.zoom = 7.5; view.warm(); ui.reveal.wait(60.0); sound.rise("rank", func(): view.crown(); sound.play("b_craft" if v.phase < 9 else "marble"); create_tween().tween_property(view, "zoom", minf(view.most, 21.0), 9.0).set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_SINE))
func _lands() -> void: # the land under the clouds
	v.auto = false; v.scouting.connect(func(_i): sound.play("whistle"); ui.say("The scout sets off, and will be back in about a minute.", true, "w_scout"); ui.refresh())
	v.dared.connect(func(): sound.play("whistle"); ui.say("The scout wants to look behind another cloud!", true, "w_scout"); ui.refresh())
	v.scout_back.connect(func(i): ui.say("The scout is back, and waves with both arms!", true, "w_scout"); _when_free(func(): v.uncover(i)))
	v.seen_land.connect(func(i, k):
		var t: String = "find_" + k; ui.close_side(); ui.close_talk(); view.open_land(i); sound.play("clouds"); ui.refresh(); ui.reveal.title("Behind the clouds you find", Defs.B[t].name, Defs.B[t].text, t + "_1", "herald", [Efforts.ALL[t].face, "%s waits there, and needs your help." % Efforts.ALL[t].who]); ui.reveal.wait(3.0))
	v.helped_land.connect(func(i, k):
		var t: String = "find_" + k; ui.refresh(); ui.reveal.cards([[Defs.B[t].name, t + "_1", v.gift_of(k)]], "You have helped", [Efforts.ALL[t].face, "“%s”" % Efforts.ALL[t].end]); sound.later(1.0, func(): _when_free(func(): ui.talk_land(i))))
	v.won_land.connect(func(i, k):
		var t: String = "find_" + k; sound.play("newland"); view.goto = Vector3((i % 4) * 24 - 36, 0, (i / 4) * 24 - 36); view.zoom = minf(view.most, 17.0); ui.refresh(); ui.reveal.title("This land is yours now", Defs.B[t].name, v.gift_of(k), t + "_1", "", ["newland", "There is room for 24 by 24 tiles more. Build here whatever you like."]))
# ---- the stones sing, and you sing back
const NOTES := [1.0, 1.122, 1.26, 1.498, 1.682, 2.0, 2.245]
var song := []; var sung := 0; var hearing := false; var _song_for := 0
func start_song() -> void: ui.close_side(); ui.close_talk(); stop_building(); mode = "song"; view.goto = View.middle(v.the("find_stones")); view.zoom = 7.0; _new_song()
func _new_song() -> void: # three notes, then four, then five
	song = []
	for i in 3 + v.tasks.find_stones.n:
		var n := randi() % 7; while not song.is_empty() and n == song[-1]: n = randi() % 7
		song.append(n)
	_hear("Listen")
func _hear(line: String) -> void:
	hearing = true; sung = 0; _song_for += 1; var me := _song_for; ui.show_song(line)
	for i in song.size(): sound.later(.9 + i * .68, func(): if mode == "song" and me == _song_for: _note(song[i]))
	sound.later(.9 + song.size() * .68, func(): if mode == "song" and me == _song_for: hearing = false; ui.show_song("Now you"))
func _note(i: int) -> void: sound.play("note", 1.0, NOTES[i]); ui.pulse("song_%d" % i); view.ring_stone(i)
func sing(i: int) -> void:
	if hearing or mode != "song": return
	_note(i)
	if song[sung] != i: hearing = true; sound.later(.7, func(): if mode == "song": _hear("Nearly! Listen once more")); return
	sung += 1; if sung < song.size(): return
	hearing = true; sound.soon(.5, "chime"); sound.later(1.1, _sung)
func _sung() -> void:
	if mode != "song": return
	Efforts.sung(v, "find_stones")
	if Efforts.open(v, "find_stones"): _new_song()
	else: stop_building()
func _title_of(p: int, loud := "herald") -> void: ui.reveal.title("Your %s is now a" % Defs.PHASES[p - 1].name, Defs.PHASES[p].name, Defs.PHASES[p].text, Defs.PHASES[p].icon, loud, _next_note(p))
func _next_note(p: int) -> Array: # where the way goes from here
	if p >= Defs.PHASES.size() - 1: return ["star", "You have come a long way from that little tent."]
	var n: Dictionary = Defs.PHASES[p + 1]; var people: int = n.need.reduce(func(a, q): return q[1] if q[0] == "pop" else a, 0); return [n.icon, "Next comes the %s. For that you need %d people%s, and a full chest." % [n.name, people, ", happiness of %d" % n.happy if n.get("happy", 0) else ""]]
func _extra(p: int) -> Array: # what else a new step opens, besides buildings
	var l := []; var small := Defs.DECO.keys().filter(func(k): return Defs.DECO[k].get("phase", -1) == p)
	if p == 3: l.append(["Joined homes", "home_corner_1", "Hold a house beside another one, up to four."]); l.append(["Laws", "law", "Click your Village Hall and choose one."])
	if not small.is_empty(): l.append(["Decorations" if p == 3 else ("Royal decorations" if p == 8 else "Imperial decorations" if p == 9 else "More decorations"), "d_" + {3: "hedge", 4: "lamp", 5: "picnic", 8: "lion", 9: "goldhorse"}[p], ", ".join(small.slice(0, 4).map(func(k): return Defs.DECO[k].name)) + (" and more." if small.size() > 4 else ".")])
	if p == 8: l.append(["Big Houses", "bighouse_1", "Houses in any shape you draw, in Homes. From 4 by 4 on they get a flat roof."])
	if p == 9: l.append(["Twenty new recipes", "book", "Your recipe book has two more pages, full of riddles."])
	if p == 8: l.append(["Canals", "canal", "Drawn like a road, under Roads & Tools. A building beside a canal needs no road."])
	if p == 4: l.append(["A map of your land", "compass", "The scout drew it for you. Press M, or the compass at the top."]); fresh_map = true
	return l
func _cursors() -> void: # our own pictures for the mouse, as big as the screen needs
	var px := clampi(int(get_window().size.y / 900.0 * 44), 34, 110); if px == _cursor_px or DisplayServer.get_name() == "headless": return
	_cursor_px = px
	for k in CURSORS:
		var i: Image = (load("res://ui/c_%s.png" % k) as Texture2D).get_image()
		if i.is_compressed(): i.decompress()
		i.clear_mipmaps(); i.resize(px, px, Image.INTERPOLATE_LANCZOS); Input.set_custom_mouse_cursor(ImageTexture.create_from_image(i), CURSORS[k][0], Vector2(CURSORS[k][1], CURSORS[k][2]) * px)
func _point(over_map: bool) -> void: # what the mouse would do here
	_cursors(); var k := "open"; var o := {}
	if not over_map: k = "arrow"
	elif _drag != Vector2.INF and _moved: k = "turn" if _turning else "fist"
	elif mode in ["road", "canal", "big", "deck"]: k = "hammer"
	elif mode in ["clear", "trim"]: k = "axe"
	elif mode == "deco": k = ("fist" if _good else "no") if not trinket.is_empty() else ("point" if view.pick_deco(get_viewport().get_mouse_position()) else "open")
	elif photo: k = "open"
	elif mode in ["seek", "song"]: k = "point"
	elif not held.is_empty(): k = "join" if not join.is_empty() or not view.glowing.is_empty() else ("hammer" if held.x > -50 and v.fits(held) == "" else "no")
	else:
		_look += 1; if _look % 3: return # looking for the building under the mouse three times slower is still fast
		o = view.pick(get_viewport().get_mouse_position()); var q := view.tile(get_viewport().get_mouse_position()); if not o.is_empty() or (mode == "look" and (v.lane(q.x, q.y) == 2 or view.cloudy(q))) or (mode in ["look", "choose", "move"] and view.pick_deco(get_viewport().get_mouse_position())): k = "point"
	view.under = o.get("id", 0)
	if k != cursor: cursor = k; Input.set_default_cursor_shape(CURSORS[k][0])
func _fair() -> void: # what is new on the streets, on the square and at the port
	v.ringed.connect(func(): sound.play("unlock"); ui.reveal.title("Your canal runs in a", "Ring", "The fountain is gone, and the water stays", "", "", ["canal", "Open the ring again, and the fountain comes back."]))
	v.widened.connect(func(k): sound.play("unlock"); ui.reveal.title("Your roads joined into", "A main street" if k == 1 else "A paved square", "Two tiles wide" if k == 1 else "Three tiles wide", "", "", ["road", "Trees and lamps come by themselves, between the doors." if k == 1 else "Click it, and you can celebrate festivals here."]))
	v.feasting.connect(func(on): if on: _feast_begins())
	v.feasted.connect(func(k, n, prize, gold): sound.play("rank"); ui.feast_over(k, n, prize, gold))
	v.merchant.connect(func(on): if on: sound.play("cart"); ui.say("The merchant has arrived at your port. She stays until the afternoon.", true, "w_merchant"))
	v.bought.connect(func(what, text): sound.play("gift" if what != "boot" else "page"); ui.say(text, true, "d_" + what if Defs.DECO.has(what) else what))
	for sig in [v.built, v.grew]: sig.connect(func(o): _sweep(v.ground(o)))
	v.moved.connect(func(o, before): _sweep(before + v.ground(o))); v.joined.connect(_sweep_joined); v.removed.connect(func(o): _sweep(v.ground(o)))
func _feast_begins() -> void:
	var k: String = v.feast.kind; var f: Dictionary = Defs.FEASTS[k]; sound.play("bell"); ui.say("%s begins! Everybody comes to the square." % f.name, true, f.icon)
	if mode == "look" and not ui.on_page() and not photo: view.goto = View.spot(v.feast.x + .5, v.feast.y + .5)
	if not v.seen.has("f_" + k): v.seen["f_" + k] = true; ui.reveal.title("This evening", f.name, "Everybody comes to the square", f.icon, "herald", [f.icon, f.text])
func _sweep_joined(o: Dictionary, gone: Array) -> void:
	var l := v.ground(o)
	for a in gone: l += v.ground(a)
	_sweep(l)
func _sweep(l: Array) -> void: var n := view.sweep(l); if n: ui.say("%d decoration%s stood in the way. You got everything back." % [n, "" if n == 1 else "s"])
# ---- decorations: held between two fingers, put down anywhere
func pick_deco(k: String) -> void:
	_let_go(); mode = "deco"; if k == picked: k = ""
	picked = k; if k == "": ui.show_shelf(); return
	var why := v.why_no_deco(k); if why != "": picked = ""; ui.say(why + "."); sound.play("nope"); ui.show_shelf(); return
	trinket = {"type": k, "x": 0.0, "z": 0.0, "rot": snappedf(view.yaw, PI / 2)}; sound.play("pick"); ui.show_shelf()
func _aim_deco(p: Vector2, dt := .016) -> void:
	if not _r: var b := Blocks.band(maxi(0, view.tile(p).y)); trinket.up = b; var g := view.plane_at(p, b); trinket.x = snappedf(g.x, Defs.STEP); trinket.z = snappedf(g.z, Defs.STEP)
	_good = view.deco_ok(trinket); view.show_hand(trinket, _good, dt)
func _click_deco(p: Vector2) -> void:
	if trinket.is_empty():
		var id := view.pick_deco(p); if id == 0: return
		lift_deco(id); return
	_aim_deco(p); if not _good: ui.say("There is no room for it here."); sound.play("nope"); return
	if trinket.has("id"):
		v.move_deco(trinket.id, trinket); sound.soon(.12, Sound.PUT.get(trinket.type, "deco")); trinket = {}; picked = ""; view.drop_hand()
		if _back: _back = false; stop_building()
		else: ui.show_shelf()
		return
	var k: String = trinket.type; v.put_deco(trinket); sound.soon(.12, Sound.PUT.get(k, "deco"))
	if v.why_no_deco(k) != "": trinket = {}; picked = ""; view.drop_hand()
	ui.show_shelf()
var _back := false # it was picked up from the street, not from the shelf
func lift_deco(id: int) -> void: var from: bool = mode == "look"; ui.close_side(); ui.close_talk(); _let_go(); start_building(); ui.cat = "deco"; mode = "deco"; trinket = v.deco[id].duplicate(); picked = trinket.type; _back = from; sound.play("pick"); ui.show_shelf()
func deco_at(p: Vector2) -> int: # a small thing you really see there, not one behind a wall
	var id := view.pick_deco(p); if id == 0: return 0
	view.pick(p); return id if view.deco_far <= view.pick_far + .05 else 0
func take_deco() -> void: var id: int = trinket.get("id", 0); trinket = {}; picked = ""; view.drop_hand(); v.take_deco(id); sound.play("demolish", .5); ui.show_shelf()
# ---- photographs
func start_photo() -> void: stop_building(); photo = true; view.lowest = .30; view.building = false; ui.photo_bar()
func stop_photo() -> void: photo = false; view.lowest = .60; view.tilt_to = maxf(view.tilt_to, .60); view.light_clock = -1.0; ui.end_photo()
func shoot() -> void: # the picture lands in the folder with your other pictures
	ui.visible = false; for i in 2: await get_tree().process_frame
	await RenderingServer.frame_post_draw; var img := get_viewport().get_texture().get_image(); ui.visible = true; sound.play("shutter"); var dir := OS.get_system_dir(OS.SYSTEM_DIR_PICTURES); if dir == "": dir = OS.get_user_data_dir()
	dir = dir.path_join("Hearthwood"); DirAccess.make_dir_recursive_absolute(dir); var n := 1; while FileAccess.file_exists(dir.path_join("Hearthwood %d.png" % n)): n += 1
	var file := dir.path_join("Hearthwood %d.png" % n); var bad := img.save_png(file); last_photo = file if bad == OK else ""; ui.flash(file if bad == OK else "")
var last_photo := ""; var fresh_way := false; var fresh_map := false
# ---- into the tavern, and out again
var tavern: Tavern
func sit(o: Dictionary) -> void:
	if tavern: return
	if photo: stop_photo()
	stop_building(); ui.close(); ui.close_side(); view.goto = View.middle(o); view.zoom = 3.2; sound.play("sit"); tavern = Tavern.new(self); await get_tree().create_timer(.05 if DisplayServer.get_name() == "headless" else .55).timeout
	if tavern == null: return
	if not running or photo: tavern.free(); tavern = null; return # you changed your mind on the way
	stop_building(); ui.close(); ui.close_side(); ui.close_talk(); ui.hud.visible = false; add_child(tavern); get_viewport().disable_3d = true
func stand_up() -> void: # the village has gone on without you
	get_viewport().disable_3d = false; ui.hud.visible = true; view.zoom = 8.0; tavern.queue_free(); tavern = null; sound.play("b_home"); save(); ui.refresh()
func _wishes() -> void: # somebody in the village needs you
	v.asked.connect(func(k): sound.play("knock"); ui.say("%s waits beside your %s, and has a wish." % [Defs.RECIPES[k].who, v.name_of(v.asker(k)) if not v.asker(k).is_empty() else "homes"], true, "w_" + k))
	v.helping.connect(func(_k): sound.play("helper"); ui.refresh())
	v.learned.connect(func(k): sound.play("unlock"); fresh_page = true; ui.refresh(); ui.thanks(k); ui.reveal.cards([[Defs.B[k].name, k + "_1", Defs.B[k].gives + "."]], "A new recipe", ["book", "Hold a %s beside a %s, and join them." % Defs.RECIPES[k].of.map(func(t): return Defs.B[t].name)]))
func _friends() -> void: # what comes by boat
	fresh_tale = false; v.sailed.connect(func(): sound.play("sail"); ui.say("The boat sets off. It is back in about %d minutes." % roundi((v.trip.back - v.played) / 60), true, "boat"))
	v.landed_boat.connect(func(t): sound.play("horn"); fresh_tale = true; ui.say("Your boat is home, and they have a story to tell!", true, Defs.CREW[t.who].icon))
	v.letter.connect(func(): sound.play("letter"); ui.say("A letter from your boat! They need your advice.", true, "pigeon"))
	v.visit.connect(func(on): if on: sound.play("horn", .7, 1.15); ui.say("A guest %s is on the way to your port." % Defs.FOLKS[v.guest.who].from, true, Defs.FOLKS[v.guest.who].icon))
	v.praised.connect(func(line, liked): sound.play("goal" if liked else "page", .7); ui.say("“%s”" % line, liked, Defs.FOLKS[v.guest.who].icon))
	v.friends.connect(func(who, step): sound.play("friends"); var f: Dictionary = Defs.FOLKS[who]; ui.reveal.title("New friends" if step == 2 else "Welcome home", f.name, "They would love to live here" if step == 2 else "They live here now, and brought something along", f.icon, "", [f.icon, ("%s are your friends! They would love to live here. %s" % [f.name, f.next] if step == 2 else "Welcome! %s live here now, and brought %s." % [f.name, f.brings]).strip_edges()]); if step == 3: ui.reveal.cards(Defs.B.keys().filter(func(t): return Defs.B[t].get("folk", "") == who and Defs.B[t].get("friend", 0) == 2).map(func(t): return [Defs.B[t].name, t + "_1", Defs.B[t].gives + "."])))
	v.wondered.connect(func(k): sound.rise("wonder", func(): _when_free(func(): ui.wonder_done(k))); ui.reveal.title("A wonder of the world", Defs.B[k].name, Defs.B[k].gives, k + "_3", "", ["star", "There is only one of these in the whole world."]); ui.reveal.wait(Sound.TOP + .05))
	v.starfall.connect(func(k, n): sound.play("star"); ui.say("A star fell last night! In the grass you find %d %s." % [n, k], true, "shooting"))
func _when_free(f: Callable) -> void: # not while you sit in the tavern, take a photograph, read or build
	if tavern or photo or ui.on_page() or ui.talk.visible or mode != "look" or ui.reveal.busy(): sound.later(1.0, func(): _when_free(f))
	else: f.call()
func grow_wonder(k: String) -> void: if v.grow_wonder(k): ui.close(); view.goto = View.middle(v.the(k)); view.zoom = minf(view.zoom, 8.0)
func grow_hall() -> void: if v.grow_hall(): ui.close(); view.goto = View.middle(v.the("hall")); view.zoom = minf(view.zoom, 8.0)
func sail(who: String, with: Array, to := "river") -> void: if v.send(who, with.duplicate(), to): ui.crew = ""; ui.packs = []; ui.close(); view.goto = View.middle(v.the("port"))
func resume() -> void:
	running = true; ui.close(); ui.refresh(); if v.phase >= 8 and view.royal and view.front > 500 and not v.seen.has(CROWNS[v.phase]): _when_free(func(): if v.phase >= 8 and not v.seen.has(CROWNS[v.phase]): _kingdom_cards()) # you left while the stone was still running
func to_start() -> void: stop_building(); save(); running = false; ui.start(slot > 0)
func new_village() -> void:
	for i in range(Review.first_own() if Review.on() else 1, places() + 1): if not FileAccess.file_exists(_file(i)): save(); slot = i; var nv := Village.new(randi() % 1000000); nv.begin(); _show(nv); save(); speed = 1; resume(); _welcome(); return
	ui.villages(true)
func _welcome() -> void: ui.reveal.title("A new beginning", "Your Camp", "A tent, a fire, and a chest that is nearly empty", "camp_1", "herald", ["house_1", "First build a road and a House beside it. Then somebody will come to live here."]); ui.reveal.wait(.7)
func play(i: int) -> void:
	save(); if i != slot and not _load(i): return
	resume(); if v.played == 0: _welcome() # the ready camp of the review build
func unlimited() -> void: if Review.on() and slot and v: Review.flip(v); sound.play("coins" if Review.lots(v) else "page"); ui.refresh(); ui.say("Unlimited is on. Everything you need is there, and your chest is full." if Review.lots(v) else "Unlimited is off. You have exactly what you had before.", true)
func forget(i: int) -> void: DirAccess.remove_absolute(_file(i)); if i == slot: slot = 0
func quit() -> void: save(); get_tree().quit()
var elsewhere := false # the player is in another window
func _hush() -> void: AudioServer.set_bus_mute(0, elsewhere and opt.hush)
func _notification(w: int) -> void:
	match w:
		NOTIFICATION_WM_CLOSE_REQUEST: quit()
		NOTIFICATION_APPLICATION_FOCUS_OUT: elsewhere = true; _hush()
		NOTIFICATION_APPLICATION_FOCUS_IN: elsewhere = false; _hush()
func set_opt(k: String, x: Variant) -> void:
	opt[k] = x
	match k:
		"light": opt.chosen = true; view.set_light(x); ui.glass.set_shader_parameter("soft", 0.0 if x else 1.0)
		"big": get_window().content_scale_factor = Settings.BIG if x else 1.0
		"all", "v_music", "v_nature", "v_work": sound.tune_to(opt)
		"hush": _hush()
	var f := FileAccess.open("user://settings.json", FileAccess.WRITE); f.store_string(JSON.stringify(opt))
func is_full() -> bool: return DisplayServer.window_get_mode() in [DisplayServer.WINDOW_MODE_FULLSCREEN, DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN]
func flip_screen() -> void: DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_MAXIMIZED if is_full() else DisplayServer.WINDOW_MODE_FULLSCREEN)
func set_speed(i: int) -> void: speed = mini(i, 1); ui.refresh() # only pause and play: the fast buttons are gone since 0.7
func paint(o: Dictionary, i: int) -> void: if v.paint(o, i): sound.play("brush"); ui.show_side(o)
# ---- looking for a good place, with something in your hand
var seeking := ""; var _lost := 0.0; var _hint := Vector2.INF
func start_seek(t: String) -> void:
	if t.begins_with("find_"): view.goto = View.middle(v.the(t)); view.zoom = minf(view.most, 14.0)
	ui.close_side(); ui.close_talk(); stop_building(); if Efforts.open(v, t): mode = "seek"; seeking = t; _lost = 0.0; _hint = Vector2.INF; sound.play("pick"); ui.show_seek(t)
func _seek(p: Vector2, dt: float) -> void:
	if not Efforts.open(v, seeking): stop_building(); return
	var g := view.ground_at(p); var x := floori(g.x + Defs.MID); var y := floori(g.z + Defs.MID); var k := Efforts.field(v, seeking, x, y); _lost += dt
	if _lost > 45 and fmod(_lost, 1.0) < dt: _hint = Efforts.hint(v, seeking, g.x + Defs.MID, g.z + Defs.MID) # leaves drift towards a good place
	if Efforts.ALL[seeking].field == "wind": view.show_tool(seeking, g, k, dt, _hint); sound.breeze = k * k
	ui.aim_seek(p, k / maxf(.01, Efforts.enough(v, seeking)), _hint.is_finite() and view.cam.unproject_position(View.spot(_hint.x, _hint.y)).x < p.x)
func _dig(p: Vector2) -> void:
	var g := view.ground_at(p); var t := seeking; var why := Efforts.seek(v, t, floori(g.x + Defs.MID), floori(g.z + Defs.MID))
	if not Efforts.open(v, t): stop_building(); return
	if why == "": _lost = 0.0; _hint = Vector2.INF
	ui.show_seek(t, why if why != "" else "Here! That is a good place.", why == ""); if why.begins_with("Something") or why.begins_with("Too"): sound.play("nope")
# ---- building
func start_building() -> void:
	if mode in ["seek", "song"]: stop_building()
	if mode == "look": mode = "choose"; view.building = true; ui.show_shelf(); _mark = ""
func stop_building() -> void: _let_go(); mode = "look"; picked = ""; view.building = false; ui.hide_shelf()
func _let_go() -> void: draft = null; view.show_draft([], 1, 0, true); view.plumb(Vector3.INF); seeking = ""; sound.breeze = 0.0; view.drop_tool(); view.held_wind = -1.0; _r = false; trinket = {}; view.drop_hand(); view.glowing = []; plan = {}; _legs = []; _ups = []; _from = NOWHERE; held = {}; join = {}; view.focusing = false; view.hide_ghost(); _mark = ""
func pick(t: String) -> void: # from the shelf
	_let_go(); if t == picked: t = ""
	picked = t; mode = "choose"
	if t in LINES: mode = t
	elif t in AREAS: start_draft(t); return
	elif t == "move": mode = "move"
	elif t == "" and ui.cat == "deco": mode = "deco"
	elif t != "":
		var why := v.why_not(t)
		if why != "" and Efforts.open(v, t): stop_building(); ui.talk_effort(t); return
		if why != "": picked = ""; ui.say(why + "."); sound.play("nope")
		else: mode = "place"; v.see([t, "join"] if t == "house" else [t]); auto = true; held = v.fresh(t); sound.play("pick")
	ui.show_shelf()
func carry(o: Dictionary) -> void: ui.close(); ui.close_side(); ui.close_talk(); _let_go(); start_building(); ui.cat = "tools"; picked = "move"; mode = "move"; _lift(o); ui.show_shelf()
func _lift(o: Dictionary) -> void:
	if Defs.B[o.type].cat == "land": ui.say("%s was here before you, and it stays." % Defs.B[o.type].name); sound.play("nope"); return
	held = o.duplicate(); auto = false; _mark = ""; sound.play("pick")
var _r := false; var _spin := 0.0; var _spun := false; var _spin_at := Vector2.ZERO # R is held down: the mouse turns what you hold
func turn(way := 1) -> void: # a quarter turn of what you hold; while joining, the next way round
	if not trinket.is_empty(): trinket.rot = snappedf(trinket.rot + way * PI / 2, PI / 2); sound.play("turn"); return
	if held.is_empty(): return
	sound.play("turn")
	if not join.is_empty(): join.pick = posmod(join.pick + way, 8 * 3 * 5 * 7); _mark = ""; return
	var c := Vector2(held.x + held.w * .5, held.y + held.d * .5); for i in posmod(way, 4): held = v.turned(held)
	held.x = roundi(c.x - held.w * .5); held.y = roundi(c.y - held.d * .5); auto = false; _mark = ""
var level := 2 # how high you look: 0 the grass, 1 the first floors, 2 everything
func set_level(n: int) -> void:
	if v.lofts == 0: return
	n = clampi(n, 0, 2); if n == level: return
	level = n; _mark = ""; sound.play("level"); ui.ladder()
func _show_it(o: Dictionary) -> void: ui.show_side(o)
func add_story(o: Dictionary) -> void: if v.add_story(o): _show_it(o)
func take_story(o: Dictionary) -> void: if v.take_story(o): sound.play("demolish"); _show_it(o)
func plant(o: Dictionary) -> void: if v.plant_garden(o): sound.play("garden"); _show_it(o)
func take_away(o: Dictionary) -> void: v.remove(o); ui.close_side()
# ---- joining: here you can try everything, and nothing is final before you confirm
func _start_join(l: Array) -> void: join = {"with": l, "i": 0, "pick": 0}; view.focusing = true; sound.play("melt"); _mark = ""; ui.show_shelf()
func choices(o: Dictionary) -> Array: # everything it could become here: homes with homes, and the recipes you know
	var l := v.mates(o).map(func(q): return {"key": "", "ids": q})
	for q in v.pairs(o): if v.book.get(q[0], 0) == 2 and not v.ways(o, q[0], q[1]).is_empty(): l.push_front({"key": q[0], "ids": [q[1]]})
	return l
func home_now() -> Dictionary: # what it would become
	var l: Array = join.with if not join.is_empty() else choices(held); var c: Dictionary = l[join.get("i", 0) % l.size()]; var n: int = join.get("pick", 0)
	if c.key == "": return v.melted(held, c.ids, n)
	var w := v.ways(held, c.key, c.ids[0]); var h: Dictionary = w[n % w.size()]; h.ways = w.size(); return h
func next_mate() -> void: join.i = (join.i + 1) % join.with.size(); join.pick = 0; sound.play("melt"); _mark = ""; ui.show_shelf()
func confirm_join() -> void:
	var o := held; var c: Dictionary = join.with[join.i]; var again: bool = o.id == 0 and c.key == ""; var h := v.join(o, c.ids, join.pick) if c.key == "" else v.transform(o, c.key, c.ids[0], join.pick)
	if h.is_empty(): ui.say(v.why_not(o.type) + "."); sound.play("nope"); return
	view.let_go(); if c.key != "": ui.say("%s! %s." % [v.name_of(h), Defs.B[h.type].gives], true)
	if c.key != "" and o.id == 0: join = {}; view.focusing = false; _mark = ""; held = {}; picked = ""; mode = "choose"; ui.show_shelf()
	else: _after_put(o.type, again)
	if not v.connected(h): ui.say(_needs_way())
func stay_apart() -> void: _put()
func leave_join() -> void: join = {}; view.focusing = false; _mark = ""; ui.show_shelf()
func _put() -> void: # it lands where you hold it
	var o := held
	if o.id:
		view.let_go(); v.move(v.b[o.id], o)
		for q in v.pairs(v.b[o.id]): v.glow(q[0])
		_after_put(o.type, false); return
	var n := v.put(o); if n.is_empty(): ui.say(v.why_not(o.type) + "."); sound.play("nope"); return
	view.let_go(); _after_put(o.type, true); if Defs.B[o.type].road and not v.connected(n): ui.say(_needs_way())
func _after_put(t: String, again: bool) -> void:
	join = {}; view.focusing = false; _mark = ""; held = {}
	if again and v.why_not(t) == "": var was := auto; held = v.fresh(t); auto = was # the next one is already in your hand
	elif again: picked = ""; mode = "choose"
	ui.show_shelf()
var draft: Draft; const AREAS := ["big", "deck", "trim"] # what you draw with rectangles
const LINES := ["road", "canal", "clear"] # what you draw with straight lines
func plan_cost() -> Dictionary:
	if mode == "canal": return {"gold": plan.size() * Canals.COST.gold, "stone": plan.size() * Canals.COST.stone}
	var c := {"gold": 0, "wood": 0}
	for q in plan: var k := v.road_cost(q.x, q.y); c.gold += k.gold; c.wood += k.get("wood", 0)
	if c.wood == 0: c.erase("wood")
	for u in _ups: var n: int = Blocks.band(u[1].y) - Blocks.band(u[0].y); c.gold += Blocks.STAIR.gold * n; c.stone = c.get("stone", 0) + Blocks.STAIR.stone * n
	return c
func drop_plan() -> void: plan = {}; _legs = []; _ups = []; _from = NOWHERE; _mark = ""; ui.show_shelf()
# ---- a road is drawn in straight lines: click where it begins, move the mouse without holding anything, click at every corner, and Build confirms all of it
const NOWHERE := Vector2i(-99, -99)
var _from := NOWHERE; var _legs := []; var _across := false # where the line begins that follows the mouse, everything you have clicked so far [new tiles, where it began], and whether the line runs along x
func _free_way(q: Vector2i, way := 0) -> bool: # may the line go through here? way: 1 left and right, 2 up and down
	if not Village.inside(q.x, q.y): return false
	match mode:
		"clear": return v.owns(q.x, q.y)
		"canal": return v.is_canal(q.x, q.y) or Canals.can(v, q.x, q.y, way)
	return v.is_road(q.x, q.y) or v.can_road(q.x, q.y, way)
func _counts(q: Vector2i, way := 3) -> bool: return v.can_clear(q.x, q.y, view.wild_at) if mode == "clear" else (Canals.can(v, q.x, q.y, way) if mode == "canal" else v.can_road(q.x, q.y, way)) # something happens on this tile
func line_to(q: Vector2i) -> Array: # left, right, up or down, never a zigzag, and only as far as the way is free
	var l := []; if _from == NOWHERE or q == NOWHERE: return l
	_loose = []; var up_ := Blocks.band(q.y); var d := Blocks.down(q) - Blocks.down(_from); var along := absi(d.x); var other := absi(d.y); if not _across: var h := along; along = other; other = h
	if other > along + 1 or along == 0: _across = not _across # near the diagonal it keeps its direction, so it does not flicker
	var way := Vector2i(signi(d.x), 0) if _across else Vector2i(0, signi(d.y)); var p := _from
	for i in absi(d.x if _across else d.y):
		var step := _climb(p, way, up_) if mode == "road" and up_ != Blocks.band(p.y) else NOWHERE
		if step != NOWHERE: p = step; l.append(p); continue
		p += way; if not _free_way(p, 1 if _across else 2): break
		l.append(p)
	return l
var _loose_line := []; var _loose := []; var _ups := [] # where the line under the mouse, and the lines you have clicked, change the level: [low, top]
func _climb(p: Vector2i, way: Vector2i, up_: int) -> Vector2i: # the road climbs by itself: the first tile up there, or down there
	var n := Blocks.up(p + way, up_); if not Village.inside(n.x, n.y) or not _free_way(n, 1 if _across else 2): return NOWHERE
	var rise := up_ > Blocks.band(p.y); if rise and v.stone[Blocks.at(n)] == 0 or not rise and v.stone[Blocks.at(p + way)] != 0: return NOWHERE
	var low := p if rise else n; var top := n if rise else p; if v._climbs.get(low, []).has(top): return n
	if Blocks.why_no_stair(v, low, top) != "": return NOWHERE
	_loose.append([low, top]); return n
func _tap(q: Vector2i) -> void: # one click while you plan a road
	if _from == NOWHERE:
		if not _free_way(q): sound.play("nope"); ui.say("This is not your land." if mode == "clear" else ("A canal can't begin here." if mode == "canal" else "A road can't begin here."), false); return
		_leg([q], NOWHERE); _from = q
	elif q == _from: end_line(); return # the last tile once more: this line is finished
	else:
		var l := line_to(q); if l.is_empty(): sound.play("nope"); ui.say("Something is in the way.", false); return
		_leg(l, _from); _from = l[-1]
	sound.play("pick"); _mark = ""; ui.show_shelf()
func _leg(l: Array, from: Vector2i) -> void:
	var fresh_ := l.filter(func(p): return not plan.has(p) and _counts(p)); for p in fresh_: plan[p] = 0 if from == NOWHERE else (1 if _across else 2)
	_legs.append([fresh_, from, _ups.size()]); if from != NOWHERE: _ups.append_array(_loose)
func end_line() -> void: _from = NOWHERE; _mark = ""; ui.show_shelf()
func undo_leg() -> void: # one click back
	if _legs.is_empty(): drop_plan(); return
	var a: Array = _legs.pop_back(); for p in a[0]: plan.erase(p); 
	_ups.resize(a[2]); if _from != NOWHERE: _from = a[1]
	_mark = ""; ui.show_shelf()
func start_draft(k: String, o := {}) -> void: # a rectangle after the other, and Build confirms all of them
	if mode == "look": start_building()
	_let_go(); mode = k; picked = k; ui.cat = "homes" if k != "deck" else "tools"; v.see([k]); draft = Draft.new(self, k, o); if k == "big" and not o.is_empty(): view.glowing = [o.id]
	sound.play("pick"); _mark = ""; ui.show_shelf()
func _tap_area(q: Vector2i) -> void:
	var why := draft.tap(q); if why != "": sound.play("nope"); ui.say(why + ".", false)
	else: sound.play("pick"); if draft.adds() and draft.corner == Draft.NOWHERE and draft.why().begins_with("These blocks"): sound.play("nope"); ui.say(draft.why() + ". Draw on, or take it back with Undo.")
	_mark = ""; ui.show_shelf()
func set_tall(n: int) -> void: draft.tall = clampi(n, 1, 4); draft.open = draft.open and draft.tall > 1; draft.again(); sound.play("turn"); _mark = ""; ui.show_shelf()
func set_open(x: bool) -> void: draft.open = x; draft.again(); sound.play("turn"); _mark = ""; ui.show_shelf()
func make_draft() -> void:
	var adds := draft.adds(); var why := draft.make(); if why != "": sound.play("nope"); ui.say(why + ".", false); return
	var k := draft.kind; var o := draft.of; sound.play({"trim": "demolish", "deck": "slab"}.get(k, "timber")); if k == "trim": stop_building(); _show_it(o); return
	if k == "big" and not v.connected(o): ui.say(_needs_way())
	if adds: stop_building(); _show_it(o); return # one house, one plan: you see how long it takes
	start_draft(k)
func do_plan() -> void:
	var n := plan.size(); if n == 0: return
	if mode == "canal":
		var k := Canals.build(v, plan.keys(), plan); if k: sound.play("dig"); sound.soon(.5, "spring", 1.0)
		if k < n: ui.say("Built %d of %d. The rest needs more gold or stone." % [k, n])
	elif mode == "road":
		var k := v.build_roads(plan.keys(), plan)
		for u in _ups:
			if not v.is_road(u[0].x, u[0].y) or not v.is_road(u[1].x, u[1].y): continue
			var way: Vector2i = Blocks.down(u[1]) - Blocks.down(u[0]); var back := []; for i in range(1, 10): var q: Vector2i = u[0] - way * i; if v.is_road(q.x, q.y) and back.size() == i - 1: back.append(q)
			if not Blocks.climb(v, Blocks.stair(v, u[0], u[1], back)): ui.say("The stair needs more gold or stone.", false)
			else: sound.soon(.25, "stair")
		if k < n: ui.say("Built %d of %d. The rest needs more gold%s." % [k, n, " or wood" if plan_cost().has("wood") else ""])
	else: v.clear(plan.keys(), view.wild_at, plan)
	drop_plan()
func _click(q: Vector2i, seen := Vector2.INF) -> void:
	if mode == "seek":
		if seen != Vector2.INF: _dig(seen)
		return
	if mode == "song": return
	if not held.is_empty():
		if held.x < -50: return
		var why := v.fits(held); if why != "": ui.say(why + "."); sound.play("nope"); return
		var l := choices(held)
		if l.is_empty(): _put()
		elif join.is_empty() or join.with != l: _start_join(l)
		return
	var small := deco_at(seen) if seen != Vector2.INF else 0; if small:
		if mode == "move": lift_deco(small)
		else: stop_building(); ui.small(small)
		return
	var o := _on(q) if seen == Vector2.INF else view.pick(seen)
	if o.is_empty():
		ui.close_side(); ui.close_talk()
		if mode == "look" and view.cloudy(q): ui.talk_scout(Land.piece(q.x, q.y) if Village.inside(q.x, q.y) else -1)
		elif mode == "look" and v.lane(q.x, q.y) == 2: ui.square(q)
		return
	if mode == "move": _lift(o)
	elif mode in ["look", "choose"]: stop_building(); ui.building(o)
func _on(q: Vector2i) -> Dictionary: return v.b[v.bld[q.y * Defs.MAP + q.x]] if Village.inside(q.x, q.y) and v.bld[q.y * Defs.MAP + q.x] else {}
func cancel() -> void:
	if photo: stop_photo()
	elif ui.on_page(): ui.back.call()
	elif ui.talk.visible: ui.close_talk()
	elif ui.side.visible: ui.close_side()
	elif _from != NOWHERE: end_line()
	elif not plan.is_empty(): drop_plan()
	elif draft and (draft.corner != Draft.NOWHERE or not draft.cells.is_empty()): draft.undo(); _mark = ""; ui.show_shelf()
	elif not trinket.is_empty(): trinket = {}; picked = ""; view.drop_hand(); ui.show_shelf()
	elif not join.is_empty(): leave_join()
	elif mode == "move" and not held.is_empty(): held = {}; view.hide_ghost(); _mark = ""; ui.show_shelf()
	elif picked != "": pick("")
	elif mode != "look": stop_building()
	else: ui.settings()
# ---- mouse and keys
func _unhandled_input(e: InputEvent) -> void:
	if tavern: _in_tavern(e); return
	if ui.reveal.showing(): return
	if e is InputEventKey and not e.pressed and e.keycode == KEY_R and _r:
		_r = false
		if not _spun: turn(-1 if e.shift_pressed else 1)
		elif DisplayServer.get_name() != "headless": get_viewport().warp_mouse(_spin_at)
	if _r and e is InputEventMouseMotion:
		_spin += e.relative.x / get_viewport().get_visible_rect().size.y; while absf(_spin) > .07: turn(1 if _spin > 0 else -1); _spun = true; _spin -= signf(_spin) * .07
		return
	if e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_ESCAPE: cancel()
			KEY_F11: flip_screen()
			KEY_SPACE: if not ui.on_page(): set_speed(0 if speed else 1)
			KEY_1: set_speed(1)
			KEY_U: if not ui.on_page() and not photo: unlimited()
			KEY_B:
				if photo: return
				if ui.on_page(): return
				if mode == "look": start_building()
				else: stop_building()
			KEY_K: if not ui.on_page() and slot and not photo: stop_building(); ui.recipes()
			KEY_H: if not ui.on_page() and slot and not photo: stop_building(); ui.hall()
			KEY_G:
				if Guide.is_open(ui): ui.back.call()
				elif not ui.on_page() and slot and not photo: stop_building(); ui.guide()
			KEY_HOME: view.turn_back()
			KEY_PAGEUP: set_level(level + 1)
			KEY_PAGEDOWN: set_level(level - 1)
			KEY_M:
				if ui.on_page() and ui.on_map(): ui.close()
				elif not ui.on_page() and slot and not photo and not ui.reveal.showing(): ui.land_map()
			KEY_P: if not ui.on_page() and slot: (stop_photo if photo else start_photo).call()
			KEY_R:
				if not held.is_empty() or not trinket.is_empty(): _r = true; _spin = 0.0; _spun = false; _spin_at = get_viewport().get_mouse_position()
				elif not ui.on_page() and not photo: start_building(); ui.cat = "tools"; picked = ""; pick("road")
			KEY_ENTER, KEY_KP_ENTER:
				if not join.is_empty(): confirm_join()
				elif mode in LINES: do_plan()
				elif draft: make_draft()
	if ui.on_page(): return
	if e is InputEventMouseButton:
		var paint := mode in LINES or draft != null
		if e.button_index == MOUSE_BUTTON_WHEEL_UP and e.pressed: _zoom(.88, e.position)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN and e.pressed: _zoom(1.136, e.position)
		elif e.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT, MOUSE_BUTTON_MIDDLE]:
			var left: bool = e.button_index == MOUSE_BUTTON_LEFT and not (_turning if not e.pressed else e.shift_pressed)
			if e.pressed:
				_drag = e.position; _moved = false; _turning = e.button_index == MOUSE_BUTTON_RIGHT or (e.button_index == MOUSE_BUTTON_LEFT and e.shift_pressed)
				if left and paint: _began = _tile(e.position); (_tap_area if draft else _tap).call(_began)
			else:
				var was := _drag; _drag = Vector2.INF; var turned := _turning; _turning = false
				if was == Vector2.INF: return
				if left and paint: # whoever holds the button and lets go somewhere else gets the same straight line
					var q := _tile(e.position)
					if draft:
						if q != _began and draft.corner == _began: _tap_area(q)
					elif q != _began and _from == _began: _tap(q); end_line()
				elif left and not _moved and photo: pass
				elif left and not _moved and mode == "deco": _click_deco(e.position)
				elif left and not _moved: _aim(e.position, true); _click(view.tile(e.position), e.position)
				elif not _moved and turned and e.button_index == MOUSE_BUTTON_RIGHT and (mode != "look" or ui.side.visible or ui.talk.visible): cancel()
	elif e is InputEventMouseMotion:
		if _drag != Vector2.INF and not _turning and e.button_mask & MOUSE_BUTTON_MASK_LEFT and (mode in LINES or draft): pass # the line follows by itself
		elif _drag != Vector2.INF and e.button_mask != 0:
			if not _moved and e.position.distance_to(_drag) > 7: _moved = true
			if _moved and _turning: var h := get_viewport().get_visible_rect().size.y; var f: float = Settings.SPEED[int(opt.spin)]; view.turn_view(e.relative.x / h * 4.2 * f, e.relative.y / h * 2.6 * f)
			elif _moved: view.goto += view.ground_at(e.position - e.relative) - view.ground_at(e.position); view.at = view.goto
	elif e is InputEventMagnifyGesture: _zoom(1.0 / e.factor, e.position)
	elif e is InputEventPanGesture: _zoom(1.0 + e.delta.y * .04, e.position)
func _in_tavern(e: InputEvent) -> void:
	if not (e is InputEventKey and e.pressed and not e.echo) or tavern.state == "gone": return
	match e.keycode:
		KEY_ESCAPE: tavern.esc()
		KEY_F11: flip_screen()
		KEY_SPACE: tavern.roll()
		KEY_ENTER, KEY_KP_ENTER: tavern.stop()
func _zoom(k: float, p: Vector2) -> void: # towards the mouse
	var was := view.zoom; view.zoom = clampf(view.zoom * k, 4.0, view.most); var c := view.ground_at(get_viewport().get_visible_rect().size / 2); view.goto += (view.ground_at(p) - c) * (was - view.zoom) / view.size
func _aim(p: Vector2, clicked := false) -> void: # the thing in your hand follows the mouse; while joining it only goes where you click
	if held.is_empty() or (not join.is_empty() and not clicked): return
	var b := Blocks.band(maxi(0, view.tile(p).y)); var g := view.plane_at(p, b); var x := roundi(g.x + Defs.MID - held.w * .5); var y := roundi(g.z + Defs.MID - held.d * .5) + b * Blocks.PITCH # it stands on what is under the mouse
	if not join.is_empty() and Vector2i(x, y) != Vector2i(held.x, held.y): leave_join()
	held.x = x; held.y = y
	if auto and Defs.B[held.type].get("dock", false): # it turns by itself until its jetty reaches the river
		for i in 4:
			var o := v.fresh(held.type, 0, 0, i); o.lv = held.lv; o.x = roundi(g.x + Defs.MID - o.w * .5); o.y = roundi(g.z + Defs.MID - o.d * .5)
			if v.fits(o) == "": held = o; break
	elif auto and held.w == held.d: held.turn = v.facing(held)
func _process(dt: float) -> void:
	if v == null: return
	if elsewhere and opt.away and running and not door: return # you are in another window, and everybody waits
	if tavern and tavern.is_inside_tree(): # the village works on while you play
		v.update(minf(dt, .1)); sound.frame(dt, v, view, true, "tavern"); _save += dt; if _save > 20: save()
		return
	var go := running and not ui.on_page() and not ui.reveal.showing(); var s := speed if go else 0; if s: v.update(minf(dt, .1) * s)
	if go:
		var k := Vector2(Input.get_axis("ui_left", "ui_right") + float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)), Input.get_axis("ui_up", "ui_down") + float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W))); if k != Vector2.ZERO: view.goto += (Vector3(1, 0, -1) * k.x + Vector3(1, 0, 1) * k.y * 1.4).rotated(Vector3.UP, view.yaw) * view.size * dt * .75 * Settings.SPEED[int(opt.pan)]
		var over := get_viewport().gui_get_hovered_control(); var m := get_viewport().get_mouse_position()
		if not held.is_empty() and (over == null or over == ui.hud) and not _turning and not _r: _aim(m)
		var q := _tile(m) if (mode in LINES or draft) and (over == null or over == ui.hud) else Vector2i(-99, -99); if q != _over: _over = q; _mark = ""; if draft: draft.over = q
		if not trinket.is_empty() and (over == null or over == ui.hud) and not _turning: _aim_deco(m, dt)
		if mode == "seek" and (over == null or over == ui.hud): _seek(m, dt)
		_point(over == null or over == ui.hud)
		if not held.is_empty() and held.x > -50: _show_held(dt)
		_save += dt; if _save > 20: save()
		_seen += dt; if _seen > 4 and not opt.chosen and not opt.light: _slow = _slow + dt if Engine.get_frames_per_second() < 28 else maxf(0, _slow - dt * 2); if _slow > 5: set_opt("light", true); ui.say("Lighter graphics are on now, so the game runs smoothly. You can change it in Settings.")
	if not go: _point(false)
	view.only = (0 if Input.is_physical_key_pressed(KEY_V) and go else (level if level < 2 else -1)) if v.lofts else -1; view.tunnels = mode in LINES and go
	view.frame(dt, s if s else (.6 if ui.on_page() else 0.0)); sound.frame(dt, v, view, not go, "village" if running else "title"); if view.building: _marks()
	_bar -= dt; if _bar < 0: _bar = .5; ui.perf.visible = opt.perf and not ui.shelf.visible; ui.perf.text = "%d pictures a second, %s graphics" % [Engine.get_frames_per_second(), "light" if opt.light else "full"]
var _melting := false
func _show_held(dt: float) -> void:
	view.plumb(View.middle(held))
	view.held_wind = v.wind(held.x, held.y) if held.type == "windmill" else -1.0; if Efforts.GOOD.has(held.type): ui.good_place(held)
	var good := v.fits(held) == ""; var l: Array = choices(held) if good else []; var hide: Array = [held.id] if held.id else []
	# a pair whose story is not finished yet only glows
	var shine := [] if not v.has_book() else v.pairs(held).filter(func(q): return v.book.get(q[0], 0) < 2) if good and join.is_empty() else []; view.glowing = shine.map(func(q): return q[1])
	var k: String = shine[0][0] if not shine.is_empty() else ""
	if k == "" and v.has_book() and v.book.is_empty() and join.is_empty() and v.simple(held): # the very first time, the game shows where to carry it
		var l2 := v.b.values().filter(func(o): return o.id != held.id and v.simple(o) and Village.recipe_of(o.type, held.type) != ""); l2.sort_custom(func(p, q): return View.middle(p).distance_squared_to(View.middle(held)) < View.middle(q).distance_squared_to(View.middle(held))); view.glowing = l2.slice(0, 3).map(func(o): return o.id)
		if not l2.is_empty(): ui.carry_there(l2[0])
	if k != _near and not (_near == "room" and k == ""): _near = k; _near_t = 0.0; if k != "" and v.book.has(k): sound.play("melt", .5); ui.wish(k)
	_near_t += dt; if k != "" and _near_t > 1.2 and not v.book.has(k): v.glow(k); ui.wish(k)
	if l.is_empty(): # a recipe you know, but the new building is bigger than the two together
		for q in v.pairs(held) if good else []: if v.book.get(q[0], 0) == 2 and k == "": _near = "room"; ui.no_room(q[0])
		view.show_ghost(held, good, dt, false, hide); _melting = false; return
	var h := home_now(); if not _melting: _melting = true; if join.is_empty(): sound.play("melt", .6)
	var ids: Array = l[join.get("i", 0) % l.size()].ids; view.focus_at = View.middle(h); view.focus_wide = maxf(h.w, h.d) * .75; view.show_ghost(h, true, dt, true, hide + ids)
func _tile(p: Vector2) -> Vector2i: return draft.at_mouse(p) if draft else view.tile(p)
var _began := Vector2i(-99, -99); var _over := Vector2i(-99, -99) # the square under the mouse, while you plan a road
func _mark_draft(l: Dictionary) -> void:
	var red := draft.kind == "trim"; var all := draft.with_mouse(); var ok_ := draft.corner != Draft.NOWHERE or draft.why() == ""
	for q in all: l[q] = (Color(.96, .40, .26, .92) if red else (Color(.52, .90, .36, .95) if ok_ else Color(1, .55, .28, .95)))
	if draft.corner != Draft.NOWHERE: l[draft.corner] = Color(1, .92, .42, .95)
	elif Village.inside(_over.x, _over.y) and not all.has(_over): l[_over] = Color(.62, 1, .42, .8) if draft.may_begin(_over) else Color(1, .4, .28, .45)
	view.show_draft(all.keys() if draft.kind != "trim" else [], draft.tall if draft.kind == "big" else 0, draft.clear_(), ok_); if is_instance_valid(ui.tip): ui.tip.text = draft.hint()
func _marks() -> void:
	var key := "%d%s%s%s%s%d%d%d%d%s" % [level, draft.corner if draft else _from, _from, _over, mode, held.get("x", -99), held.get("y", -99), plan.size(), v.b.size(), "%d %d %d %s %s" % [v.road_count(), v.dug.size(), held.get("turn", 0), held.get("shape", ""), join]]; if key == _mark: return
	_mark = key; var l := {}; var hot: bool = mode in LINES; var makes := mode != "clear"
	for a in [[v.road, Color(1, .84, .5, .55 if hot else .3)], [v.canal, Color(.45, .78, 1, .5)]]: var i: int = a[0].find(1); while i >= 0: l[Vector2i(i % Defs.MAP, i / Defs.MAP)] = a[1]; i = a[0].find(1, i + 1)
	if draft: _mark_draft(l)
	for o in v.b.values(): if o.id != held.get("id", 0): for q in v.ground(o): l[q] = Color(1, .95, .82, .5)
	if hot and _from == NOWHERE and Village.inside(_over.x, _over.y) and not plan.has(_over): l[_over] = (Color(.62, 1, .42, .8) if makes else Color(1, .62, .4, .5)) if _counts(_over, 0) else Color(1, .4, .28, .45)
	for q in plan: l[q] = Color(.52, .90, .36, .95) if makes else Color(.96, .40, .26, .92)
	_loose_line = []; if _from != NOWHERE: # the line that follows the mouse is lighter, until you click
		var loose := line_to(_over); _loose_line = loose; for q in loose: if not plan.has(q): l[q] = Color(.78, 1, .60, .80) if makes else (Color(1, .60, .42, .80) if _counts(q, 1 if _across else 2) else Color(1, .86, .72, .34))
		for u in _ups + _loose: for q in u: l[q] = Color(1, .74, .30, .95) # here a stair will stand
		l[_from] = Color(1, .92, .42, .95); var end: Vector2i = loose[-1] if not loose.is_empty() else _from; var d := _over - end; var next_ := end + (Vector2i(signi(d.x), 0) if _across else Vector2i(0, signi(d.y))); if _over != NOWHERE and next_ != end and Village.inside(next_.x, next_.y) and not _free_way(next_, 1 if _across else 2): l[next_] = Color(1, .4, .28, .75)
		ui.road_tip(loose.filter(func(q): return not plan.has(q) and _counts(q, 1 if _across else 2)))
	view.into = {}; if hot and mode != "clear": for q in plan.keys() + _loose_line: if v.bld[Blocks.at(q)]: view.into[v.bld[Blocks.at(q)]] = true
	if not held.is_empty() and held.x > -50:
		var r: float = v.stat(held, "reach"); if r > 0: for y in range(held.y - r, held.y + held.d + r): for x in range(held.x - r, held.x + held.w + r): var q := Vector2i(x, y); var o := _on(q); l[q] = Color(.72, 1, .62, .8) if not o.is_empty() and o.type == "house" else (l.get(q, Color(.62, .85, 1, .24)) as Color)
		var good := v.fits(held) == ""; var m: Array = choices(held) if good else []
		for q in (v.ground(held) if m.is_empty() else v.ground(home_now())): l[q] = Color(.66, .95, .5, .95) if good else Color(1, .4, .28, .95)
	view.mark(l)
