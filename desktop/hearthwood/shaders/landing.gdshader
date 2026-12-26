shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled, shadows_disabled;
// where a decoration will land: its shape on the ground, and the small grid around it, which fades away
uniform vec2 half_box = vec2(.2); uniform vec4 colour : source_color = vec4(.6, 1., .4, 1.); uniform vec2 middle; varying vec2 p;
void vertex() { p = VERTEX.xz; }
void fragment() {
	vec2 d = abs(p) - half_box + .06; float box = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .06; float w = fwidth(p.x) * 1.2;
	float inside = 1. - smoothstep(-w, w, box); float edge = 1. - smoothstep(.018, .018 + w, abs(box));
	vec2 g = p + middle; vec2 small = abs(fract(g * 4. - .5) - .5) / 4.; vec2 big = abs(fract(g - .5) - .5);
	float lines = (1. - smoothstep(.004, .004 + w, min(small.x, small.y))) * .22 + (1. - smoothstep(.010, .010 + w, min(big.x, big.y))) * .40;
	float fade = 1. - smoothstep(.5, 1.6, length(p));
	ALBEDO = mix(vec3(1., .97, .86), colour.rgb, clamp(inside + edge, 0., 1.)); ALPHA = clamp(max(lines * fade, inside * .55 + edge * .45), 0., 1.);
}
