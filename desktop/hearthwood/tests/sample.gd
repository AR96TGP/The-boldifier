extends "res://tests/high.gd"
# Saves the small city on three levels from high.gd as a village you can open: KEEP=folder
func _shot(k: String) -> void:
	if k != "5-close": return
	var v: Village = m.v; for g in v.res: v.res[g] = minf(v.room_for(g), 40000.0) if g != "gold" else 60000.0
	v.clock = .3; var f := FileAccess.open(OS.get_environment("KEEP") + "/levels.json", FileAccess.WRITE); f.store_string(JSON.stringify(v.pack())); f.close(); print("saved")
