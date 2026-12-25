shader_type spatial;
#include "common.gdshaderinc"
uniform sampler2D paint : filter_linear, repeat_disable, hint_default_white; // distance to the nearest road
uniform sampler2D marks : filter_nearest, repeat_disable, hint_default_transparent; // colours on tiles while building
uniform float building = 0.0;
varying vec3 w;
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + .15 + .7 * h2(i + o) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }
float caustic(vec2 p) { vec2 q = p + .16 * vec2(sin(p.y * 2.3 + t * .9), cos(p.x * 2.1 - t * .8)); vec2 i = floor(q), f = fract(q); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), r = h2(i + o); float d = length(o + .5 + .38 * sin(t * .9 + 6.283 * r) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return pow(1.0 - smoothstep(0.0, .3, b - a), 2.5); }
void fragment() {
	vec2 p = w.xz; float d = land(p).r + (vn(p * 5.0) - .5) * .05;
	vec3 g = grass_tone(p);
	// the bank: grass thins out into damp earth only where it bends down to the water
	vec3 soil = mix(vec3(.27, .26, .125), vec3(.37, .355, .185), vn(p * 6.0)); float bank = 1.0 - smoothstep(-.03, .022, d + (vn(p * 2.4 + 8.0) - .5) * .06);
	vec3 c = mix(g * mix(.93, 1.0, smoothstep(.02, .22, d)), soil, bank);
	// roads: flat stones set in the grass, the edge never quite straight
	float rd = (texture(paint, p / 48.0 + .5).r - .5) * 2.0 + (vn(p * 3.1) - .5) * .09 + (vn(p * 9.0) - .5) * .05; float path = 0.0;
	if (rd < .12 && d > -.02) {
		vec2 s = cells(p * 4.6 + vn(p * 2.0) * .4); float stone = smoothstep(.05, .17, s.y - s.x), tone = h1(floor(p * 4.6 + s.x)); float big = vn(p * 2.3 + 11.0);
		vec3 slab = mix(vec3(.50, .435, .355), vec3(.63, .565, .47), big) * (.95 + .1 * vn(p * 16.0)); vec3 seam = mix(vec3(.345, .30, .20), g * .82, smoothstep(-.24, .0, rd) * .8);
		path = smoothstep(.03, -.03, rd + (1.0 - stone) * .10); c = mix(c, mix(seam, slab, stone), path); c *= 1.0 - .16 * smoothstep(.09, .0, abs(rd - .03)) * (1.0 - path);
	}
	// the bed: pebbles, seen through the water
	vec2 k = cells(p * 5.2), k2 = cells(p * 11.0 + 3.0); float big = smoothstep(.0, .5, k.y - k.x), small = smoothstep(.0, .5, k2.y - k2.x); float id = h1(floor(p * 5.2 + .5));
	vec3 bed = mix(vec3(.34, .345, .265), mix(vec3(.40, .40, .33), vec3(.50, .49, .43), id), big * .55 + small * .45); c = mix(c, bed, smoothstep(-.02, -.12, d));
	float lit = caustic(p * 2.6) * smoothstep(-.05, -.16, d) * (1.0 - smoothstep(.15, .85, -d) * .8);
	vec3 glow = vec3(0.0);
	if (building > .01) { // a quiet grid and the marked tiles
		vec2 q = p + 24.0; if (min(q.x, q.y) > 0.0 && max(q.x, q.y) < 48.0) {
			vec2 e = min(fract(q), 1.0 - fract(q)); float line = 1.0 - smoothstep(.0, .028, min(e.x, e.y)); vec4 m = texelFetch(marks, ivec2(q), 0);
			c = mix(c, c * .72, line * .38 * building); float inner = smoothstep(.02, .06, min(e.x, e.y)); c = mix(c, m.rgb * m.rgb, m.a * building * mix(.45, 1.0, inner)); glow = m.rgb * m.rgb * m.a * .10 * building;
		} else c *= mix(1.0, .72, building);
	}
	c = hush(c, p); ALBEDO = c; EMISSION = glow * (1.0 - focus.w * .7) + c * lit * mix(.5, .03, night); ROUGHNESS = mix(.88, .5, smoothstep(.06, -.01, d)); SPECULAR = .25;
}
