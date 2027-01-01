extends SceneTree
# how many roof patches have no tiles, for random shapes
func _initialize() -> void:
	await process_frame; var r := RandomNumberGenerator.new(); r.seed = 5; var bad := {"flat": [0, 0, 0], "pointed": [0, 0, 0]}; var show := []
	for i in 250:
		var d := {}; for j in r.randi_range(1, 4): var w := r.randi_range(1, 7); var h := r.randi_range(1, 7); var x := r.randi_range(0, 6); var y := r.randi_range(0, 6); for a in w: for b in h: d[Vector2i(x + a, y + b)] = true
		if not Blocks.one_piece(d.keys()): continue
		var m := Mason.new(); m.seed = i; Mason.plain = 0; m.roof(d, 1.0, Vector3.ZERO); var k := "pointed" if Blocks.flat(d.keys()).is_empty() else "flat"; bad[k][0] += 1; bad[k][1] += int(Mason.plain > 0); bad[k][2] += Mason.plain
	print(Mason.join, " [houses, houses with bare patches, patches] ", bad); quit()
