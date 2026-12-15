uniform ivec3 mesh;
uniform float shutter;

// Half heights above and below the spine, half width, and vertical offset.
vec4 section(float s) {
    const vec4 rings[17] = vec4[](
        vec4(0., 0., 0., -.066), vec4(.209, .210, .369, -.036),
        vec4(.289, .348, .455, -.006), vec4(.387, .465, .508, .004),
        vec4(.471, .536, .555, .012), vec4(.526, .564, .577, .016),
        vec4(.533, .559, .575, .015), vec4(.507, .536, .542, .02),
        vec4(.490, .512, .500, .022), vec4(.455, .448, .448, .025),
        vec4(.400, .375, .380, .027), vec4(.333, .292, .309, .031),
        vec4(.267, .219, .228, .034), vec4(.195, .152, .157, .035),
        vec4(.131, .107, .106, .038), vec4(.102, .089, .080, .037),
        vec4(.057, .066, .055, .03));
    float t = min(s * 16., 15.99999);
    int i = int(t);
    float f = fract(t);
    vec4 a = rings[max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[min(16, i + 2)];
    // Match the tangent of the rounded nose at the first spline knot.
    vec3 slope = vec3(.34, .46, .27);
    if (i == 1) a.xyz = c.xyz - 2. * slope * b.xyz;
    vec4 q = b + .5 * f * (c - a + f * ((2. * a - 5. * b + 4. * c - d) + f * (3. * (b - c) - a + d)));
    if (i == 0)
        q.xyz = c.xyz * sqrt(f) * (1. + (.5 - slope) * (1. - f));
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
        float socket = bell(r * .68);
        float cornea = max(0., 1. - r * r);
        relief = -.009 * socket + .017 * cornea * cornea;
        vec2 lid = eye / eyeRadius;
        relief += .006 * bell((lid.y - 1.02 + .27 * sq(lid.x)) * 3.) * bell(lid.x * .7);
        relief += .003 * bell((lid.y + 1.04 - .18 * sq(lid.x)) * 4.) * bell(lid.x);
        relief += mix(.14, 1., gillDetail()) * (.003 * gills(s + .004, th) - .004 * gills(s, th));
        relief += .007 * mouth(s - .008, th) - .008 * mouth(s, th);
        relief -= .003 * naris(s, th) - .002 * naris(s, th - .052);
    }
    p.yz += relief * v.yx;
    return p;
}

vec3 copepodSpine(float s) {
    vec3 anchor = body(EYE_AXIAL + .001, EYE_ANGLE - .024) + vec3(0., 0., .002);
    float sway = sin((T + shutter) * 1.04 - 2.5 * s);
    return anchor + vec3(-.012 * s * s + .0036 * sway * s + .00034 * sin(19. * s), -.022 * s,
                         .010 * s + .002 * sway * s);
}

vec3 copepodCenter(float s, int id) {
    if (id == COPEPOD) return copepodSpine(s);
    float side = id == COPEPOD + 1 ? -1. : 1.;
    float sway = sin((T + shutter) * 1.04 - 2.5 - 1.6 * s + .58 * side);
    return copepodSpine(.96) + vec3(side * (.00064 + .0051 * s + .00061 * sin(s * 4.)) + .0025 * s * sway - .005 * s * (1. - .34 * s),
                                  -(.013 - side * .003) * s, .004 * s + .0028 * sway * s);
}

