uniform ivec3 mesh;

// Half heights above and below the spine, half width, and vertical offset.
vec4 section(float s) {
    const vec4 rings[17] = vec4[](
        vec4(0., 0., 0., .063), vec4(.318, .307, .375, .031),
        vec4(.406, .405, .455, .005), vec4(.472, .459, .485, .011),
        vec4(.505, .506, .51, .012), vec4(.522, .51, .525, .016),
        vec4(.510, .501, .523, .015), vec4(.486, .466, .493, .02),
        vec4(.452, .421, .459, .022), vec4(.413, .368, .415, .025),
        vec4(.362, .314, .35, .027), vec4(.308, .251, .281, .031),
        vec4(.249, .198, .211, .034), vec4(.185, .145, .148, .035),
        vec4(.131, .107, .106, .038), vec4(.102, .089, .080, .037),
        vec4(.057, .066, .055, .03));
    float t = min(s * 16., 15.99999);
    int i = int(t);
    float f = fract(t);
    vec4 a = rings[max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[min(16, i + 2)];
    vec4 q = b + .5 * f * (c - a + f * ((2. * a - 5. * b + 4. * c - d) + f * (3. * (b - c) - a + d)));
    if (i == 0)
        q.xyz = mix(c.xyz * sqrt(f * (1.34 - .34 * f)), q.xyz, S(.62, 1., f));
    return q;
}

vec3 body(float s, float angle) {
    vec4 q = section(s);
    vec2 v = prop(angle);
    float y = v.y * (v.y > 0. ? q.x : q.y);
    vec3 p = vec3(2.55 - 5. * s, q.w + y, q.z * v.x);
    float th = flank(angle);
    float relief = 0.;
    if (s < .34) {
        vec2 eye = eyeUV(s, angle);
        float r = length(eye / eyeRadius);
        relief = .0085 * bell(r * .87) + .0025 * bell((r - 1.24) * 3.6);
        relief -= .008 * mouth(s, th) + .007 * gills(s, th);
    }
    p.yz += relief * v.yx;
    return p;
}

vec3 local(float s, float angle, int id) {
    if (id == 0) return body(s, angle);
    vec2 v = prop(angle);
    if (id == COPEPOD) {
        // One tapered copepod hangs from the lower cornea on the near side.
        vec3 anchor = body(EYE_AXIAL + .001, EYE_ANGLE - .014) + vec3(0, 0, .003);
        float sway = sin(T * 1.09 - 2.9 * s);
        vec3 centre = anchor + vec3(-.012 * s * s, -.022 * s, .017 * s + .003 * sway * s);
        float shape = S(0., .07, s) * (1. - S(.72, 1., s));
        float radius = (.00072 + .00150 * bell((s - .38) * 3.2)) * shape;
        return centre + radius * vec3(v.x, .55 * v.y, .84 * v.y);
    }
    if (id <= 4) {
        bool pelvic = id >= 3;
        float side = id % 2 == 1 ? 1. : -1.;
        float chord = (pelvic ? .194 : .342) * sqrt(sat(1. - s * s));
        float root = pelvic ? -.91 : .995;
        float sweep = (pelvic ? .24 : .48) * s;
        float down = (pelvic ? .11 : .185) * s;
        return vec3(root - sweep + chord * v.x, (pelvic ? -.26 : -.285) - down + .15 * chord * v.y,
                    side * ((pelvic ? .16 : .31) + (pelvic ? .23 : .57) * s - .04 * v.y));
    }
    if (id <= 6) {
        bool rear = id == 6;
        float chord = (rear ? .256 : .435) * pow(sat(1. - s), .72);
        float root = rear ? -1.52 : -.30;
        float sweep = (rear ? .24 : .38) * pow(s, 1.24);
        float height = (rear ? .40 : .55) * s;
        return vec3(root - sweep + chord * v.x, (rear ? .115 : .355) + height, .26 * chord * v.y);
    }
    // Both caudal lobes share one cross section at the peduncle.
    float y = mix(-.424, .646, s);
    float span = y / (y > 0. ? .646 : -.424);
    float chord = .249 * sqrt(sat(1. - span * span)) * (1. + .29 * bell((y - .21) * 7.));
    float sweep = (y > 0. ? .71 : .46) * pow(span, 1.28);
    float notch = .091 * bell((y - .49) * 21.) * sat(-v.x);
    return vec3(-2.34 - sweep + chord * v.x + notch, .03 + y, .25 * chord * v.y);
}

// Integrate the horizontal tangent. The cross section rotates with the spine.
vec3 world(vec3 p) {
    float base = 1.58;
    float lengthBack = max(0., base - p.x);
    float sway = .020 * sin(u.anim.w);
    float angle = 0.;
    vec2 axis = vec2(base, sway);
    for (int i = 0; i < 5; i++) {
        float d = lengthBack * (float(i) + .5) / 5.;
        angle = .69 * sq(d / 4.65) * sin(u.anim.w - .54 * d);
        axis -= prop(angle) * lengthBack / 5.;
    }
    angle = .69 * sq(lengthBack / 4.65) * sin(u.anim.w - .54 * lengthBack);
    axis += prop(angle) * max(0., p.x - base);
    p.xz = axis + vec2(-sin(angle), cos(angle)) * p.z;
    return p + u.pose.xyz;
}

vec2 meshUV(int vertex) {
    int row = mesh.y + 1;
    float s = float(vertex / row) / float(mesh.x);
    float a = float(vertex % row) / float(mesh.y);
    if (mesh.z == 0 && T >= 13. && T < 16.5) {
        s = s < .20 ? s * .43 : (s < .65 ? mix(.086, .143, (s - .20) / .45) :
                                          mix(.143, 1., (s - .65) / .35));
        a = a < .34 ? mix(0., .425, a / .34) :
            (a < .68 ? mix(.425, .49, (a - .34) / .34) : mix(.49, 1., (a - .68) / .32));
    }
    return vec2(s, (a - .5) * TAU);
}
