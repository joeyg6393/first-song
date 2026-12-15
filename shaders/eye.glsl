// The cloudy iris lies behind a clear, curved reflecting surface.
vec3 cloudyEye(vec2 p, vec3 v, vec3 light) {
    float r = length(p);
    vec3 dome = normalize(vec3(.58 * p.x + .17, .76 * p.y - .12,
                               sign(v.z) * sqrt(max(.12, 1. - .71 * r * r))));
    vec2 q = p + .11 * (dome.xy - v.xy);
    float haze = fb(q * 2.1 + vec2(8.9, 2.5));
    float fibres = fb(q * inversesqrt(.065 + dot(q, q)) * 9. + haze * 4. + q * 4.);
    float cloud = sat(.14 + .77 * haze + .24 * (fibres - .5));
    float pupil = 1. - S(.14, .55, length((q + vec2(.10, .04)) * vec2(1., 1.16)));
    vec3 iris = mix(vec3(.014, .034, .042), vec3(.116, .197, .169), cloud);
    iris *= (1. - .56 * pupil) * (.69 + .19 * p.y);
    vec2 wound = (p + vec2(.14, .30)) * vec2(1., .86);
    float opacity = bell(length(wound) * (3.1 + 3.4 * fb(p * 13.)));
    iris += vec3(.18, .19, .14) * opacity * (.29 + fb(p * 17.));
    vec3 ray = reflect(-v, dome);
    float sky = S(.13, .54, ray.y + .15 * fb(ray.xy * 5.));
    float shine = sat(dot(dome, normalize(light + v + vec3(-.19, -.20, .12))));
    float reflection = sky * (.065 + .055 * fb(ray.xz * 3.)) +
                       .097 * pow(shine, 32.) + .56 * pow(shine, 780.);
    vec2 streak = ray.xy - vec2(-.28, .58);
    reflection += .16 * bell(length(streak * vec2(4., 23.)));
    return (iris + vec3(.56, .84, 1.) * reflection) * (1. - .89 * S(.69, .93, r));
}
