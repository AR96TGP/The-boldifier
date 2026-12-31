shader_type spatial;
render_mode blend_mix, depth_draw_never, depth_test_disabled, cull_disabled, specular_disabled;
// One of N sheets of mist. Every sheet covers the screen and stands, for every pixel, at another place between the top of the mist and what you see there.
// The sun's own shadows fall on it, and that makes the sunbeams.
uniform sampler2D depth_tex : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D field : filter_linear, repeat_disable, hint_default_white;
uniform float half_size = 48.0;
uniform float index = 0.0; uniform float count = 16.0;
uniform float top = 3.2; uniform float dense = .05; uniform float low = .15; uniform float drift = 0.0;
uniform vec3 cool : source_color = vec3(.50, .42, .66); uniform vec3 to_sun = vec3(0, 1, 0); uniform float beam = 1.0; uniform vec3 middle = vec3(0.0); uniform vec3 ahead = vec3(0, 0, -1); uniform float haze = 0.0; uniform float cool_k = 1.0;
float h1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
varying vec3 at;
uniform vec3 look_ = vec3(0, 0, -1); uniform float comb = .6; // light comes through gaps between leaves and clouds, so the beams are not all the same
void vertex() { POSITION = vec4(VERTEX.xy * 2.0, 1.0, 1.0); }
void fragment() {
	float z = textureLod(depth_tex, SCREEN_UV, 0.0).r; vec4 q = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, z, 1.0); vec3 end = (INV_VIEW_MATRIX * vec4(q.xyz / q.w, 1.0)).xyz;
	vec4 n = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, 1.0, 1.0); vec3 eye = (INV_VIEW_MATRIX * vec4(n.xyz / n.w, 1.0)).xyz; vec3 ray = normalize(end - eye);
	float len = max((end.y - top) / min(ray.y, -.05), 0.0); len = max(len, .001); vec3 start = end - ray * len;
	float ign = fract(52.9829189 * fract(dot(FRAGCOORD.xy, vec2(.06711056, .00583715)))); float k = (index + ign) / count; vec3 p = start + ray * len * k;
	float wet = smoothstep(1.6, -.4, textureLod(field, p.xz / (2.0 * half_size) + .5, 0.0).r); // it gathers over the river
	float high = clamp(1.0 - p.y / top, 0.0, 1.0); float puff = vn(p * vec3(.42, .8, .42) + vec3(drift, 0, 0)) * .65 + vn(p * vec3(1.1, 1.9, 1.1) - vec3(drift, 0, 0)) * .35;
	float away = dot(p - middle, ahead); float d = dense * (high * .7 + low * exp(-max(p.y, 0.0) * 2.4) * (1.0 + 2.2 * wet) * 6.0) * mix(.35, 1.65, smoothstep(.25, .75, puff)) * (1.0 + haze * max(away, -4.0) * .16);
	ALPHA = 1.0 - exp(-max(d, 0.0) * len / count); ALBEDO = vec3(1.0); EMISSION = cool * cool_k; NORMAL = normalize(VIEW); ROUGHNESS = 1.0; AO = 0.0;
	at = p; LIGHT_VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
}
void light() { float mu = dot(-VIEW, LIGHT); float g = .45; float hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); float gap = 1.0;
	if (LIGHT_IS_DIRECTIONAL) { // the beams lie so that you look along their flat side: that is the only way to see them from above
		vec3 a = normalize(cross(to_sun, look_)); float k = dot(at, a), l = dot(at, to_sun); float n = vn(vec3(k * 1.15, l * .05, 3.0)) * .55 + vn(vec3(k * 3.1, l * .08, 9.0)) * .45; gap = mix(1.0, .25 + smoothstep(.46, .70, n) * 2.9, comb); }
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION * hg * .30 * beam * gap * vec3(1.0, .95, 1.0); }
