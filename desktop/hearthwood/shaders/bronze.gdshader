shader_type canvas_item;
// The bronze logo on the first page: a soft light walks slowly over the letters. light_map holds which way every spot of the metal looks.
uniform sampler2D light_map : filter_linear_mipmap;
uniform float light_x = 0.0;
void fragment() {
	vec4 c = COLOR; vec3 n = normalize(texture(light_map, UV).rgb * 2.0 - 1.0);
	vec3 l = normalize(vec3((light_x - UV.x) * 1.97, UV.y - .10, .42)); vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
	float d = max(dot(n, h), 0.0); float grain = .35 + 1.3 * dot(texture(TEXTURE, UV).rgb, vec3(.3, .59, .11));
	c.rgb *= .90 + .22 * max(dot(n, l), 0.0); c.rgb += vec3(1.0, .80, .50) * (pow(d, 26.0) * .34 + pow(d, 120.0) * .30) * grain;
	COLOR = c;
}
