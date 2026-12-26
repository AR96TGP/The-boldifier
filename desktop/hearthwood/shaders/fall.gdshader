shader_type spatial;
render_mode cull_disabled, depth_draw_opaque;
#include "common.gdshaderinc"
// The little waterfall of a spring (UV.y runs down), and the foam where it lands (UV.x above 1)
varying vec2 u;
void vertex() { u = UV; }
void fragment() {
	vec3 c = mix(vec3(.42, .72, .80), vec3(.93, .98, .98), .5); float a = .92;
	if (u.x < 1.5) { float s = vn(vec2(u.x * 9.0, u.y * 5.0 - t * 5.5)) * .6 + vn(vec2(u.x * 22.0, u.y * 9.0 - t * 8.0)) * .4; c = mix(vec3(.36, .68, .78), vec3(.96, 1.0, 1.0), smoothstep(.3, .62, s)); a = .93 * smoothstep(0.0, .14, u.x) * smoothstep(1.0, .86, u.x); }
	else { vec2 p = u - vec2(3.0, 1.0); float r = length(p); float ring = sin(r * 26.0 - t * 7.0 + vn(p * 7.0) * 3.0); c = vec3(.95, 1.0, 1.0); a = smoothstep(1.0, .55, r) * smoothstep(-.1, .8, ring + (1.0 - r) * 1.1) * .8; }
	c *= mix(vec3(1.0), vec3(.26, .36, .62), night); ALBEDO = c * .6; EMISSION = c * .35; ROUGHNESS = .4; ALPHA = a;
}
