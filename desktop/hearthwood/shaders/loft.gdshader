shader_type spatial;
// what you walk on up there: big calm slabs, and streets on them. UV.x is the band
#include "common.gdshaderinc"
uniform sampler2D paint : filter_linear, repeat_disable, hint_default_white;
uniform sampler2D marks : filter_nearest, repeat_disable, hint_default_transparent;
uniform sampler2D lanes : filter_nearest, repeat_disable, hint_default_black;
uniform float building = 0.0; uniform int age = 1;
varying vec3 w; varying flat float band;
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; band = UV.x; }
vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + .15 + .7 * h2(i + o) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }
void fragment() {
	vec2 p = w.xz, q = clamp(p + 48.0, 0.0, 95.999); int b = int(band + .5);
	vec2 s = abs(fract(p * 2.0) - .5); float e = .5 - max(s.x, s.y), tone = h1(floor(p * 2.0)); vec3 c = mix(vec3(.36, .355, .335), mix(vec3(.60, .575, .515), vec3(.67, .645, .58), tone) * (.94 + .12 * vn(p * 9.0)), smoothstep(.0, .035, e));
	if (age > 1) c = c * vec3(1.12, 1.10, 1.08);
	vec2 at = vec2(q.x, q.y + float(b - 1) * 96.0) / vec2(96.0, 960.0); float rd = (texture(paint, at).r - .5) * 2.0 + (vn(p * 9.0) - .5) * .012;
	if (rd < .08) {
		int kind = int(texelFetch(lanes, ivec2(int(q.x), int(q.y) + b * 128), 0).r * 255.0 + .5); vec2 r = cells(p * 3.5 + vn(p * 2.0) * .25); float stone = smoothstep(.04, .13, r.y - r.x); vec3 slab = mix(vec3(.42, .43, .45), vec3(.55, .555, .56), vn(p * 2.0 + 11.0)), seam = vec3(.26);
		if (kind > 0) { vec2 g = p * 3.0; float line = floor(g.y); vec2 f2 = vec2(g.x * .62 + .5 * mod(line, 2.0), g.y), f = fract(f2); stone = smoothstep(.02, .08, min(min(f.x, 1.0 - f.x) / .62, min(f.y, 1.0 - f.y))); slab = mix(vec3(.46, .465, .47), vec3(.60, .60, .59), h1(floor(f2))); }
		if (age > 1) { slab = mix(vec3(.62, .54, .42), vec3(.76, .69, .59), clamp((slab.g - .40) * 4.5, 0.0, 1.0)); seam = vec3(.50, .41, .29); } float in_ = smoothstep(.03, -.03, rd); c = mix(c, mix(seam, slab, stone), in_); c = mix(c, age > 1 ? vec3(.70, .48, .22) : vec3(.80, .755, .67), smoothstep(.055, .035, abs(rd + .03)));
	}
	vec3 glow = vec3(0.0);
	if (building > .01) { vec2 f = min(fract(q), 1.0 - fract(q)); vec4 m = texelFetch(marks, ivec2(int(q.x), int(q.y) + b * 128), 0); c = mix(c, c * .72, (1.0 - smoothstep(.0, .028, min(f.x, f.y))) * .38 * building); c = mix(c, m.rgb * m.rgb, m.a * building * mix(.45, 1.0, smoothstep(.02, .06, min(f.x, f.y)))); glow = m.rgb * m.rgb * m.a * .10 * building; }
	c = hush(c, p); ALBEDO = c; EMISSION = glow; ROUGHNESS = .85; SPECULAR = .2;
}
