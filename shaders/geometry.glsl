uniform ivec3 mesh;
// Interpolate height and width along the spine.
vec4 shape(float x) {
    const vec4 pr[17] = vec4[](
        vec4(0, 0, 0, .27), vec4(.346, .76, .88, .206), vec4(.473, .936, 1.023, .169),
        vec4(.58, 1.003, 1.113, .118), vec4(.866, 1.132, 1.173, .075), vec4(1.066, 1.258, 1.189, .029),
        vec4(1.162, 1.281, 1.155, 0), vec4(1.191, 1.197, 1.067, 0), vec4(1.118, 1.039, .936, .01),
        vec4(1.032, .911, .801, .027), vec4(.916, .743, .639, .041), vec4(.848, .604, .487, .039),
        vec4(.629, .479, .357, .031), vec4(.465, .392, .262, .017), vec4(.336, .331, .224, .0),
        vec4(.24, .259, .248, -.012), vec4(.035, .035, .18, -.013));
    float t = min(x * 16., 15.99999);
    int i = int(t);
    float f = fract(t);
    vec4 a = pr[max(0, i - 1)], b = pr[i], c = pr[i + 1], d = pr[min(16, i + 2)];
    vec4 q = b + .5 * f * (c - a + f * ((2. * a - 5. * b + 4. * c - d) + f * (3. * (b - c) - a + d)));
    if (i == 0)
        q.xyz = mix(pow(f, .453) * c.xyz, q.xyz, S(.79, 1., f));
    return q;
}
float globeZ(vec2 xy) {
    float d = length(xy);
    return 1.076 + sqrt(max(.00004, ER * ER - d * d)) + .0076 * sq(sat(1. - sq(d / .046)));
}
float cheek(vec2 p) {
    vec2 r = vec2(p.x, p.y + .079 * p.x + .005 * sin(24. * p.x + .4));
    float a = length(r * vec2(.54, 1.1));
    float above = bell((r.y - .085 + .714 * sq(p.x - .022)) * 20.) * bell((p.x - .021) * 4.83);
    float pad = bell((r.y + .069 - .27 * sq(p.x + .017)) * 26.) * bell((p.x + .019) * 5.21);
    float brow = .024 * above + .021 * pad - .004 * bell(a * 8.);
    float old = .721 - u.frame.w * .43;
    float y =
        r.y + .005 * sin(p.x * 25. + 1.6) + .0027 * sin(r.y * 64. - p.x * 9.) + .0047 * noise(p * 42.);
    float d = length(vec2(p.x * .486, y * 1.09));
    float w = .79 + .44 * noise(r * 43.);
    float rim = .0026 * bell((d - .052) * 136.) - .0042 * bell((d - .063) * 197.);
    rim += .0018 * bell((d - .082) * 98.) - .0034 * bell((d - .089) * 158.) * bell((r.x + .05) * 6.9);
    rim += .0018 * sin(d * 197. + 1.92 * sin(p.x * 19.)) * (1. - S(.081, .183, d));
    return brow + rim * w * old;
}
float orbitalSurface(vec2 p, float z) {
    float d = length(p);
    if (d >= .144)
        return z;
    vec2 lips = eyelids(p);
    float edge = max(lips.x, lips.y);
    float closed = blink();
    float f = bell(p.x * 12.);
    float up = S(-.005, .005, lips.x - lips.y);
    float thick = mix(.00389, .00458, up) * (.864 + .125 * sin(p.x * 179.)) + .0008 * f;
    float flex = .0018 * sin(p.x * 99. + .3) + .0014 * sin(157. * p.x + .1);
    float fold = (.0031 + .00035 * up + .57 * flex) * bell((edge - .0067 - .71 * flex) * 124.);
    fold -= .0026 * bell((edge - .0158 - .0031 * up - flex) * 248.);
    fold += .0013 * bell((edge - .022 - .002 * up - flex) * 235.);
    fold += .00058 * (noise(p * 378.) - .46);
    float pad = globeZ(p) + thick + fold;
    float t = globeZ(p) + .00465;
    float diff = z - t;
    float merge = .5 * (z + t + sqrt(sq(diff) + .000063));
    z = mix(z, merge, 1. - S(.068, .082, d));
    float dome = pad - .0124 * (1. - S(-.0019, .00205, edge));
    dome -= .00171 * closed * bell(edge * 404.);
    float w = (1. - S(.052, .078, d)) * (1. - S(.005, .031, edge));
    w = max(w, (1. - S(.0002, .006, edge)) * (1. - S(.065, .07, d)));
    z = mix(z, dome, w);
    return z;
}

