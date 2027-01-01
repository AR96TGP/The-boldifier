shader_type spatial;
render_mode cull_disabled;
// One material for everything that stands on the land. The vertex colour is the clay's colour; UV.x is how much it sways, UV.y what it is:
// 0 plain, 1 crown of leaves, 2 thin leaf, 3 grass, 4 window or lantern, 5 roof tile, 6 shutters: these two take the colour of the home, 7 shines all night in its own colour, 8 leaded glass. 10 is added for trees and rocks, which duck down while you build.
// CUSTOM0 and CUSTOM1 come from scripts/grain.gd: where you are in this beam, tile or stone (along, across, through) and its own number; how big it is and what it is made of.
#include "common.gdshaderinc"
uniform sampler3D noise : filter_linear_mipmap, repeat_enable; // r: soft noise, g: noise in three sizes, b: fine, a: wide
uniform sampler2D carpet : filter_linear_mipmap_anisotropic, repeat_enable; // leaves that hang over each other. r: height, g: every leaf its own tone, b: the middle rib
uniform float rich = 1.0; // 0: plain clay, for the light graphics
uniform float near = 0.0; // inside the tavern everything is seen from close by: finer grain, and no moss
uniform float duck = 0.0;
uniform float dim = 0.0; // late at night most windows go dark
instance uniform vec4 tint = vec4(1.0, 1.0, 1.0, 0.0);
instance uniform vec4 paint = vec4(.851, .451, .353, 0.0); // the roof, and which shutters go with it
instance uniform vec4 grow = vec4(0.0); // while a story is added: everything above x hangs y higher
varying float v_h; varying vec2 wp; varying vec3 o; varying vec3 wn; varying flat float kind; varying vec3 lp; varying vec3 ln; varying vec4 part; varying flat vec4 size;
float n3(vec3 p) { return texture(noise, p / 16.0).r; }
float f3(vec3 p) { return texture(noise, p / 8.0).g; }
void vertex() {
	lp = VERTEX; ln = NORMAL; part = CUSTOM0; size = CUSTOM1;
	float tall = step(9.5, UV.y); kind = UV.y - tall * 10.0; o = MODEL_MATRIX[3].xyz; v_h = VERTEX.y; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); VERTEX.y *= 1.0 - tall * duck * .74;
	if (focus.w > 0.0 && VERTEX.y > .5) VERTEX.y = .5 + (VERTEX.y - .5) * mix(1.0, .2, focus.w * smoothstep(focus.z * .62, focus.z * .9, distance(o.xz, focus.xy))); // tall neighbours sink while you join
	 if (grow.y > 0.0 && VERTEX.y > grow.x) VERTEX.y += grow.y;
	if (bump.w > 0.0 && UV.x > .0005) { // grass, flowers and trees shake when something lands
		vec3 b = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec2 to = b.xz - bump.xy; float d = length(to); float k = bump.w * exp(-d * .8 - bump.z * 4.2) * sin(bump.z * 32.0 - d * 6.0); VERTEX += (inverse(MODEL_MATRIX) * vec4(normalize(to + .001).x * k, k * .25, normalize(to + .001).y * k, 0.0)).xyz * min(v_h, .7) * .55;
	}
	if (UV.x > .0005) {
		vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float gust = sin(t * 1.3 + o.x * .9 + o.z * .7) * .6 + sin(t * 2.9 + o.x * 2.3 - o.z) * .25 + sin(t * .5 + o.x * .25) * .5; float a = UV.x * v_h * v_h * gust;
		VERTEX += (inverse(MODEL_MATRIX) * vec4(a, 0.0, a * .5, 0.0)).xyz; if (kind > .5 && kind < 1.5) VERTEX += UV.x * .10 * vec3(sin(t * 2.1 + p.y * 9.0 + p.x * 7.0), 0.0, cos(t * 1.8 + p.z * 8.0)) * smoothstep(.2, .5, v_h);
	}
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}
void fragment() {
	bool leafy = kind > .5 && kind < 1.5, leaf = kind > 1.5 && kind < 2.5, grass = kind > 2.5 && kind < 3.5, lamp = kind > 3.5 && kind < 4.5;
	if (grass) NORMAL = normalize((VIEW_MATRIX * vec4(0, 1, 0, 0)).xyz); else if (leaf) NORMAL = normalize((VIEW_MATRIX * vec4(.2, 1, .2, 0)).xyz); else if (!FRONT_FACING) NORMAL = -NORMAL;
	vec3 c = pow(clamp(COLOR.rgb, 0.0, 1.0), vec3(2.2)); /* at the rim of a tiny triangle a real graphics card reads a colour a little outside of it, below zero, and a power of that is no number: one such pixel glows as a big white blob */ float r = h1(floor(o.xz * 37.0)), r2 = h1(floor(o.xz * 53.0) + 9.0);
	if (kind > 4.5 && kind < 5.5) c = pow(paint.rgb, vec3(2.2)) * mix(1.0, dot(c, vec3(.3, .6, .1)) / .324, .62); else if (kind > 5.5 && kind < 6.5) c = paint.a < .5 ? vec3(.115, .378, .367) : (paint.a < 1.5 ? vec3(.62, .13, .10) : vec3(.72, .42, .09));
	if (leafy || leaf) c *= mix(vec3(.90, .97, .88), vec3(1.10, 1.03, .86), r) * mix(.93, 1.06, r2) * mix(.80, 1.13, smoothstep(-.7, .8, wn.y));
	if (grass) c = grass_tone(o.xz) * mix(.86, 1.34, smoothstep(0.0, .1, v_h)) * mix(.92, 1.08, r);
	vec3 e = vec3(0.0);
	if (lamp) { vec3 w = floor((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz * 2.6); float on = step(dim * .8, h1(w.xz + w.y * 3.1)); e = vec3(1.0, .50, .13) * mix(.10, 1.25 * on + .02, night); c = mix(c, vec3(.95, .74, .40), .5) * mix(1.0, .5, night); }
	if (kind > 6.5 && kind < 7.5) { e = c * mix(.10, 1.15, night); c *= mix(1.0, .35, night); }
	bool stained = kind > 7.5 && kind < 8.5; if (stained) { vec3 w = floor((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz * 2.6); float on = step(dim * .8, h1(w.xz + w.y * 3.1)); e = (vec3(1.0, .47, .11) * 1.05 + c * .6) * (on + .03) * night; } // small panes: dark by day, lit from inside at night
	float rough = stained ? .28 : .74, spec = stained ? .5 : .22, met = 0.0; int what = int(size.w + .5);
	if (what > 0 && rich > .01) {
		float zoom = near > 0.0 ? near : 1.0; vec3 q = part.xyz * zoom, s = lp * zoom + part.w * 7.0 + o * .37, e3 = size.xyz * zoom - abs(q); float e1 = min(min(max(e3.x, e3.y), max(e3.y, e3.z)), max(e3.x, e3.z)); // how far to the nearest edge of this part
		float px = length(fwidth(lp)) * zoom, fine = 1.0 - smoothstep(.006, .022, px), h = 0.0, foot = near > 0.0 ? 0.0 : smoothstep(.34, .0, lp.y); vec3 k = c; e1 += px * .4;
		if (what == 1) { // plaster: laid on with a trowel, damp at the foot, a few thin cracks
			float a = f3(s * vec3(9.0, 13.0, 9.0)), b = n3(s * 46.0), big = f3(s * 3.1); h = a * .012 + b * .0022 * fine; k *= mix(.82, 1.12, a) * mix(.96, 1.04, b); k = mix(k * vec3(1.06, 1.01, .90), k * vec3(.96, .82, .60), smoothstep(.42, .8, big) * .5);
			float crack = smoothstep(.012, .0, abs(f3(s * 4.3 + 3.0) - .5)) * smoothstep(.62, .74, n3(s * 2.3)); k *= 1.0 - .18 * crack * fine; k = mix(k, k * vec3(.62, .60, .46), foot * smoothstep(.25, .7, n3(s * 8.0) * .6 + foot * .6)); rough = .95; spec = .12;
		} else if (what == 2) { // wood: long fibres, a knot now and then, worn edges
			vec3 g = vec3(q.x * 3.2, q.y * 34.0, q.z * 34.0) + part.w * 50.0; g.yz += n3(vec3(q.x * 5.0, q.yz * 9.0) + part.w * 31.0) * 3.4; float fib = n3(g) * .6 + n3(g * vec3(2.0, 2.4, 2.4)) * .4, slit = smoothstep(.36, .22, fib);
			k *= mix(.62, 1.34, fib) * mix(.86, 1.14, part.w); k *= 1.0 - .35 * slit; h = fib * .010 - slit * .004; k = mix(k, k * 1.45 + vec3(.04, .028, .016), smoothstep(.020, .004, e1) * smoothstep(.35, .7, n3(s * 13.0)) * .6); k = mix(k, k * vec3(.62, .66, .55), foot * .4); rough = mix(.9, .66, fib); spec = .2;
		} else if (what == 3) { // stone: chipped, pitted, moss where it is flat and damp
			float a = f3(s * 15.0), pit = smoothstep(.62, .8, n3(s * 38.0)); h = a * .017 - pit * .004 * fine; k *= mix(.70, 1.27, a) * mix(.86, 1.14, part.w); k *= 1.0 - .25 * pit * fine; k = mix(k, k * 1.25, smoothstep(.018, .004, e1) * .6);
			float moss = near > 0.0 ? 0.0 : smoothstep(.50, .66, f3(s * 5.0 + 9.0) + wn.y * .10 + foot * .06); k = mix(k, vec3(.20, .30, .07) * mix(.7, 1.3, n3(s * 60.0)), moss * .50); h += moss * .006; rough = mix(.86, .97, moss); spec = .3;
		} else if (what == 4) { // tiles and bricks: each one fired a little differently, rubbed edges, lichen
			float a = f3(s * 17.0), b = n3(s * 55.0); h = a * .006 + b * .0015 * fine; k *= mix(.78, 1.20, part.w) * mix(.87, 1.12, a); k = mix(k, k * vec3(1.12, .92, .82), smoothstep(.5, .9, fract(part.w * 7.3)) * .5); k = mix(k, k * 1.32 + .015, smoothstep(.014, .003, e1) * .5 * smoothstep(.3, .6, a));
			k = mix(k, vec3(.40, .42, .20) * mix(.7, 1.25, b), smoothstep(.60, .70, f3(s * 7.0 + 2.0)) * smoothstep(.45, .6, n3(lp * 2.2 + o)) * (near > 0.0 ? 0.0 : .5)); rough = mix(.62, .9, a); spec = .32;
		} else if (what == 5) { float a = n3(vec3(q.x * 7.0, q.y * 60.0, q.z * 60.0) + part.w * 40.0); h = a * .010; k *= mix(.62, 1.32, a) * mix(.88, 1.1, part.w); rough = .95; spec = .1; // straw
		} else if (what == 6) { // leaves: a carpet of small ones on every bush and crown, a rib on a single leaf
			if (size.x < .055 || near > 0.0) { k *= mix(.78, 1.18, part.w) * (1.0 + .22 * smoothstep(.006, .0, abs(q.y))); rough = .7; }
			else { vec3 w = pow(abs(ln), vec3(5.0)); w /= w.x + w.y + w.z; vec3 u = lp * 1.9; vec3 l = texture(carpet, vec2(u.z, -u.y) + part.w).rgb * w.x + texture(carpet, vec2(u.x, -u.y) + part.w + .3).rgb * w.z + texture(carpet, u.xz + .6).rgb * w.y;
				float a = f3(s * 3.4 + 4.0); h = l.r * .020 * mix(.4, 1.0, fine); k *= mix(.40, 1.26, smoothstep(.18, .95, l.r)) * mix(.84, 1.17, l.g) * (1.0 + .18 * l.b * fine) * mix(.86, 1.12, a); k = mix(k, k * vec3(1.20, 1.03, .70), smoothstep(.70, 1.0, l.g) * .8); rough = .8; spec = .14; }
		} else if (what == 7) { float a = f3(s * 22.0); h = a * .003; k *= mix(.75, 1.15, a); met = mix(.7, .26, smoothstep(.28, .55, c.r)) * (near > 0.0 ? .4 : 1.0); k *= mix(vec3(1.0), vec3(1.10, 1.02, .92), smoothstep(.28, .55, c.r)); rough = mix(.32, .6, a); spec = .5; k = mix(k, k * 1.4, smoothstep(.008, .001, e1) * .5); // metal
		} else if (what == 8) { float a = f3(s * 21.0), b = n3(s * 60.0); h = a * .022 + b * .004 * fine; k *= mix(.55, 1.3, a); rough = .97; spec = .1; // earth
		} else if (what == 9) { // cut stone: tooled flat, soft clouds, rubbed edges
			float a = f3(s * 11.0), b = n3(vec3(q.x * 9.0, q.y * 70.0, q.z * 70.0) + part.w * 30.0); h = a * .008 + b * .0024 * fine; k *= mix(.80, 1.16, a) * mix(.92, 1.07, part.w) * mix(.95, 1.04, b); k = mix(k, k * 1.18, smoothstep(.014, .003, e1) * .5); k = mix(k, k * vec3(.72, .76, .62), foot * smoothstep(.4, .7, f3(s * 6.0)) * .6); rough = .84; spec = .25;
		} else if (what == 10) { float a = n3(s * vec3(150.0, 40.0, 150.0)), b = f3(s * 8.0); h = b * .010 + a * .002 * fine; k *= mix(.86, 1.10, b) * mix(.92, 1.07, a); rough = .95; spec = .08; // cloth
		} else if (what == 11) { float a = f3(s * 3.0), b = abs(f3(s * 5.0 + a * 3.0) - .5); k *= mix(.93, 1.05, a); k = mix(k, k * vec3(.70, .72, .78), smoothstep(.035, .0, b) * .55); h = a * .002; rough = .34; spec = .5; k = mix(k, k * 1.08, smoothstep(.012, .002, e1) * .5); // marble
		} else if (what == 12) { // the bark of a tree that is one skin: the grooves run along every branch, q is the place measured from its middle
			vec3 g = q * 95.0 + lp * 13.0 + 40.0; float w = n3(lp * 26.0 + 9.0), a = abs(n3(g + w * 1.4) * 2.0 - 1.0), b = abs(n3(g * 2.1 + 7.0 + w) * 2.0 - 1.0), y = smoothstep(.02, .55, a) * .74 + smoothstep(.0, .6, b) * .26; float calm = 1.0 - smoothstep(.008, .03, px); k *= mix(1.0, mix(.40, 1.36, y), mix(.45, 1.0, calm)) * mix(.86, 1.14, n3(lp * 17.0)); h = y * .0042 * calm; rough = .92; spec = .12;
		} else if (what == 13) { // needles: combed outwards and down
			float ra = length(lp.xz), an = atan(lp.x, lp.z), a = n3(vec3(an * 34.0, ra * 13.0 - lp.y * 9.0, lp.y * 9.0)), b = n3(vec3(an * 78.0, ra * 26.0 - lp.y * 20.0, lp.y * 14.0 + 5.0)), y = a * .6 + b * .4; float calm = 1.0 - smoothstep(.010, .034, px); h = y * .005 * calm; k *= mix(1.0, mix(.50, 1.42, smoothstep(.2, .8, y)), mix(.45, 1.0, calm)) * mix(.86, 1.12, f3(s * 4.0)); rough = .85; spec = .12;
		} else if (what == 14) { // birch: white paper with short dark lines round the trunk, dark and cracked at the foot
			float a = n3(vec3(q.x * 60.0, lp.y * 95.0, q.z * 60.0)), b = n3(vec3(q.x * 26.0 + 9.0, lp.y * 30.0, q.z * 26.0)), m = smoothstep(.66, .74, a) * .75 + smoothstep(.80, .86, b) * .7, f = smoothstep(.16, .02, lp.y + (b - .5) * .12); k *= mix(.88, 1.08, n3(lp * 21.0)); k = mix(k, vec3(.055, .045, .040), clamp(m + f * .8, 0.0, .88)); h = -m * .003; rough = .8; spec = .2; }
		c = mix(c, k, rich); h /= zoom; vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX), r1 = cross(dy, NORMAL), r2_ = cross(NORMAL, dx); float det = dot(dx, r1), lim = what == 6 ? .28 : .5, sx = lim * length(dx), sy = lim * length(dy);
		if (abs(det) > 1e-12) NORMAL = normalize(abs(det) * NORMAL - sign(det) * rich * (clamp(dFdx(h), -sx, sx) * r1 + clamp(dFdy(h), -sy, sy) * r2_));
	}
	if (!(dot(NORMAL, NORMAL) > .25)) NORMAL = VIEW; // never let a pixel through that is no number
	c = hush(mix(c, tint.rgb, tint.a), wp); if (!(c.r + c.g + c.b >= 0.0)) c = vec3(.15, .12, .10); c = clamp(c, 0.0, 4.0); ALBEDO = c; EMISSION = e + tint.rgb * tint.a * .16; ROUGHNESS = rough; SPECULAR = spec; METALLIC = met; if (leafy) BACKLIGHT = c * .12;
}
