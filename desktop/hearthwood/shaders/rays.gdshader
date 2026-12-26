shader_type canvas_item;
render_mode blend_add, unshaded;
// Golden light that turns slowly behind something new
uniform float strength = 1.0; uniform vec4 tone : source_color = vec4(1.0, .80, .42, 1.0);
void fragment() {
	vec2 p = UV - .5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
	float rays = pow(.5 + .5 * cos(a * 11.0 + TIME * .35), 4.0) * .55 + pow(.5 + .5 * cos(a * 7.0 - TIME * .22), 6.0) * .6;
	float fall = pow(clamp(1.0 - r, 0.0, 1.0), 1.5); float glow = pow(clamp(1.0 - r, 0.0, 1.0), 2.6) * .75;
	COLOR = vec4(tone.rgb, (rays * fall + glow) * strength * COLOR.a);
}
