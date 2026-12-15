// Clouded cornea over a subdued iris, with a thin fluid meniscus.
vec3 cloudyEye(vec2 p, vec3 n, vec3 v, vec3 light) {
    float r = length(p);
    float haze = fb(p * 5.8 + vec2(8.9, 2.5));
    float filaments = fb(p * vec2(18., 23.) + haze * 2.7);
    float cloud = S(.14, .78, haze * .65 + .20 * filaments + .24 * bell(r * 1.1));
    float pupil = 1. - S(.22, .48, length((p + vec2(.13, -.04)) * vec2(1., 1.25)));
    vec3 color = mix(vec3(.055, .077, .068), vec3(.29, .355, .334), cloud);
    color *= 1. - .39 * pupil * (1. - .65 * cloud);
    color *= (.65 + .35 * sat(dot(n, light))) * (1. - .70 * S(.73, 1., r));
    float reflection = pow(sat(dot(n, normalize(light + v))), 19.);
    return color + vec3(.16, .204, .213) * reflection + vec3(.030, .045, .045) * bell((r - .93) * 30.);
}
