shader_type canvas_item;
// The painted map: washes of colour on old paper, and an ink line along the water. Everything small is drawn on top by scripts/map.gd
uniform sampler2D field : filter_linear, repeat_disable; // r: how far it is to the water, minus in the water
uniform sampler2D wood : filter_linear, repeat_disable; // r: how dense the forest is, g: under the clouds or not
uniform vec2 right_ = vec2(.7071, -.7071); uniform vec2 px = vec2(1160.0, 640.0); uniform float zoom = 8.2; uniform float flat_ = .57; uniform float half_field = 54.0;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloudy(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.3) * .3 + noise(p * 4.3 + 3.1) * .2; }
void fragment() {
	vec2 s = (UV - .5) * px / zoom; vec2 away = vec2(right_.y, -right_.x); // where the camera looks, on the ground
	vec2 w = right_ * s.x - away * (s.y / flat_); vec2 q = UV * px;
	vec3 paper = mix(vec3(.93, .85, .69), vec3(.85, .74, .55), cloudy(q * .012)) - .035 * noise(q * .55) - .02 * noise(q * vec2(.05, .9));
	float d = texture(field, w / (half_field * 2.0) + .5).r; vec2 g = texture(wood, w / 96.0 + .5).rg; float wob = (cloudy(w * .9) - .5) * .35;
	vec3 grass = mix(vec3(.72, .79, .48), vec3(.62, .72, .40), smoothstep(.35, .65, cloudy(w * .16))); grass = mix(grass, vec3(.45, .58, .34), clamp(g.r * 1.15, 0.0, .75)); grass *= .95 + .08 * noise(q * .23);
	vec3 water = mix(vec3(.60, .78, .80), vec3(.36, .60, .70), smoothstep(.0, -1.6, d + wob)); water = mix(water, vec3(.86, .94, .92), .55 * smoothstep(.055, .0, abs(d + .45 + wob * .3)) * step(.45, noise(w * 1.3)));
	vec3 land = mix(grass, vec3(.86, .80, .58), smoothstep(.45, .1, d + wob * .4)); float in_ = smoothstep(.02, -.04, d); vec3 c = mix(land, water, in_); c = mix(c, vec3(.27, .24, .26), .75 * smoothstep(.13, .05, abs(d - .02))); // ink
	float m = max(abs(w.x), abs(w.y)) + (cloudy(w * .35) - .5) * 5.0; float there = smoothstep(47.8, 44.6, m) * smoothstep(.30, .62, g.g + (cloudy(w * .6) - .5) * .5); // paint does not reach the very edge
	c = mix(paper, c * mix(vec3(1.0), paper * 1.12, .55), there * .96);
	vec2 e = min(q, px - q); float torn = min(e.x, e.y) - 5.0 - 7.0 * cloudy(q * .045) - 2.0 * noise(q * .4); c *= mix(.62, 1.0, smoothstep(.0, 60.0, torn + 16.0)); COLOR = vec4(c, smoothstep(.0, 1.6, torn));
}
