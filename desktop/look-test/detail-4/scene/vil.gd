extends "res://atmo/scene.gd"
# AT=x,z,size,yaw,tilt;... CLOCK SHOTS TIME
func go() -> void:
	await village(); var w: View = m.view; m.set_process(false); root.msaa_3d = Viewport.MSAA_4X; v.clock = float(OS.get_environment("CLOCK")) if OS.has_environment("CLOCK") else .3; if OS.has_environment("RICH"): w.clay.set_shader_parameter("rich", float(OS.get_environment("RICH")))
	for i in 30: w._sky(.3)
	var n := 0
	for q in OS.get_environment("AT").split(";"):
		var a := Array(q.split_floats(",")); w.jump(c + Vector3(a[0], 0, a[1]), a[2]); w.yaw = a[3]; w.yaw_to = a[3]; w.tilt = a[4]; w.tilt_to = a[4]; w.size = a[2]; w.at = w.goto; w._lamp_wait = 0; w.frame(.001, 0); await shot("v%d" % n); print("tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)); n += 1
	quit()
