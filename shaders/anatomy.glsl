// Coordinates along the body run from the snout to the caudal peduncle.
#define EYE_AXIAL .114
#define EYE_ANGLE -.265
#define COPEPOD 8
const vec2 eyeRadius = vec2(.032, .022);

float flank(float angle) { return asin(clamp(sin(angle), -1., 1.)); }
vec2 eyeUV(float s, float angle) {
    return vec2(5. * (EYE_AXIAL - s), .31 * (flank(angle) - EYE_ANGLE));
}
// The short mouth wraps around the lower snout.
float mouth(float s, float th) {
    float along = sat((th + PI * .5) / 1.12);
    float line = .069 + .090 * pow(along, 3.4);
    return bell((s - line) * 204.) * (1. - S(-.59, -.45, th));
}
float gills(float s, float th) {
    float cut = 0.;
    for (int i = 0; i < 5; i++) {
        float j = float(i);
        float h = .235 - j * .016;
        float v = (th + .310 + .018 * j) / h;
        float line = .223 + .015 * j + .003 * v + .0045 * v * v + .0008 * sin(4. * v + j);
        float taper = 1. - S(.46, 1., abs(v));
        cut = max(cut, taper * bell((s - line) * (349. + 11. * j)));
    }
    return cut;
}
