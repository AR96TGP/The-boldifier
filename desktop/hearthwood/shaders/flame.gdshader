shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// Fire and candles. The colour runs from white gold at the foot to red at the tip, and the redder it is, the more it dances.
uniform float strong = 1.6;
void vertex() {
	float k = clamp(1.0 - COLOR.g, 0.0, 1.0) * smoothstep(.0, .3, COLOR.r); vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.x += k * .022 * (sin(TIME * 7.0 + p.y * 17.0 + floor(p.x * 9.0) * 2.0) + .5 * sin(TIME * 13.0 + p.y * 31.0)); VERTEX.z += k * .014 * sin(TIME * 6.0 + p.y * 15.0 + p.x * 9.0); VERTEX.y += k * .022 * sin(TIME * 9.0 + floor(p.x * 11.0) * 1.7);
}
void fragment() { float rim = pow(clamp(dot(NORMAL, VIEW), 0.0, 1.0), .8); ALBEDO = pow(clamp(COLOR.rgb, 0.0, 1.0), vec3(2.2)) * strong * mix(.62, 1.15, rim); }
