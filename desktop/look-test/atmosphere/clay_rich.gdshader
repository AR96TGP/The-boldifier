shader_type spatial;
render_mode cull_disabled;
// One material for everything that stands on the land. The vertex colour is the clay's colour; UV.x is how much it sways, UV.y what it is:
// 0 plain, 1 crown of leaves, 2 thin leaf, 3 grass, 4 window or lantern, 5 roof tile, 6 shutters: these two take the colour of the home, 7 shines all night in its own colour. 10 is added for trees and rocks, which duck down while you build.
#include "res://shaders/common.gdshaderinc"
uniform float duck = 0.0;
uniform float dim = 0.0; // late at night most windows go dark
instance uniform vec4 tint = vec4(1.0, 1.0, 1.0, 0.0);
instance uniform vec4 paint = vec4(.851, .451, .353, 0.0); // the roof, and which shutters go with it
instance uniform vec4 grow = vec4(0.0); // while a story is added: everything above x hangs y higher
varying float v_h; varying vec2 wp; varying vec3 o; varying vec3 wn; varying flat float kind; varying vec3 lp; varying vec4 part; varying flat vec4 half_; varying vec3 wpos;
uniform float rich = 1.0;
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float f3(vec3 p) { return n3(p) * .55 + n3(p * 2.1 + 5.3) * .29 + n3(p * 4.3 + 1.7) * .16; }
vec2 cell3(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 oo = vec3(float(x), float(y), float(z)); vec3 r = vec3(h3(i + oo), h3(i + oo + 17.0), h3(i + oo + 41.0)); float d = length(oo + .15 + .7 * r - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }

void vertex() {
	lp = VERTEX; part = CUSTOM0; half_ = CUSTOM1;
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
	float rough = .74, spec = .22, met = 0.0; int what = int(half_.w + .5);
	if (what > 0 && rich > .01) {
		float px = length(fwidth(lp)); float fine = 1.0 - smoothstep(.006, .022, px); // too small to see from here: leave it out, so it never flickers
		vec3 s = lp + part.w * 7.0 + o * .37, q = part.xyz; vec3 e3 = half_.xyz - abs(q); float e1 = min(min(max(e3.x, e3.y), max(e3.y, e3.z)), max(e3.x, e3.z)); // how far to the nearest edge of this part
		float h = 0.0; vec3 k = c; float foot = smoothstep(.34, .0, lp.y); float big = f3(s * 3.1);
		if (what == 1) { // plaster: laid on with a trowel, damp at the foot, a few thin cracks
			float t1 = f3(s * vec3(9.0, 13.0, 9.0)), t2 = n3(s * 46.0); h = t1 * .011 + t2 * .0022 * fine; k *= mix(.80, 1.12, t1) * mix(.96, 1.04, t2); k = mix(k, k * vec3(.93, .80, .60), smoothstep(.45, .8, big) * .55);
			float cr = abs(f3(s * 4.3 + 3.0) - .5); float crack = smoothstep(.012, .0, cr) * smoothstep(.62, .74, n3(s * 2.3)); k *= 1.0 - .16 * crack * fine; k = mix(k, k * vec3(.62, .60, .46), foot * smoothstep(.25, .7, n3(s * 8.0) * .6 + foot * .6)); rough = .95; spec = .12;
		} else if (what == 2) { // wood: long fibres, a knot now and then, worn edges
			vec3 g = vec3(q.x * 3.2, q.y * 34.0, q.z * 34.0) + part.w * 50.0; g.yz += n3(vec3(q.x * 5.0, q.yz * 9.0) + part.w * 31.0) * 3.4; float fib = n3(g) * .6 + n3(g * vec3(2.0, 2.4, 2.4)) * .4; float slit = smoothstep(.36, .22, fib);
			k *= mix(.58, 1.36, fib) * mix(.86, 1.14, part.w); k *= 1.0 - .35 * slit; h = fib * .010 - slit * .004; float worn = smoothstep(.020, .004, e1) * smoothstep(.35, .7, n3(s * 13.0)); k = mix(k, k * 1.5 + vec3(.05, .035, .02), worn * .7); k = mix(k, k * vec3(.62, .66, .55), foot * .5); rough = mix(.9, .66, fib); spec = .2;
		} else if (what == 3) { // stone: chipped, pitted, moss where it is flat and damp
			float t1 = f3(s * 15.0), pit = smoothstep(.62, .8, n3(s * 38.0)); h = t1 * .017 - pit * .004 * fine; k *= mix(.68, 1.28, t1) * mix(.88, 1.12, part.w); k *= 1.0 - .25 * pit * fine; k = mix(k, k * 1.25, smoothstep(.018, .004, e1) * .6);
			float moss = smoothstep(.50, .66, f3(s * 5.0 + 9.0) + wn.y * .10 + foot * .06); k = mix(k, vec3(.20, .30, .07) * mix(.7, 1.3, n3(s * 60.0)), moss * .72); h += moss * .006; rough = mix(.86, .97, moss); spec = .3;
		} else if (what == 4) { // tiles: each one fired a little differently, rubbed edges, lichen
			float t1 = f3(s * vec3(17.0)), t2 = n3(s * 55.0); h = t1 * .009 + t2 * .002 * fine; k *= mix(.70, 1.24, part.w) * mix(.78, 1.18, t1); k = mix(k, k * vec3(1.12, .92, .82), smoothstep(.5, .9, fract(part.w * 7.3)) * .5); k = mix(k, k * 1.35 + .02, smoothstep(.016, .003, e1) * .55 * smoothstep(.3, .6, t1));
			float lich = smoothstep(.60, .70, f3(s * 7.0 + 2.0)) * smoothstep(.45, .6, n3(lp * 2.2 + o)); k = mix(k, vec3(.40, .42, .20) * mix(.7, 1.25, t2), lich * .55); rough = mix(.62, .9, t1); spec = .32;
		} else if (what == 5) { float st = n3(vec3(q.x * 7.0, q.y * 60.0, q.z * 60.0) + part.w * 40.0); h = st * .010; k *= mix(.62, 1.32, st) * mix(.88, 1.1, part.w); rough = .95; spec = .1; // straw
		} else if (what == 6) { // leaves: a crown is many small leaves, light on top and dark in between
			vec3 ls = s + (vec3(n3(s * 9.0), n3(s * 9.0 + 5.0), n3(s * 9.0 + 11.0)) - .5) * .10; vec2 l = cell3(ls * 21.0); float in_ = 1.0 - smoothstep(.12, .85, l.x), tuft = f3(s * 6.5 + 4.0); h = in_ * .020 * fine + tuft * .075; k *= mix(.70, 1.22, in_) * mix(.62, 1.34, smoothstep(.28, .70, tuft)) * mix(.9, 1.1, big); k = mix(k, k * vec3(1.40, 1.14, .55), smoothstep(.55, .85, n3(s * 4.0 + 8.0) * .6 + in_ * .35) * .45); rough = .8; spec = .14;
		} else if (what == 7) { float t1 = f3(s * 22.0); h = t1 * .003; k *= mix(.75, 1.15, t1); met = .75; rough = mix(.32, .6, t1); spec = .5;
		} else { float t1 = f3(s * 21.0), t2 = n3(s * 60.0); h = t1 * .022 + t2 * .004 * fine; k *= mix(.55, 1.3, t1); rough = .97; spec = .1; }
		c = mix(c, k, rich);
		vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX); vec3 r1 = cross(dy, NORMAL), r2 = cross(NORMAL, dx); float det = dot(dx, r1); vec3 slope = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); float lim = abs(det); vec3 nn = lim * NORMAL - clamp(slope * rich, vec3(-lim), vec3(lim)) * .9; if (lim > 1e-12) NORMAL = normalize(nn);
	}
	c = hush(mix(c, tint.rgb, tint.a), wp); ALBEDO = c; EMISSION = e + tint.rgb * tint.a * .16; ROUGHNESS = rough; SPECULAR = spec; METALLIC = met; if (leafy) BACKLIGHT = c * .22;
}
