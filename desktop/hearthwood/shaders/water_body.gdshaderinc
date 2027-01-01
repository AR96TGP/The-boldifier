#include "common.gdshaderinc"
uniform sampler2D screen : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D mirror : filter_linear, repeat_disable, hint_default_transparent;
uniform vec3 sky : source_color = vec3(.80, .90, .97);
uniform vec3 light_tint = vec3(1.0);
uniform float level = -.09;
uniform float reflect_on = 1.0;
varying vec3 w;
#ifdef CANAL
uniform sampler2D canal : filter_nearest, repeat_disable, hint_default_black; // r: 1 a canal, 0.5 where it opens into a river
uniform sampler2D canal_soft : filter_linear, repeat_disable, hint_default_black; // gb: where it flows
varying flat float band; // 0 the grass, more on the floors: the picture has one square for every height
void vertex() { band = floor((MODEL_MATRIX[3].y - level) / .45 + .5); VERTEX.y -= .24 * (1.0 - smoothstep(0.0, 1.5, t - INSTANCE_CUSTOM.x)); w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
float dug(ivec2 q) { return min(q.x, q.y) < 0 || max(q.x, q.y) > 95 ? 0.0 : texelFetch(canal, q + ivec2(0, int(band + .5) * 128), 0).r; }
vec4 bed_at(vec2 p) { // straight walls, and a flat bed
	vec2 q = p + 48.0, f = fract(q) - .5; ivec2 i = ivec2(floor(q)); float far = .5;
	if (dug(i) > .9) { if (dug(i + ivec2(1, 0)) < .2) far = min(far, .365 - f.x); if (dug(i - ivec2(1, 0)) < .2) far = min(far, .365 + f.x); if (dug(i + ivec2(0, 1)) < .2) far = min(far, .365 - f.y); if (dug(i - ivec2(0, 1)) < .2) far = min(far, .365 + f.y); }
	return vec4(-max(far, .0), (textureLod(canal_soft, vec2(q.x, q.y + band * 128.0) / vec2(textureSize(canal_soft, 0)), 0.0).gb - .502) * .75, level - .18); }
#else
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
vec4 bed_at(vec2 p) { return land(p); }
#endif
float ripples(vec2 p, vec2 f, float ph) { // small waves that ride on the current
	vec2 q = p - f * ph; return vn(q * vec2(5.2, 5.2) + t * .22) * .5 + vn(q * 10.5 - t * .3 + 9.0) * .3 + vn(q * 21.0 + 4.0) * .12; }
float surf(vec2 p, vec2 f) { float a = fract(t * .28), b = fract(t * .28 + .5); return mix(ripples(p, f, a * 3.2), ripples(p + 17.3, f, b * 3.2), abs(a * 2.0 - 1.0)); }
void fragment() {
	vec2 p = w.xz; vec4 s = bed_at(p); float d = s.r, depth = max(level - s.a, 0.0); vec2 f = s.gb; float speed = length(f);
	float e = .016, h = surf(p, f), hx = surf(p + vec2(e, 0), f), hz = surf(p + vec2(0, e), f); float amp = mix(.030, .055, clamp(speed, 0.0, 1.0));
	vec2 g = vec2(hx - h, hz - h) / e * amp; vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	// look through it: the bed bends with the waves and fades into blue-green with depth
	vec2 bend = -g * .055 * smoothstep(0.0, .2, depth); vec3 under = textureLod(screen, SCREEN_UV + bend, 0.0).rgb;
	vec3 clear = exp(-depth * vec3(5.2, 1.55, 1.15) * 1.5); vec3 deep = vec3(.030, .235, .285) * light_tint; vec3 c = under * clear + deep * (1.0 - clear);
	// the trees and the sky stand upside down in it
	vec3 v = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); float fr = .10 + .9 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
	vec4 m = vec4(0.0); if (reflect_on > .5 && w.y < .3) m = textureLod(mirror, vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y) + vec2(g.x, g.y) * vec2(.045, .06), 0.0);
	vec3 up = mix(sky * light_tint, m.rgb, m.a * .92);
	c = mix(c, up, clamp(fr * smoothstep(0.0, .1, depth), 0.0, .72));
	// a thin, broken line of foam that breathes along the shore, and light streaks where the water runs
	float lap = -d + (vn(p * 6.0 + t * .12) - .5) * .05; float edge = smoothstep(.040, .012, lap) * smoothstep(-.012, .008, lap) * smoothstep(.35, .62, vn(p * 4.0 - t * .1));
	float ring = smoothstep(.88, 1.0, sin(lap * 46.0 - t * 1.15 + vn(p * 2.2) * 5.0)) * smoothstep(.26, .07, lap) * smoothstep(.02, .06, lap) * smoothstep(.45, .7, vn(p * 2.8 + 5.0));
	vec2 dir = speed > .02 ? f / speed : vec2(1, 0); vec2 q = vec2(dot(p, dir), dot(p, vec2(-dir.y, dir.x))); float st = smoothstep(.70, .86, vn(vec2(q.x * 1.5 - t * speed * 1.5, q.y * 11.0))) * smoothstep(.35, .8, speed) * smoothstep(.05, .16, lap);
	c = mix(c, vec3(.93, .97, .96) * light_tint, clamp(edge * .62 + ring * .26 + st * .22, 0.0, .8));
	// sun or moon sparkling on the small waves
	float gl = pow(max(dot(n, normalize(vec3(.10, 1.0, .06))), 0.0), 900.0) * smoothstep(.62, .8, vn(p * 30.0 + t * 1.3)) * smoothstep(.06, .2, lap); c += vec3(.9, .95, 1.0) * gl * mix(.35, .38, night);
	ALBEDO = vec3(.0); EMISSION = hush(c, p); ROUGHNESS = .13; SPECULAR = .55; 
#ifdef CANAL
	ALPHA = 1.0;
#else
	ALPHA = smoothstep(.012, -.022, d + (level - s.a < 0.0 ? .02 : 0.0));
#endif
}
