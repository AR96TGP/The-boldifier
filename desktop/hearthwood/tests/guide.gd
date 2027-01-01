extends "res://tests/play.gd"
# The settings and the guide with a real mouse. SHOTS=folder for pictures. With VILLAGES=folder of the ready villages (look-test/review/villages), IN=1,4 opens every page in those, and IN=big shows large text in the biggest one.
func put_village(i: int) -> void: # one of the ready villages, as a save of your own
	var f := FileAccess.open("user://villages/1.json", FileAccess.WRITE); f.store_string(FileAccess.get_file_as_string("%s/%d.json" % [OS.get_environment("VILLAGES"), i])); f.close(); m.slot = 0; ok(m._load(1), "village %d opens" % i); m.slot = 1; m.resume(); await wait(2); m.ui.reveal.clear(); await wait(1)
func slider(t: int) -> HSlider: return m.ui.page.find_children("*", "HSlider", true, false)[t]
func go() -> void:
	root.size = Vector2i(int(OS.get_environment("W")) if OS.has_environment("W") else 1600, int(OS.get_environment("H")) if OS.has_environment("H") else 900)
	for o in [[{"music": 0, "sounds": 3}, 0.0, 1.0], [{}, .7, .7], [{"music": 1.0, "sounds": 2.0, "perf": true}, .35, .7]]: var d: Dictionary = o[0].duplicate(); Settings.mend(d); ok(absf(Sound.loud(d, "v_music") - o[1]) < .01 and absf(Sound.loud(d, "v_work") - o[2]) < .01 and absf(Sound.loud(o[0], "v_work") - o[2]) < .01, "old settings sound as before %s" % [d])
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(4); m.opt.chosen = true; m.ui.reveal.quick = true
	var in_ := OS.get_environment("IN"); if in_ == "": await first()
	elif in_ == "big": await large()
	else: for i in in_.split(","): await every(int(i))
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); m.queue_free(); quit(mini(bad, 1))
func first() -> void:
	# from the start page, before there is a village
	await press("Guide"); ok(Guide.is_open(m.ui) and Guide.pages(m).size() == 7, "seven pages without a village: %d" % Guide.pages(m).size()); await shot("g1_first"); ok(not words(m.ui.page).contains("Village Hall"), "nothing comes too early"); await press("Roads"); ok(m.ui.page.get_meta("guide") == "roads", "a click turns the page"); await press("Next"); ok(m.ui.page.get_meta("guide") == "homes", "next"); await press("Close"); ok(has("Settings"), "back on the start page")
	await press("Settings"); ok(not has("To the start page"), "we are there already"); await shot("s1_sound")
	var s := slider(1).get_global_rect(); await click(Vector2(s.position.x + s.size.x * .5, s.get_center().y)); ok(absf(m.opt.v_music - 50) <= 5 and absf(m.sound.music - m.opt.v_music / 100.0) < .01, "a slider: %s" % m.opt.v_music); var kept: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("user://settings.json")); ok(kept.v_music == m.opt.v_music, "it is kept")
	s = slider(0).get_global_rect(); await click(Vector2(s.position.x + 3, s.get_center().y)); ok(m.sound.music == 0 and m.sound.work == 0, "everything off is silent"); await press("Put this page back to normal"); ok(m.sound.music == .7 and m.sound.work == .7 and m.opt.all == 100, "back to normal")
	for t in ["Picture", "Game", "Mouse and keys"]: await press(t); await shot("s2_" + t.to_lower().replace(" ", "_"))
	ok(not words(m.ui.page).contains("Recipe book"), "keys of later things stay hidden"); await press("Picture"); await press("Light"); ok(m.view.light, "light graphics"); await press("Full"); ok(not m.view.light, "full graphics"); await press("Guide"); ok(Guide.is_open(m.ui), "the guide from the settings"); await press("Close"); ok(not Guide.is_open(m.ui) and has("Full"), "and back to the settings"); await press("Close")
	# in a village
	await press("Start a village"); await wait(2); m.ui.reveal.clear(); await press("Settings"); ok(m.running and m.ui.on_page() and has("To the start page"), "the gear opens the settings over the village"); await shot("s3_village"); await press("Close"); ok(m.running and not m.ui.on_page(), "and back into it"); await key(KEY_ESCAPE); ok(has("Save and quit"), "Esc opens them too"); await key(KEY_ESCAPE); ok(not m.ui.on_page(), "and closes them")
	await key(KEY_G); ok(Guide.is_open(m.ui), "G"); await key(KEY_G); ok(not m.ui.on_page(), "G again"); await press("Guide (G)"); ok(Guide.is_open(m.ui), "the question mark"); await press("Roads"); await press("Draw a road"); ok(m.mode == "road" and not m.ui.on_page(), "the guide puts a road into your hand: " + m.mode); await key(KEY_B)
	# in another window
	var at_: float = m.v.played; m.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT); await wait(8); ok(m.v.played == at_ and AudioServer.is_bus_mute(0), "the village waits, and is quiet"); m.notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN); await wait(8); ok(m.v.played > at_ and not AudioServer.is_bus_mute(0), "and goes on")
	m.opt.away = false; m.opt.hush = false; at_ = m.v.played; m.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT); await wait(8); ok(m.v.played > at_ and not AudioServer.is_bus_mute(0), "or it goes on, if you like"); m.notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
	# somebody asks, and the guide explains
	m.v.tasks = {}; m.v.step = true; m.v.open = {"veg": true, "lumber": true}; Efforts.start(m.v, "well"); m.ui.talk_effort("well"); await shot("g2_wish"); await press("How does this work?"); ok(m.ui.page.get_meta("guide") == "help", "the right page"); await press("Close"); ok(m.ui.talk.visible and not m.ui.on_page(), "and back to the one who asks"); m.opt.help = false; m.ui.talk_effort("well"); ok(not has("How does this work?"), "without the button, if you like"); m.opt.help = true; m.ui.close_talk()
	for t in Efforts.ALL: ok(Guide.ALL.has(Guide.about(t)), "a page for " + t)
	for t in Guide.ALL: ok(ResourceLoader.exists("res://guide/%s.jpg" % t), "a picture for " + t); for k in Guide.ALL[t][6]: ok(Guide.ALL.has(k), t + " leads to " + k)
	# an old village knows everything
	var old := Village.new(7); old.step = false; old.phase = 4; old.rank = 2; m._show(old); m.slot = 1; m.resume(); await wait(1); ok(Guide.has(m, "book") and Guide.has(m, "laws") and not Guide.has(m, "canals"), "an old village"); for t in Guide.pages(m): m.ui.guide(t); await wait(1)
	m.ui.close()
