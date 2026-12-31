extends SceneTree
# Puts every model together once, so the game does not have to: godot --headless --path . -s art/bake.gd   (after every change of a model; CHECK=1 only tells what is old)
func _initialize() -> void:
	var n := 0; var old := []; var all := {}; var check := OS.has_environment("CHECK"); var parts := maxi(1, int(OS.get_environment("PARTS"))) # PART=0..3 PARTS=4 bakes a quarter each, at the same time
	for dir in View.DIRS:
		for f in DirAccess.get_files_at("res://models/" + dir):
			if not f.ends_with(".glb"): continue
			var k: String = dir + f.get_basename(); all[k] = true; if all.size() % parts != int(OS.get_environment("PART")): continue
			var md := "grain 5 " + FileAccess.get_md5("res://models/%s.glb" % k); # raise the number when grain.gd or far.gd changes
			var inn := k.begins_with("t_"); var to := Tavern.baked(k.trim_prefix("t_")) if inn else View.baked(k) # the tavern has its own way: scenes with pieces that move
			if FileAccess.file_exists(to) and load(to).get_meta("from", "") == md: continue
			old.append(k); if check: continue
			var m: Resource = Tavern.cook(k.trim_prefix("t_")) if inn else View.cook(k); m.set_meta("from", md); DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(to.get_base_dir())); ResourceSaver.save(m, to); n += 1
	for dir in View.DIRS: for f in DirAccess.get_files_at("res://models/baked/" + dir): if f.ends_with(".res") and not all.has(dir + f.get_basename()): print("nobody needs ", dir + f)
	print("%d models, %d baked, %d old%s" % [all.size(), n, old.size() - n, "" if old.size() == n else ": %s" % [old.slice(0, 8)]]); print("ALL GOOD" if old.size() == n else "WRONG"); quit(0 if old.size() == n else 1)
