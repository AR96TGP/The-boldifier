shader_type spatial;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D paint : filter_linear, repeat_disable, hint_default_white; // distance to the nearest road
uniform sampler2D marks : filter_nearest, repeat_disable, hint_default_transparent; // colours on tiles while building
uniform sampler2D lanes : filter_nearest, repeat_disable, hint_default_black; // 0 path, 1 main street, 2 paved square
uniform sampler2D owned : filter_nearest, repeat_disable, hint_default_black; // which of the 16 pieces of land are yours
uniform float building = 0.0;
uniform vec2 royal_at = vec2(0.0); uniform float royal_far = 0.0; uniform int age = 0; // the streets of a kingdom, as far as the change has come
uniform sampler2D canal : filter_nearest, repeat_disable, hint_default_black; // r: 1 a canal, 0.5 where it opens into a river
varying vec3 w; varying float dug;
float cut(ivec2 q) { return min(q.x, q.y) < 0 || max(q.x, q.y) > 95 ? 0.0 : texelFetch(canal, q, 0).r; }
float mouth(vec2 p) { // the river bank gives way where a canal comes in
	vec2 q = p + 48.0, f = fract(q); ivec2 i = ivec2(floor(q)); float me = cut(i), k = 0.0; if (me < .2) return 0.0;
	for (int j = 0; j < 4; j++) { ivec2 s = j == 0 ? ivec2(1, 0) : (j == 1 ? ivec2(-1, 0) : (j == 2 ? ivec2(0, 1) : ivec2(0, -1))); float o = cut(i + s); if (o < .2 || (o > .9) == (me > .9)) continue;
		float along = s.x != 0 ? (s.x > 0 ? 1.0 - f.x : f.x) : (s.y > 0 ? 1.0 - f.y : f.y), side = abs((s.x != 0 ? f.y : f.x) - .5); k = max(k, (me > .9 ? step(along, .2) : 1.0 - smoothstep(.45, .95, along)) * (1.0 - smoothstep(.34, .47, side))); }
	return k; }
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; dug = mouth(w.xz); VERTEX.y = mix(VERTEX.y, min(VERTEX.y, -.35), dug); w.y = VERTEX.y; }
vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + .15 + .7 * h2(i + o) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }
float caustic(vec2 p) { vec2 q = p + .16 * vec2(sin(p.y * 2.3 + t * .9), cos(p.x * 2.1 - t * .8)); vec2 i = floor(q), f = fract(q); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), r = h2(i + o); float d = length(o + .5 + .38 * sin(t * .9 + 6.283 * r) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return pow(1.0 - smoothstep(0.0, .3, b - a), 2.5); }
void fragment() {
	float h = 0.0, rgh = .9;
	if (cut(ivec2(floor(w.xz + 48.0))) > .9) discard; // a canal is cut into the land here
	vec2 p = w.xz; float d = land(p).r + (vn(p * 5.0) - .5) * .05 - dug * .5;
	vec3 g = grass_tone(p);
	{ // blades lying every way, clover, moss in the hollows, a few fallen leaves
		vec2 b = mat2(vec2(.82, .57), vec2(-.57, .82)) * p, b2 = mat2(vec2(.64, -.77), vec2(.77, .64)) * p; float bl = mix(vn(b * vec2(8.0, 41.0)), vn(b2 * vec2(9.0, 38.0) + 7.0), smoothstep(.35, .65, vn(p * 2.7 + 31.0))) * .7 + vn(p * 27.0) * .3; float lump = fbm(p * 3.4 + 2.0);
		g *= mix(.80, 1.18, bl) * mix(.76, 1.20, lump); h = bl * .007 + lump * .07; float clo = smoothstep(.60, .74, fbm(p * 2.1 + 21.0)); vec2 cc = cells(p * 13.0); g = mix(g, vec3(.19, .36, .10) * mix(.8, 1.25, smoothstep(.55, .1, cc.x)), clo * .75); h += clo * .016 * (1.0 - cc.x);
		vec2 lq = p * 5.0, li = floor(lq), lr = h2(li), lf = fract(lq) - .25 - .5 * lr; float la = lr.x * 6.283; lf = vec2(dot(lf, vec2(cos(la), sin(la))), dot(lf, vec2(-sin(la), cos(la)))); float leaf = step(.86, h1(li + 3.0)) * smoothstep(.13, .09, length(lf * vec2(1.0, 2.1))); g = mix(g, mix(vec3(.50, .24, .06), vec3(.58, .42, .10), lr.y), leaf * .85); h += leaf * .008;
	}
	d += (vn(p * 17.0) - .5) * .05;
	// the bank: grass thins out into damp earth only where it bends down to the water
	vec3 soil = mix(vec3(.27, .26, .125), vec3(.37, .355, .185), vn(p * 6.0)); float bank = 1.0 - smoothstep(-.03, .022, d + (vn(p * 2.4 + 8.0) - .5) * .06);
	vec3 c = mix(g * mix(.93, 1.0, smoothstep(.02, .22, d)), soil, bank);
	// roads: flat stones set in the grass, the edge never quite straight
	bool near = royal_far > 0.0 && distance(p, royal_at) + (vn(p * 1.1) - .5) * 1.6 < royal_far, fine = near || age > 1, marble = near && age > 1; float raw = (texture(paint, p / 96.0 + .5).r - .5) * 2.0;
	float rd = raw + ((vn(p * 3.1) - .5) * .09 + (vn(p * 9.0) - .5) * .05) * (fine ? .25 : 1.0); float path = 0.0;
	if (rd < .12 && d > -.02) {
		vec2 s = cells(p * 4.6 + vn(p * 2.0) * .4); float stone = smoothstep(.05, .17, s.y - s.x), tone = h1(floor(p * 4.6 + s.x)); float big = vn(p * 2.3 + 11.0);
		vec3 slab = mix(vec3(.50, .435, .355), vec3(.63, .565, .47), big) * (.95 + .1 * vn(p * 16.0)); vec3 seam = mix(vec3(.345, .30, .20), g * .82, smoothstep(-.24, .0, rd) * .8);
		if (fine) { s = cells(p * 3.5 + vn(p * 2.0) * .25); stone = smoothstep(.04, .13, s.y - s.x); big = vn(p * 2.0 + 11.0); slab = mix(vec3(.50, .505, .51), vec3(.67, .665, .65), big) * (.95 + .1 * vn(p * 16.0)); seam = mix(vec3(.33, .33, .32), g * .82, smoothstep(-.24, .0, rd) * .8); }
		int kind = int(texelFetch(lanes, ivec2(clamp(p + 48.0, 0.0, 95.9)), 0).r * 255.0 + .5);
		if (kind == 1) { // a main street: rows of cut stones
			vec2 q = p * 4.0; float line = floor(q.y); vec2 f2 = vec2(q.x * .62 + .5 * mod(line, 2.0), q.y); vec2 f = fract(f2); float e = min(min(f.x, 1.0 - f.x) / .62, min(f.y, 1.0 - f.y)); stone = smoothstep(.03, .12, e); tone = h1(floor(f2));
			slab = mix(vec3(.545, .475, .40), vec3(.66, .59, .50), tone) * (.95 + .1 * vn(p * 16.0)); seam = vec3(.37, .315, .235);
			if (fine) { q = p * 3.0; line = floor(q.y); f2 = vec2(q.x * .62 + .5 * mod(line, 2.0), q.y); f = fract(f2); e = min(min(f.x, 1.0 - f.x) / .62, min(f.y, 1.0 - f.y)); stone = smoothstep(.02, .08, e); tone = h1(floor(f2)); slab = mix(vec3(.54, .545, .55), vec3(.71, .705, .69), tone) * (.95 + .1 * vn(p * 16.0)); seam = vec3(.40, .40, .39); float in_ = abs(raw + .245); if (in_ < .026) { slab = vec3(.045, .13, .40); stone = 1.0; } }
		} else if (kind == 2) { // a square: big slabs, with a small dark stone where four of them meet
			vec2 q = p * 2.0; vec2 f = abs(fract(q) - .5); vec2 k3 = abs(fract(q + .5) - .5); float dia = k3.x + k3.y - .2; float e = dia < 0.0 ? -dia : min(.5 - max(f.x, f.y), dia); stone = smoothstep(.012, .05, e); tone = h1(floor(q));
			slab = dia < 0.0 ? vec3(.44, .385, .36) : mix(vec3(.62, .555, .475), vec3(.71, .645, .555), mod(floor(q.x) + floor(q.y), 2.0) * .7 + tone * .3) * (.95 + .1 * vn(p * 14.0)); seam = vec3(.42, .36, .28);
			if (fine) { slab = dia < 0.0 ? vec3(.05, .14, .40) : mix(vec3(.47, .485, .51), vec3(.74, .73, .70), mod(floor(q.x) + floor(q.y), 2.0) * .75 + tone * .25) * (.95 + .1 * vn(p * 14.0)); seam = vec3(.42, .42, .41); }
		}
		if (marble) { slab = slab.b > slab.r * 2.0 ? vec3(.72, .47, .10) : mix(vec3(.56, .48, .36), vec3(.78, .72, .62), clamp((slab.g - .47) * 3.6, 0.0, 1.0)); seam = mix(vec3(.52, .43, .31), seam, .25); }
		if (kind > 0 && rd > -.17) { float along = abs(dFdx(rd)) + abs(dFdy(rd)); vec2 f = abs(fract(p * 2.5) - .5); float joint = smoothstep(.0, .045, min(f.x, f.y) * step(.0, along) + .0); slab = (marble ? vec3(.70, .48, .22) : fine ? vec3(.80, .755, .67) : vec3(.70, .64, .56)) * (.94 + .12 * vn(p * 9.0)); stone = smoothstep(.17, .145, -rd) * mix(.55, 1.0, joint); } // the kerb
		path = smoothstep(.03, -.03, rd + (1.0 - stone) * .10);
		{ float id = h1(floor(p * 2.0) + floor(tone * 9.0)); float chip = fbm(p * 13.0), pit = vn(p * 52.0); slab *= mix(.70, 1.24, chip) * mix(.93, 1.07, pit) * mix(.84, 1.12, tone); seam *= mix(.45, .85, vn(p * 30.0)); float ms = smoothstep(.52, .70, fbm(p * 2.6 + 5.0)); seam = mix(seam, vec3(.13, .23, .05), ms * .8); slab = mix(slab, slab * vec3(.72, .80, .52), ms * .45 * smoothstep(.95, .3, stone + chip * .4)); h = mix(h, stone * .042 + chip * .016 * stone + pit * .0025, path); rgh = mix(rgh, mix(.62, .9, chip), path * stone); } c = mix(c, mix(seam, slab, stone), path); c *= 1.0 - .16 * smoothstep(.09, .0, abs(rd - .03)) * (1.0 - path);
	}
	// the bed: pebbles, seen through the water
	vec2 k = cells(p * 5.2), k2 = cells(p * 11.0 + 3.0); float big = smoothstep(.0, .5, k.y - k.x), small = smoothstep(.0, .5, k2.y - k2.x); float id = h1(floor(p * 5.2 + .5));
	vec3 bed = mix(vec3(.34, .345, .265), mix(vec3(.40, .40, .33), vec3(.50, .49, .43), id), big * .55 + small * .45); c = mix(c, bed, smoothstep(-.02, -.12, d));
	float lit = caustic(p * 2.6) * smoothstep(-.05, -.16, d) * (1.0 - smoothstep(.15, .85, -d) * .8);
	vec3 glow = vec3(0.0);
	if (building > .01) { // a quiet grid and the marked tiles
		vec2 q = p + 48.0; if (min(q.x, q.y) > 0.0 && max(q.x, q.y) < 96.0 && texelFetch(owned, ivec2(q / 24.0), 0).r > .5) {
			vec2 e = min(fract(q), 1.0 - fract(q)); float line = 1.0 - smoothstep(.0, .028, min(e.x, e.y)); vec4 m = texelFetch(marks, ivec2(q), 0);
			c = mix(c, c * .72, line * .38 * building); float inner = smoothstep(.02, .06, min(e.x, e.y)); c = mix(c, m.rgb * m.rgb, m.a * building * mix(.45, 1.0, inner)); glow = m.rgb * m.rgb * m.a * .10 * building;
		} else c *= mix(1.0, .72, building);
	}
	c = hush(c, p); ALBEDO = c; EMISSION = glow * (1.0 - focus.w * .7) + c * lit * mix(.5, .03, night); { vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX); vec3 r1 = cross(dy, NORMAL), r2 = cross(NORMAL, dx); float det = dot(dx, r1), lim = abs(det); vec3 sl = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); NORMAL = normalize(lim * NORMAL - clamp(sl, vec3(-lim), vec3(lim)) * .9); }
	ROUGHNESS = mix(rgh, .5, smoothstep(.06, -.01, d)); SPECULAR = .25;
}
