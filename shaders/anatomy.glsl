// Coordinates along the body run from the snout to the caudal peduncle.
#define EYE_AXIAL .114
#define EYE_ANGLE -.265
#define COPEPOD 8
const vec2 eyeRadius = vec2(.032, .022);

float flank(float angle) { return asin(clamp(sin(angle), -1., 1.)); }
vec2 eyeUV(float s, float angle) {
    return vec2(5. * (EYE_AXIAL - s), .40 * (flank(angle) - EYE_ANGLE));
}
float foldShape(vec2 eye) {
    vec2 q = eye / eyeRadius;
    return .50 + .50 * bell((q.x + .27) * .83);
}

// The short mouth wraps around the lower snout.
float mouth(float s, float th) {
    float along = sat((th + PI * .5) / .98);
    float line = .049 + .059 * pow(along, 2.8);
    return bell((s - line) * 850.) * (1. - S(-.77, -.60, th));
}
float gills(float s, float th) {
    float cut = 0.;
    for (int i = 0; i < 5; i++) {
        float j = float(i);
        float h = .282 - j * .024;
        float v = (th + .310 + .018 * j) / h;
        float line = .240 + .0134 * j + .005 * v + .006 * v * v;
        float taper = 1. - S(.46, 1., abs(v));
        cut = max(cut, taper * bell((s - line) * (760. + 24. * j)));
    }
    return cut;
}
