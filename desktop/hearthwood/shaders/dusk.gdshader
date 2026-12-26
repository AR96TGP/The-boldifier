shader_type canvas_item;
render_mode unshaded;
// A soft dark cloud behind big words, so they can be read over any village
uniform vec2 wide = vec2(.62, .40);
void fragment() { vec2 p = (UV - vec2(.5, .44)) / wide; float d = 1.0 - smoothstep(.15, 1.0, length(p)); COLOR = vec4(.075, .04, .02, d * .80 * COLOR.a); }
