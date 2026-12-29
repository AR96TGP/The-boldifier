shader_type canvas_item;
// Soft edges for photographs: sharp in the middle, dreamy at the top and the bottom, a little darker in the corners.
uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float soft = 1.0;
void fragment() {
	float far = smoothstep(.17, .5, abs(SCREEN_UV.y - .52)) * soft; vec3 c = vec3(0.0); float w = 0.0;
	for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float k = 1.0 / (1.0 + float(x * x + y * y)); c += textureLod(screen, SCREEN_UV + vec2(float(x), float(y)) * SCREEN_PIXEL_SIZE * 3.2 * far, far * 2.2).rgb * k; w += k; }
	c /= w; float corner = length((SCREEN_UV - .5) * vec2(1.15, 1.0)); COLOR = vec4(c * mix(1.0, 1.0 - .42 * smoothstep(.42, .85, corner), soft), 1.0);
}
