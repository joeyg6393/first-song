// The air-water interface carries long gravity waves with a smaller cross swell.
// Integrate the unresolved ripple slopes over the angular footprint of each ray.
vec3 glassWave(vec2 p, float t) {
    vec3 g = vec3(0);
    vec2 a = normalize(vec2(.35, .94));
    const vec4 bands[16] = vec4[](
        vec4(.672, .041, .34, 1.31), vec4(.973, .031, -.24, 2.17), vec4(1.332, .019, 1.97, 4.2),
        vec4(1.745, .029, .141, 2.2), vec4(2.017, .022, -.367, 5.465), vec4(2.521, .013, 1.338, 5.992),
        vec4(3.153, .016, .459, .739), vec4(3.907, .014, -.393, 2.755), vec4(4.274, .012, -.207, 3.939),
        vec4(5.937, .011, .242, .158), vec4(7.193, .009, .868, 3.851), vec4(8.412, .007, -.719, 1.448),
        vec4(10.758, .008, -.062, 5.20), vec4(13.506, .006, .325, 2.39), vec4(17.316, .005, -.07, 1.071),
        vec4(21.186, .004, .18, 2.021));
    for (int i = 0; i < 16; i++) {
        vec4 b = bands[i];
        float k = b.x;
        vec2 axis = rot(a, b.z);
        float phase = k * dot(axis, p) - sqrt(9.806 * k) * t + b.w;
        float sy = sin(phase), cy = cos(phase);
        g += vec3((sy + .09 * sy * sy) / k, axis * cy * (1. + .18 * sy)) * b.y;
        p += axis * cy * (.741 * b.y / k);
    }
    return g;
}
