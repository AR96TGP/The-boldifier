shader_type spatial;
#include "common.gdshaderinc"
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
	// the bed: pebbles, seen through the water
	vec2 k = cells(p * 5.2), k2 = cells(p * 11.0 + 3.0); float big = smoothstep(.0, .5, k.y - k.x), small = smoothstep(.0, .5, k2.y - k2.x); float id = h1(floor(p * 5.2 + .5));
	vec3 bed = mix(vec3(.34, .345, .265), mix(vec3(.40, .40, .33), vec3(.50, .49, .43), id), big * .55 + small * .45); c = mix(c, bed, smoothstep(-.02, -.12, d));
	float lit = caustic(p * 2.6) * smoothstep(-.05, -.16, d) * (1.0 - smoothstep(.15, .85, -d) * .8);
	ALBEDO = c; EMISSION = c * lit * mix(.5, .03, night); ROUGHNESS = mix(.88, .5, smoothstep(.06, -.01, d)); SPECULAR = .25;
}
