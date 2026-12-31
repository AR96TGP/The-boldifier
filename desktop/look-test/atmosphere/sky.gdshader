shader_type sky;
uniform vec3 to_sun = vec3(0.0, 1.0, 0.0);
void sky() {
	vec3 d = normalize(EYEDIR); float side = dot(normalize(d.xz + .0001), normalize(to_sun.xz)) * .5 + .5; float up = d.y;
	vec3 top = vec3(.34, .36, .86), away = vec3(.44, .32, .78), near = vec3(1.25, .62, .42), land = vec3(.46, .28, .16);
	vec3 rim = mix(away, near, side * side); vec3 c = mix(rim, top, smoothstep(0.0, .7, up)); COLOR = mix(land * mix(.7, 1.3, side), c, smoothstep(-.25, .08, up));
}
