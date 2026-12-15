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
    if (part >= COPEPOD) {
        float facing = dot(normalize(normalWorldV), v);
        if (facing <= 0.) discard;
        float ribs = .92 + .08 * cos(TAU * 8. * skinUV.x);
        float wrap = sat(.60 + .40 * dot(n, light));
        vec3 pearl = vec3(.27, .33, .33) * (.64 + .36 * wrap) * ribs;
        float opacity = mix(.19, .59, sqrt(facing)) * (part == COPEPOD ? 1. : .71);
        color = vec4(pearl * transmission(dist), opacity * u.sky.w);
        return;
    }

    // Pigment and pore relief follow the animal through the deformation.
    float warp = pigment(p * 14.);
    float blotch = pigment(p * vec3(13., 19., 19.) + warp);
    float mottle = .64 * pigment(p * 30. + 2. * blotch) + .36 * pigment(p * 62.);
    float grit = pigment(p * 148. + .36 * mottle);
    float poreNoise = pigment(p * 730. + 2. * grit);
    float pores = (1. - S(.17, .40, poreNoise)) * (1. - S(.38, 1.2, dist));
    float back = S(-.43, .44, p.y);
    float belly = (1. - S(-.52, -.28, p.y + .034 * (blotch - .5))) *
                  (1. - S(1.85, 2.45, p.x));
    vec3 base = mix(vec3(.128, .112, .094), vec3(.089, .081, .072), back);
    base += vec3(.024, .022, .018) * belly * mix(.66, 1., S(-.58, .28, n.y));
    base *= .91 + .13 * blotch + .08 * mottle;
    base *= 1. - .066 * pores;

    vec2 eye = eyeUV(skinUV.x, skinUV.y);
    float eyeDist = length(eye / eyeRadius);
    if (part == 0) {
        float th = flank(skinUV.y);
        float seam = mouth(skinUV.x, th);
        float slit = gills(skinUV.x, th);
        float lip = mouth(skinUV.x + .0014, th + .008);
        float nostril = bell((skinUV.x - .051) * 245.) * bell((th + .46) * 23.);
        vec2 flankUV = vec2(p.x, p.y) + vec2(.021, .016) * (mottle - .5);
        float worn = scar(flankUV, vec2(1.71, .107), vec2(1.38, -.007), .008) +
                     scar(flankUV, vec2(.62, .30), vec2(.26, .23), .009) +
                     scar(flankUV, vec2(.57, .268), vec2(.18, .177), .007) +
                     scar(flankUV, vec2(-.18, .18), vec2(-.71, .10), .011);
        base += vec3(.030, .029, .025) * worn * (.54 + .37 * mottle) * S(.19, .47, abs(p.z));
        base += vec3(.017, .014, .012) * lip;
        base *= (1. - .79 * seam) * (1. - .78 * slit) * (1. - .65 * nostril);
        base *= 1. - .54 * bell((eyeDist - 1.03) * 5.7);
        base *= 1. - .11 * bell((eyeDist - 1.46) * 8.) * foldShape(eye);
    }

    float relief = .00027 * mottle + .00013 * grit - .000053 * pores;
    vec3 dx = dFdx(posWorld), dy = dFdy(posWorld);
    vec3 a = cross(dy, n), b = cross(n, dx);
    float det = dot(dx, a);
    vec3 gradient = (a * dFdx(relief) + b * dFdy(relief)) * sign(det) / max(1.e-10, abs(det));
    n = normalize(n - gradient * min(1., .38 / max(.001, length(gradient))));

    float lit = cover(posWorld + .015 * n);
    float down = sat(n.y * .5 + .5);
    float wrap = sat((dot(n, light) + .33) / 1.33);
    vec3 fill = mix(vec3(.105, .139, .178), vec3(.205, .242, .258), down);
    float pairedFin = part >= 1 && part <= 4 ? 1. : 0.;
    float finRoot = pairedFin * (1. - S(.19, .61, skinUV.x));
    wrap = mix(wrap, min(wrap, .21 + .09 * S(.42, 1., skinUV.x)), pairedFin * .90);
    fill *= 1. - .10 * pairedFin - .25 * finRoot;
    vec3 key = vec3(.56, .61, .64) * wrap * mix(.45, 1., lit);
    float sheen = pow(sat(dot(n, normalize(light + v))), 24.);
    float graze = pow(1. - sat(dot(n, v)), 4.);
    float overhead = S(-.28, .65, n.y);
    vec3 c = base * (fill + key);
    c += vec3(.023, .030, .034) * sheen * lit * (.76 + .22 * mottle) * (1. - .70 * pairedFin);
    c += vec3(.009, .017, .022) * graze * overhead;
    if (part == 0 && eyeDist < 1.) {
        vec2 side = prop(skinUV.y);
        float limbus = S(-.12, .34, dot(v.yz, side.yx));
        c = mix(c, cloudyEye(eye / eyeRadius, normalize(normalWorldV) * sign(dot(normalWorldV, v)),
                             v, light), limbus * (1. - S(.82, 1., eyeDist)));
    }

    c *= transmission(dist) * u.sky.w;
    c += seaRadiance(-v, dist);
    color = vec4(c, focus);
}
