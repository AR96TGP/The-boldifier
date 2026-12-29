extends SceneTree
# music changes with the place, the riser comes before the reward, and nothing is left hanging
var bad := 0
func say(c: bool, t: String) -> void: print("fine: " if c else "WRONG: ", t); bad += int(not c)
func _initialize() -> void:
	var m: Node = load("res://main.tscn").instantiate(); root.add_child(m); for i in 60: await process_frame
	var s: Sound = m.sound; say(s.at == "title" and s._last == "music_title", "start page plays the opening theme: %s %s" % [s.at, s._last])
	m.new_village(); m.running = true; for i in 30 * 15: await process_frame
	say(s.at == "village" and s._last in ["music_morning", "music_afternoon", "music_evening"], "in the village: " + s._last)
	s.log.clear(); var hit := []; s.rise("rank", func(): hit.append(1)); await process_frame; say(s.log == ["riser"] and hit.is_empty(), "first the riser"); for i in 70: await process_frame
	say("rank" in s.log and hit.size() == 1, "then the fanfare and the news"); say(s._song.volume_linear < .2, "the music steps back: %.2f" % s._song.volume_linear)
	m.v.clock = .70; m.v.feast = {"on": true, "kind": "dance", "x": 24, "y": 24}; var v0 = m.v
	for i in 30 * 5: s.frame(1 / 30.0, v0, m.view, false)
	say(s.at == "feast" and s._last == "music_feast", "a festival has its own music: " + s._last); m.v.feast = {}
	for i in 30 * 5: s.frame(1 / 30.0, v0, m.view, true, "tavern")
	say(s._last == "music_tavern" and s._loops.tavern.playing and not s._loops.birds.playing, "in the tavern: " + s._last); s._song.stop(); s._last = ""
	for i in 30 * 14: s.frame(1 / 30.0, v0, m.view, false)
	say(s._last == "music_evening" and not s._loops.tavern.playing, "back outside, before dusk: " + s._last)
	for k in ["house", "veg", "fishing", "lumber", "well", "barn", "market", "tavern", "garden"]: s.log.clear(); s._later.clear(); s._said.clear(); s.voice({"type": k}); for i in 20: s.frame(.05, v0, m.view, false)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit()
