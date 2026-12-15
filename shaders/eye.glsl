// Diffuse light through the cloudy lens, with a separate wet surface reflection.
vec3 cloudyEye(vec2 p, vec3 n, vec3 v, vec3 light) {
    float r = length(p);
    float haze = fb(p * 3.7 + vec2(8.9, 2.5));
    float fibres = fb(p * vec2(22., 28.) + haze * 5.);
    float cloud = S(.24, .72, haze * .61 + .39 * fibres);
    float pupil = 1. - S(.18, .51, length((p + vec2(.10, .04)) * vec2(1., 1.16)));
    vec3 iris = mix(vec3(.035, .066, .079), vec3(.177, .252, .239), cloud);
    iris *= 1. - .52 * pupil * (1. - .64 * cloud);
    vec2 wound = (p + vec2(.16, .35)) * vec2(1., .78);
    float scar = bell(length(wound) * (4. + 9. * fibres));
    iris += vec3(.26, .25, .205) * scar * (.5 + fibres);
    iris *= (.55 + .45 * sat(dot(n, light))) * (1. - .94 * S(.61, .97, r + .18 * (fibres - .5)));
    float shine = sat(dot(n, normalize(light + v)));
    float reflection = .10 * pow(shine, 27.) + .32 * pow(shine, 370.);
    vec2 glint = p - vec2(.10, .38) - .32 * v.xy;
    reflection += .28 * bell(length(glint * vec2(8., 22.))) * (.34 + fibres);
    return iris + vec3(.64, .88, 1.) * reflection * S(.05, .3, p.y) * (1. - S(.55, .86, r));
}
