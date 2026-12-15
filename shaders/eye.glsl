// A dim iris seen through the clouded cornea.
vec3 cloudyEye(vec2 p, vec3 n, vec3 v, vec3 light) {
    float r = length(p);
    float haze = fb(p * 2.8 + vec2(8.9, 2.5));
    float fibres = fb(p * vec2(11., 15.) + haze * 3.);
    float cloud = S(.19, .78, haze * .81 + .19 * fibres);
    float pupil = 1. - S(.18, .44, length((p + vec2(.10, .04)) * vec2(1., 1.16)));
    vec3 iris = mix(vec3(.042, .061, .078), vec3(.105, .135, .152), cloud);
    iris *= 1. - .56 * pupil * (1. - .50 * cloud);
    iris *= (.49 + .51 * sat(dot(n, light))) * (1. - .86 * S(.60, 1., r));
    float sheen = pow(sat(dot(n, normalize(light + v))), 15.);
    return iris + vec3(.022, .033, .039) * sheen * (1. - S(.68, .98, r));
}
