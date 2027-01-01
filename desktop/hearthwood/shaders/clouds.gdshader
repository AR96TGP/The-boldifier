shader_type spatial;
render_mode unshaded;
// Clay clouds. Every ball knows how big it was and how big it will be, so they roll away by themselves.
// INSTANCE_CUSTOM: x size before, y size after, z a number of its own, w when it begins to move
uniform float t = 0.0;
uniform float k = 1.0; // from the old clouds to the new ones
uniform vec2 from = vec2(0.0); // the middle of the land that opens
uniform vec3 top : source_color = vec3(1.0, .985, .95); uniform vec3 mid : source_color = vec3(.84, .885, .965); uniform vec3 low : source_color = vec3(.60, .69, .88); uniform vec3 rim : source_color = vec3(1.0, .93, .80);
uniform vec3 sun = vec3(-.25, .95, .35); uniform float glow = 0.0; // light from inside, just before they open
varying vec3 wn; varying float wy; varying float own; varying float near_;
void vertex() {
	float go = clamp((k * 1.55 - INSTANCE_CUSTOM.w * .55), 0.0, 1.0); float s = mix(INSTANCE_CUSTOM.x, INSTANCE_CUSTOM.y, go * go * (3.0 - 2.0 * go)); own = INSTANCE_CUSTOM.z;
	vec3 c = MODEL_MATRIX[3].xyz; float leaving = step(INSTANCE_CUSTOM.y, INSTANCE_CUSTOM.x - .01); vec2 way = normalize(c.xz - from + .001);
	float dent = sin(VERTEX.x * 3.1 + own * 40.0) * sin(VERTEX.y * 2.7 + own * 23.0) * sin(VERTEX.z * 3.3 + own * 11.0); // pressed by hand
	VERTEX *= (1.0 + .05 * dent) * vec3(s, s * .82, s); VERTEX.y += .05 * s * sin(t * .55 + own * 6.28); VERTEX.xz += .05 * s * vec2(sin(t * .31 + own * 9.0), cos(t * .27 + own * 5.0));
	float gone = leaving * sin(go * 1.57); VERTEX.xz += way * gone * 6.0; VERTEX.y += gone * 1.6; // they roll outwards and up
	wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); wy = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y; near_ = leaving * (1.0 - go);
}
void fragment() {
	vec3 n = normalize(wn); float l = dot(n, normalize(sun)) * .5 + .5; // wrapped, so the light seems to go into them a little
	float a = smoothstep(.42, 1.04, l) * .80 + smoothstep(.4, 4.2, wy) * .20; vec3 c = mix(low, mid, smoothstep(.05, .58, a)); c = mix(c, top, smoothstep(.52, 1.0, a));
	c *= mix(.80, 1.0, smoothstep(-.55, .45, n.y)); // the creases between them are darker
	float edge = 1.0 - clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0); c = mix(c, rim, pow(edge, 3.0) * .30 * smoothstep(-.3, .6, n.y));
	ALBEDO = c * (.985 + .03 * fract(own * 7.7)) + rim * glow * near_ * .07;
}
