out vec4 color;

float scar(vec2 q, vec2 start, vec2 end, float width) {
    vec2 d = end - start;
    float t = sat(dot(q - start, d) / dot(d, d));
    return bell(length(q - start - d * t) / (width * (.28 + .72 * sin(PI * t)))) *
           S(0., .16, t) * (1. - S(.80, 1., t));
}

float pigmentHash(vec3 p) {
    uvec3 cell = uvec3(ivec3(p));
    return rnd(cell.x * 198491317u + cell.y * 6542989u + cell.z * 354809u);
}
float pigment(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    float low = mix(mix(pigmentHash(i), pigmentHash(i + vec3(1, 0, 0)), f.x),
                    mix(pigmentHash(i + vec3(0, 1, 0)), pigmentHash(i + vec3(1, 1, 0)), f.x), f.y);
    i.z += 1.;
    float high = mix(mix(pigmentHash(i), pigmentHash(i + vec3(1, 0, 0)), f.x),
                     mix(pigmentHash(i + vec3(0, 1, 0)), pigmentHash(i + vec3(1, 1, 0)), f.x), f.y);
    return mix(low, high, f.z);
}

void main() {
    vec3 v = normalize(u.cam.xyz - posWorld);
    vec3 n = normalize(normalWorldV);
    if (dot(n, v) < 0.) n = -n;
    vec3 light = normalize(u.light.xyz);
    vec3 p = original;
    float dist = distance(posWorld, u.cam.xyz);
    float depth = max(.025, dot(posWorld - u.cam.xyz, u.fw.xyz));
    float focus = abs(u.extra.x * (1. / depth - 1. / u.bg.z));
    if (part == COPEPOD) {
        float grain = .84 + .16 * sin(63. * skinUV.x + 1.7 * cos(skinUV.y));
        vec3 pearl = vec3(.55, .57, .49) * (.46 + .54 * sat(dot(n, light))) * grain;
        color = vec4(pearl * transmission(dist), focus);
        return;
    }

    // Pigment follows the animal through the deformation.
    float warp = pigment(p * 4.5);
    float blotch = .64 * pigment(p * vec3(3.8, 6.2, 6.2) + warp) +
                   .36 * pigment(p * 13.6 + 7.5);
    float mottle = .63 * pigment(p * 25. + 3. * blotch) + .37 * pigment(p * 56.);
    float grit = pigment(p * 153. + .36 * mottle);
    float pores = pigment(p * 422.);
    float flecks = S(.53, .78, .72 * mottle + .28 * grit);
    float back = S(-.4, .42, p.y);
    float belly = (1. - S(-.44, -.25, p.y + .085 * (blotch - .5))) *
                  (1. - S(1.85, 2.45, p.x));
    vec3 base = mix(vec3(.139, .122, .100), vec3(.082, .079, .071), back);
    base += vec3(.065, .068, .065) * belly * (part == 0 ? 1. : .37);
    base *= (.63 + .59 * blotch + .18 * mottle + .08 * grit);
    base += vec3(.034, .033, .026) * flecks;

    vec2 eye = eyeUV(skinUV.x, skinUV.y);
    float eyeDist = length(eye / eyeRadius);
    if (part == 0) {
        float th = flank(skinUV.y);
        float seam = mouth(skinUV.x, th);
        float slit = gills(skinUV.x, th);
        float lip = mouth(skinUV.x + .0021, th);
        float nostril = bell((skinUV.x - .051) * 245.) * bell((th + .46) * 23.);
        vec2 flankUV = vec2(p.x, p.y) + vec2(.021, .016) * (mottle - .5);
        float worn = scar(flankUV, vec2(1.71, .107), vec2(1.38, -.007), .008) +
                     scar(flankUV, vec2(.62, .30), vec2(.26, .23), .009) +
                     scar(flankUV, vec2(.57, .268), vec2(.18, .177), .007) +
                     scar(flankUV, vec2(-.18, .18), vec2(-.71, .10), .011);
        base += vec3(.067, .067, .060) * worn * (.31 + .64 * blotch) * S(.19, .47, abs(p.z));
        base += vec3(.013, .013, .010) * lip;
        base *= (1. - .89 * seam) * (1. - .84 * slit) * (1. - .77 * nostril);
        base *= 1. - .65 * bell((eyeDist - 1.02) * 4.6);
    } else {
        base *= .83 + .56 * S(.44, 1., skinUV.x);
    }

    float relief = .00078 * mottle + .00022 * grit + .000060 * pores;
    vec3 dx = dFdx(posWorld), dy = dFdy(posWorld);
    vec3 a = cross(dy, n), b = cross(n, dx);
    float det = dot(dx, a);
    vec3 gradient = (a * dFdx(relief) + b * dFdy(relief)) * sign(det) / max(1.e-10, abs(det));
    n = normalize(n - gradient * min(1., .38 / max(.001, length(gradient))));

    float lit = cover(posWorld + .009 * n);
    float down = sat(n.y * .5 + .5);
    float wrap = sat((dot(n, light) + .33) / 1.33);
    vec3 fill = mix(vec3(.105, .139, .178), vec3(.205, .242, .258), down);
    vec3 key = vec3(.56, .63, .67) * wrap * mix(.45, 1., lit);
    float sheen = pow(sat(dot(n, normalize(light + v))), 24.);
    float graze = pow(1. - sat(dot(n, v)), 4.);
    float overhead = S(-.28, .65, n.y);
    vec3 c = base * (fill + key);
    c += vec3(.031, .043, .045) * sheen * lit * (.48 + .65 * mottle);
    c += vec3(.010, .022, .030) * graze * overhead;
    if (part == 0 && eyeDist < 1.1)
        c = mix(c, cloudyEye(eye / eyeRadius, normalize(normalWorldV) * sign(dot(normalWorldV, v)),
                             v, light), 1. - S(.95, 1.06, eyeDist));

    c *= transmission(dist) * u.sky.w;
    c += seaRadiance(-v, dist);
    color = vec4(c, focus);
}