vec3 local(float s, float angle, int id) {
    if (id == 0) return body(s, angle);
    vec2 v = prop(angle);
    if (id >= COPEPOD) {
        vec3 centre = copepodCenter(s, id);
        vec3 tangent = normalize(copepodCenter(min(1., s + .002), id) -
                                 copepodCenter(max(0., s - .002), id));
        vec3 across = normalize(cross(vec3(1., 0., 0.), tangent));
        vec3 lateral = cross(tangent, across);
        float cap = sqrt(S(0., .07, s) * (1. - S(.92, 1., s)));
        float radius;
        if (id == COPEPOD) {
            float folds = noise(vec2(s * 23., 1.));
            radius = .00102 + .00042 * bell((s - .67) * 7.) + .00053 * bell((s - .11) * 10.);
            radius *= .76 + .49 * folds;
        } else {
            radius = (.00072 - .00031 * s) * (.81 + .31 * noise(vec2(s * 31., float(id))));
        }
        radius *= .68 + .64 * noise(vec2(s * 51., v.x * 3. + v.y));
        return centre + cap * radius * (v.x * lateral + v.y * across);
    }
    if (id <= 4) {
        bool pelvic = id >= 3;
        float side = id % 2 == 1 ? 1. : -1.;
        float chord = (pelvic ? .168 : .265) * sqrt(sat(1. - s * s));
        float root = pelvic ? -.93 : 1.00;
        float sweep = (pelvic ? .28 : .49) * pow(s, 1.25);
        float trailing = sat(-v.x) * sin(PI * s);
        float x = root - sweep + chord * v.x + trailing *
            (.044 * bell(5. * (s - .56)) + .0025 * sin(41. * s + side) * sq(sat(-v.x)));
        vec4 q = section(sat((2.55 - x) / 5.));
        vec2 socket = vec2(q.w - .51 * q.y, .54 * q.z);
        vec2 tip = pelvic ? vec2(-.37, .435) : vec2(-.53 + .052 * sin(u.anim.w + side), .89);
        vec2 rib = mix(socket, tip, s * (1.47 - .47 * s));
        float thick = (pelvic ? .043 : .069) * sqrt(sat(1. - s * s)) * (1. - .32 * s);
        rib.x += .055 * sin(PI * s) - .13 * s * chord * v.x;
        rib += (1. + .46 * v.x) * thick * v.y * vec2(1., -.31);
        return vec3(x, rib.x, side * rib.y);
    }
    if (id <= 6) {
        bool rear = id == 6;
        float chord = (rear ? .235 : .277) * sqrt(sat(1. - s * s)) * (1. - .25 * s);
        float root = rear ? -1.49 : -.32;
        float sweep = (rear ? .15 : .18) * s + .003 * sin(23. * s + root) * sin(PI * s) * pow(sat(-v.x), 5.);
        float height = (rear ? .343 : .358) * s;
        return vec3(root - sweep + chord * v.x, (rear ? .117 : .33) + height,
                    .36 * chord * (1. + .4 * v.x) * v.y);
    }
    // Both caudal lobes share one cross section at the peduncle.
    float y = mix(-.424, .615, s);
    float span = y / (y > 0. ? .615 : -.424);
    float cap = pow(span, 2.35);
    float chord = .211 * sqrt(sat(1. - cap)) * (1. + .28 * bell((y - .27) * 5.));
    float sweep = y > 0. ? .61 * span * (1. + span - span * span) : .43 * pow(span, 1.2);
    float notch = .062 * bell((y - .41) * 16.) * sat(-v.x);
    return vec3(-2.33 - sweep + chord * v.x + notch, .03 + y, .35 * chord * v.y);
}

float bend(float d) {
    return (.041 * d + .032 * d * d) * sin(u.anim.w - .91 * d + .74);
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
        angle = bend(d);
        axis -= prop(angle) * lengthBack / 5.;
    }
    angle = bend(lengthBack);
    axis += prop(angle) * max(0., p.x - base);
    p.xz = axis + vec2(-sin(angle), cos(angle)) * p.z;
    if (u.frame.w != 3.) {
        p.xy = rot(p.xy, .025 * sin(T * .47));
        p.yz = rot(p.yz, .064 * cos(T * .58));
    }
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
    if (mesh.z == 0 && u.frame.w == 2.) {
        s = s < .72 ? .5 * s : .36 + (s - .72) * (.64 / .28);
        a = a < .17 ? a * 1.4 : (a < .70 ? .238 + (a - .17) * .54 : .5242 + (a - .70) * 1.586);
    }
    if (mesh.z == 0 && s < .045) s *= .18 + .82 * S(0., .045, s);
    return vec2(s, (a - .5) * TAU);
}
