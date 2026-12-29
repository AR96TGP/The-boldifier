extends "res://tests/high.gd"
# The city of the tests in marble: pictures.  SHOTS=folder
func go() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1); var v := city(); rich(v); v.clock = .42; m._show(v); m.slot = 0; m.resume(); await wait(4); m.ui.reveal.clear(); m.ui.visible = false; m.set_speed(0)
	var h := v.the("hall"); m.view.jump(View.middle(h), 7.0); await wait(20); await _shot("1-palace"); m.view.zoom = 14.0; await wait(20); await _shot("2-town")
	m.view.yaw_to = 1.2; m.view.zoom = 9.0; await wait(25); await _shot("3-other"); print("ALL GOOD"); quit()
