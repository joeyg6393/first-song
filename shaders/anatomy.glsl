// Coordinates along the body run from the snout to the caudal peduncle.
#define EYE_AXIAL .114
#define EYE_ANGLE -.265
#define COPEPOD 8
const vec2 eyeRadius = vec2(.028, .019);

float flank(float angle) { return asin(clamp(sin(angle), -1., 1.)); }
vec2 eyeUV(float s, float angle) {
    return vec2(5. * (EYE_AXIAL - s), .40 * (flank(angle) - EYE_ANGLE));
}

// The arc meets itself across the underside of the short snout.
float mouth(float s, float th) {
    float along = sat((th + PI * .5) / 1.04);
    float line = .037 + .099 * pow(along, 1.72);
    return bell((s - line) * 560.) * (1. - S(-.63, -.47, th));
}
float gills(float s, float th) {
    float cut = 0.;
    for (int i = 0; i < 5; i++) {
        float j = float(i);
        float h = .51 - j * .035;
        float v = (th + .22 + .025 * j) / h;
        float line = .226 + .019 * j + .012 * v + .012 * v * v;
        float taper = 1. - S(.58, 1., abs(v));
        cut = max(cut, taper * bell((s - line) * (630. + 18. * j)));
    }
    return cut;
}
