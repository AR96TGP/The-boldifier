shader_type spatial;
// The eyes in the tavern: wet and shiny. The colour is kept inside its limits, see clay.gdshader.
void fragment() { ALBEDO = pow(clamp(COLOR.rgb, 0.0, 1.0), vec3(2.2)); ROUGHNESS = .12; SPECULAR = .6; }