vec3 local(float x, float a, int id) {
    float ph = u.anim.w;
    vec3 p;
    if (id == 0) {
        vec4 w = shape(x);
        vec2 v = prop(a);
        float young = u.frame.w;
        float forehead = bell((x - .12) * 8.21) * S(.002, .054, x);
        w.x += .087 * young * forehead;
        w.y += .041 * young * forehead;
        w.z += .072 * young * forehead;
        float th = asin(clamp(v.y, -1., 1.));
        float l = th - arc(x);
        float jaw = 1. - S(.225, .254, x);
        vec3 base = vec3(5.8 - 11.55 * x, w.w + v.y * (v.y >= 0. ? w.x : w.y), v.x * w.z);
        vec2 eye = socket(x, th);
        float e = length(eye * vec2(.72, 1.28));
        float mouth = .064 * bell(30. * l) + .043 * bell(12. * l) - .063 * bell(13. * (l + .094)) -
                      .023 * bell(18. * (l - .082));
        vec2 orbit = base.xy - ORBIT;
        float brow = 0.;
        if (abs(orbit.x) < .84 && abs(orbit.y) < .65)
            brow = cheek(orbit);
        float chin = .125 * bell((th + .88) * 3.7) * bell((x - .019) * 57.);
        float head = .064 * bell((th - 1.57) * 5.3) * S(.026, .106, x) * (1. - S(.22, .39, x));
        float vent = groove(x, th);
        float throat = S(.024, .094, x) * (1. - S(.328, .568, x)) * S(.13, .26, -l);
        float pleat = throat * (.0045 - .0076 * pow(max(1.e-6, .5 + .5 * cos(TAU * vent)), 2.16));
        float h =
            (head + jaw * (-mouth + .048 * S(.016, .14, -l)) + brow + chin + pleat) * S(.0001, .015, x);
        if (x < .26)
            h += nodules(x, th);
        h += .104 * bell((x - .342) * 16.8) * bell((th + .405 - .25 * (x - .342)) * 3.6);
        h += .018 * bell((th + .196) * 6.) * bell((x - .475) * 10.);
        h += .016 * bell((th + .623) * 7.) * bell((x - .369) * 12.);
        h += .013 * bell((th - 1.57) * 12.) * S(.26, .77, x);
        float holes = ventDetail(x, th);
        h += .096 * bell((x - .216) * 24.) * bell((th - 1.568) * 3.86);
        h += .018 * bell((holes - 1.52) * 1.47) - .048 * bell(holes * 1.26);
        h += .037 * bell((x - .192) * 85.) * bell((th - 1.563) * 3.4);
        h += .007 * bell((x - .32) * 13.) * bell((th - 1.56) * 27.);
        if (u.frame.w > .5)
            h *= mix(.623, .971, bell(length(orbit) * 5.2));
        h += .008 * (noise(vec2(x * 35., th * 5.)) - .5);
        h += .0045 * (noise(vec2(x * 151., th * 13.)) - .5) * S(.009, .031, x);
        h += .009 * bell((x - .69) * 6.) * sin(16. * th + 5. * x);
        h += .009 * (noise(vec2(x * 212., th * 22.)) - .5) * (1. - S(.06, .158, x));
        p = base;
        p.yz += h * v.yx;
        if (length(orbit) < .29) {
            p.y = base.y + h * v.y * (S(.073, .205, length(orbit)));
            p.z = sign(p.z) * orbitalSurface(orbit, abs(p.z));
        }
        if (x < .285)
            p.y -= .068 * bell((x - .102) * 12.) * max(0., v.y);
    } else if (id >= 6) {
        vec2 xy = .071 * x * prop(a);
        p = vec3(ORBIT + xy, (id == 6 ? 1. : -1.) * globeZ(xy));
    } else if (id <= 2) {
        float side = id == 1 ? 1. : -1.;
        float v = x, q = cos(a), h = sin(a);
        float sweep = .248 * sin(ph * .67 + side * .21) + .17 * side + .067 * cos(ph * .92 - .43);
        float shift = ph * .686 + side * .32 - .8;
        float drop = .646 + .203 * sin(shift) - .18 * v + .068 * side;
        drop += .089 * v * sin(shift - .87 * v) + .042 * cos(ph * .38 + side * .88);
        drop += u.frame.w * (.109 * sin(1.18 * ph - side * .719 - .95 * v) + .011);
        float D = 3.478 - .41 * sweep - .201 * u.frame.w;
        float w = (.549 + .159 * bell((v - .406) * 5.) + .059 * bell(v * 7.) - .072 * S(.62, 1., v)) *
                  pow(sat(1. - pow(v, 2.36)), .673);
        float scallop = v * 64. + 1.57 * sin(8. * v) + .44 * cos(v * 18.) + .33 * side;
        float edge = (.054 * sin(scallop) + .019 * cos(v * 98. + side) + .009 * sin(v * 177.)) * sat(q) *
                     sat(q) * S(.09, .22, v) * (1. - S(.82, 1., v));
        edge += .0082 * sat(-q) * sin(v * 107. + v * v * 62.) * v;
        float chord = q * w + edge;
        float depth = (.413 - .201 * v + .129 * bell((v - .078) * 12.)) * w * h;
        float beta =
            -.26 + .42 * v + .248 * sin(ph * .653 - 1.76 * v) + .165 * sq(v) * cos(ph * .748 - .8);
        vec2 flap = rot(vec2(chord, depth), beta);
        p.x = 1.96 - (2.49 + sweep) * v - .41 * v * v + .34 * sin(PI * v) + flap.x;
        p.y = -.389 - sin(drop) * D * v + flap.y * cos(drop) + .138 * sin(5. * v) + .211 * v * v +
              .163 * v * v * sin(ph * .639 - .95 * v);
        p.z = side * (.794 + cos(drop) * D * v + flap.y * sin(drop));
    } else if (id <= 4) {
        float side = id == 3 ? 1. : -1., v = x;
        float span = 2.405 * v;
        float mid = -5.374 - .32 * v - 1.031 * v * v + .19 * sin(PI * v);
        float w = pow(max(0., 1. - v), .68) * (.433 + .57 * S(.0, .15, v) + .179 * sin(PI * v));
        float q = cos(a);
        float h = sin(a);
        float dent = .021 * (sin(v * 89. + 1.) + .42 * cos(v * 177.)) * (1. - v) * sat(-q);
        float chord = w * q + dent;
        float y = .248 * w * h * (.86 + .41 * q);
        float twist = .006 + .327 * cos(ph - 2.73 - .236 * v) - .153 * v + .051 * side;
        vec2 p0 = rot(vec2(chord, y), twist);
        p = vec3(mid + p0.x,
                 p0.y + .109 * v * v + .246 * sin(ph - 4.05 - .42 * v) * v * v - .013 + .048 * v * side,
                 side * span);
    } else {
        float w = .591 * pow(max(0., 1. - x), 1.279);
        p = vec3(-1.937 - .618 * x * x + .056 * x + w * cos(a), .729 + .593 * x, .366 * w * sin(a));
    }
    return p;
}
// Integrate the tail tangent so that changes of curvature preserve length.
vec3 flex(vec3 p) {
    if (u.frame.w > .5)
        p.yz *= vec2(1.106, 1.081);
    float s = min(6.829, max(0., 1.48 - p.x));
    float ph = u.anim.w;
    float ang = .053 * sin(ph - .64);
    vec2 q = vec2(1.48, .093 * sin(ph - .16));
    if (s > 0.) {
        for (int j = 0; j < 7; j++) {
            float x = s * (float(j) + .5) / 7.;
            float beta = ang + .416 * pow(sat(x / 7.), 1.37) * sin(ph - .371 * x + .35);
            q -= prop(beta) * (s / 7.);
        }
        ang += .416 * pow(sat(s / 7.), 1.37) * sin(ph - .371 * s + .35);
        q += prop(ang) * (p.x - 1.48 + s);
    } else
        q += prop(ang) * (p.x - 1.48);
    p.xy = q + vec2(-sin(ang), cos(ang)) * p.y;
    p.z += .247 * sq(s / 7.) * sin(ph * .87 - .43 * s);
    return p;
}
vec3 world(vec3 p) { return orient(flex(p)) * u.pose.w + u.pose.xyz; }
