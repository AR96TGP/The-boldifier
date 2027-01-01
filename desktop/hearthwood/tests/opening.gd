extends SceneTree
# From the icon to the home screen, the way a player sees it. SHOTS=folder also takes pictures (then it needs a window, see run.sh).
var o: Opening; var bad := 0; var shots := OS.get_environment("SHOTS"); var seen := []
func ok(yes: bool, what: String) -> void: print(("ok   " if yes else "WRONG ") + what); if not yes: bad += 1
func wait(t: float) -> void: await create_timer(t).timeout
func till(f: Callable, most := 40.0) -> bool:
	var t := 0.0
	while not f.call() and t < most: await process_frame; t += root.get_process_delta_time()
	return f.call()
func shot(k: String) -> void:
	if shots == "": return
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s/%s.png" % [shots, k])
func key(k: int) -> void: for p in [true, false]: var e := InputEventKey.new(); e.keycode = k; e.pressed = p; Input.parse_input_event(e); await process_frame
func click(p: Vector2) -> void:
	var mo := InputEventMouseMotion.new(); mo.position = p; mo.global_position = p; root.push_input(mo, true); await process_frame
	for d in [true, false]: var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = d; e.position = p; e.global_position = p; root.push_input(e, true); await process_frame
func begin() -> void: o = load("res://opening.tscn").instantiate(); root.add_child(o); await process_frame
func main() -> Node: return root.get_children().filter(func(c): return c.has_method("to_start")).front()
func opt() -> Dictionary: var x = JSON.parse_string(FileAccess.get_file_as_string("user://settings.json")); return x if x is Dictionary else {}
func close_all() -> void: main().free(); await wait(.2)
func _initialize() -> void: go()
func go() -> void:
	root.size = Vector2i(int(OS.get_environment("W")) if OS.has_environment("W") else 1600, int(OS.get_environment("H")) if OS.has_environment("H") else 900)
	# 1. the very first start, nothing skipped
	await begin(); ok(o.at == "rembe", "it begins with the studio"); await wait(4.4); await shot("1_rembe"); ok(o.at == "rembe", "the studio's logo stays until its end")
	ok(await till(func(): return o.at == "loading"), "then the painting"); await wait(1.4); await shot("2_loading"); var b0: float = o.bar.value; await wait(.4); ok(o.bar == null or o.bar.value >= b0, "the bar never goes back")
	ok(await till(func(): return o.at == "film"), "then the film"); ok(main().made and root.disable_3d, "the game is ready behind it, and rests"); await wait(3.0); await shot("3_film"); await wait(9.5); ok(o.at == "film", "all of it: %s" % o.movie.stream_position); await shot("4_film_logo")
	ok(await till(func(): return o.at == "calm"), "then the calm logo"); ok(opt().get("film") == true and int(opt().get("starts")) == 1, "it remembers that you have seen the film"); await wait(3.5); await shot("5_calm"); await wait(3.0); await shot("6_calm")
	var m := main(); ok(m.ui.page != null and not m.running, "the home screen waits"); await key(KEY_ESCAPE); await key(KEY_B); ok(o.at == "calm" and m.mode == "look", "no key reaches the game")
	await click(o.play_button.get_global_rect().get_center()); ok(await till(func(): return o.at == "home", 3.0), "Play opens the home screen"); await wait(1.2); ok(not is_instance_valid(o), "and the opening is gone"); ok(not root.disable_3d and m.process_mode == Node.PROCESS_MODE_INHERIT and m.door == null, "the village runs again"); await shot("7_home")
	# 2. the film again, from the settings
	Settings.show(m.ui, "game"); await wait(.3); await shot("8_settings"); var w: Array = m.ui.page.find_children("*", "Button", true, false).filter(func(b): return b.text == "Watch"); ok(w.size() == 1, "a Watch button"); await click(w[0].get_global_rect().get_center()); await wait(.3); ok(m.door != null and m.door.at == "film", "it plays the film")
	await key(KEY_SPACE); await wait(.1); ok(m.door != null and not m.door._skip, "a key at once does not skip it yet"); await wait(2.0); await shot("9_hint"); await key(KEY_SPACE); ok(await till(func(): return m.door == null, 3.0), "later it does"); await wait(1.0); ok(m.ui.page != null and m.process_mode == Node.PROCESS_MODE_INHERIT and not root.disable_3d, "and you are back in the settings"); await shot("10_back")
	m.new_village(); await wait(.5); ok(m.running and m.slot == 1, "a village begins"); m.save()
	# 3. a later start, everything skipped
	await close_all(); await begin(); await wait(.5); await click(Vector2(400, 300)); await key(KEY_SPACE); await wait(1.0); ok(o.at == "rembe", "nothing skips the studio"); ok(await till(func(): return o.at == "loading", 12.0), "it ends by itself"); await wait(1.2); await shot("11_second_painting")
	while o.at in ["loading", "rembe"]: await process_frame
	ok(o.at == "calm", "no film the second time"); await wait(2.6); await key(KEY_ENTER); await wait(2.0); m = main(); ok(m.slot == 1 and not is_instance_valid(o), "Enter plays, and the village is there"); ok(int(opt().starts) == 2, "the next painting comes next time")
	m.resume(); await wait(.5); ok(m.running, "and it runs")
	# 4. settings from an old version, music and sounds off
	await close_all(); var f := FileAccess.open("user://settings.json", FileAccess.WRITE); f.store_string('{"light":true,"perf":false,"chosen":true,"music":0,"sounds":0}'); f.close()
	await begin(); await wait(.3); ok(o.movie.volume == 0.0, "sounds off: a silent studio"); ok(await till(func(): return o.at == "loading", 12.0), "the studio ends by itself"); ok(await till(func(): return o.at == "film"), "an old player sees the film once, too"); await wait(2.0); ok(o.movie.volume == 0.0, "music off: a silent film"); await key(KEY_SPACE); ok(await till(func(): return o.at == "calm", 3.0), "skipped"); ok(opt().film == true and opt().light == true and int(opt().sounds) == 0, "a skipped film counts as seen, and the old settings stay")
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
