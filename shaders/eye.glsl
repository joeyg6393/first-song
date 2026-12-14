// Gaze, iris fibers, refraction, reflected surface light and skin relief.
vec3 undoOrientation(vec3 v, float side) {
    v.xz = rot(v.xz, -u.anim.y);
    v.xy = rot(v.xy, -u.anim.x);
    v.yz = rot(v.yz, -u.anim.z);
    v.xy = rot(v.xy, -.053 * sin(u.anim.w - .64));
    return v * vec3(1., 1., side);
}
vec3 normalWorld(vec3 v, float side) {
    v.z *= side;
    v.xy = rot(v.xy, .053 * sin(u.anim.w - .64));
    return orient(v);
}
vec2 gaze() {
    float s = S(9.164, 9.28, T);
    float b = S(10.084, 10.422, T);
    float f = S(11.327, 11.493, T);
    vec2 q = vec2(.139, -.041);
    q += s * vec2(-.059, .045) + b * vec2(-.146, .018) + f * vec2(-.111, -.023);
    q += vec2(.016 * sin(1.9 * T), .011 * cos(2.6 * T)) - .014 * vec2(0, blink());
    return q;
}
float radial(vec2 d, float f, float g, float r, float z) {
    return noise(f * d + vec2(r * g + z, r * 2. - z));
}
vec3 stroma(vec2 q, vec2 p, vec3 L, vec3 norm) {
    float r = length(q);
    vec2 d = q / max(.00001, r);
    float ruffle = noise(d * 13. + 17.5);
    float fray = noise(d * 52. + 3.1);
    float tread = noise(q * 105.);
    float rim = r + .028 * (fray - .5) + .014 * (tread - .5);
    vec2 s = q;
    s.y -= .015 + .018 * sq(s.x) - .019 * bell(s.x * 3.6);
    float pup = length(s * vec2(1.644, 2.566));
    pup += .027 * sin(atan(d.y, d.x) * 6.) + .024 * bell((s.x - .258) * 14.);
    float boundary = pup + .023 * (tread - .5) + .051 * (ruffle - .5);
    float ring = boundary - (.995 + .048 * S(9.96, 10.94, T));
    float ray = atan(d.y, d.x);
    float k = sin(ray * 9. + 6. * r) * .022 + .035 * (ruffle - .5) + .017 * (noise(q * 12.) - .5);
    vec2 b = rot(d, k * 1.341 + .007 * sin(ray * 14. - 6. * r));
    float deep = radial(b, 23., 3.1, r, 12.);
    float coal = radial(b, 56., 6.1, r, 18.);
    float needles = radial(b, 139., 11., r, .44);
    float slim = radial(b, 287., 19.7, r, 31.);
    float lace = fb(q * 27.5 + d * 2.64 * ruffle);
    float fracture = S(.59, .8, lace * .51 + coal * .33 + fray * .16);
    float pepper = fb(q * 134.);
    float field = .236 * deep + .207 * coal + .21 * needles + .106 * slim + .241 * lace;
    float fibers = pow(sat(field * .94 + .046 * tread), 2.33);
    float ciliary = ring - .265 + .31 * (deep - .5) + .20 * (coal - .5);
    float seam = bell(ciliary * 17.);
    float lobes = S(.42, .72, fray + .29 * deep - .116) * bell(ciliary * 4.2);
    float ridges = sin(r * 102. + ruffle * 11. + 9. * coal) * S(.674, .976, r);
    vec3 umber = vec3(.019, .013, .009);
    vec3 copper = vec3(.151, .084, .034);
    vec3 iris = mix(umber, copper, sat(fibers * 1.68 + .196 * lobes));
    iris *= .57 + .33 * deep + .38 * seam + .141 * ridges + .38 * pepper;
    iris *= 1. - .89 * fracture;
    iris += vec3(.156, .102, .058) * S(.58, .833, pepper * .42 + lace * .48 + deep * .1);
    iris += vec3(.068, .045, .026) * bell((ciliary - .082) * 43.) * S(.31, .67, lace);
    iris += vec3(.158, .119, .065) * lobes * needles * bell(ciliary * 8.);
    iris *= .25 + .75 * S(.007, .117, ring);
    iris *= 1. - .87 * S(.78, 1., rim);
    iris += vec3(.032, .029, .021) * bell((rim - .89) * 32.) * (.21 + .67 * slim) * lace;
    iris += vec3(.026, .019, .011) * bell((ring - .051) * 23.) * coal;
    float bounce = .33 + .52 * sat(.38 - .53 * q.y + .21 * q.x);
    iris *= bounce * (.5 + .5 * sat(dot(norm, L)));
    vec3 pupil = vec3(.00037, .00061, .00086) * (.56 + .72 * deep);
    vec3 pigment = mix(pupil, iris, S(-.019, .017, ring));
    vec2 v = q + vec2(.028 * noise(q * 11.), .06 * noise(q * 5.4));
    float veins = (1. - S(.002, .029, abs(sin(v.y * 26. + .81 * sin(v.x * 5. + .7) + v.x * 5.)))) *
                  S(.27, .71, noise(q * 31.));
    vec3 white = vec3(.021, .027, .033) * (.47 + .54 * fb(v * 7.) + .32 * tread);
    white *= .48 + .53 * S(.991, 1.41, rim);
    white *= 1. - .49 * veins;
    white += vec3(.029, .019, .013) * S(.38, .73, fb(v * 5.)) * S(.991, 1.38, rim);
    return mix(pigment, white, S(.913, 1.086, rim));
}
vec3 cornea(Wh i, vec3 v, vec3 light) {
    float side = i.id == 6 ? 1. : -1.;
    vec2 p = i.local.xy - ORBIT;
    float len = length(p);
    float vign = sat(1. - sq(len / .046));
    vec2 grad = p * (1. / sqrt(max(.00001, ER * ER - len * len)) + .0304 * vign / sq(.046));
    vec3 N = normalize(vec3(grad, 1.));
    vec3 V = undoOrientation(v, side);
    vec3 n = normalWorld(N, side);
    vec3 ray = refract(-V, N, .965);
    vec2 aim = gaze();
    vec3 axis = normalize(vec3(aim, 1.));
    vec3 hor = normalize(vec3(1., 0., -aim.x));
    vec3 ver = cross(axis, hor);
    vec3 surface = vec3(p, abs(i.local.z) - 1.076);
    float travel = max(.0, (dot(surface, axis) - .0717) / max(.15, -dot(ray, axis)));
    vec3 irisHit = surface + ray * travel;
    vec2 iris = vec2(dot(irisHit, hor), dot(irisHit, ver)) / .0382;
    vec2 rim = eyelids(p);
    float edge = max(rim.x, rim.y);
    vec3 pigment = stroma(iris, p, light, n);
    float pool = S(-.0004, .0083, -edge);
    float over = S(.0, .037, -rim.x);
    pigment *= mix(.24, 1., pool) * (.24 + .76 * over);
    // Trace the reflection out to the same surface as the rest of the shot.
    vec3 refl = reflect(-v, n);
    vec2 seaHit = i.p.xz + vec2(.977 * T, 0.) + (u.sky.y - i.p.y) * refl.xz / max(.23, refl.y);
    vec3 wave = glassWave(seaHit, T * .714);
    vec3 small = glassWave(seaHit * 2.788 + 18.1, T * 1.313);
    vec2 capillary = glassWave(seaHit * 6.09 + 2.74, T * 1.947).yz;
    vec2 slopes = (wave.yz + .69 * small.yz + .491 * capillary) * 2.16;
    vec3 surfN = normalize(vec3(-slopes.x, 1, -slopes.y));
    float coverage = S(.633, .75, dot(refl, surfN)) * S(.19, .62, refl.y);
    vec3 incoming = refract(refl, -surfN, 1.333);
    vec3 above = refract(light, vec3(0, -1, 0), 1.333);
    float caustic = distance(above, incoming);
    vec3 reflections = vec3(.0017, .0052, .0071) * (.43 + .67 * sat(refl.y));
    reflections += vec3(.039, .085, .125) * coverage * (.38 + .45 * incoming.y + .62 * small.x);
    reflections +=
        vec3(.82, .936, 1.) * coverage * (.0038 / (.016 + sq(caustic)) + 3.6 * bell(caustic * 12.));
    reflections += vec3(.57, .86, 1.) *
                   (.081 * bell(distance(refl, light) * 17.) + .056 * bell(distance(refl, light) * 5.));
    float fresnel = .617 + 1.61 * pow(1. - sat(dot(n, v)), 2.21);
    float shade = S(.0005, .007, -rim.x) * S(.0001, .004, -rim.y);
    float film = fb(vec2(refl.x * 8., refl.y * 22.) + vec2(.47 * T, 0.));
    reflections += vec3(.011, .032, .049) * S(.14, .58, refl.y) * (.01 + .71 * film);
    reflections += vec3(.64, .88, .96) * bell((refl.y - .381 - .133 * film + .102 * refl.x) * 18.) *
                   S(.42, .749, film) * .165 * bell(refl.x * 2.);
    reflections += vec3(.018, .032, .039) * bell((refl.y + .45) * 10.) * S(.46, .81, film);

    vec3 c = pigment + reflections * fresnel * shade;
    c += vec3(.003, .007, .009) * bell((length(iris) - .927) * 22.) * (.39 + film) * shade * pool;
    float midline = bell((refl.y - .359) * 8.1);
    float skyFloor = bell((refl.y - .531) * 6.3);
    c += vec3(.005, .016, .024) * (.43 + .79 * wave.x) * skyFloor * shade;
    c += vec3(.002, .005, .01) * midline * shade;

    // The wider shots integrate the highlight as a band below the size of a pixel.
    if (T < 8.5 || T >= 12.5) {
        float gloss = bell((edge + .0032) * 912.) + .27 * bell((edge + .0058) * 821.);
        float glint = bell((edge + .0023 + .0011 * film) * 1450.);
        c += vec3(.039, .075, .096) * glint * (.28 + .72 * S(.28, .82, film + .21 * refl.y)) * shade;

        c +=
            vec3(.041, .069, .088) * gloss * (.21 + .87 * sat(refl.y)) * (.21 + 1.11 * film) * sqrt(pool);
        return c;
    }
    // The thin fluid meniscus breaks into receding arcs along the inner lid.
    float fluid = fb(p * vec2(153., 437.) + 1.9);
    float breakUp = fb(p * vec2(803., 692.) + fluid);
    float flux = .24 * film + .56 * fluid + .2 * breakUp;
    float rimZ = edge + .00023 + .0017 * fluid + .00075 * breakUp;
    float beam = bell(rimZ * mix(707., 1716., flux));
    float damp = bell((edge + .0001) * 327.);
    float mask = S(.388, .642, flux + .066 * refl.y);
    vec3 lid = vec3(.004, .0068, .010) * (.56 + fluid + .51 * breakUp);
    lid += vec3(.013, .006, .003) * S(.024, .063, abs(p.x)) * fluid;
    c += lid * damp * (.56 + .73 * fluid);
    c += vec3(.017, .033, .041) * beam * (.032 + .83 * mask * mask) * (.32 + .81 * sat(refl.y + .17));
    c += vec3(.009, .016, .022) * bell((rimZ + .0017 * fluid) * 695.) * (.12 + mask) * shade * sqrt(pool);
    c += vec3(.081, .122, .152) * bell((rimZ + .00048) * 2816.) * S(.598, .688, flux + .057 * refl.y) *
         shade;
    return c;
}
// Fine relief and pigmentation in the tissue surrounding the eye.
vec3 cells(vec2 p) {
    vec2 a = floor(p);
    vec2 f = fract(p);
    float d0 = 9., d1 = 9., seed = 0.;
    for (int j = -1; j <= 1; j++)
        for (int k = -1; k <= 1; k++) {
            vec2 id = vec2(k, j);
            vec2 pt = a + id;
            vec2 rel = id + .091 + .818 * vec2(hash(pt), hash(pt + 23.)) - f;
            float d = dot(rel, rel);
            if (d < d0) {
                d1 = d0;
                d0 = d;
                seed = hash(pt + 57.);
            } else
                d1 = min(d1, d);
        }
    return vec3(sqrt(d0), sqrt(d1) - sqrt(d0), seed);
}
vec3 detailSkin(vec2 q, vec2 lips) {
    vec2 p = q;
    float close = blink();
    p.y += .0032 * sin(38. * q.x + .6) + .0016 * sin(92. * q.x + q.y * 14.9);
    p.y += .0036 * sin(42. * q.y + 23. * q.x) * cos(12. * q.x);
    p.y += close * .005 * S(-.054, .021, q.y) * bell(q.y * 14.) * bell(q.x * 15.);
    float warp = fb(p * 71.);
    vec2 foldUV = p + vec2(.0048 * warp, .0025 * noise(p * 116.));
    float temper = fb(p * 155. + warp * 3.71);
    float fiber = fb(p * vec2(427., 819.) + vec2(temper, warp) * 4.11);
    vec2 cw = foldUV * vec2(274., 491.) + vec2(temper * 2.6, warp * 2.2 + fiber * .51);
    vec3 matrix = cells(cw);
    vec3 scale = cells(foldUV * vec2(46., 97.) + warp * .71 + .32 * temper);
    vec3 spots = cells(p * 376. + warp * .2 + .218 * temper);
    float fissure = bell(matrix.y * 9.5) * S(.42, .86, matrix.z) * S(.27, .66, temper);
    float microcut = bell(scale.y * 23.) * S(.59, .88, scale.z) * S(.37, .72, temper);
    float pore = bell(spots.x * 9.) * S(.47, .87, spots.z);
    float tick = bell((spots.x - .116) * 17.) * S(.76, .969, spots.z) * S(.23, .76, temper);
    float support = fb(p * vec2(66., 167.) + warp * 3.18);
    float flakes = S(.57, .84, support + matrix.z * .046) * S(.34, .68, warp);
    float edge = max(lips.x, lips.y);
    float veins = 0.;
    float ca = max(.0, abs(q.x) - .054);
    float sx = q.x > 0. ? 1. : -1.;
    for (int j = 0; j < 6; j++) {
        float f = float(j);
        float theta = (f - 2.55) * .248 + .048 * sin(4.1 * f + sx);
        float line =
            p.y - (theta - .083 * sx) * ca + .005 * sx - .008 * sin(ca * 39. + f * .82 + 2. * sx);
        line += .0031 * warp - .0023 * support + .00072 * temper;
        float span = .036 + .079 * sq(sin(f * 1.7 + sx));
        veins += bell(line / (.00053 + .00127 * abs(sin(f + 52. * ca)))) * bell((ca - .021) / span) *
                 S(.0, .014, ca) * (.56 + .41 * support);
    }
    float fold = bell((edge - .0112 - .0043 * warp) * 581.) * bell(q.x * 12.);
    float h = -.000085 * fissure - .00021 * microcut - .00021 * pore + .00007 * tick - .00085 * veins +
              .00019 * (matrix.z - .5) * temper + .00042 * support - .00051 * fold + .00023 * temper +
              .00016 * fiber;
    float ao = (1. - .23 * fissure) * (1. - .49 * microcut) * (1. - .36 * pore) * (1. - .42 * veins) *
               (1. - .4 * fold) * (.74 + .34 * fiber + .17 * temper);
    return vec3(h, ao, .38 * flakes + .44 * tick + .048 * microcut + .069 * S(.62, .83, fiber));
}
