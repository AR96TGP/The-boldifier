shader_type spatial;
render_mode cull_disabled;
#include "common.gdshaderinc"
uniform vec4 tone : source_color = vec4(1.0);
uniform float leafy = 0.0;   // 1 for crowns and leaves: lighter on top, no two the same
uniform float sway = 0.0;
uniform float flat_leaf = 0.0; // 1 for thin leaves, lit from above from any side
uniform float blades = 0.0;  // 1 for grass: takes the colour of the ground it stands on
varying float v_h; varying vec3 o; varying vec3 wn;
void vertex() {
	o = MODEL_MATRIX[3].xyz; v_h = VERTEX.y; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float gust = sin(t * 1.3 + o.x * .9 + o.z * .7) * .6 + sin(t * 2.9 + o.x * 2.3 - o.z) * .25 + sin(t * .5 + o.x * .25) * .5;
	float a = sway * v_h * v_h * gust; vec3 push = (inverse(MODEL_MATRIX) * vec4(a, 0.0, a * .5, 0.0)).xyz; VERTEX += push + leafy * sway * .10 * vec3(sin(t * 2.1 + p.y * 9.0 + p.x * 7.0), 0.0, cos(t * 1.8 + p.z * 8.0)) * smoothstep(.2, .5, v_h);
	if (blades > .5) NORMAL = normalize((inverse(MODEL_MATRIX) * vec4(0, 1, 0, 0)).xyz);
}
void fragment() {
	if (blades > .5) NORMAL = normalize((VIEW_MATRIX * vec4(0, 1, 0, 0)).xyz); else if (flat_leaf > .5) NORMAL = normalize((VIEW_MATRIX * vec4(.2, 1, .2, 0)).xyz); else if (!FRONT_FACING) NORMAL = -NORMAL;
	float r = h1(floor(o.xz * 37.0)), r2 = h1(floor(o.xz * 53.0) + 9.0); vec3 c = tone.rgb;
	c *= mix(vec3(1.0), mix(vec3(.90, .97, .88), vec3(1.10, 1.03, .86), r) * mix(.93, 1.06, r2), leafy);
	c *= mix(1.0, mix(.80, 1.13, smoothstep(-.7, .8, wn.y)) * mix(1.0, .93 + .14 * vn(o.xz * 9.0 + vec2(v_h * 13.0, wn.x * 3.0)), 1.0 - flat_leaf), leafy);
	if (blades > .5) c = grass_tone(o.xz) * mix(.86, 1.34, smoothstep(0.0, .1, v_h)) * mix(.92, 1.08, r);
	ALBEDO = c; ROUGHNESS = .74; SPECULAR = .22; if (leafy > .5 && blades < .5) BACKLIGHT = c * .12;
}
