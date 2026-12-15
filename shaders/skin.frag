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
        float ribs = .65 + .60 * pigment(p * 2700.);
        float wrap = sat(.60 + .40 * dot(n, light));
        vec3 pearl = vec3(.59, .555, .39) * (.64 + .36 * wrap) * ribs;
        float opacity = mix(.23, .69, sqrt(facing)) * (part == COPEPOD ? 1. : .72);
        if (u.frame.w == 3.) opacity = 1. - pow(max(0., 1. - opacity), 1. / 3.);
        color = vec4(pearl * mix(1., .26, S(.5, 3., dist)) * transmission(dist), opacity * u.sky.w);
        return;
    }

    // Pigment and pore relief follow the animal through the deformation.
    float warp = pigment(p * 14.);
    float blotch = pigment(p * vec3(13., 19., 19.) + warp);
    float mottle = .64 * pigment(p * 30. + 2. * blotch) + .36 * pigment(p * 62.);
    float grit = pigment(p * 148. + .36 * mottle);
    float poreNoise = pigment(p * 730. + 2. * grit);
    float scale = max(length(dFdx(p)), length(dFdy(p)));
    float micro = 1. - S(.0006, .003, scale);
    float pores = (1. - S(.18, .39, poreNoise)) * micro;
    float fleck = pigment(p * vec3(370., 520., 495.) + grit);
    float marbling = pigment(p * vec3(4., 6., 7.) + .44 * mottle);
    float tooth = pigment(p * vec3(1410., 2200., 2000.) + poreNoise);
    float grain = mix(grit, fleck, .72 * micro) + micro * .55 * (tooth - .5);
    // Overlapping denticles with longitudinal ridges, filtered outside macro focus.
    vec2 eye = eyeUV(skinUV.x, skinUV.y);
    vec2 lid = eye / eyeRadius;
    float eyeDist = length(lid);
    float denticle = 0.;
    float crease = 0.;
    if (u.frame.w == 3.) {
        vec2 cell = p.xy * vec2(572., 1120.) + 1.67 * vec2(fleck, grit) + .51 * poreNoise + .92 * vec2(grit, fleck);
        cell.x += .5 * floor(cell.y);
        vec2 uv = fract(cell) - .5;
        uv += .38 * (vec2(hash(floor(cell)), hash(floor(cell) + 13.)) - .5);
        float ridge = cos(uv.y * 16. + uv.x * uv.y * 5.);
        denticle = bell(length(uv * vec2(2.2, 2.6))) * (.47 + .53 * ridge);
        grain += .21 * denticle;
        // Broken radial folds and scattered depressions in the periocular skin.
        vec2 dir = lid / max(.01, eyeDist);
        float fold = noise(dir * 18. + .82 * grit + eyeDist * .63);
        crease = bell((fold - .24) * 8.) * bell((eyeDist - 1.3) * 1.45);
        vec2 pit = eye * 126.;
        vec2 jitter = vec2(hash(floor(pit)), hash(floor(pit) + 5.));
        pores += 2.4 * bell(length(fract(pit) - .25 - .5 * jitter) * 13.) * step(.81, jitter.y);
        eyeDist += .11 * (grit - .5) + .026 * (fleck - .5);
    }
    float back = S(-.43, .44, p.y);
    float belly = (1. - S(-.48, -.14, p.y + .034 * (blotch - .5))) *
                  S(-2.36, -1.2, p.x);
    vec3 base = mix(vec3(.145, .135, .118), vec3(.080, .082, .079), back);
    float largeBlotch = pigment(p * vec3(2.3, 3.7, 3.4) + .51 * marbling + .15 * warp);
    float umber = S(.52, .83, pigment(p * 3.1 + .48 * blotch + 7.));
    base *= mix(vec3(1.06, .98, .97), vec3(1.45, .98, .79), umber * (.72 + .28 * S(.3, 1.3, dist)) * exp(-.14 * dist));
    base *= .72 + .56 * S(.21, .78, largeBlotch);
    base += vec3(.108, .102, .095) * belly * mix(.66, 1., S(-.58, .28, n.y));
    base *= max(.31, 1. + .69 * (marbling - .5) + .33 * (blotch - .5) + .34 * (mottle - .5));
    base *= 1. + .32 * (grain - .5) - .19 * pores + .19 * S(.67, .83, mottle);
    float cavity = 0.;

    if (part == 0) {
        float th = flank(skinUV.y);
        float seam = mouth(skinUV.x, th);
        float detail = gillDetail();
        float slit = gills(skinUV.x, th) * mix(.16, 1., detail);
        float ridge = gills(skinUV.x + .0038, th - .021) * detail;
        float lip = mouth(skinUV.x - .008, th);
        float nostril = naris(skinUV.x, th);
        vec2 flankUV = vec2(p.x, p.y) + vec2(.021, .016) * (mottle - .5);
        vec2 arc = flankUV + vec2(0., .031 * sin(10. * p.x));
        float worn = scar(arc, vec2(1.70, .09), vec2(1.41, .024), .007) +
                     scar(flankUV + .013 * (grit - .5), vec2(.57, .28), vec2(.35, .19), .009) +
                     .64 * scar(arc, vec2(-.17, .17), vec2(-.69, .065), .013);
        float pits = bell(length(flankUV - vec2(1.78, .046)) * 82.) +
                     bell(length(flankUV - vec2(1.81, .062)) * 119.) +
                     bell(length(flankUV - vec2(-.53, -.02)) * 71.);
        base += vec3(.076, .071, .062) * (worn * (.42 + .50 * mottle) + .42 * pits) *
                S(.19, .47, abs(p.z));
        base *= 1. - .57 * pits * pits;
        base += vec3(.055, .049, .042) * lip;
        base += vec3(.026, .023, .019) * (ridge + naris(skinUV.x, th - .052));
        cavity = .74 * seam;
        base *= (1. - .81 * seam) * (1. - .41 * slit) * (1. - .39 * nostril);
        base *= 1. - .39 * bell((p.x - .88) * 3.8) * bell((th + .58) * 6.);
        base *= 1. - .26 * bell((th - 1.57) * 3.) *
                (bell((p.x + .4) * 3.2) + bell((p.x + 1.58) * 4.));
        base *= 1. - .39 * bell((eyeDist - 1.03) * 3.4);
        base *= 1. - .23 * bell(eyeDist * .67);
    } else if (part <= 6) {
        base *= .78 + .09 * S(.29, .77, skinUV.x) + .05 * sin(57. * skinUV.y + mottle);
    }

    float relief = .00122 * mottle + .00029 * grit + micro * (.000135 * grain - .000073 * pores);
    if (u.frame.w == 3.) relief = .74 * relief + .000029 * denticle - .000074 * crease;
    vec3 dx = dFdx(posWorld), dy = dFdy(posWorld);
    vec3 a = cross(dy, n), b = cross(n, dx);
    float det = dot(dx, a);
    vec3 gradient = (a * dFdx(relief) + b * dFdy(relief)) * sign(det) / max(1.e-10, abs(det));
    n = normalize(n - gradient * min(1., .38 / max(.001, length(gradient))));

    float lit = cover(posWorld + .015 * n);
    float down = sat(n.y * .5 + .5);
    float wrap = sat((dot(n, light) + .33) / 1.33);
    vec3 fill = mix(vec3(.078, .12, .157), vec3(.24, .34, .37), down);
    float fin = part == 0 ? 0. : 1.;
    float pairedFin = part >= 1 && part <= 4 ? 1. : 0.;
    float finRoot = pairedFin * (1. - S(.19, .61, skinUV.x));
    wrap = mix(wrap, min(wrap, .21 + .09 * S(.42, 1., skinUV.x)), pairedFin * .94);
    fill *= 1. - .22 * pairedFin - .37 * finRoot;
    vec3 key = vec3(.78, .99, 1.08) * wrap * mix(.45, 1., lit);
    float sheen = pow(sat(dot(n, normalize(light + v))), 24.);
    float graze = pow(1. - sat(dot(n, v)), 4.);
    float overhead = S(-.28, .65, n.y);
    if (u.frame.w == 1. || u.frame.w == 4.) {
        vec2 q = p.xz * 3.5 + vec2(.14, -.08) * T;
        float lace = bell(9. * (noise(q + noise(q * 1.9 - T * .21)) - .48));
        key *= 1. + .32 * lace * S(.12, .76, n.y);
    }
    float lamp = bell(length((gl_FragCoord.xy / u.frame.xy - vec2(.54,.52)) * vec2(1.56,1.12)));
    vec3 c = base * (fill + key + vec3(.175,.21,.236) * lamp * sat(dot(n,v)) * exp(-.21 * dist));
    c += vec3(.071, .10, .117) * sheen * lit * (.76 + .22 * mottle) * (1. - .81 * fin);
    float wide = S(2.5, 4., dist);
    c *= 1. + wide * (.34 * overhead - .19);
    c += vec3(.14, .30, .40) * (1. + .32 * wide) * graze * overhead * (1. - .87 * fin);
    c *= (1. - .76 * cavity) * (1. - .33 * finRoot);
    c *= 1. - .27 * pairedFin;
    if (part != 0) c *= .94 + .12 * S(.93, 1., -cos(skinUV.y));
    if (u.frame.w == 3.) {
        float crest = S(-.070, .063, eye.y - 2.1 * eye.x * eye.x);
        c *= .59 + .83 * crest;
        c += vec3(.018, .033, .039) * crest * pow(sat(dot(n, normalize(v + vec3(0., .42, 0.)))), 16.);
        c *= 1. - .17 * crease;
        focus = .0024 * S(1.3, 3.6, eyeDist);
    }
    if (part == 0) c *= 1. - .52 * bell(eyeDist * .73);
    if (part == 0 && eyeDist < 1.) {
        vec2 side = prop(skinUV.y);
        float limbus = S(-.12, .34, dot(v.yz, side.yx));
        vec3 film = cloudyEye(lid, v, light) * mix(1., .25, S(.45, 3., dist));
        c = mix(c, film, limbus * (1. - S(.83, .96, eyeDist)));
    }

    c *= transmission(dist) * u.sky.w;
    c += seaRadiance(-v, dist);
    color = vec4(c, focus);
}
