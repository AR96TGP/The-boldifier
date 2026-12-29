class_name Enamel
extends StyleBox
# A painted button: the two ends keep their shape, only the middle gets longer. Sharp at every size.
var tex: Texture2D; var tint := Color.WHITE; var down := 0.0
static func of(k: String, t := Color.WHITE, d := 0.0, side := 26.0, high := 10.0) -> Enamel:
	var e := Enamel.new(); e.tex = load("res://ui/%s.png" % k); e.tint = t; e.down = d; e.content_margin_left = side; e.content_margin_right = side; e.content_margin_top = high + d; e.content_margin_bottom = high + 1 - d; return e
func _draw(to: RID, r: Rect2) -> void:
	r.position.y += down; var s := tex.get_size(); var cap := s.y * .5; var w := minf(cap * r.size.y / s.y, r.size.x * .5); var t := tex.get_rid(); var h := r.size.y; var p := r.position
	RenderingServer.canvas_item_add_texture_rect_region(to, Rect2(p, Vector2(w, h)), t, Rect2(0, 0, cap, s.y), tint)
	RenderingServer.canvas_item_add_texture_rect_region(to, Rect2(p + Vector2(w, 0), Vector2(r.size.x - w * 2, h)), t, Rect2(cap, 0, s.x - cap * 2, s.y), tint)
	RenderingServer.canvas_item_add_texture_rect_region(to, Rect2(p + Vector2(r.size.x - w, 0), Vector2(w, h)), t, Rect2(s.x - cap, 0, cap, s.y), tint)
