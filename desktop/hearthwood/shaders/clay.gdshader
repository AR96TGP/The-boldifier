shader_type spatial;
render_mode cull_disabled;
// One material for everything that stands on the land. The vertex colour is the clay's colour; UV.x is how much it sways, UV.y what it is:
// 0 plain, 1 crown of leaves, 2 thin leaf, 3 grass, 4 window or lantern, 5 roof tile, 6 shutters: these two take the colour of the home, 7 shines all night in its own colour. 10 is added for trees and rocks, which duck down while you build.
#include "common.gdshaderinc"
uniform float duck = 0.0;
uniform float dim = 0.0; // late at night most windows go dark
instance uniform vec4 tint = vec4(1.0, 1.0, 1.0, 0.0);
instance uniform vec4 paint = vec4(.851, .451, .353, 0.0); // the roof, and which shutters go with it
instance uniform vec4 grow = vec4(0.0); // while a story is added: everything above x hangs y higher
varying float v_h; varying vec2 wp; varying vec3 o; varying vec3 wn; varying flat float kind;
void vertex() {
	float tall = step(9.5, UV.y); kind = UV.y - tall * 10.0; o = MODEL_MATRIX[3].xyz; v_h = VERTEX.y; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); VERTEX.y *= 1.0 - tall * duck * .74;
	if (focus.w > 0.0 && VERTEX.y > .5) VERTEX.y = .5 + (VERTEX.y - .5) * mix(1.0, .2, focus.w * smoothstep(focus.z * .62, focus.z * .9, distance(o.xz, focus.xy))); // tall neighbours sink while you join
	 if (grow.y > 0.0 && VERTEX.y > grow.x) VERTEX.y += grow.y;
	if (bump.w > 0.0 && UV.x > 0.0) { // grass, flowers and trees shake when something lands
		vec3 b = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec2 to = b.xz - bump.xy; float d = length(to); float k = bump.w * exp(-d * .8 - bump.z * 4.2) * sin(bump.z * 32.0 - d * 6.0); VERTEX += (inverse(MODEL_MATRIX) * vec4(normalize(to + .001).x * k, k * .25, normalize(to + .001).y * k, 0.0)).xyz * min(v_h, .7) * .55;
	}
	if (UV.x > 0.0) {
		vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float gust = sin(t * 1.3 + o.x * .9 + o.z * .7) * .6 + sin(t * 2.9 + o.x * 2.3 - o.z) * .25 + sin(t * .5 + o.x * .25) * .5; float a = UV.x * v_h * v_h * gust;
		VERTEX += (inverse(MODEL_MATRIX) * vec4(a, 0.0, a * .5, 0.0)).xyz; if (kind > .5 && kind < 1.5) VERTEX += UV.x * .10 * vec3(sin(t * 2.1 + p.y * 9.0 + p.x * 7.0), 0.0, cos(t * 1.8 + p.z * 8.0)) * smoothstep(.2, .5, v_h);
	}
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}
void fragment() {
	bool leafy = kind > .5 && kind < 1.5, leaf = kind > 1.5 && kind < 2.5, grass = kind > 2.5 && kind < 3.5, lamp = kind > 3.5 && kind < 4.5;
	if (grass) NORMAL = normalize((VIEW_MATRIX * vec4(0, 1, 0, 0)).xyz); else if (leaf) NORMAL = normalize((VIEW_MATRIX * vec4(.2, 1, .2, 0)).xyz); else if (!FRONT_FACING) NORMAL = -NORMAL;
	vec3 c = pow(COLOR.rgb, vec3(2.2)); float r = h1(floor(o.xz * 37.0)), r2 = h1(floor(o.xz * 53.0) + 9.0);
	if (kind > 4.5 && kind < 5.5) c = pow(paint.rgb, vec3(2.2)) * mix(1.0, dot(c, vec3(.3, .6, .1)) / .324, .62); else if (kind > 5.5 && kind < 6.5) c = paint.a < .5 ? vec3(.115, .378, .367) : (paint.a < 1.5 ? vec3(.62, .13, .10) : vec3(.72, .42, .09));
	if (leafy || leaf) c *= mix(vec3(.90, .97, .88), vec3(1.10, 1.03, .86), r) * mix(.93, 1.06, r2) * mix(.80, 1.13, smoothstep(-.7, .8, wn.y));
	if (grass) c = grass_tone(o.xz) * mix(.86, 1.34, smoothstep(0.0, .1, v_h)) * mix(.92, 1.08, r);
	vec3 e = vec3(0.0);
	if (lamp) { vec3 w = floor((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz * 2.6); float on = step(dim * .8, h1(w.xz + w.y * 3.1)); e = vec3(1.0, .50, .13) * mix(.10, 1.25 * on + .02, night); c = mix(c, vec3(.95, .74, .40), .5) * mix(1.0, .5, night); }
	if (kind > 6.5 && kind < 7.5) { e = c * mix(.10, 1.15, night); c *= mix(1.0, .35, night); }
	c = hush(mix(c, tint.rgb, tint.a), wp); ALBEDO = c; EMISSION = e + tint.rgb * tint.a * .16; ROUGHNESS = .74; SPECULAR = .22; if (leafy) BACKLIGHT = c * .12;
}