func every(i: int) -> void: # every page and its button
	await put_village(i); var l := Guide.pages(m); print("village %d, %s: %d pages" % [i, Defs.PHASES[m.v.phase].name, l.size()])
	for t in l:
		m.ui.guide(t); await wait(3); fits("guide %d %s" % [i, t]); var act := Guide._act(m.ui, t); if i == 12 and t in ["floors", "places"]: await shot("g3_" + t)
		if act.is_empty(): print("   no button: ", t); continue
		await press(act[0]); ok(not Guide.is_open(m.ui) and (m.ui.on_page() or m.ui.side.visible or m.ui.talk.visible or m.mode != "look"), "village %d: %s shows something" % [i, act[0]]); m.ui.close(); m.ui.close_side(); m.ui.close_talk(); m.stop_building()
func large() -> void:
	await put_village(13); await press("Settings"); await press("Picture"); await press("Large"); await wait(2); ok(absf(root.content_scale_factor - Settings.BIG) < .01, "large"); await shot("b1_settings"); await press("Close"); await wait(2); await shot("b2_village")
	for q in [["guide", m.ui.guide], ["hall", m.ui.hall], ["recipes", m.ui.recipes], ["numbers", m.ui.village_page], ["map", m.ui.land_map], ["way", m.ui.way]]: q[1].call(); await wait(4); await shot("b3_" + q[0]); await press("Close")
	m.start_building(); for c in Defs.CATS: m.ui.cat = c[0]; m.ui.show_shelf(); await wait(2); await shot("b4_" + c[0])
	m.stop_building(); m.to_start(); await wait(2); await shot("b5_start"); m.set_opt("big", false)
func has(t: String) -> bool: return buttons(m.ui.page if m.ui.page else m.ui).any(func(b): return b.text == t)
