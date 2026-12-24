shader_type spatial;
render_mode cull_disabled;
// One material for everything that stands on the land. The vertex colour is the clay's colour; UV.x is how much it sways, UV.y what it is:
// 0 plain, 1 crown of leaves, 2 thin leaf, 3 grass, 4 window or lantern. 10 is added for trees and rocks, which duck down while you build.
#include "common.gdshaderinc"
uniform float duck = 0.0;
uniform float dim = 0.0; // late at night most windows go dark
instance uniform vec4 tint = vec4(1.0, 1.0, 1.0, 0.0);
varying float v_h; varying vec3 o; varying vec3 wn; varying flat float kind;
void vertex() {
	float tall = step(9.5, UV.y); kind = UV.y - tall * 10.0; o = MODEL_MATRIX[3].xyz; v_h = VERTEX.y; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); VERTEX.y *= 1.0 - tall * duck * .74;
	if (UV.x > 0.0) {
		vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float gust = sin(t * 1.3 + o.x * .9 + o.z * .7) * .6 + sin(t * 2.9 + o.x * 2.3 - o.z) * .25 + sin(t * .5 + o.x * .25) * .5; float a = UV.x * v_h * v_h * gust;
		VERTEX += (inverse(MODEL_MATRIX) * vec4(a, 0.0, a * .5, 0.0)).xyz; if (kind > .5 && kind < 1.5) VERTEX += UV.x * .10 * vec3(sin(t * 2.1 + p.y * 9.0 + p.x * 7.0), 0.0, cos(t * 1.8 + p.z * 8.0)) * smoothstep(.2, .5, v_h);
	}
}
void fragment() {
	bool leafy = kind > .5 && kind < 1.5, leaf = kind > 1.5 && kind < 2.5, grass = kind > 2.5 && kind < 3.5, lamp = kind > 3.5;
	if (grass) NORMAL = normalize((VIEW_MATRIX * vec4(0, 1, 0, 0)).xyz); else if (leaf) NORMAL = normalize((VIEW_MATRIX * vec4(.2, 1, .2, 0)).xyz); else if (!FRONT_FACING) NORMAL = -NORMAL;
	vec3 c = pow(COLOR.rgb, vec3(2.2)); float r = h1(floor(o.xz * 37.0)), r2 = h1(floor(o.xz * 53.0) + 9.0);
	if (leafy || leaf) c *= mix(vec3(.90, .97, .88), vec3(1.10, 1.03, .86), r) * mix(.93, 1.06, r2) * mix(.80, 1.13, smoothstep(-.7, .8, wn.y));
	if (grass) c = grass_tone(o.xz) * mix(.86, 1.34, smoothstep(0.0, .1, v_h)) * mix(.92, 1.08, r);
	vec3 e = vec3(0.0);
	if (lamp) { vec3 w = floor((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz * 2.6); float on = step(dim * .8, h1(w.xz + w.y * 3.1)); e = vec3(1.0, .50, .13) * mix(.10, 1.25 * on + .02, night); c = mix(c, vec3(.95, .74, .40), .5) * mix(1.0, .5, night); }
	c = mix(c, tint.rgb, tint.a); ALBEDO = c; EMISSION = e + tint.rgb * tint.a * .16; ROUGHNESS = .74; SPECULAR = .22; if (leafy) BACKLIGHT = c * .12;
}
