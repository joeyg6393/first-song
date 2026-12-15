// A diffuse veil obscures the pupil under a single soft surface reflection.
vec3 cloudyEye(vec2 p, vec3 v, vec3 light) {
    vec3 dome = normalize(vec3(.58 * p.x + .17, .76 * p.y - .12,
                               sign(v.z) * sqrt(max(.12, 1. - .71 * dot(p, p)))));
    vec2 q = p + .08 * (dome.xy - v.xy);
    float haze = fb(q * 2.1 + vec2(8.9, 2.5));
    float fibres = fb(q * inversesqrt(.065 + dot(q, q)) * 9. + haze * 4. + q * 4.);
    float pupil = 1. - S(.12, .58, length((q + vec2(.10, .04)) * vec2(1., 1.16)));
    vec3 film = mix(vec3(.039, .081, .084), vec3(.108, .17, .157), haze + .52 * (fibres - .5));
    film *= (1. - .21 * pupil) * (.83 + .24 * p.y);
    vec2 wound = (p + vec2(.14, .30)) * vec2(1., .86);
    float opacity = bell(length(wound) * (3.1 + 3.4 * fb(p * 13.)));
    film += vec3(.125, .137, .108) * opacity * (.29 + fb(p * 17.));
    float shine = sat(dot(dome, normalize(light + v + vec3(-.19, -.20, .12))));
    film += vec3(.109, .155, .187) * pow(shine, 33.);
    return film * (1. - .69 * S(.58, .98, length(p)));
}
