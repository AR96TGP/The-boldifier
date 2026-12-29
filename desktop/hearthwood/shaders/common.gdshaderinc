uniform sampler2D field : filter_linear, repeat_disable, hint_default_black; // r: distance to the shore (land above 0), gb: current, a: height
uniform float half_size = 30.0;
uniform float t = 0.0;
uniform float night = 0.0;
uniform vec4 bump = vec4(0.0);   // something heavy landed: where (x, z), how long ago, how heavy
uniform vec4 focus = vec4(0.0);  // the home you are joining: where (x, z), how wide, how quiet everything else is
vec3 hush(vec3 c, vec2 p) { float k = focus.w * smoothstep(focus.z, focus.z + 2.2, distance(p, focus.xy)); return mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.50, .54, .62), k * .72); }
vec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.03 + 7.1) * .3 + vn(p * 4.1 + 3.7) * .15; }
vec4 land(vec2 xz) { // four soft samples, so shores stay round however close you look
	vec2 n = vec2(textureSize(field, 0)), c = (xz / (2.0 * half_size) + .5) * n - .5, f = fract(c); c = floor(c);
	vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
	vec2 g0 = w0 + w1, g1 = w2 + w3, a = (c - .5 + w1 / g0) / n + .0, b = (c + 1.5 + w3 / g1) / n;
	return (textureLod(field, vec2(a.x, a.y), 0.0) * g0.x + textureLod(field, vec2(b.x, a.y), 0.0) * g1.x) * g0.y + (textureLod(field, vec2(a.x, b.y), 0.0) * g0.x + textureLod(field, vec2(b.x, b.y), 0.0) * g1.x) * g1.y;
}
vec4 land_quick(vec2 xz) { return textureLod(field, xz / (2.0 * half_size) + .5, 0.0); }
vec3 grass_tone(vec2 p) { // one ground, but never one flat green
	float a = fbm(p * .33 + 4.0), b = fbm(p * 1.3), c = vn(p * 7.0);
	vec3 g = mix(vec3(.300, .455, .130), vec3(.455, .590, .190), smoothstep(.3, .72, a));
	g = mix(g, vec3(.215, .385, .125), smoothstep(.52, .8, b) * .45);
	return g * (.94 + .12 * c);
}
