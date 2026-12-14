in vec2 screen;
out vec4 color;
uniform sampler2D base;
uniform sampler2D bloom[7];
void main() {
    vec2 p = vec2(screen.x, 1. - screen.y);
    uvec2 i = uvec2(p * u.frame.xy);
    vec4 centre = texture(base, p);
    vec3 c = centre.rgb;
    // A very small change of magnification across wavelengths at the outside of the field.
    vec2 off = p - .5;
    vec2 fringe = off * dot(off, off) * vec2(.00076, .00104);
    c.r = texture(base, p + fringe).r;
    c.b = texture(base, p - fringe * .83).b;
    float coc = min(.0095, centre.a);
    if (coc * u.frame.y > .51) {
        vec3 val = c;
        float wt = 1.;
        vec2 step = vec2(.551, 1.057) * coc;
        vec2 point = prop(hash(vec2(i)) * TAU);
        for (int j = 0; j < LENS_TAPS; j++) {
            vec2 d = point * step * sqrt((float(j) + .5) / float(LENS_TAPS));
            vec4 s = texture(base, p + d).rgba;
            float influence = S(.086, .75, s.a / max(.00001, coc));
            val += s.rgb * influence;
            wt += influence;
            point = vec2(-.73737 * point.x - .67549 * point.y, .67549 * point.x - .73737 * point.y);
        }
        c = mix(c, val / wt, S(.51, 1.8, coc * u.frame.y));
    }
    vec3 scatter = vec3(0);
    scatter += texture(bloom[0], p).rgb * 0.055;
    scatter += texture(bloom[1], p).rgb * 0.063;
    scatter += texture(bloom[2], p).rgb * 0.071;
    scatter += texture(bloom[3], p).rgb * 0.079;
    scatter += texture(bloom[4], p).rgb * 0.087;
    scatter += texture(bloom[5], p).rgb * 0.095;
    scatter += texture(bloom[6], p).rgb * 0.103;
    c = max(vec3(0.), (c + u.post.y * .39 * scatter) * u.post.x);
    c += vec3(.078, .032, .006) * c.g * S(.057, .72, c.g);
    c *= 1.047;
    c *= 1. - .876 * dot(p - .5, p - .5);
    c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
    float luma = dot(c, vec3(.24, .61, .15));
    c = mix(c, vec3(luma), .049 + .18 * S(.3, .81, luma));
    c = pow(sat(c), vec3(.484));
    c *= vec3(.987, 1.009, 1.011);
    c += (rnd(i.x + i.y * 15479u + uint(T * 24.) * 345734u) - .5) * .0015;
    if (abs(p.y - .5) > .44444)
        c = vec3(0.);
    color = vec4(sat(c * u.post.z), 1.);
}
