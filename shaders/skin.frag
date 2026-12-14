out vec4 color;
vec3 shellLight(Wh i, vec3 n, vec3 V, vec3 L, float shade) {
    float h = i.uv.x, a = i.uv.y;
    float mineral = .64 + .36 * i.local.x + .214 * cos(a * 6. + i.local.y) +
                    .094 * sin(a * 31. - 2. * h) + .047 * sin(h * 27.);
    vec3 calcareous = mix(vec3(.174, .148, .112), vec3(.417, .399, .345), mineral);
    float open = S(4.44, 5.8, h);
    vec3 alb = mix(calcareous, vec3(.043, .026, .017), open);
    float occ = S(.33, 2.1, h) * (.73 + .24 * S(2., 3.8, h));
    vec3 fill = vec3(.114, .197, .237) * (.45 + .43 * sat(n.y));
    vec3 key = vec3(.537, .744, .818) * sat(dot(n, L)) * shade;
    return alb * (fill + key) * (.043 + .83 * occ) * (.43 + .56 * mineral) * (.61 + .39 * i.local.x);
}

float scar(vec2 p, vec2 a, vec2 b, float w) {
    vec2 d = b - a;
    float h = dot(p - a, d) / dot(d, d);
    float q = length(p - a - d * sat(h));
    return bell(q / max(.0001, w * (.12 + .88 * sqrt(sat(h * (1. - h) * 4.)))));
}
// Lobed clusters of worn coronulid shells on the lower jaw.
float colony(vec2 p, float seed, float grit) {
    vec2 ij = floor(p);
    float hit = 0.;
    for (int j = -1; j <= 1; j++)
        for (int i = -1; i <= 1; i++) {
            vec2 cell = ij + vec2(i, j);
            vec4 r = dice(uint(int(cell.x) * 21941 + int(cell.y) * 28138 + int(357. * seed)));
            vec2 rel = p - cell - r.xy;
            float a = atan(rel.y, rel.x);
            float d =
                length(rel) / (.132 + .381 * sq(r.z)) + .21 * (grit - .5) + .063 * sin(a * 6. + r.x);
            float shell = sat(.973 - .35 * d + .17 * cos(a * 6. + r.x)) * (.29 + .71 * S(.24, .61, d)) *
                          (1. - S(.86, 1.08, d));
            hit = max(hit, shell * S(.11, .42, r.w));
        }
    return hit;
}
// The globe stays in the moving head frame. Turn view rays back into its local space.
vec4 skin(Wh i) {
    vec3 v = normalize(u.cam.xyz - i.p);
    vec3 n = normalize(i.n);
    if (dot(n, v) < 0.)
        n = -n;
    vec3 L = normalize(u.light.xyz);
    float dist = distance(i.p, u.cam.xyz);
    if (i.id == 8) {
        float visibility = shade(i.p + .017 * n);
        vec3 shells = shellLight(i, n, v, L, visibility);
        vec3 fog = seaRadiance(-v, dist, u.cam.xyz);
        float depth = dot(i.p - u.cam.xyz, u.fw.xyz);
        return vec4(shells * transmission(dist) + fog, abs(u.extra.x * (1. / depth - 1. / u.bg.z)));
    }
    if (i.id >= 6) {
        vec2 aperture = eyelids(i.local.xy - ORBIT);
        if (max(aperture.x, aperture.y) > .00195 || blink() > .977)
            discard;
        vec3 colour = cornea(i, v, L);
        vec3 fog = seaRadiance(-v, dist, u.cam.xyz);
        return vec4(colour * transmission(dist) + fog, 0.);
    }
    float x = i.uv.x, a = i.uv.y;
    float th = asin(clamp(sin(a), -1., 1.));
    vec2 uv = vec2(i.local.x, th);
    if (i.id != 0)
        uv = i.id <= 2 ? vec2(x * 3.7, cos(a) * .53) : vec2(x * 2.1, cos(a) * .69);
    uv += u.frame.w * 33.;
    vec2 eye = i.local.xy - ORBIT;
    float edge = th - arc(x);
    float shadowed = cover(i.p + n * .015);
    vec2 puv = uv + vec2(.049 * noise(uv * 4.2), .035 * noise(uv * 6.1 + 1.));
    float warp = fb(uv * 2.23);
    float blotch = fb(puv * vec2(2.91, 4.6) + warp);
    float fine = fb(puv * 31.8 + warp * 2.);
    float pock = noise(uv * 327. + warp * 4.2);
    float pores = fb(puv * 181. + fine * 3.1);
    float age = fb(uv * vec2(22., 167.) + blotch * 9.7 + warp * 11.);
    float fineLines = fb(uv * vec2(104., 37.) + fine * 4.);
    float mottle = fb(puv * vec2(9., 21.) + blotch * 1.8) + .24 * (fine - .5);
    float whitening = 0., micro = (.25 + .75 * fine) * (.73 + .54 * pock);
    float throat = 0., seam = 0., contact = 1., fold = 0., freckles = 0., barnacle = 0.;
    float marks = 0.;
    vec3 dermis = vec3(0., 1., 0.);
    float gate = i.id == 0 ? (1. - S(.179, .523, length(eye))) * (1. - S(1.55, 4., dist)) : 0.;
    if (gate > .0)
        dermis = mix(dermis, detailSkin(eye, eyelids(eye)), gate);
    if (i.id == 0) {
        throat = (1. - S(.391, .546, x)) * S(.112, .312, -edge) * S(.012, .073, x);
        float turn = groove(x, th) + .089 * blotch + .029 * fine;
        float grooveD = abs(fract(turn + .5) - .5);
        float fw = fwidth(turn);
        fold = (1. - S(.027, .109 + fw * .4, grooveD)) * throat * (1. - S(.23, .63, fw));
        seam = (1. - S(.223, .246, x)) * bell(edge * 36.);
        float marbling = .48 * (blotch - .5) + .26 * (mottle - .46) + .12 * (fine - .5);
        float lip = th + .994 + .197 * sin(12. * x) + .087 * sin(31. * x + .24) + marbling * .86 -
                    .106 * u.frame.w;
        whitening = 1. - S(-.053, .053, lip);
        whitening *= S(.046, .159, x) * (1. - S(.54, .87, x));
        whitening += .147 * S(.603, .844, mottle + .19 * blotch) * throat;
        whitening += .154 * S(.718, .88, mottle * .5 + .58 * fine + .166 * blotch) * S(.31, .6, -th) *
                     (1. - S(.24, .89, x));
        whitening +=
            .171 * S(.62, .831, blotch + .157 * mottle) * bell((edge + .18) * 24.) * (1. - S(.11, .2, x));
        whitening +=
            .34 * bell((edge + .105) * 42.) * (1. - S(.13, .249, x)) * S(.43, .69, blotch + .2 * fine);
        float tub = nodules(x, th);
        float stamp = bell((edge + .228) * 3.9) * (1. - S(.022, .189, x));
        stamp += .49 * bell((th - 1.56) * 4.8) * (1. - S(.12, .213, x));
        freckles = S(.011, .048, tub);
        float mass = stamp * (.62 * freckles + .64 * warp + .93 * blotch + .34 * fine);
        if (mass > .44) {
            vec2 cell = uv * vec2(25., 16.) + vec2(.223 * warp, .31 * blotch) + .09 * mottle;
            float clumps = .32 + .68 * S(.17, .73, blotch + .61 * (mottle - .48));
            barnacle = (colony(cell, 11., pores) + .73 * colony(cell * 1.72, 27., pores)) *
                       S(.516, 1.21, mass) * clumps;
        }
        barnacle *= .288 * (1. - u.frame.w);
        float nostril = ventDetail(x, th);
        contact *= 1. - .956 * bell(nostril * 1.37);
        contact *= 1. - .81 * seam;
        vec2 fin = i.local.xy - vec2(1.76, -.509);
        float join = length(fin * vec2(1.38, 2.86));
        contact *= 1. - .48 * bell(join) * S(.38, .94, abs(i.local.z));
        contact *= 1. - .24 * bell(length((fin + vec2(.269, .296)) * vec2(.86, 2.44))) *
                            S(.51, .96, abs(i.local.z));
        vec2 q =
            eye + vec2(.013 * blotch, .008 * fine + .012 * warp + .004 * age + .022 * sin(eye.x * 11.4));
        for (int j = 0; j < 4; j++) {
            float r = float(j) * .027;
            marks +=
                scar(q, vec2(-.54 + .61 * r, .126 + r), vec2(-.218 + .45 * r, .282 + r * .65), .0039);
            marks += scar(q, vec2(1.09 + r, .52), vec2(1.39 + r, .11), .0079);
            marks += scar(q, vec2(-2.19 + r, .24), vec2(-1.36 + r, .54), .009);
        }
        marks += scar(q, vec2(.18, -.036), vec2(.55, .086), .00355);
        marks += scar(q, vec2(.86, -.13), vec2(1.21, .027), .008);
        marks *= .041 + .76 * age + .27 * fine;
        marks *= 1. - u.frame.w * .93;
        float wrinkles =
            sin(164. * length(eye * vec2(.49, 1.38)) + blotch * 8.9 + fine * 2.1 + sin(eye.x * 22.));
        float ageGate = bell(length(eye) * 1.28);
        contact *= .97 + .31 * (pores - .39);
        contact *= 1. - ageGate * (.44 * S(.59, .78, age) + .39 * S(.67, .86, fineLines));
        contact *= 1. - .37 * bell(length(eye * vec2(.73, 1.23)) * 9.);
        marks += ageGate * (.164 * S(.681, .89, pores) + .08 * S(.62, .84, age));
        contact *= 1. - .059 * wrinkles * bell((length(eye) - .124) * 6.6);
    } else if (i.id <= 2) {
        float side = i.id == 1 ? 1. : -1.;
        float root = 1. - S(.087, .271, x);
        vec3 shoulder = orient(normalize(vec3(.11, -.377, side)));
        if (dot(n, shoulder) > .0)
            n = normalize(mix(n, shoulder, root * .76));
        float torn = .41 * blotch + .33 * warp + .29 * mottle + .122 * fine + .048 * u.frame.w;
        whitening = S(.36, .69, torn + cos(a) * .21 + sin(a) * (-.174) + .13 * x) * S(.027, .39, x);
        whitening += .88 * S(.65, .95, cos(a)) * S(.36, .59, mottle + .2 * blotch) * S(.04, .24, x);
        contact *= .59 + .41 * S(.05, .386, x);
        float dots = S(.66, .78, blotch * .43 + mottle * .681 + .123 * (fine - .5));
        whitening *= 1. - dots * .721;
        whitening += .46 * S(.43, .71, blotch + .09 * fine) * S(.66, .92, -sin(a)) * S(.10, .42, x);
        marks += .284 * S(.61, .94, fine) * S(.74, .98, cos(a));
        barnacle = S(.82, .94, cos(a)) * S(.54, .74, mottle) * S(.64, .84, fine);
    } else if (i.id < 5) {
        whitening = S(.13, .24, -sin(a)) * (1. - S(.64, .96, x)) *
                    (1. - S(.41, .68, blotch * .7 + mottle * .3 + .22 * cos(a)));
        whitening += .42 * S(.63, .84, mottle) * S(.81, .92, -cos(a));
    }
    float mutation = .443 + .417 * blotch + .372 * mottle + .316 * warp + .107 * u.frame.w;
    float flecks = S(.678, .88, mottle * .62 + fine * .38 + .078 * blotch);
    float pits = S(.74, .94, pock) * S(.36, .58, mottle);
    float spots = S(.655, .795, fine * .591 + mottle * .409 + .147 * (warp - .32));
    float pale = S(.53, .87, blotch + .29 * warp);
    if (i.id == 0 && u.frame.w < .1) {
        vec2 q = uv + vec2(.006 * blotch, .009 * fine + .002 * age);
        float abrasions = 0.;
        for (int j = 0; j < 3; j++) {
            float r = float(j);
            abrasions += scar(q, vec2(.769 - .073 * r, .691 + .018 * r),
                              vec2(1.605 + .048 * r, .586 + .024 * r), .004 + .002 * r);
            abrasions += scar(q, vec2(-3.13 - .048 * r, -.043 + .024 * r),
                              vec2(-2.53 + .023 * r, .456 + .015 * r), .006);
        }
        vec2 coords = uv * vec2(1.78, 2.52);
        vec2 tile = floor(coords);
        vec2 local = fract(coords) - .5 + .55 * (vec2(hash(tile), hash(tile + 7.32)) - .5);
        float scale = hash(tile + 12.73);
        float ring = length(local * vec2(1.321, 1.)) - .055 - .051 * scale + .023 * (fine - .5);
        float healed = bell(ring * 69.) * (.36 + .64 * mottle) + .27 * (1. - S(-.068, .013, ring));
        marks += .579 * abrasions * (.16 + .84 * age) +
                 healed * S(.813, .96, scale) * (.78 + .28 * fine) * S(.28, .39, x);
    }
    marks += .357 * spots * pale * (1. - u.frame.w * .58);

    vec3 albedo = vec3(.042, .049, .055) * pow(mutation, 1.52);
    albedo += vec3(.089, .082, .063) * (marks * .828 + flecks * .817 + freckles * .19);
    albedo = mix(albedo, vec3(.669, .621, .559) * (.561 + .38 * blotch + .20 * mottle), sat(whitening));
    albedo *= 1. - .478 * fold;
    albedo *= .72 + .41 * micro - .14 * pits;
    albedo = mix(albedo, vec3(.78, .622, .404), sat(barnacle * 1.39));
    // Surface gradients include pits, long marks and the crest of each pleat.
    float height = dermis.x * .635 + .003 * blotch + .0012 * fine + .00031 * pock + .00042 * pores +
                   .00056 * marks + .00049 * age + .012 * barnacle - .0022 * fold;
    vec3 X = dFdx(i.p), Y = dFdy(i.p);
    vec3 A = cross(Y, n), B = cross(n, X);
    float det = dot(X, A);
    vec3 grad = (A * dFdx(height) + B * dFdy(height)) * sign(det) / max(.0000000001, abs(det));
    n = normalize(n - grad * min(1., .42 / max(.001, length(grad))));
    float up = sat(.51 + .49 * n.y);
    float direct = sat(dot(n, L));
    vec3 refl = reflect(-v, n);
    float rim = pow(1. - sat(dot(n, v)), 4.) * (1. - .74 * throat);
    float caust = lightFlux(i.p);
    float closeGate = 1. - S(1., 2.28, dist);
    vec2 current = i.p.xz - u.light.xz * i.p.y + vec2(.604 * T, 0.);
    float cloud =
        sin(.907 * current.x + 1.31 * current.y + .66 * sin(1.73 * current.y - .52 * T) - T * .873);
    float rawSun = .662 + .521 * noise(current * .917 + T * .267) + .187 * cloud;
    float sun =
        shadowed * (.46 + .54 * min(3.58, caust)) * mix(rawSun, .66 + .15 * cloud, .96 * closeGate);

    vec3 ambient = mix(vec3(.072, .146, .203), vec3(.299, .438, .523), up * up);
    float skyRim = pow(sat(.48 + .52 * refl.y), 4.);
    float litShoulder = 1. - S(.0, .4, abs(u.anim.z));
    ambient += vec3(.023, .038, .048) * sat(n.z) * litShoulder;
    vec3 incoming = vec3(1.54, 1.27, 1.16) * exp(-vec3(.134, .072, .04) * max(.0, u.sky.y - i.p.y));
    albedo += vec3(.064, .058, .045) * dermis.z;
    vec3 c = albedo * (ambient + incoming * direct * sun);
    float grazingLight = pow(1. - sat(dot(v, n)), 3.55) * S(-.08, .381, dot(n, L)) * shadowed;
    c += vec3(.031, .059, .069) * grazingLight * (.55 + .45 * sat(caust));
    float wrap = sat((dot(n, L) + .332) / 1.332);
    float sheen = pow(sat(dot(n, normalize(L + v))), 23.);
    float indirect = (.65 + .35 * shadowed) * (.42 + .58 * sun);
    c += albedo * vec3(.115, .135, .16) * wrap * indirect;
    c += vec3(.045, .076, .094) * sheen * indirect * (.56 + .41 * blotch) * (1. - .706 * closeGate) *
         (1. - .51 * whitening);

    c += gate * albedo * vec3(.055, .076, .103);
    vec3 spec = vec3(.257, .409, .48) * pow(sat(refl.y * .66 + .34), 3.) * (.023 + .51 * rim);
    spec += incoming * pow(sat(dot(refl, L)), 38.) * (.25 + .92 * rim) * sun;
    spec += vec3(.018, .049, .073) * rim;
    spec += vec3(.011, .021, .031) * skyRim * (.14 + .61 * pale) * (.61 + .41 * caust);
    spec += vec3(.013, .026, .035) * rim * sat(n.y + .63) * min(caust, 2.4);
    c +=
        spec * (.54 + .61 * fine) * (1. - .275 * closeGate) * (1. - .66 * barnacle) * (1. - .46 * throat);
    c *= contact * dermis.y;
    if (i.id == 0 && length(eye) < .146) {
        vec2 lips = eyelids(eye);
        float edge = max(lips.x, lips.y);
        float shadow = exp(-max(.0, edge) * 558.);
        c *= 1. - .631 * shadow;
        float creaseInner = bell((edge - .00041) * 382.);
        c += vec3(.008, .007, .0063) * creaseInner * (.31 + 1.24 * fine);
        c += vec3(.024, .017, .011) * bell((abs(eye.x) - .059) * 123.) *
             bell((eye.y + .13 * eye.x) * 124.) * (.3 + pores);
        c *= 1. - .59 * bell((edge - .012) * 395.) * bell(eye.x * 13.);
        float seamNoise = fb(eye * vec2(265., 127.));
        float wet = bell((edge - .0032 + .0008 * (seamNoise - .52)) * 782.);
        float water = S(.15, .94, seamNoise + .22 * pores);
        c += vec3(.032, .057, .072) * wet * (.13 + .87 * water) * sat(.61 + n.y * .47);
        c += vec3(.076, .099, .123) * bell((edge - .0049) * 1132.) *
             S(.61, .92, seamNoise + .26 * pores) * (.51 + .47 * n.y);
        c *= 1. - .18 * S(.014, .025, edge) * bell((edge - .028) * 56.) * (1. - water);
    }
    c *= transmission(dist);
    c += seaRadiance(-v, dist, u.cam.xyz);
    float depth = dot(i.p - u.cam.xyz, u.fw.xyz);
    float focus = abs(u.extra.x * (1. / depth - 1. / u.bg.z));
    if (i.id == 0 && T >= 8.5 && T < 12.5)
        focus *= S(.044, .159, length(eye));
    return vec4(c, focus);
}
void main() {
    color = skin(Wh(vec4(0), posWorld, normalWorldV, skinUV, original, part));
    if (any(isnan(color)) || any(isinf(color)))
        color = vec4(.005, .012, .022, 0.);
}
