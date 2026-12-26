shader_type canvas_item;
// Dark walnut glass: the village shines through it, softly blurred so the words stay easy to read.
uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float soft = 1.0;
void fragment() {
	vec4 c = COLOR;
	if (soft > .5) {
		vec3 b = vec3(0.0);
		for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) b += textureLod(screen, SCREEN_UV + vec2(float(x), float(y)) * SCREEN_PIXEL_SIZE * 5.0, 2.0).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
		b /= 16.0; b = mix(vec3(dot(b, vec3(.3, .55, .15))), b, .55) * vec3(1.0, .90, .78); // a little less colour, so green grass still looks like walnut
		float shine = dot(b, vec3(.3, .55, .15)); b *= .52 / max(.52, shine); // over white clouds the glass stays as dark as over the grass
		COLOR = vec4(mix(b, c.rgb, c.a), clamp(c.a / .5, 0.0, 1.0));
	} else COLOR.a = min(c.a * 1.42, 1.0); // light graphics: no blur, so a little darker
}
