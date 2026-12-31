extends SceneTree
# Puts the two textures of grain.py into the game: godot --headless --path . -s art/grain.gd -- <folder>
func _initialize() -> void:
	var dir: String = OS.get_cmdline_user_args()[0]; var raw := FileAccess.get_file_as_bytes(dir + "/noise.raw"); var n := 64; var l: Array[Image] = []; var sheets: Array[Image] = []
	for z in n: sheets.append(Image.create_from_data(n, n, false, Image.FORMAT_RGBAH, raw.slice(z * n * n * 8, (z + 1) * n * n * 8)))
	l.append_array(sheets); var m := n
	while m > 1: # smaller and smaller copies, so nothing flickers from far away
		m /= 2; var next: Array[Image] = []
		for z in m:
			var a := sheets[z * 2].duplicate() as Image; var b := sheets[z * 2 + 1].duplicate() as Image; a.resize(m, m, Image.INTERPOLATE_BILINEAR); b.resize(m, m, Image.INTERPOLATE_BILINEAR)
			for y in m: for x in m: a.set_pixel(x, y, a.get_pixel(x, y).lerp(b.get_pixel(x, y), .5))
			next.append(a)
		l.append_array(next); sheets = next
	var t := ImageTexture3D.new(); print(t.create(Image.FORMAT_RGBAH, n, n, n, true, l)); print(ResourceSaver.save(t, "res://shaders/noise.res", ResourceSaver.FLAG_COMPRESS))
	var i := Image.create_from_data(1024, 1024, false, Image.FORMAT_RGBA8, FileAccess.get_file_as_bytes(dir + "/leaves.raw")); i.generate_mipmaps(); print(ResourceSaver.save(ImageTexture.create_from_image(i), "res://shaders/leaves.res", ResourceSaver.FLAG_COMPRESS)); quit()
