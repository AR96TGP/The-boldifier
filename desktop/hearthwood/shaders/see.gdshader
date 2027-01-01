shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, shadows_disabled;
// Houses and floors you look through, and what you are about to build: thin glass with bright edges.
uniform vec3 colour : source_color = vec3(.86, .93, 1.0);
uniform float strong = 1.0;
void fragment() { float rim = pow(clamp(1.0 - abs(dot(NORMAL, VIEW)), 0.0, 1.0), 1.6); ALBEDO = colour; EMISSION = colour * .10; ALPHA = clamp((.07 + .16 * rim) * strong, 0.0, .8); ROUGHNESS = .5; SPECULAR = .1; }
